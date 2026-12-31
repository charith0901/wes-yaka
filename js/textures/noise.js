export function createRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const clamp = (value, low = 0, high = 1) => Math.min(high, Math.max(low, value));
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (low, high, value) => {
  const t = clamp((value - low) / (high - low));
  return t * t * (3 - 2 * t);
};

function addValueNoise(target, size, frequencyX, frequencyY, amplitude, random) {
  const lattice = new Float32Array(frequencyX * frequencyY);
  for (let i = 0; i < lattice.length; i++) lattice[i] = random();
  const columns = new Int32Array(size);
  const nextColumns = new Int32Array(size);
  const weights = new Float32Array(size);
  for (let x = 0; x < size; x++) {
    const position = (x / size) * frequencyX;
    const column = Math.floor(position);
    const t = position - column;
    columns[x] = column;
    nextColumns[x] = (column + 1) % frequencyX;
    weights[x] = t * t * (3 - 2 * t);
  }
  for (let y = 0; y < size; y++) {
    const position = (y / size) * frequencyY;
    const row = Math.floor(position);
    const t = position - row;
    const weight = t * t * (3 - 2 * t);
    const top = row * frequencyX;
    const bottom = ((row + 1) % frequencyY) * frequencyX;
    for (let x = 0; x < size; x++) {
      const a = lattice[top + columns[x]];
      const b = lattice[top + nextColumns[x]];
      const c = lattice[bottom + columns[x]];
      const d = lattice[bottom + nextColumns[x]];
      const w = weights[x];
      const upper = a + (b - a) * w;
      target[y * size + x] += amplitude * (upper + (c + (d - c) * w - upper) * weight);
    }
  }
}

export function noiseField(size, { fx = 4, fy = fx, octaves = 4, gain = 0.5, seed = 1 }) {
  const field = new Float32Array(size * size);
  const random = createRandom(seed);
  let amplitude = 1;
  let frequencyX = fx;
  let frequencyY = fy;
  for (let octave = 0; octave < octaves; octave++) {
    if (frequencyX > size || frequencyY > size) break;
    addValueNoise(field, size, frequencyX, frequencyY, amplitude, random);
    amplitude *= gain;
    frequencyX *= 2;
    frequencyY *= 2;
  }
  let low = Infinity;
  let high = -Infinity;
  for (const value of field) {
    if (value < low) low = value;
    if (value > high) high = value;
  }
  const scale = 1 / (high - low || 1);
  for (let i = 0; i < field.length; i++) field[i] = (field[i] - low) * scale;
  return field;
}

export function cellField(size, cells, seed) {
  const random = createRandom(seed);
  const points = Array.from({ length: cells * cells }, () => [random(), random(), random()]);
  const edge = new Float32Array(size * size);
  const shade = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const px = (x / size) * cells;
      const py = (y / size) * cells;
      const cx = Math.floor(px);
      const cy = Math.floor(py);
      let first = 9;
      let second = 9;
      let id = 0;
      for (let oy = -1; oy <= 1; oy++) {
        for (let ox = -1; ox <= 1; ox++) {
          const index = ((cy + oy + cells) % cells) * cells + ((cx + ox + cells) % cells);
          const point = points[index];
          const dx = cx + ox + point[0] - px;
          const dy = cy + oy + point[1] - py;
          const distance = dx * dx + dy * dy;
          if (distance < first) {
            second = first;
            first = distance;
            id = point[2];
          } else if (distance < second) {
            second = distance;
          }
        }
      }
      const i = y * size + x;
      edge[i] = Math.sqrt(second) - Math.sqrt(first);
      shade[i] = id;
    }
  }
  return { edge, shade };
}
