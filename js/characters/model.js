import * as THREE from 'three';
import { BONE_INDEX } from './rig.js';

const FILES = Object.fromEntries(['mahasona', 'riri', 'mohini', 'masks', 'props', 'adura', 'madinna', 'drummer', 'fisher', 'tuk', 'achchi'].map((kind) => [kind, new URL(`../../models/${kind}.glb`, import.meta.url).href]));
const TYPES = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
const WIDTH = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
const DIVISOR = { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 };

const PATIENCE = 25000;

const wanted = new URLSearchParams(globalThis.location?.search ?? '').get('yaka') !== 'old';
const models = new Map();
let enabled = wanted;

export const useModels = (on) => {
  enabled = !!on;
};

export const modelFor = (kind) => (enabled ? models.get(kind) : undefined);

function readFile(buffer) {
  const view = new DataView(buffer);
  if (view.getUint32(0, true) !== 0x46546c67) throw new Error('Not a glb file');
  const length = view.getUint32(12, true);
  const json = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 20, length)));
  return { json, start: 20 + length + 8 };
}

function readAccessor({ json, start }, buffer, index) {
  const a = json.accessors[index];
  const v = json.bufferViews[a.bufferView];
  const Type = TYPES[a.componentType];
  const size = WIDTH[a.type];
  const from = start + (v.byteOffset || 0) + (a.byteOffset || 0);
  const row = size * Type.BYTES_PER_ELEMENT;
  const stride = v.byteStride || row;
  const out = new Type(a.count * size);
  const bytes = new Uint8Array(out.buffer);
  if (stride === row) bytes.set(new Uint8Array(buffer, from, a.count * row));
  else for (let i = 0; i < a.count; i += 1) bytes.set(new Uint8Array(buffer, from + i * stride, row), i * row);
  return { array: out, size, count: a.count, scale: a.normalized ? DIVISOR[a.componentType] : 1 };
}

const bytesFrom = ({ array, size, count, scale }, width, map) => {
  const out = new Uint8Array(count * 4);
  for (let i = 0; i < count; i += 1) {
    for (let k = 0; k < width; k += 1) out[i * 4 + k] = Math.round(Math.min(1, Math.max(0, map(array[i * size + k] / scale))) * 255);
  }
  return new THREE.BufferAttribute(out, 4, true);
};

const white = (count) => new THREE.BufferAttribute(new Uint8Array(count * 4).fill(255), 4, true);

function finish(g, file, buffer, indices) {
  g.setIndex(new THREE.BufferAttribute(readAccessor(file, buffer, indices).array, 1));
  g.computeBoundingBox();
  g.computeBoundingSphere();
  return g;
}

function readGeometry(file, buffer, node) {
  const { json } = file;
  const { attributes, indices } = json.meshes[node.mesh].primitives[0];
  const read = (name) => readAccessor(file, buffer, attributes[name]);
  const plain = (name) => {
    const { array, size, count, scale } = read(name);
    if (size !== 3 || array.BYTES_PER_ELEMENT > 1) return new THREE.BufferAttribute(array, size, scale !== 1);
    const padded = new array.constructor(count * 4);
    for (let i = 0; i < array.length; i += 1) padded[i + Math.floor(i / 3)] = array[i];
    return new THREE.BufferAttribute(padded, 4, scale !== 1);
  };
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', plain('POSITION'));
  g.setAttribute('normal', plain('NORMAL'));
  g.setAttribute('uv', plain('TEXCOORD_0'));
  g.setAttribute('paint', attributes.COLOR_0 === undefined ? white(json.accessors[attributes.POSITION].count) : bytesFrom(read('COLOR_0'), 3, Math.sqrt));
  g.setAttribute('surface', bytesFrom(read('_SURFACE'), 3, (v) => v));
  if (attributes.JOINTS_0 === undefined) return finish(g, file, buffer, indices);
  const joints = json.skins[node.skin].joints.map((id) => BONE_INDEX[json.nodes[id].name]);
  if (joints.includes(undefined)) throw new Error('Unknown bone in model');
  g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(read('JOINTS_0').array).map((j) => joints[j]), 4));
  g.setAttribute('skinWeight', plain('WEIGHTS_0'));
  return finish(g, file, buffer, indices);
}

async function readTexture(file, buffer, info, color) {
  const { json, start } = file;
  const { extensions, source } = json.textures[info.index];
  const image = json.images[extensions?.EXT_texture_webp?.source ?? source];
  const view = json.bufferViews[image.bufferView];
  const blob = new Blob([new Uint8Array(buffer, start + (view.byteOffset || 0), view.byteLength)], { type: image.mimeType });
  const bitmap = await createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  const texture = new THREE.Texture(bitmap);
  texture.flipY = false;
  texture.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

async function load(kind) {
  const response = await fetch(FILES[kind], { signal: AbortSignal.timeout?.(PATIENCE) });
  if (!response.ok) throw new Error(`${response.status} ${FILES[kind]}`);
  const buffer = await response.arrayBuffer();
  const file = readFile(buffer);
  const { json } = file;
  const levels = {};
  const items = {};
  for (const node of json.nodes) {
    if (node.mesh === undefined) continue;
    const [name, level] = node.name.split('_');
    const geometry = readGeometry(file, buffer, node);
    levels[level] = geometry;
    (items[name] ||= {})[level] = geometry;
  }
  const material = json.materials[0];
  const second = material.extras?.look1;
  const [map, normalMap, secondMap] = await Promise.all([
    readTexture(file, buffer, material.pbrMetallicRoughness.baseColorTexture, true),
    readTexture(file, buffer, material.normalTexture, false),
    second === undefined ? undefined : readTexture(file, buffer, { index: second }, true),
  ]);
  return { levels, items, map, normalMap, secondMap };
}

export async function loadModels() {
  if (!enabled) return;
  await Promise.all(
    Object.keys(FILES).map(async (kind) => {
      if (models.has(kind)) return;
      try {
        models.set(kind, await load(kind));
      } catch (error) {
        console.warn(`Using the built-in ${kind}`, error);
      }
    }),
  );
}
