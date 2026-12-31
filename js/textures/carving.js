import { dataTexture, drawPixels, normalFromHeight } from './bake.js';
import { clamp, noiseField } from './noise.js';

const TAU = Math.PI * 2;

function relief(context, width, path) {
  for (const [scale, tone] of [[1.5, 78], [1, 138], [0.62, 190], [0.26, 232]]) {
    context.lineWidth = width * scale;
    context.strokeStyle = `rgb(${tone},${tone},${tone})`;
    context.beginPath();
    path();
    context.stroke();
  }
}

function petal(context, x, y, angle, length, width) {
  context.save();
  context.translate(x, y);
  context.rotate(angle);
  for (const [scale, tone] of [[1, 92], [0.82, 150], [0.6, 196], [0.32, 226]]) {
    context.fillStyle = `rgb(${tone},${tone},${tone})`;
    context.beginPath();
    context.moveTo(length * (1 - scale) * 0.4, 0);
    context.quadraticCurveTo(length * 0.5, -width * scale, length * (0.45 + scale * 0.55), 0);
    context.quadraticCurveTo(length * 0.5, width * scale, length * (1 - scale) * 0.4, 0);
    context.fill();
  }
  context.restore();
}

function rosette(context, x, y, radius, petals) {
  for (let i = 0; i < petals; i++) petal(context, x, y, ((i + 0.5) / petals) * TAU, radius, radius * 0.3);
  for (let i = 0; i < petals; i++) petal(context, x, y, (i / petals) * TAU, radius * 0.68, radius * 0.22);
  for (const [scale, tone] of [[0.26, 90], [0.21, 180], [0.13, 236]]) {
    context.fillStyle = `rgb(${tone},${tone},${tone})`;
    context.beginPath();
    context.arc(x, y, radius * scale, 0, TAU);
    context.fill();
  }
}

function curl(context, x, y, radius, turn, start, width) {
  relief(context, width, () => {
    for (let i = 0; i <= 40; i++) {
      const t = i / 40;
      const angle = start + turn * t * TAU * 1.35;
      const distance = radius * (1 - t * 0.84);
      const px = x + Math.cos(angle) * distance;
      const py = y + Math.sin(angle) * distance;
      if (i) context.lineTo(px, py);
      else context.moveTo(px, py);
    }
  });
  for (let i = 0; i < 4; i++) {
    const t = i / 6;
    const angle = start + turn * t * TAU * 1.35;
    const distance = radius * (1 - t * 0.84);
    petal(context, x + Math.cos(angle) * distance, y + Math.sin(angle) * distance, angle + turn * 0.7, radius * 0.5, radius * 0.15);
  }
}

function vine(context, x, y, width, height, scrolls) {
  const step = height / scrolls;
  relief(context, width * 0.07, () => {
    for (let i = 0; i <= 60; i++) {
      const t = i / 60;
      const px = x + width / 2 + Math.sin(t * scrolls * Math.PI) * width * 0.27;
      const py = y + t * height;
      if (i) context.lineTo(px, py);
      else context.moveTo(px, py);
    }
  });
  for (let i = 0; i < scrolls; i++) {
    const side = i % 2 ? 1 : -1;
    curl(context, x + width / 2 + side * width * 0.19, y + (i + 0.5) * step, Math.min(width * 0.26, step * 0.46), side, side > 0 ? Math.PI : 0, width * 0.055);
  }
}

function frame(context, x, y, width, height, size) {
  for (const [inset, tone] of [[0, 205], [0.28, 236], [0.7, 128], [1, 62]]) {
    context.fillStyle = `rgb(${tone},${tone},${tone})`;
    context.fillRect(x + inset * size, y + inset * size, width - inset * size * 2, height - inset * size * 2);
  }
}

function beads(context, x, y, length, radius, vertical) {
  const count = Math.round(length / (radius * 2.6));
  for (let i = 0; i < count; i++) {
    const along = ((i + 0.5) / count) * length;
    for (const [scale, tone] of [[1, 120], [0.75, 190], [0.4, 240]]) {
      context.fillStyle = `rgb(${tone},${tone},${tone})`;
      context.beginPath();
      context.arc(x + (vertical ? 0 : along), y + (vertical ? along : 0), radius * scale, 0, TAU);
      context.fill();
    }
  }
}

function carve(width, height, draw, { seed, repeat = false, colour = [142, 90, 54], strength = 5 }) {
  const pixels = drawPixels(width, height, (context) => {
    context.fillStyle = 'rgb(168,168,168)';
    context.fillRect(0, 0, width, height);
    context.lineCap = 'round';
    context.lineJoin = 'round';
    draw(context);
  });
  const size = Math.max(width, height);
  const grain = noiseField(size, { fx: 48, fy: 2, octaves: 4, gain: 0.6, seed });
  const relievo = new Float32Array(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      const raised = pixels[i * 4] / 255;
      const fibre = grain[y * size + x];
      const tone = (0.24 + raised * 0.86) * (0.7 + fibre * 0.5);
      relievo[i] = raised * 0.92 + fibre * 0.08;
      pixels[i * 4] = clamp(colour[0] * tone, 0, 255);
      pixels[i * 4 + 1] = clamp(colour[1] * tone, 0, 255);
      pixels[i * 4 + 2] = clamp(colour[2] * tone, 0, 255);
    }
  }
  return {
    map: dataTexture(pixels, width, height, { srgb: true, repeat }),
    normalMap: normalFromHeight(relievo, width, height, strength * (512 / width), repeat),
  };
}

export function carvedDoor(size) {
  const width = size / 2;
  const height = size;
  const unit = width / 256;
  return carve(width, height, (context) => {
    frame(context, 14 * unit, 14 * unit, 228 * unit, 226 * unit, 12 * unit);
    vine(context, 34 * unit, 32 * unit, 188 * unit, 190 * unit, 2);
    frame(context, 14 * unit, 256 * unit, 228 * unit, 242 * unit, 12 * unit);
    rosette(context, 128 * unit, 377 * unit, 88 * unit, 12);
    beads(context, 24 * unit, 248 * unit, 208 * unit, 4.5 * unit, false);
    beads(context, 7 * unit, 14 * unit, 484 * unit, 3.4 * unit, true);
    beads(context, 249 * unit, 14 * unit, 484 * unit, 3.4 * unit, true);
  }, { seed: 101 });
}

export function carvedFrieze(size) {
  const width = size;
  const height = size / 4;
  const unit = height / 128;
  return carve(width, height, (context) => {
    context.fillStyle = 'rgb(70,70,70)';
    context.fillRect(0, 20 * unit, width, 88 * unit);
    beads(context, 0, 10 * unit, width, 6 * unit, false);
    beads(context, 0, 118 * unit, width, 6 * unit, false);
    for (let i = 0; i < 2; i++) {
      const x = (i * 256 + 64) * unit;
      rosette(context, x, 64 * unit, 40 * unit, 10);
      curl(context, x + 98 * unit, 64 * unit, 34 * unit, 1, Math.PI, 8 * unit);
      curl(context, x + 160 * unit, 64 * unit, 34 * unit, -1, 0, 8 * unit);
    }
  }, { seed: 102, repeat: true, strength: 3 });
}

export function maskPlaque(size) {
  const unit = size / 256;
  const middle = size / 2;
  return carve(size, size, (context) => {
    frame(context, 0, 0, size, size, 7 * unit);
    for (const [x, y] of [[24, 24], [232, 24], [24, 232], [232, 232]]) rosette(context, x * unit, y * unit, 21 * unit, 8);
    for (let i = 0; i < 32; i++) {
      const angle = (i / 32) * TAU;
      petal(context, middle + Math.cos(angle) * 96 * unit, middle + Math.sin(angle) * 96 * unit, angle, 24 * unit, 9 * unit);
    }
    for (const [radius, value] of [[101, 220], [97, 150], [92, 52]]) {
      context.fillStyle = `rgb(${value},${value},${value})`;
      context.beginPath();
      context.arc(middle, middle, radius * unit, 0, TAU);
      context.fill();
    }
  }, { seed: 103, colour: [160, 106, 62], strength: 3 });
}
