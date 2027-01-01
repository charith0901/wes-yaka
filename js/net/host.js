import { config } from '../config.js';
import { ROLES, RULES, roleSeats, withLooks } from '../core/rules.js';
import { ViewWriter } from './delta.js';
import { makeCode, openPeer, peerIdFor } from './peer.js';
import { Voice } from './voice.js';

const HOST = 'host';
const cleanName = (name) => String(name ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 14);

export class HostSession {
  constructor({ name, on, botNames }) {
    this.on = on;
    this.botNames = botNames;
    this.isHost = true;
    this.me = HOST;
    this.code = null;
    this.peer = null;
    this.voice = null;
    this.links = new Map();
    this.players = [];
    this.playing = false;
    this.closed = false;
    this.beatAt = Date.now();
    this.loadingUntil = 0;
    this.nextGuest = 1;
    this.nextBot = 1;
    this.worker = new Worker(new URL('../core/host-worker.js', import.meta.url), { type: 'module' });
    this.worker.onmessage = ({ data }) => this.fromWorker(data);
    this.worker.onerror = () => this.fail('error.browser');
    this.addPlayer({ id: HOST, name, isHost: true });
  }

  async open() {
    for (let attempt = 0; attempt < 4; attempt += 1) {
      const code = makeCode();
      try {
        const peer = await openPeer(peerIdFor(code));
        if (this.closed) {
          peer.destroy();
          return;
        }
        this.peer = peer;
        this.code = code;
        break;
      } catch (error) {
        if (error.message !== 'taken' || attempt === 3) throw error;
      }
    }
    this.voice = new Voice(this.peer, this.on);
    this.peer.on('connection', (link) => this.accept(link));
    this.peer.on('disconnected', () => {
      if (!this.closed && !this.peer.destroyed) setTimeout(() => !this.closed && !this.peer.destroyed && this.peer.disconnected && this.peer.reconnect(), 1500);
    });
    this.peer.on('error', () => {});
    this.pulse = setInterval(() => this.beat(), 2000);
    this.announce();
  }

  addPlayer({ id, name, isHost = false, isBot = false, peerId = null }) {
    const role = this.spareRole();
    const player = { id, name: this.uniqueName(cleanName(name) || '?'), role, isHost, isBot, peerId };
    this.players.push(player);
    return player;
  }

  spareRole() {
    const counts = ROLES.map((r) => this.players.filter((p) => p.role === r).length);
    const least = Math.min(...counts);
    const free = ROLES.filter((r, i) => counts[i] === least);
    return free[Math.floor(Math.random() * free.length)];
  }

  settleRoles() {
    const seats = roleSeats(this.players.length);
    for (const role of ROLES) {
      const holders = this.players.filter((p) => p.role === role).sort((a, b) => Number(a.isBot) - Number(b.isBot));
      for (const player of holders.slice(seats)) player.role = this.spareRole();
    }
  }

  uniqueName(name) {
    const used = new Set(this.players.map((p) => p.name));
    let result = name;
    for (let n = 2; used.has(result); n += 1) result = `${name} ${n}`;
    return result;
  }

  fillBots(total) {
    while (this.players.length < Math.min(total, RULES.maxPlayers)) this.addBot(false);
    this.announce();
  }

  addBot(tell = true) {
    if (this.playing || this.players.length >= RULES.maxPlayers) return;
    const used = new Set(this.players.map((p) => p.name));
    const name = this.botNames().find((n) => !used.has(n)) || `Bot ${this.nextBot}`;
    this.addPlayer({ id: `bot${this.nextBot}`, name, isBot: true });
    this.nextBot += 1;
    if (tell) this.announce();
  }

  removeBot(id) {
    if (this.playing) return;
    this.players = this.players.filter((p) => !(p.id === id && p.isBot));
    this.announce();
  }

  pickRole(role, id = HOST) {
    if (this.playing || !ROLES.includes(role)) return;
    const player = this.players.find((p) => p.id === id);
    if (!player || player.role === role) return;
    const holders = this.players.filter((p) => p.role === role);
    const bot = holders.find((p) => p.isBot);
    if (!bot && holders.length >= roleSeats(this.players.length)) return;
    if (bot) bot.role = player.role;
    player.role = role;
    this.announce();
  }

  lobbyFor(id) {
    return {
      code: this.code,
      min: RULES.minPlayers,
      max: RULES.maxPlayers,
      seats: roleSeats(this.players.length),
      players: withLooks(this.players).map((p) => ({ id: p.id, name: p.name, role: p.role, look: p.look, isHost: p.isHost, isBot: p.isBot, isMe: p.id === id })),
    };
  }

  announce() {
    if (this.closed || this.playing) return;
    this.settleRoles();
    for (const [id, link] of this.links) this.sendTo(link, { t: 'lobby', me: id, lobby: this.lobbyFor(id), peers: this.peerList(id) });
    this.on.lobby(this.lobbyFor(HOST));
    this.voice?.setPeers(this.peerList(HOST));
  }

  peerList(except) {
    return this.players.filter((p) => !p.isBot && p.id !== except).map((p) => ({ id: p.id, peerId: p.isHost ? this.peer?.id : p.peerId }));
  }

  accept(link) {
    link.on('error', () => {});
    let player = null;
    const drop = () => {
      if (player) this.guestLeft(player.id);
      player = null;
    };
    link.on('close', drop);
    link.on('iceStateChanged', (state) => {
      if (state === 'failed' || state === 'closed') drop();
    });
    link.on('data', (message) => {
      if (!message || typeof message !== 'object') return;
      if (!player) {
        if (message.t !== 'hello') return;
        if (this.playing) this.refuse(link, 'started');
        else if (!this.makeSpace()) this.refuse(link, 'full');
        else {
          const id = `guest${this.nextGuest}`;
          this.nextGuest += 1;
          player = this.addPlayer({ id, name: message.name, peerId: link.peer });
          this.links.set(id, link);
          link.heardAt = Date.now();
          link.readsChanges = message.changes === true;
          this.toastAll('toast.playerJoined', { name: player.name }, id);
          this.announce();
        }
        return;
      }
      link.heardAt = Date.now();
      if (message.t === 'in') this.worker.postMessage({ type: 'input', id: player.id, data: message.d });
      else if (message.t === 'cmd') this.worker.postMessage({ type: 'command', id: player.id, message: message.c });
      else if (message.t === 'role') this.pickRole(message.role, player.id);
      else if (message.t === 'bye') drop();
    });
  }

  makeSpace() {
    if (this.players.length < RULES.maxPlayers) return true;
    const bot = this.players.findLast((p) => p.isBot);
    if (!bot) return false;
    this.players = this.players.filter((p) => p !== bot);
    return true;
  }

  refuse(link, reason) {
    this.sendTo(link, { t: 'refused', reason });
    setTimeout(() => link.close(), 1500);
  }

  // A guest whose browser still has an older copy of the game gets whole views.
  sendView(link, view) {
    if (!link.open) return;
    link.send(link.writer ? link.writer.write(view) : { t: 'view', v: view });
  }

  sendTo(link, message) {
    if (link.open) link.send(message);
  }

  toastAll(key, params, except = null) {
    for (const [id, link] of this.links) if (id !== except) this.sendTo(link, { t: 'toast', key, params });
    this.on.toast(key, params);
  }

  guestLeft(id) {
    const player = this.players.find((p) => p.id === id);
    const link = this.links.get(id);
    this.links.delete(id);
    if (link) setTimeout(() => link.close(), 200);
    if (!player || this.closed) return;
    this.players = this.players.filter((p) => p !== player);
    this.toastAll('toast.playerLeft', { name: player.name });
    if (this.playing) this.worker.postMessage({ type: 'leave', id });
    else this.announce();
  }

  beat() {
    const now = Date.now();
    const stalled = now - this.beatAt > 5000;
    this.beatAt = now;
    const patience = (now < this.loadingUntil ? config.room.loadingSeconds : config.room.silenceSeconds) * 1000;
    for (const [id, link] of [...this.links]) {
      this.sendTo(link, { t: 'beat' });
      if (stalled) link.heardAt = Math.max(link.heardAt, now - patience / 2);
      if (now - link.heardAt > patience) this.guestLeft(id);
    }
  }

  start() {
    if (this.playing || this.players.length < RULES.minPlayers) return false;
    this.playing = true;
    this.loadingUntil = Date.now() + config.room.loadingSeconds * 1000;
    this.worker.postMessage({ type: 'start', players: this.players.map((p) => ({ id: p.id, name: p.name, role: p.role, isBot: p.isBot })) });
    return true;
  }

  fromWorker(data) {
    if (this.closed) return;
    if (data.type === 'started') {
      for (const [id, link] of this.links) {
        link.writer = link.readsChanges ? new ViewWriter() : null;
        this.sendTo(link, { t: 'start', me: id, players: data.players });
      }
      this.on.start({ me: HOST, players: data.players });
    } else if (data.type === 'views') {
      for (const [id, view] of data.views) {
        if (id === HOST) this.on.view(view);
        else {
          const link = this.links.get(id);
          if (link) this.sendView(link, view);
        }
      }
      if (data.views.some(([, view]) => view.result)) this.reopen();
    }
  }

  input(data) {
    this.worker.postMessage({ type: 'input', id: HOST, data });
  }

  command(message) {
    this.worker.postMessage({ type: 'command', id: HOST, message });
  }

  reopen() {
    if (!this.playing) return;
    this.playing = false;
    this.announce();
  }

  fail(key) {
    if (this.closed) return;
    this.close();
    this.on.ended(key);
  }

  close() {
    if (this.closed) return;
    this.closed = true;
    clearInterval(this.pulse);
    for (const link of this.links.values()) this.sendTo(link, { t: 'closed' });
    this.worker.terminate();
    this.voice?.close();
    const { peer } = this;
    if (peer) setTimeout(() => peer.destroy(), 400);
  }
}
