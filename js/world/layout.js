const GROUND = 0;
const UPPER = 3.6;
const CELLAR = -3.2;
const WALL = 0.24;

const box = (x0, z0, x1, z1) => ({ x0, z0, x1, z1 });

const rooms = [
  { id: 'hall', floor: 'ground', y: GROUND, height: 3.4, bounds: box(-5, 6, 5, 12), indoor: true, roof: true },
  { id: 'study', floor: 'ground', y: GROUND, height: 3.4, bounds: box(-14, 6, -5, 12), indoor: true, roof: true },
  { id: 'stairHall', floor: 'ground', y: GROUND, height: 3.4, bounds: box(5, 6, 14, 12), indoor: true, roof: true },
  { id: 'library', floor: 'ground', y: GROUND, height: 3.4, bounds: box(-14, 0, -6, 6), indoor: true, roof: true },
  { id: 'bedroom', floor: 'ground', y: GROUND, height: 3.4, bounds: box(-14, -6, -6, 0), indoor: true, roof: true },
  { id: 'dining', floor: 'ground', y: GROUND, height: 3.4, bounds: box(6, 0, 14, 6), indoor: true, roof: true },
  { id: 'pantry', floor: 'ground', y: GROUND, height: 3.4, bounds: box(6, -6, 14, 0), indoor: true, roof: true },
  { id: 'kitchen', floor: 'ground', y: GROUND, height: 3.4, bounds: box(4, -12, 14, -6), indoor: true, roof: true },
  { id: 'cellarHall', floor: 'ground', y: GROUND, height: 3.4, bounds: box(-4, -12, 4, -6), indoor: true, roof: true },
  { id: 'drumRoom', floor: 'ground', y: GROUND, height: 3.4, bounds: box(-14, -12, -4, -6), indoor: true, roof: true },
  { id: 'courtyard', floor: 'ground', y: GROUND, height: 6, bounds: box(-4, -4, 4, 4), indoor: false, roof: false },
  { id: 'gallery', floor: 'ground', y: GROUND, height: 3.4, bounds: box(-6, -6, 6, 6), indoor: true, roof: true },
  { id: 'verandah', floor: 'ground', y: GROUND, height: 3.2, bounds: box(-14, 12, 14, 15), indoor: false, roof: true },
  { id: 'upperHall', floor: 'upper', y: UPPER, height: 2.6, bounds: box(-5, 6, 5, 12), indoor: true, roof: true },
  { id: 'upperWest', floor: 'upper', y: UPPER, height: 2.6, bounds: box(-14, 6, -5, 12), indoor: true, roof: true },
  { id: 'upperEast', floor: 'upper', y: UPPER, height: 2.6, bounds: box(5, 6, 14, 12), indoor: true, roof: true },
  { id: 'attic', floor: 'upper', y: UPPER, height: 2.6, bounds: box(-14, 0, -6, 6), indoor: true, roof: true, jail: true },
  { id: 'loft', floor: 'upper', y: UPPER, height: 2.6, bounds: box(6, 0, 14, 6), indoor: true, roof: true },
  { id: 'cellarStair', floor: 'cellar', y: CELLAR, height: 6, bounds: box(-1.5, -18, 1.5, -12), indoor: true, roof: true },
  { id: 'cellar', floor: 'cellar', y: CELLAR, height: 3, bounds: box(-6, -26, 6, -18), indoor: true, roof: true },
  { id: 'grainStore', floor: 'ground', y: GROUND, height: 2.6, bounds: box(-26, -18, -22, -14), indoor: true, roof: true, jail: true },
  { id: 'cartShed', floor: 'ground', y: GROUND, height: 3, bounds: box(19, 9, 26, 15), indoor: false, roof: true },
  { id: 'yard', floor: 'ground', y: GROUND, height: 12, bounds: box(-30, -30, 30, 34), indoor: false, roof: false },
];

const wall = (id, axis, at, from, to, y0, y1, kind = 'plaster') => ({ id, axis, at, from, to, y0, y1, thickness: WALL, kind });

const walls = [
  wall('south', 'x', 12, -14, 14, GROUND, UPPER),
  wall('north', 'x', -12, -14, 14, GROUND, UPPER),
  wall('west', 'z', -14, -12, 12, GROUND, UPPER),
  wall('east', 'z', 14, -12, 12, GROUND, UPPER),
  wall('frontInner', 'x', 6, -14, 14, GROUND, UPPER),
  wall('hallWest', 'z', -5, 6, 12, GROUND, UPPER),
  wall('hallEast', 'z', 5, 6, 12, GROUND, UPPER),
  wall('wingWest', 'z', -6, -6, 6, GROUND, UPPER),
  wall('wingEast', 'z', 6, -6, 6, GROUND, UPPER),
  wall('westMid', 'x', 0, -14, -6, GROUND, UPPER),
  wall('eastMid', 'x', 0, 6, 14, GROUND, UPPER),
  wall('backInner', 'x', -6, -14, 14, GROUND, UPPER),
  wall('cellarHallWest', 'z', -4, -12, -6, GROUND, UPPER),
  wall('cellarHallEast', 'z', 4, -12, -6, GROUND, UPPER),
  wall('upperSouth', 'x', 12, -14, 14, UPPER, 6.2),
  wall('upperNorth', 'x', 6, -14, 14, UPPER, 6.2),
  wall('upperWestSide', 'z', -14, 0, 12, UPPER, 6.2),
  wall('upperEastSide', 'z', 14, 0, 12, UPPER, 6.2),
  wall('upperHallWest', 'z', -5, 6, 12, UPPER, 6.2),
  wall('upperHallEast', 'z', 5, 6, 12, UPPER, 6.2),
  wall('atticInner', 'z', -6, 0, 6, UPPER, 6.2),
  wall('atticBack', 'x', 0, -14, -6, UPPER, 6.2),
  wall('loftInner', 'z', 6, 0, 6, UPPER, 6.2),
  wall('loftBack', 'x', 0, 6, 14, UPPER, 6.2),
  wall('stairwellWest', 'z', -1.5, -18, -12, CELLAR, 3, 'stone'),
  wall('stairwellEast', 'z', 1.5, -18, -12, CELLAR, 3, 'stone'),
  wall('stairwellEnd', 'x', -18, -1.5, 1.5, -0.2, 3, 'stone'),
  wall('cellarSouth', 'x', -18, -6, 6, CELLAR, -0.2, 'stone'),
  wall('cellarNorth', 'x', -26, -6, 6, CELLAR, -0.2, 'stone'),
  wall('cellarWest', 'z', -6, -26, -18, CELLAR, -0.2, 'stone'),
  wall('cellarEast', 'z', 6, -26, -18, CELLAR, -0.2, 'stone'),
  wall('grainSouth', 'x', -14, -26, -22, GROUND, 2.6, 'wood'),
  wall('grainNorth', 'x', -18, -26, -22, GROUND, 2.6, 'wood'),
  wall('grainWest', 'z', -26, -18, -14, GROUND, 2.6, 'wood'),
  wall('grainEast', 'z', -22, -18, -14, GROUND, 2.6, 'wood'),
  wall('yardSouth', 'x', 34, -30, 30, GROUND, 2.4, 'boundary'),
  wall('yardNorth', 'x', -30, -30, 30, GROUND, 2.4, 'boundary'),
  wall('yardWest', 'z', -30, -30, 34, GROUND, 2.4, 'boundary'),
  wall('yardEast', 'z', 30, -30, 34, GROUND, 2.4, 'boundary'),
];

const door = (id, wallId, along, width = 1.3, kind = 'carved', extra = {}) => {
  const host = walls.find((w) => w.id === wallId);
  const onX = host.axis === 'x';
  return {
    id,
    wall: wallId,
    axis: host.axis,
    along,
    x: onX ? along : host.at,
    y: host.y0,
    z: onX ? host.at : along,
    width,
    height: 2.3,
    kind,
    open: false,
    locked: false,
    breakable: true,
    ...extra,
  };
};

const arch = { open: true, breakable: false };

const doors = [
  door('front', 'south', 0, 2, 'double'),
  door('hallArch', 'frontInner', 0, 2.4, 'arch', arch),
  door('studyLibrary', 'frontInner', -10),
  door('stairDining', 'frontInner', 9),
  door('hallStudy', 'hallWest', 9),
  door('hallStair', 'hallEast', 8),
  door('library', 'wingWest', 3),
  door('bedroom', 'wingWest', -3),
  door('dining', 'wingEast', 3),
  door('pantry', 'wingEast', -3),
  door('libraryBedroom', 'westMid', -12),
  door('diningPantry', 'eastMid', 12),
  door('bedroomDrum', 'backInner', -9),
  door('cellarArch', 'backInner', 0, 2.4, 'arch', arch),
  door('pantryKitchen', 'backInner', 9),
  door('drumCellar', 'cellarHallWest', -9),
  door('kitchenCellar', 'cellarHallEast', -9),
  door('kitchenBack', 'north', 10, 1.3, 'plank'),
  door('pantrySide', 'east', -3, 1.3, 'plank'),
  door('studySide', 'west', 8, 1.3, 'plank'),
  door('upperWest', 'upperHallWest', 9),
  door('upperEast', 'upperHallEast', 8),
  door('loft', 'upperNorth', 9),
  door('attic', 'upperNorth', -10, 1.3, 'jail', { breakable: false }),
  door('cellar', 'north', 0, 2.6, 'cellar', { locked: true, breakable: false, height: 2.8 }),
  door('cellarFoot', 'cellarSouth', 0, 2.6, 'arch', arch),
  door('grain', 'grainEast', -16, 1.3, 'jail', { locked: true, breakable: false }),
];

const pane = (id, wallId, along, extra = {}) => {
  const host = walls.find((w) => w.id === wallId);
  const onX = host.axis === 'x';
  return {
    id,
    wall: wallId,
    axis: host.axis,
    along,
    x: onX ? along : host.at,
    y: host.y0 + 0.9,
    z: onX ? host.at : along,
    width: 1.3,
    height: 1.4,
    rope: null,
    ...extra,
  };
};

const windows = [
  pane('southWestA', 'south', -11.5),
  pane('southWestB', 'south', -7.5),
  pane('southHallA', 'south', -3),
  pane('southHallB', 'south', 3),
  pane('southEastA', 'south', 7.5),
  pane('drumBack', 'north', -9),
  pane('kitchenBackWindow', 'north', 6),
  pane('drumSide', 'west', -9),
  pane('bedroomSide', 'west', -3),
  pane('librarySide', 'west', 3),
  pane('kitchenSide', 'east', -9),
  pane('diningSide', 'east', 3),
  pane('stairSide', 'east', 8),
  pane('upperSouthWest', 'upperSouth', -9.5),
  pane('upperSouthMid', 'upperSouth', 0),
  pane('upperSouthEast', 'upperSouth', 9.5),
  pane('upperCourt', 'upperNorth', 0),
  pane('atticRope', 'upperWestSide', 3, { rope: 'ropeAttic' }),
  pane('upperWestRope', 'upperWestSide', 10, { rope: 'ropeWest' }),
  pane('loftRope', 'upperEastSide', 3, { rope: 'ropeLoft' }),
];

const ropes = [
  { id: 'ropeAttic', window: 'atticRope', bottom: { x: -14.7, y: 0, z: 3 }, top: { x: -13.2, y: UPPER, z: 3 }, room: 'attic' },
  { id: 'ropeWest', window: 'upperWestRope', bottom: { x: -14.7, y: 0, z: 10 }, top: { x: -13.2, y: UPPER, z: 10 }, room: 'upperWest' },
  { id: 'ropeLoft', window: 'loftRope', bottom: { x: 14.7, y: 0, z: 3 }, top: { x: 13.2, y: UPPER, z: 3 }, room: 'loft' },
];

const floors = [
  { id: 'yard', kind: 'flat', y: GROUND, bounds: box(-30, -30, 30, 34), holes: [box(-1.5, -18, 1.5, -12)] },
  { id: 'upperFront', kind: 'flat', y: UPPER, bounds: box(-14, 6, 14, 12), holes: [box(6.6, 10.2, 12.6, 12)] },
  { id: 'atticFloor', kind: 'flat', y: UPPER, bounds: box(-14, 0, -6, 6), holes: [] },
  { id: 'loftFloor', kind: 'flat', y: UPPER, bounds: box(6, 0, 14, 6), holes: [] },
  { id: 'cellarFloor', kind: 'flat', y: CELLAR, bounds: box(-6, -26, 6, -18), holes: [] },
  { id: 'stairs', kind: 'ramp', axis: 'x', bounds: box(6.6, 10.2, 12.6, 12), start: 12.6, end: 6.6, yStart: GROUND, yEnd: UPPER, steps: 20 },
  { id: 'cellarSteps', kind: 'ramp', axis: 'z', bounds: box(-1.5, -18, 1.5, -12), start: -12.4, end: -18, yStart: GROUND, yEnd: CELLAR, steps: 18 },
];

const prop = (id, type, x, z, w, d, h, y = 0, yaw = 0) => ({ id, type, x, y, z, w, d, h, yaw });

const props = [
  prop('stairPanel', 'stairPanel', 9.3, 10.2, 5.4, 0.12, 3.3),
  prop('stairEnd', 'stairPanel', 6.6, 11.1, 0.12, 1.8, 3.3),
  prop('stairRailSide', 'rail', 9.6, 10.2, 6, 0.12, 0.95, UPPER),
  prop('stairRailEnd', 'rail', 12.6, 11.1, 0.12, 1.8, 0.95, UPPER),
  prop('postNW', 'pillar', -4, -4, 0.34, 0.34, 3.4),
  prop('postN', 'pillar', 0, -4, 0.34, 0.34, 3.4),
  prop('postNE', 'pillar', 4, -4, 0.34, 0.34, 3.4),
  prop('postE', 'pillar', 4, 0, 0.34, 0.34, 3.4),
  prop('postSE', 'pillar', 4, 4, 0.34, 0.34, 3.4),
  prop('postS', 'pillar', 0, 4, 0.34, 0.34, 3.4),
  prop('postSW', 'pillar', -4, 4, 0.34, 0.34, 3.4),
  prop('postW', 'pillar', -4, 0, 0.34, 0.34, 3.4),
  prop('verandah1', 'pillar', -13.7, 14.8, 0.34, 0.34, 3.2),
  prop('verandah2', 'pillar', -9, 14.8, 0.34, 0.34, 3.2),
  prop('verandah3', 'pillar', -4.5, 14.8, 0.34, 0.34, 3.2),
  prop('verandah4', 'pillar', -1.6, 14.8, 0.34, 0.34, 3.2),
  prop('verandah5', 'pillar', 1.6, 14.8, 0.34, 0.34, 3.2),
  prop('verandah6', 'pillar', 4.5, 14.8, 0.34, 0.34, 3.2),
  prop('verandah7', 'pillar', 9, 14.8, 0.34, 0.34, 3.2),
  prop('verandah8', 'pillar', 13.7, 14.8, 0.34, 0.34, 3.2),
  prop('verandahChair', 'armchair', -11.5, 12.8, 0.9, 1.1, 0.9),
  prop('verandahBench', 'bench', 6.5, 12.6, 2, 0.6, 0.5),
  prop('hallTable', 'roundTable', -2.8, 9, 1.2, 1.2, 0.8),
  prop('hallChest', 'chest', 4.3, 10.6, 0.8, 1.5, 0.8),
  prop('hallClock', 'clock', -4.5, 6.5, 0.6, 0.5, 2.2),
  prop('studyDesk', 'desk', -11, 10.4, 1.8, 0.9, 0.8),
  prop('studyShelf', 'bookshelf', -6, 11.5, 1.6, 0.5, 2.2),
  prop('stairCabinet', 'almirah', 13.4, 6.7, 0.9, 0.9, 2.1),
  prop('libraryShelfA', 'bookshelf', -9, 5.55, 2, 0.5, 2.2),
  prop('libraryShelfB', 'bookshelf', -9, 2.6, 2.4, 0.5, 2.2),
  prop('libraryShelfC', 'bookshelf', -13.5, 1.8, 0.5, 2, 2.2),
  prop('bed', 'bed', -12.4, -4.6, 2.2, 1.7, 0.6),
  prop('bedAlmirah', 'almirah', -7, -0.6, 1.4, 0.7, 2.1),
  prop('bedChest', 'chest', -13.4, -1.4, 0.8, 1.4, 0.7),
  prop('diningTable', 'longTable', 10, 3, 3, 1.2, 0.8),
  prop('diningCabinet', 'almirah', 13.4, 0.9, 0.8, 1.3, 2.1),
  prop('pantryShelf', 'potShelf', 9.4, -0.5, 2.4, 0.5, 2),
  prop('pantrySacks', 'riceSacks', 7.2, -5.2, 1.4, 1, 0.9),
  prop('hearth', 'hearth', 8, -11.3, 2.6, 1, 0.9),
  prop('kitchenTable', 'workTable', 11, -8.6, 1.6, 1, 0.8),
  prop('kitchenPots', 'clayPots', 5, -6.8, 1.4, 0.9, 0.9),
  prop('grindstone', 'grindstone', 13.2, -11.2, 0.9, 0.9, 0.6),
  prop('drumStand', 'drumStand', -8, -11.2, 2.4, 0.8, 1.2),
  prop('maskRack', 'maskRack', -13.5, -7, 0.5, 1.6, 2),
  prop('drumChest', 'chest', -4.7, -11.2, 0.8, 1.2, 0.8),
  prop('cellarUrnW', 'urn', -3.2, -11.3, 0.8, 0.8, 1.2),
  prop('cellarUrnE', 'urn', 3.2, -11.3, 0.8, 0.8, 1.2),
  prop('upperTrunks', 'trunks', -3.8, 11.2, 1.6, 0.9, 0.9, UPPER),
  prop('upperCradle', 'cradle', 3, 11, 1.2, 0.8, 0.9, UPPER),
  prop('upperBed', 'bed', -7, 10.8, 2, 1.6, 0.6, UPPER),
  prop('upperAlmirah', 'almirah', -5.6, 6.6, 0.8, 0.8, 2, UPPER),
  prop('upperMirror', 'mirror', 13.5, 7, 0.4, 1.2, 1.9, UPPER),
  prop('atticTrunks', 'trunks', -7, 1, 1.5, 1.2, 1, UPPER),
  prop('atticBeams', 'timber', -11, 0.6, 2.6, 0.7, 0.6, UPPER),
  prop('loftSacks', 'riceSacks', 7, 1, 1.4, 1.2, 0.9, UPPER),
  prop('loftBaskets', 'baskets', 10.6, 0.7, 1.6, 0.8, 0.8, UPPER),
  prop('cellarPillarA', 'stonePillar', -2.8, -20.5, 0.7, 0.7, 3, CELLAR),
  prop('cellarPillarB', 'stonePillar', 2.8, -20.5, 0.7, 0.7, 3, CELLAR),
  prop('cellarPillarC', 'stonePillar', -2.8, -23.6, 0.7, 0.7, 3, CELLAR),
  prop('cellarPillarD', 'stonePillar', 2.8, -23.6, 0.7, 0.7, 3, CELLAR),
  prop('cellarChest', 'treasureChest', 0, -25.3, 1.6, 0.8, 0.9, CELLAR),
  prop('cart', 'bullockCart', 22.5, 12, 3.4, 1.8, 1.6),
  prop('shedPostA', 'pillar', 19.2, 9.2, 0.26, 0.26, 3),
  prop('shedPostB', 'pillar', 25.8, 9.2, 0.26, 0.26, 3),
  prop('shedPostC', 'pillar', 19.2, 14.8, 0.26, 0.26, 3),
  prop('shedPostD', 'pillar', 25.8, 14.8, 0.26, 0.26, 3),
  prop('woodPile', 'woodPile', 17, -14, 2.2, 1, 1.1),
  prop('waterJars', 'clayPots', 17.6, -4, 1.4, 0.8, 0.8),
  prop('haystack', 'haystack', -20, 6, 2.6, 2.6, 2),
  prop('brokenWall', 'ruin', -19, 21, 4, 0.6, 1.3),
];

const spot = (id, x, y, z) => ({ id, x, y, z });

const lamp = (id, room, x, y, z) => ({ id, room, x, y, z });

const lamps = [
  lamp('lampHall', 'hall', -4.6, 1.5, 7.8),
  lamp('lampStudy', 'study', -13.6, 1.5, 10.6),
  lamp('lampStairHall', 'stairHall', 5.4, 1.5, 9.4),
  lamp('lampLibrary', 'library', -6.4, 1.5, 1.2),
  lamp('lampBedroom', 'bedroom', -6.4, 1.5, -5),
  lamp('lampDining', 'dining', 6.4, 1.5, 1.2),
  lamp('lampPantry', 'pantry', 13.6, 1.5, -5),
  lamp('lampKitchen', 'kitchen', 4.4, 1.5, -11),
  lamp('lampCellarHall', 'cellarHall', -3.6, 1.5, -7),
  lamp('lampDrumRoom', 'drumRoom', -13.6, 1.5, -10.6),
  lamp('lampGallery', 'gallery', -5.6, 1.5, 0),
  lamp('lampVerandah', 'verandah', 2, 1.5, 12.4),
  lamp('lampUpperHall', 'upperHall', 4.6, 5.1, 9.6),
  lamp('lampUpperWest', 'upperWest', -5.4, 5.1, 10),
  lamp('lampUpperEast', 'upperEast', 5.4, 5.1, 9.6),
  lamp('lampLoft', 'loft', 6.4, 5.1, 4.6),
];

const maskSpots = [
  spot('mHallTable', -2.8, 0.85, 9),
  spot('mHallChest', 4.3, 0.85, 10.6),
  spot('mStudyDesk', -11, 0.85, 10.4),
  spot('mStudyFloor', -13.4, 0.05, 6.7),
  spot('mStairUnder', 6, 0.05, 11.4),
  spot('mLibraryCorner', -13.3, 0.05, 5.3),
  spot('mLibraryBack', -8, 0.05, 1),
  spot('mBed', -12.4, 0.65, -4.6),
  spot('mBedChest', -13.4, 0.75, -1.4),
  spot('mDiningTable', 10.6, 0.85, 3),
  spot('mDiningCorner', 13.3, 0.05, 5.3),
  spot('mPantrySacks', 7.2, 0.95, -5.2),
  spot('mPantryCorner', 7, 0.05, -1),
  spot('mKitchenTable', 11, 0.85, -8.6),
  spot('mKitchenPots', 6.4, 0.05, -6.8),
  spot('mDrumChest', -4.7, 0.85, -11.2),
  spot('mDrumCorner', -11.5, 0.05, -11.3),
  spot('mVerandahBench', 6.5, 0.55, 12.6),
  spot('mVerandahWest', -13, 0.05, 14),
  spot('mUpperTrunks', -3.8, 4.55, 11.2),
  spot('mUpperBed', -7, 4.25, 10.8),
  spot('mUpperEastCorner', 13.2, 3.65, 11.2),
  spot('mLoftSacks', 7, 4.55, 1),
  spot('mLoftCorner', 13.2, 3.65, 5.2),
  spot('mWell', 21.6, 0.05, -6),
  spot('mWoodPile', 17, 0.05, -12.9),
  spot('mShed', 24.8, 0.05, 13.8),
  spot('mHaystack', -20, 0.05, 8),
  spot('mRuin', -19, 0.05, 22),
  spot('mGrainSide', -24, 0.05, -12.8),
];

const throwSpots = [
  { ...spot('tPotKitchenA', 5.6, 0.05, -8), type: 'pot' },
  { ...spot('tPotKitchenB', 12.6, 0.05, -7), type: 'pot' },
  { ...spot('tPotPantry', 8.2, 0.05, -1.4), type: 'pot' },
  { ...spot('tPotDining', 7, 0.05, 5.2), type: 'pot' },
  { ...spot('tPotDrum', -5.2, 0.05, -7), type: 'pot' },
  { ...spot('tPotHall', 3.8, 0.05, 6.8), type: 'pot' },
  { ...spot('tPotUpper', 1.4, 3.65, 11.2), type: 'pot' },
  { ...spot('tPotLoft', 9, 3.65, 5), type: 'pot' },
  { ...spot('tPotGallery', 5.2, 0.05, 5.2), type: 'pot' },
  { ...spot('tCoconutCourt', -2.6, 0.05, -2.6), type: 'coconut' },
  { ...spot('tCoconutFront', 7, 0.05, 18), type: 'coconut' },
  { ...spot('tCoconutWest', -17, 0.05, 1), type: 'coconut' },
  { ...spot('tCoconutEast', 17, 0.05, 5), type: 'coconut' },
  { ...spot('tCoconutBack', 6, 0.05, -15), type: 'coconut' },
  { ...spot('tCoconutBell', -4, 0.05, 23), type: 'coconut' },
  { ...spot('tCoconutBedroom', -8, 0.05, -4.8), type: 'coconut' },
  { ...spot('tCoconutStudy', -7, 0.05, 7), type: 'coconut' },
  { ...spot('tPotCellarA', -5, -3.15, -19), type: 'pot' },
  { ...spot('tPotCellarB', 5, -3.15, -19), type: 'pot' },
  { ...spot('tPotCellarC', -5, -3.15, -25), type: 'pot' },
  { ...spot('tPotCellarD', 5, -3.15, -25), type: 'pot' },
];

const spawns = [
  { x: -2.5, y: 0, z: 27, yaw: 0 },
  { x: 0, y: 0, z: 28, yaw: 0 },
  { x: 2.5, y: 0, z: 27, yaw: 0 },
  { x: -2.5, y: 0, z: 30, yaw: 0 },
  { x: 0, y: 0, z: 31, yaw: 0 },
  { x: 2.5, y: 0, z: 30, yaw: 0 },
  { x: -5, y: 0, z: 28.5, yaw: 0 },
  { x: 5, y: 0, z: 28.5, yaw: 0 },
];

const cellarDoor = {
  door: 'cellar',
  x: 0,
  y: 0,
  z: -12,
  faces: { x: 0, z: 1 },
  slots: [
    { mask: 'naga', x: -2.1, y: 2.05, z: -11.8 },
    { mask: 'gurulu', x: -2.1, y: 1.15, z: -11.8 },
    { mask: 'mayura', x: -0.62, y: 1.65, z: -11.8 },
    { mask: 'gini', x: 0.62, y: 1.65, z: -11.8 },
    { mask: 'maru', x: 2.1, y: 2.05, z: -11.8 },
    { mask: 'ratnakuta', x: 2.1, y: 1.15, z: -11.8 },
  ],
};

const well = { x: 20, y: 0, z: -6, radius: 1.1, height: 0.9, exits: [{ x: 18, y: 0, z: -7.6 }, { x: 20, y: 0, z: -8.2 }, { x: 22, y: 0, z: -7.6 }] };

const bell = { x: 4.2, y: 0, z: 21, radius: 0.35, height: 3 };

const attic = {
  room: 'attic',
  door: 'attic',
  spots: [
    { x: -12.4, y: UPPER, z: 4.4 },
    { x: -9, y: UPPER, z: 2.6 },
    { x: -12.4, y: UPPER, z: 2.2 },
    { x: -7.6, y: UPPER, z: 4.6 },
    { x: -10.4, y: UPPER, z: 3.6 },
    { x: -10.6, y: UPPER, z: 5 },
  ],
  release: { x: -10, y: UPPER, z: 7.2 },
};

const grainStore = {
  room: 'grainStore',
  door: 'grain',
  spot: { x: -24, y: 0, z: -16 },
  release: { x: -20.8, y: 0, z: -16 },
};

const tree = (id, type, x, z, radius, height, lean = 0) => ({ id, type, x, y: 0, z, radius, height, lean });

const trees = [
  tree('coconut1', 'coconut', 8.5, 19, 0.28, 11, 0.12),
  tree('coconut2', 'coconut', -9, 25, 0.28, 12, -0.1),
  tree('coconut3', 'coconut', 16.5, 26, 0.28, 10, 0.15),
  tree('coconut4', 'coconut', -18, -1, 0.28, 12, 0.1),
  tree('coconut5', 'coconut', 18, 3, 0.28, 11, -0.14),
  tree('coconut6', 'coconut', 9, -17, 0.28, 12, 0.08),
  tree('coconut7', 'coconut', -13, -22, 0.28, 11, -0.12),
  tree('coconut8', 'coconut', 25, -20, 0.28, 12, 0.1),
  tree('coconut9', 'coconut', -26, 14, 0.28, 10, 0.16),
  tree('mango1', 'mango', -17, 15, 0.55, 8),
  tree('mango2', 'mango', 24, 21, 0.6, 9),
  tree('mango3', 'mango', -18, -9, 0.55, 8),
  tree('mango4', 'mango', 13, -23, 0.6, 9),
  tree('mango5', 'mango', -24, 29, 0.55, 8),
];

export const layout = {
  version: 1,
  levels: { ground: GROUND, upper: UPPER, cellar: CELLAR },
  rooms,
  walls,
  doors,
  windows,
  ropes,
  floors,
  props,
  lamps,
  maskSpots,
  throwSpots,
  spawns,
  cellarDoor,
  well,
  bell,
  attic,
  grainStore,
  trees,
};

export default layout;
