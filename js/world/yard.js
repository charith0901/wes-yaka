import { createRandom } from '../textures/noise.js';
import { tone } from './builder.js';
import { slab } from './structure.js';

const TAU = Math.PI * 2;
const HOUSE = { x0: -14.3, x1: 14.3, z0: -12, z1: 15.2 };

function frond(b, origin, yaw, lift, length, width, shade, droop) {
  const steps = 5;
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  const spine = [];
  let reach = 0;
  let height = 0;
  let pitch = lift;
  for (let i = 0; i <= steps; i++) {
    spine.push([reach, height, pitch]);
    reach += (Math.cos(pitch) * length) / steps;
    height += (Math.sin(pitch) * length) / steps;
    pitch -= droop / steps;
  }
  const buffer = b.buffer('frond');
  const rows = spine.map(([r, h, angle], i) => {
    const t = i / steps;
    const half = width * 0.5 * (i === 0 ? 0.5 : 1);
    const dip = half * 0.55;
    const light = shade * (0.45 + t * 0.6);
    const normal = [-Math.sin(angle) * c * 0.6, 0.8, -Math.sin(angle) * s * 0.6];
    return [-1, 0, 1].map((side) => {
      const px = origin[0] + c * r - s * side * half;
      const pz = origin[2] + s * r + c * side * half;
      const lean = [normal[0] - s * side * 0.45, normal[1], normal[2] + c * side * 0.45];
      return b.vertex(buffer, [px, origin[1] + h - Math.abs(side) * dip, pz], lean, t * 0.96, 0.5 + side * 0.5, [light, light, light], t * t * 2.2 + 0.1);
    });
  });
  for (let i = 0; i < steps; i++) {
    for (let k = 0; k < 2; k++) {
      buffer.index.push(rows[i][k], rows[i][k + 1], rows[i + 1][k + 1], rows[i][k], rows[i + 1][k + 1], rows[i + 1][k]);
    }
  }
}

function coconutTree(b, tree, random) {
  const heading = random() * TAU;
  const bend = tree.lean * tree.height;
  const at = (t) => [tree.x + Math.cos(heading) * bend * t * t * 1.4, tree.height * t, tree.z + Math.sin(heading) * bend * t * t * 1.4];
  const steps = [0, 0.04, 0.12, 0.3, 0.5, 0.7, 0.86, 1];
  b.tube('bark', steps.map(at), steps.map((t) => tree.radius * (t < 0.05 ? 1.15 - t * 6 : 0.82 - t * 0.3)), 8, { color: tone('#b4a898'), foot: 0.5 });
  const crown = at(1);
  const count = 17;
  for (let i = 0; i < count; i++) {
    const layer = i % 3;
    const yaw = (i / count) * TAU * 2.62 + random() * 0.3;
    frond(b, [crown[0], crown[1] + 0.1, crown[2]], yaw, [1.05, 0.55, 0.02][layer] + random() * 0.2, 4.1 + random() * 0.8, 1.5, [1.15, 0.95, 0.72][layer], [1.7, 1.6, 1.25][layer]);
  }
  for (let i = 0; i < 7; i++) {
    const angle = (i / 7) * TAU;
    b.lathe('clay', crown[0] + Math.cos(angle) * 0.28, crown[1] - 0.42 - (i % 2) * 0.12, crown[2] + Math.sin(angle) * 0.28, [[0.04, 0], [0.13, 0.09], [0.14, 0.18], [0.05, 0.3]], 7, { color: tone(i % 3 ? '#5c7038' : '#a8783c') });
  }
}

function leafCard(b, centre, outward, size, shade, spin) {
  const [nx, ny, nz] = outward;
  const flat = Math.hypot(nx, nz) || 1;
  const side = [nz / flat, 0, -nx / flat];
  const up = [ny * side[2] - nz * side[1], nz * side[0] - nx * side[2], nx * side[1] - ny * side[0]].map((value) => -value);
  const c = Math.cos(spin) * size;
  const s = Math.sin(spin) * size;
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => {
    const p = u * c - v * s;
    const q = u * s + v * c;
    return centre.map((value, i) => value + side[i] * p + up[i] * q);
  });
  b.quad('leafCluster', corners, [nx * 0.8, ny * 0.6 + 0.4, nz * 0.8], [[0, 0], [1, 0], [1, 1], [0, 1]], [shade, shade, shade * 0.95], [0.4, 0.7, 0.9, 0.6]);
}

function mangoTree(b, tree, random) {
  const fork = tree.height * 0.32;
  b.tube('bark', [[tree.x, 0, tree.z], [tree.x, 0.35, tree.z], [tree.x + 0.1, fork * 0.6, tree.z], [tree.x, fork, tree.z + 0.08]], [tree.radius * 1.35, tree.radius * 0.85, tree.radius * 0.72, tree.radius * 0.7], 9, { color: tone('#8c8074'), foot: 0.5 });
  const spread = tree.height * 0.42;
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * TAU + random() * 0.6;
    const end = [tree.x + Math.cos(angle) * spread * 0.75, tree.height * (0.62 + random() * 0.16), tree.z + Math.sin(angle) * spread * 0.75];
    b.tube('bark', [[tree.x, fork - 0.15, tree.z], [tree.x + Math.cos(angle) * spread * 0.32, fork + tree.height * 0.13, tree.z + Math.sin(angle) * spread * 0.32], end], [tree.radius * 0.52, tree.radius * 0.36, tree.radius * 0.12], 6, { color: tone('#80756a') });
  }
  const middle = tree.height * 0.68;
  const cards = 58;
  for (let i = 0; i < cards; i++) {
    const y = 1 - ((i + 0.5) / cards) * 1.62;
    const ring = Math.sqrt(Math.max(0, 1 - y * y));
    const angle = i * 2.39996 + random() * 0.4;
    const reach = 0.8 + random() * 0.24;
    const outward = [Math.cos(angle) * ring, y, Math.sin(angle) * ring];
    leafCard(b, [tree.x + outward[0] * spread * reach, middle + y * tree.height * 0.29 * reach, tree.z + outward[2] * spread * reach], outward, 0.95 + random() * 0.45, 0.62 + (y + 0.62) * 0.4 + random() * 0.15, random() * TAU);
  }
}

function forest(b, random) {
  b.zone = 'forest';
  for (let i = 0; i < 84; i++) {
    const t = i / 84;
    const angle = t * TAU;
    const reach = 1 / Math.max(Math.abs(Math.cos(angle)) / 35, Math.abs(Math.sin(angle)) / 37);
    const x = Math.cos(angle) * reach;
    const z = 2 + Math.sin(angle) * reach;
    const inward = [-Math.cos(angle), 0.1, -Math.sin(angle)];
    for (let k = 0; k < 2; k++) leafCard(b, [x + (random() - 0.5) * 3, 2.4 + k * 2.4 + random() * 1.4, z + (random() - 0.5) * 3], inward, 2.3 + random() * 1.1, 0.34 + k * 0.12, random() * TAU);
    if (i % 5 === 0) {
      const height = 9 + random() * 4;
      b.tube('bark', [[x, 0, z], [x + random(), height * 0.6, z], [x + random() * 1.6, height, z]], [0.22, 0.17, 0.13], 5, { color: tone('#6c645c') });
      for (let f = 0; f < 9; f++) frond(b, [x + 0.8, height, z], (f / 9) * TAU, 0.5 - (f % 2) * 0.5, 4, 1.5, 0.5, 1.5);
    }
  }
}

function grass(b, layout, random) {
  b.zone = 'grass';
  let planted = 0;
  while (planted < 330) {
    const x = -29 + random() * 58;
    const z = -29 + random() * 62;
    if (x > -15.2 && x < 15.2 && z > -12.8 && z < 16.4) continue;
    if (Math.abs(x) < 2.3 && (z > 15 || (z < -11 && z > -19))) continue;
    if (layout.trees.some((tree) => Math.hypot(tree.x - x, tree.z - z) < tree.radius + 0.3)) continue;
    if (Math.hypot(x - layout.bell.x, z - layout.bell.z) < 1.1) continue;
    if (Math.hypot(x - layout.well.x, z - layout.well.z) < 2.6 || (x > -26.4 && x < -21.6 && z > -18.4 && z < -13.6)) continue;
    const size = 0.22 + random() * 0.3;
    const shade = 0.6 + random() * 0.45;
    const turn = random() * Math.PI;
    for (const spin of [turn, turn + 1.57]) {
      const dx = Math.cos(spin) * size;
      const dz = Math.sin(spin) * size;
      b.quad('grassTuft', [[x - dx, 0, z - dz], [x + dx, 0, z + dz], [x + dx, size * 1.7, z + dz], [x - dx, size * 1.7, z - dz]], [0, 1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], [shade, shade, shade], [0, 0, 0.7, 0.7]);
    }
    planted++;
  }
}

function well(b, { x, z, radius, height }) {
  b.at(x, 0, z, 0, () => {
    const inner = radius * 0.76;
    b.lathe('stone', 0, 0, 0, [[radius * 1.04, 0], [radius, 0.12], [radius * 0.97, height - 0.12], [radius, height - 0.08], [radius, height], [inner, height]], 18, { color: tone('#b0a694'), foot: 0.5, cover: false });
    const buffer = b.buffer('stone');
    const first = buffer.size;
    for (let i = 0; i <= 18; i++) {
      const angle = (i / 18) * TAU;
      for (const [y, light] of [[height, 0.5], [0.3, 0.06]]) b.vertex(buffer, [Math.cos(angle) * inner, y, Math.sin(angle) * inner], [-Math.cos(angle), 0, -Math.sin(angle)], i / 4, y, [light, light, light]);
      if (i) {
        const k = first + i * 2;
        buffer.index.push(k - 2, k, k + 1, k - 2, k + 1, k - 1);
      }
    }
    b.disc('stoneWet', 0, 0.34, 0, inner, 18, { color: [0.03, 0.045, 0.05] });
    slabRing(b, radius);
    for (const side of [-1, 1]) b.box('darkWood', side * radius * 0.86, 1.25, 0, 0.13, 2.5, 0.13, { color: tone('#a08874') });
    b.tube('bark', [[-radius * 0.95, 2.2, 0], [radius * 0.95, 2.2, 0]], 0.075, 7, { color: tone('#a08c78') });
    b.box('darkWood', 0, 2.5, 0, radius * 2.1, 0.1, 0.12, { color: tone('#a08874') });
    b.tube('cloth', [[0.12, 2.24, 0.08], [0.12, 1.24, 0.08]], 0.018, 4, { color: tone('#a08c60') });
    b.lathe('metal', 0.12, 0.94, 0.08, [[0.09, 0], [0.15, 0.24], [0.14, 0.26]], 9, { color: tone('#5c5448'), cover: false });
    b.tube('cloth', [[-0.3, 2.28, 0], [-0.25, 2.29, 0.02], [0.05, 2.29, 0]], 0.1, 6, { color: tone('#8c7a54') });
  });
}

function slabRing(b, radius) {
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * TAU;
    b.box('stoneWet', Math.cos(angle) * (radius + 0.42), 0.015, Math.sin(angle) * (radius + 0.42), 0.68, 0.04, 0.78, { yaw: -angle, color: tone('#a49a88') });
  }
}

function bellPost(b, { x, z, height }) {
  b.at(x, 0, z, 0, () => {
    b.box('stone', 0, 0.14, 0, 0.7, 0.28, 0.7, { color: tone('#b4a894') });
    b.box('stone', 0, 0.36, 0, 0.5, 0.18, 0.5, { color: tone('#a89c88') });
    b.lathe('darkWood', 0, 0.44, 0, [[0.16, 0], [0.17, 0.2], [0.11, 0.34], [0.13, 0.5], [0.12, 1.4], [0.16, 1.5], [0.11, 1.62], [0.12, height - 0.5]], 8, { color: tone('#c8a484'), foot: 0.6 });
    b.box('darkWood', 0.42, height - 0.22, 0, 1.3, 0.14, 0.13, { color: tone('#c8a484') });
    b.tube('darkWood', [[0.1, height - 0.85, 0], [0.45, height - 0.6, 0], [0.62, height - 0.26, 0]], 0.045, 6, { color: tone('#c8a484') });
    for (const side of [-1, 1]) {
      b.box('roofTile', 0.42, height + 0.03, side * 0.24, 1.6, 0.05, 0.6, { pitch: side * 0.5, color: tone('#b8a498'), foot: 0.8 });
    }
    b.tube('cloth', [[0.82, 1.92, 0], [0.84, 1.5, 0.02], [0.82, 1.2, 0]], 0.014, 4, { color: tone('#a08c60') });
  });
}

function gate(b) {
  const z = 33.86;
  for (const side of [-1, 1]) {
    b.box('plaster', side * 2.1, 1.6, z, 0.8, 3.2, 0.7, { color: tone('#c8bea4') });
    b.box('plaster', side * 2.1, 3.26, z, 1, 0.16, 0.9, { color: tone('#b0a48c') });
    b.lathe('stone', side * 2.1, 3.34, z, [[0.3, 0], [0.14, 0.12], [0.26, 0.3], [0.24, 0.46], [0.06, 0.72]], 9, { color: tone('#b0a48c') });
    b.box('planks', side * 0.86, 1.25, z - 0.06, 1.68, 2.5, 0.09, { color: tone('#8c7864'), grain: 'y' });
    for (const y of [0.5, 2]) b.box('metal', side * 0.86, y, z - 0.12, 1.6, 0.09, 0.03, { color: tone('#3a3836') });
  }
  b.box('darkWood', 0, 1.2, z - 0.16, 1.8, 0.14, 0.1, { color: tone('#a08874') });
}

function ropes(b, layout) {
  for (const rope of layout.ropes) {
    const out = Math.sign(rope.bottom.x);
    const x = out * 14.46;
    const sill = layout.windows.find((pane) => pane.id === rope.window).y;
    const line = [[out * 13.75, sill + 0.12, rope.top.z], [out * 14.12, sill + 0.13, rope.top.z], [x, sill - 0.2, rope.top.z], [x, sill * 0.5, rope.top.z + 0.03], [x, 0.25, rope.bottom.z], [x + out * 0.2, 0.03, rope.bottom.z + 0.16], [x + out * 0.1, 0.03, rope.bottom.z + 0.42]];
    b.zone = 'yard';
    b.tube('cloth', line, 0.032, 6, { color: tone('#c4a468') });
    for (let y = 0.7; y < sill - 0.3; y += 0.62) b.lathe('cloth', x, y - 0.05, rope.bottom.z + 0.015, [[0.03, 0], [0.066, 0.05], [0.03, 0.1]], 6, { color: tone('#c4a468'), cover: false });
  }
}

export function buildYard(b, layout) {
  const random = createRandom(4242);
  const yard = layout.floors.find((floor) => floor.id === 'yard');
  const lines = [[], []];
  for (let x = -26.63; x < 30; x += 3) lines[0].push(x);
  for (let z = -26.63; z < 34; z += 3) lines[1].push(z);
  lines[0].push(-1.7, 1.7);
  b.zone = 'ground';
  slab(b, 'earth', yard.bounds, 0, {
    holes: [HOUSE, ...yard.holes],
    metres: 5.5,
    lines,
    shade: (x, z) => {
      const wave = 0.86 + 0.14 * Math.sin(x * 0.9 + z * 0.37) * Math.cos(z * 0.71 - x * 0.2);
      const near = x >= HOUSE.x0 - 0.1 && x <= HOUSE.x1 + 0.1 && z >= HOUSE.z0 - 0.1 && z <= HOUSE.z1 + 0.1;
      const path = Math.abs(x) < 1.8 && z > 15;
      const light = wave * (near ? 0.62 : 1);
      return path ? [light * 1.35, light * 1.2, light] : [light, light, light];
    },
  });
  b.zone = 'yard';
  well(b, layout.well);
  bellPost(b, layout.bell);
  gate(b);
  ropes(b, layout);
  for (let i = 0; i < 13; i++) b.box('stone', (i % 2 ? 0.35 : -0.35) + (random() - 0.5) * 0.3, 0.012, 16.2 + i * 1.32, 0.9 + random() * 0.3, 0.04, 0.8, { yaw: random() * 0.7, color: tone('#a49a88') });
  b.zone = 'trees';
  for (const tree of layout.trees) (tree.type === 'coconut' ? coconutTree : mangoTree)(b, tree, random);
  const shadowed = Object.fromEntries(['frond', 'leafCluster'].map((name) => [name, b.indexCount(name)]));
  forest(b, random);
  grass(b, layout, random);
  return shadowed;
}
