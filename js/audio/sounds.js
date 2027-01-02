import { RATE, add, blank, decay, filter, finish, layer, modes, noise, random, saturate, shape, swell, tone } from './synth.js';
import { phrase } from './strokes.js';

const burst = (seconds, seed, type, frequency, q, curve) => shape(filter(noise(seconds, random(seed)), type, frequency, q), curve);

const knock = (pitch, fall = 0.05) => modes(fall * 6, pitch, [[1, 1, fall, 0.08], [2.71, 0.45, fall * 0.5], [5.1, 0.2, fall * 0.28]]);

const thud = (pitch, fall = 0.12) => modes(fall * 6, pitch, [[1, 1, fall, 0.7], [1.8, 0.3, fall * 0.5]]);

function creak(seconds, seed, low, high, body) {
  const rand = random(seed);
  const out = blank(seconds);
  let at = 0.01;
  while (at < seconds - 0.05) {
    const place = at / seconds;
    const rate = low + (high - low) * Math.sin(place * Math.PI) * (0.8 + rand() * 0.4);
    out[Math.floor(at * RATE)] += (0.5 + rand() * 0.5) * Math.sin(place * Math.PI) ** 0.6;
    at += 1 / Math.max(12, rate);
  }
  const wood = blank(seconds);
  body.forEach(([pitch, level]) => add(wood, filter(out.slice(), 'band', pitch, 9), 0, level));
  return wood;
}

function growl(seconds, seed, pitch, formants, rough = 27) {
  const rand = random(seed);
  let wander = 0;
  const throat = tone(seconds, (time) => {
    wander += (rand() - 0.5) * 0.02 - wander * 0.002;
    return pitch(time) * (1 + wander);
  }, 'saw');
  shape(throat, (time) => 0.62 + 0.38 * Math.sin(time * rough * Math.PI * 2 + Math.sin(time * 9) * 2));
  add(throat, burst(seconds, seed + 1, 'band', 900, 0.8, () => 1), 0, 0.35);
  const out = blank(seconds);
  formants.forEach(([frequency, level, q = 5]) => add(out, filter(throat.slice(), 'band', frequency, q), 0, level));
  return saturate(out, 2.2);
}

function crackle(seconds, seed, count, low, high, rise = 1) {
  const rand = random(seed);
  const out = blank(seconds);
  for (let index = 0; index < count; index += 1) {
    const at = rand() ** (1 / rise) * (seconds - 0.05);
    add(out, knock(low + rand() * (high - low), 0.006 + rand() * 0.012), at, 0.3 + rand() * 0.7);
  }
  return out;
}

const whoosh = (seconds, seed, low, high) =>
  burst(seconds, seed, 'band', (time) => low + (high - low) * Math.sin((time / seconds) * Math.PI), 1.6, swell(seconds, 0.45, 1.6));

const steps = {
  wood: (seed) => layer(0.3,
    [thud(92 + (seed % 5) * 7, 0.045), 0, 1], [knock(230 + (seed % 7) * 13, 0.022), 0.004, 0.4],
    [burst(0.08, seed, 'low', 1400, 0.7, decay(0.002, 0.02)), 0, 0.4],
    [creak(0.24, seed + 9, 30, 70, [[520, 1], [980, 0.6]]), 0.04, seed % 3 === 0 ? 0.5 : 0.08]),
  stone: (seed) => layer(0.2,
    [thud(130 + (seed % 5) * 6, 0.022), 0, 0.8], [burst(0.12, seed, 'band', 2300 + (seed % 4) * 260, 0.8, decay(0.002, 0.022)), 0, 0.8],
    [burst(0.1, seed + 3, 'band', 1300, 0.8, decay(0.01, 0.02)), 0.05, 0.35]),
  earth: (seed) => layer(0.28,
    [thud(74 + (seed % 5) * 5, 0.04), 0, 0.8], [burst(0.24, seed, 'band', 620 + (seed % 4) * 90, 0.6, decay(0.012, 0.05)), 0, 0.9],
    [burst(0.18, seed + 3, 'band', 2100, 1.2, decay(0.03, 0.03)), 0.06, 0.5]),
  water: (seed) => layer(0.42,
    [burst(0.4, seed, 'band', (time) => 700 + 1500 * Math.exp(-time / 0.07), 1.2, decay(0.008, 0.08)), 0, 1],
    [modes(0.2, 420 + (seed % 5) * 60, [[1, 1, 0.03, -0.4]]), 0.05, 0.05], [modes(0.2, 640 + (seed % 5) * 50, [[1, 1, 0.02, -0.5]]), 0.12, 0.04],
    [thud(80, 0.03), 0, 0.5])
};

const cry = (seconds, from, to, seed) => growl(seconds, seed, (time) => to + (from - to) * Math.exp(-time / (seconds * 0.4)), [[430, 1], [820, 0.8], [2300, 0.35]], 21);

const hoot = (seconds, pitch, seed) => {
  const curve = swell(seconds, 0.3, 0.8);
  const glide = (time) => pitch * (0.93 + 0.07 * Math.sin(Math.min(1, time / seconds) * Math.PI));
  return layer(seconds, [shape(tone(seconds, glide), curve), 0, 1], [shape(tone(seconds, (time) => glide(time) * 2), curve), 0, 0.12],
    [burst(seconds, seed, 'band', pitch * 1.1, 3, curve), 0, 0.3]);
};

const OWLS = [
  [340, [[0, 0.32], [0.62, 0.2], [0.9, 0.2], [1.25, 0.75]]],
  [270, [[0, 0.5], [0.85, 0.85]]],
  [410, [[0, 0.24], [1.1, 0.24], [2.2, 0.24]]]
];

function owl(seed) {
  const [pitch, calls] = OWLS[seed % OWLS.length];
  return layer(2.7, ...calls.map(([at, seconds], index) => [hoot(seconds, pitch, seed + index), at, 0.8 + 0.2 * (index === calls.length - 1)]));
}

function crickets(seed) {
  const rand = random(seed);
  const seconds = 4;
  const out = blank(seconds);
  for (let insect = 0; insect < 3; insect += 1) {
    const pitch = 3700 + rand() * 1300;
    const pulses = 3 + Math.floor(rand() * 3);
    const gap = 0.42 + rand() * 0.3;
    const pulse = shape(tone(0.024, pitch), swell(0.024, 0.35, 1));
    const loud = insect ? 0.3 + rand() * 0.25 : 1;
    for (let at = rand() * gap; at < seconds - 0.3; at += gap * (0.95 + rand() * 0.1)) {
      for (let index = 0; index < pulses; index += 1) add(out, pulse, at + index * 0.034, loud * (0.6 + 0.4 * (index / pulses)));
    }
  }
  return shape(out, (time) => Math.min(1, time / 0.7, (seconds - time) / 0.9));
}

function glimmer(seed) {
  const rand = random(seed);
  const notes = Array.from({ length: 3 }, (unused, index) => [modes(1.1, 2093 * [1, 1.122, 1.335, 1.498][Math.floor(rand() * 4)], [[1, 1, 0.2], [2.01, 0.12, 0.08]]), 0.05 + index * 0.26 + rand() * 0.1, 0.5 + rand() * 0.5]);
  return shape(layer(2, ...notes), (time) => Math.min(1, time / 0.04));
}

const recipes = {
  night_owl: { gain: 0.34, far: 9, variants: 3, make: owl },
  night_cricket: { gain: 0.18, far: 7, variants: 4, make: crickets },
  night_firefly: { gain: 0.09, far: 5, variants: 3, make: glimmer },
  mask_chime: {
    gain: 0.75, far: 6, make: (seed) => layer(2.4, [burst(0.02, seed, 'high', 3000, 0.7, decay(0.0005, 0.004)), 0, 0.2],
      ...[[784, 0], [1047, 0.13], [1319, 0.26], [1568, 0.44]].map(([pitch, at]) => [modes(1.9, pitch, [[1, 1, 0.45], [2.01, 0.3, 0.22], [3.9, 0.12, 0.1]]), at, 0.6]))
  },
  open_cupboard: { gain: 0.5, make: (seed) => layer(0.9, [knock(430, 0.025), 0, 0.7], [creak(0.7, seed, 40, 120, [[620, 1], [1250, 0.7]]), 0.06, 0.8], [knock(260, 0.04), 0.62, 0.4]) },
  open_chest: { gain: 0.55, make: (seed) => layer(1, [knock(560, 0.018), 0, 0.7], [creak(0.6, seed, 28, 80, [[380, 1], [860, 0.7]]), 0.08, 0.9], [thud(110, 0.06), 0.64, 0.7]) },
  open_drawer: { gain: 0.45, make: (seed) => layer(0.6, [burst(0.4, seed, 'band', (time) => 500 + 900 * time, 1.1, swell(0.4, 0.5, 1.2)), 0, 0.9], [knock(300, 0.03), 0.36, 0.8]) },
  open_curtain: { gain: 0.4, make: (seed) => layer(0.6, [burst(0.45, seed, 'band', 2200, 0.8, swell(0.45, 0.35, 1.4)), 0, 0.8], [crackle(0.4, seed + 1, 9, 2200, 4200), 0.02, 0.3]) },
  creak: { gain: 0.35, variants: 3, make: (seed) => creak(0.9 + (seed % 3) * 0.25, seed, 24, 95, [[430 + (seed % 3) * 60, 1], [910, 0.7], [1740, 0.4]]) },
  door_open: { gain: 0.6, make: (seed) => layer(1.15, [knock(310, 0.03), 0, 0.7], [knock(180, 0.05), 0.07, 0.8], [creak(0.95, seed, 30, 130, [[480, 1], [1050, 0.8], [1900, 0.4]]), 0.12, 0.9]) },
  door_close: { gain: 0.65, make: (seed) => layer(0.9, [creak(0.36, seed, 60, 120, [[520, 1], [1100, 0.6]]), 0, 0.5], [thud(84, 0.09), 0.36, 1], [knock(210, 0.05), 0.365, 0.6], [knock(420, 0.02), 0.47, 0.4]) },
  door_break: {
    gain: 1, far: 5, make: (seed) => layer(1.5, [thud(58, 0.16), 0, 1.2], [burst(0.5, seed, 'low', 2600, 0.7, decay(0.002, 0.09)), 0, 1.1],
      [crackle(1.1, seed + 1, 34, 240, 1500, 0.45), 0.02, 0.8], [knock(150, 0.09), 0.02, 0.9], [knock(330, 0.05), 0.5, 0.35], [knock(260, 0.05), 0.72, 0.25])
  },
  lamp_on: { gain: 0.45, make: (seed) => layer(0.95, [burst(0.13, seed, 'band', 3600, 1.4, swell(0.13, 0.3, 1)), 0, 0.7], [burst(0.75, seed + 1, 'low', (time) => 380 + 900 * Math.exp(-time / 0.12), 0.8, swell(0.75, 0.16, 1.5)), 0.13, 1], [crackle(0.6, seed + 2, 7, 1800, 4200), 0.2, 0.14]) },
  lamp_off: { gain: 0.4, make: (seed) => layer(0.6, [burst(0.3, seed, 'band', (time) => 900 - 1800 * time, 0.8, swell(0.3, 0.2, 1.4)), 0, 1], [burst(0.4, seed + 1, 'high', 4200, 0.7, decay(0.05, 0.08)), 0.16, 0.25]) },
  torch: { gain: 0.3, make: () => layer(0.16, [knock(1500, 0.008), 0, 1], [knock(2300, 0.006), 0.045, 0.6]) },
  flicker: { gain: 0.6, far: 4, make: (seed) => layer(1.5, [crackle(1.2, seed, 46, 700, 3200), 0, 0.6], [shape(tone(1.4, (time) => 220 - 90 * time), swell(1.4, 0.6, 1.3)), 0, 0.25], [burst(0.3, seed + 1, 'band', (time) => 900 - 1800 * time, 0.8, swell(0.3, 0.2, 1.4)), 1.1, 0.7]) },
  smoke: { gain: 0.75, far: 4, make: (seed) => layer(1.9, [thud(70, 0.1), 0, 0.8], [burst(1.8, seed, 'low', (time) => 260 + 1100 * Math.exp(-time / 0.3), 0.8, swell(1.8, 0.1, 1.5)), 0, 1]) },
  pick: { gain: 0.4, make: (seed) => layer(0.3, [burst(0.14, seed, 'band', 1900, 0.9, swell(0.14, 0.4, 1.5)), 0, 0.4], [knock(520, 0.022), 0.07, 0.8], [knock(780, 0.02), 0.13, 0.5]) },
  drop: { gain: 0.45, make: (seed) => layer(0.4, [knock(240, 0.04), 0, 1], [thud(105, 0.05), 0, 0.7], [knock(290, 0.03), 0.12, 0.4], [burst(0.08, seed, 'low', 1500, 0.7, decay(0.002, 0.02)), 0, 0.3]) },
  mask_place: {
    gain: 0.9, far: 5, make: (seed) => layer(2.4, [knock(190, 0.07), 0, 0.9], [thud(62, 0.3), 0.02, 1], [knock(420, 0.03), 0.22, 0.6],
      [modes(2.1, 147, [[1, 0.6, 0.7], [1.5, 0.45, 0.6], [2.01, 0.4, 0.5], [3.02, 0.2, 0.35], [5.4, 0.1, 0.2]]), 0.26, 0.5], [phrase(0.7, 0.11, 'g..g', seed), 0.24, 0.25])
  },
  cellar_open: {
    gain: 1, far: 7, make: (seed) => layer(3.4, [burst(3.1, seed, 'low', 150, 1.4, swell(3.1, 0.35, 1.2)), 0, 1.6], [creak(2.6, seed + 1, 16, 60, [[210, 1], [470, 0.8], [900, 0.4]]), 0.2, 1],
      [crackle(2.4, seed + 2, 26, 120, 600), 0.3, 0.3], [thud(48, 0.3), 2.65, 1.5], [knock(120, 0.12), 2.66, 0.7])
  },
  transform: {
    gain: 1, far: 5, make: (seed) => layer(1, [shape(growl(0.9, seed, (time) => 98 - 38 * Math.min(1, time / 0.25), [[270, 1], [(time) => 480 + 460 * Math.min(1, time / 0.25), 0.9], [2500, 0.3]], 23), (time) => (time < 0.25 ? 0.2 + 0.8 * time / 0.25 : Math.exp(-(time - 0.25) / 0.16))), 0, 1],
      [crackle(0.3, seed + 2, 46, 300, 1500, 2.2), 0, 0.55], [burst(0.25, seed + 3, 'band', (time) => 300 + 1500 * (time / 0.25) ** 2, 1.4, (time) => (time / 0.25) ** 2.4), 0, 0.7], [thud(46, 0.2), 0.23, 1.3])
  },
  transform_back: { gain: 0.7, far: 4, make: (seed) => layer(0.7, [thud(56, 0.12), 0, 0.8], [shape(growl(0.5, seed, (time) => 66 + 120 * time, [[300, 1], [(time) => 1000 - 760 * time, 0.8]], 19), swell(0.5, 0.04, 1.6)), 0, 0.8], [burst(0.5, seed + 2, 'band', (time) => 1500 - 1600 * time, 1.2, swell(0.5, 0.03, 1.5)), 0, 0.5], [crackle(0.4, seed + 4, 20, 300, 1100, 0.5), 0, 0.35]) },
  catch: { gain: 1, far: 5, make: (seed) => layer(1.4, [shape(growl(0.95, seed, (time) => 150 - 80 * time, [[520, 1], [1100, 0.9], [2700, 0.5]], 31), decay(0.05, 0.28)), 0, 1], [thud(52, 0.2), 0.12, 1.2], [knock(170, 0.08), 0.5, 0.7], [knock(130, 0.08), 0.66, 0.6]) },
  freed: { gain: 0.7, make: (seed) => layer(1.3, [knock(620, 0.02), 0, 0.8], [knock(260, 0.05), 0.09, 0.8], [modes(1, 392, [[1, 1, 0.22], [2.76, 0.25, 0.08]]), 0.2, 0.5], [modes(1, 523, [[1, 1, 0.28], [2.76, 0.25, 0.08]]), 0.34, 0.55], [phrase(0.5, 0.1, 'g', seed), 0.34, 0.2]) },
  yaka_hit: { gain: 0.95, far: 4, make: (seed) => layer(0.9, [thud(90, 0.08), 0, 1], [burst(0.12, seed, 'band', 1300, 0.8, decay(0.001, 0.03)), 0, 0.8], [shape(cry(0.75, 210, 110, seed), decay(0.03, 0.2)), 0.04, 0.9]) },
  yaka_beaten: { gain: 1, far: 8, make: (seed) => layer(2.6, [shape(cry(2.3, 260, 48, seed), (time) => Math.min(1, time / 0.06) * Math.exp(-time / 0.95)), 0, 1], [burst(2, seed + 5, 'band', (time) => 1800 * Math.exp(-time / 0.7) + 160, 1.2, swell(2, 0.3, 1.4)), 0.2, 0.6], [thud(44, 0.3), 1.7, 1.1]) },
  well_rise: { gain: 0.95, far: 7, make: (seed) => layer(2.5, [burst(1.1, seed, 'band', (time) => 350 + 900 * time, 1, swell(1.1, 0.75, 1.6)), 0, 0.7], [burst(1, seed + 1, 'band', (time) => 600 + 2600 * Math.exp(-time / 0.16), 0.8, decay(0.01, 0.2)), 0.85, 1], [shape(growl(1.5, seed, (time) => 58 + 40 * time, [[250, 1], [640, 0.8]], 17), swell(1.5, 0.35, 1.4)), 0.85, 0.9], [steps.water(seed), 1.5, 0.4], [steps.water(seed + 1), 1.8, 0.3]) },
  throw: { gain: 0.4, make: (seed) => whoosh(0.34, seed, 500, 2100) },
  clay_break: { gain: 0.8, far: 4, make: (seed) => layer(0.95, [burst(0.16, seed, 'band', 1700, 0.7, decay(0.001, 0.028)), 0, 1], [knock(340, 0.03), 0, 0.8], [crackle(0.8, seed + 1, 30, 900, 3600, 0.4), 0.01, 0.7]) },
  campfire: { gain: 0.3, variants: 4, make: (seed) => layer(1.5, [burst(1.5, seed, 'low', 420, 0.7, swell(1.5, 0.5, 1)), 0, 0.8], [crackle(1.3, seed + 1, 11, 700, 3400), 0.05, 0.8]) },
  net: { gain: 0.6, make: (seed) => layer(0.95, [whoosh(0.5, seed, 700, 2600), 0, 1], [whoosh(0.4, seed + 1, 1500, 4000), 0.08, 0.5], [crackle(0.35, seed + 2, 12, 700, 1700), 0.5, 0.7]) },
  chilli: { gain: 0.6, make: (seed) => layer(0.9, [burst(0.2, seed, 'low', 900, 0.8, decay(0.004, 0.05)), 0, 1], [burst(0.85, seed + 1, 'high', 2600, 0.7, decay(0.03, 0.2)), 0.02, 0.6]) },
  incense: { gain: 0.45, make: (seed) => layer(1.7, [burst(1.6, seed, 'band', (time) => 500 + 300 * Math.sin(time * 3), 0.9, swell(1.6, 0.35, 1.6)), 0, 0.9], [crackle(1.4, seed + 1, 22, 1900, 4600), 0.1, 0.35]) },
  drum_ability: { gain: 0.95, far: 5, make: (seed) => phrase(1.75, 0.125, 'Dtnt.nDtntD', seed) },
  charge: { gain: 1, far: 5, make: (seed) => layer(1.5, [shape(growl(1.3, seed, (time) => 74 + 46 * time, [[330, 1], [760, 0.9], [1900, 0.3]], 29), swell(1.4, 0.7, 1)), 0, 0.9], ...[0, 0.24, 0.44, 0.6, 0.74, 0.86, 0.97].map((at) => [thud(64, 0.06), at, 0.9])) },
  wall_pass: { gain: 0.65, make: (seed) => layer(1.8, [shape(tone(1.7, (time) => 311 + 16 * Math.sin(time * 5)), swell(1.7, 0.4, 1.6)), 0, 0.35], [shape(tone(1.7, (time) => 466 + 20 * Math.sin(time * 4.2)), swell(1.7, 0.5, 1.6)), 0, 0.25], [shape(tone(1.7, (time) => 329 + 40 * time), swell(1.7, 0.6, 1.6)), 0, 0.22], [burst(1.7, seed, 'band', (time) => 900 + 1400 * time, 3, swell(1.7, 0.5, 1.5)), 0, 0.8]) },
  climb: { gain: 0.45, variants: 2, make: (seed) => layer(0.7, [creak(0.6, seed, 40, 80, [[700, 1], [1350, 0.5]]), 0, 0.7], [burst(0.2, seed, 'band', 1500, 0.9, swell(0.2, 0.4, 1.5)), 0.1, 0.4], [thud(120, 0.03), 0.42, 0.4]) },
  bell: { gain: 1, far: 14, make: (seed) => layer(4.6, ...[0, 0.62, 1.24].map((at, index) => [layer(3.3, [modes(3.3, 415, [[0.5, 0.45, 1.3], [1, 1, 0.95], [1.19, 0.6, 0.8], [1.51, 0.35, 0.6], [2, 0.6, 0.5], [2.74, 0.35, 0.28], [3.76, 0.2, 0.16], [5.1, 0.12, 0.08]]), 0, 1], [burst(0.03, seed, 'high', 2500, 0.7, decay(0.0005, 0.005)), 0, 0.4]), at, 1 - index * 0.16])) },
  vote_lock: { gain: 0.9, far: 8, make: (seed) => layer(1.4, [creak(0.45, seed, 40, 90, [[380, 1], [800, 0.6]]), 0, 0.6], [thud(66, 0.13), 0.45, 1.1], [knock(155, 0.08), 0.46, 0.8], [knock(560, 0.03), 0.8, 0.6], [knock(410, 0.04), 0.9, 0.6]) },
  blackout: { gain: 1, make: (seed) => layer(3, [phrase(1, 0.2, 'D', seed), 0, 1.2], [burst(1.6, seed, 'band', (time) => 1900 * Math.exp(-time / 0.35) + 90, 1.1, decay(0.02, 0.5)), 0.02, 0.9], [shape(tone(2.8, (time) => 62 - 7 * time), swell(2.8, 0.2, 1.6)), 0.1, 0.8], [phrase(0.9, 0.2, 'D', seed + 2), 1.1, 0.9]) },
  firefly: { gain: 0.35, make: (seed) => { const rand = random(seed); return layer(1.6, ...[988, 1175, 1480, 1319, 1760].map((pitch, index) => [modes(0.9, pitch, [[1, 1, 0.17], [2, 0.2, 0.09]]), index * 0.13 + rand() * 0.03, 0.6])); } },
  thunder: { gain: 0.9, make: (seed) => { const rand = random(seed); return layer(5, [burst(0.5, seed, 'low', 1500, 0.7, decay(0.01, 0.09)), 0, 0.6], ...Array.from({ length: 7 }, (unused, index) => [burst(2.6, seed + index + 1, 'low', 95 + rand() * 130, 0.9, decay(0.08 + rand() * 0.15, 0.6)), index * 0.3 * (0.6 + rand() * 0.8), 1.4 - index * 0.14])); } },
  heartbeat: { gain: 0.7, make: (seed) => layer(0.7, [saturate(thud(62, 0.07), 3.5), 0, 1], [saturate(thud(54, 0.08), 3), 0.24, 0.7], [burst(0.1, seed, 'low', 420, 0.8, decay(0.004, 0.025)), 0, 0.7]) },
  countdown: { gain: 0.45, make: () => layer(0.2, [knock(880, 0.02), 0, 1], [knock(440, 0.025), 0, 0.5]) },
  win: { gain: 0.8, make: (seed) => layer(3.6, [phrase(3.2, 0.14, 'D.nt.nD.ntntD.D', seed), 0, 0.8], [phrase(3.2, 0.28, 'g.g.g.g', seed + 9), 0, 0.3], ...[[392, 0], [440, 0.42], [523, 0.84], [659, 1.12], [784, 1.68]].map(([pitch, at]) => [modes(1.7, pitch, [[1, 1, 0.4], [2, 0.45, 0.2], [3.01, 0.2, 0.1]]), at, 0.36])) },
  lose: { gain: 0.85, make: (seed) => layer(3.8, [phrase(2.2, 0.34, 'D..D.D', seed), 0, 1], [shape(growl(2.9, seed, (time) => 70 - 12 * time, [[230, 1], [540, 0.7]], 13), swell(3, 0.45, 1.5)), 0.5, 0.7], ...[[311, 0], [294, 0.68], [233, 1.36]].map(([pitch, at]) => [modes(1.8, pitch, [[1, 1, 0.5], [2, 0.3, 0.25]]), at, 0.3])) },
  ui_tap: { gain: 0.25, make: () => knock(640, 0.014) },
  ui_confirm: { gain: 0.35, make: () => layer(0.35, [knock(480, 0.025), 0, 1], [knock(720, 0.03), 0.08, 0.9]) },
  ui_error: { gain: 0.35, make: () => layer(0.4, [knock(300, 0.035), 0, 1], [knock(220, 0.045), 0.11, 1]) }
};

Object.entries(steps).forEach(([surface, make]) => {
  recipes[`footstep_${surface}`] = { gain: surface === 'water' ? 0.4 : 0.6, variants: 5, make };
});

export const soundNames = Object.keys(recipes);

export const soundInfo = (name) => recipes[name];

export function renderSound(name, variant = 0) {
  return finish(recipes[name].make(17 + variant * 31 + name.length * 7), 0.92);
}
