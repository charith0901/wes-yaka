import { Builder, bump, clamp01, mix, mixColor, smooth } from './builder.js';

export const MASK_IDS = ['naga', 'gurulu', 'mayura', 'gini', 'maru', 'ratnakuta'];

const GOLD = 0xe9b334;
const IVORY = 0xf6ecd0;
const INK = 0x120d0c;
const gold = { color: GOLD, tile: 'brass', gloss: 0.85 };

function face(b, o) {
  const { w = 0.145, h = 0.175, d = 0.1, skin, dark, cheek, chin = 0.82 } = o;
  b.grid(b.segments(34, 16), b.segments(13, 7), (u, v) => {
    const a = u * Math.PI * 2;
    const r = 1 - v;
    const taper = mix(1, chin, smooth(0.1, -1, Math.sin(a) * r));
    const x = Math.cos(a) * r * w * taper;
    const y = Math.sin(a) * r * h;
    const ax = Math.abs(x);
    let z = d * Math.sqrt(Math.max(0, 1 - r ** 2.6));
    z += 0.03 * bump(ax, y, 0.062, -0.035, 0.032, 0.03);
    z += 0.02 * bump(ax, y, 0.055, 0.085, 0.045, 0.02);
    z -= 0.02 * bump(ax, y, 0.058, 0.035, 0.035, 0.025);
    z += 0.016 * bump(ax, y, 0, -0.145, 0.04, 0.025);
    return [x, y, z];
  }, {
    tile: 'lacquer', gloss: 0.75,
    color: (x, y) => {
      const ax = Math.abs(x);
      let c = mixColor(skin, dark, smooth(0.65, 1, Math.hypot(x / w, y / h)) * 0.8);
      c = mixColor(c, cheek, 0.85 * bump(ax, y, 0.064, -0.036, 0.026, 0.024));
      return mixColor(c, INK, 0.85 * bump(ax, y, 0.055, 0.035, 0.042, 0.034));
    },
  });
  b.loft([[0, 0, -0.004, w, h], [0, 0, 0.004, w, h]], { color: 0x4a2e1c, tile: 'wood', reference: [1, 0, 0], round: 30, steps: 1 });
}

function eyes(b, o = {}) {
  const { x = 0.055, y = 0.036, z = 0.092, r = 0.032, white = 0xfff6e0, iris = 0xc21f12, rim = GOLD, glow = 0.12 } = o;
  for (const s of [-1, 1]) {
    b.ball([s * x, y, z], r, { color: white, gloss: 1, glow, round: 16, rings: 9 });
    b.ball([s * x, y, z + r * 0.72], [r * 0.52, r * 0.52, r * 0.38], { color: iris, gloss: 1, glow: glow * 1.5, round: 12, rings: 6 });
    b.ball([s * x, y, z + r * 0.96], [r * 0.25, r * 0.25, r * 0.2], { color: INK, gloss: 1, round: 8, rings: 5 });
    b.ring([s * x, y, z - 0.002], r * 1.12, 0.0055, { color: rim, tile: 'brass', gloss: 0.8, rotation: [Math.PI / 2, 0, 0], around: 20, round: 6 });
  }
}

function brows(b, color, lift = 0.02, options = {}) {
  for (const s of [-1, 1]) {
    b.loft([[s * 0.012, 0.072, 0.118, 0.009, 0.01], [s * 0.05, 0.085, 0.12, 0.013, 0.013], [s * 0.092, 0.08 + lift, 0.09, 0.01, 0.01], [s * 0.122, 0.09 + lift * 1.9, 0.055, 0.002, 0.002]], {
      color, tile: 'lacquer', gloss: 0.6, round: 8, steps: 8, reference: [0, 0, 1], ...options,
    });
  }
}

function nose(b, color, wide = 1) {
  b.loft([[0, 0.055, 0.106, 0.013, 0.012], [0, 0.015, 0.128, 0.017, 0.018], [0, -0.022, 0.145, 0.028 * wide, 0.024]], { color, tile: 'lacquer', gloss: 0.75, round: 12, steps: 6, dome: 0.012 });
  for (const s of [-1, 1]) {
    b.ball([s * 0.026 * wide, -0.026, 0.128], [0.017, 0.015, 0.018], { color, tile: 'lacquer', gloss: 0.75, round: 10, rings: 6 });
    b.ball([s * 0.024 * wide, -0.032, 0.142], [0.007, 0.006, 0.005], { color: INK, round: 7, rings: 4 });
  }
}

function mouth(b, o = {}) {
  const { width = 0.078, lip = 0xd3221a, y = -0.092, fangs = 0.055, up = false, teeth = 8 } = o;
  const curve = (t) => [Math.sin(t) * width, y + (1 - Math.cos(t)) * 0.045, 0.112 - (1 - Math.cos(t)) * 0.05];
  const arc = (dy, r, color, options = {}) => b.loft(Array.from({ length: 7 }, (_, i) => {
    const p = curve(mix(-1.25, 1.25, i / 6));
    const e = Math.sin((i / 6) * Math.PI) ** 0.6;
    return [p[0], p[1] + dy * e, p[2], r * (0.35 + 0.65 * e), r * (0.35 + 0.65 * e)];
  }), { color, tile: 'lacquer', gloss: 0.9, round: 7, steps: 14, reference: [0, 0, 1], ...options });
  arc(0, 0.017, INK);
  arc(0.02, 0.0085, lip);
  arc(-0.021, 0.0095, lip);
  for (let i = 0; i < teeth; i += 1) {
    const p = curve(mix(-0.72, 0.72, i / (teeth - 1)));
    b.box([p[0], p[1] + 0.009, p[2] + 0.013], [(width * 1.42) / teeth, 0.017, 0.012], { color: IVORY, gloss: 0.8, rotation: [0, p[0] * 6, 0] });
  }
  if (fangs) {
    for (const s of [-1, 1]) {
      const p = curve(s * 0.86);
      const d = up ? 1 : -1;
      b.loft([[p[0], p[1] - d * 0.004, p[2] + 0.012, 0.012, 0.012], [p[0] + s * 0.014, p[1] + d * fangs * 0.5, p[2] + 0.026, 0.01, 0.01], [p[0] + s * 0.012, p[1] + d * fangs, p[2] + 0.02, 0.001, 0.001]], { color: IVORY, gloss: 0.85, round: 8, steps: 6 });
    }
  }
}

function ears(b, color, disc = GOLD) {
  for (const s of [-1, 1]) {
    b.ball([s * 0.146, 0.012, 0.018], [0.02, 0.05, 0.028], { color, tile: 'lacquer', gloss: 0.6, round: 10, rings: 7 });
    b.ball([s * 0.152, -0.062, 0.026], [0.012, 0.032, 0.032], { color: disc, tile: 'brass', gloss: 0.85, round: 14, rings: 7 });
    b.ball([s * 0.156, -0.062, 0.044], [0.012, 0.013, 0.016], { color: 0xc21f12, gloss: 1, round: 8, rings: 5 });
  }
}

function headband(b, color, stud) {
  const points = Array.from({ length: 9 }, (_, i) => {
    const a = mix(-1.35, 1.35, i / 8);
    return [Math.sin(a) * 0.132, 0.122 + Math.cos(a) * 0.012, 0.012 + Math.cos(a) * 0.07, 0.013, 0.017];
  });
  b.loft(points, { ...gold, color, reference: [0, 0, 1], round: 8, steps: 16 });
  points.forEach((p, i) => b.ball([p[0], p[1], p[2] + 0.013], i === 4 ? 0.0155 : 0.009, { color: stud, gloss: 1, glow: 0.12, round: 9, rings: 6 }));
}

function cobra(b, from, to, size, tone, belly) {
  const d = [to[0] - from[0], to[1] - from[1]];
  const l = Math.hypot(...d);
  const angle = Math.atan2(-d[0], d[1]);
  b.at(from, [0, 0, angle], 1, () => {
    b.loft([[0, 0, 0, 0.017 * size, 0.017 * size], [0, l * 0.35, -0.004, 0.019 * size, 0.016 * size], [0, l * 0.62, 0.004, 0.047 * size, 0.013 * size], [0, l * 0.84, 0.014, 0.05 * size, 0.013 * size], [0, l, 0.024, 0.024 * size, 0.015 * size]], {
      color: (x, y, z) => mixColor(tone, belly, z > 0.012 ? 1 - smooth(0.014 * size, 0.024 * size, Math.abs(x)) : 0), tile: 'scales', gloss: 0.7, round: 14, steps: 12,
    });
    b.ball([0, l + 0.008 * size, 0.042], [0.024 * size, 0.019 * size, 0.034 * size], { color: tone, tile: 'scales', gloss: 0.75, round: 11, rings: 7 });
    for (const s of [-1, 1]) {
      b.ball([s * 0.017 * size, l + 0.018 * size, 0.056], 0.0075 * size, { color: 0xff3b1c, glow: 0.35, gloss: 1, round: 7, rings: 5 });
      b.ring([s * 0.024 * size, l * 0.78, 0.028], 0.011 * size, 0.0032 * size, { color: INK, rotation: [Math.PI / 2, 0, 0], around: 10, round: 4 });
    }
    b.loft([[0, l + 0.002, 0.072, 0.003, 0.002], [0, l - 0.008, 0.096, 0.005, 0.0015]], { color: 0xd3221a, round: 4, steps: 1 });
  });
}

function jewel(b, p, r, color) {
  b.ball(p, r * 1.35, { ...gold, round: 10, rings: 5, span: [0, 1] });
  b.ball([p[0], p[1], p[2] + r * 0.8], [r, r, r * 0.8], { color, gloss: 1, glow: 0.3, round: 9, rings: 6 });
}

const BUILD = {
  naga(b) {
    const skin = 0x2f9e44;
    face(b, { skin, dark: 0x0c3d1f, cheek: 0xe2c83a });
    eyes(b, { iris: 0xd9a514 });
    brows(b, 0xf0d040, 0.012);
    nose(b, skin, 0.85);
    mouth(b, { fangs: 0.065 });
    ears(b, skin);
    headband(b, GOLD, 0xd3221a);
    const heads = [[-0.225, 0.235, 0.86], [-0.125, 0.315, 1], [0, 0.35, 1.18], [0.125, 0.315, 1], [0.225, 0.235, 0.86]];
    heads.forEach(([x, y, s]) => cobra(b, [x * 0.42, 0.13, -0.002], [x, y, 0], s, 0x3fbf55, 0xf2dc5a));
    for (const s of [-1, 1]) {
      b.loft([[s * 0.1, 0.13, 0.0, 0.017, 0.017], [s * 0.2, 0.08, 0.0, 0.019, 0.019], [s * 0.185, -0.03, 0.01, 0.019, 0.019], [s * 0.215, -0.13, 0.02, 0.018, 0.018], [s * 0.15, -0.2, 0.035, 0.016, 0.016], [s * 0.095, -0.185, 0.055, 0.02, 0.013]], { color: 0x2a8c3c, tile: 'scales', gloss: 0.7, round: 9, steps: 20, dome: 0.01 });
      b.ball([s * 0.1, -0.172, 0.064], 0.006, { color: 0xff3b1c, glow: 0.35, round: 7, rings: 5 });
    }
  },
  gurulu(b) {
    const skin = 0xf4c22b;
    face(b, { skin, dark: 0xb0561a, cheek: 0xd3321a, w: 0.135, h: 0.155 });
    eyes(b, { iris: 0x1b1b1b, y: 0.045, r: 0.036, rim: 0xd3221a });
    brows(b, 0xf6ecd0, 0.03);
    b.loft([[0, 0.035, 0.09, 0.052, 0.042], [0, 0.016, 0.155, 0.045, 0.043], [0, -0.022, 0.215, 0.03, 0.032], [0, -0.085, 0.235, 0.014, 0.015], [0, -0.13, 0.215, 0.001, 0.001]], { color: (x, y, z, u, t) => mixColor(0xd3321a, 0x4a0d08, t), tile: 'lacquer', gloss: 0.9, round: 16, steps: 14 });
    b.loft([[0, -0.052, 0.085, 0.04, 0.018], [0, -0.066, 0.135, 0.03, 0.014], [0, -0.084, 0.175, 0.004, 0.004]], { color: 0xa82314, tile: 'lacquer', gloss: 0.9, round: 12, steps: 6 });
    for (const s of [-1, 1]) b.ball([s * 0.026, 0.028, 0.165], [0.006, 0.006, 0.008], { color: INK, round: 6, rings: 4 });
    headband(b, 0xd3221a, GOLD);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 7; i += 1) {
        const a = mix(0.95, -0.72, i / 6);
        const l = mix(0.235, 0.12, (i / 6) ** 1.3);
        const from = [s * 0.112, mix(0.075, -0.06, i / 6), -0.002 - (i % 2) * 0.007];
        const p = (t, dy = 0) => [from[0] + s * Math.cos(a) * l * t, from[1] + Math.sin(a) * l * t + dy, from[2]];
        b.loft([[...p(0), 0.017, 0.008], [...p(0.5, 0.006), 0.027, 0.009], [...p(0.86, 0.014), 0.021, 0.008], [...p(1, 0.022), 0.003, 0.003]], {
          color: (x, y, z, u, t) => (t > 0.8 ? 0xc2261a : t > 0.68 ? 0x201412 : mixColor(0xfffaf0, 0xffd23a, 0.7 - t)), tile: 'feather', gloss: 0.45, round: 8, steps: 10, reference: [-Math.sin(a), s * Math.cos(a), 0],
        });
      }
    }
    for (let i = 0; i < 5; i += 1) {
      const x = (i - 2) * 0.03;
      b.loft([[x, 0.125, 0.02, 0.018, 0.01], [x * 1.35, 0.175 - Math.abs(x) * 0.5, 0.01, 0.021, 0.009], [x * 1.9, 0.23 - Math.abs(x) * 0.9, -0.01, 0.002, 0.002]], { color: i % 2 ? 0xf6ecd0 : 0xd3321a, tile: 'feather', round: 7, steps: 6 });
    }
  },
  mayura(b) {
    const skin = 0x1f6fd0;
    const n = 13;
    for (let i = 0; i < n; i += 1) {
      const a = mix(-0.35, Math.PI + 0.35, i / (n - 1));
      const l = 0.315;
      const c = Math.cos(a);
      const s = Math.sin(a);
      const z = -0.012 - (i % 2) * 0.008;
      b.loft([[c * 0.08, s * 0.08, z, 0.014, 0.005], [c * l * 0.66, s * l * 0.66, z, 0.026, 0.007], [c * l * 0.88, s * l * 0.88, z, 0.041, 0.008], [c * l * 1.03, s * l * 1.03, z, 0.03, 0.007], [c * l * 1.1, s * l * 1.1, z, 0.004, 0.003]], {
        color: (x, y, zz, u, t) => mixColor(0x0c6b58, 0x2cc98a, t), tile: 'feather', gloss: 0.6, round: 9, steps: 9, reference: [-s, c, 0],
      });
      const e = [c * l * 0.92, s * l * 0.92, z + 0.007];
      b.ball(e, [0.027, 0.027, 0.006], { color: 0xe9b334, gloss: 0.8, round: 12, rings: 5 });
      b.ball([e[0], e[1], e[2] + 0.004], [0.0185, 0.0185, 0.006], { color: 0x12b5c9, gloss: 0.9, glow: 0.12, round: 11, rings: 5 });
      b.ball([e[0] - c * 0.003, e[1] - s * 0.003, e[2] + 0.008], [0.01, 0.01, 0.005], { color: 0x1a1470, gloss: 1, round: 9, rings: 4 });
    }
    face(b, { skin, dark: 0x0c2a78, cheek: 0x35d0d8, w: 0.13, h: 0.16 });
    eyes(b, { iris: 0x0d8f7a, r: 0.03 });
    brows(b, 0x7ee6c0, 0.016);
    nose(b, skin, 0.8);
    mouth(b, { fangs: 0.036, width: 0.066 });
    ears(b, skin);
    headband(b, GOLD, 0x12b5c9);
    b.loft([[0, 0.12, 0.085, 0.021, 0.021], [0, 0.17, 0.082, 0.017, 0.017], [0, 0.215, 0.094, 0.015, 0.015], [0, 0.232, 0.115, 0.017, 0.017]], { color: 0x1f6fd0, tile: 'scales', gloss: 0.8, round: 10, steps: 8, dome: 0.012 });
    b.loft([[0, 0.23, 0.125, 0.009, 0.007], [0, 0.222, 0.16, 0.001, 0.001]], { ...gold, round: 6, steps: 2 });
    for (const s of [-1, 1]) {
      b.ball([s * 0.0145, 0.238, 0.122], 0.0045, { color: IVORY, round: 6, rings: 4 });
      b.loft([[0, 0.245, 0.11, 0.002, 0.002], [s * 0.016, 0.285, 0.105, 0.002, 0.002]], { color: 0x7ee6c0, round: 4, steps: 1 });
      b.ball([s * 0.016, 0.287, 0.105], 0.006, { color: 0x12b5c9, round: 6, rings: 4 });
    }
  },
  gini(b) {
    const skin = 0xe4501a;
    face(b, { skin, dark: 0x8a1408, cheek: 0xffc52e, chin: 0.7 });
    eyes(b, { iris: 0xe4501a, white: 0xfff0a0, glow: 0.35 });
    brows(b, 0xffd23a, 0.034, { glow: 0.25 });
    nose(b, skin, 1.05);
    mouth(b, { fangs: 0.05, up: true, lip: 0x8a1408 });
    const flame = (x, y, a, l, w, z) => {
      const c = Math.sin(a);
      const s = Math.cos(a);
      const q = (t, k) => [x + c * l * t + s * k * l, y + s * l * t - c * k * l, z];
      b.loft([[...q(0, 0), w, 0.018], [...q(0.3, 0.05), w * 1.08, 0.02], [...q(0.62, -0.05), w * 0.62, 0.014], [...q(0.85, 0.02), w * 0.26, 0.008], [...q(1, 0.09), 0.001, 0.001]], {
        color: (px, py, pz, u, t) => mixColor(mixColor(0xc81e0a, 0xff7a12, smooth(0, 0.45, t)), 0xffe04a, smooth(0.4, 1, t)), glow: (px, py, pz, u, t) => 0.12 + t * 0.3, tile: 'plain', gloss: 0.6, round: 9, steps: 13, reference: [s, -c, 0],
      });
    };
    const back = [[0, 0.13, 0, 0.3, 0.05], [-0.058, 0.125, -0.2, 0.245, 0.044], [0.058, 0.125, 0.2, 0.245, 0.044], [-0.107, 0.095, -0.48, 0.225, 0.04], [0.107, 0.095, 0.48, 0.225, 0.04], [-0.133, 0.035, -0.85, 0.175, 0.036], [0.133, 0.035, 0.85, 0.175, 0.036], [-0.13, -0.045, -1.2, 0.13, 0.031], [0.13, -0.045, 1.2, 0.13, 0.031]];
    back.forEach(([x, y, a, l, w]) => flame(x, y, a, l, w, -0.004));
    [[0, 0.125, 0.0, 0.17, 0.028], [-0.05, 0.12, -0.28, 0.14, 0.024], [0.05, 0.12, 0.28, 0.14, 0.024]].forEach(([x, y, a, l, w]) => flame(x, y, a, l, w, 0.04));
    for (const s of [-1, 1]) flame(s * 0.035, -0.155, Math.PI - s * 0.25, 0.1, 0.022, 0.03);
    flame(0, -0.16, Math.PI, 0.14, 0.027, 0.036);
  },
  maru(b) {
    const skin = 0x23202a;
    face(b, { skin, dark: 0x050406, cheek: 0xd9d2c4, w: 0.155, h: 0.165, chin: 0.95 });
    eyes(b, { iris: 0xc4120c, r: 0.041, y: 0.04, x: 0.06, rim: 0xd3221a, glow: 0.2 });
    brows(b, 0xf2ead8, -0.008);
    nose(b, 0x35303c, 1.25);
    mouth(b, { fangs: 0.085, up: true, width: 0.094, lip: 0xf2ead8, teeth: 9 });
    b.loft([[0, -0.1, 0.118, 0.033, 0.009], [0, -0.13, 0.145, 0.034, 0.008], [0, -0.19, 0.142, 0.031, 0.007], [0, -0.25, 0.128, 0.012, 0.005]], { color: 0xd3121a, gloss: 1, round: 12, steps: 9, dome: 0.006 });
    for (const s of [-1, 1]) {
      b.loft([[s * 0.085, 0.115, 0.03, 0.036, 0.033], [s * 0.155, 0.17, 0.03, 0.032, 0.029], [s * 0.205, 0.245, 0.025, 0.023, 0.021], [s * 0.185, 0.33, 0.03, 0.011, 0.011], [s * 0.14, 0.37, 0.04, 0.001, 0.001]], { color: (x, y, z, u, t) => (Math.sin(t * 34) > 0.2 ? 0xf2ead8 : 0xc9bfa8), tile: 'bark', gloss: 0.6, round: 12, steps: 18 });
      b.ball([s * 0.16, -0.055, 0.02], [0.013, 0.034, 0.034], { color: 0xd3121a, tile: 'lacquer', gloss: 0.8, round: 14, rings: 7 });
      b.ball([s * 0.17, -0.055, 0.03], [0.01, 0.014, 0.014], { color: 0xf2ead8, round: 8, rings: 5 });
    }
    for (let i = 0; i < 3; i += 1) {
      const x = (i - 1) * 0.066;
      const y = 0.158 - Math.abs(i - 1) * 0.018;
      const k = i === 1 ? 1.15 : 0.9;
      b.at([x, y, 0.062], [0, x * 3, 0], k, () => {
        b.ball([0, 0.008, 0], [0.031, 0.03, 0.026], { color: 0xf2ead8, gloss: 0.4, round: 12, rings: 7 });
        b.box([0, -0.024, 0.008], [0.033, 0.02, 0.026], { color: 0xe2d8c0 });
        for (const s of [-1, 1]) b.ball([s * 0.0115, 0.004, 0.022], [0.0082, 0.0092, 0.006], { color: 0x9c0d0d, glow: 0.2, round: 7, rings: 5 });
      });
    }
  },
  ratnakuta(b) {
    const skin = 0xff6fb4;
    face(b, { skin, dark: 0x7a1450, cheek: 0xffd9e8, w: 0.128, h: 0.158 });
    eyes(b, { iris: 0x6a22a8, r: 0.029 });
    brows(b, 0x3a0f3a, 0.01);
    nose(b, skin, 0.78);
    mouth(b, { fangs: 0.026, width: 0.06 });
    ears(b, skin);
    const tiers = [[0.142, 0.115, 0.072], [0.115, 0.182, 0.062], [0.088, 0.24, 0.052], [0.062, 0.29, 0.042]];
    const stones = [0xe0142a, 0x18b26a, 0x2a62e8, 0xe0142a];
    tiers.forEach(([w, y, h], i) => {
      b.loft([[0, y, 0.012, w * 1.05, 0.05 * (1 - i * 0.12)], [0, y + h * 0.3, 0.012, w * 0.92, 0.046 * (1 - i * 0.12)], [0, y + h * 0.8, 0.012, w * 0.88, 0.044 * (1 - i * 0.12)], [0, y + h, 0.012, w * 1.0, 0.05 * (1 - i * 0.12)]], { ...gold, color: i % 2 ? 0xf3cf62 : GOLD, square: 0.45, round: 20, steps: 5 });
      const n = 5 - i;
      for (let k = 0; k < n; k += 1) {
        const x = n === 1 ? 0 : mix(-0.74, 0.74, k / (n - 1)) * w;
        jewel(b, [x, y + h * 0.52, 0.05 - i * 0.004], (k === (n - 1) / 2 ? 0.0145 : 0.0105) - i * 0.0008, stones[(k + i) % 4]);
      }
      for (const s of [-1, 1]) b.loft([[s * w * 0.97, y + 0.004, 0.012, 0.015, 0.014], [s * (w + 0.024), y + 0.022, 0.012, 0.011, 0.01], [s * (w + 0.032), y + 0.062, 0.012, 0.001, 0.001]], { ...gold, round: 7, steps: 5 });
    });
    b.loft([[0, 0.33, 0.012, 0.032, 0.026], [0, 0.352, 0.012, 0.04, 0.034], [0, 0.375, 0.012, 0.022, 0.02], [0, 0.415, 0.012, 0.001, 0.001]], { color: 0xe0142a, gloss: 1, glow: 0.3, round: 10, steps: 7 });
    for (const s of [-1, 1]) for (let i = 0; i < 4; i += 1) jewel(b, [s * (0.154 + i * 0.002), -0.105 - i * 0.032, 0.026], 0.0105 - i * 0.001, stones[(i + 1) % 4]);
  },
};

const BASE = { naga: 0.235, gurulu: 0.17, mayura: 0.19, gini: 0.31, maru: 0.26, ratnakuta: 0.235 };
const cache = new Map();

export function maskGeometry(id, detail = 1, carving = false) {
  const key = `${id}:${detail}:${carving}`;
  if (!cache.has(key)) {
    const b = new Builder(detail);
    b.at([0, BASE[id], 0], [0, 0, 0], carving ? [1.04, 1.04, 0.32] : 1, () => BUILD[id](b));
    if (carving) {
      for (let i = 0; i < b.color.length; i += 3) {
        const l = clamp01(b.color[i] * 0.3 + b.color[i + 1] * 0.55 + b.color[i + 2] * 0.15);
        const k = 0.45 + l * 0.75;
        b.color[i] = 0.12 * k;
        b.color[i + 1] = 0.062 * k;
        b.color[i + 2] = 0.032 * k;
      }
      for (let i = 0; i < b.surface.length; i += 3) {
        b.surface[i] = 0;
        b.surface[i + 1] = 0.3;
      }
    }
    cache.set(key, b.geometry());
  }
  return cache.get(key);
}

export function maskCenter(id) {
  return BASE[id];
}
