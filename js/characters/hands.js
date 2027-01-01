import * as THREE from 'three';
import { Builder, clamp01, mix, mixColor, smooth } from './builder.js';
import { createMaterial } from './material.js';
import { hand } from './anatomy.js';
import { TWINS, skinOf } from './villagers.js';
import { YAKAS } from './yakas.js';
import { resolveAction, sampleTrack } from './animator.js';
import { createHeld, parseCarrying } from './items.js';
import { retire } from '../core/renderer.js';

const VIEW_SCALE = 0.36;
const MASK_TURN = 1.95;
const AXIS_X = new THREE.Vector3(1, 0, 0);
const AXIS_Y = new THREE.Vector3(0, 1, 0);
const LENGTHS = [0.07, 0.08, 0.075, 0.058];
const FINGERS = ['f0', 'f1', 'f2', 'f3'];
const LIST = ['root'];
for (const s of ['L', 'R']) {
  LIST.push(`${s}arm`, `${s}palm`, `${s}thumb`);
  for (const f of FINGERS) LIST.push(`${s}${f}a`, `${s}${f}b`);
}
const INDEX = Object.fromEntries(LIST.map((n, i) => [n, i]));

const LOOKS = {
  adura: { extras: (b, bone) => {
    for (let i = 0; i < 3; i += 1) b.ring([0, 0.035 + i * 0.011, 0], [0.029, 0.034], 0.0052, { color: i === 1 ? 0xf3ead6 : 0xb0201c, tile: 'coir', bone, around: 22, round: 7 });
  } },
  madinna: { extras: (b, bone) => {
    for (let i = 0; i < 4; i += 1) b.ring([0, 0.04 + i * 0.013, 0], [0.03, 0.035], 0.0068, { color: 0xa07a48, tile: 'coir', bone, around: 22, round: 7 });
  } },
  drummer: { extras: (b, bone) => {
    b.ring([0, 0.04, 0], [0.032, 0.037], 0.0078, { color: 0xe2e2dc, gloss: 0.95, bone, around: 24, round: 8 });
    b.ring([0, 0.06, 0], [0.032, 0.037], 0.006, { color: 0xe8b13a, tile: 'brass', gloss: 0.9, bone, around: 24, round: 8 });
  } },
  fisher: { scale: 1.06, extras: (b, bone, side) => {
    if (side === 'L') for (let i = 0; i < 2; i += 1) b.ring([0, 0.045 + i * 0.012, 0], [0.031, 0.036], 0.0055, { color: 0xc6cfba, tile: 'coir', bone, around: 22, round: 7 });
  } },
  tuk: { extras: (b, bone, side) => {
    if (side !== 'L') return;
    b.ring([0, 0.045, 0], [0.028, 0.033], 0.0065, { color: 0x1c1c20, tile: 'leather', bone, around: 24, round: 7, flat: 1.7 });
    b.ball([0.035, 0.045, 0], [0.007, 0.018, 0.018], { color: 0xc9ced2, gloss: 1, bone, round: 16, rings: 7 });
    b.ball([0.0395, 0.045, 0], [0.004, 0.014, 0.014], { color: 0x123040, gloss: 1, glow: 0.05, bone, round: 14, rings: 5 });
  } },
  achchi: { scale: 0.94, extras: (b, bone) => {
    for (let i = 0; i < 3; i += 1) b.ring([0, 0.035 + i * 0.013, 0], [0.03, 0.035], 0.005, { color: i === 1 ? 0xb3211d : 0xd9a63c, gloss: 0.95, bone, around: 24, round: 7 });
    b.loft([[0, 0.15, 0, 0.05, 0.054], [0, 0.22, 0, 0.056, 0.06], [0, 0.33, 0, 0.06, 0.064]], { color: 0xf1ece4, tile: 'lace', bone, round: 18, steps: 4, caps: 'none' });
  } },
  mahasona: { skin: 0x3a2820, tile: 'fur', scale: 1.4, claw: 0.075, clawColor: 0xd8cba6, girth: 1.5, extras: (b, bone, side) => {
    for (let i = 0; i < 26; i += 1) {
      const a = i * 2.4;
      const y = 0.02 + (i % 9) * 0.036;
      const [c, s] = [Math.cos(a), Math.sin(a)];
      const r = 0.045 + y * 0.12;
      b.loft([[c * r, y + 0.03, s * r, 0.02, 0.011], [c * (r + 0.024), y - 0.012, s * (r + 0.024), 0.012, 0.007], [c * (r + 0.034), y - 0.06, s * (r + 0.034), 0.001, 0.001]], { color: i % 2 ? 0x4a3226 : 0x2b1d17, tile: 'fur', bone, round: 5, steps: 3, caps: 'none' });
    }
  } },
  riri: { skin: 0x8d140d, scale: 1.18, claw: 0.095, clawColor: 0x120606, girth: 0.95, gloss: 0.8, extras: (b, bone, side) => {
    const s = side === 'L' ? 1 : -1;
    for (let i = 0; i < 4; i += 1) b.loft([[s * 0.026, 0.04 + i * 0.05, 0, 0.012, 0.012], [s * 0.06, 0.07 + i * 0.05, 0, 0.001, 0.001]], { color: 0x3a0503, gloss: 0.7, bone, round: 7, steps: 3 });
  } },
  mohini: { skin: 0x9fb0b2, scale: 1.0, claw: 0.055, clawColor: 0x14141c, girth: 0.82, extras: (b, bone) => {
    for (let i = 0; i < 4; i += 1) b.ring([0, 0.035 + i * 0.012, 0], [0.026, 0.031], 0.0042, { color: i % 2 ? 0xa01228 : 0xd8a640, gloss: 0.95, bone, around: 22, round: 7 });
    b.loft([[0, 0.13, 0, 0.055, 0.06], [0, 0.22, 0, 0.05, 0.054], [0, 0.33, 0, 0.055, 0.06]], { color: 0xe9eef2, tile: 'silk', bone, round: 18, steps: 4, caps: 'none', sway: (x, y, z, u, t) => (1 - t) * 0.25 });
  } },
};

const cache = new Map();

function geometryFor(kind, twin) {
  const key = `${kind}:${twin}`;
  if (cache.has(key)) return cache.get(key);
  const look = LOOKS[kind];
  const skinColor = look.skin ?? skinOf(kind, twin);
  const k = look.scale ?? 1;
  const g = (look.girth ?? 1) * k;
  const tip = look.claw ? mixColor(skinColor, 0x100808, 0.5) : skinColor;
  const b = new Builder(1, INDEX, twin ? TWINS[kind] : null);
  for (const side of ['L', 'R']) {
    const armBone = `${side}arm`;
    b.loft([[0, 0.62, 0, 0.066 * g, 0.07 * g], [0, 0.36, 0, 0.054 * g, 0.058 * g], [0, 0.22, 0, 0.044 * g, 0.049 * g], [0, 0.1, 0, 0.031 * g, 0.036 * g], [0, 0.03, 0, 0.0235 * g, 0.029 * g], [0, 0.0, 0, 0.0215 * k, 0.029 * k], [0, -0.03, 0.002 * k, 0.012 * k, 0.022 * k]], {
      color: skinColor, tile: look.tile || 'skin', gloss: look.gloss ?? 0.3, round: 18, steps: 9,
      skin: (x, y) => { const t = smooth(0.03, -0.005, y); return [[armBone, 1 - t], [`${side}palm`, t]]; },
    });
    hand(b, side, [0, 0, 0], look.claw ? (x, y) => mixColor(skinColor, tip, smooth(-0.06, -0.16, y / k)) : skinColor, {
      scale: k, fine: true, curl: 0.12, claw: look.claw || 0, clawColor: look.clawColor, gloss: look.gloss ?? 0.3, spread: look.claw ? 1.3 : 1,
      skin: (part) => (x, y) => {
        if (part === 'palm') {
          const t = smooth(0.02, -0.01, y);
          return [[armBone, 1 - t], [`${side}palm`, t]];
        }
        if (part === 'thumb') {
          const t = smooth(-0.02 * k, -0.045 * k, y);
          return [[`${side}palm`, 1 - t], [`${side}thumb`, t]];
        }
        const l = LENGTHS[Number(part[1])] * k;
        const d = (-0.086 * k - y) / l;
        const one = smooth(-0.12, 0.12, d);
        const two = smooth(0.38, 0.6, d);
        return [[`${side}palm`, 1 - one], [`${side}${part}a`, one * (1 - two)], [`${side}${part}b`, two]];
      },
    });
    look.extras?.(b, armBone, side);
  }
  const result = { geometry: b.geometry(), k };
  cache.set(key, result);
  return result;
}

const ONCE = {
  throw: { duration: 0.55, R: [[0, 0, 0, 0], [0.3, -0.12, 0.13, -0.14], [0.52, 0.1, 0.12, 0.3], [1, 0, 0, 0]], turn: [[0, 0, 0, 0], [0.3, -0.8, 0, 0], [0.52, 0.12, 0, 0], [1, 0, 0, 0]], release: 0.42 },
  net: { duration: 0.7, both: true, R: [[0, 0, 0, 0], [0.35, -0.15, 0.08, -0.15], [0.6, 0.12, 0.14, 0.26], [1, 0, 0, 0]], turn: [[0, 0, 0, 0], [0.35, -0.4, 0, 0], [0.6, 0.05, 0, 0], [1, 0, 0, 0]], release: 0.5 },
  chilli: { duration: 0.5, R: [[0, 0, 0, 0], [0.3, 0.16, 0.08, -0.1], [0.6, -0.08, 0.14, 0.26], [1, 0, 0, 0]], turn: [[0, 0, 0, 0], [0.3, -0.5, 0, 0], [0.6, 0.2, 0, 0.6], [1, 0, 0, 0]], release: 0.45 },
  pickup: { duration: 0.45, R: [[0, 0, 0, 0], [0.45, 0.1, 0.02, 0.2], [1, 0, 0, 0]], turn: [[0, 0, 0, 0], [0.45, 0.3, 0, 0], [1, 0, 0, 0]] },
  place: { duration: 0.7, both: true, R: [[0, 0, 0, 0], [0.5, 0.09, 0.14, 0.24], [0.75, 0.09, 0.14, 0.24], [1, 0, 0, 0]], turn: [[0, 0, 0, 0], [0.5, -0.2, 0, 0], [1, 0, 0, 0]] },
  light: { duration: 0.6, R: [[0, 0, 0, 0], [0.5, 0.12, 0.12, 0.2], [0.8, 0.12, 0.12, 0.2], [1, 0, 0, 0]], turn: [[0, 0, 0, 0], [0.5, -0.1, 0, 0], [1, 0, 0, 0]] },
  catch: { duration: 0.55, both: true, R: [[0, 0, 0, 0], [0.25, -0.12, 0.18, -0.08], [0.5, 0.09, 0.1, 0.32], [1, 0, 0, 0]], turn: [[0, 0, 0, 0], [0.25, -0.6, 0, 0], [0.5, -0.08, 0, 0], [1, 0, 0, 0]] },
  hit: { duration: 0.4, both: true, R: [[0, 0, 0, 0], [0.3, 0.05, 0.12, -0.1], [1, 0, 0, 0]], turn: [[0, 0, 0, 0], [0.3, -0.5, 0, 0], [1, 0, 0, 0]] },
  ring: { duration: 0.7, R: [[0, 0.08, 0.1, 0.1], [0.35, 0.08, 0.3, 0.15], [0.65, 0.08, 0.0, 0.12], [1, 0, 0, 0]], turn: [[0, -0.6, 0, 0], [0.35, -1.0, 0, 0], [1, 0, 0, 0]] },
  vote: { duration: 0.8, R: [[0, 0, 0, 0], [0.3, 0.1, 0.12, 0.25], [0.8, 0.1, 0.12, 0.25], [1, 0, 0, 0]], turn: [[0, 0, 0, 0], [1, 0, 0, 0]] },
};
const RELEASE = { net: 'net', chilli: 'chilli' };

export class Hands {
  constructor(kind, look = 0) {
    this.look = look;
    this.group = new THREE.Group();
    this.group.name = 'hands';
    this.stage = new THREE.Group();
    this.stage.scale.setScalar(VIEW_SCALE);
    this.stage.rotation.y = Math.PI;
    this.group.add(this.stage);
    this.home = LOOKS[kind] ? kind : 'tuk';
    this.spin = new THREE.Quaternion();
    this.time = 0;
    this.phase = 0;
    this.speed = 0;
    this.raise = [0, 0];
    this.grip = [0, 0];
    this.once = null;
    this.loopWeight = 0;
    this.loopName = null;
    this.last = null;
    this.slots = [new THREE.Group(), new THREE.Group()];
    this.stage.add(...this.slots);
    this.heldKey = '';
    this.temp = [0, 0, 0];
    this.build(this.home);
  }

  build(kind) {
    if (this.kind === kind) return;
    if (this.mesh) {
      this.mesh.removeFromParent();
      this.skeleton.dispose();
      retire(this.material);
    }
    this.kind = kind;
    this.yaka = !!YAKAS[kind];
    const { geometry, k } = geometryFor(kind, this.yaka ? 0 : this.look);
    const bones = {};
    const list = LIST.map((name) => {
      const bone = new THREE.Bone();
      bone.name = name;
      bones[name] = bone;
      return bone;
    });
    for (const side of ['L', 'R']) {
      const s = side === 'L' ? 1 : -1;
      bones.root.add(bones[`${side}arm`]);
      bones[`${side}arm`].add(bones[`${side}palm`]);
      const palm = bones[`${side}palm`];
      palm.add(bones[`${side}thumb`]);
      bones[`${side}thumb`].position.set(-s * 0.004 * k, -0.025 * k, 0.03 * k);
      FINGERS.forEach((f, i) => {
        palm.add(bones[`${side}${f}a`]);
        bones[`${side}${f}a`].position.set(-s * 0.003 * k, -0.086 * k, (0.028 - i * 0.0185) * k);
        bones[`${side}${f}a`].add(bones[`${side}${f}b`]);
        bones[`${side}${f}b`].position.set(-s * 0.002 * k, -LENGTHS[i] * 0.48 * k, 0);
      });
    }
    bones.root.updateMatrixWorld(true);
    this.skeleton = new THREE.Skeleton(list);
    this.material = createMaterial('high');
    this.mesh = new THREE.SkinnedMesh(geometry, this.material);
    this.mesh.add(bones.root);
    this.mesh.bind(this.skeleton, new THREE.Matrix4());
    this.mesh.frustumCulled = false;
    this.bones = bones;
    this.scaleOf = k;
    this.stage.add(this.mesh);
  }

  setYaka(type) {
    this.build(type && LOOKS[type] ? type : this.home);
  }

  play(action) {
    const name = resolveAction(action, this.kind);
    if (ONCE[name]) this.once = { name, t: 0 };
  }

  hold(items) {
    const key = items.map((i) => `${i.mask ? 'm' : 'p'}${i.id}${i.tool ? '!' : ''}`).join();
    if (key === this.heldKey) return;
    this.heldKey = key;
    this.slots.forEach((slot, i) => {
      slot.clear();
      if (!items[i]) return;
      const held = createHeld(items[i]);
      held.traverse((o) => {
        o.castShadow = false;
      });
      if (items[i].mask) held.rotation.y = i ? -MASK_TURN : MASK_TURN;
      if (items[i].id === 'incense' && !items[i].tool) held.position.y = 0.2;
      slot.add(held);
    });
  }

  update(dt, view = {}) {
    const step = Math.min(Math.max(dt || 0, 0), 0.1);
    this.time += step;
    const t = this.time;
    const action = resolveAction(view.action, this.kind);
    if (action !== this.last) {
      if (ONCE[action]) this.once = { name: action, t: 0 };
      this.last = action;
    }
    const looping = !!action && !ONCE[action];
    if (looping) this.loopName = action;
    this.loopWeight = clamp01(this.loopWeight + (looping ? step : -step) * 6);
    let items = parseCarrying(view.carrying);
    const tool = this.once ? RELEASE[this.once.name] : this.loopName === 'incense' && this.loopWeight > 0 ? 'incense' : null;
    if (tool && !this.yaka) items = [{ id: tool, mask: false, tool: true }, ...items.slice(1)];
    this.hold(items);
    const ease = 1 - Math.exp(-step * 10);
    this.speed += ((view.speed || 0) - this.speed) * ease;
    const v = Math.min(5, Math.abs(this.speed));
    this.phase += v * step * 4.4;
    const walk = smooth(0, 3, v);
    let extra = null;
    let turn = null;
    let clip = null;
    let progress = 0;
    if (this.once) {
      clip = ONCE[this.once.name];
      this.once.t += step / clip.duration;
      progress = this.once.t;
      if (progress >= 1) {
        this.once = null;
        clip = null;
      } else {
        extra = sampleTrack(clip.R, progress, [0, 0, 0]);
        turn = sampleTrack(clip.turn, progress, [0, 0, 0]);
      }
    }
    const loop = smooth(0, 1, this.loopWeight);
    for (const [i, side] of [[0, 'R'], [1, 'L']]) {
      const s = i ? 1 : -1;
      const holding = !!items[i];
      this.raise[i] += ((holding ? 1 : this.yaka ? 0.75 : 0) - this.raise[i]) * ease;
      this.grip[i] += ((holding ? 1 : 0) - this.grip[i]) * ease;
      const r = this.raise[i];
      const beat = this.phase + (i ? Math.PI : 0);
      const grip = this.grip[i];
      const spread = this.yaka ? 0.4 + (this.scaleOf - 1) * 0.2 : 0.3;
      const pos = [
        s * mix(spread, 0.72, grip) + Math.sin(this.phase) * 0.008 * walk,
        mix(mix(-0.42, -0.24, r), -0.485, grip) + Math.sin(t * 1.6 + i) * 0.004 + Math.abs(Math.sin(beat)) * 0.014 * walk,
        mix(0.36, 0.8, grip) + Math.sin(beat) * 0.035 * walk,
      ];
      const rot = [-1.66 - 0.1 * r, 0, -s * mix(0.95, holding ? 0.2 : 0.85, r)];
      let yaw = -s * 0.16;
      let curl = holding ? 0.62 : this.yaka ? 0.42 + 0.06 * Math.sin(t * 2 + i) : 0.4;
      let wrist = this.yaka ? 0.25 : 0.05;
      if (extra && (!i || clip.both)) {
        const k = smooth(0, 0.1, progress) * (1 - smooth(0.85, 1, progress));
        pos[0] -= s * extra[0] * k;
        pos[1] += extra[1] * k;
        pos[2] += extra[2] * k;
        rot[0] += turn[0] * k;
        rot[2] += -s * turn[2] * k;
        if (this.once?.name === 'catch') curl = mix(curl, progress < 0.45 ? 0.05 : 0.85, k);
        else if (clip.release && progress > clip.release) curl = mix(curl, 0.08, k);
        if (this.once?.name === 'vote') curl = mix(curl, 1.1, k);
      }
      if (loop > 0) {
        const l = this.loop(this.loopName, i, s, t);
        for (let q = 0; q < 3; q += 1) pos[q] = mix(pos[q], l.pos[q], loop);
        rot[0] = mix(rot[0], l.rot[0], loop);
        rot[2] = mix(rot[2], l.rot[1], loop);
        yaw = mix(yaw, l.rot[2] ?? yaw, loop);
        curl = mix(curl, l.curl, loop);
      }
      const armBone = this.bones[`${side}arm`];
      armBone.position.set(pos[0], pos[1], pos[2]);
      armBone.quaternion.setFromAxisAngle(AXIS_Y, yaw)
        .multiply(this.spin.setFromAxisAngle(AXIS_X, rot[0]))
        .multiply(this.spin.setFromAxisAngle(AXIS_Y, rot[2]));
      this.bones[`${side}palm`].rotation.set(0, 0, -s * wrist);
      FINGERS.forEach((f, n) => {
        const point = this.once?.name === 'vote' && n === 0 && !i ? 0.05 : curl * (1 + n * 0.06);
        this.bones[`${side}${f}a`].rotation.z = -s * point * 0.95;
        this.bones[`${side}${f}b`].rotation.z = -s * point * 1.15;
      });
      this.bones[`${side}thumb`].rotation.set(curl * 0.35, 0, -s * curl * 0.55);
      const slot = this.slots[i];
      slot.visible = !(clip?.release && progress > clip.release && !i);
      slot.position.set(pos[0] - s * 0.045, pos[1] + 0.055, pos[2] + 0.1 * this.scaleOf);
      slot.rotation.set((rot[0] + 1.76) * 0.7, 0, 0);
    }
    this.material.userData.uniforms.uTime.value = t;
    this.material.userData.uniforms.uGhost.value = this.loopName === 'phase' ? loop * 0.8 : 0;
  }

  loop(name, i, s, t) {
    if (name === 'drum') {
      const hit = Math.max(0, Math.sin(t * 15 + i * Math.PI)) ** 2;
      return { pos: [s * (0.36 - hit * 0.05), -0.2 + (1 - hit) * 0.05, 0.36], rot: [-1.5 - (1 - hit) * 0.3, -s * 0.8], curl: 0.15 };
    }
    if (name === 'climb') {
      const k = Math.sin(t * 6 + i * Math.PI);
      return { pos: [s * 0.07, 0.02 + k * 0.13, 0.36], rot: [-2.3, -s * 0.2], curl: 1.0 };
    }
    if (name === 'incense') {
      if (i) return { pos: [s * 0.3, -0.45, 0.3], rot: [-1.66, -s * 0.9], curl: 0.4 };
      return { pos: [-0.5 + 0.05 * Math.sin(t * 2), -0.14 + 0.015 * Math.sin(t * 4), 0.75], rot: [-1.95, 0.4], curl: 0.8 };
    }
    if (name === 'charge') return { pos: [s * 0.23, -0.13 + 0.03 * Math.sin(t * 11 + i * Math.PI), 0.42], rot: [-1.75, -s * 0.9], curl: 0.3 };
    if (name === 'phase') return { pos: [s * 0.13, -0.1 + 0.01 * Math.sin(t * 3 + i), 0.5], rot: [-1.8, -s * 1.3], curl: 0.12 };
    if (name === 'stunned' || name === 'caught') return { pos: [s * 0.1, -0.05 + 0.02 * Math.sin(t * 9 + i), 0.26], rot: [-2.35, -s * 0.2], curl: 0.35 };
    if (name === 'cheer') return { pos: [s * 0.18, 0.02 + 0.04 * Math.sin(t * 8), 0.38], rot: [-2.6, -s * 0.2], curl: 1.0 };
    return { pos: [s * 0.2, -0.25, 0.34], rot: [-1.66, -s * 0.9], curl: 0.4 };
  }

  dispose() {
    this.group.removeFromParent();
    this.skeleton.dispose();
    retire(this.material);
  }
}
