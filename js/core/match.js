import { layout } from '../world/layout.js';
import { containerById, containers } from '../world/containers.js';
import { pickHidingPlaces, reachPoint } from './hiding.js';
import { CHATS, HIDING, MASKS, ROLES, RULES, YAKA_TYPES, roleSeats, withLooks } from './rules.js';
import { canSee, canSeeBody, floorAt, isFree, move, roomAt, sightBlock, wallsCrossed } from './nav.js';

const GRAVITY = 9.8;
const round = (v) => Math.round(v * 100) / 100;
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const finite = (...values) => values.every((v) => Number.isFinite(v));
const doorOf = Object.fromEntries(layout.doors.map((d) => [d.id, d]));
const darkRooms = new Set(layout.rooms.filter((r) => r.indoor && r.floor !== 'cellar' && r.id !== 'gallery').map((r) => r.id));
const lampByRoom = Object.fromEntries(layout.lamps.map((l) => [l.room, l]));

const facing = (p, target) => {
  const dx = target.x - p.x;
  const dz = target.z - p.z;
  const d = Math.hypot(dx, dz);
  if (d < 0.01) return 1;
  return (-Math.sin(p.yaw) * dx - Math.cos(p.yaw) * dz) / d;
};

const lookVector = (p) => ({
  x: -Math.sin(p.yaw) * Math.cos(p.pitch),
  y: Math.sin(p.pitch),
  z: -Math.cos(p.yaw) * Math.cos(p.pitch),
});

export const shuffle = (list, random) => {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};

export class Match {
  constructor({ players, random = Math.random }) {
    if (players.length < RULES.minPlayers || players.length > RULES.maxPlayers) throw new RangeError('players');
    this.random = random;
    this.now = 0;
    this.clock = 0;
    this.phase = 'search';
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
    this.items = new Map();
    this.containers = Object.fromEntries(containers.map((c) => [c.id, { open: false, mask: null }]));
    const places = pickHidingPlaces(this.masks.length, this.random, shuffle);
    this.masks.forEach((mask, i) => {
      const { container, spot } = places[i];
      if (container) this.containers[container].mask = mask.id;
      else this.addItem('mask', mask.id, spot);
    });
    for (const spot of layout.throwSpots) this.addItem('prop', spot.type, spot, spot.id);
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
    const spawns = shuffle(layout.spawns, this.random);
    this.players = list.map((info, i) => {
      const role = roles[i];
      const s = spawns[i];
      return {
        id: info.id,
        name: String(info.name || '').slice(0, 20),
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
        status: 'free',
        statusUntil: 0,
        catches: 0,
        items: new Array(role === 'tuk' ? RULES.carryTuk : RULES.carry).fill(null),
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
        seen: { items: 0, doors: 0, containers: 0 },
      };
    });
    this.byId = new Map(this.players.map((p) => [p.id, p]));
    const chosen = this.players[Math.floor(this.random() * this.players.length)];
    this.yaka = {
      id: chosen.id,
      type: YAKA_TYPES[Math.floor(this.random() * YAKA_TYPES.length)],
      form: 'human',
      changeStart: 0,
      changeTo: 'yaka',
      hits: 0,
      lastHit: -9,
      catchAt: 0,
      powerAt: 0,
      powerWait: 1,
      darkAt: 0,
    };
  }

  isYaka(p) {
    return p.id === this.yaka.id;
  }

  isMonster(p) {
    return this.isYaka(p) && this.yaka.form === 'yaka';
  }

  get hitLimit() {
    return this.phase === 'escape' ? RULES.rage.hits[this.players.length] : RULES.hitsToBeat;
  }

  get cellarOpening() {
    return this.doors.cellar.open || this.players.some((p) => p.hold?.door);
  }

  get villagers() {
    return this.players.filter((p) => !this.isYaka(p));
  }

  addItem(kind, type, at, spot = null) {
    const id = this.nextId;
    this.nextId += 1;
    this.items.set(id, { id, kind, type, x: at.x, y: at.y, z: at.z, spot });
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
    this.emit('toast', null, { key, params }, { to });
  }

  quote(p, line) {
    this.emit('quote', p, { from: p.id, line }, { range: RULES.quote.range });
  }

  yakaQuote(line, seenBy = () => true) {
    const p = this.byId.get(this.yaka.id);
    for (const o of this.players) {
      if (this.phase !== 'escape' && (o === p || !seenBy(o))) continue;
      this.emit('quote', p, { yaka: this.yaka.type, line }, { to: o.id, range: RULES.quote.range });
    }
  }

  tickQuotes() {
    if (this.quoteAt > this.now) return;
    this.quoteAt = this.now + RULES.quote.every + this.random() * RULES.quote.spread;
    const yaka = this.byId.get(this.yaka.id);
    if (this.phase === 'escape') {
      if (yaka.status === 'free') this.yakaQuote('hunt');
      return;
    }
    const able = this.players.filter((p) => p.status === 'free' && !p.forced && !(p === yaka && this.yaka.form !== 'human'));
    if (!able.length) return;
    const p = able[Math.floor(this.random() * able.length)];
    const count = p.role === 'tuk' ? 4 : 3;
    p.quoted = ((p.quoted ?? Math.floor(this.random() * count)) + 1) % count;
    for (const o of this.players) {
      if (!this.isMonster(o)) this.emit('quote', p, { from: p.id, line: `idle${p.quoted + 1}` }, { to: o.id, range: RULES.quote.range });
    }
  }

  act(p, action, seconds = 0.5) {
    p.action = action;
    p.actionUntil = this.now + seconds;
  }

  maxSpeed(p) {
    if (this.vote || this.result || p.forced) return 0;
    if (p.status === 'well') return 0;
    if (p.status === 'firefly') return RULES.fireflySpeed;
    if (p.stunUntil > this.now) return 0;
    if (this.isYaka(p) && this.yaka.form === 'changing') return 0.8;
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

  teleport(p, spot, yaw = p.yaw) {
    p.x = spot.x;
    p.y = spot.y;
    p.z = spot.z;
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
    if (this.vote || this.result || p.forced || p.status === 'well') return;
    const dx = data.x - p.x;
    const dz = data.z - p.z;
    const wanted = Math.hypot(dx, dz);
    const allowed = Math.min(wanted, p.credit);
    if (wanted > 0.001) {
      const next = move(p, (dx / wanted) * allowed, (dz / wanted) * allowed, this.doors);
      p.credit -= allowed;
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
    if (!speed || length < 0.001) {
      p.speed = 0;
      return 0;
    }
    const next = move(p, (dirX / length) * speed * dt, (dirZ / length) * speed * dt, this.doors);
    const travelled = Math.hypot(next.x - p.x, next.z - p.z);
    p.x = next.x;
    p.y = next.y;
    p.z = next.z;
    p.speed = travelled / dt;
    return travelled;
  }

  canAct(p) {
    return !this.vote && !this.result && !p.forced && p.stunUntil <= this.now && p.status !== 'firefly' && p.status !== 'well';
  }

  command(id, message) {
    const p = this.byId.get(id);
    if (!p || !message || this.result) return;
    const name = message.name;
    if (name === 'vote') {
      this.castVote(p, message.target);
      return;
    }
    if (name === 'chat') {
      this.chat(p, message.id);
      return;
    }
    if (name === 'slot') {
      const index = Number(message.index);
      if (Number.isInteger(index) && index >= 0 && index < p.items.length) p.slot = index;
      return;
    }
    if (name === 'use' && message.down === false) {
      p.hold = null;
      return;
    }
    if (!this.canAct(p)) return;
    if (name === 'use') this.use(p);
    else if (name === 'throw') this.throwItem(p);
    else if (name === 'drop') this.dropItem(p);
    else if (name === 'ability') this.ability(p);
    else if (name === 'change') this.change(p);
    else if (name === 'torch') this.torch(p);
  }

  chat(p, id) {
    if (!CHATS.includes(id) || p.status === 'firefly' || this.clock - p.chatAt < 1) return;
    if (this.isMonster(p) || p.status === 'well') return;
    p.chatAt = this.clock;
    this.emit('chat', p, { from: p.id, chat: id });
  }

  roomOf(p) {
    return roomAt(p.x, p.y, p.z);
  }

  isLit(room) {
    const lamp = lampByRoom[room];
    return Boolean(lamp && this.lamps[lamp.id].until > this.now);
  }

  torchOn(p) {
    return p.torch && p.status !== 'firefly' && p.status !== 'well' && !(this.isYaka(p) && this.yaka.form !== 'human');
  }

  isShone(p) {
    return this.players.some((o) => {
      if (o === p || !this.torchOn(o)) return false;
      const d = flat(o, p);
      return d < RULES.torch.reach && Math.abs(o.y - p.y) < 2 && (d < 0.8 || facing(o, p) > RULES.torch.cone) && canSee(o, p, this.doors) && !this.inSmoke(o, p);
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
    if (d > RULES.smoke.sight && !(this.isMonster(viewer) && this.yaka.type === 'riri') && this.inSmoke(viewer, p)) return true;
    if (d <= RULES.sight.still || p.status === 'firefly' || this.torchOn(p)) return false;
    if (this.isYaka(p) && this.yaka.form !== 'human') return false;
    if (d <= RULES.sight.dark && p.stillFor < RULES.sight.stillAfter) return false;
    return this.isDark(p) && !this.isShone(p);
  }

  sees(viewer, p) {
    return canSee(viewer, p, this.doors) && !this.isHidden(viewer, p);
  }

  blocksChange(p) {
    if (this.isLit(this.roomOf(p))) return 'toast.litRoom';
    return this.isShone(p) ? 'toast.torchOnYou' : null;
  }

  findCatch(p) {
    if (!this.isMonster(p) || this.yaka.catchAt > this.now || p.status !== 'free') return null;
    let best = null;
    let bestD = RULES.catchReach;
    for (const v of this.players) {
      if (v === p || v.status !== 'free' || v.forced) continue;
      const d = flat(p, v);
      if (d >= bestD || Math.abs(p.y - v.y) > 1.2) continue;
      if (d > 0.7 && facing(p, v) < 0.35) continue;
      if (!this.canReach(p, { x: v.x, y: v.y + 0.8, z: v.z })) continue;
      best = v;
      bestD = d;
    }
    return best;
  }

  prisoners(room = 'attic') {
    return this.players.filter((p) => p.status === room);
  }

  findSlot(p) {
    if (p.y < -0.5 || p.y > 1 || Math.abs(p.x) > 3.4 || p.z < layout.cellarDoor.z || p.z > layout.cellarDoor.z + 2.6) return null;
    if (facing(p, { x: p.x, z: layout.cellarDoor.z }) < 0.4) return null;
    const look = lookVector(p);
    const eye = { x: p.x, y: p.y + 1.55, z: p.z };
    const slots = layout.cellarDoor.slots
      .filter((s) => this.masks.some((m) => m.id === s.mask))
      .map((s) => {
        const dx = s.x - eye.x;
        const dy = s.y - eye.y;
        const dz = s.z - eye.z;
        const d = Math.hypot(dx, dy, dz) || 1;
        return { mask: s.mask, angle: Math.acos(Math.max(-1, Math.min(1, (dx * look.x + dy * look.y + dz * look.z) / d))) };
      })
      .sort((a, b) => a.angle - b.angle);
    const held = p.items[p.slot];
    if (held && held.kind === 'mask') {
      const own = slots.find((s) => s.mask === held.type);
      if (own && own.angle < 0.42) return own;
    }
    return slots[0] || null;
  }

  prompt(p) {
    if (!this.canAct(p)) return null;
    if (this.isMonster(p)) {
      const target = this.findCatch(p);
      if (target) return { verb: 'catch', target };
    } else if (this.isYaka(p) && this.yaka.form === 'changing') {
      return null;
    }
    const monster = this.isMonster(p);
    if (!monster) {
      const slot = this.phase === 'search' ? this.findSlot(p) : null;
      const held = p.items[p.slot];
      if (slot && held && held.kind === 'mask') return { verb: 'place', mask: held.type, slot };
      const b = layout.bell;
      if (this.phase === 'search' && !this.bellUsed && p.status === 'free' && flat(p, b) < RULES.reach + 0.3 && facing(p, b) > 0.4) return { verb: 'bell' };
    }
    const options = [];
    const consider = (at, verb, extra = {}, reach = RULES.reach, bias = 0) => {
      const d = flat(p, at);
      if (d > reach || Math.abs(at.y - p.y) > 1.6) return;
      const f = facing(p, at);
      if (f < 0.25 && d > 0.8) return;
      if (!extra.door && verb !== 'free' && !this.canReach(p, at)) return;
      options.push({ verb, score: d - f * 1.2 + bias, ...extra });
    };
    if (!monster) {
      for (const item of this.items.values()) consider(reachPoint(item), 'take', { item, mask: item.kind === 'mask' ? item.type : undefined }, RULES.reach, item.kind === 'mask' ? -0.8 : 0);
      for (const c of containers) if (!this.containers[c.id].open) consider(c.front, 'open', { container: c.id }, RULES.reach, -0.2);
      if (this.phase === 'search') {
        for (const l of layout.lamps) {
          const state = this.lamps[l.id];
          if (state.until > this.now || state.readyAt > this.now || this.roomOf(p) !== l.room) continue;
          consider({ x: l.x, y: p.y, z: l.z }, 'light', { lamp: l });
        }
      }
      if (p.role === 'madinna') {
        for (const r of layout.ropes) {
          if (p.status !== 'free') break;
          consider(r.bottom, 'climb', { rope: r, up: true }, 1.7, -0.4);
          consider(r.top, 'climb', { rope: r, up: false }, 1.2, 0.2);
        }
      }
    }
    if (this.phase === 'search') {
      const lamp = lampByRoom[this.roomOf(p)];
      if (lamp && this.lamps[lamp.id].until > this.now) consider({ x: lamp.x, y: p.y, z: lamp.z }, 'snuff', { lamp }, RULES.reach, 0.7);
    }
    for (const d of layout.doors) {
      const state = this.doors[d.id];
      if (d.kind === 'arch' || state.broken) continue;
      if (d.kind === 'cellar' && (this.isYaka(p) || (this.cellarOpening && !p.hold?.door))) continue;
      if (d.id === layout.attic.door && this.prisoners().length) {
        if (p.status !== 'attic' && !this.isMonster(p)) consider(d, 'free', {}, 2.2, -0.9);
        continue;
      }
      if (state.locked) continue;
      consider(d, state.open ? 'close' : 'open', { door: d.id }, RULES.reach, state.open ? 0.9 : 0);
    }
    if (!options.length) return null;
    options.sort((a, b) => a.score - b.score);
    return options[0];
  }

  use(p) {
    const found = this.prompt(p);
    if (!found) return;
    if (found.verb === 'catch') this.catchPlayer(p, found.target);
    else if (found.verb === 'place') this.placeMask(p, found);
    else if (found.verb === 'bell') this.ringBell(p);
    else if (found.verb === 'take') this.take(p, found.item);
    else if (found.verb === 'light') this.lightLamp(p, found.lamp);
    else if (found.verb === 'snuff') this.snuffLamp(p, found.lamp);
    else if (found.verb === 'climb') this.climb(p, found.rope, found.up);
    else if (found.container) this.openContainer(p, found.container);
    else if (found.door === 'cellar') {
      if (!p.hold) p.hold = { start: this.now, door: true };
    } else if (found.verb === 'open' || found.verb === 'close') this.setDoor(p, found.door, found.verb === 'open');
    else if (found.verb === 'free' && !p.hold) p.hold = { start: this.now };
  }

  setDoor(p, id, open) {
    const state = this.doors[id];
    if (!state || id === 'cellar' || state.locked || state.broken || state.open === open) return;
    if (!open && this.players.some((o) => o.status === 'free' && flat(o, doorOf[id]) < 0.75 && Math.abs(o.y - doorOf[id].y) < 1.5)) return;
    state.open = open;
    this.doorsVersion += 1;
    this.emit(open ? 'door_open' : 'door_close', doorOf[id], {}, { range: 20 });
  }

  openContainer(p, id) {
    const state = this.containers[id];
    if (!state || state.open) return;
    const { hold, front, kind } = containerById[id];
    state.open = true;
    this.containersVersion += 1;
    this.act(p, 'pick');
    this.emit(`open_${kind}`, front, {}, { range: HIDING.openRange });
    if (!state.mask) return;
    const item = this.addItem('mask', state.mask, hold);
    Object.assign(this.items.get(item), { container: id, yaw: hold.yaw, pitch: hold.pitch, scale: hold.scale });
    state.mask = null;
    this.emit('mask_chime', front, {}, { range: HIDING.chimeRange });
  }

  openCellar(p) {
    if (this.phase !== 'escape' || this.doors.cellar.open || this.isYaka(p)) return;
    this.doors.cellar.open = true;
    this.doorsVersion += 1;
    this.act(p, 'pick');
    this.emit('cellar_open', layout.cellarDoor);
    this.toast('toast.cellarOpen');
  }

  take(p, item) {
    if (!this.items.has(item.id)) return;
    let slot = p.items[p.slot] === null ? p.slot : p.items.indexOf(null);
    if (slot < 0) {
      if (item.kind !== 'mask') {
        this.toast('toast.handsFull', {}, p.id);
        return;
      }
      slot = p.items.findIndex((i) => i.kind === 'prop');
      if (slot < 0) {
        this.toast('toast.handsFull', {}, p.id);
        return;
      }
      this.putDown(p, slot);
    }
    this.removeItem(item.id);
    if (item.spot) this.respawns.push({ spot: item.spot, at: this.now + RULES.propRespawn });
    p.items[slot] = { kind: item.kind, type: item.type };
    p.slot = slot;
    this.act(p, 'pick');
    this.emit('pick', p, {}, { range: 10 });
  }

  putDown(p, slot) {
    const held = p.items[slot];
    if (!held) return;
    const look = lookVector({ yaw: p.yaw, pitch: 0 });
    let spot = { x: p.x, y: p.y + 0.05, z: p.z };
    const ahead = { x: p.x + look.x * 0.7, z: p.z + look.z * 0.7 };
    if (isFree(ahead.x, ahead.z, p.y, this.doors, 0.2)) {
      const y = floorAt(ahead.x, ahead.z, p.y);
      if (y !== null && Math.abs(y - p.y) < 0.5) spot = { x: ahead.x, y: y + 0.05, z: ahead.z };
    }
    p.items[slot] = null;
    this.addItem(held.kind, held.type, spot);
  }

  dropItem(p) {
    if (this.isMonster(p) || !p.items[p.slot]) return;
    this.putDown(p, p.slot);
    this.act(p, 'pick');
    this.emit('drop', p, {}, { range: 10 });
  }

  dropAll(p) {
    p.items.forEach((held, i) => {
      if (!held) return;
      const angle = (i / p.items.length) * Math.PI * 2;
      const at = move(p, Math.cos(angle) * 0.5, Math.sin(angle) * 0.5, this.doors, 0.2);
      p.items[i] = null;
      this.addItem(held.kind, held.type, { x: at.x, y: at.y + 0.05, z: at.z });
    });
  }

  lightLamp(p, lamp) {
    const state = this.lamps[lamp.id];
    if (this.phase !== 'search' || state.until > this.now || state.readyAt > this.now) return;
    state.until = this.now + state.oil;
    state.readyAt = state.until + RULES.lampRestSeconds;
    this.act(p, 'pick');
    this.emit('lamp_on', lamp, {}, { range: 16 });
  }

  snuffLamp(p, lamp) {
    const state = this.lamps[lamp.id];
    if (this.phase !== 'search' || state.until <= this.now) return;
    this.darken(lamp, RULES.lampRelightSeconds);
    this.act(p, 'pick');
  }

  darken(lamp, wait) {
    const state = this.lamps[lamp.id];
    const left = state.until - this.now;
    const spent = left < 4;
    state.oil = spent ? RULES.lampSeconds : left;
    state.until = 0;
    state.readyAt = this.now + (spent ? RULES.lampRestSeconds : wait);
    this.emit('lamp_off', lamp, {}, { range: 14 });
  }

  torch(p) {
    if (this.isMonster(p)) {
      this.darkPower(p);
      return;
    }
    if (this.isYaka(p) && this.yaka.form === 'changing') return;
    if (p.jamUntil > this.now) {
      this.emit('ui_error', null, {}, { to: p.id });
      return;
    }
    p.torch = !p.torch;
    this.emit('torch', p, {}, { range: 6 });
  }

  darkPower(p) {
    if (p.status !== 'free' || this.yaka.darkAt > this.now) return;
    if (this.yaka.type === 'mohini') this.flickerLights(p);
    else if (this.yaka.type === 'riri') this.spillSmoke(p);
  }

  lightsNear(p) {
    const near = (o) => flat(o, p) < RULES.flicker.range && Math.abs(o.y - p.y) < 3;
    return {
      lamps: layout.lamps.filter((l) => this.lamps[l.id].until > this.now && near({ ...l, y: l.y - 1.5 })),
      torches: this.players.filter((o) => this.torchOn(o) && near(o)),
    };
  }

  flickerLights(p) {
    const { lamps, torches } = this.lightsNear(p);
    if (!lamps.length && !torches.length) {
      this.emit('ui_error', null, {}, { to: p.id });
      return;
    }
    const half = (list) => shuffle(list, this.random).slice(0, Math.ceil(list.length / 2));
    const at = this.now + RULES.flicker.seconds;
    for (const lamp of half(lamps)) this.fading.push({ at, lamp });
    for (const o of half(torches)) this.fading.push({ at, torch: o });
    this.yaka.darkAt = this.now + RULES.flicker.cooldown;
    this.emit('flicker', p, {}, { range: 30 });
  }

  spillSmoke(p) {
    this.clouds.push({ x: p.x, y: p.y, z: p.z, until: this.now + RULES.smoke.seconds });
    this.yaka.darkAt = this.now + RULES.smoke.cooldown;
    this.emit('smoke', p, {}, { range: 24 });
  }

  tickDark() {
    this.clouds = this.clouds.filter((c) => c.until > this.now);
    while (this.fading.length && this.fading[0].at <= this.now) {
      const { lamp, torch } = this.fading.shift();
      if (lamp && this.lamps[lamp.id].until > this.now) this.darken(lamp, RULES.flicker.jam);
      else if (torch && this.torchOn(torch)) {
        torch.torch = false;
        torch.jamUntil = this.now + RULES.flicker.jam;
        this.emit('torch', torch, {}, { range: 6 });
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
      points: up
        ? [{ ...from }, { ...outside, y: layout.levels.upper + 0.4 }, { ...to }]
        : [{ ...from }, { ...outside, y: layout.levels.upper + 0.4 }, { ...to }],
      split: up ? 0.75 : 0.25,
    };
    this.act(p, 'climb', RULES.climbSeconds);
    this.emit('climb', p, {}, { range: 12 });
    this.quote(p, 'power');
  }

  placeMask(p, found) {
    if (found.slot.mask !== found.mask) {
      this.toast('toast.wrongCarving', {}, p.id);
      this.emit('ui_error', null, {}, { to: p.id });
      return;
    }
    const mask = this.masks.find((m) => m.id === found.mask);
    if (!mask || mask.placed) return;
    mask.placed = true;
    p.items[p.slot] = null;
    this.act(p, 'pick');
    const at = layout.cellarDoor.slots.find((s) => s.mask === mask.id);
    this.emit('mask_place', at, { mask: mask.id });
    if (this.masks.every((m) => m.placed)) this.startEscape();
  }

  startEscape() {
    this.phase = 'escape';
    this.endsAt = this.now + RULES.escapeSeconds;
    this.doors.cellar.locked = false;
    for (const lamp of Object.values(this.lamps)) lamp.until = 0;
    this.emit('blackout');
    const p = this.byId.get(this.yaka.id);
    if (this.yaka.form !== 'yaka' && p.status !== 'well') {
      this.yaka.form = 'yaka';
      this.emit('transform', p, { stage: 'done' }, { range: 24 });
      this.yakaQuote('arrive');
    }
    this.yaka.form = 'yaka';
    p.hold = null;
  }

  ringBell(p) {
    if (this.bellUsed || this.phase !== 'search') return;
    this.bellUsed = true;
    this.vote = { left: RULES.voteSeconds, votes: new Map(), by: p.id };
    for (const o of this.players) {
      o.hold = null;
      o.speed = 0;
    }
    this.emit('bell', layout.bell);
  }

  castVote(p, target) {
    if (!this.vote || this.vote.votes.has(p.id)) return;
    const choice = target === null || target === undefined ? null : this.byId.get(target);
    if (choice === undefined) return;
    if (choice && !this.isCandidate(choice)) return;
    this.vote.votes.set(p.id, choice ? choice.id : null);
    if (this.vote.votes.size >= this.players.length) this.vote.left = Math.min(this.vote.left, 1.2);
  }

  isCandidate(p) {
    return this.publicStatus(p) === 'free';
  }

  finishVote() {
    const counts = new Map();
    let skipped = 0;
    for (const choice of this.vote.votes.values()) {
      if (choice === null) skipped += 1;
      else counts.set(choice, (counts.get(choice) || 0) + 1);
    }
    this.vote = null;
    const ranked = [...counts.entries()].sort((a, b) => b[1] - a[1]);
    const top = ranked[0];
    if (!top || top[1] <= skipped || (ranked[1] && ranked[1][1] === top[1])) {
      this.toast('toast.noLock');
      return;
    }
    const p = this.byId.get(top[0]);
    if (p.status !== 'free' && p.status !== 'well') {
      this.toast('toast.noLock');
      return;
    }
    if (this.isYaka(p)) this.yaka.form = 'human';
    this.dropAll(p);
    p.status = 'store';
    p.statusUntil = this.now + RULES.storeSeconds;
    this.teleport(p, layout.grainStore.spot, -Math.PI / 2);
    this.emit('vote_lock', layout.grainStore.spot);
    this.toast('toast.locked', { name: p.name });
  }

  throwItem(p) {
    if (this.isMonster(p) || (this.isYaka(p) && this.yaka.form === 'changing')) return;
    let slot = p.slot;
    if (!p.items[slot] || p.items[slot].kind !== 'prop') slot = p.items.findIndex((i) => i && i.kind === 'prop');
    if (slot < 0) return;
    const held = p.items[slot];
    p.items[slot] = null;
    this.shoot(p, held.type, RULES.thrown);
    this.act(p, 'throw');
    this.emit('throw', p, {}, { range: 14 });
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
      vz: look.z * spec.speed,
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
    if (this.isYaka(p) && this.yaka.form === 'changing') return;
    if (!this.abilityReady(p)) return;
    if (this.isMonster(p)) {
      if (p.status !== 'free') return;
      if (this.yaka.type === 'mahasona') this.charge(p);
      else if (this.yaka.type === 'mohini') this.phaseThrough(p);
      return;
    }
    if (p.role === 'adura') {
      this.spendAbility(p, RULES.incense.cooldown);
      const room = this.roomOf(p);
      const open = room === 'yard' || room === 'verandah';
      const found = this.changes.some((c) => this.now - c.at <= RULES.incenseMemory && c.room === room && (!open || flat(c, p) < RULES.incenseRange));
      this.act(p, 'incense', 1.6);
      this.emit('incense', p, { found }, { range: 14 });
      this.quote(p, 'power');
      this.toast(found ? 'toast.smokeYes' : 'toast.smokeNo', {}, p.id);
    } else if (p.role === 'drummer') {
      this.spendAbility(p, RULES.drum.cooldown);
      p.drumUntil = this.now + RULES.drum.seconds;
      this.act(p, 'drum', RULES.drum.seconds);
      this.emit('drum_ability', p, {}, { range: 26 });
      this.quote(p, 'power');
    } else if (p.role === 'fisher') {
      this.spendAbility(p, RULES.net.cooldown);
      this.shoot(p, 'net', RULES.net);
      this.act(p, 'net');
      this.emit('net', p, {}, { range: 16 });
      this.quote(p, 'power');
    } else if (p.role === 'achchi') {
      this.spendAbility(p, RULES.chilli.cooldown);
      this.shoot(p, 'chilli', RULES.chilli);
      this.act(p, 'chilli');
      this.emit('chilli', p, {}, { range: 16 });
      this.quote(p, 'power');
    } else if (p.role === 'madinna') {
      const rope = layout.ropes.find((r) => flat(p, r.bottom) < 1.9 && Math.abs(p.y - r.bottom.y) < 1);
      const top = layout.ropes.find((r) => flat(p, r.top) < 1.6 && Math.abs(p.y - r.top.y) < 1);
      if (p.status === 'free' && (rope || top)) this.climb(p, rope || top, Boolean(rope));
    }
  }

  canChange(p) {
    return this.isYaka(p) && p.status === 'free' && this.phase === 'search' && this.yaka.form !== 'changing' && this.canAct(p) && !this.blocksChange(p);
  }

  change(p) {
    if (!this.isYaka(p) || p.status !== 'free' || this.phase !== 'search' || this.yaka.form === 'changing') return;
    const blocked = this.blocksChange(p);
    if (blocked) {
      this.toast(blocked, {}, p.id);
      return;
    }
    p.hold = null;
    p.torch = false;
    this.yaka.changeTo = this.yaka.form === 'human' ? 'yaka' : 'human';
    this.yaka.form = 'changing';
    this.yaka.changeStart = this.now;
    this.recordChange(p);
    this.emit('transform', p, { stage: 'start' }, { range: 18 });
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
        const door = layout.doors.find((d) => {
          const s = this.doors[d.id];
          return d.breakable && !s.open && !s.broken && !s.locked && Math.abs(d.y - at.y) < 1 && flat(d, at) < 1.15 && facing(p, d) > 0.3;
        });
        if (!door) break;
        this.doors[door.id].broken = true;
        this.doors[door.id].open = true;
        broken.push({ door, after: travelled });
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
      breaks: broken.map((b) => ({ id: b.door.id, at: this.now + Math.max(0, b.after - 0.3) / cfg.speed })),
    };
    this.act(p, 'charge', seconds);
    this.emit('charge', p, {}, { range: 22 });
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
      if (room === 'attic' || room === 'grainStore') return null;
      if ((room === 'cellar' || room === 'cellarStair') && !this.doors.cellar.open) return null;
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
    this.act(p, 'phase', RULES.phase.seconds);
    this.emit('wall_pass', p, {}, { range: 16 });
  }

  catchPlayer(yaka, target) {
    if (target.status !== 'free' || this.isYaka(target)) return;
    const pause = RULES.catchPause[this.players.length] * (this.phase === 'escape' ? RULES.rage.catchPause : 1);
    this.yaka.catchAt = this.now + pause;
    yaka.slowUntil = this.now + pause;
    yaka.slowBy = 0.25;
    this.act(yaka, 'catch', 0.8);
    this.emit('catch', target, {}, { range: 24 });
    this.yakaQuote('catch', (o) => o === target || this.canPerceive(o, yaka));
    this.dropAll(target);
    target.hold = null;
    target.forced = null;
    target.drumUntil = 0;
    target.catches += 1;
    if (target.catches >= 2) {
      target.status = 'firefly';
      target.tp += 1;
      this.emit('firefly', target);
      this.toast('toast.becameFirefly', { name: target.name });
    } else {
      this.toast('toast.caught', { name: target.name });
      const door = this.doors[layout.attic.door];
      door.open = false;
      door.locked = true;
      this.doorsVersion += 1;
      if (this.roomOf(yaka) === 'attic') this.teleport(yaka, layout.attic.release, Math.PI);
      target.status = 'attic';
      const spots = layout.attic.spots;
      const spot = spots.find((s) => !this.prisoners().some((o) => o !== target && flat(o, s) < 0.6)) || spots[0];
      this.teleport(target, spot, Math.PI);
    }
    this.checkAllCaught();
  }

  freePrisoners(by) {
    const list = this.prisoners();
    if (!list.length) return;
    const door = this.doors[layout.attic.door];
    door.locked = false;
    door.open = true;
    this.doorsVersion += 1;
    for (const p of list) {
      p.status = 'free';
      this.toast('toast.freed', { name: p.name });
    }
    this.act(by, 'pick');
    this.emit('freed', doorOf[layout.attic.door], {}, { range: 30 });
  }

  strike(p, type) {
    if (!this.isYaka(p) || this.yaka.form === 'human') {
      p.slowUntil = this.now + 1;
      p.slowBy = 0.6;
      this.act(p, 'hit');
      return;
    }
    if (this.now - this.yaka.lastHit < RULES.hitGap) return;
    this.yaka.lastHit = this.now;
    this.yaka.hits += 1;
    this.act(p, 'hit');
    if (type === 'net') {
      p.slowUntil = this.now + RULES.net.seconds;
      p.slowBy = RULES.net.slow;
    } else if (type === 'chilli') {
      p.stunUntil = this.now + RULES.chilli.seconds;
      p.blindUntil = this.now + RULES.blindSeconds;
      this.act(p, 'stunned', RULES.chilli.seconds);
    } else {
      p.slowUntil = this.now + RULES.thrown.seconds;
      p.slowBy = RULES.thrown.slow;
    }
    this.emit('yaka_hit', p, {}, { range: 24 });
    if (this.yaka.hits >= this.hitLimit) this.beatYaka(p);
  }

  beatYaka(p) {
    this.emit('yaka_beaten', p, {}, { range: 40 });
    this.toast('toast.yakaBeaten');
    this.dropAll(p);
    this.yaka.hits = 0;
    this.yaka.form = this.phase === 'escape' ? 'yaka' : 'human';
    p.status = 'well';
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
    p.status = 'free';
    if (this.phase === 'escape') this.yaka.form = 'yaka';
    this.teleport(p, exit, Math.PI / 2);
    this.emit('well_rise', layout.well, {}, { range: 30 });
    this.toast('toast.yakaBack');
    if (this.phase === 'escape') this.yakaQuote('rise');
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
    if (!this.result && this.villagers.every((v) => v.status === 'attic' || v.status === 'firefly')) this.finish('yaka', 'allCaught');
  }

  inCellar(p) {
    if (p.status !== 'free' || p.z > layout.cellarDoor.z - 0.6) return false;
    const room = this.roomOf(p);
    return room === 'cellar' || room === 'cellarStair';
  }

  checkEscaped() {
    if (this.phase === 'escape' && this.villagers.some((v) => this.inCellar(v))) this.finish('villagers', 'escaped');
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
        status: this.inCellar(p) ? 'cellar' : this.publicStatus(p),
      })),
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
    if (!this.minuteWarned && this.phase === 'search' && this.endsAt - this.now <= 60) {
      this.minuteWarned = true;
      this.toast('toast.minuteLeft');
    }
    if (this.now >= this.endsAt) this.finish('yaka', 'cellarEmpty');
  }

  tickPlayers(dt) {
    for (const p of this.players) {
      p.credit = Math.min(2.2, p.credit + this.maxSpeed(p) * 1.2 * dt);
      p.stillFor = p.speed < 0.3 ? p.stillFor + dt : 0;
      if (p.action && p.actionUntil <= this.now) p.action = null;
      if (p.forced) this.tickForced(p);
      if (p.hold) this.tickHold(p);
      if (p.status === 'store' && p.statusUntil <= this.now) {
        p.status = 'free';
        this.teleport(p, layout.grainStore.release, -Math.PI / 2);
        this.toast('toast.released', { name: p.name });
        if (this.isYaka(p) && this.phase === 'escape') this.yaka.form = 'yaka';
      }
      if (p.status === 'well' && p.statusUntil <= this.now) this.riseFromWell(p);
      if (p.drumUntil > this.now && p.status === 'free') {
        for (const o of this.players) {
          if (o !== p && o.status === 'free' && flat(o, p) < RULES.drum.range && Math.abs(o.y - p.y) < 3) o.boostUntil = this.now + 0.6;
        }
      }
      this.tickPrints(p);
      this.tickSteps(p);
    }
  }

  tickPrints(p) {
    if (p.status !== 'free' || this.isMonster(p) || p.forced) return;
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
        this.emit('door_break', doorOf[id], {}, { range: 30 });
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
    if (found?.verb === 'free') return RULES.freeHoldSeconds;
    return found?.door === 'cellar' ? RULES.cellarHoldSeconds[this.players.length] : 0;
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
      if (found.verb === 'free') this.freePrisoners(p);
      else this.openCellar(p);
    }
  }

  tickYaka() {
    if (this.yaka.form !== 'changing') return;
    const p = this.byId.get(this.yaka.id);
    const from = this.yaka.changeTo === 'yaka' ? 'human' : 'yaka';
    const blocked = this.blocksChange(p);
    if (blocked || p.stunUntil > this.now) {
      this.yaka.form = from;
      if (p.stunUntil <= this.now) this.toast(blocked, {}, p.id);
      return;
    }
    if (this.now - this.yaka.changeStart >= RULES.changeSeconds) {
      this.yaka.form = this.yaka.changeTo;
      this.recordChange(p);
      this.emit(this.yaka.form === 'yaka' ? 'transform' : 'transform_back', p, { stage: 'done' }, { range: 14 });
      if (this.yaka.form === 'yaka') this.yakaQuote('arrive', (o) => this.canPerceive(o, p));
    }
  }

  tickShots(dt) {
    for (const s of this.shots) {
      const from = { x: s.x, y: s.y, z: s.z };
      s.vy -= GRAVITY * dt;
      const to = { x: s.x + s.vx * dt, y: s.y + s.vy * dt, z: s.z + s.vz * dt };
      const wall = sightBlock(from, to, this.doors);
      const reach = wall === null ? 1 : wall;
      let struck = null;
      for (const p of this.players) {
        if (p.id === s.owner || (p.status !== 'free' && p.status !== 'attic')) continue;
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
      if (wall !== null || grounded || this.now - s.born > 4 || ground === null) {
        const k = wall === null ? 1 : Math.max(0, wall - 0.05);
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
    const names = { pot: 'clay_break', coconut: 'drop', net: 'net_land', chilli: 'chilli_land' };
    this.emit(names[s.type], at, {}, { range: 22 });
    if (s.type !== 'coconut') return;
    const y = floorAt(at.x, at.z, at.y);
    if (y !== null && isFree(at.x, at.z, y, this.doors, 0.12)) this.addItem('prop', 'coconut', { x: at.x, y: y + 0.05, z: at.z });
  }

  tickWorld() {
    for (const l of layout.lamps) {
      const state = this.lamps[l.id];
      if (state.until && state.until <= this.now) {
        state.until = 0;
        state.oil = RULES.lampSeconds;
        if (this.phase === 'search') this.emit('lamp_off', l, {}, { range: 14 });
      }
    }
    if (this.respawns.length && this.respawns[0].at <= this.now) {
      const { spot } = this.respawns.shift();
      const source = layout.throwSpots.find((s) => s.id === spot);
      this.addItem('prop', source.type, source, source.id);
    }
    while (this.prints.length && this.now - this.prints[0].at > RULES.footprintSeconds) this.prints.shift();
  }

  publicStatus(p) {
    return p.status === 'well' ? 'free' : p.status;
  }

  canPerceive(viewer, p) {
    if (viewer.status === 'firefly') return true;
    return flat(viewer, p) < RULES.sight.far && canSeeBody(viewer, p, this.doors) && !this.isHidden(viewer, p);
  }

  canReach(p, at) {
    return sightBlock({ x: p.x, y: p.y + 1.2, z: p.z }, { x: at.x, y: Math.max(at.y, p.y) + 0.25, z: at.z }, this.doors, false) === null;
  }

  tickSteps(p) {
    if (p.lastStep && flat(p, p.lastStep) < 1.5) return;
    const first = !p.lastStep;
    p.lastStep = { x: p.x, z: p.z };
    if (first || p.forced || p.status === 'well' || p.status === 'firefly') return;
    for (const o of this.players) {
      if (o === p || o.bot || flat(o, p) > 12 || this.canPerceive(o, p)) continue;
      this.emit('step', p, {}, { to: o.id });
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
      firefly: p.status === 'firefly',
      torch: this.torchOn(p),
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
      if (p === me || p.status === 'well') continue;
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
      if (this.isYaka(p) && this.yaka.form === 'changing') {
        e.action = 'changing';
        e.type = this.yaka.type;
        e.back = this.yaka.changeTo === 'human';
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
        items: me.items.map((i) => (i ? { kind: i.kind, id: i.type } : null)),
        slot: me.slot,
        ability: this.abilityCharge(me),
        action: me.action,
        prompt: found ? this.promptView(me, found) : null,
        danger: this.dangerFor(me),
        isYaka: mine,
        torch: this.torchOn(me),
        jammed: me.jamUntil > this.now,
        blind: round(Math.max(0, me.blindUntil - this.now)),
      },
    };
    if (mine) {
      const y = this.yaka;
      Object.assign(view.me, {
        yakaType: y.type,
        form: y.form,
        changeTo: y.form === 'changing' ? y.changeTo : undefined,
        change: y.form === 'changing' ? round((this.now - y.changeStart) / RULES.changeSeconds) : 0,
        canChange: this.canChange(me),
        hits: Math.floor((y.hits * RULES.hitsToBeat) / this.hitLimit),
        dark: y.type === 'mahasona' ? null : round(1 - Math.max(0, y.darkAt - this.now) / RULES[y.type === 'mohini' ? 'flicker' : 'smoke'].cooldown),
      });
      if (monster && y.type === 'riri') {
        view.me.prints = this.prints
          .filter((s) => s.by !== me.id && flat(s, me) < 22 && Math.abs(s.y - me.y) < 4)
          .slice(-90)
          .map((s) => [round(s.x), round(s.y), round(s.z), round(s.yaw), round(this.now - s.at)]);
      }
    }
    if (me.seen.items !== this.itemsVersion) {
      me.seen.items = this.itemsVersion;
      view.items = [...this.items.values()].map((i) => ({ id: i.id, kind: i.kind, type: i.type, x: round(i.x), y: round(i.y), z: round(i.z), ...(i.container && { yaw: round(i.yaw), pitch: i.pitch, scale: i.scale }) }));
    }
    if (me.seen.containers !== this.containersVersion) {
      me.seen.containers = this.containersVersion;
      view.opened = containers.filter((c) => this.containers[c.id].open).map((c) => c.id);
    }
    if (me.seen.doors !== this.doorsVersion) {
      me.seen.doors = this.doorsVersion;
      view.doors = Object.fromEntries(Object.entries(this.doors).map(([key, d]) => [key, d.broken ? 'broken' : d.open ? 'open' : 'closed']));
    }
    me.inbox = [];
    return view;
  }

  abilityCharge(p) {
    if (this.isMonster(p)) {
      if (this.yaka.type === 'riri') return 1;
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
    if (this.isYaka(p) || p.status !== 'free' || this.yaka.form !== 'yaka') return 0;
    const y = this.byId.get(this.yaka.id);
    if (y.status !== 'free') return 0;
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
      mine: this.vote.votes.has(p.id) ? this.vote.votes.get(p.id) : undefined,
    };
  }
}
