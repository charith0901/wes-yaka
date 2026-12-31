import * as surfaces from './surfaces.js';
import { carvedDoor, carvedFrieze, maskPlaque } from './carving.js';
import { frond, grassTuft, leafCluster, softPuff } from './foliage.js';

const builders = {
  plaster: (size) => surfaces.plaster(size),
  darkWood: (size) => surfaces.darkWood(size / 2),
  planks: (size) => surfaces.planks(size),
  clay: (size) => surfaces.clay(size / 2),
  floorTile: (size) => surfaces.floorTile(size),
  roofTile: (size) => surfaces.roofTile(size),
  stone: (size) => surfaces.stone(size),
  earth: (size) => surfaces.earth(size),
  bark: (size) => surfaces.bark(size / 2),
  thatch: (size) => surfaces.thatch(size / 2),
  carvedDoor: (size) => carvedDoor(size * 2),
  carvedFrieze: (size) => carvedFrieze(size),
  maskPlaque: (size) => maskPlaque(size / 2),
  frond: (size) => ({ map: frond(size) }),
  leafCluster: (size) => ({ map: leafCluster(size / 2) }),
  grassTuft: (size) => ({ map: grassTuft(size / 4) }),
  puff: (size) => ({ map: softPuff(size / 4) }),
};

const cache = new Map();
let bakeSize = 512;

export function setTextureSize(size) {
  if (size === bakeSize) return;
  disposeTextures();
  bakeSize = size;
}

export function getTexture(name) {
  if (!cache.has(name)) cache.set(name, builders[name](bakeSize));
  return cache.get(name);
}

export async function prepareTextures(onProgress = () => {}) {
  const names = Object.keys(builders);
  for (let i = 0; i < names.length; i++) {
    getTexture(names[i]);
    onProgress((i + 1) / names.length);
    await new Promise((resolve) => setTimeout(resolve));
  }
}

export function disposeTextures() {
  for (const { map, normalMap } of cache.values()) {
    map.dispose();
    normalMap?.dispose();
  }
  cache.clear();
}
