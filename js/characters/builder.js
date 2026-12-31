import * as THREE from 'three';
import { tileRect } from './atlas.js';

const V = (a) => new THREE.Vector3(a[0], a[1], a[2]);
const tmpColor = new THREE.Color();
const colorCache = new Map();

export function linear(hex) {
  if (Array.isArray(hex)) return hex;
  let c = colorCache.get(hex);
  if (!c) {
    tmpColor.set(hex);
    c = [tmpColor.r, tmpColor.g, tmpColor.b];
    colorCache.set(hex, c);
  }
  return c;
}

export const mix = (a, b, t) => a + (b - a) * t;
export const clamp01 = (t) => Math.min(1, Math.max(0, t));
export const smooth = (a, b, x) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const bump = (x, y, cx, cy, sx, sy = sx) =>
  Math.exp(-(((x - cx) / sx) ** 2) - ((y - cy) / sy) ** 2);
export const mixColor = (a, b, amount) => {
  const t = clamp01(amount);
  const p = linear(a);
  const q = linear(b);
  return [mix(p[0], q[0], t), mix(p[1], q[1], t), mix(p[2], q[2], t)];
};

function catmull(a, b, c, d, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (3 * b - a - 3 * c + d) * t3);
}

export class Builder {
  constructor(detail = 1, boneIndex = null, dye = null) {
    this.dye = dye;
    this.detail = detail;
    this.boneIndex = boneIndex;
    this.position = [];
    this.normal = [];
    this.color = [];
    this.uv = [];
    this.surface = [];
    this.skinIndex = [];
    this.skinWeight = [];
    this.index = [];
    this.stack = [new THREE.Matrix4()];
    this.defaults = {};
  }

  segments(n, min = 4) {
    return Math.max(min, Math.round(n * this.detail));
  }

  at(position, rotation = [0, 0, 0], scale = [1, 1, 1], draw) {
    const s = typeof scale === 'number' ? [scale, scale, scale] : scale;
    const m = new THREE.Matrix4().compose(
      V(position),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rotation[0], rotation[1], rotation[2])),
      V(s),
    );
    this.stack.push(this.stack[this.stack.length - 1].clone().multiply(m));
    draw(this);
    this.stack.pop();
    return this;
  }

  paint(color, tile) {
    if (!this.dye || Array.isArray(color)) return color;
    const cloth = this.dye.tiles?.[tile];
    if (cloth && color === 0xffffff) return cloth.color;
    return this.dye.colors[color] ?? color;
  }

  grid(nu, nv, point, options = {}) {
    const o = { ...this.defaults, ...options };
    const m = this.stack[this.stack.length - 1];
    const rect = tileRect(this.dye?.tiles?.[o.tile]?.tile || o.tile || 'plain');
    const range = o.uv || [0, 0, 1, 1];
    const base = this.position.length / 3;
    const p = new THREE.Vector3();
    const local = [];
    const world = [];
    for (let j = 0; j <= nv; j += 1) {
      for (let i = 0; i <= nu; i += 1) {
        const u = i / nu;
        const v = j / nv;
        const q = point(u, v);
        local.push(q);
        p.set(q[0], q[1], q[2]).applyMatrix4(m);
        world.push(p.x, p.y, p.z);
        const color = linear(this.paint(typeof o.color === 'function' ? o.color(q[0], q[1], q[2], u, v) : (o.color ?? 0xffffff), o.tile));
        this.position.push(p.x, p.y, p.z);
        this.color.push(color[0], color[1], color[2]);
        const tu = mix(range[0], range[2], u);
        const tv = mix(range[1], range[3], v);
        this.uv.push(mix(rect[0], rect[2], tu), mix(rect[1], rect[3], tv));
        const sway = typeof o.sway === 'function' ? o.sway(p.x, p.y, p.z, u, v) : o.sway || 0;
        const glow = typeof o.glow === 'function' ? o.glow(q[0], q[1], q[2], u, v) : o.glow || 0;
        this.surface.push(glow, o.gloss ?? 0.15, sway);
        this.addSkin(o.skin ? o.skin(p.x, p.y, p.z, u, v) : [[o.bone || 'root', 1]]);
      }
    }
    const faces = [];
    const row = nu + 1;
    for (let j = 0; j < nv; j += 1) {
      for (let i = 0; i < nu; i += 1) {
        const a = j * row + i;
        faces.push([a, a + 1, a + row + 1], [a, a + row + 1, a + row]);
      }
    }
    const at = (i) => [world[i * 3], world[i * 3 + 1], world[i * 3 + 2]];
    const center = [0, 0, 0];
    const count = world.length / 3;
    for (let i = 0; i < world.length; i += 1) center[i % 3] += world[i] / count;
    let volume = 0;
    const kept = [];
    const normals = new Float64Array(world.length);
    for (const face of faces) {
      const [a, b, c] = face.map(at);
      const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      const f = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
      if (Math.hypot(n[0], n[1], n[2]) < 1e-10) continue;
      volume += n[0] * (a[0] - center[0]) + n[1] * (a[1] - center[1]) + n[2] * (a[2] - center[2]);
      kept.push(face);
      for (const k of face) for (let q = 0; q < 3; q += 1) normals[k * 3 + q] += n[q];
    }
    const sign = (volume < 0 ? -1 : 1) * (o.flip ? -1 : 1);
    for (const [a, b, c] of kept) {
      if (sign > 0) this.index.push(base + a, base + b, base + c);
      else this.index.push(base + a, base + c, base + b);
    }
    const weld = new Map();
    for (let i = 0; i < count; i += 1) {
      const key = `${Math.round(world[i * 3] * 2e4)},${Math.round(world[i * 3 + 1] * 2e4)},${Math.round(world[i * 3 + 2] * 2e4)}`;
      const sum = weld.get(key) || [0, 0, 0, []];
      for (let q = 0; q < 3; q += 1) sum[q] += normals[i * 3 + q];
      sum[3].push(i);
      weld.set(key, sum);
    }
    const out = new Float64Array(world.length);
    for (const [x, y, z, ids] of weld.values()) {
      const l = (Math.hypot(x, y, z) || 1) * sign;
      for (const i of ids) {
        out[i * 3] = x / l;
        out[i * 3 + 1] = y / l;
        out[i * 3 + 2] = z / l;
      }
    }
    for (const n of out) this.normal.push(n);
    return this;
  }

  addSkin(list) {
    if (!this.boneIndex) return;
    const entries = list.filter((e) => e[1] > 0.001).sort((a, b) => b[1] - a[1]).slice(0, 4);
    const total = entries.reduce((s, e) => s + e[1], 0) || 1;
    for (let i = 0; i < 4; i += 1) {
      const e = entries[i];
      if (e && this.boneIndex[e[0]] === undefined) throw new Error(`Unknown bone ${e[0]}`);
      this.skinIndex.push(e ? this.boneIndex[e[0]] : 0);
      this.skinWeight.push(e ? e[1] / total : 0);
    }
  }

  loft(points, options = {}) {
    const n = points.length;
    const nu = this.segments(options.round ?? 10, options.minRound ?? 4);
    const body = Math.max(n - 1, options.exact ? options.steps ?? n - 1 : this.segments(options.steps ?? n - 1, n - 1));
    const caps = options.caps ?? 'both';
    const capStart = caps === 'both' || caps === 'start';
    const capEnd = caps === 'both' || caps === 'end';
    const reference = V(options.reference || [1, 0, 0]);
    const sample = (t) => {
      const s = clamp01(t) * (n - 1);
      const k = Math.min(n - 2, Math.floor(s));
      const f = s - k;
      const get = (i) => points[Math.min(n - 1, Math.max(0, i))];
      const [a, b, c, d] = [get(k - 1), get(k), get(k + 1), get(k + 2)];
      const r = [];
      for (let i = 0; i < 5; i += 1) {
        const pick = (q) => (i === 4 ? q[4] ?? q[3] : q[i]);
        r.push(options.straight ? mix(pick(b), pick(c), f) : catmull(pick(a), pick(b), pick(c), pick(d), f));
      }
      r[3] = Math.max(0, r[3]);
      r[4] = Math.max(0, r[4]);
      return r;
    };
    const rows = [];
    const dome = options.dome ?? 0;
    const frame = (t) => {
      const r = sample(t);
      const a = sample(Math.max(0, t - 0.01));
      const b = sample(Math.min(1, t + 0.01));
      const tangent = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
      const side = reference.clone().addScaledVector(tangent, -reference.dot(tangent));
      if (side.lengthSq() < 1e-5) side.set(0, 0, 1).addScaledVector(tangent, -tangent.z);
      side.normalize();
      const normal = side.clone().cross(tangent).normalize();
      return { r, side, normal, tangent, t };
    };
    const push = (f, k, shift) => rows.push({ ...f, k, shift });
    const first = frame(0);
    const last = frame(1);
    if (capStart) {
      push(first, 0, -dome);
      if (dome) push(first, 0.7, -dome * 0.7);
    }
    for (let j = 0; j <= body; j += 1) push(frame(j / body), 1, 0);
    if (capEnd) {
      if (dome) push(last, 0.7, dome * 0.7);
      push(last, 0, dome);
    }
    const nv = rows.length - 1;
    const square = options.square ?? 1;
    const place = (u, v) => {
      const row = rows[Math.round(v * nv)];
      const angle = -Math.PI / 2 + u * Math.PI * 2;
      const c = Math.cos(angle);
      const s = Math.sin(angle);
      const x = Math.sign(c) * Math.abs(c) ** square;
      const y = Math.sign(s) * Math.abs(s) ** square;
      const w = options.modulate ? options.modulate(u, row.t) : 1;
      const p = new THREE.Vector3(row.r[0], row.r[1], row.r[2]);
      p.addScaledVector(row.side, x * row.r[3] * row.k * w);
      p.addScaledVector(row.normal, y * row.r[4] * row.k * w);
      p.addScaledVector(row.tangent, row.shift);
      const q = [p.x, p.y, p.z];
      return options.deform ? options.deform(q, u, row.t) : q;
    };
    const rowT = (v) => rows[Math.round(v * nv)].t;
    const wrap = (f) => (typeof f === 'function' ? (x, y, z, u, v) => f(x, y, z, u, rowT(v)) : f);
    return this.grid(nu, nv, place, {
      ...options,
      color: wrap(options.color),
      glow: wrap(options.glow),
      sway: wrap(options.sway),
      skin: wrap(options.skin),
    });
  }

  ball(center, radius, options = {}) {
    const r = Array.isArray(radius) ? radius : [radius, radius, radius];
    const nu = this.segments(options.round ?? 12, 5);
    const nv = this.segments(options.rings ?? 8, 3);
    const [from, to] = options.span || [0, 1];
    return this.at(center, options.rotation, 1, () => {
      this.grid(nu, nv, (u, v) => {
        const phi = Math.PI * mix(from, to, v);
        const angle = -Math.PI / 2 + u * Math.PI * 2;
        const q = [
          Math.cos(angle) * Math.sin(phi) * r[0],
          -Math.cos(phi) * r[1],
          Math.sin(angle) * Math.sin(phi) * r[2],
        ];
        return options.deform ? options.deform(q, u, v) : q;
      }, options);
    });
  }

  box(center, size, options = {}) {
    const [x, y, z] = [size[0] / 2, size[1] / 2, size[2] / 2];
    const sides = [
      [[-x, -y, z], [x, -y, z], [-x, y, z]],
      [[x, -y, -z], [-x, -y, -z], [x, y, -z]],
      [[x, -y, z], [x, -y, -z], [x, y, z]],
      [[-x, -y, -z], [-x, -y, z], [-x, y, -z]],
      [[-x, y, z], [x, y, z], [-x, y, -z]],
      [[-x, -y, -z], [x, -y, -z], [-x, -y, z]],
    ];
    return this.at(center, options.rotation, 1, () => {
      for (const [a, b, c] of sides) {
        const n = V(b).sub(V(a)).cross(V(c).sub(V(a)));
        const flip = n.dot(V(a).add(V(b)).add(V(c))) < 0;
        this.quad(a, b, c, { ...options, flipQuad: flip });
      }
    });
  }

  quad(a, b, c, options) {
    const start = this.index.length;
    const normalStart = this.normal.length;
    this.grid(1, 1, (u, v) => a.map((q, i) => q + (b[i] - q) * u + (c[i] - q) * v), options);
    const m = this.stack[this.stack.length - 1];
    const n = V(b).sub(V(a)).cross(V(c).sub(V(a)));
    if (options.flipQuad) n.negate();
    n.transformDirection(m);
    for (let i = normalStart; i < this.normal.length; i += 3) {
      this.normal[i] = n.x;
      this.normal[i + 1] = n.y;
      this.normal[i + 2] = n.z;
    }
    for (let i = start; i < this.index.length; i += 3) {
      const [i0, i1, i2] = [this.index[i], this.index[i + 1], this.index[i + 2]];
      const p = (k) => new THREE.Vector3().fromArray(this.position, k * 3);
      const f = p(i1).sub(p(i0)).cross(p(i2).sub(p(i0)));
      if (f.dot(n) < 0) {
        this.index[i + 1] = i2;
        this.index[i + 2] = i1;
      }
    }
  }

  ring(center, radius, thickness, options = {}) {
    const nu = this.segments(options.around ?? 16, 6);
    const nv = this.segments(options.round ?? 6, 3);
    const r = Array.isArray(radius) ? radius : [radius, radius];
    const [from, to] = options.arc || [0, 1];
    return this.at(center, options.rotation, 1, () => {
      this.grid(nu, nv, (u, v) => {
        const a = mix(from, to, u) * Math.PI * 2;
        const b = v * Math.PI * 2;
        const d = Math.cos(b) * thickness;
        return [Math.cos(a) * (r[0] + d), Math.sin(b) * thickness * (options.flat ?? 1), Math.sin(a) * (r[1] + d)];
      }, options);
    });
  }

  geometry() {
    const g = new THREE.BufferGeometry();
    const count = this.position.length / 3;
    const bytes = (list, scale) => {
      const out = new Uint8Array(list.length);
      for (let i = 0; i < list.length; i += 1) out[i] = Math.round(clamp01(list[i]) * scale);
      return out;
    };
    for (let i = 0; i < count; i += 1) {
      const shade = 0.86 + 0.14 * this.normal[i * 3 + 1];
      for (let q = 0; q < 3; q += 1) this.color[i * 3 + q] = Math.sqrt(this.color[i * 3 + q] * shade);
    }
    const normals = new Int8Array(count * 4);
    const colors = new Uint8Array(count * 4);
    const surface = new Uint8Array(count * 4);
    const packedColor = bytes(this.color, 255);
    const packedSurface = bytes(this.surface, 255);
    for (let i = 0; i < count; i += 1) {
      for (let q = 0; q < 3; q += 1) {
        normals[i * 4 + q] = Math.round(this.normal[i * 3 + q] * 127);
        colors[i * 4 + q] = packedColor[i * 3 + q];
        surface[i * 4 + q] = packedSurface[i * 3 + q];
      }
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.position, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(normals, 4, true));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('paint', new THREE.BufferAttribute(colors, 4, true));
    g.setAttribute('surface', new THREE.BufferAttribute(surface, 4, true));
    if (this.boneIndex) {
      g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(this.skinIndex), 4));
      const weights = new Uint8Array(this.skinWeight.length);
      for (let i = 0; i < count; i += 1) {
        let rest = 255;
        for (let q = 1; q < 4; q += 1) {
          weights[i * 4 + q] = Math.round(this.skinWeight[i * 4 + q] * 255);
          rest -= weights[i * 4 + q];
        }
        weights[i * 4] = rest;
      }
      g.setAttribute('skinWeight', new THREE.BufferAttribute(weights, 4, true));
    }
    g.setIndex(count > 65535 ? new THREE.Uint32BufferAttribute(this.index, 1) : new THREE.Uint16BufferAttribute(this.index, 1));
    g.computeBoundingBox();
    g.computeBoundingSphere();
    return g;
  }
}
