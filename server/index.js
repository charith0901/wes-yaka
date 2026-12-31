import { Room } from './room.js';

const LEFT_PAGE = 1001;
const ROOM_PATH = /^\/room\/([A-Z2-9]{5})$/;

const allowed = (request, env) => {
  const origin = request.headers.get('Origin');
  return origin === new URL(request.url).origin || env.ALLOWED_ORIGINS.split(',').includes(origin);
};

export default {
  async fetch(request, env) {
    const found = ROOM_PATH.exec(new URL(request.url).pathname);
    if (!found) return new Response('Not found', { status: 404 });
    if (request.headers.get('Upgrade') !== 'websocket') return new Response('Expected a WebSocket', { status: 426 });
    if (!allowed(request, env)) return new Response('Forbidden', { status: 403 });
    return env.ROOMS.get(env.ROOMS.idFromName(found[1])).fetch(request);
  },
};

export class RoomObject {
  constructor() {
    this.room = null;
  }

  async fetch(request) {
    const [, code] = ROOM_PATH.exec(new URL(request.url).pathname);
    this.room ||= new Room({ code });
    const { 0: client, 1: socket } = new WebSocketPair();
    socket.accept();
    const link = {
      send: (text) => {
        if (socket.readyState === WebSocket.OPEN) socket.send(text);
      },
      close: () => {
        if (socket.readyState === WebSocket.OPEN) socket.close(1000);
      },
    };
    this.room.attach(link);
    socket.addEventListener('message', ({ data }) => this.room.receive(link, data));
    socket.addEventListener('close', ({ code }) => {
      link.close();
      if (code === LEFT_PAGE && link.player) this.room.leave(link.player);
      else this.room.detach(link);
    });
    socket.addEventListener('error', () => this.room.detach(link));
    return new Response(null, { status: 101, webSocket: client });
  }
}
