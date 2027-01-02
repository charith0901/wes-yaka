import * as THREE from 'three';
import { Character } from './character.js';
import { Hands } from './hands.js';
import { Firefly } from './firefly.js';
import { createSmoke } from './effects.js';
import { retire } from '../core/renderer.js';
import { downloadModels, loadModel, loadModels, modelFor, needsDownload, useModels } from './model.js';
import { ROLE_IDS } from './villagers.js';
import { YAKA_IDS } from './yakas.js';
import { MASK_IDS } from './masks.js';
import { createMask, createMaskCarving, createProp, setItemQuality } from './items.js';

export { downloadModels, loadModel, loadModels, needsDownload, useModels };
export { ROLE_IDS, YAKA_IDS, MASK_IDS, createMask, createMaskCarving, createProp };

function level(quality) {
  if (quality === 0 || quality === 'low') return 'low';
  if (quality === 2 || quality === 'high') return 'high';
  return 'medium';
}

export function createCharacter({ role, yakaType, look, quality } = {}) {
  return new Character({ role, yakaType, look, quality: level(quality) });
}

export function createHands(kind, look) {
  return new Hands(kind, look);
}

const nextFrame = () => new Promise((resolve) => {
  setTimeout(resolve, 0);
});

// Gets everything ready that a match with these villagers can show. Any of the yakas may come, and nobody is told which.
export async function preload({ renderer, scene, camera, roles, quality, patience, onDownload, onProgress, isCancelled = () => false }) {
  const q = level(quality);
  setItemQuality(q);
  const sets = [...roles, ...YAKA_IDS, 'masks', 'props'];
  await loadModels({ kinds: sets, patience, onProgress: onDownload });
  const holder = new THREE.Group();
  const kinds = [...roles.map((role) => ({ role })), ...YAKA_IDS.map((yakaType) => ({ yakaType }))];
  const total = kinds.length + MASK_IDS.length + sets.length + 2;
  let done = 0;
  const tick = async () => {
    done += 1;
    onProgress?.(done / total);
    await nextFrame();
  };
  const characters = [];
  for (const kind of kinds) {
    const c = new Character({ ...kind, quality: q });
    characters.push(c);
    holder.add(c.group);
    await tick();
  }
  for (const id of MASK_IDS) {
    holder.add(createMask(id));
    await tick();
  }
  const firefly = new Firefly(q);
  const smoke = createSmoke();
  smoke.visible = true;
  holder.add(firefly.group, smoke);
  await tick();
  if (!isCancelled()) await renderer.compileAsync(holder, camera, scene);
  // Without this, the game stops for a moment when a player first sees a yaka.
  for (const set of sets) {
    const model = modelFor(set);
    if (model && !isCancelled()) {
      renderer.initTexture(model.map);
      if (q !== 'low') renderer.initTexture(model.normalMap);
    }
    await tick();
  }
  for (const c of characters) c.dispose();
  firefly.dispose();
  smoke.geometry.dispose();
  retire(smoke.material);
  await tick();
}
