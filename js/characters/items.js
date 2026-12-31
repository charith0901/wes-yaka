import * as THREE from 'three';
import { sharedMaterial } from './material.js';
import { maskGeometry, maskCenter, MASK_IDS } from './masks.js';
import { modelFor } from './model.js';
import { propGeometry } from './props.js';

let currentQuality = 'medium';

export function setItemQuality(quality) {
  currentQuality = quality;
}

const maskDetail = () => ({ low: 0.45, medium: 0.6, high: 0.85 })[currentQuality];
const propDetail = () => (currentQuality === 'low' ? 0.6 : 0.85);

function wrap(geometry, name, set) {
  const mesh = new THREE.Mesh(geometry, sharedMaterial(currentQuality, set));
  mesh.name = name;
  mesh.castShadow = true;
  mesh.receiveShadow = false;
  return mesh;
}

export function createMask(id) {
  if (!MASK_IDS.includes(id)) throw new Error(`Unknown mask ${id}`);
  const model = modelFor('masks')?.items[id];
  const mesh = wrap(model ? model[currentQuality] : maskGeometry(id, maskDetail()), `mask-${id}`, model && 'masks');
  mesh.userData.center = maskCenter(id);
  return mesh;
}

export function createMaskCarving(id) {
  if (!MASK_IDS.includes(id)) throw new Error(`Unknown mask ${id}`);
  const mesh = wrap(maskGeometry(id, Math.min(0.5, maskDetail()), true), `carving-${id}`);
  mesh.castShadow = false;
  mesh.userData.center = maskCenter(id);
  return mesh;
}

export function createProp(type) {
  const model = modelFor('props')?.items[type];
  return wrap(model ? model[currentQuality] : propGeometry(type, propDetail()), `prop-${type}`, model && 'props');
}

const HOLD = {
  mask: { scale: 0.62, y: -0.15 },
  pot: { scale: 0.95, y: -0.1 },
  coconut: { scale: 1, y: -0.09 },
  stone: { scale: 1, y: -0.045 },
  net: { scale: 1, y: -0.08 },
  chilli: { scale: 0.95, y: -0.08 },
  incense: { scale: 0.95, y: -0.325 },
  rope: { scale: 0.75, y: -0.05 },
  lamp: { scale: 1, y: 0.01 },
  drum: { scale: 0.5, y: -0.06 },
  key: { scale: 1, y: -0.15 },
};

export function parseCarrying(carrying) {
  if (!carrying) return [];
  const list = Array.isArray(carrying) ? carrying : [carrying];
  return list.filter(Boolean).slice(0, 3).map((item) => {
    const id = typeof item === 'string' ? item : item.id;
    return { id, mask: typeof item === 'string' ? MASK_IDS.includes(id) : item.kind === 'mask' };
  });
}

export function createHeld(item) {
  const holder = new THREE.Group();
  const mesh = item.mask ? createMask(item.id) : createProp(item.id);
  const hold = item.mask ? HOLD.mask : HOLD[item.id] || HOLD.pot;
  mesh.scale.setScalar(hold.scale);
  mesh.position.y = hold.y;
  holder.add(mesh);
  return holder;
}
