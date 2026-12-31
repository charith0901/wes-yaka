import { Match } from './match.js';
import { Bots } from '../bots/bots.js';
import { prepareNavigation } from './nav.js';

export const live = { match: null, bots: null };

const STEP = 1 / 30;
const LOADING_LIMIT = 25;
const REVEAL = 4.5;
const loading = new Set();
let begunAt = 0;
let readyAt = null;
let timer = null;
let last = 0;
let owed = 0;
let ticks = 0;

const publish = () => {
  const views = live.match.players.filter((p) => !p.bot).map((p) => [p.id, live.match.viewFor(p.id)]);
  self.postMessage({ type: 'views', views });
};

const waiting = (now) => {
  if (readyAt === null) {
    if (loading.size && now - begunAt < LOADING_LIMIT * 1000) return true;
    readyAt = now;
  }
  return now - readyAt < REVEAL * 1000;
};

const loop = () => {
  const now = performance.now();
  if (waiting(now)) {
    last = now;
    ticks += 1;
    if (ticks % 15 === 0) publish();
    return;
  }
  owed = Math.min(owed + (now - last) / 1000, 1.5);
  last = now;
  while (owed >= STEP) {
    owed -= STEP;
    live.bots.tick(STEP);
    live.match.tick(STEP);
    ticks += 1;
    if (ticks % 2 === 0 || live.match.result) publish();
    if (live.match.result) {
      stop();
      return;
    }
  }
};

const stop = () => {
  clearInterval(timer);
  timer = null;
};

const start = (players) => {
  stop();
  prepareNavigation();
  live.match = new Match({ players });
  live.bots = new Bots(live.match);
  loading.clear();
  for (const p of live.match.players) if (!p.bot) loading.add(p.id);
  begunAt = performance.now();
  readyAt = null;
  last = begunAt;
  owed = 0;
  ticks = 0;
  self.postMessage({ type: 'started', players: live.match.players.map((p) => ({ id: p.id, name: p.name, role: p.role, look: p.look })) });
  publish();
  timer = setInterval(loop, 1000 / 30);
};

self.addEventListener('message', ({ data }) => {
  if (data.type === 'start') start(data.players);
  else if (data.type === 'stop') stop();
  else if (!live.match) return;
  else if (data.type === 'input') {
    loading.delete(data.id);
    live.match.input(data.id, data.data);
  } else if (data.type === 'command') live.match.command(data.id, data.message);
  else if (data.type === 'leave' && live.match.replaceWithBot(data.id)) {
    loading.delete(data.id);
    live.bots.add(data.id);
  }
});
