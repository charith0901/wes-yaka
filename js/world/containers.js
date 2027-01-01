import { layout } from './layout.js';

const SLIDE = 0.34;
const CURTAINS = ['upperSouthWest', 'upperSouthMid', 'southHallA', 'bedroomSide'];
const KINDS = { almirah: 'cupboard', washstand: 'cupboard', birdBox: 'cupboard', chest: 'chest', dresser: 'drawer', desk: 'drawer' };

export const facing = (prop) => {
  const room = layout.rooms.find(({ id, bounds, y }) => id !== 'yard' && Math.abs(y - prop.y) < 1 && prop.x > bounds.x0 && prop.x < bounds.x1 && prop.z > bounds.z0 && prop.z < bounds.z1);
  const gaps = room
    ? [
        [prop.z - prop.d / 2 - room.bounds.z0, 0],
        [room.bounds.x1 - prop.x - prop.w / 2, -Math.PI / 2],
        [room.bounds.z1 - prop.z - prop.d / 2, Math.PI],
        [prop.x - prop.w / 2 - room.bounds.x0, Math.PI / 2],
      ]
    : [[0, 0]];
  const usable = gaps.filter(([, yaw]) => {
    const sideways = Math.abs(Math.sin(yaw)) > 0.5;
    return sideways ? prop.d >= prop.w * 0.9 : prop.w >= prop.d * 0.9;
  });
  return (usable.length ? usable : gaps).sort((a, b) => a[0] - b[0])[0][1];
};

const shapes = {
  almirah: (w, d, h) => ({ leaf: { w: w * 0.47, y: 0.14, h: h - 0.24, z: d * 0.47 }, hold: { y: h * 0.43 + 0.02, z: d * 0.12, pitch: 0, scale: 0.85 } }),
  washstand: (w, d, h) => ({ leaf: { w: w * 0.47, y: 0.1, h: h - 0.2, z: d * 0.47 }, hold: { y: 0.14, z: d * 0.12, pitch: 0, scale: 0.85 } }),
  birdBox: (w, d) => ({ leaf: { w: w * 0.45, y: 1.16, h: 0.52, z: d * 0.45 }, hold: { y: 1.18, z: 0, pitch: 0, scale: 0.72 } }),
  chest: (w, d, h) => ({ lid: { w: w + 0.02, d: d + 0.02, y: h * 0.76, h: h * 0.24 }, hold: { y: h * 0.42, z: -d * 0.02, pitch: -0.9, scale: 0.85 } }),
  dresser: (w, d, h) => ({ drawer: { w: w * 0.84, x: 0, y: h * 0.68, h: h * 0.2, z: d / 2, slide: SLIDE }, hold: { y: h * 0.71, z: d / 2 + SLIDE * 0.5, pitch: -1.45, scale: 0.6 } }),
  desk: (w, d) => ({ drawer: { w: 0.38, x: w / 2 - 0.25, y: 0.52, h: 0.18, z: d * 0.45, slide: SLIDE }, hold: { x: w / 2 - 0.25, y: 0.56, z: d * 0.45 + SLIDE * 0.5, pitch: -1.45, scale: 0.6 } }),
  curtain: (w, d, h) => ({ cloth: { w, h, z: 0.24 }, hold: { y: 0.24, z: 0.08, pitch: 0, scale: 0.85 } }),
};

const place = (id, kind, shape, at, yaw, depth) => {
  const sin = Math.sin(yaw);
  const cos = Math.cos(yaw);
  const world = (x, y, z) => ({ x: at.x + x * cos + z * sin, y: at.y + y, z: at.z - x * sin + z * cos });
  const { hold } = shape;
  const reach = Math.max(depth / 2, hold.z) + 0.1;
  return {
    id,
    kind,
    shape,
    x: at.x,
    y: at.y,
    z: at.z,
    yaw,
    hold: { ...world(hold.x || 0, hold.y, hold.z), yaw, pitch: hold.pitch, scale: hold.scale },
    front: world(hold.x || 0, hold.y, reach),
    stand: { ...world(hold.x || 0, 0, depth / 2 + 0.75), y: at.floor ?? at.y },
  };
};

const fromProps = layout.props.filter((prop) => KINDS[prop.type]).map((prop) => {
  const yaw = facing(prop);
  const turned = Math.abs(Math.sin(yaw)) > 0.5;
  const [w, d] = turned ? [prop.d, prop.w] : [prop.w, prop.d];
  return place(prop.id, KINDS[prop.type], shapes[prop.type](w, d, prop.h), prop, yaw, d);
});

const INWARD = { south: Math.PI, upperSouth: Math.PI, west: Math.PI / 2, upperWestSide: Math.PI / 2 };

const fromWindows = CURTAINS.map((id) => {
  const pane = layout.windows.find((w) => w.id === id);
  return place(`${id}Curtain`, 'curtain', shapes.curtain(1.56, 0.24, 1.66), { x: pane.x, y: pane.y - 0.18, z: pane.z, floor: pane.y - 0.9 }, INWARD[pane.wall], 0.3);
});

export const containers = [...fromProps, ...fromWindows];
export const containerById = Object.fromEntries(containers.map((c) => [c.id, c]));
