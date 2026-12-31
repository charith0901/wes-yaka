import { bump, smooth, mix, mixColor } from './builder.js';

export function hand(b, side, wrist, color, options = {}) {
  const { scale = 1, curl = 0.35, claw = 0, clawColor = 0x1c1512, fine = false, skin, bone, gloss = 0.25, spread = 1 } = options;
  const s = side === 'L' ? 1 : -1;
  const k = scale;
  const place = (x, y, z) => [wrist[0] + s * x * k, wrist[1] + y * k, wrist[2] + z * k];
  const base = { color, tile: 'skin', gloss, bone };
  const rig = (name) => (skin ? { skin: skin(name), bone: undefined } : {});
  b.loft([
    [...place(0, 0.02, 0), 0.021 * k, 0.026 * k],
    [...place(0, -0.02, 0.002), 0.018 * k, 0.034 * k],
    [...place(-0.002, -0.06, 0.003), 0.016 * k, 0.042 * k],
    [...place(-0.004, -0.092, 0.002), 0.013 * k, 0.038 * k],
  ], { ...base, ...rig('palm'), round: fine ? 14 : 8, steps: fine ? 8 : 3, dome: 0.006 * k });
  const lengths = [0.07, 0.08, 0.075, 0.058];
  for (let i = 0; i < 4; i += 1) {
    const z = (0.028 - i * 0.0185) * mix(1, spread, 0.6);
    const l = lengths[i];
    const points = [];
    let x = -0.003;
    let y = -0.086;
    let angle = curl * 0.35;
    const parts = fine ? 5 : 3;
    for (let j = 0; j <= parts; j += 1) {
      const t = j / parts;
      const r = mix(0.0098, 0.0068, t) * (fine && (j === 2 || j === 4) ? 1.07 : 1);
      points.push([...place(x, y, z + (1.5 - i) * 0.006 * t * spread), r * k, r * k]);
      x -= Math.sin(angle) * (l / parts);
      y -= Math.cos(angle) * (l / parts);
      angle += (curl * 2.2) / parts;
    }
    b.loft(points, { ...base, ...rig(`f${i}`), round: fine ? 8 : 5, dome: 0.006 * k, exact: true });
    const a = points[points.length - 1];
    const p = points[points.length - 2];
    const d = [a[0] - p[0], a[1] - p[1], a[2] - p[2]];
    const len = Math.hypot(...d) || 1;
    const u = d.map((q) => q / len);
    if (claw) {
      b.loft([
        [a[0] - u[0] * 0.008 * k, a[1] - u[1] * 0.008 * k, a[2] - u[2] * 0.008 * k, 0.007 * k, 0.007 * k],
        [a[0] + u[0] * claw * 0.5, a[1] + u[1] * claw * 0.5, a[2] + u[2] * claw * 0.5, 0.005 * k, 0.005 * k],
        [a[0] + u[0] * claw - s * claw * 0.35, a[1] + u[1] * claw, a[2] + u[2] * claw, 0.0008, 0.0008],
      ], { ...base, ...rig(`f${i}`), color: clawColor, gloss: 0.8, round: 5, steps: 3 });
    } else if (fine) {
      b.ball([a[0] + s * 0.0045 * k, a[1] + 0.002 * k, a[2]], [0.0035 * k, 0.007 * k, 0.0052 * k], {
        ...base, ...rig(`f${i}`), color: mixColor(color, 0xf0c8b0, 0.55), gloss: 0.7, round: 7, rings: 4,
      });
    }
  }
  const thumb = [
    [...place(-0.002, -0.018, 0.026), 0.012 * k, 0.013 * k],
    [...place(-0.012, -0.045, 0.046), 0.0115 * k, 0.012 * k],
    [...place(-0.02 - curl * 0.01, -0.07, 0.052), 0.0098 * k, 0.0098 * k],
    [...place(-0.028 - curl * 0.02, -0.092, 0.05), 0.0072 * k, 0.0072 * k],
  ];
  b.loft(thumb, { ...base, ...rig('thumb'), round: fine ? 9 : 5, steps: fine ? 6 : 3, dome: 0.006 * k });
  if (claw) {
    const a = thumb[3];
    b.loft([
      [a[0], a[1], a[2], 0.007 * k, 0.007 * k],
      [a[0] - s * claw * 0.4, a[1] - claw * 0.9, a[2], 0.0008, 0.0008],
    ], { ...base, ...rig('thumb'), color: clawColor, gloss: 0.8, round: 5, steps: 2 });
  }
}

export function arm(b, side, rig, skin, color, options = {}) {
  const s = side === 'L' ? 1 : -1;
  const g = options.girth ?? 1;
  const [sx, sy] = rig.shoulder;
  const [ex, ey] = rig.elbow;
  const [wx, wy] = rig.wrist;
  const e = sy - ey;
  const f = ey - wy;
  b.loft([
    [s * (sx - 0.095), sy + 0.012, -0.004, 0.03 * g, 0.044 * g],
    [s * (sx - 0.05), sy - 0.002, -0.002, 0.04 * g, 0.05 * g],
    [s * (sx - 0.012), sy - e * 0.11, 0, 0.044 * g, 0.052 * g],
    [s * (sx + 0.006), sy - e * 0.3, 0, 0.044 * g, 0.051 * g],
    [s * mix(sx, ex, 0.65) + s * 0.004, sy - e * 0.6, 0.004, 0.041 * g, 0.047 * g],
    [s * ex, ey, 0, 0.035 * g, 0.037 * g],
    [s * mix(ex, wx, 0.3) + s * 0.002, ey - f * 0.3, 0, 0.038 * g, 0.041 * g],
    [s * mix(ex, wx, 0.75), ey - f * 0.75, 0, 0.028 * g, 0.03 * g],
    [s * wx, wy, 0, 0.021 * g, 0.026 * g],
  ], { color, tile: options.tile || 'skin', gloss: 0.25, skin: skin.arm(side), round: 9, steps: 11, reference: [1, 0, 0], ...options.style });
  if (options.sleeve) {
    const q = options.sleeve;
    const end = q.end ?? 0.62;
    b.loft([
      [s * mix(sx, ex, end), sy - e * end, 0.002, 0.056 * g, 0.062 * g],
      [s * (sx + 0.006), sy - e * 0.3, 0, 0.054 * g, 0.061 * g],
      [s * (sx - 0.012), sy - e * 0.1, 0, 0.053 * g, 0.061 * g],
      [s * (sx - 0.05), sy + 0.004, -0.002, 0.046 * g, 0.058 * g],
      [s * (sx - 0.095), sy + 0.02, -0.004, 0.034 * g, 0.05 * g],
    ], { color: q.color ?? 0xffffff, tile: q.tile || 'weave', uv: q.uv, skin: skin.arm(side), round: 10, steps: 6, caps: 'none' });
  }
}

export function foot(b, side, rig, color, options = {}) {
  const s = side === 'L' ? 1 : -1;
  const x = s * rig.hip;
  const k = options.scale ?? 1;
  const bone = `foot${side}`;
  b.loft([
    [x, 0.034 * k, -0.05 * k, 0.025 * k, 0.026 * k],
    [x, 0.045 * k, 0, 0.034 * k, 0.045 * k],
    [x + s * 0.004, 0.034 * k, 0.07 * k, 0.04 * k, 0.033 * k],
    [x + s * 0.006, 0.02 * k, 0.13 * k, 0.045 * k, 0.018 * k],
  ], { color, tile: 'skin', gloss: 0.2, bone, round: 9, steps: 5, dome: 0.01 * k });
  for (let i = 0; i < 5; i += 1) {
    const tx = x + s * (0.006 + (i - 2) * 0.0165 * k);
    const r = (i === 0 ? 0.0125 : 0.0095) * k;
    const length = (i === 0 ? 0.034 : 0.028 - i * 0.003) * k;
    if (options.claw) {
      b.loft([
        [tx, r * 1.5, 0.125 * k, r * 1.2, r * 1.2],
        [tx, r * 1.9, 0.125 * k + length, r, r],
        [tx, 0.003, 0.125 * k + length + options.claw, 0.001, 0.001],
      ], { color: (px, py, pz) => (pz > 0.13 * k + length ? options.clawColor ?? 0x1a1412 : color), bone, round: 5, steps: 4, gloss: 0.6 });
    } else {
      b.ball([tx, r, 0.135 * k + (i === 0 ? 0.004 : -i * 0.003)], [r * 0.9, r, 0.02 * k], { color, tile: 'skin', bone, round: 6, rings: 4 });
    }
  }
  if (options.sandal !== undefined) {
    b.loft([
      [x, 0.004, -0.075, 0.03, 0.008], [x, 0.004, -0.03, 0.04, 0.008], [x, 0.004, 0.06, 0.044, 0.008], [x + s * 0.004, 0.004, 0.165, 0.035, 0.008],
    ], { color: 0x2a2320, tile: 'leather', bone, round: 8, steps: 4 });
    for (const q of [-1, 1]) {
      b.loft([[x + q * 0.043, 0.012, 0.03, 0.006, 0.004], [x + q * 0.032, 0.05, 0.07, 0.007, 0.004], [x + s * -0.012, 0.03, 0.12, 0.005, 0.004]], { color: options.sandal, bone, round: 5, steps: 4 });
    }
  }
}

export function leg(b, side, rig, skin, color, options = {}) {
  const s = side === 'L' ? 1 : -1;
  const x = s * rig.hip;
  const g = options.girth ?? 1;
  const top = options.top ?? rig.hips - 0.02;
  const all = [
    [x + s * 0.004, rig.hips - 0.02, 0, 0.086 * g, 0.092 * g],
    [x + s * 0.004, mix(rig.hips, rig.knee, 0.35), 0.004, 0.076 * g, 0.084 * g],
    [x, mix(rig.hips, rig.knee, 0.8), 0.004, 0.056 * g, 0.062 * g],
    [x, rig.knee, 0.004, 0.049 * g, 0.054 * g],
    [x, mix(rig.knee, rig.ankle, 0.3), -0.01, 0.05 * g, 0.056 * g],
    [x, mix(rig.knee, rig.ankle, 0.7), -0.004, 0.036 * g, 0.039 * g],
    [x, rig.ankle, 0, 0.03 * g, 0.034 * g],
    [x, rig.ankle - 0.035, 0, 0.031 * g, 0.036 * g],
  ].filter((p) => p[1] <= top + 0.001);
  if (options.lower !== undefined) while (all[all.length - 1][1] < options.lower && all.length > 3) all.pop();
  b.loft(all, { color, tile: options.tile || 'skin', gloss: 0.2, skin: skin.leg(side), round: 9, steps: all.length + 1, ...options.style });
}

export function torso(b, rig, skin, options = {}) {
  const { width = 1, depth = 1, belly = 0, from = rig.hips - 0.04, grow = 0, ...style } = options;
  const sx = rig.shoulder[0] / 0.185;
  const at = (a, c, t) => mix(rig[a], rig[c], t);
  const ring = (y, x, z, shift = 0) => [0, y, shift, x * width + grow, z * depth + grow];
  b.loft([
    ring(from, 0.146, 0.106),
    ring(at('hips', 'spine', 0.6), 0.142, 0.103 + belly * 0.6, belly * 0.5),
    ring(at('spine', 'chest', 0.3), 0.137, 0.1 + belly, belly * 0.7),
    ring(at('spine', 'chest', 0.95), 0.15 * sx, 0.108 + belly * 0.3, 0.004),
    ring(at('chest', 'neck', 0.45), 0.168 * sx, 0.115, 0.006),
    ring(at('chest', 'neck', 0.72), 0.165 * sx, 0.104, 0),
    ring(at('chest', 'neck', 0.88), 0.135 * sx, 0.083, -0.005),
    ring(at('chest', 'neck', 1.0), 0.088 * sx, 0.065, -0.008),
    ring(at('chest', 'neck', 1.12), 0.054, 0.056, -0.006),
  ], { tile: 'skin', gloss: 0.22, skin: skin.torso, round: 16, steps: 14, ...style });
}

export function neck(b, rig, skin, color, options = {}) {
  b.loft([
    [0, rig.neck - 0.03, -0.008, 0.062, 0.06],
    [0, rig.neck + 0.03, -0.004, 0.049, 0.052],
    [0, rig.head + 0.05, 0.002, 0.047, 0.052],
  ], { color, tile: 'skin', gloss: 0.2, skin: skin.torso, round: 10, steps: 4, ...options });
}

export function head(b, rig, options) {
  const { color, age = 0, jaw = 1, nose = 1, lip, brow, browColor = 0x1a1210, eyeY = 0.105, wide = 1, closed = 0 } = options;
  const bone = 'head';
  const skinTone = { color, tile: 'skin', gloss: 0.28, bone };
  const lipColor = lip ?? mixColor(color, 0x7a2f2a, 0.45);
  b.at([0, rig.head, rig.headZ || 0], [0, 0, 0], [wide, 1, 1], () => {
    b.ball([0, 0.105, 0.008], [0.08, 0.122, 0.098], {
      ...skinTone,
      round: 26,
      rings: 20,
      deform: ([x, y, z]) => {
        const low = smooth(0.02, -0.12, y);
        const front = smooth(-0.02, 0.06, z);
        let nx = x * mix(1, 0.72 * jaw, low);
        let nz = z * mix(1, 0.88, low);
        const ax = Math.abs(x);
        nz -= front * 0.017 * bump(ax, y, 0.034, 0.004, 0.02, 0.016);
        nz += front * 0.007 * bump(ax, y, 0.03, 0.03, 0.03, 0.012);
        nz += front * 0.007 * bump(ax, y, 0.045, -0.028, 0.02, 0.02) * (1 + age * 0.5);
        nz -= front * age * 0.007 * bump(ax, y, 0.045, -0.062, 0.016, 0.02);
        nz += front * 0.012 * bump(ax, y, 0, -0.1, 0.028, 0.02);
        nz += front * 0.006 * bump(ax, y, 0, -0.058, 0.024, 0.016);
        nx += Math.sign(x) * 0.003 * bump(ax, y, 0.07, -0.02, 0.02, 0.02);
        return [nx, y, nz];
      },
      color: (x, y, z) => {
        const front = smooth(0.0, 0.07, z);
        const eye = front * bump(Math.abs(x), y, 0.034, -0.001, 0.022, 0.014);
        const cheek = front * bump(Math.abs(x), y, 0.045, -0.035, 0.025, 0.025);
        let c = mixColor(color, 0x1b0d08, eye * 0.35);
        c = mixColor(c, 0xb0563a, cheek * 0.14);
        if (options.paint) c = options.paint(c, x, y, z);
        return c;
      },
    });
    b.loft([
      [0, eyeY + 0.022, 0.095, 0.008, 0.007],
      [0, eyeY - 0.005, 0.103, 0.0085 * nose, 0.01],
      [0, eyeY - 0.03, 0.114, 0.0125 * nose, 0.0145],
      [0, eyeY - 0.044, 0.107, 0.012 * nose, 0.012],
    ], { ...skinTone, round: 8, steps: 5, dome: 0.004 });
    for (const s of [-1, 1]) {
      const x = s * 0.0325;
      b.ball([s * 0.0125 * nose, eyeY - 0.037, 0.1], [0.0085 * nose, 0.0075, 0.01], { ...skinTone, round: 6, rings: 4 });
      b.ball([x, eyeY, 0.0865], [0.0145, 0.0122, 0.0122], { color: 0xd9cdbb, bone, gloss: 0.9, round: 10, rings: 6 });
      b.ball([x - s * 0.001, eyeY - 0.0005, 0.0958], [0.0078, 0.0082, 0.0042], { color: 0x1d0f08, bone, gloss: 1, round: 8, rings: 4 });
      b.ball([x, eyeY + 0.0025, 0.0862], [0.0162, 0.0142, 0.0142], {
        ...skinTone, color: mixColor(color, 0x1b0d08, 0.18), round: 10, rings: 4, span: [0.555 - closed, 1],
      });
      b.ball([x, eyeY - 0.003, 0.0855], [0.016, 0.0135, 0.0135], {
        ...skinTone, color: mixColor(color, 0x1b0d08, 0.12), round: 10, rings: 3, span: [0, 0.36],
      });
      const by = eyeY + 0.026;
      const thick = brow ?? 0.0042;
      b.loft([
        [s * 0.013, by - 0.002, 0.103, 0.004, thick], [s * 0.032, by + 0.004, 0.0985, 0.004, thick], [s * 0.052, by - 0.003, 0.08, 0.003, thick * 0.6],
      ], { color: browColor, bone, tile: 'hair', round: 5, steps: 4, reference: [0, 0, 1] });
      b.ball([s * 0.078, 0.1, 0.0], [0.009, 0.026, 0.017], { ...skinTone, rotation: [0.1, s * 0.35, 0], round: 8, rings: 6 });
      b.loft([
        [s * 0.001, 0.0405, 0.1005, 0.004, 0.0045], [s * 0.013, 0.041, 0.0975, 0.004, 0.0042], [s * 0.0255, 0.0395, 0.0855, 0.0025, 0.0025],
      ], { color: lipColor, bone, gloss: 0.4, round: 5, steps: 4, reference: [0, 0, 1] });
      b.loft([
        [s * 0.001, 0.0325, 0.0995, 0.0045, 0.005], [s * 0.012, 0.0335, 0.0965, 0.004, 0.0046], [s * 0.0245, 0.0385, 0.0855, 0.0022, 0.002],
      ], { color: lipColor, bone, gloss: 0.45, round: 5, steps: 4, reference: [0, 0, 1] });
    }
  });
}

export function hairCap(b, rig, color, options = {}) {
  const { line = 0.055, back = -0.05, thick = 0.009, curl = 0, top = 0, wide = 1 } = options;
  b.at([0, rig.head, rig.headZ || 0], [0, 0, 0], [wide, 1, 1], () => {
    b.ball([0, 0.105, 0.004], [0.08 + thick, 0.122 + thick + top, 0.099 + thick], {
      color, tile: 'hair', gloss: 0.4, bone: 'head', round: 22, rings: 12, span: [0.18, 1],
      deform: ([x, y, z], u, v) => {
        const f = smooth(-0.03, 0.075, z);
        const edge = mix(back, line, f);
        const yy = mix(edge, y, smooth(0, 1, (y + 0.11) / 0.22));
        const low = smooth(0.02, -0.1, yy);
        const hug = y < edge ? 0.93 : 1;
        const wave = 1 + curl * Math.sin(u * 60 + v * 22) * Math.sin(v * 26);
        return [x * mix(1, 0.86, low) * hug * wave, yy, z * mix(1, 0.93, low) * hug * wave];
      },
    });
  });
}

export function skirt(b, rig, skin, options = {}) {
  const { hem = 0.13, waist = rig.spine + 0.01, flare = 1, folds = 9, deep = 0.05, width = 1, ...style } = options;
  const h = waist - hem;
  const k = width;
  b.loft([
    [0, hem, 0.004, 0.188 * flare * k, 0.15 * flare * k],
    [0, hem + h * 0.3, 0.004, 0.182 * mix(1, flare, 0.6) * k, 0.146 * mix(1, flare, 0.6) * k],
    [0, hem + h * 0.65, 0.002, 0.18 * k, 0.142 * k],
    [0, hem + h * 0.87, 0, 0.17 * k, 0.13 * k],
    [0, waist, 0, 0.15 * k, 0.114 * k],
  ], {
    color: 0xffffff, tile: 'weave', gloss: 0.1, skin: skin.skirt, round: 24, steps: 9, caps: 'none',
    sway: (x, y, z, u, t) => (1 - t) * 0.14,
    modulate: (u, t) => {
      const front = Math.exp(-(((u - 0.53) / 0.05) ** 2));
      return 1 + (1 - t * 0.7) * deep * Math.sin(u * Math.PI * 2 * folds) * 0.5 + front * 0.09 * (1 - t * 0.4);
    },
    ...style,
  });
}

export function belt(b, y, radius, thickness, options) {
  b.loft([
    [0, y - thickness, 0, radius[0], radius[1]], [0, y - thickness * 0.5, 0, radius[0] + 0.012, radius[1] + 0.012],
    [0, y + thickness * 0.5, 0, radius[0] + 0.012, radius[1] + 0.012], [0, y + thickness, 0, radius[0], radius[1]],
  ], { round: 18, steps: 3, caps: 'none', bone: 'hips', ...options });
}

export function beads(b, points, radius, color, options = {}) {
  for (const p of points) b.ball(p, radius, { color, round: 6, rings: 4, gloss: 0.7, bone: 'chest', ...options });
}
