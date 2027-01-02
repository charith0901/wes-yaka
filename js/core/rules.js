export const MASKS = ['naga', 'gurulu', 'mayura', 'gini', 'maru', 'ratnakuta'];
export const ROLES = ['adura', 'madinna', 'drummer', 'fisher', 'tuk', 'achchi'];
export const YAKA_TYPES = ['mahasona', 'riri', 'mohini'];
export const CHATS = ['come', 'foundMask', 'run', 'thatIsYaka', 'notMe', 'saveMe'];

export const roleSeats = (count) => Math.ceil(count / ROLES.length);

export const withLooks = (players) => {
  const worn = new Map();
  return players.map((p) => {
    const look = worn.get(p.role) || 0;
    worn.set(p.role, look + 1);
    return { ...p, look };
  });
};

export const RULES = {
  minPlayers: 4,
  maxPlayers: 8,
  matchSeconds: 720,
  escapeSeconds: 75,
  changeSeconds: 0.25,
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
    hits: { 4: 5, 5: 7, 6: 9, 7: 12, 8: 14 },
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
  quote: { first: 14, every: 16, spread: 12, range: 16 },
};

export const HIDING = { upstairs: [0.6, 0.9], inside: 0.65, yard: 0.3, openRange: 12, chimeRange: 16 };
