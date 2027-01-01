import { config } from '../config.js';
import { ViewReader } from './delta.js';
import { cleanCode, openPeer, peerIdFor } from './peer.js';
import { Voice } from './voice.js';

export class GuestSession {
  constructor({ name, code, on }) {
    this.on = on;
    this.name = name;
    this.code = cleanCode(code);
    this.isHost = false;
    this.me = null;
    this.closed = false;
    this.joined = false;
    this.heardAt = Date.now();
    this.beatAt = Date.now();
    this.loadingUntil = 0;
    this.reader = new ViewReader();
  }

  async open() {
    if (this.code.length !== config.room.codeLength) throw new Error('wrongCode');
    this.peer = await openPeer();
    if (this.closed) {
      this.peer.destroy();
      return;
    }
    this.voice = new Voice(this.peer, this.on);
    await this.connect();
    this.pulse = setInterval(() => this.beat(), 2000);
  }

  connect() {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => finish(new Error('connection')), config.room.connectSeconds * 1000);
      let done = false;
      const finish = (error) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        if (error) {
          this.close();
          reject(error);
        } else resolve();
      };
      this.peer.on('error', (error) => finish(new Error(error.type === 'peer-unavailable' ? 'wrongCode' : 'connection')));
      this.link = this.peer.connect(peerIdFor(this.code), { reliable: true, serialization: 'json' });
      this.link.on('open', () => this.send({ t: 'hello', name: this.name, changes: true }));
      this.link.on('error', () => finish(new Error('connection')));
      this.link.on('close', () => {
        finish(new Error('connection'));
        this.lost();
      });
      this.link.on('iceStateChanged', (state) => {
        if (state !== 'failed') return;
        finish(new Error('connection'));
        this.lost();
      });
      this.link.on('data', (message) => {
        this.heardAt = Date.now();
        if (message.t === 'refused') finish(new Error(message.reason === 'started' ? 'started' : 'roomFull'));
        else if (message.t === 'lobby') {
          this.joined = true;
          this.receive(message);
          finish();
        } else this.receive(message);
      });
    });
  }

  receive(message) {
    if (this.closed) return;
    if (message.t === 'lobby') {
      this.me = message.me;
      this.on.lobby(message.lobby);
      this.voice.setPeers(message.peers);
    } else if (message.t === 'start') {
      this.loadingUntil = Date.now() + config.room.loadingSeconds * 1000;
      this.reader = new ViewReader();
      this.on.start({ me: message.me, players: message.players });
    } else if (message.t === 'v') this.on.view(this.reader.read(message));
    else if (message.t === 'view') this.on.view(message.v);
    else if (message.t === 'toast') this.on.toast(message.key, message.params);
    else if (message.t === 'closed') this.lost();
  }

  lost() {
    if (this.closed || !this.joined) return;
    this.close();
    this.on.ended('error.hostLeft');
  }

  beat() {
    const now = Date.now();
    const patience = (now < this.loadingUntil ? config.room.loadingSeconds : config.room.silenceSeconds) * 1000;
    if (now - this.beatAt > 5000) this.heardAt = Math.max(this.heardAt, now - patience / 2);
    this.beatAt = now;
    this.send({ t: 'beat' });
    if (now - this.heardAt > patience) this.lost();
  }

  send(message) {
    if (this.link?.open) this.link.send(message);
  }

  input(data) {
    this.send({ t: 'in', d: data });
  }

  command(message) {
    this.send({ t: 'cmd', c: message });
  }

  pickRole(role) {
    this.send({ t: 'role', role });
  }

  close() {
    if (this.closed) return;
    this.closed = true;
    clearInterval(this.pulse);
    this.send({ t: 'bye' });
    this.voice?.close();
    const { peer } = this;
    if (peer) setTimeout(() => peer.destroy(), 400);
  }
}

export const errorKey = (error) => (['wrongCode', 'roomFull', 'started', 'browser'].includes(error.message) ? `error.${error.message}` : 'error.connection');
