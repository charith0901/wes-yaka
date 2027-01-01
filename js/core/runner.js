import { Match } from './match.js';
import { Bots } from '../bots/bots.js';
import { prepareNavigation } from './nav.js';

const STEP = 1 / 30;
const LOADING_LIMIT = 25;
const REVEAL = 4.5;

export class Runner {
  constructor({ onStarted, onViews }) {
    this.onStarted = onStarted;
    this.onViews = onViews;
    this.match = null;
    this.bots = null;
    this.loading = new Set();
    this.away = new Set();
    this.timer = null;
  }

  start(players) {
    this.stop();
    prepareNavigation();
    this.match = new Match({ players });
    this.bots = new Bots(this.match);
    this.away.clear();
    this.loading.clear();
    for (const p of this.match.players) if (!p.bot) this.loading.add(p.id);
    this.begunAt = performance.now();
    this.readyAt = null;
    this.last = this.begunAt;
    this.owed = 0;
    this.ticks = 0;
    this.onStarted(this.match.players.map((p) => ({ id: p.id, name: p.name, role: p.role, look: p.look })));
    this.publish();
    this.timer = setInterval(() => this.loop(), 1000 / 30);
  }

  stop() {
    clearInterval(this.timer);
    this.timer = null;
  }

  publish() {
    const present = this.match.players.filter((p) => !p.bot && !this.away.has(p.id));
    this.onViews(present.map((p) => [p.id, this.match.viewFor(p.id)]));
  }

  waiting(now) {
    if (this.readyAt === null) {
      if (this.loading.size && now - this.begunAt < LOADING_LIMIT * 1000) return true;
      this.readyAt = now;
    }
    return now - this.readyAt < REVEAL * 1000;
  }

  loop() {
    const now = performance.now();
    if (this.waiting(now)) {
      this.last = now;
      this.ticks += 1;
      if (this.ticks % 15 === 0) this.publish();
      return;
    }
    this.owed = Math.min(this.owed + (now - this.last) / 1000, 1.5);
    this.last = now;
    while (this.owed >= STEP) {
      this.owed -= STEP;
      this.onStep?.();
      this.bots.tick(STEP);
      this.match.tick(STEP);
      this.ticks += 1;
      if (this.match.result) this.stop();
      if (this.ticks % 2 === 0 || this.match.result) this.publish();
      if (this.match.result) return;
    }
  }

  input(id, data) {
    this.loading.delete(id);
    this.match?.input(id, data);
  }

  command(id, message) {
    this.match?.command(id, message);
  }

  leave(id) {
    if (!this.match?.replaceWithBot(id)) return;
    this.loading.delete(id);
    this.bots.add(id);
  }

  setAway(id, away) {
    const player = this.match?.byId.get(id);
    if (!player) return;
    if (away) {
      this.away.add(id);
      player.hold = null;
      player.speed = 0;
      return;
    }
    this.away.delete(id);
    player.seen = { items: 0, doors: 0, containers: 0 };
    player.inbox = [];
  }
}
