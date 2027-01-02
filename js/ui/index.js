import { t, onLanguage, getLanguage } from '../lang.js';
import { h } from './dom.js';
import { icon } from './icons.js';
import { createHud, CHAT } from './hud.js';
import { createWheel } from './wheel.js';
import { bindKey, canBind, freshKeys, keyCode, mouseCode, readKeys } from './keys.js';
import * as screens from './screens.js';

const STORE_KEY = 'wesyaka.settings';
const TOAST_TIME = 3200;
const DEFAULTS = { name: '', volume: 0.8, look: 1, quality: 'auto' };

function loadSettings() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORE_KEY));
    return { ...DEFAULTS, ...stored, keys: readKeys(stored?.keys) };
  } catch {
    return { ...DEFAULTS, keys: freshKeys() };
  }
}

export function createUI({ root, on }) {
  const saved = loadSettings();
  const touch = matchMedia('(pointer: coarse)').matches;
  const state = { name: saved.name, code: '' };
  let screen = { name: null, data: {}, node: null };
  let panels = [];
  let wheel = null;
  let pauseOpen = false;
  let waiting = null;
  let tagNodes = [];
  let tagSpots = new Map();

  const save = () => {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(saved));
    } catch {
      return;
    }
  };

  const emit = (event, payload = {}) => on?.(event, payload);

  const ctx = {
    emit,
    state,
    touch,
    keys: !touch,
    settings: saved,
    open: (name) => openPanel(name),
    playerName: () => state.name.trim() || t('menu.defaultName'),
    setName(value) {
      state.name = value;
      saved.name = value;
      save();
    },
    setSetting(key, value) {
      saved[key] = value;
      save();
      emit('setting', { key, value });
    },
    waitForKey(id, slot, done) {
      waiting?.done();
      waiting = { id, slot, done };
    },
    resetKeys() {
      waiting = null;
      saveKeys(freshKeys());
    },
    async fullscreen() {
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else {
          await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
          await screenOrientationLock();
        }
      } catch {
        return;
      }
    },
    async share(code, link) {
      const text = t('lobby.shareText', { code });
      if (touch && navigator.share) {
        try {
          await navigator.share({ title: t('game.name'), text, url: link });
          return;
        } catch (error) {
          if (error.name === 'AbortError') return;
        }
      }
      try {
        await navigator.clipboard.writeText(link);
        toast('toast.linkCopied');
      } catch {
        window.prompt(t('lobby.share'), link);
      }
    },
    toggleWheel,
    toggleMap,
    setPause
  };

  const screenOrientationLock = () => window.screen.orientation?.lock?.('landscape').catch(() => {});

  const hud = createHud(ctx);
  const toasts = h('div', { class: 'toasts', role: 'status', 'aria-live': 'polite' });
  const turn = h('div', { class: 'turn' });
  const screenLayer = h('div');
  const panelLayer = h('div');
  const wheelLayer = h('div');
  const ui = h('div', { class: `ui ${touch ? '' : 'keys'}` }, hud.node, hud.voteBox, wheelLayer, screenLayer, panelLayer, toasts, turn);
  root.append(ui);

  const builders = {
    title: screens.titleScreen,
    connecting: screens.connectingScreen,
    loading: screens.loadingScreen,
    lobby: screens.lobbyScreen,
    reveal: screens.revealScreen,
    result: screens.resultScreen
  };

  const panelBuilders = {
    join: screens.joinPanel,
    solo: screens.soloPanel,
    settings: screens.settingsPanel,
    keys: screens.keysPanel,
    help: screens.helpPanel,
    pause: screens.pausePanel
  };

  function drawScreen() {
    const build = builders[screen.name];
    screen.node = build ? build(ctx, screen.data) : null;
    if (screen.name === 'lobby') screens.lobbyReady(screen.node, screen.data);
    screenLayer.replaceChildren(...(screen.node ? [screen.node] : []));
    tagNodes = screen.name === 'lobby' ? [...screen.node.querySelectorAll('.campTag')].map((node) => {
      const { width, height } = node.lastChild.getBoundingClientRect();
      return { node, half: width / 2, tall: height };
    }) : [];
    moveTags();
  }

  function moveTags() {
    const rows = [-Infinity, -Infinity];
    const tags = tagNodes.map((tag) => ({ ...tag, spot: tagSpots.get(tag.node.dataset.id) }));
    for (const { node, spot } of tags) node.hidden = !spot;
    for (const { node, half, tall, spot } of tags.filter((tag) => tag.spot).sort((a, b) => a.spot.x - b.spot.x)) {
      const x = Math.min(window.innerWidth - half - 4, Math.max(half + 4, spot.x));
      const row = spot.shown && x - half < rows[0] ? 1 : 0;
      rows[row] = x + half + 3;
      node.classList.toggle('shown', spot.shown);
      node.style.transform = `translate(${x.toFixed(1)}px, ${(spot.y - row * (tall + 3)).toFixed(1)}px)`;
    }
  }

  function placeTags(list) {
    tagSpots = new Map(list.map((spot) => [spot.id, spot]));
    moveTags();
  }

  function campFrame() {
    const box = (name) => (screen.name === 'lobby' ? screen.node.querySelector(name).getBoundingClientRect() : null);
    return { top: box('.lobbyHead')?.bottom ?? 60, bottom: box('.lobbyFoot')?.top ?? window.innerHeight - 110 };
  }

  const showCamp = (on) => ui.classList.toggle('camp', on);

  function drawPanels() {
    waiting = null;
    panelLayer.replaceChildren(...panels.map((panel) => (panel.message
      ? screens.messagePanel(ctx, panel.message, panel.params, () => closePanel(panel))
      : panelBuilders[panel.name](ctx, () => closePanel(panel)))));
  }

  function saveKeys(keys) {
    saved.keys = keys;
    save();
    hud.showKeys();
  }

  function catchKey(event, code) {
    event.preventDefault();
    event.stopImmediatePropagation();
    if (event.repeat) return;
    const { id, slot, done } = waiting;
    if (code !== 'Escape') {
      if (!canBind(code)) {
        toast('keys.taken');
        return;
      }
      bindKey(saved.keys, id, slot, code);
      saveKeys(saved.keys);
    }
    waiting = null;
    done();
  }

  function openPanel(name) {
    panels.push({ name });
    drawPanels();
  }

  function closePanel(panel) {
    waiting = null;
    panels = panels.filter((item) => item !== panel);
    drawPanels();
    if (panel.message) emit('messageClosed');
    if (panel.name === 'pause') {
      pauseOpen = false;
      emit('pause', { open: false });
    }
  }

  function showScreen(name, data = {}) {
    const same = screen.name === name;
    if (same && name === 'loading' && screen.node) {
      screen.data = data;
      screens.updateLoading(screen.node, data);
      return;
    }
    screen = { name, data, node: null };
    if (name === 'title' && data.code) state.code = data.code;
    if (!same) {
      panels = panels.filter((panel) => panel.message);
      pauseOpen = false;
      toggleWheel(false);
    }
    if (name === 'title' && data.code) panels.unshift({ name: 'join' });
    drawPanels();
    if (name === 'reveal' || name === 'title') hud.reset();
    ui.dataset.screen = name;
    hud.node.hidden = name !== 'match';
    if (name !== 'match') {
      hud.endVote();
      ui.classList.remove('voting');
    }
    drawScreen();
  }

  function message(key, params) {
    panels = panels.filter((panel) => !panel.message);
    panels.push({ message: key, params });
    drawPanels();
  }

  function toast(key, params) {
    const line = h('div', null, t(key, params));
    toasts.append(line);
    while (toasts.children.length > 2) toasts.firstChild.remove();
    setTimeout(() => line.remove(), TOAST_TIME);
  }

  function toggleWheel(open = !wheel) {
    if (open === Boolean(wheel)) return;
    if (open && screen.name !== 'match') return;
    if (open) hud.toggleMap(false);
    wheel = open ? createWheel(pickChat, () => toggleWheel(false)) : null;
    wheelLayer.replaceChildren(...(wheel ? [wheel] : []));
  }

  function toggleMap(open) {
    if (screen.name === 'match' && !isBlocking()) hud.toggleMap(open);
  }

  function pickChat(id) {
    toggleWheel(false);
    emit('chat', { id });
  }

  function setPause(open = !pauseOpen) {
    if (open === pauseOpen) return;
    if (open && screen.name !== 'match') return;
    if (!open) {
      panels.filter((panel) => panel.name === 'pause').forEach(closePanel);
      return;
    }
    pauseOpen = true;
    hud.toggleMap(false);
    toggleWheel(false);
    openPanel('pause');
    emit('pause', { open: true });
  }

  function updateHud(view) {
    const voting = Boolean(view?.vote);
    if (voting && !hud.isVoting()) {
      toggleWheel(false);
      hud.toggleMap(false);
    }
    ui.classList.toggle('voting', voting);
    hud.update(view);
  }

  const isBlocking = () => screen.name !== 'match' || panels.length > 0 || Boolean(wheel) || hud.isVoting();

  function relabel() {
    const code = getLanguage();
    document.documentElement.lang = code;
    document.title = t('game.pageTitle');
    turn.innerHTML = `${icon('rotate')}<span>${t('menu.rotate')}</span>`;
    hud.relabel();
    drawScreen();
    drawPanels();
    if (wheel) {
      toggleWheel(false);
      toggleWheel(true);
    }
  }

  onLanguage((code) => {
    relabel();
    emit('setting', { key: 'language', value: code });
  });

  let swallow = false;
  window.addEventListener('mousedown', (event) => {
    swallow = false;
    if (!waiting) return;
    const other = event.button === 0 && event.target.closest('button:not(.waiting)');
    if (other) {
      waiting.done();
      waiting = null;
      return;
    }
    swallow = true;
    catchKey(event, mouseCode(event));
  }, true);
  window.addEventListener('click', (event) => {
    if (!swallow) return;
    swallow = false;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);

  window.addEventListener('keydown', (event) => {
    if (waiting) {
      catchKey(event, keyCode(event));
      return;
    }
    if (event.key === 'Escape' && panels.length && !panels.at(-1).message) {
      event.stopImmediatePropagation();
      closePanel(panels.at(-1));
      return;
    }
    const number = /^Digit([1-6])$/.exec(event.code);
    if (!number || panels.length) return;
    const index = Number(number[1]) - 1;
    if (wheel) {
      event.stopImmediatePropagation();
      pickChat(CHAT[index]);
    } else if (hud.isVoting() && ctx.vote?.players[index]) {
      event.stopImmediatePropagation();
      emit('vote', { target: ctx.vote.players[index].id });
    }
  }, true);

  ui.addEventListener('click', (event) => {
    const target = event.target.closest('button');
    if (target && !target.matches('.act, .slot')) emit('tap', { kind: target.classList.contains('primary') ? 'confirm' : 'tap' });
  });
  ui.addEventListener('contextmenu', (event) => event.preventDefault());

  relabel();

  return {
    showScreen, message, toast, placeTags, campFrame, showCamp, toggleWheel, toggleMap, setPause, updateHud, isBlocking,
    chat: hud.chat,
    setStick: hud.setStick,
    fullscreen: ctx.fullscreen,
    settings: saved
  };
}
