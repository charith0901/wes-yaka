import { layout } from '../world/layout.js';

export const BODY_RADIUS = 0.35;
export const BODY_HEIGHT = 1.7;
const STEP = 0.6;
const CELL = 0.5;

const inside = (b, x, z, pad = 0) => x >= b.x0 - pad && x <= b.x1 + pad && z >= b.z0 - pad && z <= b.z1 + pad;

const wallPieces = (wall) => {
  const gaps = layout.doors
    .filter((d) => d.wall === wall.id)
    .map((d) => [d.along - d.width / 2, d.along + d.width / 2])
    .sort((a, b) => a[0] - b[0]);
  const pieces = [];
  let start = wall.from;
  for (const [from, to] of gaps) {
    if (from > start) pieces.push([start, from]);
    start = to;
  }
  if (start < wall.to) pieces.push([start, wall.to]);
  return pieces;
};

const toBox = (axis, at, from, to, half, y0, y1, extra) =>
  axis === 'x'
    ? { x0: from, x1: to, z0: at - half, z1: at + half, y0, y1, ...extra }
    : { x0: at - half, x1: at + half, z0: from, z1: to, y0, y1, ...extra };

const buildSolids = () => {
  const solids = [];
  for (const wall of layout.walls) {
    const half = wall.thickness / 2;
    for (const [from, to] of wallPieces(wall)) {
      const y0 = wall.y0 < -0.5 && wall.y1 <= 0 ? wall.y0 - 0.5 : wall.y0;
      solids.push(toBox(wall.axis, wall.at, from - (from === wall.from ? half : 0), to + (to === wall.to ? half : 0), half, y0, wall.y1, { wall: wall.id, kind: wall.kind }));
    }
  }
  for (const p of layout.props) {
    solids.push({ x0: p.x - p.w / 2, x1: p.x + p.w / 2, z0: p.z - p.d / 2, z1: p.z + p.d / 2, y0: p.y, y1: p.y + p.h, prop: p.id });
  }
  const round = (x, z, r, h, id) => {
    const s = r * 0.88;
    solids.push({ x0: x - s, x1: x + s, z0: z - s, z1: z + s, y0: 0, y1: h, prop: id });
  };
  round(layout.well.x, layout.well.z, layout.well.radius, layout.well.height, 'well');
  round(layout.bell.x, layout.bell.z, layout.bell.radius, layout.bell.height, 'bell');
  for (const t of layout.trees) round(t.x, t.z, t.radius, t.height, t.id);
  return solids;
};

const buildDoorBoxes = () =>
  layout.doors
    .filter((d) => d.kind !== 'arch')
    .map((d) => toBox(d.axis, d.axis === 'x' ? d.z : d.x, d.along - d.width / 2, d.along + d.width / 2, 0.12, d.y, d.y + d.height, { door: d.id }));

export const solids = buildSolids();
export const doorBoxes = buildDoorBoxes();

const windowGaps = layout.windows.map((w) => ({ wall: w.wall, from: w.along - w.width / 2, to: w.along + w.width / 2, y0: w.y, y1: w.y + w.height, axis: w.axis }));

const BUCKET = 4;
const bucketKey = (ix, iz) => ix * 1000 + iz;
const buckets = new Map();
for (const list of [solids, doorBoxes]) {
  for (const s of list) {
    for (let ix = Math.floor((s.x0 - 1) / BUCKET); ix <= Math.floor((s.x1 + 1) / BUCKET); ix += 1) {
      for (let iz = Math.floor((s.z0 - 1) / BUCKET); iz <= Math.floor((s.z1 + 1) / BUCKET); iz += 1) {
        const key = bucketKey(ix, iz);
        if (!buckets.has(key)) buckets.set(key, []);
        buckets.get(key).push(s);
      }
    }
  }
}
const NONE = [];
const near = (x, z) => buckets.get(bucketKey(Math.floor(x / BUCKET), Math.floor(z / BUCKET))) || NONE;

const surfaceY = (floor, x, z) => {
  if (floor.kind === 'flat') return floor.y;
  const v = floor.axis === 'x' ? x : z;
  const t = Math.min(1, Math.max(0, (v - floor.start) / (floor.end - floor.start)));
  return floor.yStart + (floor.yEnd - floor.yStart) * t;
};

export const surfacesAt = (x, z) => {
  const out = [];
  for (const floor of layout.floors) {
    if (!inside(floor.bounds, x, z)) continue;
    if (floor.holes && floor.holes.some((h) => x > h.x0 && x < h.x1 && z > h.z0 && z < h.z1)) continue;
    out.push(surfaceY(floor, x, z));
  }
  return out;
};

export const floorAt = (x, z, y) => {
  let best = null;
  for (const s of surfacesAt(x, z)) {
    if (s <= y + STEP && (best === null || s > best)) best = s;
  }
  return best;
};

const doorClosed = (doors, id) => {
  const d = doors && doors[id];
  return d ? !d.open && !d.broken : true;
};

const blocks = (s, y) => s.y1 > y + 0.3 && s.y0 < y + BODY_HEIGHT;

export const resolve = (x, z, y, doors, radius = BODY_RADIUS) => {
  let px = x;
  let pz = z;
  for (let pass = 0; pass < 3; pass += 1) {
    let moved = false;
    for (const s of near(px, pz)) {
      if (!blocks(s, y)) continue;
      if (s.door && !doorClosed(doors, s.door)) continue;
      const cx = Math.max(s.x0, Math.min(px, s.x1));
      const cz = Math.max(s.z0, Math.min(pz, s.z1));
      const dx = px - cx;
      const dz = pz - cz;
      const d2 = dx * dx + dz * dz;
      if (d2 >= radius * radius) continue;
      moved = true;
      if (d2 > 1e-8) {
        const d = Math.sqrt(d2);
        px = cx + (dx / d) * radius;
        pz = cz + (dz / d) * radius;
      } else {
        const left = px - s.x0;
        const right = s.x1 - px;
        const back = pz - s.z0;
        const front = s.z1 - pz;
        const least = Math.min(left, right, back, front);
        if (least === left) px = s.x0 - radius;
        else if (least === right) px = s.x1 + radius;
        else if (least === back) pz = s.z0 - radius;
        else pz = s.z1 + radius;
      }
    }
    if (!moved) break;
  }
  return { x: px, z: pz };
};

export const isFree = (x, z, y, doors, radius = BODY_RADIUS) => {
  for (const s of near(x, z)) {
    if (!blocks(s, y)) continue;
    if (s.door && !doorClosed(doors, s.door)) continue;
    const dx = x - Math.max(s.x0, Math.min(x, s.x1));
    const dz = z - Math.max(s.z0, Math.min(z, s.z1));
    if (dx * dx + dz * dz < radius * radius - 1e-6) return false;
  }
  return true;
};

export const move = (pos, dx, dz, doors, radius = BODY_RADIUS) => {
  const distance = Math.hypot(dx, dz);
  const steps = Math.max(1, Math.ceil(distance / 0.12));
  let { x, y, z } = pos;
  let travelled = 0;
  for (let i = 0; i < steps; i += 1) {
    const next = resolve(x + dx / steps, z + dz / steps, y, doors, radius);
    const ground = floorAt(next.x, next.z, y);
    if (ground === null || ground < y - 1.2) break;
    travelled += Math.hypot(next.x - x, next.z - z);
    x = next.x;
    z = next.z;
    y = ground;
  }
  return { x, y, z, travelled };
};

let enter = 0;
let leave = 1;

const clip = (o, d, lo, hi) => {
  if (Math.abs(d) < 1e-9) return o >= lo && o <= hi;
  const ta = (lo - o) / d;
  const tb = (hi - o) / d;
  enter = Math.max(enter, Math.min(ta, tb));
  leave = Math.min(leave, Math.max(ta, tb));
  return enter <= leave;
};

// How far along the line from a to b the box starts, or null. Called thousands of times a second, so it makes no objects.
const hitsBox = (a, b, s) => {
  enter = 0;
  leave = 1;
  return clip(a.x, b.x - a.x, s.x0, s.x1) && clip(a.y, b.y - a.y, s.y0, s.y1) && clip(a.z, b.z - a.z, s.z0, s.z1) ? enter : null;
};

const passesWindow = (s, a, b, t) => {
  if (!s.wall) return false;
  const px = a.x + (b.x - a.x) * t;
  const py = a.y + (b.y - a.y) * t;
  const pz = a.z + (b.z - a.z) * t;
  return windowGaps.some((w) => {
    if (w.wall !== s.wall) return false;
    const v = w.axis === 'x' ? px : pz;
    return v > w.from && v < w.to && py > w.y0 && py < w.y1;
  });
};

const slabs = [];
for (const floor of layout.floors) {
  if (floor.kind !== 'flat') continue;
  slabs.push({ x0: floor.bounds.x0, x1: floor.bounds.x1, z0: floor.bounds.z0, z1: floor.bounds.z1, y0: floor.y - 0.2, y1: floor.y, holes: floor.holes });
}

const tall = solids.filter((s) => !s.prop || (s.y1 - s.y0 >= 1.9 && (s.x1 - s.x0 >= 0.75 || s.z1 - s.z0 >= 0.75)));

export const sightBlock = (a, b, doors, throughWindows = true) => {
  let first = null;
  for (const s of tall) {
    const t = hitsBox(a, b, s);
    if (t === null || (first !== null && t >= first)) continue;
    if (throughWindows && passesWindow(s, a, b, t)) continue;
    first = t;
  }
  for (const s of doorBoxes) {
    if (!doorClosed(doors, s.door)) continue;
    const t = hitsBox(a, b, s);
    if (t !== null && (first === null || t < first)) first = t;
  }
  for (const s of slabs) {
    if (Math.max(a.y, b.y) < s.y0 || Math.min(a.y, b.y) > s.y1) continue;
    const t = hitsBox(a, b, s);
    if (t === null || (first !== null && t >= first)) continue;
    const px = a.x + (b.x - a.x) * t;
    const pz = a.z + (b.z - a.z) * t;
    if (s.holes.some((h) => inside(h, px, pz))) continue;
    first = t;
  }
  return first;
};

export const wallsCrossed = (a, b, doors) => {
  const crossed = new Set();
  for (const s of solids) if (s.wall && hitsBox(a, b, s) !== null) crossed.add(s.wall);
  for (const s of doorBoxes) {
    if (doorClosed(doors, s.door) && hitsBox(a, b, s) !== null) crossed.add(layout.doors.find((d) => d.id === s.door).wall);
  }
  return crossed.size;
};

export const canSeeBody = (a, b, doors) => {
  const eye = { x: a.x, y: a.y + 1.5, z: a.z };
  const d = Math.hypot(b.x - a.x, b.z - a.z) || 1;
  const sx = (-(b.z - a.z) / d) * 0.45;
  const sz = ((b.x - a.x) / d) * 0.45;
  return [0, 1, -1].some((k) => sightBlock(eye, { x: b.x + sx * k, y: b.y + 1.2, z: b.z + sz * k }, doors) === null);
};

export const canSee = (a, b, doors) => sightBlock({ x: a.x, y: a.y + 1.5, z: a.z }, { x: b.x, y: b.y + 1.1, z: b.z }, doors) === null;

const roomOrder = [...layout.rooms].sort((a, b) => (a.bounds.x1 - a.bounds.x0) * (a.bounds.z1 - a.bounds.z0) - (b.bounds.x1 - b.bounds.x0) * (b.bounds.z1 - b.bounds.z0));

export const roomAt = (x, y, z) => {
  for (const room of roomOrder) {
    if (!inside(room.bounds, x, z)) continue;
    if (y >= room.y - 0.7 && y < room.y + room.height) return room.id;
  }
  return 'yard';
};

const originX = -30;
const originZ = -30;
const cols = 121;
const rows = 129;
const nodes = [];
const cellNodes = new Array(cols * rows);

const buildGraph = () => {
  const everyDoorOpen = Object.fromEntries(layout.doors.map((d) => [d.id, { open: true }]));
  for (let iz = 0; iz < rows; iz += 1) {
    for (let ix = 0; ix < cols; ix += 1) {
      const x = originX + ix * CELL;
      const z = originZ + iz * CELL;
      const list = [];
      for (const y of surfacesAt(x, z)) {
        if (!isFree(x, z, y, everyDoorOpen, BODY_RADIUS + 0.02)) continue;
        let door = null;
        for (const s of doorBoxes) {
          if (blocks(s, y) && x > s.x0 - 0.36 && x < s.x1 + 0.36 && z > s.z0 - 0.36 && z < s.z1 + 0.36) door = s.door;
        }
        const node = { i: nodes.length, x, y, z, ix, iz, door, links: [], g: 0, f: 0, from: -1, stamp: 0, closed: false };
        nodes.push(node);
        list.push(node);
      }
      cellNodes[iz * cols + ix] = list;
    }
  }
  for (const node of nodes) {
    for (let dz = -1; dz <= 1; dz += 1) {
      for (let dx = -1; dx <= 1; dx += 1) {
        if (!dx && !dz) continue;
        const ix = node.ix + dx;
        const iz = node.iz + dz;
        if (ix < 0 || iz < 0 || ix >= cols || iz >= rows) continue;
        for (const other of cellNodes[iz * cols + ix]) {
          if (Math.abs(other.y - node.y) > STEP) continue;
          const mx = (node.x + other.x) / 2;
          const mz = (node.z + other.z) / 2;
          if (!isFree(mx, mz, Math.min(node.y, other.y), everyDoorOpen, BODY_RADIUS - 0.02)) continue;
          node.links.push([other.i, Math.hypot(dx, dz) * CELL]);
        }
      }
    }
  }
};

let ready = false;
export const prepareNavigation = () => {
  if (ready) return nodes.length;
  buildGraph();
  ready = true;
  return nodes.length;
};

const nearestNode = (x, y, z) => {
  const cx = Math.round((x - originX) / CELL);
  const cz = Math.round((z - originZ) / CELL);
  let best = null;
  let bestD = Infinity;
  for (let r = 0; r <= 4; r += 1) {
    for (let iz = cz - r; iz <= cz + r; iz += 1) {
      for (let ix = cx - r; ix <= cx + r; ix += 1) {
        if (Math.max(Math.abs(ix - cx), Math.abs(iz - cz)) !== r) continue;
        if (ix < 0 || iz < 0 || ix >= cols || iz >= rows) continue;
        for (const n of cellNodes[iz * cols + ix]) {
          const d = Math.hypot(n.x - x, n.z - z) + Math.abs(n.y - y) * 4;
          if (d < bestD) {
            bestD = d;
            best = n;
          }
        }
      }
    }
    if (best && bestD < r * CELL + 0.3) break;
  }
  return best;
};

let stamp = 0;
const heap = [];
const push = (n) => {
  let i = heap.push(n) - 1;
  while (i > 0) {
    const p = (i - 1) >> 1;
    if (heap[p].f <= n.f) break;
    heap[i] = heap[p];
    i = p;
  }
  heap[i] = n;
};
const pop = () => {
  const top = heap[0];
  const last = heap.pop();
  if (heap.length) {
    let i = 0;
    for (;;) {
      let c = i * 2 + 1;
      if (c >= heap.length) break;
      if (c + 1 < heap.length && heap[c + 1].f < heap[c].f) c += 1;
      if (heap[c].f >= last.f) break;
      heap[i] = heap[c];
      i = c;
    }
    heap[i] = last;
  }
  return top;
};

export const findPath = (from, to, blockedDoor = () => false, avoid = null) => {
  prepareNavigation();
  const start = nearestNode(from.x, from.y, from.z);
  const goal = nearestNode(to.x, to.y, to.z);
  if (!start || !goal) return null;
  stamp += 1;
  heap.length = 0;
  const guess = (n) => Math.hypot(n.x - goal.x, n.z - goal.z) + Math.abs(n.y - goal.y);
  start.stamp = stamp;
  start.closed = false;
  start.g = 0;
  start.f = guess(start);
  start.from = -1;
  push(start);
  while (heap.length) {
    const n = pop();
    if (n.closed) continue;
    n.closed = true;
    if (n === goal) {
      const path = [];
      let at = n;
      while (at) {
        path.push({ x: at.x, y: at.y, z: at.z, door: at.door });
        at = at.from >= 0 ? nodes[at.from] : null;
      }
      return path.reverse();
    }
    for (const [index, cost] of n.links) {
      const o = nodes[index];
      if (o.stamp !== stamp) {
        o.stamp = stamp;
        o.closed = false;
        o.g = Infinity;
      }
      if (o.closed || (o.door && blockedDoor(o.door))) continue;
      let g = n.g + cost + (o.door ? 0.3 : 0);
      if (avoid && Math.abs(avoid.y - o.y) < 2) {
        const d = Math.hypot(avoid.x - o.x, avoid.z - o.z);
        if (d < 7) g += (7 - d) * 1.6;
      }
      if (g < o.g) {
        o.g = g;
        o.f = g + guess(o);
        o.from = n.i;
        push(o);
      }
    }
  }
  return null;
};

export const randomNode = (random, filter = () => true) => {
  prepareNavigation();
  for (let i = 0; i < 60; i += 1) {
    const n = nodes[Math.floor(random() * nodes.length)];
    if (n && filter(n)) return { x: n.x, y: n.y, z: n.z };
  }
  return null;
};
