export const RATE = 32000;
const TAU = Math.PI * 2;

export function random(seed) {
  let state = seed >>> 0 || 1;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = Math.imul(state ^ (state >>> 15), state | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

export const blank = (seconds) => new Float32Array(Math.ceil(seconds * RATE));

export function noise(seconds, rand) {
  const out = blank(seconds);
  for (let index = 0; index < out.length; index += 1) out[index] = rand() * 2 - 1;
  return out;
}

export function shape(data, curve) {
  for (let index = 0; index < data.length; index += 1) data[index] *= curve(index / RATE);
  return data;
}

export const decay = (attack, fall) => (time) => (time < attack ? time / attack : Math.exp(-(time - attack) / fall));

export const swell = (seconds, peak = 0.5, power = 2) => (time) => {
  const at = time / seconds;
  if (at >= 1) return 0;
  return at < peak ? (at / peak) ** power : ((1 - at) / (1 - peak)) ** power;
};

const value = (source, time) => (typeof source === 'function' ? source(time) : source);

export function filter(data, type, frequency, q = 0.7) {
  let low = 0;
  let band = 0;
  let drive = 0;
  const damp = 1 / q;
  for (let index = 0; index < data.length; index += 1) {
    if (index % 32 === 0) drive = Math.tan(Math.PI * Math.min(value(frequency, index / RATE), RATE * 0.45) / RATE);
    const high = (data[index] - (damp + drive) * band - low) / (1 + drive * (damp + drive));
    const nextBand = band + drive * high;
    const nextLow = low + drive * nextBand;
    band = nextBand + drive * high;
    low = nextLow + drive * nextBand;
    data[index] = type === 'low' ? nextLow : type === 'high' ? high : nextBand * damp;
  }
  return data;
}

export function tone(seconds, frequency, wave = 'sine') {
  const out = blank(seconds);
  let phase = 0;
  for (let index = 0; index < out.length; index += 1) {
    phase += value(frequency, index / RATE) / RATE;
    phase -= Math.floor(phase);
    out[index] = wave === 'sine' ? Math.sin(phase * TAU) : wave === 'saw' ? phase * 2 - 1 : phase < 0.5 ? 1 : -1;
  }
  return out;
}

export function modes(seconds, base, partials) {
  const out = blank(seconds);
  for (const [ratio, level, fall, bend = 0] of partials) {
    let phase = 0;
    for (let index = 0; index < out.length; index += 1) {
      const time = index / RATE;
      const envelope = Math.exp(-time / fall);
      if (envelope < 0.0005) break;
      phase += (base * ratio * (1 + bend * Math.exp(-time / 0.035))) / RATE;
      out[index] += Math.sin(phase * TAU) * envelope * level;
    }
  }
  return out;
}

export function add(target, source, at = 0, level = 1) {
  const start = Math.floor(at * RATE);
  const length = Math.min(source.length, target.length - start);
  for (let index = 0; index < length; index += 1) target[start + index] += source[index] * level;
  return target;
}

export function layer(seconds, ...parts) {
  const out = blank(seconds);
  parts.forEach(([source, at, level]) => add(out, source, at, level));
  return out;
}

export function saturate(data, drive) {
  const scale = 1 / Math.tanh(drive);
  for (let index = 0; index < data.length; index += 1) data[index] = Math.tanh(data[index] * drive) * scale;
  return data;
}

export function finish(data, peak = 0.9) {
  let mean = 0;
  for (const sample of data) mean += sample;
  mean /= data.length;
  let top = 0;
  for (let index = 0; index < data.length; index += 1) {
    data[index] -= mean;
    top = Math.max(top, Math.abs(data[index]));
  }
  const scale = top ? peak / top : 0;
  const fadeIn = Math.min(24, data.length);
  const fadeOut = Math.min(Math.floor(RATE * 0.02), data.length);
  for (let index = 0; index < data.length; index += 1) {
    let level = scale;
    if (index < fadeIn) level *= index / fadeIn;
    if (index >= data.length - fadeOut) level *= (data.length - 1 - index) / fadeOut;
    data[index] *= level;
  }
  return data;
}

export function loopable(data, overlap) {
  const blend = Math.floor(overlap * RATE);
  const out = data.slice(0, data.length - blend);
  for (let index = 0; index < blend; index += 1) {
    const mix = index / blend;
    out[index] = data[index] * Math.sqrt(mix) + data[out.length + index] * Math.sqrt(1 - mix);
  }
  return out;
}
