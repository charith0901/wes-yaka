export const config = {
  room: {
    prefix: 'wes-yaka-v1-',
    codeLength: 5,
    codeLetters: 'ABCDEFGHJKMNPQRSTUVWXYZ23456789',
    connectSeconds: 15,
    silenceSeconds: 20,
    loadingSeconds: 75,
  },
  gameServer: {
    url: './',
    sendMs: 100,
  },
  peerServer: {
    host: '0.peerjs.com',
    port: 443,
    path: '/',
    secure: true,
  },
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun.cloudflare.com:3478' },
    {
      urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'],
      username: 'peerjs',
      credential: 'peerjsp',
    },
  ],
};
