import { add, filter, loopable, modes, noise, random, shape } from './synth.js';

const SECONDS = 6;
const OVERLAP = 0.7;
const DROPS = 0.05;

function level(data, target) {
  let sum = 0;
  for (const sample of data) sum += sample * sample;
  const scale = target / Math.sqrt(sum / data.length);
  for (let index = 0; index < data.length; index += 1) data[index] = Math.max(-1, Math.min(1, data[index] * scale));
  return data;
}

export function renderRain(channel) {
  const rand = random(401 + channel * 97);
  const total = SECONDS + OVERLAP;
  const out = filter(filter(noise(total, rand), 'high', 500), 'low', 5200);
  shape(out, (time) => 0.85 + 0.15 * Math.sin(time * 1.7 + channel * 2));
  add(out, filter(noise(total, rand), 'low', 320), 0, 0.9);
  for (let index = 0; index < 260; index += 1) {
    const pitch = 900 + rand() * 2600;
    add(out, modes(0.05, pitch, [[1, 1, 0.004 + rand() * 0.007, -0.2]]), rand() * (total - 0.06), (0.25 + rand() * 0.9) * DROPS);
  }
  return level(loopable(out, OVERLAP), 0.1);
}

export function renderRoof(channel) {
  const rand = random(733 + channel * 89);
  const total = SECONDS + OVERLAP;
  const out = filter(filter(noise(total, rand), 'low', 700), 'high', 90);
  for (let index = 0; index < 420; index += 1) {
    add(out, modes(0.07, 260 + rand() * 520, [[1, 1, 0.007 + rand() * 0.01], [2.4, 0.4, 0.004]]), rand() * (total - 0.08), (0.2 + rand() ** 3 * 1.1) * DROPS);
  }
  return level(loopable(out, OVERLAP), 0.056);
}
