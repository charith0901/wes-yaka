const CACHE = 'wes-yaka-46cfb16ba1';
const PATIENCE = 4000;
const FILES = [
  './',
  './audio/voice/lines-en.bin',
  './audio/voice/lines-si.bin',
  './audio/voice/lines.json',
  './audio/voice/voices.json',
  './css/ui.css',
  './fonts/abhaya-libre-latin-800-normal.woff2',
  './fonts/abhaya-libre-sinhala-800-normal.woff2',
  './fonts/noto-sans-sinhala-latin-400-normal.woff2',
  './fonts/noto-sans-sinhala-latin-700-normal.woff2',
  './fonts/noto-sans-sinhala-sinhala-400-normal.woff2',
  './fonts/noto-sans-sinhala-sinhala-700-normal.woff2',
  './icons/favicon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './images/guide/escape.webp',
  './images/guide/find.webp',
  './images/guide/free.webp',
  './images/guide/lamp.webp',
  './images/guide/look.webp',
  './images/guide/move.webp',
  './images/guide/place.webp',
  './images/guide/throw.webp',
  './images/guide/torch.webp',
  './images/splash/night.webp',
  './images/splash/yaka.webp',
  './index.html',
  './js/audio/bank.js',
  './js/audio/drums.js',
  './js/audio/index.js',
  './js/audio/rain.js',
  './js/audio/render.js',
  './js/audio/sounds.js',
  './js/audio/strokes.js',
  './js/audio/synth.js',
  './js/audio/voices.js',
  './js/audio/worker.js',
  './js/bots/bots.js',
  './js/characters/anatomy.js',
  './js/characters/animator.js',
  './js/characters/atlas.js',
  './js/characters/builder.js',
  './js/characters/character.js',
  './js/characters/effects.js',
  './js/characters/firefly.js',
  './js/characters/gestures.js',
  './js/characters/hands.js',
  './js/characters/index.js',
  './js/characters/items.js',
  './js/characters/masks.js',
  './js/characters/material.js',
  './js/characters/model.js',
  './js/characters/props.js',
  './js/characters/rig.js',
  './js/characters/shapes.js',
  './js/characters/villagers.js',
  './js/characters/yakas.js',
  './js/config.js',
  './js/core/actors.js',
  './js/core/camp.js',
  './js/core/game.js',
  './js/core/hiding.js',
  './js/core/host-worker.js',
  './js/core/input.js',
  './js/core/kit.js',
  './js/core/match.js',
  './js/core/nav.js',
  './js/core/renderer.js',
  './js/core/rules.js',
  './js/fx/footprints.js',
  './js/fx/glow.js',
  './js/fx/index.js',
  './js/fx/lighting.js',
  './js/fx/lit.js',
  './js/fx/particles.js',
  './js/fx/quality.js',
  './js/fx/rain.js',
  './js/fx/sky.js',
  './js/fx/torches.js',
  './js/lang.js',
  './js/main.js',
  './js/net/delta.js',
  './js/net/guest.js',
  './js/net/host.js',
  './js/net/peer.js',
  './js/net/voice.js',
  './js/textures/bake.js',
  './js/textures/carving.js',
  './js/textures/foliage.js',
  './js/textures/index.js',
  './js/textures/noise.js',
  './js/textures/recipes.js',
  './js/textures/surfaces.js',
  './js/textures/worker.js',
  './js/ui/backdrop.js',
  './js/ui/controls.js',
  './js/ui/dom.js',
  './js/ui/faces.js',
  './js/ui/hud.js',
  './js/ui/icons.js',
  './js/ui/index.js',
  './js/ui/keys.js',
  './js/ui/map.js',
  './js/ui/screens.js',
  './js/ui/wheel.js',
  './js/world/builder.js',
  './js/world/campfire.js',
  './js/world/containers.js',
  './js/world/doors.js',
  './js/world/index.js',
  './js/world/layout.js',
  './js/world/materials.js',
  './js/world/merge.js',
  './js/world/props.js',
  './js/world/storage.js',
  './js/world/structure.js',
  './js/world/yard.js',
  './manifest.webmanifest',
  './models/achchi.glb.gz',
  './models/adura.glb.gz',
  './models/drummer.glb.gz',
  './models/fisher.glb.gz',
  './models/madinna.glb.gz',
  './models/mahasona.glb.gz',
  './models/masks.glb.gz',
  './models/mohini.glb.gz',
  './models/props.glb.gz',
  './models/riri.glb.gz',
  './models/tuk.glb.gz',
  './tools/pack.mjs',
  './tools/vendor-three.mjs',
  './vendor/peerjs.min.js',
  './vendor/three.min.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => Promise.allSettled(FILES.map((file) => cache.add(new Request(file, { cache: 'reload' })))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(names.filter((name) => name.startsWith('wes-yaka-') && name !== CACHE).map((name) => caches.delete(name))))
      .then(() => self.clients.claim()),
  );
});

const fromCache = async (request) => {
  const cache = await caches.open(CACHE);
  return cache.match(request, { ignoreSearch: true });
};

const fromNetwork = async (request) => {
  const response = await fetch(request);
  if (response.ok && response.status === 200) {
    const cache = await caches.open(CACHE);
    const { origin, pathname } = new URL(request.url);
    await cache.put(origin + pathname, response.clone());
  }
  return response;
};

const answer = async (request) => {
  const network = fromNetwork(request);
  const slow = new Promise((resolve) => {
    setTimeout(resolve, PATIENCE);
  });
  try {
    const first = await Promise.race([network, slow]);
    if (first) return first;
  } catch {
    return (await fromCache(request)) || Response.error();
  }
  return (await fromCache(request)) || network;
};

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  event.respondWith(answer(request));
});
