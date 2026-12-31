import { tone } from './builder.js';

const ROOM_PAINT = {
  hall: ['#f3ddb0', '#8c3f2c'],
  study: ['#a9c3ae', '#4c6a58'],
  stairHall: ['#ecd2a4', '#8c3f2c'],
  library: ['#cfb68a', '#5c4632'],
  bedroom: ['#a8bccb', '#50687c'],
  dining: ['#d9b48c', '#7a4a34'],
  pantry: ['#d8cfb0', '#8a7650'],
  kitchen: ['#9a8672', '#5a4438'],
  cellarHall: ['#c79a7a', '#5f2a24'],
  drumRoom: ['#cf9a70', '#74301f'],
  gallery: ['#f0e4c8', '#9c4a34'],
  verandah: ['#f4ead2', '#9c4a34'],
  upperHall: ['#e6d2a8', '#7c5a3c'],
  upperWest: ['#b9c4b0', '#5f7060'],
  upperEast: ['#cbb7a6', '#6d5548'],
  attic: ['#a2937e', '#6a5a48'],
  loft: ['#b4a488', '#70604a'],
  cellarStair: ['#a8a090', '#a8a090'],
  cellar: ['#94877a', '#94877a'],
};
const OUTSIDE = ['#eee6d0', '#8a5a48'];
const DADO = 0.9;
const WOOD = tone('#c9a888');
const DARK = tone('#8d7060');
const UPPER_WALL_TOP = 6.27;

const EXTRA_WALLS = [
  { axis: 'x', at: -12, from: -14, to: 14, y0: 3.6, y1: 3.94 },
  { axis: 'z', at: -14, from: -12, to: 0, y0: 3.6, y1: 3.94 },
  { axis: 'z', at: 14, from: -12, to: 0, y0: 3.6, y1: 3.94 },
  { axis: 'x', at: -6, from: -6, to: 6, y0: 3.6, y1: 4.1 },
  { axis: 'z', at: -6, from: -6, to: 0, y0: 3.6, y1: 4.1 },
  { axis: 'z', at: 6, from: -6, to: 0, y0: 3.6, y1: 4.1 },
].map((wall, i) => ({ ...wall, id: `raised${i}`, thickness: 0.24, kind: 'plaster', plain: true }));

export function createRoomFinder(rooms) {
  const sorted = [...rooms].sort((a, b) => area(a.bounds) - area(b.bounds));
  return (x, y, z) => sorted.find(({ bounds, y: base, height }) => x > bounds.x0 && x < bounds.x1 && z > bounds.z0 && z < bounds.z1 && y > base - 0.3 && y < base + height + 0.3);
}

const area = ({ x0, x1, z0, z1 }) => (x1 - x0) * (z1 - z0);

const breaks = (values, low, high) => {
  const sorted = [low, ...values.filter((value) => value > low + 0.02 && value < high - 0.02), high].sort((a, b) => a - b);
  return sorted.filter((value, i) => !i || value - sorted[i - 1] > 0.02);
};

export function buildWalls(builder, layout) {
  const findRoom = createRoomFinder(layout.rooms);
  const walls = [...layout.walls.map((wall) => (wall.y0 === layout.levels.upper ? { ...wall, y1: UPPER_WALL_TOP } : wall)), ...EXTRA_WALLS];
  for (const wall of walls) buildWall(builder, layout, wall, walls, findRoom);
}

function buildWall(builder, layout, wall, walls, findRoom) {
  const half = wall.thickness / 2;
  const onX = wall.axis === 'x';
  const material = { plaster: 'plaster', stone: 'stone', wood: 'planks', boundary: 'plaster' }[wall.kind];
  builder.zone = wall.kind === 'boundary' || wall.kind === 'wood' ? 'yard' : wall.id.startsWith('stairwell') ? 'back' : wall.y0 < -0.5 ? 'cellar' : wall.y0 >= 3.5 ? 'upper' : wall.at === 6 || wall.at === 12 || wall.at === 14 || wall.at === -14 ? 'front' : 'back';
  const openings = [...layout.doors, ...layout.windows]
    .filter((item) => item.wall === wall.id)
    .map((item) => ({ from: item.along - item.width / 2, to: item.along + item.width / 2, y0: item.y, y1: item.y + item.height }));
  const crossings = walls
    .filter((other) => other.axis !== wall.axis && other.y0 < wall.y1 && other.y1 > wall.y0 && wall.at >= other.from - 0.1 && wall.at <= other.to + 0.1)
    .map((other) => other.at)
    .filter((at) => at > wall.from - 0.1 && at < wall.to + 0.1);
  const from = wall.from - half;
  const to = wall.to + half;
  const dado = wall.kind === 'plaster' && !wall.plain;
  const columns = breaks([...openings.flatMap((o) => [o.from, o.to]), ...crossings.flatMap((at) => [at - 0.6, at, at + 0.6])], from, to);
  const rows = breaks([...openings.flatMap((o) => [o.y0, o.y1]), wall.y0 + 0.4, ...(dado ? [wall.y0 + DADO, wall.y0 + 2.95] : [])], wall.y0, wall.y1);
  const spot = (along, y, offset) => (onX ? [along, y, wall.at + offset] : [wall.at + offset, y, along]);
  const metres = material === 'plaster' ? 3.4 : material === 'stone' ? 2 : 1.5;

  for (const side of [1, -1]) {
    const normal = onX ? [0, 0, side] : [side, 0, 0];
    const forward = onX ? side : -side;
    for (let c = 0; c < columns.length - 1; c++) {
      const a = columns[c];
      const b = columns[c + 1];
      for (let r = 0; r < rows.length - 1; r++) {
        const low = rows[r];
        const high = rows[r + 1];
        const midAlong = (a + b) / 2;
        const midY = (low + high) / 2;
        if (openings.some((o) => midAlong > o.from && midAlong < o.to && midY > o.y0 && midY < o.y1)) continue;
        const [px, , pz] = spot(midAlong, midY, side * (half + 0.2));
        const room = findRoom(px, Math.min(midY, wall.y0 + 2), pz);
        const paint = wall.kind === 'plaster' ? ROOM_PAINT[room?.id] ?? OUTSIDE : wall.kind === 'boundary' ? ['#b8ae96', '#b8ae96'] : ['#c4b49c', '#c4b49c'];
        const base = tone(paint[dado && midY < wall.y0 + DADO ? 1 : 0]);
        const inside = room?.indoor;
        const shadeAt = (along, y) => {
          let shade = y <= wall.y0 + 0.02 ? 0.62 : 1;
          if (inside && y >= wall.y0 + 3) shade *= 0.7;
          if (crossings.some((at) => Math.abs(at - along) < 0.05)) shade *= 0.55;
          return base.map((channel) => channel * shade);
        };
        const [left, right] = forward > 0 ? [a, b] : [b, a];
        const corners = [[left, low], [right, low], [right, high], [left, high]];
        const uv = ([along, y]) => (material === 'planks' ? [along * forward / metres, y / metres] : [(along * forward) / metres + wall.at * 0.17, y / metres + side * 0.21]);
        builder.quad(material, corners.map(([along, y]) => spot(along, y, side * half)), normal, corners.map(uv), corners.map(([along, y]) => shadeAt(along, y)));
      }
    }
  }

  const trim = tone(wall.kind === 'plaster' ? '#cdbf9f' : '#a89c88');
  for (const o of openings) {
    for (const [along, sign] of [[o.from, 1], [o.to, -1]]) {
      const [n, order] = onX ? [[sign, 0, 0], sign] : [[0, 0, sign], -sign];
      const near = half * order;
      builder.quad(material, [spot(along, o.y0, near), spot(along, o.y0, -near), spot(along, o.y1, -near), spot(along, o.y1, near)], n, [[0, o.y0 / metres], [0.08, o.y0 / metres], [0.08, o.y1 / metres], [0, o.y1 / metres]], trim);
    }
    horizontal(builder, material, spot, o.from, o.to, o.y1, half, -1, trim, onX);
    if (o.y0 > wall.y0 + 0.1) horizontal(builder, material, spot, o.from, o.to, o.y0, half, 1, trim, onX);
  }
  horizontal(builder, material, spot, from, to, wall.y1, half, 1, trim, onX);
  if (wall.kind === 'boundary') {
    const length = to - from + 0.2;
    const [x, , z] = spot((from + to) / 2, 0, 0);
    builder.box('roofTile', x, wall.y1 + 0.06, z, onX ? length : 0.5, 0.14, onX ? 0.5 : length, { color: tone('#b0a090'), foot: 0.6 });
  }
  for (const [along, sign] of [[from, -1], [to, 1]]) {
    if (crossings.some((at) => Math.abs(at - along) < 0.3)) continue;
    const order = onX ? sign : -sign;
    builder.quad(material, [spot(along, wall.y0, half * order), spot(along, wall.y0, -half * order), spot(along, wall.y1, -half * order), spot(along, wall.y1, half * order)], onX ? [sign, 0, 0] : [0, 0, sign], [[0, 0], [0.1, 0], [0.1, 1], [0, 1]], trim);
  }
}

function horizontal(builder, material, spot, from, to, y, half, up, color, onX) {
  const flip = onX ? up : -up;
  const near = half * flip;
  builder.quad(material, [spot(from, y, near), spot(to, y, near), spot(to, y, -near), spot(from, y, -near)], [0, up, 0], [[from / 3, 0], [to / 3, 0], [to / 3, 0.08], [from / 3, 0.08]], color);
}

export function slab(builder, material, rect, y, { up = 1, holes = [], color = [1, 1, 1], edge = 0.6, metres = 1.7, lines = [[], []], shade, turn = false } = {}) {
  const xs = breaks([rect.x0 + 0.6, rect.x1 - 0.6, ...holes.flatMap((h) => [h.x0, h.x1]), ...lines[0]], rect.x0, rect.x1);
  const zs = breaks([rect.z0 + 0.6, rect.z1 - 0.6, ...holes.flatMap((h) => [h.z0, h.z1]), ...lines[1]], rect.z0, rect.z1);
  const colorAt = (x, z) => {
    if (shade) return shade(x, z);
    const rim = x < rect.x0 + 0.05 || x > rect.x1 - 0.05 || z < rect.z0 + 0.05 || z > rect.z1 - 0.05;
    return rim ? color.map((channel) => channel * edge) : color;
  };
  for (let i = 0; i < xs.length - 1; i++) {
    for (let j = 0; j < zs.length - 1; j++) {
      const cx = (xs[i] + xs[i + 1]) / 2;
      const cz = (zs[j] + zs[j + 1]) / 2;
      if (holes.some((h) => cx > h.x0 && cx < h.x1 && cz > h.z0 && cz < h.z1)) continue;
      const near = up > 0 ? zs[j + 1] : zs[j];
      const far = up > 0 ? zs[j] : zs[j + 1];
      const corners = [[xs[i], near], [xs[i + 1], near], [xs[i + 1], far], [xs[i], far]];
      builder.quad(material, corners.map(([x, z]) => [x, y, z]), [0, up, 0], corners.map(([x, z]) => (turn ? [z / metres, x / metres] : [x / metres, z / metres])), corners.map(([x, z]) => colorAt(x, z)));
    }
  }
}

function beams(builder, bounds, y, holes, spacing = 1.45) {
  const width = bounds.x1 - bounds.x0;
  const depth = bounds.z1 - bounds.z0;
  const alongX = width < depth;
  const span = alongX ? depth : width;
  const count = Math.round(span / spacing);
  for (let i = 1; i < count; i++) {
    const offset = (i / count) * span;
    const x = alongX ? (bounds.x0 + bounds.x1) / 2 : bounds.x0 + offset;
    let z = alongX ? bounds.z0 + offset : (bounds.z0 + bounds.z1) / 2;
    let length = alongX ? width : depth;
    const hole = holes.find((h) => !alongX && x > h.x0 && x < h.x1);
    if (hole) {
      length = hole.z0 - bounds.z0;
      z = bounds.z0 + length / 2;
    }
    builder.box('darkWood', x, y - 0.09, z, alongX ? length : 0.14, 0.18, alongX ? 0.14 : length, { color: DARK, skip: ['top'], foot: 0.9 });
  }
}

export function buildFloors(builder, layout) {
  const upperFront = layout.floors.find((floor) => floor.id === 'upperFront');
  for (const room of layout.rooms) {
    const { bounds, id } = room;
    const holes = id === 'gallery' ? [layout.rooms.find((other) => other.id === 'courtyard').bounds] : [];
    const above = layout.rooms.some((other) => other.floor === 'upper' && other.bounds.x0 < bounds.x1 && other.bounds.x1 > bounds.x0 && other.bounds.z0 < bounds.z1 && other.bounds.z1 > bounds.z0);
    if (room.floor === 'ground' && room.indoor && id !== 'grainStore') {
      builder.zone = bounds.z0 >= 5 ? 'front' : 'back';
      const rough = id === 'kitchen' || id === 'pantry' || id === 'drumRoom' || id === 'cellarHall';
      slab(builder, rough ? 'stone' : 'floorTile', bounds, 0, { holes, color: tone(rough ? '#c8b8a4' : '#e8dcd0'), metres: rough ? 2 : 1.7, edge: 0.45 });
      if (id !== 'gallery') {
        const open = above ? upperFront.holes : [];
        slab(builder, 'planks', bounds, 3.42, { up: -1, holes: open, color: tone('#8f7d6c'), metres: 1.5, edge: 0.4, turn: bounds.x1 - bounds.x0 < bounds.z1 - bounds.z0 });
        beams(builder, bounds, 3.42, open);
      }
    } else if (id === 'verandah') {
      builder.zone = 'front';
      slab(builder, 'floorTile', { ...bounds, x0: -14.3, x1: 14.3, z1: 15.2 }, 0.004, { color: tone('#dccfc0'), edge: 0.7 });
      builder.box('stone', 0, 0.01, 15.28, 28.8, 0.05, 0.3, { color: tone('#c4bcac') });
    } else if (id === 'courtyard') {
      builder.zone = 'back';
      slab(builder, 'stoneWet', bounds, 0, { color: tone('#a8a498'), metres: 2, edge: 0.6 });
      for (const [x, z, w, d] of [[0, -4, 8.3, 0.3], [0, 4, 8.3, 0.3], [-4, 0, 0.3, 8.3], [4, 0, 0.3, 8.3]]) builder.box('stone', x, 0.012, z, w, 0.03, d, { color: tone('#b8ae9c') });
    } else if (room.floor === 'upper') {
      builder.zone = 'upper';
      const open = bounds.z0 >= 6 ? upperFront.holes : [];
      slab(builder, 'planks', bounds, layout.levels.upper, { holes: open, color: tone(room.jail ? '#9c8a78' : '#c4aa90'), metres: 1.5, edge: 0.45, turn: bounds.x1 - bounds.x0 > bounds.z1 - bounds.z0 });
      slab(builder, 'planks', bounds, 6.22, { up: -1, color: tone('#75665a'), metres: 1.5, edge: 0.4 });
      beams(builder, bounds, 6.22, [], 1.8);
    } else if (id === 'cellar') {
      builder.zone = 'cellar';
      slab(builder, 'stone', bounds, room.y, { color: tone('#94877a'), metres: 2, edge: 0.4 });
      slab(builder, 'stone', bounds, -0.2, { up: -1, color: tone('#6c6258'), metres: 2, edge: 0.4 });
      beams(builder, bounds, -0.2, [], 2);
    } else if (id === 'grainStore') {
      builder.zone = 'yard';
      slab(builder, 'planks', bounds, 0.01, { color: tone('#a08c74'), metres: 1.5 });
    }
  }
}

const WALL_LINES = {
  front: { rect: [-14, 6, 14, 12], over: 0.85, eave: 5.95, bend: [1.25, 6.52], ridge: 8.7 },
  westWing: { rect: [-14, 0, -6, 9], over: 0.85, eave: 5.95, bend: [1.25, 6.52], ridge: 8.7, open: ['z1'] },
  eastWing: { rect: [6, 0, 14, 9], over: 0.85, eave: 5.95, bend: [1.25, 6.52], ridge: 8.7, open: ['z1'] },
  north: { rect: [-14, -12, 14, -6], over: 0.8, eave: 3.62, bend: [1.2, 4.2], ridge: 5.7 },
  bedroom: { rect: [-14, -9, -6, -0.8], over: 0.8, eave: 3.62, bend: [1.2, 4.2], ridge: 5.7, open: ['z0', 'z1'] },
  pantry: { rect: [6, -9, 14, -0.8], over: 0.8, eave: 3.62, bend: [1.2, 4.2], ridge: 5.7, open: ['z0', 'z1'] },
  cellarStair: { rect: [-1.62, -18.12, 1.62, -12.4], over: 0.5, eave: 2.86, bend: [0.7, 3.12], ridge: 4.1, open: ['z1'] },
  grain: { rect: [-26, -18, -22, -14], over: 0.7, eave: 2.34, bend: [0.9, 2.72], ridge: 4.6, material: 'thatch', zone: 'yard' },
  shed: { rect: [19, 9, 26, 15], over: 0.5, eave: 2.86, bend: [0.8, 3.2], ridge: 5, material: 'thatch', zone: 'yard' },
};

function slope(builder, material, corners, metres, color, soffit) {
  const [a, b, c, d] = corners;
  const across = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const rise = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
  const length = Math.hypot(...across) || Math.hypot(c[0] - d[0], c[1] - d[1], c[2] - d[2]);
  const unit = across.map((value) => value / length);
  const dot = (p) => (p[0] - a[0]) * unit[0] + (p[1] - a[1]) * unit[1] + (p[2] - a[2]) * unit[2];
  const lift = dot(d);
  const up = rise.map((value, i) => value - unit[i] * lift);
  const steep = Math.hypot(...up);
  const normal = [unit[1] * up[2] - unit[2] * up[1], unit[2] * up[0] - unit[0] * up[2], unit[0] * up[1] - unit[1] * up[0]].map((value) => value / steep);
  const uvs = [[0, 0], [length / metres, 0], [dot(c) / metres, steep / metres], [lift / metres, steep / metres]];
  builder.quad(material, corners, normal, uvs, color);
  if (soffit) {
    const under = [b, a, d, c].map(([x, y, z]) => [x, y - 0.1, z]);
    builder.quad('planks', under, normal.map((value) => -value), [uvs[1], uvs[0], uvs[3], uvs[2]], tone('#6a5a4c'));
  }
}

function fascia(builder, a, b, height = 0.2) {
  const length = Math.hypot(b[0] - a[0], b[2] - a[2]);
  const alongX = Math.abs(b[0] - a[0]) > Math.abs(b[2] - a[2]);
  builder.box('darkWood', (a[0] + b[0]) / 2, a[1] - 0.04, (a[2] + b[2]) / 2, alongX ? length : 0.05, height, alongX ? 0.05 : length, { color: DARK });
}

function hipRoof(builder, spec, roofs, eaves) {
  const [rx0, rz0, rx1, rz1] = spec.rect;
  const { over, eave, bend, ridge, open = [], material = 'roofTile' } = spec;
  builder.zone = spec.zone ?? (rz0 >= 0 ? 'upper' : 'back');
  const outer = {
    x0: rx0 - over,
    x1: rx1 + over,
    z0: open.includes('z0') ? rz0 : rz0 - over,
    z1: open.includes('z1') ? rz1 : rz1 + over,
  };
  const halves = [(outer.x1 - outer.x0) / 2];
  if (!open.length) halves.push((outer.z1 - outer.z0) / 2);
  else if (open.length === 1) halves.push(outer.z1 - outer.z0);
  const peak = Math.min(...halves);
  const ring = (inset, y) => ({
    x0: outer.x0 + inset,
    x1: outer.x1 - inset,
    z0: outer.z0 + (open.includes('z0') ? 0 : inset),
    z1: outer.z1 - (open.includes('z1') ? 0 : inset),
    y,
  });
  const rings = [ring(0, eave), ring(...bend), ring(peak, ridge)];
  const color = tone(material === 'thatch' ? '#a89880' : '#b8a498');
  const metres = material === 'thatch' ? 1.7 : 1.5;
  for (let i = 0; i < 2; i++) {
    const low = rings[i];
    const high = rings[i + 1];
    const p = (r, xk, zk) => [r[xk], r.y, r[zk]];
    slope(builder, material, [p(low, 'x0', 'z0'), p(low, 'x0', 'z1'), p(high, 'x0', 'z1'), p(high, 'x0', 'z0')], metres, color, true);
    slope(builder, material, [p(low, 'x1', 'z1'), p(low, 'x1', 'z0'), p(high, 'x1', 'z0'), p(high, 'x1', 'z1')], metres, color, true);
    if (!open.includes('z0')) slope(builder, material, [p(low, 'x1', 'z0'), p(low, 'x0', 'z0'), p(high, 'x0', 'z0'), p(high, 'x1', 'z0')], metres, color, true);
    if (!open.includes('z1')) slope(builder, material, [p(low, 'x0', 'z1'), p(low, 'x1', 'z1'), p(high, 'x1', 'z1'), p(high, 'x0', 'z1')], metres, color, true);
  }
  const top = rings[2];
  if (material === 'roofTile') {
    const caps = [[[top.x0, top.y, top.z0], [top.x1, top.y, top.z1]]];
    for (const xk of ['x0', 'x1']) {
      for (const zk of ['z0', 'z1']) {
        if (!open.includes(zk)) caps.push(rings.map((r) => [r[xk], r.y + 0.02, r[zk]]));
      }
    }
    for (const line of caps) builder.tube('clay', line, 0.11, 6, { color: tone('#8a6050') });
  }
  const corners = [[outer.x0, outer.z0], [outer.x1, outer.z0], [outer.x1, outer.z1], [outer.x0, outer.z1]];
  ['z0', 'x1', 'z1', 'x0'].forEach((side, i) => {
    if (open.includes(side)) return;
    const [ax, az] = corners[i];
    const [bx, bz] = corners[(i + 1) % 4];
    fascia(builder, [ax, eave, az], [bx, eave, bz]);
    eaves.push({ x1: ax, z1: az, x2: bx, z2: bz, y: eave - 0.1 });
  });
  roofs.push((x, z) => {
    if (x < outer.x0 || x > outer.x1 || z < outer.z0 || z > outer.z1) return -10;
    const inset = Math.min(x - outer.x0, outer.x1 - x, open.includes('z0') ? 99 : z - outer.z0, open.includes('z1') ? 99 : outer.z1 - z);
    if (inset < bend[0]) return eave + ((bend[1] - eave) * inset) / bend[0];
    return bend[1] + ((ridge - bend[1]) * (Math.min(inset, peak) - bend[0])) / (peak - bend[0]);
  });
}

function valance(builder, a, b, y, height) {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const repeat = length / (height * 4);
  for (const [from, to] of [[a, b], [b, a]]) {
    const normal = [-(to[1] - from[1]) / length, 0, (to[0] - from[0]) / length];
    const nudge = [normal[0] * 0.03, normal[2] * 0.03];
    builder.quad('carvedFrieze', [[from[0] + nudge[0], y - height, from[1] + nudge[1]], [to[0] + nudge[0], y - height, to[1] + nudge[1]], [to[0] + nudge[0], y, to[1] + nudge[1]], [from[0] + nudge[0], y, from[1] + nudge[1]]], normal, [[0, 0], [repeat, 0], [repeat, 1], [0, 1]], tone('#d8c0a4'));
  }
}

function rafter(builder, from, to) {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const dz = to[2] - from[2];
  const flat = Math.hypot(dx, dz);
  builder.box('darkWood', (from[0] + to[0]) / 2, (from[1] + to[1]) / 2 - 0.15, (from[2] + to[2]) / 2, 0.07, 0.1, Math.hypot(flat, dy), {
    yaw: Math.atan2(dx, dz),
    pitch: -Math.atan2(dy, flat),
    color: DARK,
    skip: ['top'],
  });
}

function verandahRoof(builder, roofs, eaves) {
  builder.zone = 'front';
  const color = tone('#b8a498');
  slope(builder, 'roofTile', [[-14.8, 3.02, 15.7], [14.8, 3.02, 15.7], [14.8, 4.24, 12], [-14.8, 4.24, 12]], 1.5, color, true);
  for (let x = -14.4; x <= 14.41; x += 1.2) rafter(builder, [x, 4.24, 12], [x, 3.02, 15.7]);
  builder.box('darkWood', 0, 3.2, 14.8, 28, 0.16, 0.18, { color: DARK });
  valance(builder, [-14.8, 15.7], [14.8, 15.7], 3.04, 0.26);
  for (const x of [-14.8, 14.8]) builder.box('darkWood', x, 3.58, 13.85, 0.05, 0.24, 3.9, { pitch: 0.318, color: DARK });
  eaves.push({ x1: -14.8, z1: 15.7, x2: 14.8, z2: 15.7, y: 2.9 });
  roofs.push((x, z) => (Math.abs(x) < 14.8 && z > 12 && z < 15.7 ? 4.24 - ((z - 12) / 3.7) * 1.22 : -10));
}

function galleryRoof(builder, roofs, eaves) {
  builder.zone = 'back';
  const color = tone('#b8a498');
  const outer = 6;
  const inner = 3.4;
  const high = 4.16;
  const low = 3.24;
  for (let i = 0; i < 4; i++) {
    builder.at(0, 0, 0, (i * Math.PI) / 2, () => {
      slope(builder, 'roofTile', [[inner, low, inner], [-inner, low, inner], [-outer, high, outer], [outer, high, outer]].map(([x, y, z]) => [-x, y, -z]), 1.5, color, true);
      for (let x = -5; x <= 5.01; x += 1) rafter(builder, [x, high - Math.max(0, Math.abs(x) - 6) * 0.35, -outer], [x, low + Math.max(0, Math.abs(x) - inner) * 0.354, -Math.max(inner, Math.abs(x))]);
      builder.tube('clay', [[inner, low + 0.03, -inner], [outer, high + 0.03, -outer]], 0.1, 6, { color: tone('#8a6050') });
      builder.box('darkWood', 0, 3.32, -4, 8.2, 0.16, 0.18, { color: DARK });
      valance(builder, [-inner, -inner], [inner, -inner], low + 0.02, 0.24);
    });
  }
  for (const [x1, z1, x2, z2] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) eaves.push({ x1: x1 * inner, z1: z1 * inner, x2: x2 * inner, z2: z2 * inner, y: low - 0.1 });
  roofs.push((x, z) => {
    const reach = Math.max(Math.abs(x), Math.abs(z));
    return reach > inner && reach < outer ? low + ((reach - inner) / (outer - inner)) * (high - low) : -10;
  });
}

export function buildRoofs(builder) {
  const roofs = [];
  const eaves = [];
  for (const spec of Object.values(WALL_LINES)) hipRoof(builder, spec, roofs, eaves);
  verandahRoof(builder, roofs, eaves);
  galleryRoof(builder, roofs, eaves);
  const roofHeightAt = (x, z) => roofs.reduce((best, roof) => Math.max(best, roof(x, z)), -10);
  for (const eave of eaves) {
    eave.coveredAt = (x, z) => roofHeightAt(x, z) > eave.y + 0.25;
    eave.groundAt = (x, z) => roofs.reduce((best, roof) => (roof(x, z) < eave.y - 0.05 ? Math.max(best, roof(x, z)) : best), 0);
  }
  return { eaves, roofHeightAt };
}

export function buildStairs(builder, layout) {
  const wood = layout.floors.find((floor) => floor.id === 'stairs');
  builder.zone = 'front';
  const run = (wood.start - wood.end) / wood.steps;
  const rise = (wood.yEnd - wood.yStart) / wood.steps;
  const middle = (wood.bounds.z0 + wood.bounds.z1) / 2;
  const depth = wood.bounds.z1 - wood.bounds.z0;
  for (let i = 0; i < wood.steps; i++) {
    const x = wood.start - (i + 0.5) * run;
    const y = (i + 1) * rise;
    builder.box('planks', x, y - 0.03, middle, run + 0.05, 0.05, depth, { grain: 'z', color: tone('#c8a888') });
    builder.box('darkWood', x + run / 2 - 0.02, y - rise / 2 - 0.03, middle, 0.03, rise, depth, { color: WOOD, skip: ['left'] });
  }
  for (const beam of [layout.levels.upper - 0.1]) {
    const hole = wood.bounds;
    builder.box('darkWood', (hole.x0 + hole.x1) / 2, beam, hole.z0, hole.x1 - hole.x0, 0.2, 0.08, { color: DARK });
    builder.box('darkWood', hole.x1, beam, middle, 0.08, 0.2, depth, { color: DARK });
  }
  const stone = layout.floors.find((floor) => floor.id === 'cellarSteps');
  builder.zone = 'cellar';
  const tread = (stone.start - stone.end) / stone.steps;
  const drop = (stone.yStart - stone.yEnd) / stone.steps;
  builder.box('stone', 0, -0.1, -12.2, 3, 0.2, 0.4, { color: tone('#a89c8c') });
  for (let i = 0; i < stone.steps; i++) {
    const shade = 1 - (i / stone.steps) * 0.35;
    builder.box('stone', 0, -(i + 1) * drop - 0.15 + drop / 2, stone.start - (i + 0.5) * tread, 2.8, 0.3, tread + 0.02, { color: tone('#a89c8c', shade), foot: 0.55, grain: 'x' });
  }
}

export function buildFrames(builder, layout) {
  for (const door of layout.doors) {
    const { axis, x, y, z, width, height, kind } = door;
    builder.zone = y < -1 ? 'cellar' : y > 3 ? 'upper' : kind === 'jail' && door.id === 'grain' ? 'yard' : z >= 6 ? 'front' : 'back';
    const stoneArch = kind === 'arch' && y < -1;
    builder.at(x, y, z, axis === 'x' ? 0 : Math.PI / 2, () => {
      const material = stoneArch ? 'stone' : 'darkWood';
      const color = stoneArch ? tone('#a09484') : WOOD;
      const post = kind === 'cellar' ? 0.2 : 0.12;
      const deep = kind === 'cellar' ? 0.36 : 0.31;
      for (const side of [-1, 1]) builder.box(material, side * (width / 2 + post / 2 - 0.05), height / 2, 0, post, height, deep, { color });
      builder.box(material, 0, height + 0.02, 0, width + post * 2, 0.12, deep + 0.02, { color });
      builder.box(material, 0, 0.012, 0, width, 0.024, deep, { color: DARK });
      if (kind === 'arch') {
        for (const side of [-1, 1]) {
          builder.tube(material, [0, 1, 2, 3, 4].map((i) => [side * (width / 2 - 0.06 - Math.sin((i / 4) * 1.57) * 0.55), height - 0.62 + (1 - Math.cos((i / 4) * 1.57)) * 0.6, 0]), 0.05, 5, { color });
        }
      }
      if (kind === 'double' || kind === 'carved' || kind === 'cellar' || (kind === 'arch' && !stoneArch)) {
        const band = kind === 'cellar' ? 0.42 : 0.26;
        const wide = width + (kind === 'cellar' ? 0.5 : 0.24);
        for (const side of [-1, 1]) {
          const face = side * (deep / 2 + 0.012);
          const repeat = wide / (band * 4);
          builder.box('darkWood', 0, height + 0.08 + band / 2, side * (deep / 2 - 0.02), wide, band, 0.06, { color: DARK });
          builder.quad('carvedFrieze', [[(-wide / 2) * side, height + 0.08, face], [(wide / 2) * side, height + 0.08, face], [(wide / 2) * side, height + 0.08 + band, face], [(-wide / 2) * side, height + 0.08 + band, face]], [0, 0, side], [[0, 0], [repeat, 0], [repeat, 1], [0, 1]], tone('#e8d0b4'));
          builder.box('darkWood', 0, height + 0.12 + band, side * (deep / 2), wide + 0.12, 0.06, 0.12, { color: WOOD });
        }
      }
    });
  }
  for (const pane of layout.windows) {
    const { axis, x, y, z, width, height, rope, wall } = pane;
    builder.zone = y > 3 ? 'upper' : z >= 6 ? 'front' : 'back';
    const outward = { south: 0, upperSouth: 0, north: Math.PI, upperNorth: Math.PI, west: -Math.PI / 2, upperWestSide: -Math.PI / 2, east: Math.PI / 2, upperEastSide: Math.PI / 2 }[wall] ?? (axis === 'x' ? 0 : Math.PI / 2);
    builder.at(x, y, z, outward, () => {
      for (const side of [-1, 1]) builder.box('darkWood', side * (width / 2 - 0.03), height / 2, 0, 0.09, height, 0.3, { color: WOOD });
      builder.box('darkWood', 0, height - 0.03, 0, width + 0.1, 0.1, 0.31, { color: WOOD });
      builder.box('darkWood', 0, 0.01, 0.03, width + 0.24, 0.07, 0.42, { color: WOOD });
      if (!rope) {
        for (let i = 1; i < 7; i++) {
          const bar = -width / 2 + (i / 7) * width;
          builder.lathe('darkWood', bar, 0.04, 0, [[0.022, 0], [0.03, 0.3], [0.016, 0.42], [0.034, 0.66], [0.016, 0.9], [0.03, 1.02], [0.022, height - 0.08]], 5, { color: WOOD, cover: false });
        }
      }
      const swing = rope ? 0.16 : 0.32;
      for (const side of [-1, 1]) {
        const half = width / 2;
        builder.at(side * (half + 0.02), 0.03, 0.15, side * -swing, () => {
          const centre = side * (half / 2);
          builder.box('darkWood', centre, height / 2, 0, half, height - 0.04, 0.045, { color: tone('#7c9484'), skip: [] });
          for (const face of [-1, 1]) {
            const depth = face * 0.026;
            const [a, b] = [centre - (half / 2 - 0.05) * face, centre + (half / 2 - 0.05) * face];
            builder.quad('carvedDoor', [[a, 0.06, depth], [b, 0.06, depth], [b, height - 0.1, depth], [a, height - 0.1, depth]], [0, 0, face], [[0.05, 0.03], [0.95, 0.03], [0.95, 0.5], [0.05, 0.5]], tone('#a9c0ae'));
          }
        });
      }
    });
  }
}
