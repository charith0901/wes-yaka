import { createUI } from './ui/index.js';
import { createAudio } from './audio/index.js';
import { botNames, t } from './lang.js';
import { downloadModels, needsDownload } from './characters/index.js';
import { bakeTextures } from './textures/index.js';
import { Camp } from './core/camp.js';
import { Game } from './core/game.js';
import { HostSession } from './net/host.js';
import { GuestSession, errorKey } from './net/guest.js';
import { ServerSession } from './net/server.js';
import { cleanCode } from './net/peer.js';
import { config } from './config.js';

const REVEAL_SECONDS = 5;
const RESULT_SECONDS = 20;
const canvas = document.getElementById('view');
const audio = createAudio();

export const live = { session: null, game: null, camp: null };

let lobby = null;
let voices = new Set();
let attempt = 0;
let menuCamp = null;
let skipLoading = null;
let pendingView = null;
let lastResult = null;

const linkFor = (code) => {
  const url = new URL(location.href);
  url.search = '';
  url.hash = '';
  url.searchParams.set('room', code);
  return url.href;
};

const roomInLink = () => cleanCode(new URLSearchParams(location.search).get('room'));

const ui = createUI({ root: document.getElementById('ui'), on: (event, payload) => handlers[event]?.(payload) });

const endGame = () => {
  live.game?.dispose();
  audio.hush();
  live.game = null;
  audio.setIntensity(0);
  audio.setListener({ x: 0, y: 0, z: 0 }, 0);
  voices.forEach((id) => audio.setVoicePosition(id, { x: 0, y: 0, z: 0 }));
  live.session?.voice?.setMuted(false);
};

const leaveCamp = () => {
  menuCamp?.dispose();
  menuCamp = null;
  live.camp?.dispose();
  live.camp = null;
};

const toMenu = (code) => {
  attempt += 1;
  endGame();
  leaveCamp();
  live.session?.close();
  live.session = null;
  lobby = null;
  voices.forEach((id) => audio.removeVoice(id));
  voices = new Set();
  ui.showScreen('title', code ? { code } : {});
};

const showLobby = () => {
  if (!lobby) return;
  const { session } = live;
  ui.showScreen('lobby', { ...lobby, code: lobby.code || undefined, link: lobby.code ? linkFor(lobby.code) : undefined, isHost: session.isHost });
  if (!live.camp) {
    leaveCamp();
    live.camp = new Camp({ canvas, ui, audio });
    live.camp.open();
  }
  live.camp.setPlayers(lobby.players);
};

const returnToRoom = () => {
  if (!live.session || !lobby) return;
  attempt += 1;
  endGame();
  showLobby();
};

const startGame = async (info) => {
  const mine = ++attempt;
  endGame();
  leaveCamp();
  lastResult = null;
  ui.showScreen('loading', { progress: 0 });
  const game = new Game({ canvas, ui, audio, session: live.session, info, texts: t });
  live.game = game;
  game.voices = voices;
  game.toggleVoice = toggleVoice;
  game.onResult = (result) => finish(game, info, result);
  if (pendingView) game.receive(pendingView);
  pendingView = null;
  try {
    await new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)));
    await game.load((progress, details) => mine === attempt && ui.showScreen('loading', { progress, ...details }));
  } catch (error) {
    console.error(error);
    if (mine !== attempt) return;
    toMenu();
    ui.message('error.browser');
    return;
  }
  if (mine !== attempt || game.finished) return;
  while (!game.view) await new Promise((resolve) => setTimeout(resolve, 50));
  if (mine !== attempt) return;
  const { me } = game.view;
  ui.showScreen('reveal', { isYaka: me.isYaka, yakaType: me.yakaType, role: game.role, look: game.names.get(game.me).look });
  audio.announce('whisper', { urgent: true, slot: me.isYaka ? 'revealYaka' : 'revealVillager' });
  setTimeout(() => {
    if (mine !== attempt || game.finished) return;
    ui.showScreen('match');
    game.begin();
  }, REVEAL_SECONDS * 1000);
};

const finish = (game, info, result) => {
  const mine = attempt;
  const yaka = result.players.find((p) => p.isYaka);
  const won = (yaka.id === info.me) === (result.winner === 'yaka');
  audio.play(won ? 'win' : 'lose');
  audio.announce(result.winner === 'yaka' ? 'yakaWins' : 'villagersWin', { urgent: true });
  live.session.voice?.setMuted(false);
  setTimeout(() => {
    if (mine !== attempt) return;
    lastResult = { ...result, players: result.players.map((p) => ({ ...p, isMe: p.id === info.me })), online: Boolean(live.session.code) };
    ui.showScreen('result', lastResult);
    if (lastResult.online) setTimeout(() => mine === attempt && returnToRoom(), RESULT_SECONDS * 1000);
  }, 900);
};

const callbacks = {
  lobby(data) {
    lobby = data;
    if (live.game?.finished) return;
    if (live.game) attempt += 1;
    endGame();
    showLobby();
  },
  start: startGame,
  view(view) {
    if (live.game) live.game.receive(view);
    else pendingView = view;
  },
  toast: (key, params) => ui.toast(key, params),
  ended(key) {
    toMenu();
    ui.message(key);
  },
  voice(id, stream) {
    if (stream) {
      voices.add(id);
      audio.addVoice(id, stream);
      audio.setVoicePosition(id, live.game ? { x: 0, y: 200, z: 0 } : { x: 0, y: 0, z: 0 });
    } else {
      voices.delete(id);
      audio.removeVoice(id);
    }
  },
};

const FALLBACK = ['connection', 'wrongCode'];

const enter = async (Direct, options) => {
  const mine = ++attempt;
  const kinds = config.gameServer.url ? [ServerSession, Direct] : [Direct];
  ui.showScreen('connecting');
  for (const Kind of kinds) {
    live.session?.close();
    const session = new Kind({ ...options, on: callbacks, botNames });
    live.session = session;
    try {
      await session.open();
      return;
    } catch (error) {
      if (mine !== attempt) return;
      if (Kind === ServerSession && FALLBACK.includes(error.message)) continue;
      toMenu(options.code);
      ui.message(errorKey(error));
      return;
    }
  }
};

const toggleVoice = async () => {
  const voice = live.session?.voice;
  if (!voice?.available) return;
  const wanted = !voice.active;
  const ok = await voice.setOn(wanted);
  if (!ok) ui.toast('toast.micBlocked');
  else if (live.game) voice.setMuted(live.game.muted);
};

const handlers = {
  solo({ name, players }) {
    const session = new HostSession({ name, on: callbacks, botNames });
    live.session?.close();
    live.session = session;
    session.fillBots(players || 4);
  },
  host: ({ name }) => enter(HostSession, { name }),
  join: ({ code, name }) => enter(GuestSession, { name, code }),
  pickRole: ({ role }) => live.session?.pickRole(role),
  addBot: () => live.session?.addBot?.(),
  removeBot: ({ id }) => live.session?.removeBot?.(id),
  start() {
    if (live.session && !live.session.start()) ui.toast('toast.needPlayers');
  },
  again: returnToRoom,
  skipLoading: () => skipLoading?.(),
  menu: () => toMenu(),
  leave: () => toMenu(),
  action({ id, down }) {
    live.game?.action(id, down);
  },
  slot: ({ index }) => live.game?.slot(index),
  chat({ id }) {
    live.session?.command({ name: 'chat', id });
  },
  vote: ({ target }) => live.session?.command({ name: 'vote', target }),
  voice: () => toggleVoice(),
  setting({ key, value }) {
    if (key === 'volume') audio.setVolume(value);
    else if (key === 'quality') live.game?.chooseQuality();
  },
  tap({ kind }) {
    audio.unlock();
    audio.play(`ui_${kind}`);
  },
};

const wake = () => audio.unlock();
window.addEventListener('pointerdown', wake, { once: true });
window.addEventListener('keydown', wake, { once: true });
window.addEventListener('pagehide', () => live.session?.close());
window.addEventListener('dragstart', (event) => event.preventDefault());
document.addEventListener('visibilitychange', () => (document.hidden ? audio.suspend() : audio.resume()));

audio.setVolume(ui.settings.volume);

const pageLoaded = new Promise((resolve) => {
  if (document.readyState === 'complete') resolve();
  else window.addEventListener('load', resolve, { once: true });
});

const showMenu = () => {
  ui.showScreen('title', roomInLink() ? { code: roomInLink() } : {});
  // The files for offline play come after the models, so that they do not slow the first visit down.
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
};

// The first visit downloads every model behind the loading screen. Later visits find them stored and go straight to the menu.
const launch = async () => {
  const first = await needsDownload();
  const showProgress = ({ loaded, size, slow }) => ui.showScreen('loading', { progress: size ? loaded / size : 0, stage: 'models', loaded, size, slow, canSkip: true });
  let waiting = first;
  if (first) showProgress({ loaded: 0, size: 0 });
  else showMenu();
  await pageLoaded;
  bakeTextures();
  const downloaded = downloadModels({ onProgress: (details) => waiting && showProgress(details) });
  menuCamp = new Camp({ canvas, ui, audio });
  menuCamp.warmUp().catch(() => {});
  if (!first) return;
  await Promise.race([downloaded, new Promise((resolve) => {
    skipLoading = resolve;
  })]);
  waiting = false;
  showMenu();
};
launch();
