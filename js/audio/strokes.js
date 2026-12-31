import { add, blank, decay, filter, finish, layer, modes, noise, random, saturate, shape } from './synth.js';

const slap = (seed, seconds, low, high, fall) =>
  shape(filter(filter(noise(seconds, random(seed)), 'high', low), 'low', high), decay(0.0008, fall));

export const strokes = {
  dhom: (seed) => layer(0.75,
    [saturate(modes(0.75, 74 + (seed % 3), [[1, 1, 0.2, 0.55], [1.52, 0.42, 0.13, 0.3], [2.04, 0.3, 0.09, 0.2], [2.61, 0.2, 0.07], [4.1, 0.16, 0.05]]), 2.2), 0, 1],
    [slap(seed, 0.06, 200, 1600, 0.012), 0, 0.8]),
  nang: (seed) => layer(0.55,
    [modes(0.55, 168 + (seed % 3) * 2, [[1, 1, 0.14, 0.12], [1.5, 0.6, 0.12], [1.99, 0.5, 0.09], [2.52, 0.25, 0.07], [3.98, 0.14, 0.04]]), 0, 1],
    [slap(seed, 0.05, 700, 4200, 0.009), 0, 0.55]),
  thath: (seed) => layer(0.22,
    [modes(0.22, 356 + (seed % 3) * 5, [[1, 0.7, 0.03, 0.1], [1.63, 0.6, 0.022], [2.3, 0.4, 0.016], [3.7, 0.2, 0.01]]), 0, 0.8],
    [slap(seed, 0.09, 1100, 6500, 0.016), 0, 1.3]),
  dith: (seed) => layer(0.26,
    [modes(0.26, 118 + (seed % 3) * 2, [[1, 1, 0.045, 0.3], [1.6, 0.5, 0.03], [2.4, 0.25, 0.02]]), 0, 1],
    [slap(seed, 0.05, 500, 3000, 0.01), 0, 0.6]),
  gejji: (seed) => {
    const rand = random(seed);
    const out = blank(0.4);
    for (let index = 0; index < 9; index += 1) {
      const pitch = 3300 + rand() * 3600;
      add(out, modes(0.25, pitch, [[1, 1, 0.045], [1.47, 0.5, 0.03], [2.09, 0.25, 0.02]]), rand() * 0.07, 0.3 + rand() * 0.6);
    }
    return out;
  }
};

export const makeStroke = (name, seed) => finish(strokes[name](seed), 0.9);

export function phrase(seconds, step, pattern, seed = 5) {
  const names = { D: 'dhom', n: 'nang', t: 'thath', d: 'dith', g: 'gejji' };
  const out = blank(seconds);
  [...pattern].forEach((letter, index) => {
    if (names[letter]) add(out, makeStroke(names[letter], seed + index), index * step, letter === 'D' ? 1 : 0.7);
  });
  return out;
}
