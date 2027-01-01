import * as THREE from 'three';
import { bake, PICTURES } from './recipes.js';

const cache = new Map();
let arrivals = null;

function toTexture({ data, width, height, srgb, repeat }) {
  const texture = new THREE.DataTexture(data, width, height, THREE.RGBAFormat);
  texture.wrapS = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  texture.wrapT = texture.wrapS;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  if (srgb) texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function keep(name, { map, normalMap }) {
  if (cache.has(name)) return;
  cache.set(name, { map: toTexture(map), normalMap: normalMap && toTexture(normalMap) });
}

// Draws every texture in the background. Without a worker they are drawn when they are first needed.
export function bakeTextures() {
  if (arrivals || !globalThis.Worker || !globalThis.OffscreenCanvas) return;
  const resolvers = new Map();
  arrivals = new Map(PICTURES.map((name) => [name, new Promise((resolve) => resolvers.set(name, resolve))]));
  const worker = new Worker(new URL('worker.js', import.meta.url), { type: 'module' });
  worker.onmessage = ({ data: { name, pictures } }) => {
    keep(name, pictures);
    resolvers.get(name)();
  };
  worker.onerror = (event) => {
    event.preventDefault();
    worker.terminate();
    for (const resolve of resolvers.values()) resolve();
  };
}

export function getTexture(name) {
  if (!cache.has(name)) keep(name, bake(name));
  return cache.get(name);
}

export async function prepareTextures(onProgress = () => {}) {
  bakeTextures();
  for (const [i, name] of PICTURES.entries()) {
    if (arrivals) await arrivals.get(name);
    else await new Promise((resolve) => setTimeout(resolve));
    getTexture(name);
    onProgress((i + 1) / PICTURES.length);
  }
}
