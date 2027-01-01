import { layout } from '../world/layout.js';
import { containerById, containers } from '../world/containers.js';
import { reachPoint } from '../core/hiding.js';
import { RULES } from '../core/rules.js';
import { canSee, findPath, isFree, randomNode, roomAt } from '../core/nav.js';

const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const doorById = Object.fromEntries(layout.doors.map((d) => [d.id, d]));
const lampByRoom = Object.fromEntries(layout.lamps.map((l) => [l.room, l]));
const yawTo = (from, to) => Math.atan2(-(to.x - from.x), -(to.z - from.z));
const turn = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
const searchSpots = layout.maskSpots.map((s) => ({ id: s.id, x: s.x, y: s.y - (s.y > 3.5 ? s.y - 3.6 : s.y), z: s.z }));
const lookPlaces = [...searchSpots, ...containers.map((c) => ({ id: c.id, container: c.id, ...c.stand }))];

class Brain {
  constructor(id, random) {
    this.id = id;
    this.random = random;
    this.path = null;
    this.step = 0;
    this.goal = null;
    this.nextPathAt = 0;
    this.thinkAt = random() * 0.4;
    this.task = null;
    this.visited = new Map();
    this.fear = null;
    this.fearUntil = 0;
    this.suspicion = new Map();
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
    this.ignored = new Map();
    this.jitter = 0;
    this.noticed = new Map();
    this.torchAt = 2 + random() * 8;
    this.hides = random() < 0.6;
  }
}

export class Bots {
  constructor(match, random = Math.random) {
    this.match = match;
    this.random = random;
    this.brains = new Map();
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
      if (p.forced || p.status === 'well') {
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
      m.command(brain.id, { name: 'vote', target });
    }
  }

  think(brain, p) {
    const m = this.match;
    if (p.status === 'attic' || p.status === 'store') {
      this.wait(brain, p);
      return;
    }
    if (p.status === 'firefly') {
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
      m.command(p.id, { name: 'chat', id: p.status === 'store' ? 'notMe' : 'saveMe' });
    }
    if (!brain.path && this.random() < 0.05) {
      const spots = p.status === 'attic' ? layout.attic.spots : [layout.grainStore.spot];
      this.go(brain, p, spots[Math.floor(this.random() * spots.length)], 0.7);
    }
  }

  drift(brain, p) {
    const m = this.match;
    const living = m.villagers.filter((v) => v.status === 'free');
    const friend = living[p.id.length % Math.max(1, living.length)];
    if (m.phase === 'escape') this.go(brain, p, { x: 0, y: 0, z: -9 }, 1.5);
    else if (friend && flat(friend, p) > 5) this.go(brain, p, friend, 2);
  }

  monsterSeen(p) {
    const m = this.match;
    if (m.yaka.form !== 'yaka') return null;
    const y = m.byId.get(m.yaka.id);
    if (y === p || y.status !== 'free') return null;
    const d = flat(p, y);
    if (d < 4 && Math.abs(p.y - y.y) < 1.5 && !m.isHidden(p, y)) return y;
    return d < 17 && m.sees(p, y) ? y : null;
  }

  observe(brain, p) {
    const m = this.match;
    const y = m.byId.get(m.yaka.id);
    if (m.yaka.form === 'changing' && y.status === 'free' && flat(p, y) < 14 && m.sees(p, y)) {
      const dx = y.x - p.x;
      const dz = y.z - p.z;
      const front = (-Math.sin(p.yaw) * dx - Math.cos(p.yaw) * dz) / (Math.hypot(dx, dz) || 1);
      if (front > 0.2 && brain.sure !== y.id) {
        brain.sure = y.id;
        m.command(p.id, { name: 'chat', id: 'thatIsYaka' });
      }
    }
    const seen = this.monsterSeen(p);
    if (!seen) return;
    if (!brain.fear) brain.reactAt = m.now + 0.25 + this.random() * 0.4;
    brain.fear = { x: seen.x, y: seen.y, z: seen.z };
    brain.fearUntil = m.now + 5;
    for (const o of m.players) {
      if (o === p || o.status !== 'free' || m.isMonster(o)) continue;
      if (flat(o, p) < 14 && m.sees(p, o)) brain.suspicion.set(o.id, -5);
      else if (!brain.sure) brain.suspicion.set(o.id, Math.min(3, (brain.suspicion.get(o.id) || 0) + 0.02));
    }
  }

  thinkVillager(brain, p) {
    const m = this.match;
    const seen = this.monsterSeen(p);
    if (brain.fear && m.now > brain.fearUntil) brain.fear = null;
    if (seen && m.now >= brain.reactAt && this.fight(brain, p, seen)) return;
    if (m.phase === 'escape') {
      this.escape(brain, p, seen);
      return;
    }
    if (seen && m.now >= brain.reactAt && flat(p, seen) < 11) {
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
    if (wanted !== p.torch) m.command(p.id, { name: 'torch' });
  }

  lieLow(brain, p) {
    const m = this.match;
    if (!brain.hides || !brain.fear || p.torch || !m.isDark(p) || flat(p, brain.fear) < 5) return false;
    if (brain.task === 'flee' && brain.path) return true;
    brain.path = null;
    brain.task = 'hide';
    return true;
  }

  fight(brain, p, foe) {
    const m = this.match;
    const d = flat(p, foe);
    if (d > 9 || !canSee(p, foe, m.doors)) return false;
    const lead = d / 14;
    const target = { x: foe.x - Math.sin(foe.yaw) * foe.speed * lead, z: foe.z - Math.cos(foe.yaw) * foe.speed * lead };
    const ready = m.abilityReady(p);
    const special = (p.role === 'fisher' && ready && d < 8) || (p.role === 'achchi' && ready && d < 5.5);
    const armed = p.items.some((i) => i && i.kind === 'prop');
    if (!special && !armed) return false;
    if (this.random() < 0.3) return false;
    brain.aim = { yaw: yawTo(p, target) + (this.random() - 0.5) * 0.2, until: m.now + 0.5 };
    p.yaw = brain.aim.yaw;
    p.pitch = Math.max(-0.4, -0.12 + d * 0.012);
    m.command(p.id, { name: special ? 'ability' : 'throw' });
    p.pitch = 0;
    return false;
  }

  escape(brain, p, seen) {
    const m = this.match;
    if (m.doors.cellar.open) {
      if (seen && flat(p, seen) < 5 && this.random() < 0.3) this.flee(brain, p, seen);
      else this.go(brain, p, { x: 0, y: -3.2, z: -22 }, 1.5, seen);
      return;
    }
    if (seen && flat(p, seen) < (p.hold ? 4.5 : 7)) {
      p.hold = null;
      this.flee(brain, p, seen);
      return;
    }
    if (p.hold) return;
    const door = layout.cellarDoor;
    if (flat(p, door) < 1.6 && Math.abs(p.y) < 1) {
      brain.path = null;
      p.yaw = yawTo(p, door);
      m.command(p.id, { name: 'use', down: true });
      return;
    }
    brain.task = 'openCellar';
    this.go(brain, p, { x: 0, y: 0, z: door.z + 1 }, 0.5, seen);
  }

  flee(brain, p, foe) {
    const m = this.match;
    if (brain.task === 'flee' && brain.path && m.now < brain.nextPathAt + 0.6) return;
    let best = null;
    let bestScore = -Infinity;
    for (let i = 0; i < 7; i += 1) {
      const n = randomNode(this.random, (q) => q.y > -1 && flat(q, p) < 20 && flat(q, p) > 5 && roomAt(q.x, q.y, q.z) !== 'grainStore' && roomAt(q.x, q.y, q.z) !== 'attic');
      if (!n) continue;
      const score = flat(n, foe) - flat(n, p) * 0.35 + (canSee(foe, n, m.doors) ? 0 : 4);
      if (score > bestScore) {
        bestScore = score;
        best = n;
      }
    }
    if (best) {
      brain.task = 'flee';
      this.go(brain, p, best, 1.2, foe, true);
      if (m.now > brain.nextChat) {
        brain.nextChat = m.now + 10 + this.random() * 10;
        m.command(p.id, { name: 'chat', id: 'run' });
      }
    }
  }

  freeSlot(p) {
    return p.items.indexOf(null);
  }

  grabNearby(brain, p) {
    const m = this.match;
    const spare = this.freeSlot(p) >= 0;
    const spareProp = p.items.findIndex((i) => i && i.kind === 'prop') >= 0;
    const props = p.items.filter((i) => i && i.kind === 'prop').length;
    let best = null;
    let bestD = Infinity;
    for (const item of m.items.values()) {
      if ((brain.ignored.get(item.id) || 0) > m.now) continue;
      if (Math.abs(item.y - p.y) > 1.6) continue;
      const mask = item.kind === 'mask';
      if (mask ? !spare && !spareProp : !spare || props >= (m.phase === 'escape' ? 2 : 1)) continue;
      const d = flat(item, p) * (mask ? 0.6 : 1.4);
      if (d > (mask ? 3 : 7) || d >= bestD) continue;
      if (mask && !this.notices(brain, item)) continue;
      const shown = reachPoint(item);
      if (flat(shown, p) > 1.8 && !canSee(p, { x: shown.x, y: shown.y - 0.9, z: shown.z }, m.doors)) continue;
      best = item;
      bestD = d;
    }
    if (!best) return false;
    const at = reachPoint(best);
    if (flat(at, p) < 1.75 && m.canReach(p, at)) {
      p.yaw = yawTo(p, at);
      m.take(p, best);
      brain.pauseUntil = m.now + 0.4 + this.random() * 0.5;
      if (best.kind === 'mask' && this.random() < 0.5) m.command(p.id, { name: 'chat', id: 'foundMask' });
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
    const lamp = lampByRoom[room];
    if (!lamp || m.now < brain.nextLamp) return false;
    const state = m.lamps[lamp.id];
    if (state.until > m.now || state.readyAt > m.now) return false;
    if (flat(lamp, p) < 1.8) {
      p.yaw = yawTo(p, lamp);
      m.lightLamp(p, lamp);
      brain.nextLamp = m.now + 14 + this.random() * 22;
      return true;
    }
    if (flat(lamp, p) > 7) return false;
    if (brain.task !== lamp.id) {
      brain.task = lamp.id;
      brain.taskSince = m.now;
    } else if (m.now - brain.taskSince > 6) {
      brain.nextLamp = m.now + 20;
      return false;
    }
    this.go(brain, p, { x: lamp.x, y: p.y, z: lamp.z }, 1.3);
    return true;
  }

  rescue(brain, p) {
    const m = this.match;
    if (!m.prisoners().length) return false;
    const enclosed = roomAt(p.x, p.y, p.z) === 'attic';
    const door = layout.attic.release;
    const helpers = m.players.filter((o) => o.status === 'free' && !m.isMonster(o)).sort((a, b) => flat(a, door) - flat(b, door));
    if (!enclosed && helpers.indexOf(p) > 1) return false;
    if (brain.fear && flat(brain.fear, door) < 8) return false;
    const target = doorById[layout.attic.door];
    if (flat(p, target) < 1.7 && Math.abs(p.y - target.y) < 1) {
      brain.path = null;
      p.yaw = yawTo(p, target);
      if (!p.hold) m.command(p.id, { name: 'use', down: true });
      return true;
    }
    brain.task = 'rescue';
    this.go(brain, p, enclosed ? { x: target.x, y: target.y, z: target.z - 1.1 } : door, 0.5, brain.fear);
    return true;
  }

  deliver(brain, p) {
    const m = this.match;
    const index = p.items.findIndex((i) => i && i.kind === 'mask');
    if (index < 0) return false;
    const masks = p.items.filter((i) => i && i.kind === 'mask').length;
    const missing = m.masks.filter((k) => !k.placed).length;
    if (masks === 1 && missing > 2 && this.freeSlot(p) >= 0 && m.isYaka(p) && this.random() < 0.02) return false;
    const mask = p.items[index].type;
    const slot = layout.cellarDoor.slots.find((s) => s.mask === mask);
    const stand = { x: Math.max(-2, Math.min(2, slot.x)), y: 0, z: -10.4 };
    if (flat(p, stand) < 0.9 && Math.abs(p.y) < 1) {
      p.slot = index;
      p.yaw = yawTo(p, slot);
      p.pitch = Math.atan2(slot.y - 1.55, flat(p, slot));
      m.command(p.id, { name: 'use', down: true });
      p.pitch = 0;
      brain.pauseUntil = m.now + 0.8 + this.random();
      brain.path = null;
      return true;
    }
    brain.task = 'deliver';
    this.go(brain, p, stand, 0.4, brain.fear);
    return true;
  }

  accuse(brain, p) {
    const m = this.match;
    if (!brain.sure || m.bellUsed || m.phase !== 'search') return false;
    const known = m.byId.get(brain.sure);
    if (!known) return false;
    if (flat(p, layout.bell) < 2) {
      p.yaw = yawTo(p, layout.bell);
      m.command(p.id, { name: 'use', down: true });
      return true;
    }
    brain.task = 'bell';
    this.go(brain, p, { x: layout.bell.x, y: 0, z: layout.bell.z + 1.4 }, 0.8, brain.fear);
    return true;
  }

  useSmoke(brain, p) {
    const m = this.match;
    if (p.role === 'adura' && m.abilityReady(p) && this.random() < 0.01) m.command(p.id, { name: 'ability' });
    if (p.role === 'drummer' && m.abilityReady(p) && this.random() < 0.006 && m.players.some((o) => o !== p && o.status === 'free' && flat(o, p) < 7)) m.command(p.id, { name: 'ability' });
  }

  search(brain, p) {
    const m = this.match;
    if (brain.task === 'search' && brain.goal) {
      if (brain.path) return;
      if (this.openGoal(brain, p)) return;
      if (flat(p, brain.goal) < 3) brain.visited.set(brain.goalId, m.now);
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
      const score = flat(p, s) * 0.7 + Math.abs(p.y - s.y) * 3 + this.random() * 14 + (last === undefined ? 0 : Math.max(0, 260 - (m.now - last)) * 0.4);
      if (score < bestScore) {
        bestScore = score;
        best = s;
      }
    }
    brain.task = 'search';
    brain.goalId = best.id;
    this.go(brain, p, best, best.container ? 0.6 : 1.5, brain.fear, true);
  }

  openGoal(brain, p) {
    const m = this.match;
    const state = m.containers[brain.goalId];
    if (!state || state.open) return false;
    const { front } = containerById[brain.goalId];
    if (flat(p, front) > RULES.reach || Math.abs(front.y - p.y) > 1.6 || !m.canReach(p, front)) return false;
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
    if (y.form === 'changing') return;
    if (y.form === 'yaka') {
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
        m.command(p.id, { name: 'change' });
        return;
      }
    } else if (m.now > brain.calmUntil && this.stalk(brain, p)) {
      return;
    }
    if (m.now < brain.pauseUntil) return;
    if (this.grabNearby(brain, p)) return;
    const masks = p.items.filter((i) => i && i.kind === 'mask').length;
    if (masks) {
      if (brain.maskPlan === undefined || m.now > brain.maskPlanUntil) {
        brain.maskPlan = this.random() < 0.6 ? 'place' : 'hide';
        brain.maskPlanUntil = m.now + 70;
        const spot = searchSpots[Math.floor(this.random() * searchSpots.length)];
        brain.hideAt = spot;
      }
      if (brain.maskPlan === 'place') {
        this.deliver(brain, p);
        return;
      }
      if (flat(p, brain.hideAt) < 1.8) {
        p.slot = p.items.findIndex((i) => i && i.kind === 'mask');
        m.command(p.id, { name: 'drop' });
        for (const item of m.items.values()) if (item.kind === 'mask' && flat(item, p) < 2.5) brain.ignored.set(item.id, m.now + 200);
        brain.maskPlan = undefined;
        brain.path = null;
        return;
      }
      brain.task = 'hide';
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
    if (brain.task === 'guard') {
      if (brain.path) return;
      brain.task = null;
      brain.pauseUntil = this.match.now + 2 + this.random() * 4;
      return;
    }
    const spots = [{ x: 0, y: 0, z: -8 }, { x: -2, y: 0, z: -10 }, { x: 2, y: 0, z: -7.5 }, { x: 0, y: 0, z: -3 }, { x: 7, y: 0, z: -8.5 }];
    brain.task = 'guard';
    this.go(brain, p, spots[Math.floor(this.random() * spots.length)], 1, null, true);
  }

  pickPrey(brain, p) {
    const m = this.match;
    let best = null;
    let bestD = 9;
    const near = m.players.filter((o) => o !== p && o.status === 'free');
    for (const o of near) {
      const d = flat(o, p);
      if (d >= bestD || Math.abs(o.y - p.y) > 1.5 || !m.sees(p, o)) continue;
      const witnesses = near.filter((w) => w !== o && flat(w, p) < 13 && m.sees(w, p)).length;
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
    const lamp = lampByRoom[room];
    if (!lamp || !m.isLit(room) || flat(lamp, p) > 8) return false;
    if (flat(lamp, p) < 1.8) {
      p.yaw = yawTo(p, lamp);
      m.snuffLamp(p, lamp);
      brain.path = null;
      return true;
    }
    if (brain.task !== 'snuff') {
      brain.task = 'snuff';
      brain.taskSince = m.now;
    } else if (m.now - brain.taskSince > 7) return false;
    this.go(brain, p, { x: lamp.x, y: p.y, z: lamp.z }, 1.3);
    return true;
  }

  useDark(brain, p, target) {
    const m = this.match;
    if (m.yaka.darkAt > m.now) return;
    const d = flat(p, target);
    const { lamps, torches } = m.lightsNear(p);
    const smoke = m.yaka.type === 'riri' && d < 5 && target.items.some((i) => i && i.kind === 'prop');
    const flicker = m.yaka.type === 'mohini' && d < 10 && lamps.length + torches.length > 0;
    if ((smoke || flicker) && this.random() < 0.12) m.command(p.id, { name: 'torch' });
  }

  stalk(brain, p) {
    const m = this.match;
    const near = m.players.filter((o) => o !== p && o.status === 'free');
    if (!near.length) return false;
    if (brain.task === 'stalk' && brain.path) return true;
    if (this.random() > 0.12) return false;
    const target = near[Math.floor(this.random() * near.length)];
    brain.task = 'stalk';
    this.go(brain, p, target, 3);
    return true;
  }

  hunt(brain, p) {
    const m = this.match;
    if (m.findCatch(p)) {
      brain.lastSeen = null;
      brain.calmUntil = m.now + (85 + this.random() * 50) * this.haste;
      brain.sated = m.phase === 'search';
      if (this.random() < 0.6) m.command(p.id, { name: 'use', down: true });
      return;
    }
    if (brain.sated && m.now > brain.huntUntil + 25) brain.sated = false;
    const near = m.players.filter((o) => o !== p && o.status === 'free');
    let target = null;
    let bestD = Infinity;
    for (const o of near) {
      const d = flat(o, p) + Math.abs(o.y - p.y) * 3;
      const visible = d < (m.torchOn(o) ? 28 : 20) && m.sees(p, o);
      const known = visible || (m.yaka.type === 'riri' && d < 14) || (m.yaka.type === 'mohini' && o.id === brain.hunting && d < 9);
      if (!known || d >= bestD || (brain.sated && d > 4)) continue;
      target = o;
      bestD = d;
    }
    if (target) {
      brain.hunting = target.id;
      brain.lastSeen = { x: target.x, y: target.y, z: target.z };
      if (m.phase === 'search' && m.now > brain.huntUntil) brain.sated = true;
      const lined = canSee(p, target, m.doors);
      this.useDark(brain, p, target);
      const d = flat(p, target);
      p.yaw += turn(p.yaw, yawTo(p, target)) * 0.7;
      if (m.yaka.type === 'mahasona' && m.abilityReady(p) && lined && d > 3 && d < 8.5 && this.random() < 0.25) {
        p.yaw = yawTo(p, target);
        m.command(p.id, { name: 'ability' });
        return;
      }
      if (m.yaka.type === 'mohini' && m.abilityReady(p) && !lined && this.random() < 0.6) {
        p.yaw = yawTo(p, target);
        m.command(p.id, { name: 'ability' });
      }
      brain.task = 'hunt';
      this.go(brain, p, target, 0.3, null, m.now > brain.nextPathAt);
      return;
    }
    if (m.phase === 'escape') {
      if (brain.path) return;
      const options = [{ x: 0, y: 0, z: -8 }, { x: 0, y: 0, z: -3 }];
      if (m.doors.cellar.open) options.push({ x: 0, y: -3.2, z: -21 }, { x: 0, y: -3.2, z: -24 }, { x: 0, y: -3.2, z: -21 });
      this.go(brain, p, options[Math.floor(this.random() * options.length)], 1);
      return;
    }
    if (brain.lastSeen && m.now < brain.huntUntil) {
      if (flat(p, brain.lastSeen) < 1.5) brain.lastSeen = null;
      else this.go(brain, p, brain.lastSeen, 1);
      return;
    }
    const watched = near.some((o) => flat(o, p) < 18 && m.sees(o, p));
    if (!watched && m.phase === 'search' && this.snuff(brain, p)) return;
    if (watched && brain.sated && m.yaka.type === 'riri' && m.yaka.darkAt <= m.now) m.command(p.id, { name: 'torch' });
    if (!watched && m.canChange(p)) {
      brain.path = null;
      brain.lastSeen = null;
      brain.calmUntil = m.now + (75 + this.random() * 45) * this.haste;
      brain.sated = false;
      m.command(p.id, { name: 'change' });
      return;
    }
    if (!brain.path) {
      const spot = searchSpots[Math.floor(this.random() * searchSpots.length)];
      this.go(brain, p, spot, 1.5);
    }
  }

  go(brain, p, to, near = 1, avoid = null, force = false) {
    const m = this.match;
    const same = brain.goal && Math.hypot(brain.goal.x - to.x, brain.goal.z - to.z) < 0.8 && Math.abs(brain.goal.y - to.y) < 1;
    if (brain.path && same && !force) return;
    if (m.now < brain.nextPathAt || this.pathBudget <= 0) return;
    this.pathBudget -= 1;
    const locked = (id) => {
      const d = m.doors[id];
      if (d.locked || (id === 'cellar' && !d.open)) return true;
      return id === layout.attic.door && p.status === 'attic';
    };
    brain.nextPathAt = m.now + (brain.task === 'hunt' || (avoid && m.phase === 'escape') ? 0.45 : 0.9);
    brain.goal = { x: to.x, y: to.y, z: to.z };
    brain.near = near;
    brain.path = findPath(p, to, locked, avoid);
    brain.step = 1;
    brain.stuck = 0;
  }

  clearWay(a, b, doors) {
    if (Math.abs(a.y - b.y) > 0.25) return false;
    const d = flat(a, b);
    for (let t = 0.3; t < d; t += 0.3) {
      if (!isFree(a.x + ((b.x - a.x) * t) / d, a.z + ((b.z - a.z) * t) / d, a.y, doors, 0.34)) return false;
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
    while (brain.step < path.length && flat(p, path[brain.step]) < 0.4) brain.step += 1;
    const end = path[path.length - 1];
    if (brain.step >= path.length || (flat(p, brain.goal) < brain.near && Math.abs(p.y - brain.goal.y) < 1.4) || flat(p, end) < 0.35) {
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
      if (id && !m.doors[id].open && !m.doors[id].broken && flat(p, doorById[id]) < 1.6) m.setDoor(p, id, true);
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
    const hurry = m.phase === 'escape' || brain.fear || m.isMonster(p) || brain.task === 'rescue';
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
}
