import * as THREE from 'three';
import { isPhone } from '../fx/quality.js';
import { BONE_INDEX } from './rig.js';

// Size in bytes and start of the SHA-1 of each models/<kind>.glb.gz, written by tools/pack.mjs.
// They download in this order. The lobby needs the villagers first.
const FILES = {
  adura: [512703, 'b9901507'],
  madinna: [637914, '7390b473'],
  drummer: [757718, '2944a5c6'],
  fisher: [562806, '0f9152c1'],
  tuk: [551009, '718db6af'],
  achchi: [644706, '2b551532'],
  masks: [2008187, '546e7a9f'],
  props: [765995, '76561827'],
  mahasona: [1018865, 'de4f4971'],
  riri: [850298, 'd03bfbbc'],
  mohini: [650759, '9c409d4e'],
};
const TYPES = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
const WIDTH = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
const DIVISOR = { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 };

const STALL = 20000;
const SLOW = 8000;
const TRIES = 3;
const AT_ONCE = 3;
const STORE = 'yaka-models';

const wanted = new URLSearchParams(globalThis.location?.search ?? '').get('yaka') !== 'old';
const models = new Map();
const files = new Map();
const received = new Map();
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

const pictures = new Map();
const AS_STORED = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' };

// A phone gets pictures of half the width and height, which take a quarter of the graphics memory.
async function decode(blob) {
  const picture = await createImageBitmap(blob, AS_STORED);
  if (!isPhone()) return picture;
  const small = await createImageBitmap(picture, { ...AS_STORED, resizeWidth: picture.width / 2, resizeHeight: picture.height / 2, resizeQuality: 'high' });
  picture.close();
  return small;
}

async function readTexture(file, buffer, info, color) {
  const { json, start } = file;
  const { extensions, source } = json.textures[info.index];
  const image = json.images[extensions?.EXT_texture_webp?.source ?? source];
  const view = json.bufferViews[image.bufferView];
  const blob = new Blob([new Uint8Array(buffer, start + (view.byteOffset || 0), view.byteLength)], { type: image.mimeType });
  const texture = new THREE.Texture(await decode(blob));
  texture.flipY = false;
  texture.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  // The graphics chip has its own copy now. An unpacked picture takes 4 MB, the blob about 0.1 MB.
  texture.onUpdate = () => {
    texture.image.close();
    texture.image = null;
  };
  pictures.set(texture, blob);
  return texture;
}

// A phone can take the graphics chip away from a page in the background. Its pictures have to be unpacked again after that.
export const restorePictures = () => Promise.all([...pictures].map(async ([texture, blob]) => {
  texture.image ??= await decode(blob);
  texture.needsUpdate = true;
}));

const urlOf = (kind) => new URL(`../../models/${kind}.glb.gz?v=${FILES[kind][1]}`, import.meta.url).href;

const openStore = () => globalThis.caches?.open(STORE).catch(() => undefined);

async function download(kind) {
  const control = new AbortController();
  let timer;
  const watch = () => {
    clearTimeout(timer);
    timer = setTimeout(() => control.abort(new Error('The download stopped')), STALL);
  };
  try {
    watch();
    const response = await fetch(urlOf(kind), { signal: control.signal });
    if (!response.ok) throw new Error(`${response.status} ${kind}`);
    const parts = [];
    const reader = response.body.getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      watch();
      parts.push(value);
      received.set(kind, (received.get(kind) || 0) + value.length);
    }
    return await new Blob(parts).arrayBuffer();
  } catch (error) {
    received.delete(kind);
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

// A host may also unpack the file by itself, so look at the first bytes.
async function unzip(buffer) {
  const [first, second] = new Uint8Array(buffer, 0, 2);
  if (first !== 0x1f || second !== 0x8b) return buffer;
  return new Response(new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}

async function obtain(kind) {
  const url = urlOf(kind);
  const store = await openStore();
  const kept = await store?.match(url).catch(() => undefined);
  if (kept) {
    const buffer = await kept.arrayBuffer();
    if (buffer.byteLength === FILES[kind][0]) return buffer;
  }
  for (let attempt = 1; ; attempt += 1) {
    try {
      const buffer = await download(kind);
      if (buffer.byteLength !== FILES[kind][0]) console.warn(`${kind} is not the expected size`);
      else store?.put(url, new Response(buffer.slice(0))).then(() => tidy(store)).catch(() => {});
      return buffer;
    } catch (error) {
      if (attempt === TRIES) throw error;
      await new Promise((resolve) => setTimeout(resolve, 1000 * attempt));
    }
  }
}

async function tidy(store) {
  const current = new Set(Object.keys(FILES).map(urlOf));
  for (const { url } of await store.keys()) if (!current.has(url)) await store.delete(url);
}

let running = 0;
const queue = [];
let urgent = [];

const next = () => {
  while (running < AT_ONCE && queue.length) {
    running += 1;
    const at = queue.findIndex(({ kind }) => urgent.includes(kind));
    const [{ start }] = queue.splice(Math.max(0, at), 1);
    start().finally(() => {
      running -= 1;
      next();
    });
  }
};

// Starts downloading every model that is not here yet. Safe to call again: a file is never fetched twice at once.
export function fetchModels() {
  if (!enabled) return;
  for (const kind of Object.keys(FILES)) {
    if (models.has(kind) || files.has(kind)) continue;
    const file = { buffer: null };
    files.set(kind, file);
    file.done = new Promise((resolve) => {
      const start = () => obtain(kind).then(
        (buffer) => {
          file.buffer = buffer;
          received.set(kind, FILES[kind][0]);
        },
        (error) => {
          files.delete(kind);
          console.warn(`Could not download ${kind}`, error);
        },
      ).then(resolve);
      queue.push({ kind, start });
    });
  }
  next();
}

function downloaded(kinds) {
  let loaded = 0;
  let size = 0;
  for (const kind of kinds) {
    const [bytes] = FILES[kind];
    size += bytes;
    loaded += models.has(kind) ? bytes : Math.min(bytes, received.get(kind) || 0);
  }
  return { loaded, size };
}

async function build(buffer) {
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

const unpacking = new Map();

function unpack(kind) {
  if (!unpacking.has(kind)) unpacking.set(kind, unpackNow(kind).finally(() => unpacking.delete(kind)));
  return unpacking.get(kind);
}

async function unpackNow(kind) {
  if (models.has(kind)) return;
  const file = files.get(kind);
  if (!file?.buffer) {
    console.warn(`Using the built-in ${kind}`);
    return;
  }
  try {
    models.set(kind, await build(await unzip(file.buffer)));
  } catch (error) {
    console.warn(`Using the built-in ${kind}`, error);
    received.delete(kind);
    await (await openStore())?.delete(urlOf(kind));
  }
  files.delete(kind);
}

// True when a model still has to come from the internet.
export async function needsDownload() {
  if (!enabled) return false;
  const store = await openStore();
  const kept = new Set((await store?.keys().catch(() => []))?.map(({ url }) => url));
  return Object.keys(FILES).some((kind) => !kept.has(urlOf(kind)));
}

// Waits until the files of these kinds are here or have failed, for at most `patience` ms.
export async function downloadModels({ kinds = Object.keys(FILES), patience, onProgress } = {}) {
  if (!enabled) return;
  urgent = kinds;
  fetchModels();
  let most = -1;
  let movedAt = performance.now();
  const report = () => {
    const { loaded, size } = downloaded(kinds);
    if (loaded > most) {
      most = loaded;
      movedAt = performance.now();
    }
    onProgress?.({ loaded: most, size, slow: most < size && performance.now() - movedAt > SLOW });
  };
  report();
  const timer = setInterval(report, 100);
  let limit;
  await Promise.race([
    Promise.all(kinds.map((kind) => files.get(kind)?.done)),
    new Promise((resolve) => {
      if (patience !== undefined) limit = setTimeout(resolve, patience);
    }),
  ]);
  clearInterval(timer);
  clearTimeout(limit);
  report();
}

// Uses the models that have arrived in time. Files that come later are used in the next match.
export async function loadModels({ kinds = Object.keys(FILES), patience = 60000, onProgress } = {}) {
  if (!enabled) return;
  await downloadModels({ kinds, patience, onProgress });
  await Promise.all(kinds.map(unpack));
}

// Waits for one model only. Resolves without it when the download fails, and the built-in shape is used.
export async function loadModel(kind) {
  if (!enabled || models.has(kind)) return;
  fetchModels();
  await files.get(kind)?.done;
  await unpack(kind);
}
