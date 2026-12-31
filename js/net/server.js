import { config } from '../config.js';
import { cleanCode, makeCode, openPeer } from './peer.js';
import { ViewReader } from './delta.js';
import { Voice } from './voice.js';

const BEAT_SECONDS = 5;
const QUIET_SECONDS = 7;
const REPEAT_MS = 500;
const RETRY_SECONDS = [0, 1, 2, 3];
const REASONS = { none: 'wrongCode', full: 'roomFull', started: 'started', taken: 'taken' };

export class ServerSession {
  constructor({ name, code, on, botNames }) {
    this.on = on;
    this.name = name;
    this.botNames = botNames;
    this.isHost = !code;
    this.code = code ? cleanCode(code) : null;
    this.me = null;
    this.token = null;
    this.voice = null;
    this.socket = null;
    this.reader = new ViewReader();
    this.samples = [];
    this.lastSample = '';
    this.sampledAt = 0;
    this.enough = false;
    this.closed = false;
  }

  async open() {
    if (this.isHost) {
      for (let attempt = 0; !this.me; attempt += 1) {
        this.code = makeCode();
        try {
          await this.connect({ t: 'create', name: this.name });
        } catch (error) {
          if (error.message !== 'taken' || attempt === 3) throw error;
        }
      }
    } else {
      if (this.code.length !== config.room.codeLength) throw new Error('wrongCode');
      await this.connect({ t: 'hello', name: this.name });
    }
    if (this.closed) return;
    this.beatAt = Date.now();
    this.beats = 0;
    this.pulse = setInterval(() => this.beat(), 1000);
    this.sender = setInterval(() => this.flush(), config.gameServer.sendMs);
    this.openVoice();
  }

  connect(first) {
    return new Promise((resolve, reject) => {
      const url = new URL(`room/${this.code}`, new URL(config.gameServer.url, document.baseURI));
      url.protocol = url.protocol === 'http:' ? 'ws:' : 'wss:';
      const socket = new WebSocket(url);
      const timer = setTimeout(() => finish(new Error('connection')), config.room.connectSeconds * 1000);
      let done = false;
      const finish = (error) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        if (error) {
          socket.close();
          reject(error);
        } else resolve();
      };
      socket.onopen = () => socket.send(JSON.stringify(first));
      socket.onmessage = ({ data }) => {
        const message = JSON.parse(data);
        this.heardAt = Date.now();
        if (message.t === 'refused') finish(new Error(REASONS[message.reason] || 'gone'));
        else if (message.t === 'welcome') {
          if (this.closed) {
            socket.send(JSON.stringify({ t: 'bye' }));
            finish(new Error('connection'));
            return;
          }
          this.me = message.me;
          this.token = message.token;
          this.socket = socket;
          this.reader = new ViewReader();
          finish();
        } else if (this.socket === socket) this.receive(message);
      };
      socket.onclose = () => {
        finish(new Error('connection'));
        if (this.socket === socket) this.dropped();
      };
    });
  }

  receive(message) {
    if (this.closed) return;
    if (message.t === 'v') this.on.view(this.reader.read(message));
    else if (message.t === 'lobby') {
      this.enough = message.lobby.players.length >= message.lobby.min;
      this.peers = message.peers;
      this.on.lobby(message.lobby);
      this.voice?.setPeers(this.peers);
    } else if (message.t === 'peers') {
      this.peers = message.peers;
      this.voice?.setPeers(this.peers);
    } else if (message.t === 'start') {
      this.reader = new ViewReader();
      this.on.start({ me: message.me, players: message.players });
    } else if (message.t === 'toast') this.on.toast(message.key, message.params);
    else if (message.t === 'closed') this.finish('error.hostLeft');
  }

  finish(key) {
    if (this.closed) return;
    this.close();
    this.on.ended(key);
  }

  async dropped() {
    this.socket = null;
    if (this.closed) return;
    const until = Date.now() + config.room.silenceSeconds * 1000;
    for (let attempt = 0; Date.now() < until; attempt += 1) {
      await new Promise((resolve) => setTimeout(resolve, 1000 * RETRY_SECONDS[Math.min(attempt, RETRY_SECONDS.length - 1)]));
      if (this.closed) return;
      try {
        await this.connect({ t: 'resume', id: this.me, token: this.token });
        if (this.voicePeer?.open) this.send({ t: 'peer', id: this.voicePeer.id });
        this.lastSample = '';
        return;
      } catch (error) {
        if (error.message !== 'connection') break;
      }
    }
    this.finish('error.connection');
  }

  async openVoice() {
    try {
      const peer = await openPeer();
      if (this.closed) {
        peer.destroy();
        return;
      }
      this.voicePeer = peer;
      peer.on('error', () => {});
      peer.on('disconnected', () => {
        setTimeout(() => !this.closed && !peer.destroyed && peer.disconnected && peer.reconnect(), 1500);
      });
      this.voice = new Voice(peer, this.on);
      this.voice.setPeers(this.peers || []);
      this.send({ t: 'peer', id: peer.id });
    } catch {
      this.voice = null;
    }
  }

  beat() {
    const now = Date.now();
    if (now - this.beatAt > 3000) this.heardAt = now;
    this.beatAt = now;
    this.beats += 1;
    if (this.beats % BEAT_SECONDS === 0) this.send({ t: 'beat' });
    const { socket } = this;
    if (!socket || now - this.heardAt < QUIET_SECONDS * 1000) return;
    socket.onclose = null;
    socket.close();
    this.dropped();
  }

  send(message) {
    if (this.socket?.readyState === WebSocket.OPEN) this.socket.send(JSON.stringify(message));
  }

  flush() {
    if (!this.samples.length) return;
    this.send({ t: 'in', d: this.samples });
    this.samples = [];
  }

  input(data) {
    const text = JSON.stringify(data);
    const now = Date.now();
    if (text === this.lastSample && now - this.sampledAt < REPEAT_MS) return;
    this.sampledAt = now;
    this.lastSample = text;
    this.samples.push(data);
    if (this.samples.length > 4) this.samples.shift();
  }

  command(message) {
    this.flush();
    this.send({ t: 'cmd', c: message });
  }

  pickRole(role) {
    this.send({ t: 'role', role });
  }

  addBot() {
    this.send({ t: 'addBot', names: this.botNames() });
  }

  removeBot(id) {
    this.send({ t: 'removeBot', id });
  }

  start() {
    if (this.enough) this.send({ t: 'start' });
    return this.enough;
  }

  close() {
    if (this.closed) return;
    this.closed = true;
    clearInterval(this.pulse);
    clearInterval(this.sender);
    this.send({ t: 'bye' });
    this.socket?.close();
    this.voice?.close();
    const peer = this.voicePeer;
    if (peer) setTimeout(() => peer.destroy(), 400);
  }
}
