import { Builder, mixColor, smooth } from './builder.js';
import { coilShape, drumShape } from './shapes.js';

const brass = { color: 0xcf9632, tile: 'brass', gloss: 0.9 };

const BUILD = {
  pot(b) {
    b.loft([[0, 0.004, 0, 0.035, 0.035], [0, 0.03, 0, 0.078, 0.078], [0, 0.08, 0, 0.1, 0.1], [0, 0.13, 0, 0.078, 0.078], [0, 0.162, 0, 0.042, 0.042], [0, 0.18, 0, 0.044, 0.044], [0, 0.198, 0, 0.062, 0.062]], {
      color: (x, y) => mixColor(0xb5552b, 0x5b2413, smooth(0.09, 0.0, y) * 0.7), tile: 'clay', gloss: 0.25, round: 18, steps: 14, caps: 'start',
    });
    b.loft([[0, 0.196, 0, 0.056, 0.056], [0, 0.17, 0, 0.034, 0.034]], { color: 0x2a120a, round: 14, steps: 1, caps: 'end' });
    b.ring([0, 0.118, 0], 0.0885, 0.004, { color: 0xe8d3b0, around: 22, round: 4 });
    b.ring([0, 0.1, 0], 0.0975, 0.003, { color: 0xe8d3b0, around: 22, round: 4 });
  },
  coconut(b) {
    b.ball([0, 0.092, 0], [0.076, 0.092, 0.076], {
      color: (x, y) => mixColor(0x8d6a35, 0x5b3a1a, smooth(0.0, 0.08, y)), tile: 'husk', gloss: 0.15, round: 16, rings: 12,
      deform: ([x, y, z], u) => { const k = 1 + 0.05 * Math.cos(u * Math.PI * 6); return [x * k, y, z * k]; },
    });
    b.loft([[0, 0.178, 0, 0.026, 0.026], [0.003, 0.19, 0, 0.016, 0.016], [0.008, 0.205, 0.002, 0.007, 0.007]], { color: 0x4a3016, tile: 'husk', round: 8, steps: 3 });
  },
  stone(b) {
    b.ball([0, 0.045, 0], [0.066, 0.045, 0.055], { color: 0x7d7a74, tile: 'clay', gloss: 0.1, round: 10, rings: 7, deform: ([x, y, z], u, v) => { const k = 1 + 0.09 * Math.sin(u * 19) * Math.sin(v * 8); return [x * k, y * k, z * k]; } });
  },
  net(b) {
    for (let i = 0; i < 6; i += 1) {
      b.loft(Array.from({ length: 11 }, (_, j) => {
        const a = (j / 10) * Math.PI * 2 + i;
        return [Math.cos(a) * (0.075 + 0.012 * Math.sin(i * 3 + j)), 0.03 + i * 0.019 + 0.01 * Math.sin(a * 2 + i), Math.sin(a) * (0.062 + 0.01 * Math.cos(i * 2 + j)), 0.019, 0.017];
      }), { color: i % 2 ? 0x9fb3a4 : 0xc6cfba, tile: 'coir', round: 6, steps: 16 });
    }
    b.loft([[-0.03, 0.02, 0.075, 0.012, 0.012], [0, 0.09, 0.088, 0.014, 0.014], [0.02, 0.155, 0.04, 0.012, 0.012]], { color: 0x9a7a46, tile: 'coir', round: 6, steps: 5 });
    for (let i = 0; i < 5; i += 1) b.ball([Math.cos(i * 1.3) * 0.088, 0.018, Math.sin(i * 1.3) * 0.078], [0.014, 0.018, 0.014], { color: 0xc8552d, tile: 'husk', round: 7, rings: 5 });
  },
  netOpen(b) {
    const drop = (r) => 0.32 * (1 - r * r);
    const spokes = 14;
    for (let i = 0; i < spokes; i += 1) {
      const a = (i / spokes) * Math.PI * 2;
      const p = (r) => [Math.cos(a) * r, drop(r), Math.sin(a) * r, 0.007, 0.007];
      b.loft([p(0.03), p(0.35), p(0.7), p(1)], { color: 0xc6cfba, tile: 'coir', round: 3, minRound: 3, steps: 4, caps: 'none' });
      b.ball([Math.cos(a), 0, Math.sin(a)], [0.026, 0.034, 0.026], { color: 0xc8552d, tile: 'husk', round: 6, rings: 4 });
    }
    for (const r of [0.14, 0.28, 0.42, 0.56, 0.7, 0.85, 1]) b.ring([0, drop(r), 0], r, 0.006, { color: 0xb2c0ae, tile: 'coir', around: 28, round: 3 });
  },
  chilli(b) {
    b.loft([[0, 0.004, 0, 0.035, 0.03], [0, 0.03, 0, 0.066, 0.056], [0, 0.075, 0, 0.06, 0.05], [0, 0.112, 0, 0.026, 0.024], [0, 0.128, 0, 0.026, 0.024], [0, 0.158, 0, 0.05, 0.044]], { color: 0xc9b083, tile: 'weave', gloss: 0.05, round: 14, steps: 10, modulate: (u, t) => 1 + 0.05 * Math.sin(u * 44) * (0.4 + t) });
    b.ring([0, 0.119, 0], 0.028, 0.006, { color: 0xb3211d, tile: 'coir', around: 12, round: 5 });
    b.ball([0, 0.15, 0], [0.043, 0.018, 0.038], { color: 0xc4200e, tile: 'husk', round: 12, rings: 5 });
    for (let i = 0; i < 4; i += 1) {
      const a = i * 1.7 + 0.4;
      const [c, s] = [Math.cos(a), Math.sin(a)];
      b.loft([[c * 0.012, 0.15, s * 0.012, 0.009, 0.009], [c * 0.032, 0.19, s * 0.03, 0.009, 0.009], [c * 0.06, 0.212, s * 0.055, 0.001, 0.001]], { color: 0xe0200f, gloss: 0.95, round: 7, steps: 5 });
    }
    b.ball([0, 0.06, 0.05], [0.018, 0.022, 0.008], { color: 0xc4200e, round: 8, rings: 5 });
  },
  incense(b) {
    b.loft([[0, 0.002, 0, 0.044, 0.044], [0, 0.012, 0, 0.04, 0.04], [0, 0.028, 0, 0.018, 0.018], [0, 0.045, 0, 0.05, 0.05], [0, 0.085, 0, 0.072, 0.072], [0, 0.105, 0, 0.068, 0.068]], { ...brass, round: 16, steps: 10, caps: 'start' });
    b.ring([0, 0.105, 0], 0.068, 0.007, { ...brass, around: 20, round: 6 });
    b.ball([0, 0.088, 0], [0.062, 0.022, 0.062], { color: 0x241a16, tile: 'bark', round: 14, rings: 6 });
    for (let i = 0; i < 6; i += 1) b.ball([Math.cos(i * 2.4) * 0.032, 0.107, Math.sin(i * 2.4) * 0.032], [0.013, 0.008, 0.011], { color: 0xff5a14, glow: 0.8, round: 6, rings: 4 });
    for (const a of [0.5, 2.6, 4.7]) b.loft([[Math.cos(a) * 0.07, 0.108, Math.sin(a) * 0.07, 0.003, 0.003], [Math.cos(a) * 0.05, 0.2, Math.sin(a) * 0.05, 0.003, 0.003], [0, 0.31, 0, 0.003, 0.003]], { ...brass, round: 4, steps: 3 });
    b.ring([0, 0.326, 0], 0.016, 0.004, { ...brass, rotation: [Math.PI / 2, 0, 0], around: 12, round: 5 });
  },
  rope(b) {
    b.at([0, 0.05, 0], [0, 0, 0], 1, () => coilShape(b, 'root'));
  },
  lamp(b) {
    b.loft([[0, 0.002, 0, 0.032, 0.032], [0, 0.018, 0, 0.055, 0.055], [0, 0.038, 0, 0.066, 0.066]], { color: 0xa9512a, tile: 'clay', round: 16, steps: 5, caps: 'start', deform: ([x, y, z], u) => [x, y, z + 0.024 * Math.exp(-(((u - 0.5) / 0.07) ** 2)) * (y / 0.038)] });
    b.ball([0, 0.03, 0], [0.058, 0.004, 0.058], { color: 0x8a6a1c, gloss: 1, round: 14, rings: 3 });
    b.loft([[0, 0.034, 0.05, 0.004, 0.004], [0, 0.046, 0.076, 0.003, 0.003]], { color: 0xe8dcc0, round: 5, steps: 1 });
    b.loft([[0, 0.042, 0.076, 0.003, 0.003], [0, 0.058, 0.077, 0.0125, 0.0125], [0, 0.08, 0.077, 0.007, 0.007], [0, 0.104, 0.077, 0.001, 0.001]], { color: 0xffb53a, glow: 1, round: 8, steps: 6, sway: (x, y, z, u, t) => t * 0.08 });
  },
  drum(b) {
    b.at([0, 0.125, 0], [0, 0, 0], 1, () => drumShape(b, 'root'));
  },
  key(b) {
    b.ring([0, 0.155, 0], 0.028, 0.008, { ...brass, rotation: [Math.PI / 2, 0, 0], around: 16, round: 6 });
    b.loft([[0, 0.128, 0, 0.009, 0.009], [0, 0.002, 0, 0.008, 0.008]], { ...brass, round: 8, steps: 1 });
    b.box([0.02, 0.015, 0], [0.03, 0.016, 0.008], brass);
    b.box([0.016, 0.042, 0], [0.022, 0.014, 0.008], brass);
  },
};

export const PROP_IDS = Object.keys(BUILD);
const cache = new Map();

export function propGeometry(type, detail = 1) {
  const id = BUILD[type] ? type : 'pot';
  const key = `${id}:${detail}`;
  if (!cache.has(key)) {
    const b = new Builder(detail);
    BUILD[id](b);
    cache.set(key, b.geometry());
  }
  return cache.get(key);
}
