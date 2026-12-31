import { config } from '../config.js';

let loading = null;

export const loadPeer = () => {
  if (globalThis.peerjs) return Promise.resolve(globalThis.peerjs.Peer);
  if (!loading) {
    loading = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = new URL('../../vendor/peerjs.min.js', import.meta.url).href;
      script.onload = () => resolve(globalThis.peerjs.Peer);
      script.onerror = () => {
        loading = null;
        script.remove();
        reject(new Error('connection'));
      };
      document.head.append(script);
    });
  }
  return loading;
};

export const makeCode = () => {
  const { codeLetters, codeLength } = config.room;
  const values = crypto.getRandomValues(new Uint32Array(codeLength));
  return [...values].map((v) => codeLetters[v % codeLetters.length]).join('');
};

export const cleanCode = (text) => String(text || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, config.room.codeLength);

export const peerIdFor = (code) => config.room.prefix + code;

export const openPeer = async (id) => {
  if (!globalThis.RTCPeerConnection) throw new Error('browser');
  const Peer = await loadPeer();
  const options = { ...config.peerServer, config: { iceServers: config.iceServers }, debug: 0 };
  const peer = id ? new Peer(id, options) : new Peer(options);
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => fail(new Error('connection')), config.room.connectSeconds * 1000);
    const clear = () => {
      clearTimeout(timer);
      peer.off('open', opened);
      peer.off('error', failed);
    };
    const opened = () => {
      clear();
      resolve(peer);
    };
    const fail = (error) => {
      clear();
      peer.on('error', () => {});
      peer.destroy();
      reject(error);
    };
    const failed = (error) => fail(new Error(error.type === 'unavailable-id' ? 'taken' : error.type === 'browser-incompatible' ? 'browser' : 'connection'));
    peer.on('open', opened);
    peer.on('error', failed);
  });
};
