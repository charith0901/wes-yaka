import { Builder, bump, clamp01, mix, mixColor, smooth } from './builder.js';
import { BONE_INDEX, skins } from './rig.js';
import { hand, arm, foot, leg, torso, neck, skirt, belt } from './anatomy.js';

const limbs = ['L', 'R'];

const MAHASONA_RIG = {
  hips: 0.98, spine: 1.12, chest: 1.36, neck: 1.7, neckZ: 0.05, head: 1.76, headZ: 0.1, jaw: [1.8, 0.16],
  shoulder: [0.295, 1.64], elbow: [0.345, 1.24], wrist: [0.375, 0.86],
  hip: 0.135, knee: 0.52, ankle: 0.09,
};

const RIRI_RIG = {
  hips: 1.02, spine: 1.14, chest: 1.33, neck: 1.6, neckZ: 0.02, head: 1.66, headZ: 0.04, jaw: [1.7, 0.08],
  shoulder: [0.2, 1.55], elbow: [0.225, 1.2], wrist: [0.235, 0.84],
  hip: 0.1, knee: 0.55, ankle: 0.09,
};

const MOHINI_RIG = {
  hips: 1.08, spine: 1.19, chest: 1.37, neck: 1.61, head: 1.68, jaw: [1.72, 0.03],
  shoulder: [0.168, 1.555], elbow: [0.185, 1.255], wrist: [0.195, 0.98],
  hip: 0.085, knee: 0.6, ankle: 0.1,
};

export const YAKAS = {
  mahasona: { rig: MAHASONA_RIG, height: 2.2, edge: 0xff4a12, style: { hunch: 0.32, armOut: 0.2, swing: 0.8, elbow: 0.45, crouch: 0.28, heavy: 1, headUp: 0.28 } },
  riri: { rig: RIRI_RIG, height: 2.05, edge: 0xff1f1f, style: { hunch: 0.42, armOut: 0.14, swing: 0.7, elbow: 0.75, crouch: 0.5, twitch: 1, headUp: 0.38 } },
  mohini: { rig: MOHINI_RIG, height: 2.0, edge: 0x7fd8ff, style: { hunch: 0.04, armOut: 0.18, swing: 0.15, elbow: 0.35, float: 1, headUp: 0 } },
};

export const YAKA_IDS = Object.keys(YAKAS);

function fang(b, from, to, radius, options = {}) {
  const middle = from.map((v, i) => mix(v, to[i], 0.5) + (options.bend?.[i] || 0));
  b.loft([[...from, radius, radius], [...middle, radius * 0.72, radius * 0.72], [...to, 0.0008, 0.0008]], {
    color: 0xeadfbd, gloss: 0.75, bone: 'head', round: 6, steps: 4, ...options,
  });
}

function tufts(b, count, place, options) {
  for (let i = 0; i < count; i += 1) {
    const { p, d, l, r } = place(i / (count - 1), i);
    b.loft([[...p, r, r * 0.6], [p[0] + d[0] * l * 0.5, p[1] + d[1] * l * 0.5, p[2] + d[2] * l * 0.5, r * 0.7, r * 0.4], [p[0] + d[0] * l, p[1] + d[1] * l - l * 0.15, p[2] + d[2] * l, 0.001, 0.001]], {
      tile: 'fur', gloss: 0.15, round: 4, steps: 2, caps: 'none', ...options,
    });
  }
}

const BUILD = {
  mahasona(b, rig, skin) {
    const fur = 0x33251f;
    const dark = 0x1d1512;
    torso(b, rig, skin, {
      tile: 'fur', width: 1.4, depth: 1.75, belly: 0.012, from: rig.hips + 0.04,
      color: (x, y) => mixColor(fur, dark, smooth(1.5, 1.0, y) * 0.6),
    });
    for (const s of [-1, 1]) {
      b.loft([[0, 1.31, 0.197, 0.012, 0.012], [s * 0.06, 1.385, 0.215, 0.03, 0.014], [s * 0.13, 1.475, 0.188, 0.032, 0.014], [s * 0.185, 1.56, 0.137, 0.008, 0.01]], { color: 0xe6cf9c, tile: 'fur', skin: skin.torso, round: 8, steps: 8 });
    }
    b.loft([[0, 1.55, -0.03, 0.17, 0.14], [0, 1.68, 0.01, 0.145, 0.14], [0, 1.8, 0.07, 0.12, 0.13]], { color: fur, tile: 'fur', skin: skin.torso, round: 14, steps: 5 });
    b.at([0, rig.head, rig.headZ], [0, 0, 0], 1.32, () => {
      b.ball([0, 0.1, 0.02], [0.118, 0.12, 0.125], {
        color: (x, y, z) => mixColor(fur, 0x7d2a18, smooth(0.04, 0.11, z) * 0.55), tile: 'fur', bone: 'head', round: 20, rings: 14,
        deform: ([x, y, z]) => {
          const f = smooth(0.02, 0.09, z);
          const ax = Math.abs(x);
          return [x, y + f * 0.012 * bump(ax, y, 0.045, 0.05, 0.03, 0.03), z + f * (0.026 * bump(ax, y, 0.045, 0.048, 0.034, 0.02) - 0.022 * bump(ax, y, 0.045, 0.012, 0.024, 0.02))];
        },
      });
      b.loft([[0, 0.092, 0.1, 0.066, 0.05], [0, 0.082, 0.16, 0.055, 0.041], [0, 0.076, 0.215, 0.046, 0.032], [0, 0.074, 0.236, 0.034, 0.024]], { color: 0x8a6a4a, tile: 'fur', bone: 'head', round: 14, steps: 6, dome: 0.012 });
      b.ball([0, 0.098, 0.24], [0.028, 0.019, 0.02], { color: 0x0f0b0a, gloss: 0.9, bone: 'head', round: 10, rings: 6 });
      b.loft([[0, 0.03, 0.06, 0.055, 0.026], [0, 0.02, 0.14, 0.046, 0.02], [0, 0.018, 0.205, 0.03, 0.014]], { color: 0x6a4c36, tile: 'fur', bone: 'jaw', round: 12, steps: 4, dome: 0.01 });
      b.loft([[0, 0.048, 0.08, 0.043, 0.008], [0, 0.04, 0.15, 0.037, 0.008], [0, 0.036, 0.2, 0.023, 0.006]], { color: 0xb02318, gloss: 0.8, bone: 'jaw', round: 10, steps: 3 });
      for (const s of [-1, 1]) {
        b.ball([s * 0.047, 0.115, 0.118], 0.021, { color: 0xff8a1c, glow: 0.8, gloss: 1, bone: 'head', round: 12, rings: 8 });
        b.ball([s * 0.047, 0.115, 0.134], [0.008, 0.012, 0.007], { color: 0x200503, gloss: 1, bone: 'head', round: 8, rings: 5 });
        b.loft([[s * 0.012, 0.13, 0.137, 0.01, 0.011], [s * 0.047, 0.145, 0.135, 0.013, 0.013], [s * 0.088, 0.165, 0.1, 0.006, 0.006]], { color: 0x9c2415, tile: 'lacquer', bone: 'head', round: 7, steps: 5, reference: [0, 0, 1] });
        b.ball([s * 0.098, 0.19, 0.0], [0.042, 0.046, 0.018], { color: (x, y, z) => (z > 0.004 ? 0x7d3a2a : fur), tile: 'fur', bone: 'head', round: 12, rings: 7, rotation: [0, 0, -s * 0.5] });
        fang(b, [s * 0.034, 0.07, 0.2], [s * 0.038, 0.012, 0.216], 0.0095);
        fang(b, [s * 0.036, 0.034, 0.17], [s * 0.062, 0.115, 0.205], 0.012, { bone: 'jaw', bend: [s * 0.022, -0.004, 0.012] });
        for (let i = 0; i < 4; i += 1) {
          fang(b, [s * (0.008 + i * 0.0085), 0.058, 0.226 - i * i * 0.004], [s * (0.008 + i * 0.0085), 0.038, 0.23 - i * i * 0.004], 0.0045, { round: 4, steps: 2 });
          fang(b, [s * 0.041, 0.06, 0.18 - i * 0.02], [s * 0.042, 0.04, 0.18 - i * 0.02], 0.0055, { round: 4, steps: 2 });
        }
        tufts(b, 5, (t) => ({ p: [s * 0.1, 0.03 + t * 0.11, 0.03], d: [s * 0.75, -0.45 + t * 0.3, 0.12], l: 0.09, r: 0.022 }), { color: fur, bone: 'head' });
      }
      tufts(b, 9, (t, i) => ({ p: [(i % 3 - 1) * 0.036, 0.215 - t * 0.12, -0.02 - t * 0.09], d: [(i % 3 - 1) * 0.35, 0.55 - t * 0.5, -0.7], l: 0.13, r: 0.024 }), { color: dark, bone: 'head' });
    });
    for (const s of limbs) {
      const k = s === 'L' ? 1 : -1;
      arm(b, s, rig, skin, (x, y) => mixColor(fur, dark, smooth(1.3, 0.9, y)), { tile: 'fur', girth: 1.95 });
      hand(b, s, [k * rig.wrist[0], rig.wrist[1], 0], 0x2a1d18, { bone: `hand${s}`, scale: 1.75, claw: 0.075, clawColor: 0xd8cba6, curl: 0.5, spread: 1.4 });
      leg(b, s, rig, skin, dark, { tile: 'fur', girth: 1.55, top: 0.75 });
      foot(b, s, rig, 0x2a1d18, { scale: 1.45, claw: 0.045, clawColor: 0xd8cba6 });
      tufts(b, 11, (t, i) => ({ p: [k * (0.2 + t * 0.15), 1.715 - t * 0.13, -0.07 + (i % 3) * 0.06], d: [k * (0.35 + t * 0.5), 0.5 - t * 0.8, -0.35 + (i % 3) * 0.25], l: 0.17, r: 0.036 }), { color: (x, y, z, u, t) => mixColor(dark, 0x6a4630, t), skin: (x, y) => skin.arm(s)(k * Math.min(Math.abs(x), 0.3), y) });
      tufts(b, 12, (t, i) => ({ p: [k * (0.385 + (i % 2) * 0.02), 1.2 - t * 0.28, -0.02 + ((i % 3) - 1) * 0.045], d: [k * 0.5, -0.65, -0.35 + (i % 3) * 0.1], l: 0.13, r: 0.027 }), { color: (x, y, z, u, t) => mixColor(dark, 0x5a3b28, t), bone: `fore${s}` });
      tufts(b, 8, (t, i) => ({ p: [k * (0.17 + (i % 2) * 0.02), 0.42 - t * 0.22, -0.05 + (i % 3) * 0.03], d: [k * 0.3, -0.8, -0.3], l: 0.12, r: 0.026 }), { color: dark, bone: `shin${s}` });
      b.ring([k * 0.372, 0.93, 0], 0.062, 0.013, { color: 0xb5822c, tile: 'brass', gloss: 0.9, bone: `fore${s}`, around: 14, round: 6 });
    }
    tufts(b, 22, (t, i) => ({ p: [((i % 4) - 1.5) * 0.085, 1.72 - t * 0.55, -0.12 - Math.sin(t * 2.2) * 0.075], d: [((i % 4) - 1.5) * 0.18, 0.1 - t * 0.6, -0.8], l: 0.17, r: 0.042 }), { color: (x, y, z, u, t) => mixColor(dark, 0x6a4630, t), skin: skin.torso });
    skirt(b, { ...rig }, skin, { color: 0x8c1d16, tile: 'weave', hem: 0.56, waist: 1.08, width: 1.5, flare: 1.06, folds: 9, deep: 0.1, deform: ([x, y, z], u, t) => [x, t < 0.02 ? y + 0.07 * Math.sin(u * 70) : y, z] });
    belt(b, 1.07, [0.222, 0.2], 0.045, { color: 0xb5822c, tile: 'brass', gloss: 0.85 });
    b.ball([0, 1.07, 0.215], [0.055, 0.055, 0.022], { color: 0xd8a640, tile: 'brass', gloss: 0.9, bone: 'hips', round: 14, rings: 7 });
  },
  riri(b, rig, skin) {
    const red = 0xa3170f;
    const deep = 0x4a0806;
    torso(b, rig, skin, {
      width: 0.93, depth: 0.86, belly: -0.022, tile: 'skin', gloss: 0.6,
      color: (x, y, z) => mixColor(red, deep, clamp01(z < 0 ? 0.45 : 0.75 * bump(Math.abs(x), y, 0, 1.3, 0.016, 0.16))),
    });
    for (const s of [-1, 1]) {
      for (let i = 0; i < 5; i += 1) {
        const y = 1.47 - i * 0.052;
        const w = 0.142 - i * 0.004;
        b.loft([[s * 0.022, y - 0.026, 0.1 - i * 0.005, 0.005, 0.005], [s * w * 0.55, y - 0.004, 0.093 - i * 0.005, 0.0075, 0.0075], [s * w * 0.9, y + 0.022, 0.056, 0.007, 0.007], [s * w * 0.96, y + 0.034, 0.005, 0.003, 0.003]], {
          color: 0xd0482a, tile: 'skin', gloss: 0.6, skin: skin.torso, round: 5, steps: 5,
        });
      }
    }
    neck(b, { ...rig }, skin, red);
    b.at([0, rig.head, rig.headZ], [0, 0, 0], 1.16, () => {
      b.ball([0, 0.115, 0.0], [0.088, 0.122, 0.1], {
        tile: 'skin', gloss: 0.55, bone: 'head', round: 24, rings: 18,
        color: (x, y, z) => {
          const eye = smooth(0, 0.05, z) * bump(Math.abs(x), y, 0.038, 0.008, 0.03, 0.026);
          const face = smooth(0.02, 0.07, z) * bump(x, y, 0, -0.045, 0.06, 0.06);
          return mixColor(mixColor(red, 0xd85a32, face * 0.7), 0x120202, eye);
        },
        deform: ([x, y, z]) => {
          const f = smooth(-0.01, 0.06, z);
          const ax = Math.abs(x);
          const low = smooth(0.02, -0.12, y);
          return [x * mix(1, 0.78, low) + Math.sign(x) * 0.012 * bump(ax, y, 0.075, -0.02, 0.03, 0.022), y,
            z + f * (0.03 * bump(ax, y, 0, -0.055, 0.045, 0.035) - 0.024 * bump(ax, y, 0.038, 0.006, 0.026, 0.022) + 0.016 * bump(ax, y, 0.03, 0.042, 0.04, 0.012))];
        },
      });
      b.loft([[0, 0.135, 0.093, 0.009, 0.008], [0, 0.105, 0.112, 0.018, 0.013], [0, 0.092, 0.112, 0.02, 0.009]], { color: deep, bone: 'head', gloss: 0.5, round: 8, steps: 4, dome: 0.004 });
      b.loft([[0, 0.05, 0.05, 0.053, 0.022], [0, 0.036, 0.1, 0.044, 0.018], [0, 0.036, 0.125, 0.028, 0.012]], { color: red, tile: 'skin', gloss: 0.5, bone: 'jaw', round: 12, steps: 4, dome: 0.008 });
      b.loft([[0, 0.066, 0.075, 0.045, 0.012], [0, 0.06, 0.12, 0.036, 0.012], [0, 0.058, 0.134, 0.026, 0.009]], { color: 0x140101, bone: 'jaw', round: 12, steps: 3 });
      b.loft([[0, 0.062, 0.1, 0.022, 0.006], [0, 0.056, 0.142, 0.021, 0.006], [0, 0.01, 0.16, 0.019, 0.005], [0, -0.06, 0.155, 0.015, 0.005], [0.006, -0.115, 0.165, 0.003, 0.002]], { color: 0xd22a24, gloss: 1, bone: 'jaw', round: 8, steps: 9, sway: (x, y, z, u, t) => t * 0.35 });
      for (const s of [-1, 1]) {
        b.ball([s * 0.038, 0.125, 0.082], 0.0235, { color: 0xffe08a, glow: 0.85, gloss: 1, bone: 'head', round: 12, rings: 8 });
        b.ball([s * 0.036, 0.124, 0.1025], [0.0062, 0.0062, 0.005], { color: 0x1a0000, bone: 'head', round: 8, rings: 5 });
        b.ring([s * 0.038, 0.125, 0.09], 0.025, 0.005, { color: 0x1a0303, bone: 'head', rotation: [Math.PI / 2, 0, 0], around: 14, round: 5 });
        b.loft([[s * 0.07, 0.12, -0.01, 0.02, 0.012], [s * 0.12, 0.15, -0.025, 0.02, 0.007], [s * 0.175, 0.205, -0.05, 0.002, 0.002]], { color: (x) => mixColor(red, deep, smooth(0.08, 0.17, Math.abs(x))), tile: 'skin', bone: 'head', round: 8, steps: 5, reference: [0, 1, 0] });
        fang(b, [s * 0.028, 0.078, 0.118], [s * 0.031, 0.022, 0.134], 0.0072);
        fang(b, [s * 0.034, 0.05, 0.108], [s * 0.042, 0.1, 0.13], 0.006, { bone: 'jaw' });
        for (let i = 0; i < 3; i += 1) fang(b, [s * (0.005 + i * 0.0085), 0.076, 0.13 - i * 0.004], [s * (0.005 + i * 0.0085), 0.054, 0.134 - i * 0.004], 0.0042, { round: 4, steps: 2 });
      }
      for (let i = 0; i < 26; i += 1) {
        const a = i * 2.399;
        const q = Math.sqrt(i / 26);
        const x = Math.cos(a) * q * 0.075;
        const z = Math.sin(a) * q * 0.085 - 0.02;
        const y = 0.115 + 0.12 * Math.sqrt(Math.max(0.05, 1 - q * q));
        const l = 0.12 + 0.09 * Math.sin(i * 1.7) ** 2 + (1 - q) * 0.07;
        b.loft([[x, y - 0.02, z, 0.021, 0.014], [x * 1.35, y + l * 0.45, z * 1.2 - 0.015, 0.017, 0.011], [x * 1.5 + Math.sin(i) * 0.02, y + l, z * 1.3 - 0.045, 0.001, 0.001]], {
          color: (px, py, pz, u, t) => mixColor(0x3a0503, 0xff7a1e, smooth(0.25, 0.95, t)), glow: (px, py, pz, u, t) => smooth(0.3, 1, t) * 0.55, bone: 'head', round: 5, steps: 4, sway: (px, py, pz, u, t) => t * 0.45,
        });
      }
    });
    for (const s of limbs) {
      const k = s === 'L' ? 1 : -1;
      const blood = (x, y) => mixColor(red, 0x2a0302, smooth(1.12, 0.86, y));
      arm(b, s, rig, skin, blood, { girth: 0.82, style: { gloss: 0.6 } });
      hand(b, s, [k * rig.wrist[0], rig.wrist[1], 0], 0x2f0403, { bone: `hand${s}`, scale: 1.45, claw: 0.085, clawColor: 0x120606, curl: 0.42, gloss: 0.8, spread: 1.5 });
      leg(b, s, rig, skin, (x, y) => mixColor(deep, red, smooth(0.1, 0.7, y)), { girth: 0.8, top: 0.8, style: { gloss: 0.5 } });
      foot(b, s, rig, deep, { scale: 1.2, claw: 0.04 });
      for (let i = 0; i < 3; i += 1) fang(b, [k * 0.235, 1.2 - i * 0.055, -0.026], [k * 0.265, 1.22 - i * 0.055, -0.105 + i * 0.015], 0.011, { color: deep, bone: `fore${s}` });
      b.ring([k * 0.213, 1.38, 0], 0.045, 0.008, { color: 0xc8912e, tile: 'brass', gloss: 0.9, bone: `arm${s}`, around: 12, round: 5 });
    }
    for (let i = 0; i < 7; i += 1) fang(b, [0, 1.56 - i * 0.075, -0.075 - Math.sin(i * 0.5) * 0.015], [0, 1.6 - i * 0.075, -0.16 + i * 0.008], 0.014, { color: deep, skin: skin.torso });
    skirt(b, rig, skin, { color: 0x1d1210, tile: 'weave', hem: 0.62, waist: 1.12, width: 0.92, flare: 0.96, folds: 8, deep: 0.12, deform: ([x, y, z], u, t) => [x, t < 0.02 ? y + 0.09 * Math.sin(u * 62) : y, z] });
    belt(b, 1.11, [0.136, 0.1], 0.022, { color: 0xc8912e, tile: 'brass', gloss: 0.9 });
  },
  mohini(b, rig, skin) {
    const pale = 0xb9c6c4;
    torso(b, rig, skin, { width: 0.88, depth: 0.9, color: 0xe9eef2, tile: 'silk', uv: [0, 0.1, 1, 1], grow: 0.003, deform: ([x, y, z]) => [x, y, z + (z > 0 ? 0.026 * bump(y, 0, 1.43, 0, 0.075, 1) * smooth(0.16, 0.08, Math.abs(x)) : 0)] });
    neck(b, rig, skin, pale);
    b.at([0, rig.head, 0], [0, 0, 0], 1.02, () => {
      b.ball([0, 0.105, 0.008], [0.074, 0.12, 0.092], {
        tile: 'skin', gloss: 0.35, bone: 'head', round: 24, rings: 18,
        color: (x, y, z) => {
          const f = smooth(0, 0.05, z);
          const eye = f * bump(Math.abs(x), y, 0.031, 0.0, 0.024, 0.026);
          const tear = f * bump(Math.abs(x), y, 0.033, -0.045, 0.0075, 0.045) * 0.75;
          return mixColor(pale, 0x0b0d14, clamp01(eye * 1.1 + tear));
        },
        deform: ([x, y, z]) => {
          const f = smooth(-0.02, 0.06, z);
          const ax = Math.abs(x);
          const low = smooth(0.02, -0.12, y);
          return [x * mix(1, 0.66, low), y, z * mix(1, 0.9, low) + f * (0.01 * bump(ax, y, 0, -0.1, 0.025, 0.02) - 0.02 * bump(ax, y, 0.031, 0, 0.022, 0.018) - 0.005 * bump(ax, y, 0.045, -0.055, 0.016, 0.03))];
        },
      });
      b.loft([[0, 0.125, 0.09, 0.006, 0.006], [0, 0.085, 0.105, 0.0085, 0.011], [0, 0.07, 0.099, 0.009, 0.007]], { color: pale, tile: 'skin', bone: 'head', round: 7, steps: 4, dome: 0.003 });
      b.ball([0, 0.036, 0.084], [0.026, 0.006, 0.011], { color: 0x14060a, bone: 'jaw', round: 10, rings: 5 });
      b.loft([[-0.03, 0.045, 0.076, 0.002, 0.003], [-0.012, 0.0445, 0.092, 0.0035, 0.004], [0, 0.043, 0.0935, 0.0035, 0.004], [0.012, 0.0445, 0.092, 0.0035, 0.004], [0.03, 0.045, 0.076, 0.002, 0.003]], { color: 0x6b0f1c, gloss: 0.8, bone: 'head', round: 5, steps: 8, reference: [0, 0, 1] });
      b.loft([[-0.028, 0.041, 0.077, 0.002, 0.003], [0, 0.028, 0.092, 0.004, 0.005], [0.028, 0.041, 0.077, 0.002, 0.003]], { color: 0x6b0f1c, gloss: 0.8, bone: 'jaw', round: 5, steps: 8, reference: [0, 0, 1] });
      for (const s of [-1, 1]) {
        b.ball([s * 0.031, 0.105, 0.0745], [0.0125, 0.012, 0.011], { color: 0xc9f2ff, glow: 0.8, gloss: 1, bone: 'head', round: 10, rings: 7 });
        fang(b, [s * 0.012, 0.042, 0.09], [s * 0.0125, 0.024, 0.094], 0.003, { round: 5, steps: 2 });
        b.ball([s * 0.072, 0.07, 0.01], [0.009, 0.015, 0.009], { color: 0xd8a640, gloss: 0.95, bone: 'head', round: 8, rings: 5 });
      }
      b.ball([0, 0.158, 0.087], 0.0065, { color: 0xb3122a, gloss: 0.8, bone: 'head', round: 8, rings: 5 });
      b.ball([0, 0.115, -0.004], [0.084, 0.125, 0.1], {
        color: 0x0d0c10, tile: 'hair', gloss: 0.4, bone: 'head', round: 24, rings: 12, span: [0.22, 1],
        deform: ([x, y, z]) => {
          const f = smooth(-0.02, 0.06, z);
          const part = Math.exp(-((x / 0.05) ** 2));
          const edge = mix(-0.1, 0.03 + part * 0.045, f);
          return [x, mix(edge, y, smooth(-0.12, 0.11, y)), z];
        },
      });
    });
    const hairSkin = (x, y) => {
      const h = smooth(1.5, 1.68, y);
      const c = smooth(1.05, 1.4, y);
      return [['head', h], ['chest', (1 - h) * c], ['spine', (1 - h) * (1 - c)]];
    };
    b.loft([[0, 1.83, -0.04, 0.086, 0.07], [0, 1.7, -0.07, 0.1, 0.062], [0, 1.5, -0.115, 0.135, 0.05], [0, 1.2, -0.145, 0.14, 0.042], [0, 0.9, -0.17, 0.115, 0.034], [0, 0.66, -0.19, 0.05, 0.014]], {
      color: 0x0d0c10, tile: 'hair', gloss: 0.4, skin: hairSkin, round: 20, steps: 14, sway: (x, y, z, u, t) => t * 0.7,
      modulate: (u, t) => 1 + 0.07 * Math.sin(u * 56) * t,
      deform: ([x, y, z], u, t) => [x, t > 0.99 ? y + 0.1 * Math.sin(u * 44) : y, z],
    });
    for (const s of [-1, 1]) {
      b.loft([[s * 0.045, 1.875, 0.02, 0.02, 0.02], [s * 0.07, 1.8, 0.035, 0.024, 0.024], [s * 0.076, 1.66, 0.05, 0.028, 0.02], [s * 0.095, 1.42, 0.125, 0.026, 0.012], [s * 0.09, 1.2, 0.125, 0.018, 0.01], [s * 0.085, 1.05, 0.13, 0.002, 0.002]], { color: 0x0d0c10, tile: 'hair', gloss: 0.4, skin: hairSkin, round: 8, steps: 14, sway: (x, y, z, u, t) => t * 0.55 });
    }
    for (const s of limbs) {
      const k = s === 'L' ? 1 : -1;
      arm(b, s, rig, skin, (x, y) => mixColor(pale, 0x4a5460, smooth(1.12, 0.98, y) * 0.7), { girth: 0.76, sleeve: { end: 0.62, tile: 'silk', color: 0xe9eef2 } });
      hand(b, s, [k * rig.wrist[0], rig.wrist[1], 0], 0x66727a, { bone: `hand${s}`, scale: 1.12, claw: 0.05, clawColor: 0x14141c, curl: 0.25, spread: 1.3 });
      for (let i = 0; i < 3; i += 1) b.ring([k * 0.194, 1.02 + i * 0.013, 0], 0.024, 0.0038, { color: i === 1 ? 0xa01228 : 0xd8a640, gloss: 0.95, bone: `fore${s}`, around: 12, round: 4 });
    }
    skirt(b, rig, skin, {
      color: (x, y, z, u, t) => mixColor(0x7fa6bf, 0xe9eef2, smooth(0, 0.4, t)), glow: (x, y, z, u, t) => (1 - smooth(0, 0.3, t)) * 0.12, tile: 'silk', uv: [0, 0.12, 1, 1], hem: 0.12, waist: 1.18, width: 0.86, flare: 1.22, folds: 10, deep: 0.13, steps: 14, sway: (x, y, z, u, t) => (1 - t) * 0.8,
      deform: ([x, y, z], u, t) => [x, t < 0.02 ? y + 0.13 * Math.sin(u * 50) : y, z - (1 - t) ** 2 * 0.16],
    });
    b.loft([[-0.12, 1.14, 0.08, 0.05, 0.008], [-0.02, 1.3, 0.12, 0.062, 0.01], [0.06, 1.46, 0.112, 0.06, 0.012], [0.095, 1.605, 0.02, 0.05, 0.014], [0.1, 1.5, -0.12, 0.06, 0.01], [0.11, 1.15, -0.2, 0.085, 0.008], [0.13, 0.75, -0.26, 0.1, 0.006], [0.15, 0.4, -0.36, 0.08, 0.004]], {
      color: 0xf3f6f8, tile: 'silk', uv: [0, 1, 1, 0], reference: [0.85, 0.5, 0], round: 10, steps: 24,
      skin: (x, y) => { const t = smooth(1.05, 1.3, y); return [['hips', 1 - t], ['chest', t]]; }, sway: (x, y, z, u, t) => Math.max(0, t - 0.55) * 1.6,
    });
    for (let i = 0; i < 9; i += 1) {
      const a = mix(-1.1, 1.1, i / 8);
      b.ball([Math.sin(a) * 0.066, 1.605 - Math.cos(a) * 0.07, 0.03 + Math.cos(a) * 0.06], 0.0075, { color: 0xd8a640, gloss: 0.95, skin: skin.torso, round: 6, rings: 4 });
    }
  },
};

const cache = new Map();

export function yakaGeometry(type, detail) {
  const key = `${type}:${detail}`;
  if (!cache.has(key)) {
    const b = new Builder(detail, BONE_INDEX);
    BUILD[type](b, YAKAS[type].rig, skins(YAKAS[type].rig));
    cache.set(key, b.geometry());
  }
  return cache.get(key);
}
