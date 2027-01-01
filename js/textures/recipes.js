import * as surfaces from './surfaces.js';
import { carvedDoor, carvedFrieze, maskPlaque } from './carving.js';
import { frond, grassTuft, leafCluster, softPuff } from './foliage.js';

const SIZE = 512;

const recipes = {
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

export const PICTURES = Object.keys(recipes);
export const bake = (name) => recipes[name](SIZE);
