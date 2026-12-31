import { Builder, mix, mixColor, smooth } from './builder.js';
import { BONE_INDEX, HUMAN, skins } from './rig.js';
import { hand, arm, foot, leg, torso, neck, head, hairCap, skirt, belt, beads } from './anatomy.js';
import { drumShape, gourdShape, coilShape } from './shapes.js';

const limbs = ['L', 'R'];

export const ROLES = {
  adura: {
    scale: 1, skin: 0x8f5c3b, style: { hunch: 0.05, armOut: 0.06, swing: 0.9 },
  },
  madinna: {
    scale: 0.99, skin: 0x754729, style: { hunch: 0.02, armOut: 0.05, swing: 1.05 },
  },
  drummer: {
    scale: 1.01, skin: 0x9a6240, style: { hunch: -0.03, armOut: 0.16, swing: 0.75 },
  },
  fisher: {
    scale: 1.02, skin: 0x6a3f27, style: { hunch: 0.03, armOut: 0.09, swing: 1 },
  },
  tuk: {
    scale: 0.98, skin: 0xa56d49, style: { hunch: 0, armOut: 0.05, swing: 1.15 },
  },
  achchi: {
    scale: 0.9, skin: 0xa06b4a, style: { hunch: 0.2, armOut: 0.05, swing: 0.7 },
  },
};

export const ROLE_IDS = Object.keys(ROLES);

const DRESS = {
  adura(b, rig, skin, tone) {
    torso(b, rig, skin, { color: (x, y, z) => mixColor(tone, 0x2c160c, z > 0.05 ? 0.25 * Math.exp(-((x / 0.014) ** 2)) : 0), from: rig.hips });
    neck(b, rig, skin, tone);
    head(b, rig, { color: tone, age: 1, browColor: 0x9a938a, brow: 0.0055, paint: (c, x, y, z) => {
      const line = z > 0.05 && y > 0.045 && y < 0.09 && Math.abs(x) < 0.03 ? 0.75 : 0;
      return mixColor(c, 0xe8ddc8, line * 0.3);
    } });
    for (const s of limbs) {
      arm(b, s, rig, skin, tone);
      hand(b, s, [rig.wrist[0] * (s === 'L' ? 1 : -1), rig.wrist[1], 0], tone, { bone: `hand${s}` });
      leg(b, s, rig, skin, tone, { top: rig.knee + 0.01 });
      foot(b, s, rig, tone);
      const k = s === 'L' ? 1 : -1;
      b.ring([k * 0.199, 1.24, 0], 0.046, 0.007, { color: 0xb0201c, tile: 'coir', bone: `arm${s}`, around: 14, round: 5 });
      b.ring([k * 0.214, 0.9, 0], 0.028, 0.006, { color: 0xb0201c, tile: 'coir', bone: `fore${s}`, around: 12, round: 5 });
    }
    skirt(b, rig, skin, { tile: 'ritual', hem: 0.12, flare: 1.08, folds: 11 });
    belt(b, 1.015, [0.153, 0.117], 0.04, { color: 0xa31f1c, tile: 'weave' });
    b.loft([[0.1, 1.02, 0.115, 0.022, 0.008], [0.115, 0.86, 0.15, 0.03, 0.008], [0.118, 0.66, 0.165, 0.038, 0.007]], {
      color: 0xa31f1c, tile: 'weave', skin: skin.skirt, round: 6, steps: 5, sway: (x, y, z, u, t) => t * 0.35,
    });
    const neckline = [];
    for (let i = 0; i < 15; i += 1) {
      const a = mix(-1.25, 1.25, i / 14);
      const low = Math.cos(a * 1.2);
      neckline.push([Math.sin(a) * 0.1, 1.43 - low * 0.155, 0.055 + Math.cos(a) * 0.066]);
    }
    beads(b, neckline, 0.0115, 0x5a2a14, { tile: 'wood' });
    b.ball([0, 1.255, 0.13], [0.021, 0.026, 0.012], { color: 0xc99a35, tile: 'brass', gloss: 0.9, bone: 'chest', round: 10, rings: 6 });
    hairCap(b, rig, 0x6d6760, { line: 0.07, back: -0.075, thick: 0.012 });
    b.loft([[0, rig.head + 0.09, -0.1, 0.03, 0.03], [0, rig.head + 0.085, -0.135, 0.036, 0.036], [0, rig.head + 0.07, -0.16, 0.02, 0.02]], {
      color: 0x6d6760, tile: 'hair', bone: 'head', round: 9, steps: 4, dome: 0.01,
    });
    b.ring([0, rig.head + 0.148, 0.004], [0.084, 0.102], 0.011, { color: 0xb0201c, tile: 'coir', bone: 'head', around: 22, round: 6, flat: 1.3, rotation: [0.12, 0, 0] });
    b.loft([[0, rig.head + 0.06, 0.083, 0.012, 0.007], [0, rig.head + 0.045, 0.099, 0.03, 0.009], [0, rig.head + 0.0, 0.098, 0.034, 0.018], [0, rig.head - 0.06, 0.088, 0.02, 0.014], [0, rig.head - 0.115, 0.08, 0.004, 0.004]], {
      color: 0xb7b0a6, tile: 'hair', bone: 'head', round: 10, steps: 8, sway: (x, y, z, u, t) => t * 0.12,
      deform: ([x, y, z]) => {
        const mouth = Math.exp(-((x / 0.02) ** 2) - (((y - rig.head - 0.037) / 0.009) ** 2));
        return [x, y, z - mouth * 0.012];
      },
    });
    for (const s of [-1, 1]) {
      b.loft([[s * 0.002, rig.head + 0.052, 0.107, 0.006, 0.005], [s * 0.022, rig.head + 0.045, 0.1, 0.006, 0.006], [s * 0.04, rig.head + 0.026, 0.084, 0.004, 0.004]], {
        color: 0xc4bdb2, tile: 'hair', bone: 'head', round: 6, steps: 4, reference: [0, 0, 1],
      });
    }
    b.at([-0.2, 0.9, 0.06], [0, 0, 0], 0.62, () => {
      b.ball([0, 0, 0], [0.075, 0.06, 0.075], { color: 0xc08a2c, tile: 'brass', gloss: 0.9, bone: 'hips', round: 12, rings: 7, span: [0, 0.62] });
      b.ring([0, 0.022, 0], 0.07, 0.008, { color: 0xd8a640, tile: 'brass', gloss: 0.9, bone: 'hips', around: 14 });
      b.ball([0, 0.012, 0], [0.066, 0.022, 0.066], { color: 0x3a2a22, bone: 'hips', round: 10, rings: 4 });
      for (const a of [0, 2.1, 4.2]) b.loft([[Math.cos(a) * 0.07, 0.025, Math.sin(a) * 0.07, 0.003, 0.003], [0.02, 0.2, -0.04, 0.003, 0.003]], { color: 0xd8a640, bone: 'hips', round: 4, steps: 1 });
    });
  },
  madinna(b, rig, skin, tone) {
    torso(b, rig, skin, { color: 0xe4ddca, tile: 'weave', from: rig.hips, grow: 0.004, width: 0.96, depth: 0.95 });
    b.loft([[0, rig.neck - 0.055, 0.072, 0.05, 0.02], [0, rig.neck - 0.015, 0.03, 0.058, 0.04], [0, rig.neck + 0.02, 0, 0.052, 0.054]], { color: tone, tile: 'skin', skin: skin.torso, round: 12, steps: 4 });
    neck(b, rig, skin, tone);
    head(b, rig, { color: tone, jaw: 0.96, brow: 0.005 });
    for (const s of limbs) {
      const k = s === 'L' ? 1 : -1;
      arm(b, s, rig, skin, tone, { girth: 1.02 });
      hand(b, s, [rig.wrist[0] * k, rig.wrist[1], 0], tone, { bone: `hand${s}` });
      leg(b, s, rig, skin, tone, { top: 0.72 });
      foot(b, s, rig, tone);
      b.ring([k * rig.hip, 0.105, 0], 0.034, 0.008, { color: 0xa07a48, tile: 'coir', bone: `shin${s}`, around: 12, round: 5 });
    }
    skirt(b, rig, skin, { tile: 'stripes', hem: 0.52, flare: 1.0, folds: 7, deep: 0.045 });
    b.loft([[0.0, 0.99, 0.128, 0.05, 0.02], [0.012, 0.9, 0.158, 0.062, 0.022], [0.02, 0.78, 0.17, 0.07, 0.014], [0.02, 0.66, 0.165, 0.04, 0.006]], { tile: 'stripes', color: 0xffffff, skin: skin.skirt, round: 8, steps: 6 });
    belt(b, 1.02, [0.15, 0.112], 0.024, { color: 0x5b3a20, tile: 'leather' });
    hairCap(b, rig, 0x14100e, { line: 0.066, back: -0.055, thick: 0.014, curl: 0.03 });
    b.loft([[0, rig.head + 0.135, 0, 0.087, 0.106], [0, rig.head + 0.155, 0, 0.096, 0.114], [0, rig.head + 0.175, 0, 0.09, 0.108]], { color: 0xb7402a, tile: 'checks', bone: 'head', round: 20, steps: 3, caps: 'none' });
    b.loft([[-0.02, rig.head + 0.155, -0.112, 0.016, 0.012], [-0.045, rig.head + 0.11, -0.135, 0.02, 0.006], [-0.05, rig.head + 0.04, -0.13, 0.024, 0.004]], { color: 0xb7402a, tile: 'checks', bone: 'head', round: 6, steps: 4, sway: (x, y, z, u, t) => t * 0.4 });
    for (const s of [-1, 1]) b.loft([[s * 0.002, rig.head + 0.052, 0.107, 0.005, 0.005], [s * 0.018, rig.head + 0.048, 0.101, 0.005, 0.005], [s * 0.034, rig.head + 0.04, 0.086, 0.002, 0.002]], { color: 0x17110e, tile: 'hair', bone: 'head', round: 5, steps: 4, reference: [0, 0, 1] });
    for (let i = 0; i < 3; i += 1) {
      b.ring([-0.012 + i * 0.012, 1.2 - i * 0.004, 0.002], [0.262, 0.128 + i * 0.004], 0.0095, {
        color: 0xb08a55, tile: 'coir', bone: 'chest', around: 30, round: 6, rotation: [0, 0, 1.08],
      });
    }
    b.at([0.2, 0.84, -0.06], [0.05, 0, 0.1], 0.85, () => gourdShape(b, 'hips'));
    b.at([-0.175, 0.93, -0.03], [0.25, 0, -0.08], 1, () => {
      b.box([0, -0.04, 0], [0.02, 0.17, 0.05], { color: 0x4a2c18, tile: 'leather', bone: 'hips' });
      b.loft([[0, 0.045, 0, 0.011, 0.016], [0, 0.13, 0.006, 0.013, 0.018]], { color: 0x8a5a2e, tile: 'wood', bone: 'hips', round: 7, steps: 2, dome: 0.006 });
    });
  },
  drummer(b, rig, skin, tone) {
    torso(b, rig, skin, { color: tone, from: rig.hips, belly: 0.012 });
    neck(b, rig, skin, tone);
    head(b, rig, { color: tone, jaw: 1.06, brow: 0.0046 });
    for (const s of limbs) {
      const k = s === 'L' ? 1 : -1;
      arm(b, s, rig, skin, tone, { girth: 1.06 });
      hand(b, s, [rig.wrist[0] * k, rig.wrist[1], 0], tone, { bone: `hand${s}` });
      leg(b, s, rig, skin, tone, { top: rig.knee + 0.01 });
      foot(b, s, rig, tone);
      for (let i = 0; i < 2; i += 1) b.ring([k * 0.2, 1.235 + i * 0.022, 0], 0.049, 0.007, { color: i ? 0xe8b13a : 0xb3211d, tile: 'brass', gloss: 0.7, bone: `arm${s}`, around: 14, round: 5 });
      b.ring([k * 0.214, 0.905, 0], 0.03, 0.009, { color: 0xe2e2dc, gloss: 0.95, bone: `fore${s}`, around: 12, round: 5 });
      b.ring([k * rig.hip, 0.1, 0], 0.036, 0.01, { color: 0xd9a63c, tile: 'brass', gloss: 0.9, bone: `shin${s}`, around: 12, round: 5 });
      b.ball([k * 0.08, rig.head + 0.072, 0.004], 0.011, { color: 0xe8b13a, gloss: 0.9, bone: 'head', round: 7, rings: 5 });
    }
    skirt(b, rig, skin, { tile: 'dancer', hem: 0.16, flare: 1.14, folds: 13, deep: 0.07 });
    belt(b, 1.01, [0.158, 0.125], 0.05, { color: 0xb3211d, tile: 'weave' });
    belt(b, 1.01, [0.162, 0.129], 0.016, { color: 0xe8b13a, tile: 'brass', gloss: 0.7 });
    b.loft([[0, rig.head + 0.125, 0, 0.086, 0.104], [0, rig.head + 0.16, 0, 0.101, 0.117], [0, rig.head + 0.2, -0.004, 0.09, 0.104], [0, rig.head + 0.235, -0.01, 0.05, 0.06]], {
      color: 0xf3efe4, tile: 'weave', bone: 'head', round: 20, steps: 7, dome: 0.012, caps: 'end',
      modulate: (u, t) => 1 + 0.03 * Math.sin(u * 50 + t * 9),
    });
    b.loft([[0, rig.head + 0.128, 0, 0.091, 0.108], [0, rig.head + 0.15, 0, 0.1035, 0.1195]], { color: 0xb3211d, tile: 'weave', bone: 'head', round: 20, steps: 1, caps: 'none' });
    b.loft([[0.03, rig.head + 0.14, -0.115, 0.02, 0.012], [0.05, rig.head + 0.05, -0.14, 0.03, 0.006], [0.055, rig.head - 0.08, -0.14, 0.036, 0.004]], { color: 0xf3efe4, tile: 'weave', bone: 'head', round: 6, steps: 5, sway: (x, y, z, u, t) => t * 0.4 });
    hairCap(b, rig, 0x120e0c, { line: 0.085, back: -0.05, thick: 0.006 });
    for (const s of [-1, 1]) b.loft([[s * 0.002, rig.head + 0.053, 0.108, 0.006, 0.006], [s * 0.022, rig.head + 0.05, 0.1, 0.006, 0.007], [s * 0.045, rig.head + 0.062, 0.08, 0.002, 0.002]], { color: 0x120e0c, tile: 'hair', bone: 'head', round: 6, steps: 5, reference: [0, 0, 1] });
    b.at([0, 0.965, 0.235], [0, 0, 0], 1, () => drumShape(b, 'hips'));
    for (const s of [-1, 1]) {
      b.loft([[s * 0.17, 1.03, 0.2, 0.012, 0.004], [s * 0.15, 1.2, 0.14, 0.014, 0.004], [s * 0.1, 1.41, 0.075, 0.016, 0.004], [s * 0.07, 1.465, -0.01, 0.016, 0.004], [s * 0.03, 1.42, -0.085, 0.016, 0.004]], {
        color: 0xb3211d, tile: 'weave', skin: (x, y) => { const t = smooth(1.02, 1.25, y); return [['hips', 1 - t], ['chest', t]]; }, round: 6, steps: 9,
      });
    }
  },
  fisher(b, rig, skin, tone) {
    torso(b, rig, skin, { color: 0x3f7a74, tile: 'weave', from: rig.hips - 0.05, grow: 0.007, width: 1.05, depth: 1.05 });
    neck(b, rig, skin, tone);
    b.loft([[0, rig.neck - 0.1, 0.098, 0.004, 0.012], [0, rig.neck - 0.045, 0.062, 0.036, 0.024], [0, rig.neck, 0.032, 0.05, 0.028]], { color: tone, tile: 'skin', skin: skin.torso, round: 8, steps: 4 });
    head(b, rig, { color: tone, jaw: 1.05, age: 0.4, nose: 1.12 });
    for (const s of limbs) {
      const k = s === 'L' ? 1 : -1;
      arm(b, s, rig, skin, tone, { girth: 1.14 });
      hand(b, s, [rig.wrist[0] * k, rig.wrist[1], 0], tone, { bone: `hand${s}`, scale: 1.06 });
      leg(b, s, rig, skin, tone, { top: 0.66, girth: 1.06 });
      foot(b, s, rig, tone);
    }
    skirt(b, rig, skin, { tile: 'checks', hem: 0.44, flare: 1.02, folds: 8 });
    b.loft([[0.03, 0.985, 0.13, 0.055, 0.018], [0.03, 0.95, 0.145, 0.05, 0.022], [0.035, 0.89, 0.15, 0.02, 0.01]], { tile: 'checks', color: 0xffffff, skin: skin.skirt, round: 8, steps: 3, dome: 0.005 });
    hairCap(b, rig, 0x17120f, { line: 0.075, back: -0.06, thick: 0.01, curl: 0.02 });
    b.loft([[0, rig.head - 0.022, 0.07, 0.034, 0.02], [0, rig.head + 0.01, 0.083, 0.043, 0.02], [0, rig.head + 0.03, 0.094, 0.026, 0.008]], { color: 0x1b1411, tile: 'hair', bone: 'head', round: 10, steps: 4, dome: 0.006 });
    for (const s of [-1, 1]) {
      b.loft([[s * 0.002, rig.head + 0.052, 0.107, 0.006, 0.006], [s * 0.021, rig.head + 0.047, 0.101, 0.006, 0.006], [s * 0.036, rig.head + 0.02, 0.086, 0.005, 0.005]], { color: 0x1b1411, tile: 'hair', bone: 'head', round: 6, steps: 4, reference: [0, 0, 1] });
      b.loft([[s * 0.068, rig.head + 0.13, 0.03, 0.002, 0.002], [s * 0.066, rig.head + 0.03, 0.045, 0.002, 0.002], [0, rig.head - 0.035, 0.06, 0.002, 0.002]], { color: 0x3a2a1a, bone: 'head', round: 3, steps: 5 });
    }
    b.loft([[0, rig.head + 0.128, 0, 0.235, 0.235], [0, rig.head + 0.14, 0, 0.228, 0.228], [0, rig.head + 0.19, 0, 0.135, 0.135], [0, rig.head + 0.25, 0, 0.05, 0.05], [0, rig.head + 0.285, 0, 0.012, 0.012]], { color: 0xffffff, tile: 'straw', bone: 'head', round: 22, steps: 7, straight: true });
    b.at([0.085, 1.41, 0], [0, 0, 0], 1, () => {
      for (let i = 0; i < 5; i += 1) {
        const x = -0.018 + i * 0.013;
        b.loft([[x + 0.03, 1.02 - 1.41 + i * 0.02, 0.15, 0.014, 0.014], [x + 0.01, -0.17, 0.142, 0.017, 0.017], [x, 0.01, 0.08, 0.016, 0.016], [x, 0.05, 0, 0.016, 0.016], [x, 0.005, -0.09, 0.016, 0.016], [x + 0.01, -0.2, -0.135, 0.017, 0.017], [x + 0.03, -0.43 + i * 0.025, -0.14, 0.014, 0.014]], {
          color: i % 2 ? 0x8fa79a : 0xb9c4b0, tile: 'coir', bone: 'chest', round: 5, steps: 12,
          deform: ([px, py, pz], u, t) => [px + Math.sin(t * 40 + i * 2) * 0.005, py, pz + Math.cos(t * 33 + i) * 0.004],
        });
      }
      for (let i = 0; i < 4; i += 1) b.ball([0.025 + (i % 2) * 0.028, -0.36 - (i >> 1) * 0.04, 0.16 + (i % 2) * 0.006], [0.016, 0.02, 0.012], { color: 0xc8552d, tile: 'husk', bone: 'chest', round: 7, rings: 5 });
    });
  },
  tuk(b, rig, skin, tone) {
    torso(b, rig, skin, { color: 0xffffff, tile: 'shirt', from: rig.hips - 0.07, grow: 0.016, depth: 1.02 });
    b.ring([0, rig.neck + 0.002, -0.002], [0.058, 0.06], 0.009, { color: 0x1f6a5b, tile: 'weave', skin: skin.torso, around: 16, round: 5, rotation: [0.16, 0, 0] });
    neck(b, rig, skin, tone);
    head(b, rig, { color: tone, jaw: 0.94, brow: 0.0048 });
    for (const s of limbs) {
      const k = s === 'L' ? 1 : -1;
      arm(b, s, rig, skin, tone, { girth: 0.96, sleeve: { end: 0.6, tile: 'weave', color: 0xe8b52c } });
      hand(b, s, [rig.wrist[0] * k, rig.wrist[1], 0], tone, { bone: `hand${s}` });
      leg(b, s, rig, skin, 0xffffff, { tile: 'denim', girth: 1.13 });
      b.loft([[k * rig.hip, 0.1, 0.002, 0.052, 0.058], [k * rig.hip, 0.14, 0.001, 0.05, 0.055], [k * rig.hip, 0.26, -0.002, 0.05, 0.055]], { color: 0xffffff, tile: 'denim', bone: `shin${s}`, round: 10, steps: 3, caps: 'none' });
      foot(b, s, rig, tone, { sandal: 0x2f7fc1 });
    }
    b.ball([0, rig.hips - 0.03, 0], [0.15, 0.09, 0.108], { color: 0xffffff, tile: 'denim', bone: 'hips', round: 14, rings: 6 });
    hairCap(b, rig, 0x100c0b, { line: 0.075, back: -0.06, thick: 0.013 });
    b.ball([0, rig.head + 0.12, 0.0], [0.099, 0.128, 0.118], { color: (x, y, z) => (z > 0.06 && y < 0.1 && Math.abs(x) < 0.05 ? 0xe8b52c : 0x24507a), tile: 'weave', bone: 'head', round: 20, rings: 7, span: [0.56, 1] });
    b.loft([[0, rig.head + 0.137, 0.08, 0.082, 0.008], [0, rig.head + 0.138, 0.14, 0.078, 0.007], [0, rig.head + 0.127, 0.19, 0.05, 0.005]], {
      color: 0x24507a, tile: 'weave', bone: 'head', round: 12, steps: 5, dome: 0.006, deform: ([x, y, z]) => [x, y - x * x * 2.4, z],
    });
    b.ball([0, rig.head + 0.247, 0], 0.009, { color: 0x24507a, bone: 'head', round: 6, rings: 4 });
    b.loft([[0, rig.head + 0.028, 0.092, 0.006, 0.004], [0, rig.head + 0.012, 0.1, 0.012, 0.005], [0, rig.head - 0.008, 0.092, 0.006, 0.004]], { color: 0x15100e, tile: 'hair', bone: 'head', round: 6, steps: 3 });
    b.loft([[-0.16, 0.99, 0.1, 0.013, 0.004], [-0.07, 1.16, 0.138, 0.013, 0.004], [0.03, 1.31, 0.14, 0.013, 0.004], [0.1, 1.465, 0.0, 0.013, 0.004], [0.03, 1.32, -0.115, 0.013, 0.004], [-0.1, 1.12, -0.125, 0.013, 0.004], [-0.165, 0.99, -0.03, 0.013, 0.004]], { color: 0x2c2521, tile: 'leather', skin: skin.torso, round: 6, steps: 16, reference: [0.7, -0.7, 0] });
    b.at([-0.205, 0.92, 0.03], [0, 0.1, 0.05], 1, () => {
      b.loft([[0, -0.1, 0, 0.04, 0.09], [0, 0, 0, 0.046, 0.1], [0, 0.08, 0, 0.036, 0.094]], { color: 0x7a3b22, tile: 'leather', bone: 'hips', round: 12, steps: 5, square: 0.55, dome: 0.008 });
      b.loft([[-0.03, 0.085, 0, 0.012, 0.096], [-0.05, 0.03, 0, 0.008, 0.099], [-0.052, -0.02, 0, 0.006, 0.09]], { color: 0x5c2a18, tile: 'leather', bone: 'hips', round: 10, steps: 4, square: 0.6 });
      b.ball([-0.058, -0.012, 0], [0.006, 0.012, 0.012], { color: 0xe0b048, gloss: 0.9, bone: 'hips', round: 8, rings: 5 });
    });
    b.ring([0.2135, 0.9, 0], [0.026, 0.03], 0.008, { color: 0x1c1c20, tile: 'leather', bone: 'foreL', around: 14, round: 5, flat: 1.6 });
    b.ball([0.243, 0.9, 0], [0.006, 0.015, 0.015], { color: 0xd8dde0, gloss: 1, bone: 'foreL', round: 10, rings: 5 });
    b.loft([[0.075, 1.31, 0.135, 0.034, 0.008], [0.076, 1.42, 0.09, 0.034, 0.014], [0.06, 1.48, 0.0, 0.03, 0.017], [0, 1.485, -0.075, 0.028, 0.018], [-0.06, 1.48, 0.0, 0.03, 0.017], [-0.076, 1.42, 0.09, 0.034, 0.014], [-0.075, 1.27, 0.138, 0.034, 0.008]], {
      color: 0xc8402e, tile: 'checks', bone: 'chest', round: 8, steps: 18, reference: [1, 0, 0],
    });
  },
  achchi(b, rig, skin, tone) {
    torso(b, rig, skin, { color: 0xf1ece4, tile: 'lace', from: rig.hips, grow: 0.007, belly: 0.012, width: 1.03 });
    neck(b, rig, skin, tone);
    head(b, rig, { color: tone, age: 1.3, jaw: 0.95, browColor: 0x8d8680, brow: 0.0032, closed: 0.05, lip: 0x8a3a30 });
    for (const s of limbs) {
      const k = s === 'L' ? 1 : -1;
      arm(b, s, rig, skin, tone, { girth: 0.92, sleeve: { end: 0.72, tile: 'lace', color: 0xf1ece4 } });
      hand(b, s, [rig.wrist[0] * k, rig.wrist[1], 0], tone, { bone: `hand${s}`, scale: 0.95 });
      b.ring([k * 0.202, 1.196, 0.002], [0.05, 0.056], 0.007, { color: 0xffffff, tile: 'weave', bone: `arm${s}`, around: 14, round: 5 });
      for (let i = 0; i < 2; i += 1) b.ring([k * 0.2135, 0.9 + i * 0.018, 0], 0.029, 0.0048, { color: i ? 0xd9a63c : 0xb3211d, gloss: 0.9, bone: `fore${s}`, around: 12, round: 5 });
      leg(b, s, rig, skin, tone, { top: rig.knee - 0.05 });
      foot(b, s, rig, tone, { sandal: 0x7a2a2a });
      b.ball([k * 0.08, rig.head + 0.07, 0.005], [0.007, 0.01, 0.007], { color: 0xe8b13a, gloss: 0.9, bone: 'head', round: 6, rings: 5 });
    }
    skirt(b, rig, skin, { tile: 'batik', hem: 0.11, flare: 1.03, folds: 9, deep: 0.035, width: 1.04 });
    b.loft([[-0.13, 0.97, 0.09, 0.05, 0.01], [-0.02, 1.12, 0.135, 0.06, 0.012], [0.08, 1.32, 0.122, 0.055, 0.012], [0.105, 1.445, 0.03, 0.05, 0.014], [0.1, 1.4, -0.08, 0.055, 0.012], [0.09, 1.2, -0.13, 0.065, 0.01], [0.09, 0.94, -0.165, 0.075, 0.008], [0.09, 0.72, -0.185, 0.08, 0.006]], {
      color: 0xffffff, tile: 'batik', reference: [0.85, 0.5, 0], round: 8, steps: 20,
      skin: (x, y) => { const t = smooth(0.95, 1.2, y); return [['hips', 1 - t], ['chest', t]]; }, sway: (x, y, z, u, t) => Math.max(0, t - 0.75) * 0.8,
    });
    hairCap(b, rig, 0xb9b5b0, { line: 0.078, back: -0.05, thick: 0.007 });
    b.ball([0, rig.head + 0.09, -0.115], [0.043, 0.04, 0.036], { color: 0xb9b5b0, tile: 'hair', bone: 'head', gloss: 0.4, round: 12, rings: 8 });
    b.ring([0, rig.head + 0.09, -0.1], 0.034, 0.007, { color: 0xf5f0e0, bone: 'head', rotation: [1.57, 0, 0], around: 14, round: 5 });
    for (const s of [-1, 1]) {
      b.ring([s * 0.034, rig.head + 0.102, 0.11], 0.0205, 0.0022, { color: 0x2a2522, gloss: 0.8, bone: 'head', rotation: [Math.PI / 2, 0, 0], around: 16, round: 4 });
      b.loft([[s * 0.054, rig.head + 0.105, 0.107, 0.002, 0.002], [s * 0.081, rig.head + 0.108, 0.01, 0.002, 0.002]], { color: 0x2a2522, bone: 'head', round: 4, steps: 1 });
    }
    b.loft([[-0.014, rig.head + 0.106, 0.111, 0.0018, 0.0018], [0.014, rig.head + 0.106, 0.111, 0.0018, 0.0018]], { color: 0x2a2522, bone: 'head', round: 4, steps: 1 });
    b.at([-0.16, 0.93, 0.1], [0, 0, 0], 1, () => {
      b.ball([0, -0.03, 0], [0.043, 0.05, 0.04], { color: 0xb82a1c, tile: 'weave', bone: 'hips', round: 11, rings: 7 });
      b.loft([[0, 0.01, 0, 0.018, 0.016], [0, 0.025, 0, 0.014, 0.012], [0, 0.045, 0, 0.028, 0.024]], { color: 0xb82a1c, tile: 'weave', bone: 'hips', round: 9, steps: 3 });
      b.ring([0, 0.024, 0], 0.016, 0.004, { color: 0xe8b13a, bone: 'hips', around: 9, round: 4 });
    });
    beads(b, Array.from({ length: 11 }, (_, i) => {
      const a = mix(-1.1, 1.1, i / 10);
      return [Math.sin(a) * 0.066, 1.44 - Math.cos(a) * 0.06, 0.04 + Math.cos(a) * 0.057];
    }), 0.0062, 0xd9a63c, { skin: skin.torso });
  },
};

const cache = new Map();

export const TWINS = {
  adura: {
    skin: 0x6f4329,
    colors: { 0xb0201c: 0x2456a6, 0xa31f1c: 0x1f4a94, 0x6d6760: 0x1b1512, 0xb7b0a6: 0x241b17, 0xc4bdb2: 0x1b1512 },
    tiles: { ritual: { tile: 'ritual', color: 0x7fa6d8 } },
  },
  madinna: {
    skin: 0x99643f,
    colors: { 0xb7402a: 0xf0c040, 0xe4ddca: 0x3f7d5a },
    tiles: { stripes: { tile: 'checks', color: 0xffffff } },
  },
  drummer: {
    skin: 0x6d4129,
    colors: { 0xb3211d: 0x1d6b4a, 0xf3efe4: 0xe8c25a },
    tiles: { dancer: { tile: 'dancer', color: 0x8fd0a8 } },
  },
  fisher: {
    skin: 0x935c3a,
    colors: { 0x3f7a74: 0xa8452c, 0x8fa79a: 0x4a7f96, 0xb9c4b0: 0x6ba0b4 },
    tiles: { checks: { tile: 'stripes', color: 0xffffff }, straw: { tile: 'straw', color: 0xa87a52 } },
  },
  tuk: {
    skin: 0x74472c,
    colors: { 0x24507a: 0xa82c24, 0xe8b52c: 0xe9e4d6, 0x1f6a5b: 0xa82c24, 0xc8402e: 0x9fd0d8, 0x2f7fc1: 0xd0a02c },
    tiles: { shirt: { tile: 'weave', color: 0x2c7f8c } },
  },
  achchi: {
    skin: 0x7a4c30,
    colors: { 0xf1ece4: 0xc8606a, 0xb82a1c: 0x2f7a5a, 0xb9b5b0: 0x5a5350 },
    tiles: { batik: { tile: 'silk', color: 0x3f8f7a } },
  },
};

export const skinOf = (role, look = 0) => (look ? TWINS[role].skin : ROLES[role].skin);

export function villagerGeometry(role, detail, look = 0) {
  const key = `${role}:${detail}:${look}`;
  if (!cache.has(key)) {
    const b = new Builder(detail, BONE_INDEX, look ? TWINS[role] : null);
    DRESS[role](b, HUMAN, skins(HUMAN), skinOf(role, look));
    cache.set(key, b.geometry());
  }
  return cache.get(key);
}
