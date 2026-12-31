import { bakeSurface } from './bake.js';
import { cellField, clamp, createRandom, mix, noiseField, smooth } from './noise.js';

const paint = (out, r, g, b, height) => {
  out[0] = r;
  out[1] = g;
  out[2] = b;
  out[3] = height;
};

export function plaster(size) {
  const broad = noiseField(size, { fx: 3, octaves: 5, seed: 11 });
  const stain = noiseField(size, { fx: 10, fy: 2, octaves: 4, seed: 12 });
  const grain = noiseField(size, { fx: 64, octaves: 2, seed: 13 });
  const patch = noiseField(size, { fx: 5, octaves: 5, gain: 0.55, seed: 14 });
  const { edge } = cellField(size, 4, 15);
  return bakeSurface(size, 5, (out, u, v, i) => {
    const bare = smooth(0.77, 0.8, patch[i]);
    const rim = smooth(0.73, 0.77, patch[i]) * (1 - bare);
    const crack = (1 - smooth(0, 0.022, edge[i] + (grain[i] - 0.5) * 0.02)) * smooth(0.48, 0.62, broad[i]);
    const dirt = smooth(0.42, 0.9, stain[i]) * 0.42 + (1 - broad[i]) * 0.2;
    const tone = 1 - dirt * 0.62 - crack * 0.45 + (grain[i] - 0.5) * 0.1 + rim * 0.06;
    const clay = 0.72 + grain[i] * 0.3 + broad[i] * 0.2;
    paint(
      out,
      mix(214 * tone, 142 * clay, bare),
      mix((204 - dirt * 6) * tone, 88 * clay, bare),
      mix((180 - dirt * 22) * tone, 56 * clay, bare),
      0.6 + broad[i] * 0.3 + grain[i] * 0.07 - bare * (0.42 - grain[i] * 0.16) - crack * 0.3,
    );
  });
}

function woodShade(size, seed, boards, colours) {
  const long = noiseField(size, { fx: 24, fy: 1, octaves: 4, gain: 0.6, seed });
  const fine = noiseField(size, { fx: 128, fy: 4, octaves: 2, seed: seed + 1 });
  const wave = noiseField(size, { fx: 3, fy: 2, octaves: 3, seed: seed + 2 });
  const random = createRandom(seed + 3);
  const tints = Array.from({ length: Math.max(1, boards) }, () => 0.78 + random() * 0.4);
  const joints = tints.map(() => random());
  return (out, u, v, i) => {
    const slot = boards ? Math.floor(u * boards) : 0;
    const across = boards ? u * boards - slot : 0.5;
    const seam = boards ? 1 - smooth(0, 0.035, Math.min(across, 1 - across)) : 0;
    const butt = boards ? 1 - smooth(0, 0.004, Math.abs(v - joints[slot])) : 0;
    const rings = 0.5 + 0.5 * Math.sin((u * 9 + wave[i] * 2.4) * Math.PI * 2);
    const grain = long[i] * 0.55 + fine[i] * 0.25 + rings * 0.2;
    const split = smooth(0.8, 0.9, long[i]) * smooth(0.5, 0.8, fine[i]);
    const gap = Math.max(seam, butt);
    const tone = (0.58 + grain * 0.7) * tints[slot] * (1 - gap * 0.8) * (1 - split * 0.4);
    paint(
      out,
      colours[0] * tone,
      colours[1] * tone,
      colours[2] * tone,
      grain * 0.3 + 0.5 - gap * 0.6 - split * 0.25,
    );
  };
}

export const darkWood = (size) => bakeSurface(size, 3, woodShade(size, 21, 0, [136, 88, 54]));
export const planks = (size) => bakeSurface(size, 4, woodShade(size, 31, 6, [142, 104, 70]));

export function clay(size) {
  const broad = noiseField(size, { fx: 3, octaves: 5, seed: 41 });
  const bands = noiseField(size, { fx: 2, fy: 48, octaves: 2, seed: 42 });
  const soot = noiseField(size, { fx: 4, fy: 3, octaves: 4, seed: 43 });
  return bakeSurface(size, 2.5, (out, u, v, i) => {
    const burn = smooth(0.58, 0.85, soot[i]) * 0.6;
    const tone = (0.68 + broad[i] * 0.3 + bands[i] * 0.18) * (1 - burn);
    paint(out, 178 * tone, 110 * tone, 74 * tone, bands[i] * 0.35 + broad[i] * 0.35);
  });
}

export function floorTile(size) {
  const broad = noiseField(size, { fx: 3, octaves: 5, seed: 51 });
  const grit = noiseField(size, { fx: 48, octaves: 3, seed: 52 });
  const random = createRandom(53);
  const tints = Array.from({ length: 16 }, () => 0.84 + random() * 0.26);
  return bakeSurface(size, 3.5, (out, u, v, i) => {
    const x = u * 4;
    const y = v * 4;
    const fx = x - Math.floor(x);
    const fy = y - Math.floor(y);
    const inset = Math.min(fx, 1 - fx, fy, 1 - fy);
    const joint = 1 - smooth(0.008, 0.03, inset + (grit[i] - 0.5) * 0.016);
    const worn = smooth(0.52, 0.85, broad[i]);
    const tone = tints[Math.floor(y) * 4 + Math.floor(x)] * (0.76 + grit[i] * 0.2 + worn * 0.16);
    paint(
      out,
      mix(142 * tone, 62, joint),
      mix((80 + worn * 16) * tone, 48, joint),
      mix((62 + worn * 16) * tone, 38, joint),
      0.6 + broad[i] * 0.14 + grit[i] * 0.06 - joint * 0.35,
    );
  });
}

export function roofTile(size) {
  const broad = noiseField(size, { fx: 4, octaves: 5, seed: 61 });
  const grit = noiseField(size, { fx: 40, octaves: 3, seed: 62 });
  const random = createRandom(63);
  const columns = 6;
  const rows = 4;
  const tints = Array.from({ length: columns * rows }, () => 0.72 + random() * 0.45);
  return bakeSurface(size, 9, (out, u, v, i) => {
    const x = u * columns;
    const y = v * rows;
    const column = Math.floor(x);
    const row = Math.floor(y);
    const fx = x - column;
    const fy = y - row;
    const arch = Math.sqrt(Math.max(0, 1 - Math.pow((fx - 0.5) * 2.05, 2)));
    const lip = smooth(0, 0.07, fy);
    const moss = smooth(0.56, 0.8, broad[i]) * (1 - arch * 0.55);
    const tone = tints[row * columns + column] * (0.42 + arch * 0.5) * (0.55 + lip * 0.45) * (0.78 + grit[i] * 0.4);
    paint(
      out,
      mix(150 * tone, 66 * (0.6 + arch * 0.6), moss),
      mix(78 * tone, 72 * (0.6 + arch * 0.6), moss),
      mix(52 * tone, 42 * (0.6 + arch * 0.6), moss),
      arch * 0.62 + (1 - fy) * 0.24 + grit[i] * 0.05,
    );
  });
}

export function stone(size) {
  const broad = noiseField(size, { fx: 4, octaves: 5, seed: 71 });
  const grit = noiseField(size, { fx: 40, octaves: 3, seed: 72 });
  const { edge, shade } = cellField(size, 5, 73);
  return bakeSurface(size, 6, (out, u, v, i) => {
    const joint = 1 - smooth(0.02, 0.1, edge[i] + (grit[i] - 0.5) * 0.05);
    const moss = smooth(0.55, 0.8, broad[i]) * 0.7;
    const tone = (0.66 + shade[i] * 0.3 + grit[i] * 0.26) * (1 - joint * 0.68);
    paint(
      out,
      mix(128, 78, moss) * tone,
      mix(121, 92, moss) * tone,
      mix(108, 52, moss) * tone,
      smooth(0, 0.3, edge[i]) * 0.5 + grit[i] * 0.13 + broad[i] * 0.1,
    );
    out[4] = clamp(70 + smooth(0.46, 0.2, broad[i]) * 150 + joint * 60, 0, 255);
  });
}

export function earth(size) {
  const broad = noiseField(size, { fx: 3, octaves: 5, seed: 81 });
  const grass = noiseField(size, { fx: 90, fy: 30, octaves: 2, seed: 82 });
  const pebble = noiseField(size, { fx: 36, octaves: 3, seed: 83 });
  return bakeSurface(size, 5, (out, u, v, i) => {
    const green = smooth(0.42, 0.62, broad[i]);
    const blade = 0.45 + grass[i] * 0.8;
    const mud = 0.7 + pebble[i] * 0.45;
    const puddle = 1 - smooth(0.17, 0.33, broad[i]);
    paint(
      out,
      mix(98 * mud, 62 * blade, green) * (1 - puddle * 0.45),
      mix(70 * mud, 82 * blade, green) * (1 - puddle * 0.4),
      mix(46 * mud, 34 * blade, green) * (1 - puddle * 0.3),
      (1 - puddle) * (0.3 + pebble[i] * 0.24 + green * grass[i] * 0.4),
    );
    out[4] = 60 + puddle * 195;
  });
}

export function bark(size) {
  const fibre = noiseField(size, { fx: 40, fy: 4, octaves: 3, seed: 91 });
  const broad = noiseField(size, { fx: 4, octaves: 4, seed: 92 });
  return bakeSurface(size, 6, (out, u, v, i) => {
    const ring = v * 7 + broad[i] * 0.35;
    const phase = ring - Math.floor(ring);
    const scar = 1 - smooth(0, 0.14, phase);
    const lichen = smooth(0.66, 0.85, broad[i]) * 0.5;
    const tone = clamp(0.52 + fibre[i] * 0.55 - scar * 0.3, 0, 1.3);
    paint(
      out,
      mix(116, 138, lichen) * tone,
      mix(99, 140, lichen) * tone,
      mix(80, 118, lichen) * tone,
      phase * 0.35 + fibre[i] * 0.4,
    );
  });
}

export function thatch(size) {
  const strand = noiseField(size, { fx: 110, fy: 5, octaves: 2, seed: 95 });
  const broad = noiseField(size, { fx: 4, octaves: 4, seed: 96 });
  return bakeSurface(size, 7, (out, u, v, i) => {
    const row = v * 5 + (strand[i] - 0.5) * 0.3 + 5;
    const phase = row - Math.floor(row);
    const tone = (0.4 + strand[i] * 0.65) * (0.6 + phase * 0.42) * (0.75 + broad[i] * 0.4);
    paint(out, 142 * tone, 116 * tone, 76 * tone, strand[i] * 0.4 + (1 - phase) * 0.4);
  });
}
