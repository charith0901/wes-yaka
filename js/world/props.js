import { tone } from './builder.js';
import { containers, facing } from './containers.js';

const TEAK = tone('#d8b494');
const OLD = tone('#a08874');
const EBONY = tone('#6c5850');
const CLAY = tone('#f0d8c4');
const SOOT = tone('#5c4c44');
const BRASS = tone('#b98a3a');
const IRON = tone('#3a3836');
const JUTE = tone('#8f7a55');
const REED = tone('#b0935c');

const TAU = Math.PI * 2;

function legs(b, w, d, h, thick, color = TEAK, inset = 0.03) {
  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) {
      b.lathe('darkWood', x * (w / 2 - thick / 2 - inset), 0, z * (d / 2 - thick / 2 - inset), [[thick * 0.32, 0], [thick * 0.5, h * 0.12], [thick * 0.3, h * 0.3], [thick * 0.52, h * 0.6], [thick * 0.5, h]], 6, { color, foot: 0.6, cover: false });
    }
  }
}

function pot(b, x, y, z, radius, color = CLAY, segments = 11) {
  const r = radius;
  b.lathe('clay', x, y, z, [[r * 0.45, 0], [r * 0.86, r * 0.32], [r, r * 0.75], [r * 0.82, r * 1.2], [r * 0.5, r * 1.45], [r * 0.5, r * 1.56], [r * 0.68, r * 1.68]], segments, { color, foot: 0.5, cover: false });
  b.disc('clay', x, y + r * 1.5, z, r * 0.6, segments, { color: tone('#1c120c') });
}

function carvedFace(b, x, y, z, w, h, part = [0.05, 0.03, 0.95, 0.5], color = TEAK) {
  b.quad('carvedDoor', [[x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z]], [0, 0, 1], [[part[0], part[1]], [part[2], part[1]], [part[2], part[3]], [part[0], part[3]]], color);
}

function sack(b, x, y, z, r, h, lean = 0) {
  b.at(x, y, z, lean, () => b.lathe('cloth', 0, 0, 0, [[r * 0.8, 0], [r, h * 0.2], [r * 0.95, h * 0.55], [r * 0.62, h * 0.8], [r * 0.2, h * 0.9], [r * 0.34, h]], 8, { color: JUTE, foot: 0.5 }));
}

function crate(b, w, d, y0, y1, color, wall = 0.05) {
  const h = y1 - y0;
  const y = (y0 + y1) / 2;
  b.box('darkWood', 0, y0 + 0.03, 0, w, 0.06, d, { color: EBONY });
  for (const side of [-1, 1]) {
    b.box('darkWood', side * (w / 2 - wall / 2), y, 0, wall, h, d, { color });
    b.box('darkWood', 0, y, side * (d / 2 - wall / 2), w - wall * 2, h, wall, { color });
  }
}

function cabinet(b, w, d, y0, y1, shelves) {
  const h = y1 - y0;
  const y = (y0 + y1) / 2;
  b.box('darkWood', 0, y, -d / 2 + 0.02, w, h, 0.04, { color: EBONY });
  for (const side of [-1, 1]) b.box('darkWood', side * (w / 2 - 0.02), y, 0, 0.04, h, d, { color: OLD });
  for (const at of [y0 + 0.015, y1 - 0.015]) b.box('darkWood', 0, at, 0, w, 0.03, d, { color: OLD });
  for (const at of shelves) b.box('darkWood', 0, at, -0.02, w - 0.08, 0.03, d - 0.08, { color: OLD });
}

const draw = {
  pillar(b, w, d, h) {
    const slim = w < 0.3;
    b.box('stone', 0, 0.12, 0, w, 0.24, d, { color: tone('#c8bca8') });
    if (slim) {
      b.box('darkWood', 0, h / 2 + 0.1, 0, w * 0.7, h - 0.2, d * 0.7, { color: OLD });
      return;
    }
    const r = w / 2;
    b.lathe('darkWood', 0, 0.24, 0, [[r * 0.95, 0], [r, 0.08], [r * 0.7, 0.18], [r * 0.82, 0.3], [r * 0.82, 0.9], [r * 0.62, 1], [r * 0.74, 1.1], [r * 0.6, h - 1.05], [r * 0.85, h - 0.92], [r * 0.6, h - 0.82], [r * 0.95, h - 0.55]], 8, { color: TEAK, foot: 0.6, cover: false });
    b.box('darkWood', 0, h - 0.24, 0, w, 0.16, d, { color: TEAK });
    for (const side of [-1, 1]) {
      b.box('darkWood', side * 0.24, h - 0.12, 0, 0.42, 0.12, 0.13, { color: TEAK });
      b.box('darkWood', 0, h - 0.12, side * 0.24, 0.13, 0.12, 0.42, { color: TEAK });
    }
  },
  stonePillar(b, w, d, h) {
    b.box('stone', 0, 0.15, 0, w, 0.3, d, { color: tone('#a49886') });
    b.box('stone', 0, h / 2, 0, w * 0.76, h - 0.5, d * 0.76, { color: tone('#948876') });
    b.box('stone', 0, h - 0.13, 0, w, 0.26, d, { color: tone('#8c8070') });
  },
  rail(b, w, d, h) {
    const count = Math.round(w / 0.24);
    b.box('darkWood', 0, h - 0.04, 0, w, 0.08, 0.1, { color: TEAK });
    b.box('darkWood', 0, 0.06, 0, w, 0.06, 0.08, { color: TEAK });
    for (let i = 0; i <= count; i++) b.lathe('darkWood', -w / 2 + (i / count) * w, 0.08, 0, [[0.02, 0], [0.036, 0.2], [0.018, 0.36], [0.032, 0.6], [0.02, h - 0.14]], 5, { color: TEAK, cover: false });
  },
  armchair(b, w, d, h) {
    legs(b, w, d * 0.7, 0.4, 0.09);
    b.box('cloth', 0, 0.42, 0.02, w * 0.82, 0.05, d * 0.7, { color: REED });
    b.box('cloth', 0, 0.68, -d * 0.3, w * 0.8, 0.62, 0.05, { pitch: -0.42, color: REED });
    for (const side of [-1, 1]) {
      b.box('darkWood', side * (w / 2 - 0.05), 0.6, 0.06, 0.1, 0.05, d * 0.88, { color: TEAK });
      b.box('darkWood', side * (w / 2 - 0.05), 0.68, -d * 0.3, 0.07, 0.68, 0.07, { pitch: -0.42, color: TEAK });
    }
  },
  bench(b, w, d, h) {
    legs(b, w, d, h - 0.06, 0.1);
    b.box('planks', 0, h - 0.03, 0, w, 0.06, d, { color: TEAK });
  },
  roundTable(b, w, d, h) {
    b.lathe('darkWood', 0, 0, 0, [[0.3, 0], [0.28, 0.08], [0.08, 0.14], [0.13, 0.3], [0.07, 0.45], [0.16, h - 0.1]], 10, { color: TEAK, foot: 0.5 });
    b.lathe('darkWood', 0, h - 0.08, 0, [[w * 0.44, 0], [w * 0.5, 0.03], [w * 0.5, 0.08]], 18, { color: TEAK });
  },
  chest(b, w, d, h, prop) {
    const body = prop ? h * 0.76 : h * 0.72;
    if (prop) {
      crate(b, w, d, 0.04, body, OLD);
    } else {
      b.box('darkWood', 0, h * 0.4, 0, w, h * 0.72, d, { color: TEAK });
      b.box('darkWood', 0, h * 0.88, 0, w + 0.02, h * 0.24, d + 0.02, { color: OLD });
    }
    const strap = prop ? body : h * 0.98;
    for (const x of [-0.36, 0, 0.36]) b.box('metal', x * w, strap / 2, d / 2 + 0.008, 0.05, strap, 0.02, { color: BRASS });
    b.box('metal', 0, h * 0.68, d / 2 + 0.02, 0.14, 0.14, 0.03, { color: BRASS });
    carvedFace(b, -w * 0.18, h * 0.38, d / 2 + 0.006, w * 0.28, h * 0.52);
    carvedFace(b, w * 0.18, h * 0.38, d / 2 + 0.006, w * 0.28, h * 0.52);
  },
  treasureChest(b, w, d, h) {
    draw.chest(b, w, d, h * 0.86);
    b.at(0, h * 0.86, 0, 0, () => b.tube('darkWood', [[-w / 2, -0.12, 0], [w / 2, -0.12, 0]], d * 0.36, 10, { color: TEAK }));
  },
  clock(b, w, d, h) {
    b.box('darkWood', 0, 0.2, 0, w, 0.4, d, { color: EBONY });
    b.box('darkWood', 0, h * 0.5, 0, w * 0.7, h * 0.7, d * 0.8, { color: EBONY });
    b.box('darkWood', 0, h - 0.3, 0, w * 0.92, 0.5, d * 0.95, { color: EBONY });
    b.box('darkWood', 0, h - 0.03, 0, w, 0.06, d, { color: TEAK });
    b.within(rotateX(b, 0, h - 0.3, d * 0.475 + 0.012), () => b.lathe('cloth', 0, 0, 0, [[0.17, 0], [0.17, 0.02]], 16, { color: tone('#c8bc98') }));
    b.box('metal', 0.03, h - 0.25, d * 0.475 + 0.04, 0.012, 0.13, 0.01, { roll: -0.5, color: IRON });
    b.box('metal', -0.02, h - 0.28, d * 0.475 + 0.04, 0.016, 0.09, 0.01, { roll: 1.1, color: IRON });
    b.box('metal', 0, h * 0.45, d * 0.4 + 0.01, 0.02, 0.5, 0.01, { color: BRASS });
    b.within(rotateX(b, 0, h * 0.3, d * 0.4 + 0.01), () => b.lathe('metal', 0, 0, 0, [[0.07, 0], [0.07, 0.02]], 12, { color: BRASS }));
  },
  desk(b, w, d, h) {
    b.box('planks', 0, h - 0.03, 0, w, 0.06, d, { color: TEAK });
    for (const side of [-1, 1]) {
      b.box('darkWood', side * (w / 2 - 0.25), h / 2 - 0.03, 0, 0.44, h - 0.06, d * 0.9, { color: OLD });
      for (let i = 0; i < (side > 0 ? 2 : 3); i++) {
        b.box('darkWood', side * (w / 2 - 0.25), 0.16 + i * 0.22, d * 0.45 + 0.01, 0.36, 0.18, 0.02, { color: TEAK });
        b.box('metal', side * (w / 2 - 0.25), 0.16 + i * 0.22, d * 0.45 + 0.03, 0.08, 0.02, 0.02, { color: BRASS });
      }
    }
    b.box('cloth', -0.3, h + 0.012, 0.05, 0.34, 0.02, 0.24, { yaw: 0.2, color: tone('#b8a888') });
    b.box('cloth', 0.45, h + 0.035, -0.16, 0.2, 0.07, 0.28, { yaw: -0.3, color: tone('#6c3428') });
  },
  bookshelf(b, w, d, h) {
    for (const side of [-1, 1]) b.box('darkWood', side * (w / 2 - 0.03), h / 2, 0, 0.06, h, d, { color: OLD });
    b.box('darkWood', 0, h / 2, -d / 2 + 0.02, w, h, 0.03, { color: EBONY });
    b.box('darkWood', 0, h - 0.04, 0, w, 0.08, d, { color: TEAK });
    const covers = ['#5e3a30', '#46503f', '#77684c', '#434a56', '#54402f', '#847a60'];
    for (let shelf = 0; shelf < 5; shelf++) {
      const y = 0.08 + shelf * ((h - 0.12) / 5);
      b.box('darkWood', 0, y, 0, w - 0.1, 0.04, d - 0.03, { color: TEAK, skip: ['left', 'right'] });
      let x = -w / 2 + 0.1;
      let i = shelf * 3;
      while (x < w / 2 - 0.14) {
        const wide = 0.045 + ((i * 7) % 5) * 0.014;
        const tall = 0.24 + ((i * 5) % 4) * 0.026;
        if ((i * 11) % 7 !== 0) b.box('cloth', x + wide / 2, y + 0.02 + tall / 2, 0.02, wide - 0.006, tall, d * 0.62, { color: tone(covers[i % 6], 0.85), skip: ['bottom', 'back', 'left', 'right'], foot: 0.7 });
        x += wide;
        i++;
      }
    }
  },
  almirah(b, w, d, h) {
    cabinet(b, w * 0.95, d * 0.94, 0.14, h - 0.1, [h * 0.22, h * 0.43, h * 0.7]);
    b.box('darkWood', 0, h - 0.05, 0, w, 0.1, d, { color: TEAK });
    b.box('darkWood', 0, 0.08, 0, w, 0.12, d, { color: TEAK });
  },
  washstand(b, w, d, h) {
    cabinet(b, w * 0.95, d * 0.94, 0.1, h - 0.1, []);
    b.box('planks', 0, h - 0.05, 0, w, 0.08, d, { color: TEAK });
    b.box('darkWood', 0, 0.06, 0, w, 0.1, d, { color: TEAK });
    b.lathe('clay', -w * 0.12, h - 0.01, 0, [[0.1, 0], [0.2, 0.05], [0.25, 0.14], [0.27, 0.15], [0.23, 0.14]], 14, { color: CLAY, cover: false });
    b.disc('clay', -w * 0.12, h + 0.08, 0, 0.21, 14, { color: tone('#2c3c44') });
    pot(b, w * 0.34, h - 0.01, -d * 0.1, 0.11);
  },
  birdBox(b, w, d, h) {
    b.box('darkWood', 0, 0.58, 0, 0.11, 1.16, 0.11, { color: OLD });
    b.within(b.matrix.clone().identity().setPosition(0, 1.12, 0), () => cabinet(b, w * 0.9, d * 0.9, 0.04, 0.56, []));
    for (const side of [-1, 1]) b.box('planks', side * w * 0.28, h - 0.13, 0, w * 0.72, 0.03, d * 1.2, { roll: -side * 0.5, color: OLD });
    b.box('darkWood', 0, 1.1, d * 0.52, w * 0.7, 0.03, 0.14, { color: TEAK });
  },
  dresser(b, w, d, h) {
    legs(b, w, d, 0.16, 0.1);
    b.box('darkWood', 0, h * 0.42, 0, w * 0.94, h * 0.52, d * 0.94, { color: OLD });
    b.box('darkWood', 0, h * 0.92, 0, w * 0.94, h * 0.08, d * 0.94, { color: OLD });
    b.box('darkWood', 0, h * 0.78, -d * 0.44, w * 0.94, h * 0.24, 0.04, { color: EBONY });
    for (const side of [-1, 1]) b.box('darkWood', side * w * 0.445, h * 0.78, 0, w * 0.05, h * 0.22, d * 0.94, { color: OLD });
    b.box('planks', 0, h - 0.02, 0, w, 0.04, d, { color: TEAK });
    for (const y of [0.25, 0.47]) {
      b.box('darkWood', 0, h * y + h * 0.06, d * 0.47 + 0.01, w * 0.84, h * 0.2, 0.02, { color: TEAK });
      for (const side of [-1, 1]) b.box('metal', side * w * 0.2, h * y + h * 0.06, d * 0.47 + 0.03, 0.1, 0.025, 0.02, { color: BRASS });
    }
  },
  bed(b, w, d, h) {
    const frame = 0.09;
    legs(b, w, d, h * 0.62, frame);
    b.box('darkWood', 0, h * 0.52, 0, w, 0.12, d, { color: TEAK });
    b.box('cloth', 0.02, h * 0.8, 0, w - 0.18, h * 0.34, d - 0.14, { color: tone('#a89c82') });
    b.box('cloth', -w / 2 + 0.32, h * 0.98, 0, 0.4, 0.12, d * 0.72, { color: tone('#b8ae94') });
    b.box('cloth', w * 0.2, h * 0.975, 0, w * 0.5, 0.03, d - 0.08, { color: tone('#7c3a30') });
    b.box('darkWood', -w / 2 + 0.04, h * 0.9, 0, 0.07, h * 1.5, d, { color: TEAK });
    for (const x of [-1, 1]) for (const z of [-1, 1]) b.lathe('darkWood', x * (w / 2 - 0.05), h * 0.5, z * (d / 2 - 0.05), [[0.045, 0], [0.03, 0.2], [0.045, 0.5], [0.022, 0.8], [0.03, 1.5]], 6, { color: TEAK });
    for (const z of [-1, 1]) b.box('darkWood', 0, h * 0.5 + 1.5, z * (d / 2 - 0.05), w, 0.04, 0.05, { color: TEAK });
  },
  longTable(b, w, d, h) {
    legs(b, w, d, h - 0.07, 0.13);
    b.box('planks', 0, h - 0.035, 0, w, 0.07, d, { color: TEAK, grain: 'x' });
    b.box('darkWood', 0, h - 0.13, 0, w - 0.2, 0.12, d - 0.2, { color: OLD });
    b.lathe('metal', -0.7, h, 0, [[0.16, 0], [0.05, 0.04], [0.04, 0.12], [0.2, 0.17], [0.23, 0.2]], 12, { color: BRASS, cover: false });
    pot(b, 0.1, h, -0.2, 0.1);
    for (const x of [-1, 0.75]) b.lathe('clay', x, h, 0.36, [[0.06, 0], [0.13, 0.03]], 10, { color: CLAY });
  },
  potShelf(b, w, d, h) {
    for (const side of [-1, 1]) b.box('darkWood', side * (w / 2 - 0.04), h / 2, 0, 0.07, h, d, { color: OLD });
    for (let shelf = 0; shelf < 4; shelf++) {
      const y = 0.12 + shelf * (h / 4.1);
      b.box('planks', 0, y, 0, w, 0.05, d, { color: OLD });
      if (shelf === 3) continue;
      for (let i = 0; i < 5; i++) if ((i + shelf * 2) % 4) pot(b, -w / 2 + 0.28 + i * ((w - 0.5) / 4.2), y + 0.02, 0, 0.12 + ((i + shelf) % 3) * 0.025, i % 3 ? CLAY : SOOT, 8);
    }
  },
  riceSacks(b, w, d, h) {
    sack(b, -w * 0.27, 0, -d * 0.1, 0.32, h);
    sack(b, w * 0.24, 0, -d * 0.12, 0.31, h * 0.9, 1);
    sack(b, 0, 0, d * 0.22, 0.27, h * 0.66, 2);
  },
  hearth(b, w, d, h) {
    b.box('clay', 0, 0.28, 0, w, 0.56, d, { color: SOOT });
    b.box('clay', 0, h * 0.8, -d / 2 + 0.06, w, 0.5, 0.12, { color: tone('#3c322c') });
    for (const x of [-0.8, 0, 0.8]) {
      for (let i = 0; i < 3; i++) {
        const angle = (i / 3) * TAU + 0.5;
        b.box('stone', x + Math.cos(angle) * 0.2, 0.65, 0.05 + Math.sin(angle) * 0.2, 0.13, 0.2, 0.13, { yaw: angle, color: SOOT });
      }
      b.disc('ember', x, 0.575, 0.05, 0.13, 8, { color: x ? [0.12, 0.02, 0.005] : [1.5, 0.32, 0.04] });
      b.tube('bark', [[x - 0.05, 0.6, 0.45], [x + 0.03, 0.61, 0.1]], 0.03, 5, { color: tone('#6c5c50') });
      if (x) pot(b, x, 0.73, 0.05, 0.2, SOOT);
    }
  },
  workTable(b, w, d, h) {
    legs(b, w, d, h - 0.08, 0.11, OLD);
    b.box('planks', 0, h - 0.04, 0, w, 0.08, d, { color: OLD, grain: 'x' });
    b.lathe('clay', -0.4, h, -0.1, [[0.1, 0], [0.24, 0.1], [0.27, 0.12]], 12, { color: CLAY });
    b.lathe('bark', 0.45, h, 0.2, [[0.09, 0], [0.13, 0.07], [0.09, 0.16]], 8, { color: tone('#8c7050') });
  },
  clayPots(b, w, d, h) {
    pot(b, -w * 0.3, 0, -d * 0.1, h * 0.36);
    pot(b, w * 0.1, 0, -d * 0.14, h * 0.44, CLAY, 12);
    pot(b, w * 0.37, 0, d * 0.16, h * 0.24, SOOT);
    pot(b, -w * 0.08, 0, d * 0.3, h * 0.2);
    pot(b, -w * 0.3, h * 0.6, -d * 0.1, h * 0.2, SOOT);
  },
  grindstone(b, w, d, h) {
    b.lathe('stone', 0, 0, 0, [[w * 0.36, 0], [w * 0.42, h * 0.3], [w * 0.47, h * 0.62], [w * 0.4, h * 0.7]], 12, { color: tone('#a8a090'), foot: 0.5 });
    b.tube('stone', [[-w * 0.3, h * 0.82, 0.05], [w * 0.3, h * 0.82, -0.05]], 0.09, 8, { color: tone('#c0b8a8') });
  },
  drumStand(b, w, d, h) {
    b.box('planks', 0, 0.36, 0, w, 0.06, d, { color: OLD });
    for (const x of [-1, 1]) for (const z of [-1, 1]) b.box('darkWood', x * (w / 2 - 0.05), 0.2, z * (d / 2 - 0.05), 0.08, 0.4, 0.08, { color: OLD });
    [-0.75, 0, 0.75].forEach((x, i) => {
      const r = 0.2 + (i === 1 ? 0.05 : 0);
      const tall = i === 1 ? 0.8 : 0.66;
      b.lathe('darkWood', x, 0.39, 0, [[r * 0.7, 0], [r, tall * 0.4], [r, tall * 0.62], [r * 0.7, tall]], 14, { color: tone(['#c86a3c', '#d88a3c', '#b8543c'][i]), cover: false });
      b.disc('cloth', x, 0.39 + tall, 0, r * 0.72, 14, { color: tone('#c4b48c') });
      for (const y of [0.05, tall * 0.5, tall - 0.04]) b.lathe('metal', x, 0.39 + y, 0, [[r * (y === tall * 0.5 ? 1.03 : 0.8), 0], [r * (y === tall * 0.5 ? 1.03 : 0.8), 0.03]], 14, { color: BRASS, cover: false });
    });
  },
  maskRack(b, w, d, h) {
    b.box('planks', 0, h / 2, -d / 2 + 0.03, w, h, 0.05, { color: OLD });
    for (const y of [0.5, 1.15, 1.75]) b.box('darkWood', 0, y, -d / 2 + 0.1, w, 0.07, 0.08, { color: TEAK });
    for (let i = 0; i < 5; i++) {
      const x = -w / 2 + 0.2 + i * 0.3;
      b.box('cloth', x, 1.35, -d / 2 + 0.18, 0.16, 0.8, 0.03, { color: tone(['#8c2c20', '#b88a34', '#7c2820', '#3c5048', '#a8602c'][i]), foot: 0.6 });
      b.box('darkWood', x, 0.62, -d / 2 + 0.22, 0.035, 0.5, 0.035, { roll: (i - 2) * 0.08, color: TEAK });
    }
  },
  urn(b, w, d, h) {
    const r = w / 2;
    b.lathe('clay', 0, 0, 0, [[r * 0.5, 0], [r * 0.6, 0.06], [r * 0.46, 0.14], [r * 0.95, h * 0.42], [r * 0.98, h * 0.58], [r * 0.55, h * 0.84], [r * 0.5, h * 0.92], [r * 0.7, h]], 14, { color: tone('#d8a888'), foot: 0.5, cover: false });
    b.disc('clay', 0, h * 0.94, 0, r * 0.55, 14, { color: tone('#1c120c') });
  },
  trunks(b, w, d, h) {
    b.at(-w * 0.12, 0, 0, 0, () => draw.chest(b, w * 0.74, d * 0.9, h * 0.54));
    b.at(w * 0.02, h * 0.56, 0, 0.12, () => draw.chest(b, w * 0.5, d * 0.62, h * 0.42));
    b.at(w * 0.37, 0, 0, 0, () => b.box('cloth', 0, h * 0.2, 0, w * 0.22, h * 0.4, d * 0.7, { color: tone('#5c4634') }));
  },
  cradle(b, w, d, h) {
    for (const side of [-1, 1]) {
      b.box('darkWood', side * (w / 2 - 0.04), h / 2, 0, 0.06, h, 0.08, { color: TEAK });
      b.box('darkWood', side * (w / 2 - 0.04), 0.04, 0, 0.07, 0.08, d, { color: TEAK });
      b.box('darkWood', 0, 0.55, side * d * 0.34, w * 0.8, 0.3, 0.03, { color: TEAK });
      b.box('darkWood', side * w * 0.4, 0.55, 0, 0.03, 0.34, d * 0.68, { color: TEAK });
    }
    b.box('darkWood', 0, h - 0.03, 0, w, 0.05, 0.05, { color: TEAK });
    b.box('cloth', 0, 0.45, 0, w * 0.78, 0.08, d * 0.64, { color: tone('#b0a48c') });
  },
  mirror(b, w, d, h) {
    b.box('darkWood', 0, h * 0.55, 0, w, h * 0.9, 0.06, { color: EBONY });
    b.box('metal', 0, h * 0.56, 0.035, w * 0.78, h * 0.72, 0.01, { color: tone('#4c5a68'), foot: 0.6 });
    b.box('darkWood', 0, h - 0.04, 0, w * 0.7, 0.1, 0.08, { color: TEAK });
    b.box('darkWood', 0, 0.05, 0, w, 0.1, d, { color: EBONY });
  },
  timber(b, w, d, h) {
    for (let i = 0; i < 5; i++) b.box('darkWood', (i % 2) * 0.1, 0.1 + Math.floor(i / 3) * 0.22, -d / 2 + 0.13 + (i % 3) * 0.21, w - 0.15 * (i % 3), 0.18, 0.18, { color: OLD, yaw: (i - 2) * 0.012 });
  },
  baskets(b, w, d, h) {
    const weave = (x, z, r, tall, y = 0) => b.lathe('cloth', x, y, z, [[r * 0.75, 0], [r, tall * 0.7], [r * 0.95, tall], [r * 0.8, tall]], 10, { color: REED, foot: 0.5 });
    weave(-w * 0.3, 0, 0.3, 0.42);
    weave(w * 0.08, 0.05, 0.26, 0.34);
    weave(w * 0.35, -0.05, 0.22, 0.5);
    weave(-w * 0.28, 0, 0.22, 0.3, 0.42);
  },
  bullockCart(b, w, d, h) {
    b.box('planks', 0.2, 0.86, 0, w * 0.62, 0.08, d * 0.62, { color: OLD, grain: 'x' });
    for (const side of [-1, 1]) {
      const z = side * (d / 2 - 0.1);
      const cx = 0.25;
      const cy = 0.72;
      const spokes = 8;
      const rim = Array.from({ length: 17 }, (_, i) => [cx + Math.cos((i / 16) * TAU) * 0.66, cy + Math.sin((i / 16) * TAU) * 0.66, z]);
      b.tube('darkWood', rim, 0.055, 5, { color: OLD });
      for (let i = 0; i < spokes; i++) b.box('darkWood', cx + Math.cos((i / spokes) * TAU) * 0.33, cy + Math.sin((i / spokes) * TAU) * 0.33, z, 0.62, 0.05, 0.05, { roll: (i / spokes) * TAU, color: OLD });
      b.box('darkWood', cx, cy, z, 0.2, 0.2, 0.18, { color: EBONY });
      b.box('darkWood', 0.2, 1.1, side * d * 0.3, w * 0.62, 0.06, 0.05, { color: OLD });
      for (const x of [-0.7, 0.2, 1.1]) b.box('darkWood', x, 1, side * d * 0.3, 0.05, 0.3, 0.05, { color: OLD });
      b.box('darkWood', -w * 0.32, 0.72, side * 0.24, w * 0.4, 0.08, 0.08, { roll: 0.24, color: OLD });
    }
    b.tube('thatch', Array.from({ length: 7 }, (_, i) => [0.2, 0.98 + Math.sin((i / 6) * Math.PI) * 0.6, Math.cos((i / 6) * Math.PI) * d * 0.33]), 0.04, 5, { color: tone('#c0b090') });
    b.box('darkWood', 0.25, 0.72, 0, 0.09, 0.09, d - 0.1, { color: EBONY });
    b.box('darkWood', -w * 0.48, 0.5, 0, 0.1, 0.1, d * 0.7, { color: OLD });
  },
  woodPile(b, w, d, h) {
    let row = 0;
    for (let y = 0.11; y < h - 0.08; y += 0.19) {
      const count = 5 - Math.floor(row / 2);
      for (let i = 0; i < count; i++) {
        const z = -d / 2 + 0.12 + i * 0.2 + (row % 2) * 0.09;
        if (z > d / 2 - 0.08) continue;
        b.tube('bark', [[-w / 2 + ((i * 3 + row) % 4) * 0.05, y, z], [w / 2 - ((i + row * 5) % 4) * 0.06, y, z]], 0.095, 6, { color: tone('#a08c78') });
        for (const side of [-1, 1]) b.box('planks', side * (w / 2 - 0.12), y, z, 0.03, 0.12, 0.12, { color: tone('#d8bc94'), skip: ['top', 'bottom', 'front', 'back'] });
      }
      row++;
    }
  },
  haystack(b, w, d, h) {
    const r = w / 2;
    b.lathe('thatch', 0, 0, 0, [[r * 0.9, 0], [r, h * 0.3], [r * 0.86, h * 0.6], [r * 0.45, h * 0.92], [0.05, h * 1.15]], 12, { color: tone('#d8c490'), foot: 0.5 });
    b.tube('bark', [[0, h, 0], [0.03, h * 1.4, 0.02]], 0.04, 5);
  },
  ruin(b, w, d, h) {
    const heights = [0.5, 0.92, 1, 0.7, 0.8, 0.42, 0.24];
    heights.forEach((part, i) => {
      const wide = w / heights.length;
      b.box('stone', -w / 2 + (i + 0.5) * wide, (h * part) / 2, 0, wide + 0.01, h * part, d * 0.8, { color: tone('#a89c88') });
    });
    for (let i = 0; i < 6; i++) b.box('stone', -w / 2 + 0.3 + i * 0.66, 0.09, (i % 2 ? 1 : -1) * d * 0.4, 0.3, 0.18, 0.2, { yaw: i, color: tone('#948876') });
  },
  stairPanel(b, w, d, h, prop) {
    if (w < 2) {
      b.box('planks', 0, h / 2, 0, w, h, d, { color: OLD, grain: 'y' });
      return;
    }
    const top = (x) => ((12.6 - (prop.x + x)) / 6) * 3.6;
    const cells = 9;
    for (let i = 0; i < cells; i++) {
      const a = -w / 2 + (i / cells) * w;
      const c = -w / 2 + ((i + 1) / cells) * w;
      const [ha, hc] = [top(a) - 0.05, top(c) - 0.05];
      for (const side of [-1, 1]) {
        const [p, q, hp, hq] = side > 0 ? [a, c, ha, hc] : [c, a, hc, ha];
        const z = side * 0.05;
        b.quad('planks', [[p, 0, z], [q, 0, z], [q, hq, z], [p, hp, z]], [0, 0, side], [[p / 1.5, 0], [q / 1.5, 0], [q / 1.5, hq / 1.5], [p / 1.5, hp / 1.5]], [tone('#6c5c4e'), tone('#6c5c4e'), OLD, OLD]);
      }
      const x = (a + c) / 2;
      if (top(x) < 2.9) b.lathe('darkWood', x, top(x), 0, [[0.024, 0], [0.04, 0.2], [0.02, 0.4], [0.036, 0.62], [0.022, 0.82]], 6, { color: TEAK, cover: false });
    }
    const from = [w / 2, top(w / 2) + 0.86, 0];
    const to = [-w / 2 + 1.1, Math.min(3.3, top(-w / 2 + 1.1) + 0.86), 0];
    b.tube('darkWood', [from, to], 0.045, 6, { color: TEAK });
    b.box('darkWood', w / 2, 0.62, 0, 0.14, 1.24, 0.12, { color: TEAK });
  },
};

function rotateX(b, x, y, z) {
  const matrix = b.matrix.clone().makeRotationX(Math.PI / 2);
  return matrix.setPosition(x, y, z);
}

export function buildProps(builder, layout) {
  for (const prop of layout.props) {
    const paint = draw[prop.type];
    if (!paint) continue;
    const outside = prop.y > -1 && (Math.abs(prop.x) > 14.5 || prop.z > 15.5 || prop.z < -12.5);
    builder.zone = prop.y < -1 ? 'cellar' : outside ? 'yard' : prop.y > 3 ? 'upperStuff' : prop.type === 'pillar' ? (prop.z > 10 ? 'front' : 'back') : prop.z >= 6 ? 'frontStuff' : 'backStuff';
    const yaw = prop.type === 'stairPanel' || prop.type === 'armchair' ? 0 : facing(prop);
    const turned = prop.type === 'rail' ? prop.d > prop.w : Math.abs(Math.sin(yaw)) > 0.5;
    const angle = prop.type === 'rail' ? (turned ? Math.PI / 2 : 0) : yaw;
    builder.at(prop.x, prop.y, prop.z, angle + (prop.yaw || 0), () => paint(builder, turned ? prop.d : prop.w, turned ? prop.w : prop.d, prop.h, prop));
  }
  buildCurtainRods(builder);
}

function buildCurtainRods(builder) {
  for (const { kind, shape, x, y, z, yaw } of containers) {
    if (kind !== 'curtain') continue;
    const { w, h, z: out } = shape.cloth;
    builder.zone = 'frontStuff';
    builder.at(x, y, z, yaw, () => {
      builder.tube('metal', [[-w / 2 - 0.08, h, out], [w / 2 + 0.08, h, out]], 0.018, 6, { color: BRASS });
      for (const side of [-1, 1]) builder.box('darkWood', side * (w / 2 + 0.05), h, out / 2 + 0.05, 0.04, 0.05, out - 0.08, { color: TEAK });
    });
  }
}

export function buildLampStands(builder, layout) {
  for (const lamp of layout.lamps) {
    builder.zone = lamp.y > 3.6 ? 'upperStuff' : lamp.z >= 6 ? 'frontStuff' : 'backStuff';
    const near = layout.walls
      .filter((wall) => wall.y0 <= lamp.y && wall.y1 >= lamp.y)
      .map((wall) => ({ wall, gap: wall.at - (wall.axis === 'x' ? lamp.z : lamp.x) }))
      .filter(({ wall }) => {
        const along = wall.axis === 'x' ? lamp.x : lamp.z;
        return along >= wall.from && along <= wall.to;
      })
      .sort((a, b) => Math.abs(a.gap) - Math.abs(b.gap))[0];
    const reach = Math.min(0.6, Math.abs(near.gap) - 0.12);
    const sign = Math.sign(near.gap);
    const yaw = near.wall.axis === 'x' ? (sign > 0 ? Math.PI : 0) : sign > 0 ? -Math.PI / 2 : Math.PI / 2;
    builder.at(lamp.x, lamp.y, lamp.z, yaw, () => {
      builder.lathe('metal', 0, -0.13, 0, [[0.02, 0], [0.05, 0.02], [0.11, 0.07], [0.125, 0.1], [0.11, 0.1], [0.04, 0.07]], 12, { color: BRASS, cover: false });
      builder.lathe('metal', 0, -0.2, 0, [[0.006, 0], [0.03, 0.03], [0.014, 0.08]], 8, { color: BRASS, cover: false });
      builder.tube('metal', [[0, -0.12, -0.02], [0, -0.2, -reach * 0.5], [0, -0.06, -reach]], 0.014, 6, { color: BRASS });
      builder.box('darkWood', 0, 0.02, -reach + 0.015, 0.16, 0.46, 0.03, { color: TEAK });
      builder.box('metal', 0, 0.14, -reach + 0.035, 0.11, 0.16, 0.012, { color: BRASS });
      builder.tube('cloth', [[0.03, -0.045, 0.03], [0, -0.02, 0]], 0.008, 4, { color: tone('#3c342c') });
    });
  }
}
