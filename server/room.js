import { config } from '../js/config.js';
import { ROLES, RULES, roleSeats, withLooks } from '../js/core/rules.js';
import { Runner } from '../js/core/runner.js';
import { ViewWriter } from '../js/net/delta.js';

const HOST = 'host';
const IDLE_SECONDS = 3600;
const MESSAGE_LIMIT = 4096;
const MESSAGES_PER_SECOND = 60;
const QUEUE_LIMIT = 6;

const cleanName = (name) => String(name ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 14);

export class Room {
  constructor({ code }) {
    this.code = code;
    this.players = [];
    this.playing = false;
    this.nextGuest = 1;
    this.nextBot = 1;
    this.touchedAt = Date.now();
    this.loadingUntil = 0;
    this.pulse = null;
    this.runner = new Runner({
      onStarted: (players) => this.started(players),
      onViews: (views) => this.views(views),
    });
    this.runner.onStep = () => this.applyQueued();
  }

  attach(link) {
    link.player = null;
    link.count = 0;
    link.countFrom = Date.now();
  }

  receive(link, text) {
    if (typeof text !== 'string' || text.length > MESSAGE_LIMIT) return;
    const now = Date.now();
    if (now - link.countFrom > 1000) {
      link.count = 0;
      link.countFrom = now;
    }
    link.count += 1;
    if (link.count > MESSAGES_PER_SECOND) return;
    let message;
    try {
      message = JSON.parse(text);
    } catch {
      return;
    }
    if (!message || typeof message !== 'object') return;
    const { player } = link;
    if (!player) {
      this.enter(link, message);
      return;
    }
    player.heardAt = now;
    if (message.t !== 'beat') this.touchedAt = now;
    if (message.t === 'in') this.queue(player, message.d);
    else if (message.t === 'cmd') this.command(player, message.c);
    else if (message.t === 'role') this.pickRole(player, message.role);
    else if (message.t === 'peer') this.setPeer(player, message.id);
    else if (message.t === 'bye') this.leave(player);
    else if (player.isHost) this.hostMessage(message);
  }

  hostMessage(message) {
    if (message.t === 'addBot') this.addBot(message.names);
    else if (message.t === 'removeBot') this.removeBot(message.id);
    else if (message.t === 'start') this.start();
  }

  enter(link, message) {
    if (message.t === 'create') {
      if (this.players.length) this.refuse(link, 'taken');
      else {
        this.pulse = setInterval(() => this.beat(), 2000);
        this.welcome(link, this.addPlayer({ id: HOST, name: message.name, isHost: true }));
      }
    } else if (message.t === 'resume') this.resume(link, message);
    else if (message.t === 'hello') {
      if (!this.players.length) this.refuse(link, 'none');
      else if (this.playing) this.refuse(link, 'started');
      else if (!this.makeSpace()) this.refuse(link, 'full');
      else {
        const player = this.addPlayer({ id: `guest${this.nextGuest}`, name: message.name });
        this.nextGuest += 1;
        this.toastAll('toast.playerJoined', { name: player.name }, player);
        this.welcome(link, player);
      }
    }
  }

  welcome(link, player) {
    this.join(link, player);
    this.send(player, { t: 'welcome', me: player.id, token: player.token });
    this.announce();
  }

  resume(link, { id, token }) {
    const player = this.players.find((p) => p.id === id && !p.isBot);
    if (!player || player.token !== token) {
      this.refuse(link, 'gone');
      return;
    }
    const old = player.link;
    this.join(link, player);
    if (old) {
      old.player = null;
      old.close();
    }
    this.send(player, { t: 'welcome', me: player.id, token: player.token });
    this.runner.setAway(player.id, false);
    if (this.playing) this.send(player, { t: 'peers', peers: this.peerList(player.id) });
    else this.announce();
  }

  join(link, player) {
    link.player = player;
    player.link = link;
    player.heardAt = Date.now();
    player.lostAt = null;
    player.writer = new ViewWriter();
    player.queue = [];
  }

  detach(link) {
    const { player } = link;
    if (!player || player.link !== link) return;
    player.link = null;
    player.lostAt = Date.now();
    this.runner.setAway(player.id, true);
  }

  refuse(link, reason) {
    link.send(JSON.stringify({ t: 'refused', reason }));
    link.close();
  }

  addPlayer({ id, name, isHost = false, isBot = false }) {
    const role = this.spareRole();
    const player = { id, name: this.uniqueName(cleanName(name) || '?'), role, isHost, isBot, peerId: null, link: null, lostAt: null, token: isBot ? null : crypto.randomUUID() };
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

  makeSpace() {
    if (this.players.length < RULES.maxPlayers) return true;
    const bot = this.players.findLast((p) => p.isBot);
    if (!bot) return false;
    this.players = this.players.filter((p) => p !== bot);
    return true;
  }

  addBot(names) {
    if (this.playing || this.players.length >= RULES.maxPlayers) return;
    const used = new Set(this.players.map((p) => p.name));
    const offered = Array.isArray(names) ? names.slice(0, 12).map(cleanName).filter(Boolean) : [];
    const name = offered.find((n) => !used.has(n)) || `Bot ${this.nextBot}`;
    this.addPlayer({ id: `bot${this.nextBot}`, name, isBot: true });
    this.nextBot += 1;
    this.announce();
  }

  removeBot(id) {
    if (this.playing) return;
    this.players = this.players.filter((p) => !(p.id === id && p.isBot));
    this.announce();
  }

  pickRole(player, role) {
    if (this.playing || !ROLES.includes(role)) return;
    if (player.role === role) return;
    const holders = this.players.filter((p) => p.role === role);
    const bot = holders.find((p) => p.isBot);
    if (!bot && holders.length >= roleSeats(this.players.length)) return;
    if (bot) bot.role = player.role;
    player.role = role;
    this.announce();
  }

  setPeer(player, id) {
    if (typeof id !== 'string' || id.length > 64) return;
    player.peerId = id;
    for (const p of this.players) this.send(p, { t: 'peers', peers: this.peerList(p.id) });
  }

  peerList(except) {
    return this.players.filter((p) => p.peerId && p.id !== except).map((p) => ({ id: p.id, peerId: p.peerId }));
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
    if (this.playing) return;
    this.settleRoles();
    for (const p of this.players) this.send(p, { t: 'lobby', me: p.id, lobby: this.lobbyFor(p.id), peers: this.peerList(p.id) });
  }

  toastAll(key, params, except = null) {
    for (const p of this.players) if (p !== except) this.send(p, { t: 'toast', key, params });
  }

  send(player, message) {
    player.link?.send(JSON.stringify(message));
  }

  leave(player) {
    if (!this.players.includes(player)) return;
    const { link } = player;
    player.link = null;
    if (link) {
      link.player = null;
      link.close();
    }
    if (player.isHost) {
      this.end();
      return;
    }
    this.players = this.players.filter((p) => p !== player);
    this.toastAll('toast.playerLeft', { name: player.name });
    if (this.playing) this.runner.leave(player.id);
    else this.announce();
  }

  end() {
    clearInterval(this.pulse);
    this.pulse = null;
    this.runner.stop();
    this.playing = false;
    const { players } = this;
    this.players = [];
    for (const p of players) {
      this.send(p, { t: 'closed' });
      if (p.link) p.link.player = null;
      p.link?.close();
    }
  }

  beat() {
    const now = Date.now();
    if (now - this.touchedAt > IDLE_SECONDS * 1000) {
      this.end();
      return;
    }
    const { silenceSeconds, loadingSeconds } = config.room;
    const patience = (now < this.loadingUntil ? loadingSeconds : silenceSeconds) * 1000;
    for (const p of [...this.players]) {
      if (p.isBot) continue;
      this.send(p, { t: 'beat' });
      if (p.link ? now - p.heardAt > patience : now - p.lostAt > silenceSeconds * 1000) this.leave(p);
    }
  }

  start() {
    if (this.playing || this.players.length < RULES.minPlayers) return;
    this.playing = true;
    this.loadingUntil = Date.now() + config.room.loadingSeconds * 1000;
    for (const p of this.players) {
      p.writer = new ViewWriter();
      p.queue = [];
    }
    this.runner.start(this.players.map((p) => ({ id: p.id, name: p.name, role: p.role, isBot: p.isBot })));
  }

  started(players) {
    for (const p of this.players) {
      this.send(p, { t: 'start', me: p.id, players });
      if (!p.isBot && !p.link) this.runner.setAway(p.id, true);
    }
  }

  views(views) {
    for (const [id, view] of views) {
      const player = this.players.find((p) => p.id === id);
      if (player?.link) this.send(player, player.writer.write(view));
    }
    if (this.playing && this.runner.match.result) {
      this.playing = false;
      this.announce();
    }
  }

  queue(player, samples) {
    if (!this.playing || !Array.isArray(samples)) return;
    this.runner.loading.delete(player.id);
    player.queue.push(...samples.slice(0, QUEUE_LIMIT));
    while (player.queue.length > QUEUE_LIMIT) this.runner.input(player.id, player.queue.shift());
  }

  applyQueued() {
    for (const p of this.players) if (p.queue?.length) this.runner.input(p.id, p.queue.shift());
  }

  command(player, message) {
    if (!this.playing) return;
    while (player.queue.length) this.runner.input(player.id, player.queue.shift());
    this.runner.command(player.id, message);
  }
}
