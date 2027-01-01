import * as THREE from 'three';
import { Character } from './character.js';
import { Hands } from './hands.js';
import { Firefly } from './firefly.js';
import { createSmoke } from './effects.js';
import { fetchModels, loadModel, loadModels, useModels } from './model.js';
import { ROLE_IDS } from './villagers.js';
import { YAKA_IDS } from './yakas.js';
import { MASK_IDS } from './masks.js';
import { createMask, createMaskCarving, createProp, setItemQuality } from './items.js';

export { fetchModels, loadModel, loadModels, useModels };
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

export async function preload({ renderer, scene, camera, quality, patience, onDownload, onProgress } = {}) {
  const q = level(quality);
  setItemQuality(q);
  await loadModels({ patience, onProgress: onDownload });
  const holder = new THREE.Group();
  const kinds = [...ROLE_IDS.map((role) => ({ role })), ...YAKA_IDS.map((yakaType) => ({ yakaType }))];
  const total = kinds.length + MASK_IDS.length + 2;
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
  if (renderer && scene && camera) {
    scene.add(holder);
    await renderer.compileAsync(holder, camera, scene);
    holder.removeFromParent();
  }
  for (const c of characters) c.dispose();
  firefly.dispose();
  smoke.geometry.dispose();
  smoke.material.dispose();
  await tick();
}
