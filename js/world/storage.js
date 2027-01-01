import * as THREE from 'three';
import { Builder, tone } from './builder.js';
import { containers } from './containers.js';

const LEAF_OPEN = 1.9;
const LID_OPEN = 1.45;
const CLOTH_OPEN = 0.24;
const WOOD = tone('#d8b494');
const DARK = tone('#8c7460');
const BRASS = tone('#b98a3a', 2.4);
const FOLDS = 14;

const build = {
  leaf(b) {
    for (const side of [1, -1]) {
      const z = side * 0.014;
      const [a, c] = side > 0 ? [0, 1] : [1, 0];
      b.quad('leaf', [[a, 0, z], [c, 0, z], [c, 1, z], [a, 1, z]], [0, 0, side], [[0.02, 0.01], [0.98, 0.01], [0.98, 0.99], [0.02, 0.99]], WOOD);
      b.box('leaf', 0.92, 0.5, side * 0.028, 0.06, 0.05, 0.03, { color: BRASS });
    }
    b.box('leaf', 0.5, 0.5, 0, 1, 1, 0.027, { color: DARK, skip: ['front', 'back'] });
  },
  lid(b) {
    b.box('lid', 0, 0.5, 0.5, 1, 1, 1, { color: DARK });
    for (const x of [-0.36, 0, 0.36]) b.box('lid', x, 0.5, 1, 0.05, 1, 0.024, { color: BRASS });
  },
  drawer(b) {
    b.box('drawer', 0, 0.5, 0, 1, 1, 0.03, { color: WOOD });
    b.box('drawer', 0, 0.06, -0.5, 0.94, 0.06, 1, { color: DARK });
    for (const side of [-1, 1]) {
      b.box('drawer', side * 0.46, 0.42, -0.5, 0.04, 0.7, 1, { color: DARK });
      b.box('drawer', side * 0.22, 0.5, 0.03, 0.12, 0.14, 0.04, { color: BRASS });
    }
  },
  cloth(b) {
    const bright = tone('#a8483a');
    const dull = tone('#6c2a24');
    for (let i = 0; i < FOLDS; i++) {
      const at = (k) => [k / FOLDS, 0.035 * Math.sin(k * 1.9)];
      const [x0, z0] = at(i);
      const [x1, z1] = at(i + 1);
      const shade = i % 2 ? bright : dull;
      for (const side of [1, -1]) {
        const [p, q, zp, zq] = side > 0 ? [x0, x1, z0, z1] : [x1, x0, z1, z0];
        b.quad('cloth', [[p, 0, zp], [q, 0, zq], [q, 1, zq], [p, 1, zp]], [0, 0, side], [[p, 0], [q, 0], [q, 2], [p, 2]], shade);
      }
    }
  },
};

const MATERIAL = { leaf: 'carvedDoor', lid: 'darkWood', drawer: 'darkWood', cloth: 'cloth' };

export function createStorage({ materials, group }) {
  const owners = { leaf: [], lid: [], drawer: [], cloth: [] };
  const records = new Map();
  const local = new THREE.Matrix4();
  const spin = new THREE.Matrix4();
  const size = new THREE.Matrix4();

  for (const container of containers) {
    const frame = new THREE.Matrix4().makeRotationY(container.yaw).setPosition(container.x, container.y, container.z);
    const part = Object.keys(owners).find((name) => container.shape[name]);
    const record = { part, frame, spec: container.shape[part], open: 0, goal: 0, slots: [] };
    for (const side of part === 'leaf' || part === 'cloth' ? [-1, 1] : [0]) record.slots.push({ side, index: owners[part].push(record) - 1 });
    records.set(container.id, record);
  }

  const meshes = {};
  for (const [part, list] of Object.entries(owners)) {
    const builder = new Builder();
    build[part](builder);
    const mesh = new THREE.InstancedMesh(builder.build()[0].geometry, materials[MATERIAL[part]], list.length);
    mesh.frustumCulled = false;
    mesh.receiveShadow = true;
    mesh.name = `storage-${part}`;
    meshes[part] = mesh;
    group.add(mesh);
  }

  const pose = {
    leaf({ w, y, h, z }, side, open) {
      local.makeTranslation(side * w, y, z + 0.014);
      spin.makeRotationY(side < 0 ? -open * LEAF_OPEN : Math.PI + open * LEAF_OPEN);
      size.makeScale(w - 0.004, h, 1);
    },
    lid({ w, d, y, h }, side, open) {
      local.makeTranslation(0, y, -d / 2);
      spin.makeRotationX(-open * LID_OPEN);
      size.makeScale(w, h, d);
    },
    drawer({ w, x, y, h, z, slide }, side, open) {
      local.makeTranslation(x, y, z + 0.016 + open * slide);
      spin.identity();
      size.makeScale(w, h, slide);
    },
    cloth({ w, h, z }, side, open) {
      local.makeTranslation((side * w) / 2, 0, z);
      spin.makeRotationY(side < 0 ? 0 : Math.PI);
      size.makeScale((w * (1 - open * (1 - CLOTH_OPEN))) / 2, h, 1);
    },
  };

  const draw = (record) => {
    const mesh = meshes[record.part];
    for (const { side, index } of record.slots) {
      pose[record.part](record.spec, side, record.open);
      mesh.setMatrixAt(index, local.premultiply(record.frame).multiply(spin).multiply(size));
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
  for (const record of records.values()) draw(record);

  return {
    set(id, open) {
      const record = records.get(id);
      if (record) record.goal = open ? 1 : 0;
    },
    update(dt) {
      for (const record of records.values()) {
        if (record.open === record.goal) continue;
        const gap = record.goal - record.open;
        record.open = Math.abs(gap) < 0.01 ? record.goal : record.open + gap * Math.min(1, dt * 7);
        draw(record);
      }
    },
    dispose() {
      for (const mesh of Object.values(meshes)) {
        mesh.geometry.dispose();
        mesh.dispose();
      }
    },
  };
}
