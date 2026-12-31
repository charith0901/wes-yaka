import * as THREE from 'three';
import { smooth, clamp01 } from './builder.js';

export const BONES = [
  ['root', null], ['hips', 'root'], ['spine', 'hips'], ['chest', 'spine'], ['neck', 'chest'], ['head', 'neck'], ['jaw', 'head'],
  ['armL', 'chest'], ['foreL', 'armL'], ['handL', 'foreL'],
  ['armR', 'chest'], ['foreR', 'armR'], ['handR', 'foreR'],
  ['legL', 'hips'], ['shinL', 'legL'], ['footL', 'shinL'],
  ['legR', 'hips'], ['shinR', 'legR'], ['footR', 'shinR'],
];

export const BONE_INDEX = Object.fromEntries(BONES.map(([name], i) => [name, i]));

export const HUMAN = {
  hips: 0.93, spine: 1.03, chest: 1.2, neck: 1.44, head: 1.51, jaw: [1.55, 0.03],
  shoulder: [0.185, 1.395], elbow: [0.205, 1.12], wrist: [0.215, 0.87],
  hip: 0.092, knee: 0.5, ankle: 0.085,
};

export function bonePositions(r) {
  const out = {
    root: [0, 0, 0],
    hips: [0, r.hips, 0],
    spine: [0, r.spine, 0],
    chest: [0, r.chest, 0],
    neck: [0, r.neck, r.neckZ || 0],
    head: [0, r.head, r.headZ || 0],
    jaw: [0, r.jaw[0], r.jaw[1]],
  };
  for (const [suffix, s] of [['L', 1], ['R', -1]]) {
    out[`arm${suffix}`] = [s * r.shoulder[0], r.shoulder[1], 0];
    out[`fore${suffix}`] = [s * r.elbow[0], r.elbow[1], 0];
    out[`hand${suffix}`] = [s * r.wrist[0], r.wrist[1], 0];
    out[`leg${suffix}`] = [s * r.hip, r.hips, 0];
    out[`shin${suffix}`] = [s * r.hip, r.knee, 0];
    out[`foot${suffix}`] = [s * r.hip, r.ankle, 0];
  }
  return out;
}

export function createSkeleton(rig) {
  const positions = bonePositions(rig);
  const bones = {};
  const list = [];
  for (const [name, parent] of BONES) {
    const bone = new THREE.Bone();
    bone.name = name;
    const p = positions[name];
    const q = parent ? positions[parent] : [0, 0, 0];
    bone.position.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
    if (parent) bones[parent].add(bone);
    bones[name] = bone;
    list.push(bone);
  }
  bones.root.updateMatrixWorld(true);
  return { bones, skeleton: new THREE.Skeleton(list) };
}

export function skins(r) {
  const torso = (x, y) => {
    const a = smooth(r.hips + 0.02, r.spine + 0.06, y);
    const b = smooth(r.spine + 0.04, r.chest + 0.06, y);
    const c = smooth(r.neck - 0.05, r.neck + 0.02, y);
    const d = smooth(r.head - 0.02, r.head + 0.05, y);
    return [['hips', 1 - a], ['spine', a * (1 - b)], ['chest', b * (1 - c)], ['neck', c * (1 - d)], ['head', c * d]];
  };
  const arm = (side) => (x, y) => {
    const s = Math.abs(x);
    const attach = smooth(r.shoulder[0] - 0.075, r.shoulder[0] - 0.005, s);
    const e = 1 - smooth(r.elbow[1] - 0.04, r.elbow[1] + 0.04, y);
    const w = 1 - smooth(r.wrist[1] - 0.015, r.wrist[1] + 0.025, y);
    return [['chest', 1 - attach], [`arm${side}`, attach * (1 - e)], [`fore${side}`, attach * e * (1 - w)], [`hand${side}`, attach * w]];
  };
  const leg = (side) => (x, y) => {
    const h = smooth(r.hips - 0.05, r.hips + 0.04, y);
    const k = 1 - smooth(r.knee - 0.05, r.knee + 0.05, y);
    const f = 1 - smooth(r.ankle - 0.01, r.ankle + 0.03, y);
    return [['hips', h], [`leg${side}`, (1 - h) * (1 - k)], [`shin${side}`, (1 - h) * k * (1 - f)], [`foot${side}`, k * f]];
  };
  const skirt = (x, y) => {
    const h = smooth(r.knee + 0.08, r.hips + 0.04, y);
    const l = smooth(-r.hip * 1.3, r.hip * 1.3, x);
    const k = clamp01((r.knee - y) / 0.25) * 0.55;
    const f = 1 - h;
    return [['hips', h], ['legL', f * l * (1 - k)], ['legR', f * (1 - l) * (1 - k)], ['shinL', f * l * k], ['shinR', f * (1 - l) * k]];
  };
  return { torso, arm, leg, skirt };
}
