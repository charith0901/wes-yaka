var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// ../js/config.js
var config = {
  room: {
    prefix: "wes-yaka-v1-",
    codeLength: 5,
    codeLetters: "ABCDEFGHJKMNPQRSTUVWXYZ23456789",
    connectSeconds: 15,
    silenceSeconds: 20,
    loadingSeconds: 75
  },
  gameServer: {
    url: "./",
    sendMs: 100
  },
  peerServer: {
    host: "0.peerjs.com",
    port: 443,
    path: "/",
    secure: true
  },
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun.cloudflare.com:3478" },
    {
      urls: ["turn:eu-0.turn.peerjs.com:3478", "turn:us-0.turn.peerjs.com:3478"],
      username: "peerjs",
      credential: "peerjsp"
    }
  ]
};

// ../js/core/rules.js
var MASKS = ["naga", "gurulu", "mayura", "gini", "maru", "ratnakuta"];
var ROLES = ["adura", "madinna", "drummer", "fisher", "tuk", "achchi"];
var YAKA_TYPES = ["mahasona", "riri", "mohini"];
var CHATS = ["come", "foundMask", "run", "thatIsYaka", "notMe", "saveMe"];
var roleSeats = /* @__PURE__ */ __name((count) => Math.ceil(count / ROLES.length), "roleSeats");
var withLooks = /* @__PURE__ */ __name((players) => {
  const worn = /* @__PURE__ */ new Map();
  return players.map((p) => {
    const look = worn.get(p.role) || 0;
    worn.set(p.role, look + 1);
    return { ...p, look };
  });
}, "withLooks");
var RULES = {
  minPlayers: 4,
  maxPlayers: 8,
  matchSeconds: 720,
  escapeSeconds: 75,
  changeSeconds: 1.5,
  hitsToBeat: 3,
  wellSeconds: 20,
  lampSeconds: 40,
  lampRestSeconds: 25,
  lampRelightSeconds: 1.5,
  incenseMemory: 30,
  incenseRange: 12,
  voteSeconds: 20,
  storeSeconds: 45,
  freeHoldSeconds: 2,
  cellarHoldSeconds: { 4: 5, 5: 5, 6: 8, 7: 9, 8: 9 },
  carry: 2,
  carryTuk: 3,
  villagerSpeed: 3.9,
  fireflySpeed: 5,
  yakaSpeed: { mahasona: 4.2, riri: 4.35, mohini: 4.45 },
  reach: 2,
  catchReach: 1.75,
  catchPause: { 4: 3.6, 5: 2.7, 6: 1.9, 7: 1, 8: 0.8 },
  crowd: { 7: { speed: 1.01 }, 8: { speed: 1.03 } },
  rage: {
    speed: { 4: 1.25, 5: 1.25, 6: 1.25, 7: 1.3, 8: 1.35 },
    catchPause: 0.35,
    hits: { 4: 5, 5: 7, 6: 9, 7: 12, 8: 14 }
  },
  hitGap: 0.5,
  propRespawn: 35,
  footprintSeconds: 20,
  footprintGap: 0.75,
  drum: { seconds: 6, cooldown: 22, range: 9, boost: 1.25 },
  net: { cooldown: 16, speed: 13, lift: 2.2, radius: 0.95, slow: 0.45, seconds: 4 },
  chilli: { cooldown: 18, speed: 10, lift: 1.6, radius: 1.1, seconds: 2.6 },
  thrown: { speed: 15, lift: 2.4, radius: 0.62, slow: 0.4, seconds: 1.3 },
  incense: { cooldown: 14 },
  charge: { cooldown: 9, speed: 12.5, distance: 9 },
  phase: { cooldown: 5, seconds: 0.55, reach: 2.4 },
  torch: { reach: 10, cone: 0.84 },
  sight: { far: 45, dark: 11, still: 5, stillAfter: 1, blind: 2.5 },
  blindSeconds: 5,
  flicker: { cooldown: 26, range: 14, seconds: 1.2, jam: 4 },
  smoke: { cooldown: 24, radius: 3, seconds: 7, sight: 1.6 },
  climbSeconds: 2.2,
  quote: { first: 14, every: 16, spread: 12, range: 16 }
};
var HIDING = { upstairs: [0.6, 0.9], inside: 0.65, yard: 0.3, openRange: 12, chimeRange: 16 };

// ../js/world/layout.js
var GROUND = 0;
var UPPER = 3.6;
var CELLAR = -3.2;
var WALL = 0.24;
var box = /* @__PURE__ */ __name((x0, z0, x1, z1) => ({ x0, z0, x1, z1 }), "box");
var rooms = [
  { id: "hall", floor: "ground", y: GROUND, height: 3.4, bounds: box(-5, 6, 5, 12), indoor: true, roof: true },
  { id: "study", floor: "ground", y: GROUND, height: 3.4, bounds: box(-14, 6, -5, 12), indoor: true, roof: true },
  { id: "stairHall", floor: "ground", y: GROUND, height: 3.4, bounds: box(5, 6, 14, 12), indoor: true, roof: true },
  { id: "library", floor: "ground", y: GROUND, height: 3.4, bounds: box(-14, 0, -6, 6), indoor: true, roof: true },
  { id: "bedroom", floor: "ground", y: GROUND, height: 3.4, bounds: box(-14, -6, -6, 0), indoor: true, roof: true },
  { id: "dining", floor: "ground", y: GROUND, height: 3.4, bounds: box(6, 0, 14, 6), indoor: true, roof: true },
  { id: "pantry", floor: "ground", y: GROUND, height: 3.4, bounds: box(6, -6, 14, 0), indoor: true, roof: true },
  { id: "kitchen", floor: "ground", y: GROUND, height: 3.4, bounds: box(4, -12, 14, -6), indoor: true, roof: true },
  { id: "cellarHall", floor: "ground", y: GROUND, height: 3.4, bounds: box(-4, -12, 4, -6), indoor: true, roof: true },
  { id: "drumRoom", floor: "ground", y: GROUND, height: 3.4, bounds: box(-14, -12, -4, -6), indoor: true, roof: true },
  { id: "courtyard", floor: "ground", y: GROUND, height: 6, bounds: box(-4, -4, 4, 4), indoor: false, roof: false },
  { id: "gallery", floor: "ground", y: GROUND, height: 3.4, bounds: box(-6, -6, 6, 6), indoor: true, roof: true },
  { id: "verandah", floor: "ground", y: GROUND, height: 3.2, bounds: box(-14, 12, 14, 15), indoor: false, roof: true },
  { id: "upperHall", floor: "upper", y: UPPER, height: 2.6, bounds: box(-5, 6, 5, 12), indoor: true, roof: true },
  { id: "upperWest", floor: "upper", y: UPPER, height: 2.6, bounds: box(-14, 6, -5, 12), indoor: true, roof: true },
  { id: "upperEast", floor: "upper", y: UPPER, height: 2.6, bounds: box(5, 6, 14, 12), indoor: true, roof: true },
  { id: "attic", floor: "upper", y: UPPER, height: 2.6, bounds: box(-14, 0, -6, 6), indoor: true, roof: true, jail: true },
  { id: "loft", floor: "upper", y: UPPER, height: 2.6, bounds: box(6, 0, 14, 6), indoor: true, roof: true },
  { id: "cellarStair", floor: "cellar", y: CELLAR, height: 6, bounds: box(-1.5, -18, 1.5, -12), indoor: true, roof: true },
  { id: "cellar", floor: "cellar", y: CELLAR, height: 3, bounds: box(-6, -26, 6, -18), indoor: true, roof: true },
  { id: "grainStore", floor: "ground", y: GROUND, height: 2.6, bounds: box(-26, -18, -22, -14), indoor: true, roof: true, jail: true },
  { id: "cartShed", floor: "ground", y: GROUND, height: 3, bounds: box(19, 9, 26, 15), indoor: false, roof: true },
  { id: "yard", floor: "ground", y: GROUND, height: 12, bounds: box(-30, -30, 30, 34), indoor: false, roof: false }
];
var wall = /* @__PURE__ */ __name((id, axis, at, from, to, y0, y1, kind = "plaster") => ({ id, axis, at, from, to, y0, y1, thickness: WALL, kind }), "wall");
var walls = [
  wall("south", "x", 12, -14, 14, GROUND, UPPER),
  wall("north", "x", -12, -14, 14, GROUND, UPPER),
  wall("west", "z", -14, -12, 12, GROUND, UPPER),
  wall("east", "z", 14, -12, 12, GROUND, UPPER),
  wall("frontInner", "x", 6, -14, 14, GROUND, UPPER),
  wall("hallWest", "z", -5, 6, 12, GROUND, UPPER),
  wall("hallEast", "z", 5, 6, 12, GROUND, UPPER),
  wall("wingWest", "z", -6, -6, 6, GROUND, UPPER),
  wall("wingEast", "z", 6, -6, 6, GROUND, UPPER),
  wall("westMid", "x", 0, -14, -6, GROUND, UPPER),
  wall("eastMid", "x", 0, 6, 14, GROUND, UPPER),
  wall("backInner", "x", -6, -14, 14, GROUND, UPPER),
  wall("cellarHallWest", "z", -4, -12, -6, GROUND, UPPER),
  wall("cellarHallEast", "z", 4, -12, -6, GROUND, UPPER),
  wall("upperSouth", "x", 12, -14, 14, UPPER, 6.2),
  wall("upperNorth", "x", 6, -14, 14, UPPER, 6.2),
  wall("upperWestSide", "z", -14, 0, 12, UPPER, 6.2),
  wall("upperEastSide", "z", 14, 0, 12, UPPER, 6.2),
  wall("upperHallWest", "z", -5, 6, 12, UPPER, 6.2),
  wall("upperHallEast", "z", 5, 6, 12, UPPER, 6.2),
  wall("atticInner", "z", -6, 0, 6, UPPER, 6.2),
  wall("atticBack", "x", 0, -14, -6, UPPER, 6.2),
  wall("loftInner", "z", 6, 0, 6, UPPER, 6.2),
  wall("loftBack", "x", 0, 6, 14, UPPER, 6.2),
  wall("stairwellWest", "z", -1.5, -18, -12, CELLAR, 3, "stone"),
  wall("stairwellEast", "z", 1.5, -18, -12, CELLAR, 3, "stone"),
  wall("stairwellEnd", "x", -18, -1.5, 1.5, -0.2, 3, "stone"),
  wall("cellarSouth", "x", -18, -6, 6, CELLAR, -0.2, "stone"),
  wall("cellarNorth", "x", -26, -6, 6, CELLAR, -0.2, "stone"),
  wall("cellarWest", "z", -6, -26, -18, CELLAR, -0.2, "stone"),
  wall("cellarEast", "z", 6, -26, -18, CELLAR, -0.2, "stone"),
  wall("grainSouth", "x", -14, -26, -22, GROUND, 2.6, "wood"),
  wall("grainNorth", "x", -18, -26, -22, GROUND, 2.6, "wood"),
  wall("grainWest", "z", -26, -18, -14, GROUND, 2.6, "wood"),
  wall("grainEast", "z", -22, -18, -14, GROUND, 2.6, "wood"),
  wall("yardSouth", "x", 34, -30, 30, GROUND, 2.4, "boundary"),
  wall("yardNorth", "x", -30, -30, 30, GROUND, 2.4, "boundary"),
  wall("yardWest", "z", -30, -30, 34, GROUND, 2.4, "boundary"),
  wall("yardEast", "z", 30, -30, 34, GROUND, 2.4, "boundary")
];
var door = /* @__PURE__ */ __name((id, wallId, along, width = 1.3, kind = "carved", extra = {}) => {
  const host = walls.find((w) => w.id === wallId);
  const onX = host.axis === "x";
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
    ...extra
  };
}, "door");
var arch = { open: true, breakable: false };
var doors = [
  door("front", "south", 0, 2, "double"),
  door("hallArch", "frontInner", 0, 2.4, "arch", arch),
  door("studyLibrary", "frontInner", -10),
  door("stairDining", "frontInner", 9),
  door("hallStudy", "hallWest", 9),
  door("hallStair", "hallEast", 8),
  door("library", "wingWest", 3),
  door("bedroom", "wingWest", -3),
  door("dining", "wingEast", 3),
  door("pantry", "wingEast", -3),
  door("libraryBedroom", "westMid", -12),
  door("diningPantry", "eastMid", 12),
  door("bedroomDrum", "backInner", -9),
  door("cellarArch", "backInner", 0, 2.4, "arch", arch),
  door("pantryKitchen", "backInner", 9),
  door("drumCellar", "cellarHallWest", -9),
  door("kitchenCellar", "cellarHallEast", -9),
  door("kitchenBack", "north", 10, 1.3, "plank"),
  door("pantrySide", "east", -3, 1.3, "plank"),
  door("studySide", "west", 8, 1.3, "plank"),
  door("upperWest", "upperHallWest", 9),
  door("upperEast", "upperHallEast", 8),
  door("loft", "upperNorth", 9),
  door("attic", "upperNorth", -10, 1.3, "jail", { breakable: false }),
  door("cellar", "north", 0, 2.6, "cellar", { locked: true, breakable: false, height: 2.8 }),
  door("cellarFoot", "cellarSouth", 0, 2.6, "arch", arch),
  door("grain", "grainEast", -16, 1.3, "jail", { locked: true, breakable: false })
];
var pane = /* @__PURE__ */ __name((id, wallId, along, extra = {}) => {
  const host = walls.find((w) => w.id === wallId);
  const onX = host.axis === "x";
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
    ...extra
  };
}, "pane");
var windows = [
  pane("southWestA", "south", -11.5),
  pane("southWestB", "south", -7.5),
  pane("southHallA", "south", -3),
  pane("southHallB", "south", 3),
  pane("southEastA", "south", 7.5),
  pane("drumBack", "north", -9),
  pane("kitchenBackWindow", "north", 6),
  pane("drumSide", "west", -9),
  pane("bedroomSide", "west", -3),
  pane("librarySide", "west", 3),
  pane("kitchenSide", "east", -9),
  pane("diningSide", "east", 3),
  pane("stairSide", "east", 8),
  pane("upperSouthWest", "upperSouth", -9.5),
  pane("upperSouthMid", "upperSouth", 0),
  pane("upperSouthEast", "upperSouth", 9.5),
  pane("upperCourt", "upperNorth", 0),
  pane("atticRope", "upperWestSide", 3, { rope: "ropeAttic" }),
  pane("upperWestRope", "upperWestSide", 10, { rope: "ropeWest" }),
  pane("loftRope", "upperEastSide", 3, { rope: "ropeLoft" })
];
var ropes = [
  { id: "ropeAttic", window: "atticRope", bottom: { x: -14.7, y: 0, z: 3 }, top: { x: -13.2, y: UPPER, z: 3 }, room: "attic" },
  { id: "ropeWest", window: "upperWestRope", bottom: { x: -14.7, y: 0, z: 10 }, top: { x: -13.2, y: UPPER, z: 10 }, room: "upperWest" },
  { id: "ropeLoft", window: "loftRope", bottom: { x: 14.7, y: 0, z: 3 }, top: { x: 13.2, y: UPPER, z: 3 }, room: "loft" }
];
var floors = [
  { id: "yard", kind: "flat", y: GROUND, bounds: box(-30, -30, 30, 34), holes: [box(-1.5, -18, 1.5, -12)] },
  { id: "upperFront", kind: "flat", y: UPPER, bounds: box(-14, 6, 14, 12), holes: [box(6.6, 10.2, 12.6, 12)] },
  { id: "atticFloor", kind: "flat", y: UPPER, bounds: box(-14, 0, -6, 6), holes: [] },
  { id: "loftFloor", kind: "flat", y: UPPER, bounds: box(6, 0, 14, 6), holes: [] },
  { id: "cellarFloor", kind: "flat", y: CELLAR, bounds: box(-6, -26, 6, -18), holes: [] },
  { id: "stairs", kind: "ramp", axis: "x", bounds: box(6.6, 10.2, 12.6, 12), start: 12.6, end: 6.6, yStart: GROUND, yEnd: UPPER, steps: 20 },
  { id: "cellarSteps", kind: "ramp", axis: "z", bounds: box(-1.5, -18, 1.5, -12), start: -12.4, end: -18, yStart: GROUND, yEnd: CELLAR, steps: 18 }
];
var prop = /* @__PURE__ */ __name((id, type, x, z, w, d, h, y = 0, yaw = 0) => ({ id, type, x, y, z, w, d, h, yaw }), "prop");
var props = [
  prop("stairPanel", "stairPanel", 9.3, 10.2, 5.4, 0.12, 3.3),
  prop("stairEnd", "stairPanel", 6.6, 11.1, 0.12, 1.8, 3.3),
  prop("stairRailSide", "rail", 9.6, 10.2, 6, 0.12, 0.95, UPPER),
  prop("stairRailEnd", "rail", 12.6, 11.1, 0.12, 1.8, 0.95, UPPER),
  prop("postNW", "pillar", -4, -4, 0.34, 0.34, 3.4),
  prop("postN", "pillar", 0, -4, 0.34, 0.34, 3.4),
  prop("postNE", "pillar", 4, -4, 0.34, 0.34, 3.4),
  prop("postE", "pillar", 4, 0, 0.34, 0.34, 3.4),
  prop("postSE", "pillar", 4, 4, 0.34, 0.34, 3.4),
  prop("postS", "pillar", 0, 4, 0.34, 0.34, 3.4),
  prop("postSW", "pillar", -4, 4, 0.34, 0.34, 3.4),
  prop("postW", "pillar", -4, 0, 0.34, 0.34, 3.4),
  prop("verandah1", "pillar", -13.7, 14.8, 0.34, 0.34, 3.2),
  prop("verandah2", "pillar", -9, 14.8, 0.34, 0.34, 3.2),
  prop("verandah3", "pillar", -4.5, 14.8, 0.34, 0.34, 3.2),
  prop("verandah4", "pillar", -1.6, 14.8, 0.34, 0.34, 3.2),
  prop("verandah5", "pillar", 1.6, 14.8, 0.34, 0.34, 3.2),
  prop("verandah6", "pillar", 4.5, 14.8, 0.34, 0.34, 3.2),
  prop("verandah7", "pillar", 9, 14.8, 0.34, 0.34, 3.2),
  prop("verandah8", "pillar", 13.7, 14.8, 0.34, 0.34, 3.2),
  prop("verandahChair", "armchair", -11.5, 12.8, 0.9, 1.1, 0.9),
  prop("verandahBench", "bench", 6.5, 12.6, 2, 0.6, 0.5),
  prop("hallTable", "roundTable", -2.8, 9, 1.2, 1.2, 0.8),
  prop("hallChest", "chest", 4.3, 10.6, 0.8, 1.5, 0.8),
  prop("hallClock", "clock", -4.5, 6.5, 0.6, 0.5, 2.2),
  prop("studyDesk", "desk", -11, 10.4, 1.8, 0.9, 0.8),
  prop("studyShelf", "bookshelf", -6, 11.5, 1.6, 0.5, 2.2),
  prop("stairCabinet", "almirah", 13.4, 6.7, 0.9, 0.9, 2.1),
  prop("libraryShelfA", "bookshelf", -9, 5.55, 2, 0.5, 2.2),
  prop("libraryShelfB", "bookshelf", -9, 2.6, 2.4, 0.5, 2.2),
  prop("libraryShelfC", "bookshelf", -13.5, 1.8, 0.5, 2, 2.2),
  prop("bed", "bed", -12.4, -4.6, 2.2, 1.7, 0.6),
  prop("bedAlmirah", "almirah", -7, -0.6, 1.4, 0.7, 2.1),
  prop("bedChest", "chest", -13.4, -1.4, 0.8, 1.4, 0.7),
  prop("diningTable", "longTable", 10, 3, 3, 1.2, 0.8),
  prop("diningCabinet", "almirah", 13.4, 0.9, 0.8, 1.3, 2.1),
  prop("pantryShelf", "potShelf", 9.4, -0.5, 2.4, 0.5, 2),
  prop("pantrySacks", "riceSacks", 7.2, -5.2, 1.4, 1, 0.9),
  prop("hearth", "hearth", 8, -11.3, 2.6, 1, 0.9),
  prop("kitchenTable", "workTable", 11, -8.6, 1.6, 1, 0.8),
  prop("kitchenPots", "clayPots", 5, -6.8, 1.4, 0.9, 0.9),
  prop("washstand", "washstand", 13.5, -8.8, 0.7, 1.3, 0.85),
  prop("grindstone", "grindstone", 13.2, -11.2, 0.9, 0.9, 0.6),
  prop("drumStand", "drumStand", -8, -11.2, 2.4, 0.8, 1.2),
  prop("maskRack", "maskRack", -13.5, -7, 0.5, 1.6, 2),
  prop("drumChest", "chest", -4.7, -11.2, 0.8, 1.2, 0.8),
  prop("cellarUrnW", "urn", -3.2, -11.3, 0.8, 0.8, 1.2),
  prop("cellarUrnE", "urn", 3.2, -11.3, 0.8, 0.8, 1.2),
  prop("upperTrunks", "trunks", -3.8, 11.2, 1.6, 0.9, 0.9, UPPER),
  prop("upperCradle", "cradle", 3, 11, 1.2, 0.8, 0.9, UPPER),
  prop("upperBed", "bed", -7, 10.8, 2, 1.6, 0.6, UPPER),
  prop("upperAlmirah", "almirah", -5.6, 6.6, 0.8, 0.8, 2, UPPER),
  prop("hallDresser", "dresser", -3, 6.47, 1.3, 0.6, 0.95, UPPER),
  prop("hallTrunk", "chest", 3.2, 6.55, 1.3, 0.75, 0.75, UPPER),
  prop("westChest", "chest", -13.4, 7, 0.75, 1.3, 0.75, UPPER),
  prop("westDresser", "dresser", -12, 11.53, 1.3, 0.6, 0.95, UPPER),
  prop("eastDresser", "dresser", 13.53, 8.7, 0.6, 1.3, 0.95, UPPER),
  prop("eastAlmirah", "almirah", 6.6, 6.5, 1.2, 0.7, 2, UPPER),
  prop("loftAlmirah", "almirah", 13.48, 0.95, 0.75, 1.3, 2, UPPER),
  prop("loftChest", "chest", 11.8, 5.47, 1.3, 0.75, 0.75, UPPER),
  prop("upperMirror", "mirror", 13.5, 7, 0.4, 1.2, 1.9, UPPER),
  prop("atticTrunks", "trunks", -7, 1, 1.5, 1.2, 1, UPPER),
  prop("atticBeams", "timber", -11, 0.6, 2.6, 0.7, 0.6, UPPER),
  prop("loftSacks", "riceSacks", 7, 1, 1.4, 1.2, 0.9, UPPER),
  prop("loftBaskets", "baskets", 10.6, 0.7, 1.6, 0.8, 0.8, UPPER),
  prop("cellarPillarA", "stonePillar", -2.8, -20.5, 0.7, 0.7, 3, CELLAR),
  prop("cellarPillarB", "stonePillar", 2.8, -20.5, 0.7, 0.7, 3, CELLAR),
  prop("cellarPillarC", "stonePillar", -2.8, -23.6, 0.7, 0.7, 3, CELLAR),
  prop("cellarPillarD", "stonePillar", 2.8, -23.6, 0.7, 0.7, 3, CELLAR),
  prop("cellarChest", "treasureChest", 0, -25.3, 1.6, 0.8, 0.9, CELLAR),
  prop("cart", "bullockCart", 22.5, 12, 3.4, 1.8, 1.6),
  prop("shedPostA", "pillar", 19.2, 9.2, 0.26, 0.26, 3),
  prop("shedPostB", "pillar", 25.8, 9.2, 0.26, 0.26, 3),
  prop("shedPostC", "pillar", 19.2, 14.8, 0.26, 0.26, 3),
  prop("shedPostD", "pillar", 25.8, 14.8, 0.26, 0.26, 3),
  prop("woodPile", "woodPile", 17, -14, 2.2, 1, 1.1),
  prop("waterJars", "clayPots", 17.6, -4, 1.4, 0.8, 0.8),
  prop("haystack", "haystack", -20, 6, 2.6, 2.6, 2),
  prop("birdBoxWest", "birdBox", -15.4, 17, 0.56, 0.5, 1.95),
  prop("birdBoxEast", "birdBox", 21.5, 19, 0.56, 0.5, 1.95),
  prop("brokenWall", "ruin", -19, 21, 4, 0.6, 1.3)
];
var spot = /* @__PURE__ */ __name((id, x, y, z) => ({ id, x, y, z }), "spot");
var lamp = /* @__PURE__ */ __name((id, room, x, y, z) => ({ id, room, x, y, z }), "lamp");
var lamps = [
  lamp("lampHall", "hall", -4.6, 1.5, 7.8),
  lamp("lampStudy", "study", -13.6, 1.5, 10.6),
  lamp("lampStairHall", "stairHall", 5.4, 1.5, 9.4),
  lamp("lampLibrary", "library", -6.4, 1.5, 1.2),
  lamp("lampBedroom", "bedroom", -6.4, 1.5, -5),
  lamp("lampDining", "dining", 6.4, 1.5, 1.2),
  lamp("lampPantry", "pantry", 13.6, 1.5, -5),
  lamp("lampKitchen", "kitchen", 4.4, 1.5, -11),
  lamp("lampCellarHall", "cellarHall", -3.6, 1.5, -7),
  lamp("lampDrumRoom", "drumRoom", -13.6, 1.5, -10.6),
  lamp("lampGallery", "gallery", -5.6, 1.5, 0),
  lamp("lampVerandah", "verandah", 2, 1.5, 12.4),
  lamp("lampUpperHall", "upperHall", 4.6, 5.1, 9.6),
  lamp("lampUpperWest", "upperWest", -5.4, 5.1, 10),
  lamp("lampUpperEast", "upperEast", 5.4, 5.1, 9.6),
  lamp("lampLoft", "loft", 6.4, 5.1, 4.6)
];
var maskSpots = [
  spot("mHallTable", -2.8, 0.85, 9),
  spot("mStudyDesk", -11, 0.85, 10.4),
  spot("mStudyFloor", -13.4, 0.05, 6.7),
  spot("mStairUnder", 6, 0.05, 11.4),
  spot("mLibraryCorner", -13.3, 0.05, 5.3),
  spot("mLibraryBack", -8, 0.05, 1),
  spot("mBed", -12.4, 0.65, -4.6),
  spot("mDiningTable", 10.6, 0.85, 3),
  spot("mDiningCorner", 13.3, 0.05, 5.3),
  spot("mPantrySacks", 7.2, 0.95, -5.2),
  spot("mPantryCorner", 7, 0.05, -1),
  spot("mKitchenTable", 11, 0.85, -8.6),
  spot("mKitchenPots", 6.4, 0.05, -6.8),
  spot("mDrumCorner", -11.5, 0.05, -11.3),
  spot("mVerandahBench", 6.5, 0.55, 12.6),
  spot("mVerandahWest", -13, 0.05, 14),
  spot("mUpperTrunks", -3.8, 4.55, 11.2),
  spot("mUpperBed", -7, 4.25, 10.8),
  spot("mUpperEastCorner", 13.2, 3.65, 11.2),
  spot("mHallDresser", -3.3, 4.6, 6.47),
  spot("mCradle", 3, 4.12, 11),
  spot("mWestDresser", -12.3, 4.6, 11.5),
  spot("mEastDresser", 13.5, 4.6, 9),
  spot("mLoftBaskets", 10.75, 3.98, 0.75),
  spot("mLoftSacks", 7, 4.55, 1),
  spot("mLoftCorner", 13.2, 3.65, 5.2),
  spot("mWell", 21.6, 0.05, -6),
  spot("mWoodPile", 17, 0.05, -12.9),
  spot("mShed", 24.8, 0.05, 13.8),
  spot("mHaystack", -20, 0.05, 8),
  spot("mRuin", -19, 0.05, 22),
  spot("mGrainSide", -24, 0.05, -12.8)
];
var throwSpots = [
  { ...spot("tPotKitchenA", 5.6, 0.05, -8), type: "pot" },
  { ...spot("tPotKitchenB", 12.6, 0.05, -7), type: "pot" },
  { ...spot("tPotPantry", 8.2, 0.05, -1.4), type: "pot" },
  { ...spot("tPotDining", 7, 0.05, 5.2), type: "pot" },
  { ...spot("tPotDrum", -5.2, 0.05, -7), type: "pot" },
  { ...spot("tPotHall", 3.8, 0.05, 6.8), type: "pot" },
  { ...spot("tPotUpper", 1.4, 3.65, 11.2), type: "pot" },
  { ...spot("tPotLoft", 9, 3.65, 5), type: "pot" },
  { ...spot("tPotGallery", 5.2, 0.05, 5.2), type: "pot" },
  { ...spot("tCoconutCourt", -2.6, 0.05, -2.6), type: "coconut" },
  { ...spot("tCoconutFront", 7, 0.05, 18), type: "coconut" },
  { ...spot("tCoconutWest", -17, 0.05, 1), type: "coconut" },
  { ...spot("tCoconutEast", 17, 0.05, 5), type: "coconut" },
  { ...spot("tCoconutBack", 6, 0.05, -15), type: "coconut" },
  { ...spot("tCoconutBell", -4, 0.05, 23), type: "coconut" },
  { ...spot("tCoconutBedroom", -8, 0.05, -4.8), type: "coconut" },
  { ...spot("tCoconutStudy", -7, 0.05, 7), type: "coconut" },
  { ...spot("tPotCellarA", -5, -3.15, -19), type: "pot" },
  { ...spot("tPotCellarB", 5, -3.15, -19), type: "pot" },
  { ...spot("tPotCellarC", -5, -3.15, -25), type: "pot" },
  { ...spot("tPotCellarD", 5, -3.15, -25), type: "pot" }
];
var spawns = [
  { x: -2.5, y: 0, z: 27, yaw: 0 },
  { x: 0, y: 0, z: 28, yaw: 0 },
  { x: 2.5, y: 0, z: 27, yaw: 0 },
  { x: -2.5, y: 0, z: 30, yaw: 0 },
  { x: 0, y: 0, z: 31, yaw: 0 },
  { x: 2.5, y: 0, z: 30, yaw: 0 },
  { x: -5, y: 0, z: 28.5, yaw: 0 },
  { x: 5, y: 0, z: 28.5, yaw: 0 }
];
var cellarDoor = {
  door: "cellar",
  x: 0,
  y: 0,
  z: -12,
  faces: { x: 0, z: 1 },
  slots: [
    { mask: "naga", x: -2.1, y: 2.05, z: -11.8 },
    { mask: "gurulu", x: -2.1, y: 1.15, z: -11.8 },
    { mask: "mayura", x: -0.62, y: 1.65, z: -11.8 },
    { mask: "gini", x: 0.62, y: 1.65, z: -11.8 },
    { mask: "maru", x: 2.1, y: 2.05, z: -11.8 },
    { mask: "ratnakuta", x: 2.1, y: 1.15, z: -11.8 }
  ]
};
var well = { x: 20, y: 0, z: -6, radius: 1.1, height: 0.9, exits: [{ x: 18, y: 0, z: -7.6 }, { x: 20, y: 0, z: -8.2 }, { x: 22, y: 0, z: -7.6 }] };
var bell = { x: 4.2, y: 0, z: 21, radius: 0.35, height: 3 };
var attic = {
  room: "attic",
  door: "attic",
  spots: [
    { x: -12.4, y: UPPER, z: 4.4 },
    { x: -9, y: UPPER, z: 2.6 },
    { x: -12.4, y: UPPER, z: 2.2 },
    { x: -7.6, y: UPPER, z: 4.6 },
    { x: -10.4, y: UPPER, z: 3.6 },
    { x: -10.6, y: UPPER, z: 5 }
  ],
  release: { x: -10, y: UPPER, z: 7.2 }
};
var grainStore = {
  room: "grainStore",
  door: "grain",
  spot: { x: -24, y: 0, z: -16 },
  release: { x: -20.8, y: 0, z: -16 }
};
var tree = /* @__PURE__ */ __name((id, type, x, z, radius, height, lean = 0) => ({ id, type, x, y: 0, z, radius, height, lean }), "tree");
var trees = [
  tree("coconut1", "coconut", 8.5, 19, 0.28, 11, 0.12),
  tree("coconut2", "coconut", -9, 25, 0.28, 12, -0.1),
  tree("coconut3", "coconut", 16.5, 26, 0.28, 10, 0.15),
  tree("coconut4", "coconut", -18, -1, 0.28, 12, 0.1),
  tree("coconut5", "coconut", 18, 3, 0.28, 11, -0.14),
  tree("coconut6", "coconut", 9, -17, 0.28, 12, 0.08),
  tree("coconut7", "coconut", -13, -22, 0.28, 11, -0.12),
  tree("coconut8", "coconut", 25, -20, 0.28, 12, 0.1),
  tree("coconut9", "coconut", -26, 14, 0.28, 10, 0.16),
  tree("mango1", "mango", -17, 15, 0.55, 8),
  tree("mango2", "mango", 24, 21, 0.6, 9),
  tree("mango3", "mango", -18, -9, 0.55, 8),
  tree("mango4", "mango", 13, -23, 0.6, 9),
  tree("mango5", "mango", -24, 29, 0.55, 8)
];
var layout = {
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
  trees
};

// ../js/world/containers.js
var SLIDE = 0.34;
var CURTAINS = ["upperSouthWest", "upperSouthMid", "southHallA", "bedroomSide"];
var KINDS = { almirah: "cupboard", washstand: "cupboard", birdBox: "cupboard", chest: "chest", dresser: "drawer", desk: "drawer" };
var facing = /* @__PURE__ */ __name((prop2) => {
  const room = layout.rooms.find(({ id, bounds, y }) => id !== "yard" && Math.abs(y - prop2.y) < 1 && prop2.x > bounds.x0 && prop2.x < bounds.x1 && prop2.z > bounds.z0 && prop2.z < bounds.z1);
  const gaps = room ? [
    [prop2.z - prop2.d / 2 - room.bounds.z0, 0],
    [room.bounds.x1 - prop2.x - prop2.w / 2, -Math.PI / 2],
    [room.bounds.z1 - prop2.z - prop2.d / 2, Math.PI],
    [prop2.x - prop2.w / 2 - room.bounds.x0, Math.PI / 2]
  ] : [[0, 0]];
  const usable = gaps.filter(([, yaw]) => {
    const sideways = Math.abs(Math.sin(yaw)) > 0.5;
    return sideways ? prop2.d >= prop2.w * 0.9 : prop2.w >= prop2.d * 0.9;
  });
  return (usable.length ? usable : gaps).sort((a, b) => a[0] - b[0])[0][1];
}, "facing");
var shapes = {
  almirah: /* @__PURE__ */ __name((w, d, h) => ({ leaf: { w: w * 0.47, y: 0.14, h: h - 0.24, z: d * 0.47 }, hold: { y: h * 0.43 + 0.02, z: d * 0.12, pitch: 0, scale: 0.85 } }), "almirah"),
  washstand: /* @__PURE__ */ __name((w, d, h) => ({ leaf: { w: w * 0.47, y: 0.1, h: h - 0.2, z: d * 0.47 }, hold: { y: 0.14, z: d * 0.12, pitch: 0, scale: 0.85 } }), "washstand"),
  birdBox: /* @__PURE__ */ __name((w, d) => ({ leaf: { w: w * 0.45, y: 1.16, h: 0.52, z: d * 0.45 }, hold: { y: 1.18, z: 0, pitch: 0, scale: 0.72 } }), "birdBox"),
  chest: /* @__PURE__ */ __name((w, d, h) => ({ lid: { w: w + 0.02, d: d + 0.02, y: h * 0.76, h: h * 0.24 }, hold: { y: h * 0.42, z: -d * 0.02, pitch: -0.9, scale: 0.85 } }), "chest"),
  dresser: /* @__PURE__ */ __name((w, d, h) => ({ drawer: { w: w * 0.84, x: 0, y: h * 0.68, h: h * 0.2, z: d / 2, slide: SLIDE }, hold: { y: h * 0.71, z: d / 2 + SLIDE * 0.5, pitch: -1.45, scale: 0.6 } }), "dresser"),
  desk: /* @__PURE__ */ __name((w, d) => ({ drawer: { w: 0.38, x: w / 2 - 0.25, y: 0.52, h: 0.18, z: d * 0.45, slide: SLIDE }, hold: { x: w / 2 - 0.25, y: 0.56, z: d * 0.45 + SLIDE * 0.5, pitch: -1.45, scale: 0.6 } }), "desk"),
  curtain: /* @__PURE__ */ __name((w, d, h) => ({ cloth: { w, h, z: 0.24 }, hold: { y: 0.24, z: 0.08, pitch: 0, scale: 0.85 } }), "curtain")
};
var place = /* @__PURE__ */ __name((id, kind, shape, at, yaw, depth) => {
  const sin = Math.sin(yaw);
  const cos = Math.cos(yaw);
  const world = /* @__PURE__ */ __name((x, y, z) => ({ x: at.x + x * cos + z * sin, y: at.y + y, z: at.z - x * sin + z * cos }), "world");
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
    stand: { ...world(hold.x || 0, 0, depth / 2 + 0.75), y: at.floor ?? at.y }
  };
}, "place");
var fromProps = layout.props.filter((prop2) => KINDS[prop2.type]).map((prop2) => {
  const yaw = facing(prop2);
  const turned = Math.abs(Math.sin(yaw)) > 0.5;
  const [w, d] = turned ? [prop2.d, prop2.w] : [prop2.w, prop2.d];
  return place(prop2.id, KINDS[prop2.type], shapes[prop2.type](w, d, prop2.h), prop2, yaw, d);
});
var INWARD = { south: Math.PI, upperSouth: Math.PI, west: Math.PI / 2, upperWestSide: Math.PI / 2 };
var fromWindows = CURTAINS.map((id) => {
  const pane2 = layout.windows.find((w) => w.id === id);
  return place(`${id}Curtain`, "curtain", shapes.curtain(1.56, 0.24, 1.66), { x: pane2.x, y: pane2.y - 0.18, z: pane2.z, floor: pane2.y - 0.9 }, INWARD[pane2.wall], 0.3);
});
var containers = [...fromProps, ...fromWindows];
var containerById = Object.fromEntries(containers.map((c) => [c.id, c]));

// ../js/core/nav.js
var BODY_RADIUS = 0.35;
var BODY_HEIGHT = 1.7;
var STEP = 0.6;
var CELL = 0.5;
var inside = /* @__PURE__ */ __name((b, x, z, pad = 0) => x >= b.x0 - pad && x <= b.x1 + pad && z >= b.z0 - pad && z <= b.z1 + pad, "inside");
var wallPieces = /* @__PURE__ */ __name((wall2) => {
  const gaps = layout.doors.filter((d) => d.wall === wall2.id).map((d) => [d.along - d.width / 2, d.along + d.width / 2]).sort((a, b) => a[0] - b[0]);
  const pieces = [];
  let start = wall2.from;
  for (const [from, to] of gaps) {
    if (from > start) pieces.push([start, from]);
    start = to;
  }
  if (start < wall2.to) pieces.push([start, wall2.to]);
  return pieces;
}, "wallPieces");
var toBox = /* @__PURE__ */ __name((axis, at, from, to, half, y0, y1, extra) => axis === "x" ? { x0: from, x1: to, z0: at - half, z1: at + half, y0, y1, ...extra } : { x0: at - half, x1: at + half, z0: from, z1: to, y0, y1, ...extra }, "toBox");
var buildSolids = /* @__PURE__ */ __name(() => {
  const solids2 = [];
  for (const wall2 of layout.walls) {
    const half = wall2.thickness / 2;
    for (const [from, to] of wallPieces(wall2)) {
      const y0 = wall2.y0 < -0.5 && wall2.y1 <= 0 ? wall2.y0 - 0.5 : wall2.y0;
      solids2.push(toBox(wall2.axis, wall2.at, from - (from === wall2.from ? half : 0), to + (to === wall2.to ? half : 0), half, y0, wall2.y1, { wall: wall2.id, kind: wall2.kind }));
    }
  }
  for (const p of layout.props) {
    solids2.push({ x0: p.x - p.w / 2, x1: p.x + p.w / 2, z0: p.z - p.d / 2, z1: p.z + p.d / 2, y0: p.y, y1: p.y + p.h, prop: p.id });
  }
  const round2 = /* @__PURE__ */ __name((x, z, r, h, id) => {
    const s = r * 0.88;
    solids2.push({ x0: x - s, x1: x + s, z0: z - s, z1: z + s, y0: 0, y1: h, prop: id });
  }, "round");
  round2(layout.well.x, layout.well.z, layout.well.radius, layout.well.height, "well");
  round2(layout.bell.x, layout.bell.z, layout.bell.radius, layout.bell.height, "bell");
  for (const t of layout.trees) round2(t.x, t.z, t.radius, t.height, t.id);
  return solids2;
}, "buildSolids");
var buildDoorBoxes = /* @__PURE__ */ __name(() => layout.doors.filter((d) => d.kind !== "arch").map((d) => toBox(d.axis, d.axis === "x" ? d.z : d.x, d.along - d.width / 2, d.along + d.width / 2, 0.12, d.y, d.y + d.height, { door: d.id })), "buildDoorBoxes");
var solids = buildSolids();
var doorBoxes = buildDoorBoxes();
var windowGaps = layout.windows.map((w) => ({ wall: w.wall, from: w.along - w.width / 2, to: w.along + w.width / 2, y0: w.y, y1: w.y + w.height, axis: w.axis }));
var BUCKET = 4;
var bucketKey = /* @__PURE__ */ __name((ix, iz) => ix * 1e3 + iz, "bucketKey");
var buckets = /* @__PURE__ */ new Map();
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
var NONE = [];
var near = /* @__PURE__ */ __name((x, z) => buckets.get(bucketKey(Math.floor(x / BUCKET), Math.floor(z / BUCKET))) || NONE, "near");
var surfaceY = /* @__PURE__ */ __name((floor, x, z) => {
  if (floor.kind === "flat") return floor.y;
  const v = floor.axis === "x" ? x : z;
  const t = Math.min(1, Math.max(0, (v - floor.start) / (floor.end - floor.start)));
  return floor.yStart + (floor.yEnd - floor.yStart) * t;
}, "surfaceY");
var surfacesAt = /* @__PURE__ */ __name((x, z) => {
  const out = [];
  for (const floor of layout.floors) {
    if (!inside(floor.bounds, x, z)) continue;
    if (floor.holes && floor.holes.some((h) => x > h.x0 && x < h.x1 && z > h.z0 && z < h.z1)) continue;
    out.push(surfaceY(floor, x, z));
  }
  return out;
}, "surfacesAt");
var floorAt = /* @__PURE__ */ __name((x, z, y) => {
  let best = null;
  for (const s of surfacesAt(x, z)) {
    if (s <= y + STEP && (best === null || s > best)) best = s;
  }
  return best;
}, "floorAt");
var doorClosed = /* @__PURE__ */ __name((doors2, id) => {
  const d = doors2 && doors2[id];
  return d ? !d.open && !d.broken : true;
}, "doorClosed");
var blocks = /* @__PURE__ */ __name((s, y) => s.y1 > y + 0.3 && s.y0 < y + BODY_HEIGHT, "blocks");
var resolve = /* @__PURE__ */ __name((x, z, y, doors2, radius = BODY_RADIUS) => {
  let px = x;
  let pz = z;
  for (let pass = 0; pass < 3; pass += 1) {
    let moved = false;
    for (const s of near(px, pz)) {
      if (!blocks(s, y)) continue;
      if (s.door && !doorClosed(doors2, s.door)) continue;
      const cx = Math.max(s.x0, Math.min(px, s.x1));
      const cz = Math.max(s.z0, Math.min(pz, s.z1));
      const dx = px - cx;
      const dz = pz - cz;
      const d2 = dx * dx + dz * dz;
      if (d2 >= radius * radius) continue;
      moved = true;
      if (d2 > 1e-8) {
        const d = Math.sqrt(d2);
        px = cx + dx / d * radius;
        pz = cz + dz / d * radius;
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
}, "resolve");
var isFree = /* @__PURE__ */ __name((x, z, y, doors2, radius = BODY_RADIUS) => {
  for (const s of near(x, z)) {
    if (!blocks(s, y)) continue;
    if (s.door && !doorClosed(doors2, s.door)) continue;
    const dx = x - Math.max(s.x0, Math.min(x, s.x1));
    const dz = z - Math.max(s.z0, Math.min(z, s.z1));
    if (dx * dx + dz * dz < radius * radius - 1e-6) return false;
  }
  return true;
}, "isFree");
var move = /* @__PURE__ */ __name((pos, dx, dz, doors2, radius = BODY_RADIUS) => {
  const distance = Math.hypot(dx, dz);
  const steps = Math.max(1, Math.ceil(distance / 0.12));
  let { x, y, z } = pos;
  let travelled = 0;
  for (let i = 0; i < steps; i += 1) {
    const next = resolve(x + dx / steps, z + dz / steps, y, doors2, radius);
    const ground = floorAt(next.x, next.z, y);
    if (ground === null || ground < y - 1.2) break;
    travelled += Math.hypot(next.x - x, next.z - z);
    x = next.x;
    z = next.z;
    y = ground;
  }
  return { x, y, z, travelled };
}, "move");
var hitsBox = /* @__PURE__ */ __name((a, b, s, y0, y1) => {
  let t0 = 0;
  let t1 = 1;
  const axes = [
    [a.x, b.x - a.x, s.x0, s.x1],
    [a.y, b.y - a.y, y0, y1],
    [a.z, b.z - a.z, s.z0, s.z1]
  ];
  for (const [o, d, lo, hi] of axes) {
    if (Math.abs(d) < 1e-9) {
      if (o < lo || o > hi) return null;
      continue;
    }
    let ta = (lo - o) / d;
    let tb = (hi - o) / d;
    if (ta > tb) [ta, tb] = [tb, ta];
    t0 = Math.max(t0, ta);
    t1 = Math.min(t1, tb);
    if (t0 > t1) return null;
  }
  return t0;
}, "hitsBox");
var passesWindow = /* @__PURE__ */ __name((s, a, b, t) => {
  if (!s.wall) return false;
  const px = a.x + (b.x - a.x) * t;
  const py = a.y + (b.y - a.y) * t;
  const pz = a.z + (b.z - a.z) * t;
  return windowGaps.some((w) => {
    if (w.wall !== s.wall) return false;
    const v = w.axis === "x" ? px : pz;
    return v > w.from && v < w.to && py > w.y0 && py < w.y1;
  });
}, "passesWindow");
var slabs = [];
for (const floor of layout.floors) {
  if (floor.kind !== "flat") continue;
  slabs.push({ x0: floor.bounds.x0, x1: floor.bounds.x1, z0: floor.bounds.z0, z1: floor.bounds.z1, y0: floor.y - 0.2, y1: floor.y, holes: floor.holes });
}
var sightBlock = /* @__PURE__ */ __name((a, b, doors2, throughWindows = true) => {
  let first = null;
  for (const s of solids) {
    if (s.prop && s.y1 - s.y0 < 1.9) continue;
    if (s.prop && s.x1 - s.x0 < 0.75 && s.z1 - s.z0 < 0.75) continue;
    const t = hitsBox(a, b, s, s.y0, s.y1);
    if (t === null || first !== null && t >= first) continue;
    if (throughWindows && passesWindow(s, a, b, t)) continue;
    first = t;
  }
  for (const s of doorBoxes) {
    if (!doorClosed(doors2, s.door)) continue;
    const t = hitsBox(a, b, s, s.y0, s.y1);
    if (t !== null && (first === null || t < first)) first = t;
  }
  for (const s of slabs) {
    if (Math.max(a.y, b.y) < s.y0 || Math.min(a.y, b.y) > s.y1) continue;
    const t = hitsBox(a, b, s, s.y0, s.y1);
    if (t === null || first !== null && t >= first) continue;
    const px = a.x + (b.x - a.x) * t;
    const pz = a.z + (b.z - a.z) * t;
    if (s.holes.some((h) => inside(h, px, pz))) continue;
    first = t;
  }
  return first;
}, "sightBlock");
var wallsCrossed = /* @__PURE__ */ __name((a, b, doors2) => {
  const crossed = /* @__PURE__ */ new Set();
  for (const s of solids) if (s.wall && hitsBox(a, b, s, s.y0, s.y1) !== null) crossed.add(s.wall);
  for (const s of doorBoxes) {
    if (doorClosed(doors2, s.door) && hitsBox(a, b, s, s.y0, s.y1) !== null) crossed.add(layout.doors.find((d) => d.id === s.door).wall);
  }
  return crossed.size;
}, "wallsCrossed");
var canSeeBody = /* @__PURE__ */ __name((a, b, doors2) => {
  const eye = { x: a.x, y: a.y + 1.5, z: a.z };
  const d = Math.hypot(b.x - a.x, b.z - a.z) || 1;
  const sx = -(b.z - a.z) / d * 0.45;
  const sz = (b.x - a.x) / d * 0.45;
  return [0, 1, -1].some((k) => sightBlock(eye, { x: b.x + sx * k, y: b.y + 1.2, z: b.z + sz * k }, doors2) === null);
}, "canSeeBody");
var canSee = /* @__PURE__ */ __name((a, b, doors2) => sightBlock({ x: a.x, y: a.y + 1.5, z: a.z }, { x: b.x, y: b.y + 1.1, z: b.z }, doors2) === null, "canSee");
var roomOrder = [...layout.rooms].sort((a, b) => (a.bounds.x1 - a.bounds.x0) * (a.bounds.z1 - a.bounds.z0) - (b.bounds.x1 - b.bounds.x0) * (b.bounds.z1 - b.bounds.z0));
var roomAt = /* @__PURE__ */ __name((x, y, z) => {
  for (const room of roomOrder) {
    if (!inside(room.bounds, x, z)) continue;
    if (y >= room.y - 0.7 && y < room.y + room.height) return room.id;
  }
  return "yard";
}, "roomAt");
var originX = -30;
var originZ = -30;
var cols = 121;
var rows = 129;
var nodes = [];
var cellNodes = new Array(cols * rows);
var buildGraph = /* @__PURE__ */ __name(() => {
  const everyDoorOpen = Object.fromEntries(layout.doors.map((d) => [d.id, { open: true }]));
  for (let iz = 0; iz < rows; iz += 1) {
    for (let ix = 0; ix < cols; ix += 1) {
      const x = originX + ix * CELL;
      const z = originZ + iz * CELL;
      const list = [];
      for (const y of surfacesAt(x, z)) {
        if (!isFree(x, z, y, everyDoorOpen, BODY_RADIUS + 0.02)) continue;
        let door2 = null;
        for (const s of doorBoxes) {
          if (blocks(s, y) && x > s.x0 - 0.36 && x < s.x1 + 0.36 && z > s.z0 - 0.36 && z < s.z1 + 0.36) door2 = s.door;
        }
        const node = { i: nodes.length, x, y, z, ix, iz, door: door2, links: [], g: 0, f: 0, from: -1, stamp: 0, closed: false };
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
}, "buildGraph");
var ready = false;
var prepareNavigation = /* @__PURE__ */ __name(() => {
  if (ready) return nodes.length;
  buildGraph();
  ready = true;
  return nodes.length;
}, "prepareNavigation");
var nearestNode = /* @__PURE__ */ __name((x, y, z) => {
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
}, "nearestNode");
var stamp = 0;
var heap = [];
var push = /* @__PURE__ */ __name((n) => {
  let i = heap.push(n) - 1;
  while (i > 0) {
    const p = i - 1 >> 1;
    if (heap[p].f <= n.f) break;
    heap[i] = heap[p];
    i = p;
  }
  heap[i] = n;
}, "push");
var pop = /* @__PURE__ */ __name(() => {
  const top = heap[0];
  const last = heap.pop();
  if (heap.length) {
    let i = 0;
    for (; ; ) {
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
}, "pop");
var findPath = /* @__PURE__ */ __name((from, to, blockedDoor = () => false, avoid = null) => {
  prepareNavigation();
  const start = nearestNode(from.x, from.y, from.z);
  const goal = nearestNode(to.x, to.y, to.z);
  if (!start || !goal) return null;
  stamp += 1;
  heap.length = 0;
  const guess = /* @__PURE__ */ __name((n) => Math.hypot(n.x - goal.x, n.z - goal.z) + Math.abs(n.y - goal.y), "guess");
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
      if (o.closed || o.door && blockedDoor(o.door)) continue;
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
}, "findPath");
var randomNode = /* @__PURE__ */ __name((random, filter = () => true) => {
  prepareNavigation();
  for (let i = 0; i < 60; i += 1) {
    const n = nodes[Math.floor(random() * nodes.length)];
    if (n && filter(n)) return { x: n.x, y: n.y, z: n.z };
  }
  return null;
}, "randomNode");

// ../js/core/hiding.js
var roomOfSpot = /* @__PURE__ */ __name((at) => roomAt(at.x, at.y, at.z), "roomOfSpot");
var levelOf = /* @__PURE__ */ __name((at, room) => at.y > 3 ? "upper" : room === "yard" ? "yard" : "ground", "levelOf");
var places = [
  ...layout.maskSpots.map((spot2) => ({ spot: spot2, at: spot2 })),
  ...containers.map((c) => ({ container: c.id, at: c.stand }))
].map((place2) => {
  const room = roomOfSpot(place2.at);
  return { ...place2, room, level: levelOf(place2.at, room) };
});
var pickHidingPlaces = /* @__PURE__ */ __name((count, random, shuffle2) => {
  const upper = Math.round(count * (HIDING.upstairs[0] + random() * (HIDING.upstairs[1] - HIDING.upstairs[0])));
  const chosen = [];
  const take = /* @__PURE__ */ __name((level, limit) => {
    const inside2 = random() < HIDING.inside;
    const open = shuffle2(places.filter((p) => p.level === level && !chosen.includes(p) && chosen.filter((c) => c.room === p.room).length < limit), random);
    const place2 = open.find((p) => Boolean(p.container) === inside2) || open[0];
    chosen.push(place2);
  }, "take");
  const outside = random() < HIDING.yard ? 1 : 0;
  for (let i = 0; i < count; i += 1) {
    if (i < upper) take("upper", 2);
    else if (i < upper + outside) take("yard", 1);
    else take("ground", 1);
  }
  return shuffle2(chosen, random);
}, "pickHidingPlaces");
var reachPoint = /* @__PURE__ */ __name((item) => item.container ? containerById[item.container].front : item, "reachPoint");

// ../js/core/match.js
var GRAVITY = 9.8;
var round = /* @__PURE__ */ __name((v) => Math.round(v * 100) / 100, "round");
var flat = /* @__PURE__ */ __name((a, b) => Math.hypot(a.x - b.x, a.z - b.z), "flat");
var finite = /* @__PURE__ */ __name((...values) => values.every((v) => Number.isFinite(v)), "finite");
var doorOf = Object.fromEntries(layout.doors.map((d) => [d.id, d]));
var darkRooms = new Set(layout.rooms.filter((r) => r.indoor && r.floor !== "cellar" && r.id !== "gallery").map((r) => r.id));
var lampByRoom = Object.fromEntries(layout.lamps.map((l) => [l.room, l]));
var facing2 = /* @__PURE__ */ __name((p, target) => {
  const dx = target.x - p.x;
  const dz = target.z - p.z;
  const d = Math.hypot(dx, dz);
  if (d < 0.01) return 1;
  return (-Math.sin(p.yaw) * dx - Math.cos(p.yaw) * dz) / d;
}, "facing");
var lookVector = /* @__PURE__ */ __name((p) => ({
  x: -Math.sin(p.yaw) * Math.cos(p.pitch),
  y: Math.sin(p.pitch),
  z: -Math.cos(p.yaw) * Math.cos(p.pitch)
}), "lookVector");
var shuffle = /* @__PURE__ */ __name((list, random) => {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}, "shuffle");
var Match = class {
  static {
    __name(this, "Match");
  }
  constructor({ players, random = Math.random }) {
    if (players.length < RULES.minPlayers || players.length > RULES.maxPlayers) throw new RangeError("players");
    this.random = random;
    this.now = 0;
    this.clock = 0;
    this.phase = "search";
    this.endsAt = RULES.matchSeconds;
    this.result = null;
    this.vote = null;
    this.bellUsed = false;
    this.quoteAt = RULES.quote.first;
    this.minuteWarned = false;
    this.nextId = 1;
    this.itemsVersion = 1;
    this.doorsVersion = 1;
    this.containersVersion = 1;
    this.shots = [];
    this.changes = [];
    this.prints = [];
    this.clouds = [];
    this.fading = [];
    this.respawns = [];
    this.setupWorld(players.length);
    this.setupPlayers(players);
  }
  setupWorld(count) {
    this.doors = Object.fromEntries(layout.doors.map((d) => [d.id, { open: d.open, locked: d.locked, broken: false }]));
    this.lamps = Object.fromEntries(layout.lamps.map((l) => [l.id, { until: 0, readyAt: 0, oil: RULES.lampSeconds }]));
    const chosen = count === 4 ? shuffle(MASKS, this.random).slice(0, 4) : MASKS;
    this.masks = MASKS.filter((id) => chosen.includes(id)).map((id) => ({ id, placed: false }));
    this.items = /* @__PURE__ */ new Map();
    this.containers = Object.fromEntries(containers.map((c) => [c.id, { open: false, mask: null }]));
    const places2 = pickHidingPlaces(this.masks.length, this.random, shuffle);
    this.masks.forEach((mask, i) => {
      const { container, spot: spot2 } = places2[i];
      if (container) this.containers[container].mask = mask.id;
      else this.addItem("mask", mask.id, spot2);
    });
    for (const spot2 of layout.throwSpots) this.addItem("prop", spot2.type, spot2, spot2.id);
  }
  setupPlayers(list) {
    const seats = roleSeats(list.length);
    const given = Object.fromEntries(ROLES.map((r) => [r, 0]));
    const kept = list.map(({ role }) => {
      if (!ROLES.includes(role) || given[role] >= seats) return null;
      given[role] += 1;
      return role;
    });
    const roles = kept.map((role) => {
      if (role) return role;
      const least = Math.min(...Object.values(given));
      const next = shuffle(ROLES.filter((r) => given[r] === least), this.random)[0];
      given[next] += 1;
      return next;
    });
    const looks = withLooks(roles.map((role) => ({ role }))).map((p) => p.look);
    const spawns2 = shuffle(layout.spawns, this.random);
    this.players = list.map((info, i) => {
      const role = roles[i];
      const s = spawns2[i];
      return {
        id: info.id,
        name: String(info.name || "").slice(0, 20),
        role,
        look: looks[i],
        bot: Boolean(info.isBot),
        x: s.x,
        y: s.y,
        z: s.z,
        yaw: s.yaw,
        pitch: 0,
        speed: 0,
        tp: 1,
        credit: 1,
        status: "free",
        statusUntil: 0,
        catches: 0,
        items: new Array(role === "tuk" ? RULES.carryTuk : RULES.carry).fill(null),
        slot: 0,
        abilityAt: 0,
        abilityWait: 1,
        drumUntil: 0,
        boostUntil: 0,
        slowUntil: 0,
        slowBy: 1,
        stunUntil: 0,
        blindUntil: 0,
        torch: true,
        jamUntil: 0,
        stillFor: 0,
        action: null,
        actionUntil: 0,
        hold: null,
        forced: null,
        lastPrint: null,
        chatAt: -9,
        inbox: [],
        seen: { items: 0, doors: 0, containers: 0 }
      };
    });
    this.byId = new Map(this.players.map((p) => [p.id, p]));
    const chosen = this.players[Math.floor(this.random() * this.players.length)];
    this.yaka = {
      id: chosen.id,
      type: YAKA_TYPES[Math.floor(this.random() * YAKA_TYPES.length)],
      form: "human",
      changeStart: 0,
      changeTo: "yaka",
      hits: 0,
      lastHit: -9,
      catchAt: 0,
      powerAt: 0,
      powerWait: 1,
      darkAt: 0
    };
  }
  isYaka(p) {
    return p.id === this.yaka.id;
  }
  isMonster(p) {
    return this.isYaka(p) && this.yaka.form === "yaka";
  }
  get hitLimit() {
    return this.phase === "escape" ? RULES.rage.hits[this.players.length] : RULES.hitsToBeat;
  }
  get cellarOpening() {
    return this.doors.cellar.open || this.players.some((p) => p.hold?.door);
  }
  get villagers() {
    return this.players.filter((p) => !this.isYaka(p));
  }
  addItem(kind, type, at, spot2 = null) {
    const id = this.nextId;
    this.nextId += 1;
    this.items.set(id, { id, kind, type, x: at.x, y: at.y, z: at.z, spot: spot2 });
    this.itemsVersion += 1;
    return id;
  }
  removeItem(id) {
    this.items.delete(id);
    this.itemsVersion += 1;
  }
  emit(type, at = null, data = {}, { to = null, range = Infinity, except = null } = {}) {
    for (const p of this.players) {
      if (to && p.id !== to) continue;
      if (except && p.id === except) continue;
      if (at && range !== Infinity && Math.hypot(p.x - at.x, p.z - at.z, (p.y - at.y) * 1.5) > range) continue;
      const event = { type, ...data };
      if (at) Object.assign(event, { x: round(at.x), y: round(at.y), z: round(at.z) });
      p.inbox.push(event);
      if (p.inbox.length > 80) p.inbox.shift();
    }
  }
  toast(key, params = {}, to = null) {
    this.emit("toast", null, { key, params }, { to });
  }
  quote(p, line) {
    this.emit("quote", p, { from: p.id, line }, { range: RULES.quote.range });
  }
  yakaQuote(line, seenBy = () => true) {
    const p = this.byId.get(this.yaka.id);
    for (const o of this.players) {
      if (this.phase !== "escape" && (o === p || !seenBy(o))) continue;
      this.emit("quote", p, { yaka: this.yaka.type, line }, { to: o.id, range: RULES.quote.range });
    }
  }
  tickQuotes() {
    if (this.quoteAt > this.now) return;
    this.quoteAt = this.now + RULES.quote.every + this.random() * RULES.quote.spread;
    const yaka = this.byId.get(this.yaka.id);
    if (this.phase === "escape") {
      if (yaka.status === "free") this.yakaQuote("hunt");
      return;
    }
    const able = this.players.filter((p2) => p2.status === "free" && !p2.forced && !(p2 === yaka && this.yaka.form !== "human"));
    if (!able.length) return;
    const p = able[Math.floor(this.random() * able.length)];
    const count = p.role === "tuk" ? 4 : 3;
    p.quoted = ((p.quoted ?? Math.floor(this.random() * count)) + 1) % count;
    for (const o of this.players) {
      if (!this.isMonster(o)) this.emit("quote", p, { from: p.id, line: `idle${p.quoted + 1}` }, { to: o.id, range: RULES.quote.range });
    }
  }
  act(p, action, seconds = 0.5) {
    p.action = action;
    p.actionUntil = this.now + seconds;
  }
  maxSpeed(p) {
    if (this.vote || this.result || p.forced) return 0;
    if (p.status === "well") return 0;
    if (p.status === "firefly") return RULES.fireflySpeed;
    if (p.stunUntil > this.now) return 0;
    if (this.isYaka(p) && this.yaka.form === "changing") return 0.8;
    let speed = this.isMonster(p) ? RULES.yakaSpeed[this.yaka.type] : RULES.villagerSpeed;
    if (this.isMonster(p)) {
      const crowd = RULES.crowd[this.players.length];
      if (crowd) speed *= crowd.speed;
      if (this.cellarOpening) speed *= RULES.rage.speed[this.players.length];
    }
    if (p.drumUntil > this.now) speed *= 0.75;
    if (p.boostUntil > this.now && !this.isMonster(p)) speed *= RULES.drum.boost;
    if (p.slowUntil > this.now) speed *= p.slowBy;
    return speed;
  }
  teleport(p, spot2, yaw = p.yaw) {
    p.x = spot2.x;
    p.y = spot2.y;
    p.z = spot2.z;
    p.yaw = yaw;
    p.speed = 0;
    p.credit = 0.5;
    p.forced = null;
    p.hold = null;
    p.tp += 1;
  }
  input(id, data) {
    const p = this.byId.get(id);
    if (!p || !data || data.tp !== p.tp || !finite(data.x, data.y, data.z, data.yaw, data.pitch)) return;
    p.yaw = data.yaw;
    p.pitch = Math.max(-1.5, Math.min(1.5, data.pitch));
    if (this.vote || this.result || p.forced || p.status === "well") return;
    const dx = data.x - p.x;
    const dz = data.z - p.z;
    const wanted = Math.hypot(dx, dz);
    const allowed2 = Math.min(wanted, p.credit);
    if (wanted > 1e-3) {
      const next = move(p, dx / wanted * allowed2, dz / wanted * allowed2, this.doors);
      p.credit -= allowed2;
      p.x = next.x;
      p.y = next.y;
      p.z = next.z;
    }
    p.speed = Math.min(this.maxSpeed(p), Math.max(0, Number(data.speed) || 0));
    if (Math.hypot(data.x - p.x, data.z - p.z) > 0.7 || Math.abs(data.y - p.y) > 1.5) p.tp += 1;
  }
  walk(p, dirX, dirZ, dt, scale = 1) {
    const speed = this.maxSpeed(p) * scale;
    const length = Math.hypot(dirX, dirZ);
    if (!speed || length < 1e-3) {
      p.speed = 0;
      return 0;
    }
    const next = move(p, dirX / length * speed * dt, dirZ / length * speed * dt, this.doors);
    const travelled = Math.hypot(next.x - p.x, next.z - p.z);
    p.x = next.x;
    p.y = next.y;
    p.z = next.z;
    p.speed = travelled / dt;
    return travelled;
  }
  canAct(p) {
    return !this.vote && !this.result && !p.forced && p.stunUntil <= this.now && p.status !== "firefly" && p.status !== "well";
  }
  command(id, message) {
    const p = this.byId.get(id);
    if (!p || !message || this.result) return;
    const name = message.name;
    if (name === "vote") {
      this.castVote(p, message.target);
      return;
    }
    if (name === "chat") {
      this.chat(p, message.id);
      return;
    }
    if (name === "slot") {
      const index = Number(message.index);
      if (Number.isInteger(index) && index >= 0 && index < p.items.length) p.slot = index;
      return;
    }
    if (name === "use" && message.down === false) {
      p.hold = null;
      return;
    }
    if (!this.canAct(p)) return;
    if (name === "use") this.use(p);
    else if (name === "throw") this.throwItem(p);
    else if (name === "drop") this.dropItem(p);
    else if (name === "ability") this.ability(p);
    else if (name === "change") this.change(p);
    else if (name === "torch") this.torch(p);
  }
  chat(p, id) {
    if (!CHATS.includes(id) || p.status === "firefly" || this.clock - p.chatAt < 1) return;
    if (this.isMonster(p) || p.status === "well") return;
    p.chatAt = this.clock;
    this.emit("chat", p, { from: p.id, chat: id });
  }
  roomOf(p) {
    return roomAt(p.x, p.y, p.z);
  }
  isLit(room) {
    const lamp2 = lampByRoom[room];
    return Boolean(lamp2 && this.lamps[lamp2.id].until > this.now);
  }
  torchOn(p) {
    return p.torch && p.status !== "firefly" && p.status !== "well" && !(this.isYaka(p) && this.yaka.form !== "human");
  }
  isShone(p) {
    return this.players.some((o) => {
      if (o === p || !this.torchOn(o)) return false;
      const d = flat(o, p);
      return d < RULES.torch.reach && Math.abs(o.y - p.y) < 2 && (d < 0.8 || facing2(o, p) > RULES.torch.cone) && canSee(o, p, this.doors) && !this.inSmoke(o, p);
    });
  }
  isDark(p) {
    const room = this.roomOf(p);
    return darkRooms.has(room) && !this.isLit(room);
  }
  inSmoke(a, b) {
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const length = dx * dx + dz * dz || 1;
    return this.clouds.some((c) => {
      if (Math.abs(c.y - a.y) > 2.5) return false;
      const t = Math.max(0, Math.min(1, ((c.x - a.x) * dx + (c.z - a.z) * dz) / length));
      return Math.hypot(a.x + dx * t - c.x, a.z + dz * t - c.z) < RULES.smoke.radius;
    });
  }
  isHidden(viewer, p) {
    const d = flat(viewer, p);
    if (viewer.blindUntil > this.now && d > RULES.sight.blind) return true;
    if (d > RULES.smoke.sight && !(this.isMonster(viewer) && this.yaka.type === "riri") && this.inSmoke(viewer, p)) return true;
    if (d <= RULES.sight.still || p.status === "firefly" || this.torchOn(p)) return false;
    if (this.isYaka(p) && this.yaka.form !== "human") return false;
    if (d <= RULES.sight.dark && p.stillFor < RULES.sight.stillAfter) return false;
    return this.isDark(p) && !this.isShone(p);
  }
  sees(viewer, p) {
    return canSee(viewer, p, this.doors) && !this.isHidden(viewer, p);
  }
  blocksChange(p) {
    if (this.isLit(this.roomOf(p))) return "toast.litRoom";
    return this.isShone(p) ? "toast.torchOnYou" : null;
  }
  findCatch(p) {
    if (!this.isMonster(p) || this.yaka.catchAt > this.now || p.status !== "free") return null;
    let best = null;
    let bestD = RULES.catchReach;
    for (const v of this.players) {
      if (v === p || v.status !== "free" || v.forced) continue;
      const d = flat(p, v);
      if (d >= bestD || Math.abs(p.y - v.y) > 1.2) continue;
      if (d > 0.7 && facing2(p, v) < 0.35) continue;
      if (!this.canReach(p, { x: v.x, y: v.y + 0.8, z: v.z })) continue;
      best = v;
      bestD = d;
    }
    return best;
  }
  prisoners(room = "attic") {
    return this.players.filter((p) => p.status === room);
  }
  findSlot(p) {
    if (p.y < -0.5 || p.y > 1 || Math.abs(p.x) > 3.4 || p.z < layout.cellarDoor.z || p.z > layout.cellarDoor.z + 2.6) return null;
    if (facing2(p, { x: p.x, z: layout.cellarDoor.z }) < 0.4) return null;
    const look = lookVector(p);
    const eye = { x: p.x, y: p.y + 1.55, z: p.z };
    const slots = layout.cellarDoor.slots.filter((s) => this.masks.some((m) => m.id === s.mask)).map((s) => {
      const dx = s.x - eye.x;
      const dy = s.y - eye.y;
      const dz = s.z - eye.z;
      const d = Math.hypot(dx, dy, dz) || 1;
      return { mask: s.mask, angle: Math.acos(Math.max(-1, Math.min(1, (dx * look.x + dy * look.y + dz * look.z) / d))) };
    }).sort((a, b) => a.angle - b.angle);
    const held = p.items[p.slot];
    if (held && held.kind === "mask") {
      const own = slots.find((s) => s.mask === held.type);
      if (own && own.angle < 0.42) return own;
    }
    return slots[0] || null;
  }
  prompt(p) {
    if (!this.canAct(p)) return null;
    if (this.isMonster(p)) {
      const target = this.findCatch(p);
      if (target) return { verb: "catch", target };
    } else if (this.isYaka(p) && this.yaka.form === "changing") {
      return null;
    }
    const monster = this.isMonster(p);
    if (!monster) {
      const slot = this.phase === "search" ? this.findSlot(p) : null;
      const held = p.items[p.slot];
      if (slot && held && held.kind === "mask") return { verb: "place", mask: held.type, slot };
      const b = layout.bell;
      if (this.phase === "search" && !this.bellUsed && p.status === "free" && flat(p, b) < RULES.reach + 0.3 && facing2(p, b) > 0.4) return { verb: "bell" };
    }
    const options = [];
    const consider = /* @__PURE__ */ __name((at, verb, extra = {}, reach = RULES.reach, bias = 0) => {
      const d = flat(p, at);
      if (d > reach || Math.abs(at.y - p.y) > 1.6) return;
      const f = facing2(p, at);
      if (f < 0.25 && d > 0.8) return;
      if (!extra.door && verb !== "free" && !this.canReach(p, at)) return;
      options.push({ verb, score: d - f * 1.2 + bias, ...extra });
    }, "consider");
    if (!monster) {
      for (const item of this.items.values()) consider(reachPoint(item), "take", { item, mask: item.kind === "mask" ? item.type : void 0 }, RULES.reach, item.kind === "mask" ? -0.8 : 0);
      for (const c of containers) if (!this.containers[c.id].open) consider(c.front, "open", { container: c.id }, RULES.reach, -0.2);
      if (this.phase === "search") {
        for (const l of layout.lamps) {
          const state = this.lamps[l.id];
          if (state.until > this.now || state.readyAt > this.now || this.roomOf(p) !== l.room) continue;
          consider({ x: l.x, y: p.y, z: l.z }, "light", { lamp: l });
        }
      }
      if (p.role === "madinna") {
        for (const r of layout.ropes) {
          if (p.status !== "free") break;
          consider(r.bottom, "climb", { rope: r, up: true }, 1.7, -0.4);
          consider(r.top, "climb", { rope: r, up: false }, 1.2, 0.2);
        }
      }
    }
    if (this.phase === "search") {
      const lamp2 = lampByRoom[this.roomOf(p)];
      if (lamp2 && this.lamps[lamp2.id].until > this.now) consider({ x: lamp2.x, y: p.y, z: lamp2.z }, "snuff", { lamp: lamp2 }, RULES.reach, 0.7);
    }
    for (const d of layout.doors) {
      const state = this.doors[d.id];
      if (d.kind === "arch" || state.broken) continue;
      if (d.kind === "cellar" && (this.isYaka(p) || this.cellarOpening && !p.hold?.door)) continue;
      if (d.id === layout.attic.door && this.prisoners().length) {
        if (p.status !== "attic" && !this.isMonster(p)) consider(d, "free", {}, 2.2, -0.9);
        continue;
      }
      if (state.locked) continue;
      consider(d, state.open ? "close" : "open", { door: d.id }, RULES.reach, state.open ? 0.9 : 0);
    }
    if (!options.length) return null;
    options.sort((a, b) => a.score - b.score);
    return options[0];
  }
  use(p) {
    const found = this.prompt(p);
    if (!found) return;
    if (found.verb === "catch") this.catchPlayer(p, found.target);
    else if (found.verb === "place") this.placeMask(p, found);
    else if (found.verb === "bell") this.ringBell(p);
    else if (found.verb === "take") this.take(p, found.item);
    else if (found.verb === "light") this.lightLamp(p, found.lamp);
    else if (found.verb === "snuff") this.snuffLamp(p, found.lamp);
    else if (found.verb === "climb") this.climb(p, found.rope, found.up);
    else if (found.container) this.openContainer(p, found.container);
    else if (found.door === "cellar") {
      if (!p.hold) p.hold = { start: this.now, door: true };
    } else if (found.verb === "open" || found.verb === "close") this.setDoor(p, found.door, found.verb === "open");
    else if (found.verb === "free" && !p.hold) p.hold = { start: this.now };
  }
  setDoor(p, id, open) {
    const state = this.doors[id];
    if (!state || id === "cellar" || state.locked || state.broken || state.open === open) return;
    if (!open && this.players.some((o) => o.status === "free" && flat(o, doorOf[id]) < 0.75 && Math.abs(o.y - doorOf[id].y) < 1.5)) return;
    state.open = open;
    this.doorsVersion += 1;
    this.emit(open ? "door_open" : "door_close", doorOf[id], {}, { range: 20 });
  }
  openContainer(p, id) {
    const state = this.containers[id];
    if (!state || state.open) return;
    const { hold, front, kind } = containerById[id];
    state.open = true;
    this.containersVersion += 1;
    this.act(p, "pick");
    this.emit(`open_${kind}`, front, {}, { range: HIDING.openRange });
    if (!state.mask) return;
    const item = this.addItem("mask", state.mask, hold);
    Object.assign(this.items.get(item), { container: id, yaw: hold.yaw, pitch: hold.pitch, scale: hold.scale });
    state.mask = null;
    this.emit("mask_chime", front, {}, { range: HIDING.chimeRange });
  }
  openCellar(p) {
    if (this.phase !== "escape" || this.doors.cellar.open || this.isYaka(p)) return;
    this.doors.cellar.open = true;
    this.doorsVersion += 1;
    this.act(p, "pick");
    this.emit("cellar_open", layout.cellarDoor);
    this.toast("toast.cellarOpen");
  }
  take(p, item) {
    if (!this.items.has(item.id)) return;
    let slot = p.items[p.slot] === null ? p.slot : p.items.indexOf(null);
    if (slot < 0) {
      if (item.kind !== "mask") {
        this.toast("toast.handsFull", {}, p.id);
        return;
      }
      slot = p.items.findIndex((i) => i.kind === "prop");
      if (slot < 0) {
        this.toast("toast.handsFull", {}, p.id);
        return;
      }
      this.putDown(p, slot);
    }
    this.removeItem(item.id);
    if (item.spot) this.respawns.push({ spot: item.spot, at: this.now + RULES.propRespawn });
    p.items[slot] = { kind: item.kind, type: item.type };
    p.slot = slot;
    this.act(p, "pick");
    this.emit("pick", p, {}, { range: 10 });
  }
  putDown(p, slot) {
    const held = p.items[slot];
    if (!held) return;
    const look = lookVector({ yaw: p.yaw, pitch: 0 });
    let spot2 = { x: p.x, y: p.y + 0.05, z: p.z };
    const ahead = { x: p.x + look.x * 0.7, z: p.z + look.z * 0.7 };
    if (isFree(ahead.x, ahead.z, p.y, this.doors, 0.2)) {
      const y = floorAt(ahead.x, ahead.z, p.y);
      if (y !== null && Math.abs(y - p.y) < 0.5) spot2 = { x: ahead.x, y: y + 0.05, z: ahead.z };
    }
    p.items[slot] = null;
    this.addItem(held.kind, held.type, spot2);
  }
  dropItem(p) {
    if (this.isMonster(p) || !p.items[p.slot]) return;
    this.putDown(p, p.slot);
    this.act(p, "pick");
    this.emit("drop", p, {}, { range: 10 });
  }
  dropAll(p) {
    p.items.forEach((held, i) => {
      if (!held) return;
      const angle = i / p.items.length * Math.PI * 2;
      const at = move(p, Math.cos(angle) * 0.5, Math.sin(angle) * 0.5, this.doors, 0.2);
      p.items[i] = null;
      this.addItem(held.kind, held.type, { x: at.x, y: at.y + 0.05, z: at.z });
    });
  }
  lightLamp(p, lamp2) {
    const state = this.lamps[lamp2.id];
    if (this.phase !== "search" || state.until > this.now || state.readyAt > this.now) return;
    state.until = this.now + state.oil;
    state.readyAt = state.until + RULES.lampRestSeconds;
    this.act(p, "pick");
    this.emit("lamp_on", lamp2, {}, { range: 16 });
  }
  snuffLamp(p, lamp2) {
    const state = this.lamps[lamp2.id];
    if (this.phase !== "search" || state.until <= this.now) return;
    this.darken(lamp2, RULES.lampRelightSeconds);
    this.act(p, "pick");
  }
  darken(lamp2, wait) {
    const state = this.lamps[lamp2.id];
    const left = state.until - this.now;
    const spent = left < 4;
    state.oil = spent ? RULES.lampSeconds : left;
    state.until = 0;
    state.readyAt = this.now + (spent ? RULES.lampRestSeconds : wait);
    this.emit("lamp_off", lamp2, {}, { range: 14 });
  }
  torch(p) {
    if (this.isMonster(p)) {
      this.darkPower(p);
      return;
    }
    if (this.isYaka(p) && this.yaka.form === "changing") return;
    if (p.jamUntil > this.now) {
      this.emit("ui_error", null, {}, { to: p.id });
      return;
    }
    p.torch = !p.torch;
    this.emit("torch", p, {}, { range: 6 });
  }
  darkPower(p) {
    if (p.status !== "free" || this.yaka.darkAt > this.now) return;
    if (this.yaka.type === "mohini") this.flickerLights(p);
    else if (this.yaka.type === "riri") this.spillSmoke(p);
  }
  lightsNear(p) {
    const near2 = /* @__PURE__ */ __name((o) => flat(o, p) < RULES.flicker.range && Math.abs(o.y - p.y) < 3, "near");
    return {
      lamps: layout.lamps.filter((l) => this.lamps[l.id].until > this.now && near2({ ...l, y: l.y - 1.5 })),
      torches: this.players.filter((o) => this.torchOn(o) && near2(o))
    };
  }
  flickerLights(p) {
    const { lamps: lamps2, torches } = this.lightsNear(p);
    if (!lamps2.length && !torches.length) {
      this.emit("ui_error", null, {}, { to: p.id });
      return;
    }
    const half = /* @__PURE__ */ __name((list) => shuffle(list, this.random).slice(0, Math.ceil(list.length / 2)), "half");
    const at = this.now + RULES.flicker.seconds;
    for (const lamp2 of half(lamps2)) this.fading.push({ at, lamp: lamp2 });
    for (const o of half(torches)) this.fading.push({ at, torch: o });
    this.yaka.darkAt = this.now + RULES.flicker.cooldown;
    this.emit("flicker", p, {}, { range: 30 });
  }
  spillSmoke(p) {
    this.clouds.push({ x: p.x, y: p.y, z: p.z, until: this.now + RULES.smoke.seconds });
    this.yaka.darkAt = this.now + RULES.smoke.cooldown;
    this.emit("smoke", p, {}, { range: 24 });
  }
  tickDark() {
    this.clouds = this.clouds.filter((c) => c.until > this.now);
    while (this.fading.length && this.fading[0].at <= this.now) {
      const { lamp: lamp2, torch } = this.fading.shift();
      if (lamp2 && this.lamps[lamp2.id].until > this.now) this.darken(lamp2, RULES.flicker.jam);
      else if (torch && this.torchOn(torch)) {
        torch.torch = false;
        torch.jamUntil = this.now + RULES.flicker.jam;
        this.emit("torch", torch, {}, { range: 6 });
      }
    }
  }
  climb(p, rope, up) {
    const from = up ? rope.bottom : rope.top;
    const to = up ? rope.top : rope.bottom;
    const outside = rope.bottom;
    p.hold = null;
    p.forced = {
      start: this.now,
      seconds: RULES.climbSeconds,
      points: up ? [{ ...from }, { ...outside, y: layout.levels.upper + 0.4 }, { ...to }] : [{ ...from }, { ...outside, y: layout.levels.upper + 0.4 }, { ...to }],
      split: up ? 0.75 : 0.25
    };
    this.act(p, "climb", RULES.climbSeconds);
    this.emit("climb", p, {}, { range: 12 });
    this.quote(p, "power");
  }
  placeMask(p, found) {
    if (found.slot.mask !== found.mask) {
      this.toast("toast.wrongCarving", {}, p.id);
      this.emit("ui_error", null, {}, { to: p.id });
      return;
    }
    const mask = this.masks.find((m) => m.id === found.mask);
    if (!mask || mask.placed) return;
    mask.placed = true;
    p.items[p.slot] = null;
    this.act(p, "pick");
    const at = layout.cellarDoor.slots.find((s) => s.mask === mask.id);
    this.emit("mask_place", at, { mask: mask.id });
    if (this.masks.every((m) => m.placed)) this.startEscape();
  }
  startEscape() {
    this.phase = "escape";
    this.endsAt = this.now + RULES.escapeSeconds;
    this.doors.cellar.locked = false;
    for (const lamp2 of Object.values(this.lamps)) lamp2.until = 0;
    this.emit("blackout");
    const p = this.byId.get(this.yaka.id);
    if (this.yaka.form !== "yaka" && p.status !== "well") {
      this.yaka.form = "yaka";
      this.emit("transform", p, { stage: "done" }, { range: 24 });
      this.yakaQuote("arrive");
    }
    this.yaka.form = "yaka";
    p.hold = null;
  }
  ringBell(p) {
    if (this.bellUsed || this.phase !== "search") return;
    this.bellUsed = true;
    this.vote = { left: RULES.voteSeconds, votes: /* @__PURE__ */ new Map(), by: p.id };
    for (const o of this.players) {
      o.hold = null;
      o.speed = 0;
    }
    this.emit("bell", layout.bell);
  }
  castVote(p, target) {
    if (!this.vote || this.vote.votes.has(p.id)) return;
    const choice = target === null || target === void 0 ? null : this.byId.get(target);
    if (choice === void 0) return;
    if (choice && !this.isCandidate(choice)) return;
    this.vote.votes.set(p.id, choice ? choice.id : null);
    if (this.vote.votes.size >= this.players.length) this.vote.left = Math.min(this.vote.left, 1.2);
  }
  isCandidate(p) {
    return this.publicStatus(p) === "free";
  }
  finishVote() {
    const counts = /* @__PURE__ */ new Map();
    let skipped = 0;
    for (const choice of this.vote.votes.values()) {
      if (choice === null) skipped += 1;
      else counts.set(choice, (counts.get(choice) || 0) + 1);
    }
    this.vote = null;
    const ranked = [...counts.entries()].sort((a, b) => b[1] - a[1]);
    const top = ranked[0];
    if (!top || top[1] <= skipped || ranked[1] && ranked[1][1] === top[1]) {
      this.toast("toast.noLock");
      return;
    }
    const p = this.byId.get(top[0]);
    if (p.status !== "free" && p.status !== "well") {
      this.toast("toast.noLock");
      return;
    }
    if (this.isYaka(p)) this.yaka.form = "human";
    this.dropAll(p);
    p.status = "store";
    p.statusUntil = this.now + RULES.storeSeconds;
    this.teleport(p, layout.grainStore.spot, -Math.PI / 2);
    this.emit("vote_lock", layout.grainStore.spot);
    this.toast("toast.locked", { name: p.name });
  }
  throwItem(p) {
    if (this.isMonster(p) || this.isYaka(p) && this.yaka.form === "changing") return;
    let slot = p.slot;
    if (!p.items[slot] || p.items[slot].kind !== "prop") slot = p.items.findIndex((i) => i && i.kind === "prop");
    if (slot < 0) return;
    const held = p.items[slot];
    p.items[slot] = null;
    this.shoot(p, held.type, RULES.thrown);
    this.act(p, "throw");
    this.emit("throw", p, {}, { range: 14 });
  }
  shoot(p, type, spec) {
    const look = lookVector(p);
    const id = this.nextId;
    this.nextId += 1;
    this.shots.push({
      id,
      type,
      owner: p.id,
      born: this.now,
      radius: spec.radius,
      x: p.x + look.x * 0.45,
      y: p.y + 1.45,
      z: p.z + look.z * 0.45,
      vx: look.x * spec.speed,
      vy: look.y * spec.speed + spec.lift,
      vz: look.z * spec.speed
    });
  }
  abilityReady(p) {
    if (this.isMonster(p)) return this.yaka.powerAt <= this.now;
    return p.abilityAt <= this.now;
  }
  spendAbility(p, seconds) {
    p.abilityAt = this.now + seconds;
    p.abilityWait = seconds;
  }
  ability(p) {
    if (this.isYaka(p) && this.yaka.form === "changing") return;
    if (!this.abilityReady(p)) return;
    if (this.isMonster(p)) {
      if (p.status !== "free") return;
      if (this.yaka.type === "mahasona") this.charge(p);
      else if (this.yaka.type === "mohini") this.phaseThrough(p);
      return;
    }
    if (p.role === "adura") {
      this.spendAbility(p, RULES.incense.cooldown);
      const room = this.roomOf(p);
      const open = room === "yard" || room === "verandah";
      const found = this.changes.some((c) => this.now - c.at <= RULES.incenseMemory && c.room === room && (!open || flat(c, p) < RULES.incenseRange));
      this.act(p, "incense", 1.6);
      this.emit("incense", p, { found }, { range: 14 });
      this.quote(p, "power");
      this.toast(found ? "toast.smokeYes" : "toast.smokeNo", {}, p.id);
    } else if (p.role === "drummer") {
      this.spendAbility(p, RULES.drum.cooldown);
      p.drumUntil = this.now + RULES.drum.seconds;
      this.act(p, "drum", RULES.drum.seconds);
      this.emit("drum_ability", p, {}, { range: 26 });
      this.quote(p, "power");
    } else if (p.role === "fisher") {
      this.spendAbility(p, RULES.net.cooldown);
      this.shoot(p, "net", RULES.net);
      this.act(p, "net");
      this.emit("net", p, {}, { range: 16 });
      this.quote(p, "power");
    } else if (p.role === "achchi") {
      this.spendAbility(p, RULES.chilli.cooldown);
      this.shoot(p, "chilli", RULES.chilli);
      this.act(p, "chilli");
      this.emit("chilli", p, {}, { range: 16 });
      this.quote(p, "power");
    } else if (p.role === "madinna") {
      const rope = layout.ropes.find((r) => flat(p, r.bottom) < 1.9 && Math.abs(p.y - r.bottom.y) < 1);
      const top = layout.ropes.find((r) => flat(p, r.top) < 1.6 && Math.abs(p.y - r.top.y) < 1);
      if (p.status === "free" && (rope || top)) this.climb(p, rope || top, Boolean(rope));
    }
  }
  canChange(p) {
    return this.isYaka(p) && p.status === "free" && this.phase === "search" && this.yaka.form !== "changing" && this.canAct(p) && !this.blocksChange(p);
  }
  change(p) {
    if (!this.isYaka(p) || p.status !== "free" || this.phase !== "search" || this.yaka.form === "changing") return;
    const blocked = this.blocksChange(p);
    if (blocked) {
      this.toast(blocked, {}, p.id);
      return;
    }
    p.hold = null;
    p.torch = false;
    this.yaka.changeTo = this.yaka.form === "human" ? "yaka" : "human";
    this.yaka.form = "changing";
    this.yaka.changeStart = this.now;
    this.recordChange(p);
    this.emit("transform", p, { stage: "start" }, { range: 18 });
  }
  recordChange(p) {
    this.changes.push({ room: this.roomOf(p), at: this.now, x: p.x, z: p.z });
    if (this.changes.length > 40) this.changes.shift();
  }
  charge(p) {
    const look = lookVector({ yaw: p.yaw, pitch: 0 });
    const cfg = RULES.charge;
    let at = { x: p.x, y: p.y, z: p.z };
    let travelled = 0;
    const broken = [];
    while (travelled < cfg.distance) {
      const next = move(at, look.x * 0.2, look.z * 0.2, this.doors);
      const gained = (next.x - at.x) * look.x + (next.z - at.z) * look.z;
      if (gained < 0.12) {
        const door2 = layout.doors.find((d) => {
          const s = this.doors[d.id];
          return d.breakable && !s.open && !s.broken && !s.locked && Math.abs(d.y - at.y) < 1 && flat(d, at) < 1.15 && facing2(p, d) > 0.3;
        });
        if (!door2) break;
        this.doors[door2.id].broken = true;
        this.doors[door2.id].open = true;
        broken.push({ door: door2, after: travelled });
        continue;
      }
      at = next;
      travelled += 0.2;
    }
    for (const b of broken) {
      this.doors[b.door.id].broken = false;
      this.doors[b.door.id].open = false;
    }
    this.yaka.powerAt = this.now + cfg.cooldown;
    this.yaka.powerWait = cfg.cooldown;
    const seconds = Math.max(0.2, travelled / cfg.speed);
    p.forced = {
      start: this.now,
      seconds,
      points: [{ x: p.x, y: p.y, z: p.z }, at],
      split: 1,
      charge: true,
      breaks: broken.map((b) => ({ id: b.door.id, at: this.now + Math.max(0, b.after - 0.3) / cfg.speed }))
    };
    this.act(p, "charge", seconds);
    this.emit("charge", p, {}, { range: 22 });
  }
  phaseTarget(p) {
    const look = lookVector({ yaw: p.yaw, pitch: 0 });
    const eye = { x: p.x, y: p.y + 0.9, z: p.z };
    const probe = { x: p.x + look.x * 1.6, y: eye.y, z: p.z + look.z * 1.6 };
    if (sightBlock(eye, probe, this.doors, false) === null) return null;
    for (let d = 0.8; d <= RULES.phase.reach + 0.8; d += 0.15) {
      const x = p.x + look.x * d;
      const z = p.z + look.z * d;
      const y = floorAt(x, z, p.y);
      if (y === null || Math.abs(y - p.y) > 0.7 || !isFree(x, z, y, this.doors)) continue;
      const room = roomAt(x, y, z);
      if (room === "attic" || room === "grainStore") return null;
      if ((room === "cellar" || room === "cellarStair") && !this.doors.cellar.open) return null;
      if (Math.abs(x) > 29.5 || z < -29.5 || z > 33.5) return null;
      const crossed = wallsCrossed(eye, { x, y: eye.y, z }, this.doors);
      if (crossed > 1) return null;
      if (crossed === 0) continue;
      return { x, y, z };
    }
    return null;
  }
  phaseThrough(p) {
    const to = this.phaseTarget(p);
    if (!to) return;
    this.yaka.powerAt = this.now + RULES.phase.cooldown;
    this.yaka.powerWait = RULES.phase.cooldown;
    p.forced = { start: this.now, seconds: RULES.phase.seconds, points: [{ x: p.x, y: p.y, z: p.z }, to], split: 1 };
    this.act(p, "phase", RULES.phase.seconds);
    this.emit("wall_pass", p, {}, { range: 16 });
  }
  catchPlayer(yaka, target) {
    if (target.status !== "free" || this.isYaka(target)) return;
    const pause = RULES.catchPause[this.players.length] * (this.phase === "escape" ? RULES.rage.catchPause : 1);
    this.yaka.catchAt = this.now + pause;
    yaka.slowUntil = this.now + pause;
    yaka.slowBy = 0.25;
    this.act(yaka, "catch", 0.8);
    this.emit("catch", target, {}, { range: 24 });
    this.yakaQuote("catch", (o) => o === target || this.canPerceive(o, yaka));
    this.dropAll(target);
    target.hold = null;
    target.forced = null;
    target.drumUntil = 0;
    target.catches += 1;
    if (target.catches >= 2) {
      target.status = "firefly";
      target.tp += 1;
      this.emit("firefly", target);
      this.toast("toast.becameFirefly", { name: target.name });
    } else {
      this.toast("toast.caught", { name: target.name });
      const door2 = this.doors[layout.attic.door];
      door2.open = false;
      door2.locked = true;
      this.doorsVersion += 1;
      if (this.roomOf(yaka) === "attic") this.teleport(yaka, layout.attic.release, Math.PI);
      target.status = "attic";
      const spots = layout.attic.spots;
      const spot2 = spots.find((s) => !this.prisoners().some((o) => o !== target && flat(o, s) < 0.6)) || spots[0];
      this.teleport(target, spot2, Math.PI);
    }
    this.checkAllCaught();
  }
  freePrisoners(by) {
    const list = this.prisoners();
    if (!list.length) return;
    const door2 = this.doors[layout.attic.door];
    door2.locked = false;
    door2.open = true;
    this.doorsVersion += 1;
    for (const p of list) {
      p.status = "free";
      this.toast("toast.freed", { name: p.name });
    }
    this.act(by, "pick");
    this.emit("freed", doorOf[layout.attic.door], {}, { range: 30 });
  }
  strike(p, type) {
    if (!this.isYaka(p) || this.yaka.form === "human") {
      p.slowUntil = this.now + 1;
      p.slowBy = 0.6;
      this.act(p, "hit");
      return;
    }
    if (this.now - this.yaka.lastHit < RULES.hitGap) return;
    this.yaka.lastHit = this.now;
    this.yaka.hits += 1;
    this.act(p, "hit");
    if (type === "net") {
      p.slowUntil = this.now + RULES.net.seconds;
      p.slowBy = RULES.net.slow;
    } else if (type === "chilli") {
      p.stunUntil = this.now + RULES.chilli.seconds;
      p.blindUntil = this.now + RULES.blindSeconds;
      this.act(p, "stunned", RULES.chilli.seconds);
    } else {
      p.slowUntil = this.now + RULES.thrown.seconds;
      p.slowBy = RULES.thrown.slow;
    }
    this.emit("yaka_hit", p, {}, { range: 24 });
    if (this.yaka.hits >= this.hitLimit) this.beatYaka(p);
  }
  beatYaka(p) {
    this.emit("yaka_beaten", p, {}, { range: 40 });
    this.toast("toast.yakaBeaten");
    this.dropAll(p);
    this.yaka.hits = 0;
    this.yaka.form = this.phase === "escape" ? "yaka" : "human";
    p.status = "well";
    p.statusUntil = this.now + RULES.wellSeconds;
    p.stunUntil = 0;
    p.blindUntil = 0;
    p.slowUntil = 0;
    p.action = null;
    this.teleport(p, { x: layout.well.x, y: 0.4, z: layout.well.z });
  }
  riseFromWell(p) {
    const exits = layout.well.exits;
    const exit = exits[Math.floor(this.random() * exits.length)];
    p.status = "free";
    if (this.phase === "escape") this.yaka.form = "yaka";
    this.teleport(p, exit, Math.PI / 2);
    this.emit("well_rise", layout.well, {}, { range: 30 });
    this.toast("toast.yakaBack");
    if (this.phase === "escape") this.yakaQuote("rise");
  }
  replaceWithBot(id) {
    const p = this.byId.get(id);
    if (!p || p.bot) return false;
    p.bot = true;
    p.hold = null;
    p.inbox = [];
    return true;
  }
  checkAllCaught() {
    if (!this.result && this.villagers.every((v) => v.status === "attic" || v.status === "firefly")) this.finish("yaka", "allCaught");
  }
  inCellar(p) {
    if (p.status !== "free" || p.z > layout.cellarDoor.z - 0.6) return false;
    const room = this.roomOf(p);
    return room === "cellar" || room === "cellarStair";
  }
  checkEscaped() {
    if (this.phase === "escape" && this.villagers.some((v) => this.inCellar(v))) this.finish("villagers", "escaped");
  }
  finish(winner, reason) {
    if (this.result) return;
    const escaped = this.villagers.filter((v) => this.inCellar(v)).length;
    this.vote = null;
    this.result = {
      winner,
      reason,
      escaped,
      players: this.players.map((p) => ({
        id: p.id,
        name: p.name,
        role: p.role,
        look: p.look,
        isYaka: this.isYaka(p),
        yakaType: this.isYaka(p) ? this.yaka.type : null,
        status: this.inCellar(p) ? "cellar" : this.publicStatus(p)
      }))
    };
  }
  tick(dt) {
    if (this.result) return;
    this.clock += dt;
    if (this.vote) {
      this.vote.left -= dt;
      if (this.vote.left <= 0) this.finishVote();
      return;
    }
    this.now += dt;
    this.tickPlayers(dt);
    this.tickYaka();
    this.tickShots(dt);
    this.tickWorld();
    this.tickDark();
    this.tickQuotes();
    this.checkEscaped();
    if (this.result) return;
    if (!this.minuteWarned && this.phase === "search" && this.endsAt - this.now <= 60) {
      this.minuteWarned = true;
      this.toast("toast.minuteLeft");
    }
    if (this.now >= this.endsAt) this.finish("yaka", "cellarEmpty");
  }
  tickPlayers(dt) {
    for (const p of this.players) {
      p.credit = Math.min(2.2, p.credit + this.maxSpeed(p) * 1.2 * dt);
      p.stillFor = p.speed < 0.3 ? p.stillFor + dt : 0;
      if (p.action && p.actionUntil <= this.now) p.action = null;
      if (p.forced) this.tickForced(p);
      if (p.hold) this.tickHold(p);
      if (p.status === "store" && p.statusUntil <= this.now) {
        p.status = "free";
        this.teleport(p, layout.grainStore.release, -Math.PI / 2);
        this.toast("toast.released", { name: p.name });
        if (this.isYaka(p) && this.phase === "escape") this.yaka.form = "yaka";
      }
      if (p.status === "well" && p.statusUntil <= this.now) this.riseFromWell(p);
      if (p.drumUntil > this.now && p.status === "free") {
        for (const o of this.players) {
          if (o !== p && o.status === "free" && flat(o, p) < RULES.drum.range && Math.abs(o.y - p.y) < 3) o.boostUntil = this.now + 0.6;
        }
      }
      this.tickPrints(p);
      this.tickSteps(p);
    }
  }
  tickPrints(p) {
    if (p.status !== "free" || this.isMonster(p) || p.forced) return;
    if (p.lastPrint && flat(p, p.lastPrint) < RULES.footprintGap) return;
    p.lastPrint = { x: p.x, z: p.z };
    this.prints.push({ x: p.x, y: p.y, z: p.z, yaw: p.yaw, at: this.now, by: p.id });
  }
  tickForced(p) {
    const f = p.forced;
    const t = Math.min(1, (this.now - f.start) / f.seconds);
    if (f.breaks) {
      while (f.breaks.length && f.breaks[0].at <= this.now) {
        const { id } = f.breaks.shift();
        const state = this.doors[id];
        if (state.open || state.broken) continue;
        state.broken = true;
        state.open = true;
        this.doorsVersion += 1;
        this.emit("door_break", doorOf[id], {}, { range: 30 });
      }
    }
    let a = f.points[0];
    let b = f.points[1];
    let k = t;
    if (f.points.length === 3) {
      if (t < f.split) k = t / f.split;
      else {
        a = f.points[1];
        b = f.points[2];
        k = (t - f.split) / (1 - f.split);
      }
    }
    p.x = a.x + (b.x - a.x) * k;
    p.y = a.y + (b.y - a.y) * k;
    p.z = a.z + (b.z - a.z) * k;
    p.speed = f.charge ? RULES.charge.speed : 0;
    if (f.charge && this.isMonster(p)) {
      const target = this.findCatch(p);
      if (target) {
        const look = { ...p };
        p.forced = null;
        p.tp += 1;
        this.catchPlayer(p, target);
        p.yaw = look.yaw;
        return;
      }
    }
    if (t >= 1) {
      const y = floorAt(p.x, p.z, p.y + 0.3);
      if (y !== null) p.y = y;
      p.forced = null;
      p.tp += 1;
      p.credit = 0.5;
    }
  }
  holdSeconds(found) {
    if (found?.verb === "free") return RULES.freeHoldSeconds;
    return found?.door === "cellar" ? RULES.cellarHoldSeconds[this.players.length] : 0;
  }
  tickHold(p) {
    const found = this.prompt(p);
    const seconds = this.holdSeconds(found);
    if (!seconds) {
      p.hold = null;
      return;
    }
    if (this.now - p.hold.start >= seconds) {
      p.hold = null;
      if (found.verb === "free") this.freePrisoners(p);
      else this.openCellar(p);
    }
  }
  tickYaka() {
    if (this.yaka.form !== "changing") return;
    const p = this.byId.get(this.yaka.id);
    const from = this.yaka.changeTo === "yaka" ? "human" : "yaka";
    const blocked = this.blocksChange(p);
    if (blocked || p.stunUntil > this.now) {
      this.yaka.form = from;
      if (p.stunUntil <= this.now) this.toast(blocked, {}, p.id);
      return;
    }
    if (this.now - this.yaka.changeStart >= RULES.changeSeconds) {
      this.yaka.form = this.yaka.changeTo;
      this.recordChange(p);
      this.emit(this.yaka.form === "yaka" ? "transform" : "transform_back", p, { stage: "done" }, { range: 14 });
      if (this.yaka.form === "yaka") this.yakaQuote("arrive", (o) => this.canPerceive(o, p));
    }
  }
  tickShots(dt) {
    for (const s of this.shots) {
      const from = { x: s.x, y: s.y, z: s.z };
      s.vy -= GRAVITY * dt;
      const to = { x: s.x + s.vx * dt, y: s.y + s.vy * dt, z: s.z + s.vz * dt };
      const wall2 = sightBlock(from, to, this.doors);
      const reach = wall2 === null ? 1 : wall2;
      let struck = null;
      for (const p of this.players) {
        if (p.id === s.owner || p.status !== "free" && p.status !== "attic") continue;
        for (let k = 0; k <= 1 && !struck; k += 0.25) {
          const t = k * reach;
          const x = from.x + (to.x - from.x) * t;
          const y = from.y + (to.y - from.y) * t;
          const z = from.z + (to.z - from.z) * t;
          const dy = y < p.y + 0.3 ? p.y + 0.3 - y : y > p.y + 1.7 ? y - p.y - 1.7 : 0;
          if (Math.hypot(x - p.x, z - p.z, dy) < s.radius) struck = p;
        }
        if (struck) break;
      }
      if (struck) {
        this.strike(struck, s.type);
        this.landShot(s, { x: struck.x, y: struck.y, z: struck.z });
        s.done = true;
        continue;
      }
      const ground = floorAt(to.x, to.z, s.y + 0.1);
      const grounded = ground !== null && to.y <= ground + 0.08;
      if (wall2 !== null || grounded || this.now - s.born > 4 || ground === null) {
        const k = wall2 === null ? 1 : Math.max(0, wall2 - 0.05);
        this.landShot(s, { x: from.x + (to.x - from.x) * k, y: from.y, z: from.z + (to.z - from.z) * k });
        s.done = true;
        continue;
      }
      s.x = to.x;
      s.y = to.y;
      s.z = to.z;
    }
    this.shots = this.shots.filter((s) => !s.done);
  }
  landShot(s, at) {
    const names = { pot: "clay_break", coconut: "drop", net: "net_land", chilli: "chilli_land" };
    this.emit(names[s.type], at, {}, { range: 22 });
    if (s.type !== "coconut") return;
    const y = floorAt(at.x, at.z, at.y);
    if (y !== null && isFree(at.x, at.z, y, this.doors, 0.12)) this.addItem("prop", "coconut", { x: at.x, y: y + 0.05, z: at.z });
  }
  tickWorld() {
    for (const l of layout.lamps) {
      const state = this.lamps[l.id];
      if (state.until && state.until <= this.now) {
        state.until = 0;
        state.oil = RULES.lampSeconds;
        if (this.phase === "search") this.emit("lamp_off", l, {}, { range: 14 });
      }
    }
    if (this.respawns.length && this.respawns[0].at <= this.now) {
      const { spot: spot2 } = this.respawns.shift();
      const source = layout.throwSpots.find((s) => s.id === spot2);
      this.addItem("prop", source.type, source, source.id);
    }
    while (this.prints.length && this.now - this.prints[0].at > RULES.footprintSeconds) this.prints.shift();
  }
  publicStatus(p) {
    return p.status === "well" ? "free" : p.status;
  }
  canPerceive(viewer, p) {
    if (viewer.status === "firefly") return true;
    return flat(viewer, p) < RULES.sight.far && canSeeBody(viewer, p, this.doors) && !this.isHidden(viewer, p);
  }
  canReach(p, at) {
    return sightBlock({ x: p.x, y: p.y + 1.2, z: p.z }, { x: at.x, y: Math.max(at.y, p.y) + 0.25, z: at.z }, this.doors, false) === null;
  }
  tickSteps(p) {
    if (p.lastStep && flat(p, p.lastStep) < 1.5) return;
    const first = !p.lastStep;
    p.lastStep = { x: p.x, z: p.z };
    if (first || p.forced || p.status === "well" || p.status === "firefly") return;
    for (const o of this.players) {
      if (o === p || o.bot || flat(o, p) > 12 || this.canPerceive(o, p)) continue;
      this.emit("step", p, {}, { to: o.id });
    }
  }
  entity(p) {
    const carrying = p.items.filter(Boolean).map((i) => i.type);
    return {
      id: p.id,
      x: round(p.x),
      y: round(p.y),
      z: round(p.z),
      yaw: round(p.yaw),
      pitch: round(p.pitch),
      speed: round(p.speed),
      action: p.action,
      carrying,
      firefly: p.status === "firefly",
      torch: this.torchOn(p)
    };
  }
  viewFor(id) {
    const me = this.byId.get(id);
    if (!me) return null;
    const mine = this.isYaka(me);
    const monster = this.isMonster(me);
    const entities = [];
    let yaka = null;
    for (const p of this.players) {
      if (p === me || p.status === "well") continue;
      if (!this.canPerceive(me, p)) continue;
      const e = this.entity(p);
      if (this.isMonster(p)) {
        delete e.id;
        delete e.firefly;
        delete e.torch;
        e.carrying = [];
        yaka = { ...e, type: this.yaka.type };
        continue;
      }
      if (this.isYaka(p) && this.yaka.form === "changing") {
        e.action = "changing";
        e.type = this.yaka.type;
        e.back = this.yaka.changeTo === "human";
      }
      entities.push(e);
    }
    const found = this.prompt(me);
    const view = {
      now: round(this.now),
      phase: this.phase,
      left: round(Math.max(0, this.endsAt - this.now)),
      masks: this.masks.map((m) => ({ id: m.id, placed: m.placed })),
      lamps: layout.lamps.filter((l) => this.lamps[l.id].until > this.now).map((l) => l.id),
      roster: this.players.map((p) => ({ id: p.id, status: this.publicStatus(p) })),
      bellUsed: this.bellUsed,
      entities,
      yaka,
      shots: this.shots.map((s) => ({ id: s.id, type: s.type, x: round(s.x), y: round(s.y), z: round(s.z) })),
      clouds: this.clouds.filter((c) => flat(c, me) < 30).map((c) => [round(c.x), round(c.y), round(c.z)]),
      vote: this.voteView(me),
      result: this.result,
      events: me.inbox,
      me: {
        x: me.x,
        y: me.y,
        z: me.z,
        yaw: round(me.yaw),
        tp: me.tp,
        forced: Boolean(me.forced),
        maxSpeed: this.maxSpeed(me),
        status: me.status,
        left: me.statusUntil > this.now ? round(me.statusUntil - this.now) : 0,
        items: me.items.map((i) => i ? { kind: i.kind, id: i.type } : null),
        slot: me.slot,
        ability: this.abilityCharge(me),
        action: me.action,
        prompt: found ? this.promptView(me, found) : null,
        danger: this.dangerFor(me),
        isYaka: mine,
        torch: this.torchOn(me),
        jammed: me.jamUntil > this.now,
        blind: round(Math.max(0, me.blindUntil - this.now))
      }
    };
    if (mine) {
      const y = this.yaka;
      Object.assign(view.me, {
        yakaType: y.type,
        form: y.form,
        changeTo: y.form === "changing" ? y.changeTo : void 0,
        change: y.form === "changing" ? round((this.now - y.changeStart) / RULES.changeSeconds) : 0,
        canChange: this.canChange(me),
        hits: Math.floor(y.hits * RULES.hitsToBeat / this.hitLimit),
        dark: y.type === "mahasona" ? null : round(1 - Math.max(0, y.darkAt - this.now) / RULES[y.type === "mohini" ? "flicker" : "smoke"].cooldown)
      });
      if (monster && y.type === "riri") {
        view.me.prints = this.prints.filter((s) => s.by !== me.id && flat(s, me) < 22 && Math.abs(s.y - me.y) < 4).slice(-90).map((s) => [round(s.x), round(s.y), round(s.z), round(s.yaw), round(this.now - s.at)]);
      }
    }
    if (me.seen.items !== this.itemsVersion) {
      me.seen.items = this.itemsVersion;
      view.items = [...this.items.values()].map((i) => ({ id: i.id, kind: i.kind, type: i.type, x: round(i.x), y: round(i.y), z: round(i.z), ...i.container && { yaw: round(i.yaw), pitch: i.pitch, scale: i.scale } }));
    }
    if (me.seen.containers !== this.containersVersion) {
      me.seen.containers = this.containersVersion;
      view.opened = containers.filter((c) => this.containers[c.id].open).map((c) => c.id);
    }
    if (me.seen.doors !== this.doorsVersion) {
      me.seen.doors = this.doorsVersion;
      view.doors = Object.fromEntries(Object.entries(this.doors).map(([key, d]) => [key, d.broken ? "broken" : d.open ? "open" : "closed"]));
    }
    me.inbox = [];
    return view;
  }
  abilityCharge(p) {
    if (this.isMonster(p)) {
      if (this.yaka.type === "riri") return 1;
      return round(1 - Math.max(0, this.yaka.powerAt - this.now) / this.yaka.powerWait);
    }
    return round(1 - Math.max(0, p.abilityAt - this.now) / p.abilityWait);
  }
  promptView(p, found) {
    const out = { verb: found.verb };
    if (found.mask) out.mask = found.mask;
    const seconds = this.holdSeconds(found);
    if (seconds) out.hold = p.hold ? round((this.now - p.hold.start) / seconds) : 0;
    return out;
  }
  dangerFor(p) {
    if (this.isYaka(p) || p.status !== "free" || this.yaka.form !== "yaka") return 0;
    const y = this.byId.get(this.yaka.id);
    if (y.status !== "free") return 0;
    const d = Math.hypot(p.x - y.x, p.z - y.z, (p.y - y.y) * 2);
    return round(Math.max(0, 1 - d / 13));
  }
  voteView(p) {
    if (!this.vote) return null;
    const counts = {};
    for (const choice of this.vote.votes.values()) if (choice) counts[choice] = (counts[choice] || 0) + 1;
    return {
      left: round(Math.max(0, this.vote.left)),
      cast: this.vote.votes.size,
      players: this.players.filter((o) => this.isCandidate(o)).map((o) => ({ id: o.id, votes: counts[o.id] || 0 })),
      mine: this.vote.votes.has(p.id) ? this.vote.votes.get(p.id) : void 0
    };
  }
};

// ../js/bots/bots.js
var flat2 = /* @__PURE__ */ __name((a, b) => Math.hypot(a.x - b.x, a.z - b.z), "flat");
var doorById = Object.fromEntries(layout.doors.map((d) => [d.id, d]));
var lampByRoom2 = Object.fromEntries(layout.lamps.map((l) => [l.room, l]));
var yawTo = /* @__PURE__ */ __name((from, to) => Math.atan2(-(to.x - from.x), -(to.z - from.z)), "yawTo");
var turn = /* @__PURE__ */ __name((from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from)), "turn");
var searchSpots = layout.maskSpots.map((s) => ({ id: s.id, x: s.x, y: s.y - (s.y > 3.5 ? s.y - 3.6 : s.y), z: s.z }));
var lookPlaces = [...searchSpots, ...containers.map((c) => ({ id: c.id, container: c.id, ...c.stand }))];
var Brain = class {
  static {
    __name(this, "Brain");
  }
  constructor(id, random) {
    this.id = id;
    this.random = random;
    this.path = null;
    this.step = 0;
    this.goal = null;
    this.nextPathAt = 0;
    this.thinkAt = random() * 0.4;
    this.task = null;
    this.visited = /* @__PURE__ */ new Map();
    this.fear = null;
    this.fearUntil = 0;
    this.suspicion = /* @__PURE__ */ new Map();
    this.sure = null;
    this.stuck = 0;
    this.pauseUntil = 1.5 + random() * 3;
    this.aim = null;
    this.reactAt = 0;
    this.nextChat = 8 + random() * 10;
    this.voteAt = null;
    this.hunting = null;
    this.huntUntil = 0;
    this.calmUntil = 75 + random() * 40;
    this.nextLamp = 0;
    this.ignored = /* @__PURE__ */ new Map();
    this.jitter = 0;
    this.noticed = /* @__PURE__ */ new Map();
    this.torchAt = 2 + random() * 8;
    this.hides = random() < 0.6;
  }
};
var Bots = class {
  static {
    __name(this, "Bots");
  }
  constructor(match, random = Math.random) {
    this.match = match;
    this.random = random;
    this.brains = /* @__PURE__ */ new Map();
    this.pathBudget = 0;
    this.haste = { 4: 1, 5: 0.65, 6: 0.45, 7: 0.3, 8: 0.2 }[match.players.length];
    for (const p of match.players) if (p.bot) this.add(p.id);
  }
  add(id) {
    const brain = new Brain(id, this.random);
    brain.thinkAt += this.match.now;
    brain.pauseUntil = this.match.now + 1 + this.random() * 2;
    if (this.match.now > 5) brain.calmUntil = this.match.now + 10;
    this.brains.set(id, brain);
  }
  tick(dt) {
    const m = this.match;
    if (m.result) return;
    if (m.vote) {
      this.vote(dt);
      return;
    }
    this.pathBudget = 1;
    for (const brain of this.brains.values()) {
      const p = m.byId.get(brain.id);
      brain.voteAt = null;
      if (brain.tp !== p.tp) {
        brain.tp = p.tp;
        brain.path = null;
        brain.goal = null;
        brain.task = null;
      }
      if (p.forced || p.status === "well") {
        brain.path = null;
        continue;
      }
      if (m.now >= brain.thinkAt) {
        brain.thinkAt = m.now + 0.18 + this.random() * 0.12;
        this.think(brain, p);
      }
      this.steer(brain, p, dt);
    }
  }
  vote(dt) {
    const m = this.match;
    for (const brain of this.brains.values()) {
      if (m.vote.votes.has(brain.id)) continue;
      if (brain.voteAt === null) brain.voteAt = 2 + this.random() * 6;
      brain.voteAt -= dt;
      if (brain.voteAt > 0) continue;
      const p = m.byId.get(brain.id);
      let target = null;
      if (m.isYaka(p)) {
        const others = m.players.filter((o) => o !== p && m.isCandidate(o));
        if (others.length && this.random() < 0.7) target = others[Math.floor(this.random() * others.length)].id;
      } else if (brain.sure) {
        target = brain.sure;
      } else {
        let best = 0.9;
        for (const [id, score] of brain.suspicion) {
          if (score > best) {
            best = score;
            target = id;
          }
        }
      }
      if (target && !m.isCandidate(m.byId.get(target))) target = null;
      m.command(brain.id, { name: "vote", target });
    }
  }
  think(brain, p) {
    const m = this.match;
    if (p.status === "attic" || p.status === "store") {
      this.wait(brain, p);
      return;
    }
    if (p.status === "firefly") {
      this.drift(brain, p);
      return;
    }
    if (m.isYaka(p)) {
      this.thinkYaka(brain, p);
      return;
    }
    this.observe(brain, p);
    this.useTorch(brain, p);
    this.thinkVillager(brain, p);
  }
  wait(brain, p) {
    const m = this.match;
    brain.hunting = null;
    if (m.now > brain.nextChat) {
      brain.nextChat = m.now + 15 + this.random() * 15;
      m.command(p.id, { name: "chat", id: p.status === "store" ? "notMe" : "saveMe" });
    }
    if (!brain.path && this.random() < 0.05) {
      const spots = p.status === "attic" ? layout.attic.spots : [layout.grainStore.spot];
      this.go(brain, p, spots[Math.floor(this.random() * spots.length)], 0.7);
    }
  }
  drift(brain, p) {
    const m = this.match;
    const living = m.villagers.filter((v) => v.status === "free");
    const friend = living[p.id.length % Math.max(1, living.length)];
    if (m.phase === "escape") this.go(brain, p, { x: 0, y: 0, z: -9 }, 1.5);
    else if (friend && flat2(friend, p) > 5) this.go(brain, p, friend, 2);
  }
  monsterSeen(p) {
    const m = this.match;
    if (m.yaka.form !== "yaka") return null;
    const y = m.byId.get(m.yaka.id);
    if (y === p || y.status !== "free") return null;
    const d = flat2(p, y);
    if (d < 4 && Math.abs(p.y - y.y) < 1.5 && !m.isHidden(p, y)) return y;
    return d < 17 && m.sees(p, y) ? y : null;
  }
  observe(brain, p) {
    const m = this.match;
    const y = m.byId.get(m.yaka.id);
    if (m.yaka.form === "changing" && y.status === "free" && flat2(p, y) < 14 && m.sees(p, y)) {
      const dx = y.x - p.x;
      const dz = y.z - p.z;
      const front = (-Math.sin(p.yaw) * dx - Math.cos(p.yaw) * dz) / (Math.hypot(dx, dz) || 1);
      if (front > 0.2 && brain.sure !== y.id) {
        brain.sure = y.id;
        m.command(p.id, { name: "chat", id: "thatIsYaka" });
      }
    }
    const seen = this.monsterSeen(p);
    if (!seen) return;
    if (!brain.fear) brain.reactAt = m.now + 0.25 + this.random() * 0.4;
    brain.fear = { x: seen.x, y: seen.y, z: seen.z };
    brain.fearUntil = m.now + 5;
    for (const o of m.players) {
      if (o === p || o.status !== "free" || m.isMonster(o)) continue;
      if (flat2(o, p) < 14 && m.sees(p, o)) brain.suspicion.set(o.id, -5);
      else if (!brain.sure) brain.suspicion.set(o.id, Math.min(3, (brain.suspicion.get(o.id) || 0) + 0.02));
    }
  }
  thinkVillager(brain, p) {
    const m = this.match;
    const seen = this.monsterSeen(p);
    if (brain.fear && m.now > brain.fearUntil) brain.fear = null;
    if (seen && m.now >= brain.reactAt && this.fight(brain, p, seen)) return;
    if (m.phase === "escape") {
      this.escape(brain, p, seen);
      return;
    }
    if (seen && m.now >= brain.reactAt && flat2(p, seen) < 11) {
      this.flee(brain, p, seen);
      return;
    }
    if (this.lieLow(brain, p)) return;
    if (m.now < brain.pauseUntil) return;
    if (this.grabNearby(brain, p)) return;
    if (this.lightRoom(brain, p)) return;
    if (this.rescue(brain, p)) return;
    if (this.deliver(brain, p)) return;
    if (this.accuse(brain, p)) return;
    this.useSmoke(brain, p);
    this.search(brain, p);
  }
  useTorch(brain, p) {
    const m = this.match;
    if (m.now < brain.torchAt) return;
    brain.torchAt = m.now + 0.8 + this.random() * 1.6;
    const wanted = !brain.fear && m.isDark(p);
    if (wanted !== p.torch) m.command(p.id, { name: "torch" });
  }
  lieLow(brain, p) {
    const m = this.match;
    if (!brain.hides || !brain.fear || p.torch || !m.isDark(p) || flat2(p, brain.fear) < 5) return false;
    if (brain.task === "flee" && brain.path) return true;
    brain.path = null;
    brain.task = "hide";
    return true;
  }
  fight(brain, p, foe) {
    const m = this.match;
    const d = flat2(p, foe);
    if (d > 9 || !canSee(p, foe, m.doors)) return false;
    const lead = d / 14;
    const target = { x: foe.x - Math.sin(foe.yaw) * foe.speed * lead, z: foe.z - Math.cos(foe.yaw) * foe.speed * lead };
    const ready2 = m.abilityReady(p);
    const special = p.role === "fisher" && ready2 && d < 8 || p.role === "achchi" && ready2 && d < 5.5;
    const armed = p.items.some((i) => i && i.kind === "prop");
    if (!special && !armed) return false;
    if (this.random() < 0.3) return false;
    brain.aim = { yaw: yawTo(p, target) + (this.random() - 0.5) * 0.2, until: m.now + 0.5 };
    p.yaw = brain.aim.yaw;
    p.pitch = Math.max(-0.4, -0.12 + d * 0.012);
    m.command(p.id, { name: special ? "ability" : "throw" });
    p.pitch = 0;
    return false;
  }
  escape(brain, p, seen) {
    const m = this.match;
    if (m.doors.cellar.open) {
      if (seen && flat2(p, seen) < 5 && this.random() < 0.3) this.flee(brain, p, seen);
      else this.go(brain, p, { x: 0, y: -3.2, z: -22 }, 1.5, seen);
      return;
    }
    if (seen && flat2(p, seen) < (p.hold ? 4.5 : 7)) {
      p.hold = null;
      this.flee(brain, p, seen);
      return;
    }
    if (p.hold) return;
    const door2 = layout.cellarDoor;
    if (flat2(p, door2) < 1.6 && Math.abs(p.y) < 1) {
      brain.path = null;
      p.yaw = yawTo(p, door2);
      m.command(p.id, { name: "use", down: true });
      return;
    }
    brain.task = "openCellar";
    this.go(brain, p, { x: 0, y: 0, z: door2.z + 1 }, 0.5, seen);
  }
  flee(brain, p, foe) {
    const m = this.match;
    if (brain.task === "flee" && brain.path && m.now < brain.nextPathAt + 0.6) return;
    let best = null;
    let bestScore = -Infinity;
    for (let i = 0; i < 7; i += 1) {
      const n = randomNode(this.random, (q) => q.y > -1 && flat2(q, p) < 20 && flat2(q, p) > 5 && roomAt(q.x, q.y, q.z) !== "grainStore" && roomAt(q.x, q.y, q.z) !== "attic");
      if (!n) continue;
      const score = flat2(n, foe) - flat2(n, p) * 0.35 + (canSee(foe, n, m.doors) ? 0 : 4);
      if (score > bestScore) {
        bestScore = score;
        best = n;
      }
    }
    if (best) {
      brain.task = "flee";
      this.go(brain, p, best, 1.2, foe, true);
      if (m.now > brain.nextChat) {
        brain.nextChat = m.now + 10 + this.random() * 10;
        m.command(p.id, { name: "chat", id: "run" });
      }
    }
  }
  freeSlot(p) {
    return p.items.indexOf(null);
  }
  grabNearby(brain, p) {
    const m = this.match;
    const spare = this.freeSlot(p) >= 0;
    const spareProp = p.items.findIndex((i) => i && i.kind === "prop") >= 0;
    const props2 = p.items.filter((i) => i && i.kind === "prop").length;
    let best = null;
    let bestD = Infinity;
    for (const item of m.items.values()) {
      if ((brain.ignored.get(item.id) || 0) > m.now) continue;
      if (Math.abs(item.y - p.y) > 1.6) continue;
      const mask = item.kind === "mask";
      if (mask ? !spare && !spareProp : !spare || props2 >= (m.phase === "escape" ? 2 : 1)) continue;
      const d = flat2(item, p) * (mask ? 0.6 : 1.4);
      if (d > (mask ? 3 : 7) || d >= bestD) continue;
      if (mask && !this.notices(brain, item)) continue;
      const shown = reachPoint(item);
      if (flat2(shown, p) > 1.8 && !canSee(p, { x: shown.x, y: shown.y - 0.9, z: shown.z }, m.doors)) continue;
      best = item;
      bestD = d;
    }
    if (!best) return false;
    const at = reachPoint(best);
    if (flat2(at, p) < 1.75 && m.canReach(p, at)) {
      p.yaw = yawTo(p, at);
      m.take(p, best);
      brain.pauseUntil = m.now + 0.4 + this.random() * 0.5;
      if (best.kind === "mask" && this.random() < 0.5) m.command(p.id, { name: "chat", id: "foundMask" });
      brain.path = null;
      return true;
    }
    if (brain.task !== `item${best.id}`) {
      brain.task = `item${best.id}`;
      brain.taskSince = m.now;
    } else if (m.now - brain.taskSince > 8) {
      brain.ignored.set(best.id, m.now + 30);
      return false;
    }
    this.go(brain, p, { x: at.x, y: p.y, z: at.z }, 1.2);
    return true;
  }
  notices(brain, item) {
    const m = this.match;
    if (!brain.noticed.has(item.id)) brain.noticed.set(item.id, m.now + (this.random() < 0.4 ? 0 : 8 + this.random() * 22));
    return m.now >= brain.noticed.get(item.id);
  }
  lightRoom(brain, p) {
    const m = this.match;
    const room = roomAt(p.x, p.y, p.z);
    const lamp2 = lampByRoom2[room];
    if (!lamp2 || m.now < brain.nextLamp) return false;
    const state = m.lamps[lamp2.id];
    if (state.until > m.now || state.readyAt > m.now) return false;
    if (flat2(lamp2, p) < 1.8) {
      p.yaw = yawTo(p, lamp2);
      m.lightLamp(p, lamp2);
      brain.nextLamp = m.now + 14 + this.random() * 22;
      return true;
    }
    if (flat2(lamp2, p) > 7) return false;
    if (brain.task !== lamp2.id) {
      brain.task = lamp2.id;
      brain.taskSince = m.now;
    } else if (m.now - brain.taskSince > 6) {
      brain.nextLamp = m.now + 20;
      return false;
    }
    this.go(brain, p, { x: lamp2.x, y: p.y, z: lamp2.z }, 1.3);
    return true;
  }
  rescue(brain, p) {
    const m = this.match;
    if (!m.prisoners().length) return false;
    const enclosed = roomAt(p.x, p.y, p.z) === "attic";
    const door2 = layout.attic.release;
    const helpers = m.players.filter((o) => o.status === "free" && !m.isMonster(o)).sort((a, b) => flat2(a, door2) - flat2(b, door2));
    if (!enclosed && helpers.indexOf(p) > 1) return false;
    if (brain.fear && flat2(brain.fear, door2) < 8) return false;
    const target = doorById[layout.attic.door];
    if (flat2(p, target) < 1.7 && Math.abs(p.y - target.y) < 1) {
      brain.path = null;
      p.yaw = yawTo(p, target);
      if (!p.hold) m.command(p.id, { name: "use", down: true });
      return true;
    }
    brain.task = "rescue";
    this.go(brain, p, enclosed ? { x: target.x, y: target.y, z: target.z - 1.1 } : door2, 0.5, brain.fear);
    return true;
  }
  deliver(brain, p) {
    const m = this.match;
    const index = p.items.findIndex((i) => i && i.kind === "mask");
    if (index < 0) return false;
    const masks = p.items.filter((i) => i && i.kind === "mask").length;
    const missing = m.masks.filter((k) => !k.placed).length;
    if (masks === 1 && missing > 2 && this.freeSlot(p) >= 0 && m.isYaka(p) && this.random() < 0.02) return false;
    const mask = p.items[index].type;
    const slot = layout.cellarDoor.slots.find((s) => s.mask === mask);
    const stand = { x: Math.max(-2, Math.min(2, slot.x)), y: 0, z: -10.4 };
    if (flat2(p, stand) < 0.9 && Math.abs(p.y) < 1) {
      p.slot = index;
      p.yaw = yawTo(p, slot);
      p.pitch = Math.atan2(slot.y - 1.55, flat2(p, slot));
      m.command(p.id, { name: "use", down: true });
      p.pitch = 0;
      brain.pauseUntil = m.now + 0.8 + this.random();
      brain.path = null;
      return true;
    }
    brain.task = "deliver";
    this.go(brain, p, stand, 0.4, brain.fear);
    return true;
  }
  accuse(brain, p) {
    const m = this.match;
    if (!brain.sure || m.bellUsed || m.phase !== "search") return false;
    const known = m.byId.get(brain.sure);
    if (!known) return false;
    if (flat2(p, layout.bell) < 2) {
      p.yaw = yawTo(p, layout.bell);
      m.command(p.id, { name: "use", down: true });
      return true;
    }
    brain.task = "bell";
    this.go(brain, p, { x: layout.bell.x, y: 0, z: layout.bell.z + 1.4 }, 0.8, brain.fear);
    return true;
  }
  useSmoke(brain, p) {
    const m = this.match;
    if (p.role === "adura" && m.abilityReady(p) && this.random() < 0.01) m.command(p.id, { name: "ability" });
    if (p.role === "drummer" && m.abilityReady(p) && this.random() < 6e-3 && m.players.some((o) => o !== p && o.status === "free" && flat2(o, p) < 7)) m.command(p.id, { name: "ability" });
  }
  search(brain, p) {
    const m = this.match;
    if (brain.task === "search" && brain.goal) {
      if (brain.path) return;
      if (this.openGoal(brain, p)) return;
      if (flat2(p, brain.goal) < 3) brain.visited.set(brain.goalId, m.now);
      else brain.visited.set(brain.goalId, m.now - 200);
      brain.pauseUntil = m.now + 2.5 + this.random() * 4;
      brain.task = null;
      brain.lookAround = brain.pauseUntil - 0.6;
      return;
    }
    let best = null;
    let bestScore = Infinity;
    for (const s of lookPlaces) {
      if (s.container && m.containers[s.container].open) continue;
      const last = brain.visited.get(s.id);
      const score = flat2(p, s) * 0.7 + Math.abs(p.y - s.y) * 3 + this.random() * 14 + (last === void 0 ? 0 : Math.max(0, 260 - (m.now - last)) * 0.4);
      if (score < bestScore) {
        bestScore = score;
        best = s;
      }
    }
    brain.task = "search";
    brain.goalId = best.id;
    this.go(brain, p, best, best.container ? 0.6 : 1.5, brain.fear, true);
  }
  openGoal(brain, p) {
    const m = this.match;
    const state = m.containers[brain.goalId];
    if (!state || state.open) return false;
    const { front } = containerById[brain.goalId];
    if (flat2(p, front) > RULES.reach || Math.abs(front.y - p.y) > 1.6 || !m.canReach(p, front)) return false;
    p.yaw = yawTo(p, front);
    const before = new Set(m.items.keys());
    m.openContainer(p, brain.goalId);
    for (const id of m.items.keys()) if (!before.has(id)) brain.noticed.set(id, m.now + 0.6);
    brain.visited.set(brain.goalId, m.now);
    brain.task = null;
    brain.pauseUntil = m.now + 0.9 + this.random();
    return true;
  }
  thinkYaka(brain, p) {
    const m = this.match;
    const y = m.yaka;
    if (y.form === "changing") return;
    if (y.form === "yaka") {
      this.hunt(brain, p);
      return;
    }
    this.useTorch(brain, p);
    const prey = this.pickPrey(brain, p);
    if (prey && m.now > brain.calmUntil) {
      if (this.snuff(brain, p)) return;
      if (m.canChange(p)) {
        brain.hunting = prey.id;
        brain.huntUntil = m.now + 16 + this.random() * 10;
        brain.path = null;
        m.command(p.id, { name: "change" });
        return;
      }
    } else if (m.now > brain.calmUntil && this.stalk(brain, p)) {
      return;
    }
    if (m.now < brain.pauseUntil) return;
    if (this.grabNearby(brain, p)) return;
    const masks = p.items.filter((i) => i && i.kind === "mask").length;
    if (masks) {
      if (brain.maskPlan === void 0 || m.now > brain.maskPlanUntil) {
        brain.maskPlan = this.random() < 0.6 ? "place" : "hide";
        brain.maskPlanUntil = m.now + 70;
        const spot2 = searchSpots[Math.floor(this.random() * searchSpots.length)];
        brain.hideAt = spot2;
      }
      if (brain.maskPlan === "place") {
        this.deliver(brain, p);
        return;
      }
      if (flat2(p, brain.hideAt) < 1.8) {
        p.slot = p.items.findIndex((i) => i && i.kind === "mask");
        m.command(p.id, { name: "drop" });
        for (const item of m.items.values()) if (item.kind === "mask" && flat2(item, p) < 2.5) brain.ignored.set(item.id, m.now + 200);
        brain.maskPlan = void 0;
        brain.path = null;
        return;
      }
      brain.task = "hide";
      this.go(brain, p, brain.hideAt, 1.4);
      return;
    }
    if (m.masks.filter((k) => !k.placed).length <= 1) {
      this.guard(brain, p);
      return;
    }
    if (this.lightRoom(brain, p)) return;
    this.search(brain, p);
  }
  guard(brain, p) {
    if (brain.task === "guard") {
      if (brain.path) return;
      brain.task = null;
      brain.pauseUntil = this.match.now + 2 + this.random() * 4;
      return;
    }
    const spots = [{ x: 0, y: 0, z: -8 }, { x: -2, y: 0, z: -10 }, { x: 2, y: 0, z: -7.5 }, { x: 0, y: 0, z: -3 }, { x: 7, y: 0, z: -8.5 }];
    brain.task = "guard";
    this.go(brain, p, spots[Math.floor(this.random() * spots.length)], 1, null, true);
  }
  pickPrey(brain, p) {
    const m = this.match;
    let best = null;
    let bestD = 9;
    const near2 = m.players.filter((o) => o !== p && o.status === "free");
    for (const o of near2) {
      const d = flat2(o, p);
      if (d >= bestD || Math.abs(o.y - p.y) > 1.5 || !m.sees(p, o)) continue;
      const witnesses = near2.filter((w) => w !== o && flat2(w, p) < 13 && m.sees(w, p)).length;
      const late = m.endsAt - m.now < 240 || m.masks.filter((k) => !k.placed).length <= 2;
      if (witnesses > (late ? 1 : 0)) continue;
      best = o;
      bestD = d;
    }
    return best;
  }
  snuff(brain, p) {
    const m = this.match;
    const room = roomAt(p.x, p.y, p.z);
    const lamp2 = lampByRoom2[room];
    if (!lamp2 || !m.isLit(room) || flat2(lamp2, p) > 8) return false;
    if (flat2(lamp2, p) < 1.8) {
      p.yaw = yawTo(p, lamp2);
      m.snuffLamp(p, lamp2);
      brain.path = null;
      return true;
    }
    if (brain.task !== "snuff") {
      brain.task = "snuff";
      brain.taskSince = m.now;
    } else if (m.now - brain.taskSince > 7) return false;
    this.go(brain, p, { x: lamp2.x, y: p.y, z: lamp2.z }, 1.3);
    return true;
  }
  useDark(brain, p, target) {
    const m = this.match;
    if (m.yaka.darkAt > m.now) return;
    const d = flat2(p, target);
    const { lamps: lamps2, torches } = m.lightsNear(p);
    const smoke = m.yaka.type === "riri" && d < 5 && target.items.some((i) => i && i.kind === "prop");
    const flicker = m.yaka.type === "mohini" && d < 10 && lamps2.length + torches.length > 0;
    if ((smoke || flicker) && this.random() < 0.12) m.command(p.id, { name: "torch" });
  }
  stalk(brain, p) {
    const m = this.match;
    const near2 = m.players.filter((o) => o !== p && o.status === "free");
    if (!near2.length) return false;
    if (brain.task === "stalk" && brain.path) return true;
    if (this.random() > 0.12) return false;
    const target = near2[Math.floor(this.random() * near2.length)];
    brain.task = "stalk";
    this.go(brain, p, target, 3);
    return true;
  }
  hunt(brain, p) {
    const m = this.match;
    if (m.findCatch(p)) {
      brain.lastSeen = null;
      brain.calmUntil = m.now + (85 + this.random() * 50) * this.haste;
      brain.sated = m.phase === "search";
      if (this.random() < 0.6) m.command(p.id, { name: "use", down: true });
      return;
    }
    if (brain.sated && m.now > brain.huntUntil + 25) brain.sated = false;
    const near2 = m.players.filter((o) => o !== p && o.status === "free");
    let target = null;
    let bestD = Infinity;
    for (const o of near2) {
      const d = flat2(o, p) + Math.abs(o.y - p.y) * 3;
      const visible = d < (m.torchOn(o) ? 28 : 20) && m.sees(p, o);
      const known = visible || m.yaka.type === "riri" && d < 14 || m.yaka.type === "mohini" && o.id === brain.hunting && d < 9;
      if (!known || d >= bestD || brain.sated && d > 4) continue;
      target = o;
      bestD = d;
    }
    if (target) {
      brain.hunting = target.id;
      brain.lastSeen = { x: target.x, y: target.y, z: target.z };
      if (m.phase === "search" && m.now > brain.huntUntil) brain.sated = true;
      const lined = canSee(p, target, m.doors);
      this.useDark(brain, p, target);
      const d = flat2(p, target);
      p.yaw += turn(p.yaw, yawTo(p, target)) * 0.7;
      if (m.yaka.type === "mahasona" && m.abilityReady(p) && lined && d > 3 && d < 8.5 && this.random() < 0.25) {
        p.yaw = yawTo(p, target);
        m.command(p.id, { name: "ability" });
        return;
      }
      if (m.yaka.type === "mohini" && m.abilityReady(p) && !lined && this.random() < 0.6) {
        p.yaw = yawTo(p, target);
        m.command(p.id, { name: "ability" });
      }
      brain.task = "hunt";
      this.go(brain, p, target, 0.3, null, m.now > brain.nextPathAt);
      return;
    }
    if (m.phase === "escape") {
      if (brain.path) return;
      const options = [{ x: 0, y: 0, z: -8 }, { x: 0, y: 0, z: -3 }];
      if (m.doors.cellar.open) options.push({ x: 0, y: -3.2, z: -21 }, { x: 0, y: -3.2, z: -24 }, { x: 0, y: -3.2, z: -21 });
      this.go(brain, p, options[Math.floor(this.random() * options.length)], 1);
      return;
    }
    if (brain.lastSeen && m.now < brain.huntUntil) {
      if (flat2(p, brain.lastSeen) < 1.5) brain.lastSeen = null;
      else this.go(brain, p, brain.lastSeen, 1);
      return;
    }
    const watched = near2.some((o) => flat2(o, p) < 18 && m.sees(o, p));
    if (!watched && m.phase === "search" && this.snuff(brain, p)) return;
    if (watched && brain.sated && m.yaka.type === "riri" && m.yaka.darkAt <= m.now) m.command(p.id, { name: "torch" });
    if (!watched && m.canChange(p)) {
      brain.path = null;
      brain.lastSeen = null;
      brain.calmUntil = m.now + (75 + this.random() * 45) * this.haste;
      brain.sated = false;
      m.command(p.id, { name: "change" });
      return;
    }
    if (!brain.path) {
      const spot2 = searchSpots[Math.floor(this.random() * searchSpots.length)];
      this.go(brain, p, spot2, 1.5);
    }
  }
  go(brain, p, to, near2 = 1, avoid = null, force = false) {
    const m = this.match;
    const same = brain.goal && Math.hypot(brain.goal.x - to.x, brain.goal.z - to.z) < 0.8 && Math.abs(brain.goal.y - to.y) < 1;
    if (brain.path && same && !force) return;
    if (m.now < brain.nextPathAt || this.pathBudget <= 0) return;
    this.pathBudget -= 1;
    const locked = /* @__PURE__ */ __name((id) => {
      const d = m.doors[id];
      if (d.locked || id === "cellar" && !d.open) return true;
      return id === layout.attic.door && p.status === "attic";
    }, "locked");
    brain.nextPathAt = m.now + (brain.task === "hunt" || avoid && m.phase === "escape" ? 0.45 : 0.9);
    brain.goal = { x: to.x, y: to.y, z: to.z };
    brain.near = near2;
    brain.path = findPath(p, to, locked, avoid);
    brain.step = 1;
    brain.stuck = 0;
  }
  clearWay(a, b, doors2) {
    if (Math.abs(a.y - b.y) > 0.25) return false;
    const d = flat2(a, b);
    for (let t = 0.3; t < d; t += 0.3) {
      if (!isFree(a.x + (b.x - a.x) * t / d, a.z + (b.z - a.z) * t / d, a.y, doors2, 0.34)) return false;
    }
    return true;
  }
  steer(brain, p, dt) {
    const m = this.match;
    if (p.hold) {
      p.speed = 0;
      return;
    }
    if (!brain.path) {
      p.speed = 0;
      if (brain.lookAround > m.now) p.yaw += Math.sin(m.now * 1.3 + brain.goal?.x || 0) * dt * 1.8;
      return;
    }
    const path = brain.path;
    while (brain.step < path.length && flat2(p, path[brain.step]) < 0.4) brain.step += 1;
    const end = path[path.length - 1];
    if (brain.step >= path.length || flat2(p, brain.goal) < brain.near && Math.abs(p.y - brain.goal.y) < 1.4 || flat2(p, end) < 0.35) {
      brain.path = null;
      p.speed = 0;
      return;
    }
    let ahead = brain.step;
    for (let i = Math.min(path.length - 1, brain.step + 6); i > brain.step; i -= 1) {
      if (this.clearWay(p, path[i], m.doors)) {
        ahead = i;
        break;
      }
    }
    brain.step = ahead;
    for (let i = brain.step; i < Math.min(path.length, brain.step + 4); i += 1) {
      const id = path[i].door;
      if (id && !m.doors[id].open && !m.doors[id].broken && flat2(p, doorById[id]) < 1.6) m.setDoor(p, id, true);
    }
    const target = path[brain.step];
    let dx = target.x - p.x;
    let dz = target.z - p.z;
    if (brain.jitter > 0) {
      brain.jitter -= dt;
      const c = Math.cos(brain.jitterAngle);
      const s = Math.sin(brain.jitterAngle);
      [dx, dz] = [dx * c - dz * s, dx * s + dz * c];
    }
    if (!(brain.aim && brain.aim.until > m.now)) p.yaw += turn(p.yaw, Math.atan2(-dx, -dz)) * Math.min(1, dt * 9);
    const hurry = m.phase === "escape" || brain.fear || m.isMonster(p) || brain.task === "rescue";
    const travelled = m.walk(p, dx, dz, dt, hurry ? 1 : 0.72);
    if (travelled < m.maxSpeed(p) * dt * 0.25 && m.maxSpeed(p) > 0) {
      brain.stuck += dt;
      if (brain.stuck > 0.6 && brain.jitter <= 0) {
        brain.jitter = 0.35;
        brain.jitterAngle = (this.random() < 0.5 ? -1 : 1) * (1.2 + this.random());
      }
      if (brain.stuck > 2.4) {
        brain.path = null;
        brain.stuck = 0;
        if (brain.goalId) brain.visited.set(brain.goalId, m.now);
      }
    } else {
      brain.stuck = Math.max(0, brain.stuck - dt * 2);
    }
  }
};

// ../js/core/runner.js
var STEP2 = 1 / 30;
var LOADING_LIMIT = 25;
var REVEAL = 4.5;
var Runner = class {
  static {
    __name(this, "Runner");
  }
  constructor({ onStarted, onViews }) {
    this.onStarted = onStarted;
    this.onViews = onViews;
    this.match = null;
    this.bots = null;
    this.loading = /* @__PURE__ */ new Set();
    this.away = /* @__PURE__ */ new Set();
    this.timer = null;
  }
  start(players) {
    this.stop();
    prepareNavigation();
    this.match = new Match({ players });
    this.bots = new Bots(this.match);
    this.away.clear();
    this.loading.clear();
    for (const p of this.match.players) if (!p.bot) this.loading.add(p.id);
    this.begunAt = performance.now();
    this.readyAt = null;
    this.last = this.begunAt;
    this.owed = 0;
    this.ticks = 0;
    this.onStarted(this.match.players.map((p) => ({ id: p.id, name: p.name, role: p.role, look: p.look })));
    this.publish();
    this.timer = setInterval(() => this.loop(), 1e3 / 30);
  }
  stop() {
    clearInterval(this.timer);
    this.timer = null;
  }
  publish() {
    const present = this.match.players.filter((p) => !p.bot && !this.away.has(p.id));
    this.onViews(present.map((p) => [p.id, this.match.viewFor(p.id)]));
  }
  waiting(now) {
    if (this.readyAt === null) {
      if (this.loading.size && now - this.begunAt < LOADING_LIMIT * 1e3) return true;
      this.readyAt = now;
    }
    return now - this.readyAt < REVEAL * 1e3;
  }
  loop() {
    const now = performance.now();
    if (this.waiting(now)) {
      this.last = now;
      this.ticks += 1;
      if (this.ticks % 15 === 0) this.publish();
      return;
    }
    this.owed = Math.min(this.owed + (now - this.last) / 1e3, 1.5);
    this.last = now;
    while (this.owed >= STEP2) {
      this.owed -= STEP2;
      this.onStep?.();
      this.bots.tick(STEP2);
      this.match.tick(STEP2);
      this.ticks += 1;
      if (this.match.result) this.stop();
      if (this.ticks % 2 === 0 || this.match.result) this.publish();
      if (this.match.result) return;
    }
  }
  input(id, data) {
    this.loading.delete(id);
    this.match?.input(id, data);
  }
  command(id, message) {
    this.match?.command(id, message);
  }
  leave(id) {
    if (!this.match?.replaceWithBot(id)) return;
    this.loading.delete(id);
    this.bots.add(id);
  }
  setAway(id, away) {
    const player = this.match?.byId.get(id);
    if (!player) return;
    if (away) {
      this.away.add(id);
      player.hold = null;
      player.speed = 0;
      return;
    }
    this.away.delete(id);
    player.seen = { items: 0, doors: 0, containers: 0 };
    player.inbox = [];
  }
};

// ../js/net/delta.js
var PASSING = ["items", "doors", "opened", "events"];
var difference = /* @__PURE__ */ __name((known, value, skipped = []) => {
  const changed = {};
  const gone = [];
  for (const [key, entry] of Object.entries(value)) {
    if (entry === void 0 || skipped.includes(key)) continue;
    const text = JSON.stringify(entry);
    if (known.get(key) === text) continue;
    known.set(key, text);
    changed[key] = entry;
  }
  for (const key of [...known.keys()]) {
    if (value[key] !== void 0) continue;
    known.delete(key);
    gone.push(key);
  }
  return { changed, gone };
}, "difference");
var ViewWriter = class {
  static {
    __name(this, "ViewWriter");
  }
  constructor() {
    this.view = /* @__PURE__ */ new Map();
    this.me = /* @__PURE__ */ new Map();
  }
  write({ me, ...view }) {
    const out = { t: "v" };
    const outer = difference(this.view, view, PASSING);
    const inner = difference(this.me, me);
    if (Object.keys(outer.changed).length) out.d = outer.changed;
    if (outer.gone.length) out.dg = outer.gone;
    if (Object.keys(inner.changed).length) out.m = inner.changed;
    if (inner.gone.length) out.mg = inner.gone;
    if (view.items) out.items = view.items;
    if (view.doors) out.doors = view.doors;
    if (view.opened) out.opened = view.opened;
    if (view.events.length) out.events = view.events;
    return out;
  }
};

// room.js
var HOST = "host";
var IDLE_SECONDS = 3600;
var MESSAGE_LIMIT = 4096;
var MESSAGES_PER_SECOND = 60;
var QUEUE_LIMIT = 6;
var cleanName = /* @__PURE__ */ __name((name) => String(name ?? "").replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, 14), "cleanName");
var Room = class {
  static {
    __name(this, "Room");
  }
  constructor({ code }) {
    this.code = code;
    this.players = [];
    this.playing = false;
    this.nextGuest = 1;
    this.nextBot = 1;
    this.touchedAt = Date.now();
    this.loadingUntil = 0;
    this.pulse = null;
    this.runner = new Runner({
      onStarted: /* @__PURE__ */ __name((players) => this.started(players), "onStarted"),
      onViews: /* @__PURE__ */ __name((views) => this.views(views), "onViews")
    });
    this.runner.onStep = () => this.applyQueued();
  }
  attach(link) {
    link.player = null;
    link.count = 0;
    link.countFrom = Date.now();
  }
  receive(link, text) {
    if (typeof text !== "string" || text.length > MESSAGE_LIMIT) return;
    const now = Date.now();
    if (now - link.countFrom > 1e3) {
      link.count = 0;
      link.countFrom = now;
    }
    link.count += 1;
    if (link.count > MESSAGES_PER_SECOND) return;
    let message;
    try {
      message = JSON.parse(text);
    } catch {
      return;
    }
    if (!message || typeof message !== "object") return;
    const { player } = link;
    if (!player) {
      this.enter(link, message);
      return;
    }
    player.heardAt = now;
    if (message.t !== "beat") this.touchedAt = now;
    if (message.t === "in") this.queue(player, message.d);
    else if (message.t === "cmd") this.command(player, message.c);
    else if (message.t === "role") this.pickRole(player, message.role);
    else if (message.t === "peer") this.setPeer(player, message.id);
    else if (message.t === "bye") this.leave(player);
    else if (player.isHost) this.hostMessage(message);
  }
  hostMessage(message) {
    if (message.t === "addBot") this.addBot(message.names);
    else if (message.t === "removeBot") this.removeBot(message.id);
    else if (message.t === "start") this.start();
  }
  enter(link, message) {
    if (message.t === "create") {
      if (this.players.length) this.refuse(link, "taken");
      else {
        this.pulse = setInterval(() => this.beat(), 2e3);
        this.welcome(link, this.addPlayer({ id: HOST, name: message.name, isHost: true }));
      }
    } else if (message.t === "resume") this.resume(link, message);
    else if (message.t === "hello") {
      if (!this.players.length) this.refuse(link, "none");
      else if (this.playing) this.refuse(link, "started");
      else if (!this.makeSpace()) this.refuse(link, "full");
      else {
        const player = this.addPlayer({ id: `guest${this.nextGuest}`, name: message.name });
        this.nextGuest += 1;
        this.toastAll("toast.playerJoined", { name: player.name }, player);
        this.welcome(link, player);
      }
    }
  }
  welcome(link, player) {
    this.join(link, player);
    this.send(player, { t: "welcome", me: player.id, token: player.token });
    this.announce();
  }
  resume(link, { id, token }) {
    const player = this.players.find((p) => p.id === id && !p.isBot);
    if (!player || player.token !== token) {
      this.refuse(link, "gone");
      return;
    }
    const old = player.link;
    this.join(link, player);
    if (old) {
      old.player = null;
      old.close();
    }
    this.send(player, { t: "welcome", me: player.id, token: player.token });
    this.runner.setAway(player.id, false);
    if (this.playing) this.send(player, { t: "peers", peers: this.peerList(player.id) });
    else this.announce();
  }
  join(link, player) {
    link.player = player;
    player.link = link;
    player.heardAt = Date.now();
    player.lostAt = null;
    player.writer = new ViewWriter();
    player.queue = [];
  }
  detach(link) {
    const { player } = link;
    if (!player || player.link !== link) return;
    player.link = null;
    player.lostAt = Date.now();
    this.runner.setAway(player.id, true);
  }
  refuse(link, reason) {
    link.send(JSON.stringify({ t: "refused", reason }));
    link.close();
  }
  addPlayer({ id, name, isHost = false, isBot = false }) {
    const role = this.spareRole();
    const player = { id, name: this.uniqueName(cleanName(name) || "?"), role, isHost, isBot, peerId: null, link: null, lostAt: null, token: isBot ? null : crypto.randomUUID() };
    this.players.push(player);
    return player;
  }
  spareRole() {
    const counts = ROLES.map((r) => this.players.filter((p) => p.role === r).length);
    const least = Math.min(...counts);
    const free = ROLES.filter((r, i) => counts[i] === least);
    return free[Math.floor(Math.random() * free.length)];
  }
  settleRoles() {
    const seats = roleSeats(this.players.length);
    for (const role of ROLES) {
      const holders = this.players.filter((p) => p.role === role).sort((a, b) => Number(a.isBot) - Number(b.isBot));
      for (const player of holders.slice(seats)) player.role = this.spareRole();
    }
  }
  uniqueName(name) {
    const used = new Set(this.players.map((p) => p.name));
    let result = name;
    for (let n = 2; used.has(result); n += 1) result = `${name} ${n}`;
    return result;
  }
  makeSpace() {
    if (this.players.length < RULES.maxPlayers) return true;
    const bot = this.players.findLast((p) => p.isBot);
    if (!bot) return false;
    this.players = this.players.filter((p) => p !== bot);
    return true;
  }
  addBot(names) {
    if (this.playing || this.players.length >= RULES.maxPlayers) return;
    const used = new Set(this.players.map((p) => p.name));
    const offered = Array.isArray(names) ? names.slice(0, 12).map(cleanName).filter(Boolean) : [];
    const name = offered.find((n) => !used.has(n)) || `Bot ${this.nextBot}`;
    this.addPlayer({ id: `bot${this.nextBot}`, name, isBot: true });
    this.nextBot += 1;
    this.announce();
  }
  removeBot(id) {
    if (this.playing) return;
    this.players = this.players.filter((p) => !(p.id === id && p.isBot));
    this.announce();
  }
  pickRole(player, role) {
    if (this.playing || !ROLES.includes(role)) return;
    if (player.role === role) return;
    const holders = this.players.filter((p) => p.role === role);
    const bot = holders.find((p) => p.isBot);
    if (!bot && holders.length >= roleSeats(this.players.length)) return;
    if (bot) bot.role = player.role;
    player.role = role;
    this.announce();
  }
  setPeer(player, id) {
    if (typeof id !== "string" || id.length > 64) return;
    player.peerId = id;
    for (const p of this.players) this.send(p, { t: "peers", peers: this.peerList(p.id) });
  }
  peerList(except) {
    return this.players.filter((p) => p.peerId && p.id !== except).map((p) => ({ id: p.id, peerId: p.peerId }));
  }
  lobbyFor(id) {
    return {
      code: this.code,
      min: RULES.minPlayers,
      max: RULES.maxPlayers,
      seats: roleSeats(this.players.length),
      players: withLooks(this.players).map((p) => ({ id: p.id, name: p.name, role: p.role, look: p.look, isHost: p.isHost, isBot: p.isBot, isMe: p.id === id }))
    };
  }
  announce() {
    if (this.playing) return;
    this.settleRoles();
    for (const p of this.players) this.send(p, { t: "lobby", me: p.id, lobby: this.lobbyFor(p.id), peers: this.peerList(p.id) });
  }
  toastAll(key, params, except = null) {
    for (const p of this.players) if (p !== except) this.send(p, { t: "toast", key, params });
  }
  send(player, message) {
    player.link?.send(JSON.stringify(message));
  }
  leave(player) {
    if (!this.players.includes(player)) return;
    const { link } = player;
    player.link = null;
    if (link) {
      link.player = null;
      link.close();
    }
    if (player.isHost) {
      this.end();
      return;
    }
    this.players = this.players.filter((p) => p !== player);
    this.toastAll("toast.playerLeft", { name: player.name });
    if (this.playing) this.runner.leave(player.id);
    else this.announce();
  }
  end() {
    clearInterval(this.pulse);
    this.pulse = null;
    this.runner.stop();
    this.playing = false;
    const { players } = this;
    this.players = [];
    for (const p of players) {
      this.send(p, { t: "closed" });
      if (p.link) p.link.player = null;
      p.link?.close();
    }
  }
  beat() {
    const now = Date.now();
    if (now - this.touchedAt > IDLE_SECONDS * 1e3) {
      this.end();
      return;
    }
    const { silenceSeconds, loadingSeconds } = config.room;
    const patience = (now < this.loadingUntil ? loadingSeconds : silenceSeconds) * 1e3;
    for (const p of [...this.players]) {
      if (p.isBot) continue;
      this.send(p, { t: "beat" });
      if (p.link ? now - p.heardAt > patience : now - p.lostAt > silenceSeconds * 1e3) this.leave(p);
    }
  }
  start() {
    if (this.playing || this.players.length < RULES.minPlayers) return;
    this.playing = true;
    this.loadingUntil = Date.now() + config.room.loadingSeconds * 1e3;
    for (const p of this.players) {
      p.writer = new ViewWriter();
      p.queue = [];
    }
    this.runner.start(this.players.map((p) => ({ id: p.id, name: p.name, role: p.role, isBot: p.isBot })));
  }
  started(players) {
    for (const p of this.players) {
      this.send(p, { t: "start", me: p.id, players });
      if (!p.isBot && !p.link) this.runner.setAway(p.id, true);
    }
  }
  views(views) {
    for (const [id, view] of views) {
      const player = this.players.find((p) => p.id === id);
      if (player?.link) this.send(player, player.writer.write(view));
    }
    if (this.playing && this.runner.match.result) {
      this.playing = false;
      this.announce();
    }
  }
  queue(player, samples) {
    if (!this.playing || !Array.isArray(samples)) return;
    this.runner.loading.delete(player.id);
    player.queue.push(...samples.slice(0, QUEUE_LIMIT));
    while (player.queue.length > QUEUE_LIMIT) this.runner.input(player.id, player.queue.shift());
  }
  applyQueued() {
    for (const p of this.players) if (p.queue?.length) this.runner.input(p.id, p.queue.shift());
  }
  command(player, message) {
    if (!this.playing) return;
    while (player.queue.length) this.runner.input(player.id, player.queue.shift());
    this.runner.command(player.id, message);
  }
};

// index.js
var LEFT_PAGE = 1001;
var ROOM_PATH = /^\/room\/([A-Z2-9]{5})$/;
var allowed = /* @__PURE__ */ __name((request, env) => {
  const origin = request.headers.get("Origin");
  return origin === new URL(request.url).origin || env.ALLOWED_ORIGINS.split(",").includes(origin);
}, "allowed");
var index_default = {
  async fetch(request, env) {
    const found = ROOM_PATH.exec(new URL(request.url).pathname);
    if (!found) return new Response("Not found", { status: 404 });
    if (request.headers.get("Upgrade") !== "websocket") return new Response("Expected a WebSocket", { status: 426 });
    if (!allowed(request, env)) return new Response("Forbidden", { status: 403 });
    return env.ROOMS.get(env.ROOMS.idFromName(found[1])).fetch(request);
  }
};
var RoomObject = class {
  static {
    __name(this, "RoomObject");
  }
  constructor() {
    this.room = null;
  }
  async fetch(request) {
    const [, code] = ROOM_PATH.exec(new URL(request.url).pathname);
    this.room ||= new Room({ code });
    const { 0: client, 1: socket } = new WebSocketPair();
    socket.accept();
    const link = {
      send: /* @__PURE__ */ __name((text) => {
        if (socket.readyState === WebSocket.OPEN) socket.send(text);
      }, "send"),
      close: /* @__PURE__ */ __name(() => {
        if (socket.readyState === WebSocket.OPEN) socket.close(1e3);
      }, "close")
    };
    this.room.attach(link);
    socket.addEventListener("message", ({ data }) => this.room.receive(link, data));
    socket.addEventListener("close", ({ code: code2 }) => {
      link.close();
      if (code2 === LEFT_PAGE && link.player) this.room.leave(link.player);
      else this.room.detach(link);
    });
    socket.addEventListener("error", () => this.room.detach(link));
    return new Response(null, { status: 101, webSocket: client });
  }
};

// ../../../../root/tools/node_modules/wrangler/templates/middleware/middleware-ensure-req-body-drained.ts
var drainBody = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } finally {
    try {
      if (request.body !== null && !request.bodyUsed) {
        const reader = request.body.getReader();
        while (!(await reader.read()).done) {
        }
      }
    } catch (e) {
      console.error("Failed to drain the unused request body.", e);
    }
  }
}, "drainBody");
var middleware_ensure_req_body_drained_default = drainBody;

// ../../../../root/tools/node_modules/wrangler/templates/middleware/middleware-miniflare3-json-error.ts
function reduceError(e) {
  return {
    name: e?.name,
    message: e?.message ?? String(e),
    stack: e?.stack,
    cause: e?.cause === void 0 ? void 0 : reduceError(e.cause)
  };
}
__name(reduceError, "reduceError");
var jsonError = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } catch (e) {
    const error = reduceError(e);
    const body = JSON.stringify(error);
    const headers = {
      "Content-Type": "application/json",
      "MF-Experimental-Error-Stack": "true"
    };
    const encoded = encodeURIComponent(body);
    if (encoded.length <= 8192) {
      headers["MF-Experimental-Error-Stack-Payload"] = encoded;
    }
    return new Response(body, { status: 500, headers });
  }
}, "jsonError");
var middleware_miniflare3_json_error_default = jsonError;

// .wrangler/tmp/bundle-13J3xy/middleware-insertion-facade.js
var __INTERNAL_WRANGLER_MIDDLEWARE__ = [
  middleware_ensure_req_body_drained_default,
  middleware_miniflare3_json_error_default
];
var middleware_insertion_facade_default = index_default;

// ../../../../root/tools/node_modules/wrangler/templates/middleware/common.ts
var __facade_middleware__ = [];
function __facade_register__(...args) {
  __facade_middleware__.push(...args.flat());
}
__name(__facade_register__, "__facade_register__");
function __facade_invokeChain__(request, env, ctx, dispatch, middlewareChain) {
  const [head, ...tail] = middlewareChain;
  const middlewareCtx = {
    dispatch,
    next(newRequest, newEnv) {
      return __facade_invokeChain__(newRequest, newEnv, ctx, dispatch, tail);
    }
  };
  return head(request, env, ctx, middlewareCtx);
}
__name(__facade_invokeChain__, "__facade_invokeChain__");
function __facade_invoke__(request, env, ctx, dispatch, finalMiddleware) {
  return __facade_invokeChain__(request, env, ctx, dispatch, [
    ...__facade_middleware__,
    finalMiddleware
  ]);
}
__name(__facade_invoke__, "__facade_invoke__");

// .wrangler/tmp/bundle-13J3xy/middleware-loader.entry.ts
var __Facade_ScheduledController__ = class ___Facade_ScheduledController__ {
  constructor(scheduledTime, cron, noRetry) {
    this.scheduledTime = scheduledTime;
    this.cron = cron;
    this.#noRetry = noRetry;
  }
  scheduledTime;
  cron;
  static {
    __name(this, "__Facade_ScheduledController__");
  }
  #noRetry;
  noRetry() {
    if (!(this instanceof ___Facade_ScheduledController__)) {
      throw new TypeError("Illegal invocation");
    }
    this.#noRetry();
  }
};
function wrapExportedHandler(worker) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return worker;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  const fetchDispatcher = /* @__PURE__ */ __name(function(request, env, ctx) {
    if (worker.fetch === void 0) {
      throw new Error("Handler does not export a fetch() function.");
    }
    return worker.fetch(request, env, ctx);
  }, "fetchDispatcher");
  return {
    ...worker,
    fetch(request, env, ctx) {
      const dispatcher = /* @__PURE__ */ __name(function(type, init) {
        if (type === "scheduled" && worker.scheduled !== void 0) {
          const controller = new __Facade_ScheduledController__(
            Date.now(),
            init.cron ?? "",
            () => {
            }
          );
          return worker.scheduled(controller, env, ctx);
        }
      }, "dispatcher");
      return __facade_invoke__(request, env, ctx, dispatcher, fetchDispatcher);
    }
  };
}
__name(wrapExportedHandler, "wrapExportedHandler");
function wrapWorkerEntrypoint(klass) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return klass;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  return class extends klass {
    #fetchDispatcher = /* @__PURE__ */ __name((request, env, ctx) => {
      this.env = env;
      this.ctx = ctx;
      if (super.fetch === void 0) {
        throw new Error("Entrypoint class does not define a fetch() function.");
      }
      return super.fetch(request);
    }, "#fetchDispatcher");
    #dispatcher = /* @__PURE__ */ __name((type, init) => {
      if (type === "scheduled" && super.scheduled !== void 0) {
        const controller = new __Facade_ScheduledController__(
          Date.now(),
          init.cron ?? "",
          () => {
          }
        );
        return super.scheduled(controller);
      }
    }, "#dispatcher");
    fetch(request) {
      return __facade_invoke__(
        request,
        this.env,
        this.ctx,
        this.#dispatcher,
        this.#fetchDispatcher
      );
    }
  };
}
__name(wrapWorkerEntrypoint, "wrapWorkerEntrypoint");
var WRAPPED_ENTRY;
if (typeof middleware_insertion_facade_default === "object") {
  WRAPPED_ENTRY = wrapExportedHandler(middleware_insertion_facade_default);
} else if (typeof middleware_insertion_facade_default === "function") {
  WRAPPED_ENTRY = wrapWorkerEntrypoint(middleware_insertion_facade_default);
}
var middleware_loader_entry_default = WRAPPED_ENTRY;
export {
  RoomObject,
  __INTERNAL_WRANGLER_MIDDLEWARE__,
  middleware_loader_entry_default as default
};
//# sourceMappingURL=index.js.map
