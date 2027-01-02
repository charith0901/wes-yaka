import { layout } from '../world/layout.js';
import { t } from '../lang.js';
import { h, clamp } from './dom.js';
import { icon } from './icons.js';

const { ground, upper, cellar } = layout.levels;
const yard = layout.rooms.find((room) => room.id === 'yard').bounds;
const WIDTH = yard.x1 - yard.x0;
const HEIGHT = yard.z1 - yard.z0;
const SMALL_SPAN = 30;
const LARGE_MIN_SCALE = 6.6;
const LINE = 1.75;
const BELOW = new Set(['cellar', 'cellarStair']);
const NAMES = { pantry: 'store', cellarStair: 'cellar' };
const LABEL_AT = { gallery: [0, -5], courtyard: [0, 0], cellarHall: [0, -8.6], yard: [-21, 20], cellarStair: null };
const PLACES = [
  ['well', layout.well.x, layout.well.z + 2.6],
  ['bell', layout.bell.x, layout.bell.z + 2]
];

const floorOf = Object.fromEntries(layout.rooms.map((room) => [room.id, room.floor === 'upper' ? 'upper' : 'ground']));
const nameOf = (id) => t(`room.${NAMES[id] ?? id}`);

const area = ({ x0, z0, x1, z1 }, name) => `<rect class="${name}" x="${x0}" y="${z0}" width="${x1 - x0}" height="${z1 - z0}"/>`;

const segment = (axis, at, from, to) => (axis === 'x' ? `M${from} ${at}H${to}` : `M${at} ${from}V${to}`);

const path = (name, parts) => `<path class="${name}" d="${parts.join('')}"/>`;

const wallsAt = (y) => layout.walls.filter((wall) => wall.y0 === y && wall.kind !== 'boundary');

const drawWalls = (y, name = 'wall') => path(name, wallsAt(y).map((wall) => segment(wall.axis, wall.at, wall.from, wall.to)));

const drawDoors = (y) => {
  const ids = new Set(wallsAt(y).map((wall) => wall.id));
  const doors = layout.doors.filter((door) => ids.has(door.wall));
  const line = (door) => segment(door.axis, door.axis === 'x' ? door.z : door.x, door.along - door.width / 2, door.along + door.width / 2);
  const pick = (test) => doors.filter(test).map(line);
  return path('gap', pick((door) => !['cellar', 'jail'].includes(door.kind)))
    + path('jailDoor', pick((door) => door.kind === 'jail'))
    + path('goalDoor', pick((door) => door.kind === 'cellar'));
};

const drawSteps = (id) => {
  const { axis, bounds } = layout.floors.find((floor) => floor.id === id);
  const [from, to] = axis === 'x' ? [bounds.x0, bounds.x1] : [bounds.z0, bounds.z1];
  const lines = [];
  for (let at = from; at <= to + 0.01; at += 0.6) {
    const cut = Math.round(at * 100) / 100;
    lines.push(axis === 'x' ? segment('z', cut, bounds.z0, bounds.z1) : segment('x', cut, bounds.x0, bounds.x1));
  }
  return path('steps', lines);
};

const drawRooms = (test) => layout.rooms.filter(test).map((room) => area(room.bounds, room.id === 'courtyard' ? 'open' : room.indoor ? 'room' : 'porch')).join('');

const drawings = {
  ground: () => area(yard, 'yard')
    + layout.trees.map((tree) => `<circle class="tree" cx="${tree.x}" cy="${tree.z}" r="${tree.type === 'mango' ? 1.7 : 1}"/>`).join('')
    + drawRooms((room) => BELOW.has(room.id)).replaceAll('"room"', '"below"')
    + drawWalls(cellar, 'belowWall')
    + drawSteps('cellarSteps')
    + drawRooms((room) => room.floor === 'ground' && room.id === 'gallery')
    + drawRooms((room) => room.floor === 'ground' && room.id !== 'gallery' && room.id !== 'yard')
    + drawSteps('stairs') + drawWalls(ground) + drawDoors(ground) + drawDoors(cellar)
    + `<circle class="well" cx="${layout.well.x}" cy="${layout.well.z}" r="${layout.well.radius}"/>`
    + `<circle class="bell" cx="${layout.bell.x}" cy="${layout.bell.z}" r="0.7"/>`,
  upper: () => area(yard, 'yard')
    + drawRooms((room) => room.floor === 'ground' && room.id !== 'yard').replace(/class="\w+"/g, 'class="under"')
    + drawRooms((room) => room.floor === 'upper')
    + drawSteps('stairs') + drawWalls(upper) + drawDoors(upper)
};

const label = (text, x, z, name) => {
  const words = text.split(' ');
  const top = z - ((words.length - 1) * LINE) / 2;
  return `<text class="${name}" y="${top}">${words.map((word, index) => `<tspan x="${x}" y="${top + index * LINE}">${word}</tspan>`).join('')}</text>`;
};

const drawLabels = (level) => layout.rooms.filter((room) => floorOf[room.id] === level && LABEL_AT[room.id] !== null).map(({ id, bounds }) => {
  const [x, z] = LABEL_AT[id] ?? [(bounds.x0 + bounds.x1) / 2, (bounds.z0 + bounds.z1) / 2];
  return label(nameOf(id), x, z, id === 'cellar' || id === 'cellarHall' ? 'goal' : '');
}).join('') + (level === 'ground' ? PLACES.map(([id, x, z]) => label(nameOf(id), x, z, '')).join('') : '');

const createFrame = (scaleFor) => {
  const sheet = h('div', { class: 'mapSheet' });
  const arrow = h('div', { class: 'mapArrow', html: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l8 19-8-5-8 5z"/></svg>' });
  const node = h('div', { class: 'mapFrame' }, sheet, arrow);
  let size = null;
  let last = '';
  let spot = null;

  const place = () => {
    if (!size || !spot) return;
    const { width, height, scale } = size;
    const x = (spot.x - yard.x0) * scale;
    const z = (spot.z - yard.z0) * scale;
    const left = Math.round(clamp(x - width / 2, 0, Math.max(0, WIDTH * scale - width)));
    const top = Math.round(clamp(z - height / 2, 0, Math.max(0, HEIGHT * scale - height)));
    const turn = Math.round((-spot.yaw * 60) / Math.PI) * 3;
    const key = `${left}|${top}|${Math.round(x)}|${Math.round(z)}|${turn}`;
    if (key === last) return;
    last = key;
    sheet.style.transform = `translate(${-left}px, ${-top}px)`;
    arrow.style.transform = `translate(${Math.round(x) - left}px, ${Math.round(z) - top}px) rotate(${turn}deg)`;
  };

  new ResizeObserver(([{ contentRect: { width, height } }]) => {
    if (!width) return;
    size = { width, height, scale: scaleFor(width, height) };
    sheet.style.width = `${WIDTH * size.scale}px`;
    sheet.style.height = `${HEIGHT * size.scale}px`;
    last = '';
    place();
  }).observe(node);

  return {
    node,
    draw(content) {
      sheet.innerHTML = `<svg viewBox="${yard.x0} ${yard.z0} ${WIDTH} ${HEIGHT}" aria-hidden="true">${content}</svg>`;
    },
    move(at) {
      spot = at;
      place();
    }
  };
};

export function createMap(ctx) {
  const small = createFrame((width) => width / SMALL_SPAN);
  const large = createFrame((width, height) => Math.max(height / HEIGHT, LARGE_MIN_SCALE));
  const caption = h('span', { class: 'mapName' });
  const title = h('b');
  const key = h('span', { class: 'key', 'data-key': 'map' });
  const button = h('button', { type: 'button', class: 'miniMap', onclick: () => ctx.toggleMap() }, small.node, caption, key);
  const sheet = h('button', { type: 'button', class: 'bigMap', hidden: true, onclick: () => ctx.toggleMap(false) },
    large.node, h('span', { class: 'mapTitle' }, title, h('span', { html: icon('close') })));
  let level = null;
  let room = null;

  const drawLarge = () => {
    if (sheet.hidden || !level) return;
    large.draw(drawings[level]() + drawLabels(level));
    title.textContent = t(`floor.${level}`);
  };

  function update(at) {
    if (!at?.room) return;
    if (room !== at.room) {
      room = at.room;
      caption.textContent = nameOf(room);
      if (level !== floorOf[room]) {
        level = floorOf[room];
        small.draw(drawings[level]());
        drawLarge();
      }
    }
    small.move(at);
    if (!sheet.hidden) large.move(at);
  }

  function toggle(open = sheet.hidden) {
    if (open !== sheet.hidden) return;
    sheet.hidden = !open;
    button.setAttribute('aria-expanded', String(open));
    drawLarge();
  }

  function relabel() {
    button.setAttribute('aria-label', t('button.map'));
    button.title = t('button.map');
    sheet.setAttribute('aria-label', t('menu.close'));
    if (room) caption.textContent = nameOf(room);
    drawLarge();
  }

  return { button, sheet, update, toggle, relabel };
}
