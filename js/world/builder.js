import * as THREE from 'three';

const METRES = {
  plaster: 3.4,
  darkWood: 0.9,
  planks: 1.5,
  clay: 1.1,
  floorTile: 1.7,
  roofTile: 1.5,
  stone: 2,
  stoneWet: 2,
  earth: 5.5,
  bark: 1.3,
  thatch: 1.7,
  metal: 1,
  cloth: 0.7,
};

const FACES = [
  { name: 'right', normal: [1, 0, 0], u: [0, 0, -1], v: [0, 1, 0] },
  { name: 'left', normal: [-1, 0, 0], u: [0, 0, 1], v: [0, 1, 0] },
  { name: 'top', normal: [0, 1, 0], u: [1, 0, 0], v: [0, 0, -1] },
  { name: 'bottom', normal: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1] },
  { name: 'front', normal: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] },
  { name: 'back', normal: [0, 0, -1], u: [-1, 0, 0], v: [0, 1, 0] },
];

const PLAIN = new Set(['cloth', 'metal', 'ember', 'frond', 'leafCluster', 'grassTuft', 'earth']);
const TINT_CURVE = 0.62;
const FOLIAGE = new Set(['frond', 'leafCluster']);
const SEPARATE = new Set(['cellar', 'grass']);
const WHITE = [1, 1, 1];
const point = new THREE.Vector3();
const direction = new THREE.Vector3();
const linear = new THREE.Color();
const palette = new Map();

export function tone(hex, scale = 1) {
  if (!palette.has(hex)) {
    linear.set(hex);
    palette.set(hex, [linear.r, linear.g, linear.b]);
  }
  return palette.get(hex).map((channel) => channel * scale);
}

class Buffer {
  position = [];
  normal = [];
  uv = [];
  color = [];
  sway = [];
  index = [];

  constructor(curve) {
    this.curve = curve;
  }

  get size() {
    return this.position.length / 3;
  }
}

export class Builder {
  constructor() {
    this.zones = new Map();
    this.zone = 'house';
    this.matrix = new THREE.Matrix4();
    this.stack = [];
  }

  indexCount(material) {
    return this.buffer(material).index.length;
  }

  within(matrix, draw) {
    this.stack.push(this.matrix);
    this.matrix = this.matrix.clone().multiply(matrix);
    draw();
    this.matrix = this.stack.pop();
  }

  at(x, y, z, yaw, draw) {
    this.within(new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z), draw);
  }

  buffer(material) {
    const name = FOLIAGE.has(material) ? 'foliage' : SEPARATE.has(this.zone) ? this.zone : 'house';
    if (!this.zones.has(name)) this.zones.set(name, new Map());
    const zone = this.zones.get(name);
    if (!zone.has(material)) zone.set(material, new Buffer(PLAIN.has(material) ? 1 : TINT_CURVE));
    return zone.get(material);
  }

  vertex(buffer, p, n, u, v, color, sway = 0) {
    point.set(p[0], p[1], p[2]).applyMatrix4(this.matrix);
    direction.set(n[0], n[1], n[2]).transformDirection(this.matrix);
    buffer.position.push(point.x, point.y, point.z);
    buffer.normal.push(direction.x, direction.y, direction.z);
    buffer.uv.push(u, v);
    for (const channel of color) buffer.color.push(channel ** buffer.curve);
    buffer.sway.push(sway);
    return buffer.size - 1;
  }

  quad(material, corners, normal, uvs, colors = WHITE, sways) {
    const buffer = this.buffer(material);
    const each = Array.isArray(colors[0]);
    const base = corners.map((corner, i) => this.vertex(buffer, corner, normal, uvs[i][0], uvs[i][1], each ? colors[i] : colors, sways?.[i]))[0];
    buffer.index.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }

  box(material, x, y, z, w, h, d, { color = WHITE, grain, skip = [], yaw = 0, pitch = 0, roll = 0, foot = 0.8 } = {}) {
    if (yaw || pitch || roll) {
      const matrix = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(pitch, yaw, roll, 'YXZ')).setPosition(x, y, z);
      this.within(matrix, () => this.box(material, 0, 0, 0, w, h, d, { color, grain, skip, foot }));
      return;
    }
    const size = [w, h, d];
    const along = grain ? 'xyz'.indexOf(grain) : size.indexOf(Math.max(w, h, d));
    const metres = METRES[material] ?? 1;
    const offset = (x * 0.37 + y * 0.61 + z * 0.23) % 1;
    const low = color.map((channel) => channel * foot);
    for (const face of FACES) {
      if (skip.includes(face.name)) continue;
      const uAxis = face.u.findIndex(Boolean);
      const vAxis = face.v.findIndex(Boolean);
      const swap = material !== 'plaster' && uAxis === along;
      const corners = [];
      const uvs = [];
      const colors = [];
      for (const [a, b] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]) {
        const corner = [0, 1, 2].map((i) => [x, y, z][i] + size[i] * (face.normal[i] * 0.5 + face.u[i] * a + face.v[i] * b));
        corners.push(corner);
        const s = (a * size[uAxis]) / metres + offset;
        const t = (b * size[vAxis]) / metres + offset;
        uvs.push(swap ? [t, s] : [s, t]);
        colors.push(corner[1] < y ? low : color);
      }
      this.quad(material, corners, face.normal, uvs, colors);
    }
  }

  lathe(material, x, y, z, profile, segments = 12, { color = WHITE, foot = 1, cover = true } = {}) {
    const buffer = this.buffer(material);
    const metres = METRES[material] ?? 1;
    const rows = [];
    let travel = 0;
    profile.forEach(([radius, height], i) => {
      const before = profile[Math.max(0, i - 1)];
      const after = profile[Math.min(profile.length - 1, i + 1)];
      const dr = after[0] - before[0];
      const dh = after[1] - before[1];
      const length = Math.hypot(dr, dh) || 1;
      if (i) travel += Math.hypot(radius - before[0], height - before[1]);
      const shade = color.map((channel) => channel * (i === 0 ? foot : 1));
      const row = [];
      const around = Math.max(1, Math.round((Math.max(...profile.map(([r]) => r)) * 6.283) / metres));
      for (let s = 0; s <= segments; s++) {
        const angle = (s / segments) * Math.PI * 2;
        const c = Math.cos(angle);
        const n = Math.sin(angle);
        row.push(this.vertex(buffer, [x + c * radius, y + height, z + n * radius], [(c * dh) / length, -dr / length, (n * dh) / length], (s / segments) * around, travel / metres, shade));
      }
      rows.push(row);
    });
    for (let i = 0; i < rows.length - 1; i++) {
      for (let s = 0; s < segments; s++) {
        buffer.index.push(rows[i][s], rows[i + 1][s], rows[i + 1][s + 1], rows[i][s], rows[i + 1][s + 1], rows[i][s + 1]);
      }
    }
    const [topRadius, topHeight] = profile.at(-1);
    if (cover && topRadius > 0.004) this.disc(material, x, y + topHeight, z, topRadius, segments, { color });
  }

  disc(material, x, y, z, radius, segments = 12, { color = WHITE } = {}) {
    const buffer = this.buffer(material);
    const metres = METRES[material] ?? 1;
    const centre = this.vertex(buffer, [x, y, z], [0, 1, 0], x / metres, z / metres, color);
    for (let s = 0; s <= segments; s++) {
      const angle = (s / segments) * Math.PI * 2;
      const px = x + Math.cos(angle) * radius;
      const pz = z + Math.sin(angle) * radius;
      this.vertex(buffer, [px, y, pz], [0, 1, 0], px / metres, pz / metres, color);
      if (s) buffer.index.push(centre, centre + s + 1, centre + s);
    }
  }

  tube(material, points, radii, segments = 7, { color = WHITE, foot = 1 } = {}) {
    const buffer = this.buffer(material);
    const metres = METRES[material] ?? 1;
    const path = points.map((p) => new THREE.Vector3(...p));
    const side = new THREE.Vector3();
    const up = new THREE.Vector3();
    const heading = new THREE.Vector3();
    let travel = 0;
    const rows = path.map((p, i) => {
      heading.copy(path[Math.min(path.length - 1, i + 1)]).sub(path[Math.max(0, i - 1)]).normalize();
      side.set(Math.abs(heading.y) > 0.9 ? 1 : 0, Math.abs(heading.y) > 0.9 ? 0 : 1, 0).cross(heading).normalize();
      up.crossVectors(heading, side);
      if (i) travel += p.distanceTo(path[i - 1]);
      const radius = Array.isArray(radii) ? radii[i] : radii;
      const shade = color.map((channel) => channel * (i ? 1 : foot));
      const row = [];
      for (let s = 0; s <= segments; s++) {
        const angle = (s / segments) * Math.PI * 2;
        const c = Math.cos(angle);
        const n = Math.sin(angle);
        const normal = [side.x * c + up.x * n, side.y * c + up.y * n, side.z * c + up.z * n];
        row.push(this.vertex(buffer, [p.x + normal[0] * radius, p.y + normal[1] * radius, p.z + normal[2] * radius], normal, s / segments, travel / metres, shade));
      }
      return row;
    });
    for (let i = 0; i < rows.length - 1; i++) {
      for (let s = 0; s < segments; s++) {
        buffer.index.push(rows[i][s], rows[i][s + 1], rows[i + 1][s + 1], rows[i][s], rows[i + 1][s + 1], rows[i + 1][s]);
      }
    }
  }

  build() {
    const parts = [];
    for (const [zone, materials] of this.zones) {
      for (const [material, buffer] of materials) {
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(buffer.position, 3));
        geometry.setAttribute('normal', new THREE.Float32BufferAttribute(buffer.normal, 3));
        geometry.setAttribute('uv', new THREE.Float32BufferAttribute(buffer.uv, 2));
        geometry.setAttribute('color', new THREE.Float32BufferAttribute(buffer.color, 3));
        if (buffer.sway.some(Boolean)) geometry.setAttribute('sway', new THREE.Float32BufferAttribute(buffer.sway, 1));
        geometry.setIndex(buffer.index);
        geometry.computeBoundingSphere();
        parts.push({ zone, material, geometry });
      }
    }
    this.zones.clear();
    return parts;
  }
}

export { METRES };
