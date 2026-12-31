import * as THREE from 'three';
import { createMask, createMaskCarving } from '../characters/index.js';
import { adoptLit, lit } from '../fx/lit.js';
import { getTexture } from '../textures/index.js';
import { Builder, tone } from './builder.js';

const INWARD_WALLS = { south: -1, north: 1, west: 1, east: -1, grainEast: -1 };
const OPEN_ANGLE = 1.62;
const HIDDEN = new THREE.Matrix4().makeScale(0, 0, 0);

function leafGeometry(kind) {
  const b = new Builder();
  if (kind === 'jail') {
    for (let i = 0; i < 4; i++) b.box('leaf', 0.1 + i * 0.265, 0.5, 0, 0.1, 0.98, 0.05, { color: tone('#a89078'), foot: 0.7 });
    for (const y of [0.06, 0.36, 0.66, 0.95]) b.box('leaf', 0.5, y, 0, 0.98, 0.045, 0.07, { color: tone('#8c7460') });
  } else {
    const [u0, u1] = kind === 'carved' ? [0, 1] : [0.02, 0.44];
    const [v0, v1] = kind === 'carved' ? [0, 1] : [0, 1.5];
    const color = tone(kind === 'carved' ? '#ecd0b0' : '#b8a088');
    const dim = color.map((channel) => channel * 0.6);
    for (const side of [1, -1]) {
      const z = side * 0.03;
      const [a, c] = side > 0 ? [0.01, 0.99] : [0.99, 0.01];
      b.quad('leaf', [[a, 0.012, z], [c, 0.012, z], [c, 0.995, z], [a, 0.995, z]], [0, 0, side], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], [dim, dim, color, color]);
    }
    b.box('leaf', 0.5, 0.504, 0, 0.98, 0.98, 0.06, { color: dim, skip: ['front', 'back'] });
    if (kind === 'plank') for (const y of [0.18, 0.5, 0.82]) for (const z of [-0.045, 0.045]) b.box('leaf', 0.5, y, z, 0.9, 0.06, 0.04, { color: dim });
  }
  return b.build()[0].geometry;
}

const LEAF_KIND = { double: 'carved', carved: 'carved', cellar: 'carved', plank: 'plank', jail: 'jail' };
const LEAF_MATERIAL = { carved: 'carvedDoor', plank: 'planks', jail: 'darkWood' };

export function createDoors({ layout, materials, group }) {
  const leaves = { carved: [], plank: [], jail: [] };
  const doors = new Map();
  const shardOwners = [];
  const hinge = new THREE.Matrix4();
  const turn = new THREE.Matrix4();
  const size = new THREE.Matrix4();

  for (const door of layout.doors) {
    if (door.kind === 'arch') continue;
    const kind = LEAF_KIND[door.kind];
    const base = door.axis === 'x' ? door.z : door.x;
    const swing = door.kind === 'cellar' ? -1 : INWARD_WALLS[door.wall] ?? (base >= 0 ? 1 : -1);
    const frame = new THREE.Matrix4().makeRotationY(door.axis === 'x' ? 0 : Math.PI / 2).setPosition(door.x, door.y, door.z);
    const record = { id: door.id, door, kind, frame, swing: door.axis === 'x' ? swing : swing, angle: 0, goal: 0, broken: false, leaves: [], shards: shardOwners.length };
    for (const side of [-1, 1]) {
      record.leaves.push({ side, slot: leaves[kind].length });
      leaves[kind].push(record);
      shardOwners.push(record, record);
    }
    doors.set(door.id, record);
  }

  const meshes = {};
  for (const [kind, owners] of Object.entries(leaves)) {
    const mesh = new THREE.InstancedMesh(leafGeometry(kind), materials[LEAF_MATERIAL[kind]], owners.length);
    mesh.frustumCulled = false;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    meshes[kind] = mesh;
    group.add(mesh);
  }
  const shardBuilder = new Builder();
  shardBuilder.quad('shard', [[-0.5, 0.03, 0.5], [0.42, 0.03, 0.5], [0.5, 0.03, -0.46], [-0.4, 0.03, -0.5]], [0, 1, 0], [[0.02, 0], [0.16, 0], [0.16, 0.9], [0.02, 0.9]], tone('#a88c70'));
  shardBuilder.box('shard', 0, 0, 0, 0.86, 0.05, 0.92, { color: tone('#7c6450') });
  const shards = new THREE.InstancedMesh(shardBuilder.build()[0].geometry, materials.planks, shardOwners.length);
  shards.frustumCulled = false;
  shards.receiveShadow = true;
  for (let i = 0; i < shardOwners.length; i++) shards.setMatrixAt(i, HIDDEN);
  group.add(shards);

  function pose(record) {
    const { door } = record;
    const mesh = meshes[record.kind];
    const half = door.width / 2;
    for (const leaf of record.leaves) {
      if (record.broken) {
        mesh.setMatrixAt(leaf.slot, HIDDEN);
        continue;
      }
      const angle = leaf.side < 0 ? -record.swing * record.angle : Math.PI + record.swing * record.angle;
      hinge.makeTranslation(leaf.side * (half - 0.02), 0, 0);
      turn.makeRotationY(leaf.side < 0 ? -angle * -1 : angle);
      size.makeScale(half - 0.025, door.height - 0.02, door.kind === 'cellar' ? 1.8 : 1);
      leaf.matrix = new THREE.Matrix4().copy(record.frame).multiply(hinge).multiply(turn);
      mesh.setMatrixAt(leaf.slot, hinge.copy(leaf.matrix).multiply(size));
    }
    mesh.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < 4; i++) {
      if (!record.broken) {
        shards.setMatrixAt(record.shards + i, HIDDEN);
        continue;
      }
      const spin = i * 1.9 + door.x;
      const place = new THREE.Matrix4().compose(
        new THREE.Vector3((i - 1.5) * 0.36, 0.035 + i * 0.012, record.swing * (0.5 + (i % 2) * 0.6)),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(0.03 * i, spin, 0.04)),
        new THREE.Vector3(0.26 + (i % 2) * 0.12, 1, 0.8 + (i % 3) * 0.2),
      );
      shards.setMatrixAt(record.shards + i, place.premultiply(record.frame));
    }
    shards.instanceMatrix.needsUpdate = true;
    shards.visible = [...doors.values()].some(({ broken }) => broken);
  }

  function set(id, state) {
    const record = doors.get(id);
    if (!record) return;
    record.broken = state === 'broken';
    record.goal = state === 'open' ? OPEN_ANGLE : 0;
    record.moving = true;
  }

  for (const record of doors.values()) {
    set(record.id, record.door.open ? 'open' : 'closed');
    record.angle = record.goal;
    pose(record);
  }

  return {
    doors,
    set,
    update(dt) {
      let changed = false;
      for (const record of doors.values()) {
        if (!record.moving) continue;
        const gap = record.goal - record.angle;
        record.angle = Math.abs(gap) < 0.01 ? record.goal : record.angle + gap * Math.min(1, dt * 7);
        record.moving = record.angle !== record.goal;
        pose(record);
        changed = true;
      }
      return changed;
    },
    dispose() {
      for (const mesh of [...Object.values(meshes), shards]) {
        mesh.geometry.dispose();
        mesh.dispose();
      }
    },
  };
}

function fitted(model) {
  const frame = new THREE.Group();
  const bounds = new THREE.Box3().setFromObject(model);
  const middle = bounds.getCenter(new THREE.Vector3());
  const extent = bounds.getSize(new THREE.Vector3());
  model.position.sub(new THREE.Vector3(middle.x, middle.y, bounds.min.z));
  frame.add(model);
  frame.scale.setScalar(Math.min(0.6 / extent.x, 0.62 / extent.y));
  frame.position.z = 0.032;
  adoptLit(frame);
  return frame;
}

export function createCarvings({ layout, materials, doors, group }) {
  const { map, normalMap } = getTexture('maskPlaque');
  const slots = new Map();
  const holders = new THREE.Group();
  group.add(holders);
  const cellar = doors.doors.get(layout.cellarDoor.door);
  const inverse = new THREE.Matrix4();

  for (const slot of layout.cellarDoor.slots) {
    const b = new Builder();
    b.quad('plaque', [[-0.34, -0.34, 0.03], [0.34, -0.34, 0.03], [0.34, 0.34, 0.03], [-0.34, 0.34, 0.03]], [0, 0, 1], [[0, 0], [1, 0], [1, 1], [0, 1]], [1, 1, 1]);
    const back = tone('#8c6c50');
    const edge = [[0.005, 0.01], [0.03, 0.01], [0.03, 0.99], [0.005, 0.99]];
    for (let i = 0; i < 4; i++) {
      b.within(new THREE.Matrix4().makeRotationZ((i * Math.PI) / 2), () => b.quad('plaque', [[0.34, -0.34, 0.03], [0.34, -0.34, -0.12], [0.34, 0.34, -0.12], [0.34, 0.34, 0.03]], [1, 0, 0], edge, back));
    }
    const material = lit(new THREE.MeshLambertMaterial({ map, normalMap, vertexColors: true, emissiveMap: map, emissive: 0x000000 }));
    const plaque = new THREE.Mesh(b.build()[0].geometry, material);
    plaque.receiveShadow = true;
    const holder = new THREE.Group();
    holder.position.set(slot.x, slot.y, slot.z);
    const anchor = new THREE.Object3D();
    anchor.position.z = 0.06;
    const carving = fitted(createMaskCarving(slot.mask));
    const mask = fitted(createMask(slot.mask));
    mask.visible = false;
    const bars = new THREE.Group();
    const barGeometry = new THREE.BoxGeometry(0.8, 0.09, 0.05);
    barGeometry.setAttribute('color', new THREE.Float32BufferAttribute(new Array(72).fill(0.45), 3));
    for (const roll of [0.78, -0.78]) {
      const bar = new THREE.Mesh(barGeometry, materials.darkWood);
      bar.rotation.z = roll;
      bar.position.z = roll > 0 ? 0.13 : 0.17;
      bars.add(bar);
    }
    bars.visible = false;
    holder.add(plaque, anchor, carving, mask, bars);
    holders.add(holder);
    const leaf = Math.abs(slot.x) < layout.doors.find((door) => door.id === cellar.id).width / 2 ? cellar.leaves[slot.x < 0 ? 0 : 1] : null;
    const rest = leaf && new THREE.Matrix4().multiplyMatrices(inverse.copy(leaf.matrix).invert(), new THREE.Matrix4().makeTranslation(slot.x, slot.y, slot.z));
    slots.set(slot.mask, { holder, anchor, bars, material, barGeometry, plaque, carving, mask, leaf, rest, placed: false, sealed: false, glow: 0 });
  }

  return {
    show(visible) {
      holders.visible = visible;
    },
    anchor: (id) => slots.get(id)?.anchor ?? null,
    place(id, placed = true) {
      const slot = slots.get(id);
      if (!slot) return;
      slot.placed = placed;
      slot.mask.visible = placed;
      slot.carving.visible = !placed;
    },
    setNeeded(ids) {
      for (const [id, slot] of slots) {
        slot.sealed = !ids.includes(id);
        slot.bars.visible = slot.sealed;
      }
    },
    follow() {
      for (const slot of slots.values()) {
        if (!slot.leaf) continue;
        slot.holder.matrix.multiplyMatrices(slot.leaf.matrix, slot.rest);
        slot.holder.matrix.decompose(slot.holder.position, slot.holder.quaternion, slot.holder.scale);
      }
    },
    update(dt, time) {
      for (const slot of slots.values()) {
        const pulse = 0.5 + 0.5 * Math.sin(time * 2.1);
        const goal = slot.sealed ? 0 : slot.placed ? 0.9 + pulse * 0.35 : 0.07 + pulse * 0.05;
        slot.glow += (goal - slot.glow) * Math.min(1, dt * 4);
        slot.material.emissive.setRGB(slot.glow, slot.glow * 0.6, slot.glow * 0.24);
      }
    },
    dispose() {
      for (const slot of slots.values()) {
        slot.holder.remove(slot.carving, slot.mask);
        slot.plaque.geometry.dispose();
        slot.barGeometry.dispose();
        slot.material.dispose();
      }
    },
  };
}
