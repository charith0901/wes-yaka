import { layout } from '../world/layout.js';
import { containerById, containers } from '../world/containers.js';
import { HIDING } from './rules.js';
import { roomAt } from './nav.js';

const roomOfSpot = (at) => roomAt(at.x, at.y, at.z);
const levelOf = (at, room) => (at.y > 3 ? 'upper' : room === 'yard' ? 'yard' : 'ground');

const places = [
  ...layout.maskSpots.map((spot) => ({ spot, at: spot })),
  ...containers.map((c) => ({ container: c.id, at: c.stand })),
].map((place) => {
  const room = roomOfSpot(place.at);
  return { ...place, room, level: levelOf(place.at, room) };
});

export const pickHidingPlaces = (count, random, shuffle) => {
  const upper = Math.round(count * (HIDING.upstairs[0] + random() * (HIDING.upstairs[1] - HIDING.upstairs[0])));
  const chosen = [];
  const take = (level, limit) => {
    const inside = random() < HIDING.inside;
    const open = shuffle(places.filter((p) => p.level === level && !chosen.includes(p) && chosen.filter((c) => c.room === p.room).length < limit), random);
    const place = open.find((p) => Boolean(p.container) === inside) || open[0];
    chosen.push(place);
  };
  const outside = random() < HIDING.yard ? 1 : 0;
  for (let i = 0; i < count; i += 1) {
    if (i < upper) take('upper', 2);
    else if (i < upper + outside) take('yard', 1);
    else take('ground', 1);
  }
  return shuffle(chosen, random);
};

export const reachPoint = (item) => (item.container ? containerById[item.container].front : item);
