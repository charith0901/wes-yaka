import { createCharacter } from './kit.js';

const BACKLOG = 14;

const mix = (a, b, t) => a + (b - a) * t;
const mixAngle = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;

class Actor {
  constructor(options, scene, fx) {
    this.character = createCharacter(options);
    this.scene = scene;
    this.samples = [];
    this.state = null;
    this.changing = false;
    this.firefly = false;
    this.missing = 0;
    this.stride = 0;
    this.walked = 0;
    scene.add(this.character.group);
    fx.adopt?.(this.character.group);
  }

  push(now, state) {
    this.missing = 0;
    const last = this.samples.at(-1);
    if (last && Math.hypot(last.x - state.x, last.z - state.z) > 4) this.samples.length = 0;
    this.samples.push({ now, ...state });
    this.state ||= this.samples[0];
    if (this.samples.length > BACKLOG) this.samples.shift();
    if (state.firefly && !this.firefly) {
      this.firefly = true;
      this.character.setFirefly(true);
    }
    const changing = state.action === 'changing';
    if (changing && !this.changing) {
      if (state.back) this.character.playTransform(true, state.type, true);
      this.character.playTransform(!state.back, state.type);
      this.forward = !state.back;
    } else if (!changing && this.changing && this.forward) this.character.playTransform(false, undefined, true);
    this.changing = changing;
  }

  place(clock) {
    const { samples } = this;
    while (samples.length > 2 && samples[1].now <= clock) samples.shift();
    const a = samples[0];
    const b = samples[1] || a;
    const span = b.now - a.now;
    const t = span > 0 ? Math.max(0, Math.min(1.25, (clock - a.now) / span)) : 1;
    const { position } = this.character.group;
    const x = mix(a.x, b.x, t);
    const z = mix(a.z, b.z, t);
    this.walked = Math.hypot(x - position.x, z - position.z);
    position.set(x, mix(a.y, b.y, t), z);
    this.character.group.rotation.y = mixAngle(a.yaw, b.yaw, Math.min(1, t));
    this.state = b;
  }

  update(dt) {
    const action = this.state.action === 'changing' ? null : this.state.action;
    this.character.update(dt, { speed: this.state.speed, action, carrying: this.state.carrying, pitch: this.state.pitch });
  }

  dispose() {
    this.scene.remove(this.character.group);
    this.character.dispose();
  }
}

export class Actors {
  constructor({ scene, fx, roster, quality }) {
    this.scene = scene;
    this.fx = fx;
    this.quality = quality;
    this.people = new Map(roster.map((p) => [p.id, p]));
    this.list = new Map();
  }

  sync(now, view) {
    const seen = new Set();
    for (const e of view.entities) {
      seen.add(e.id);
      this.ensure(e.id, { role: this.people.get(e.id).role, look: this.people.get(e.id).look, quality: this.quality }).push(now, e);
    }
    if (view.yaka) {
      seen.add('yaka');
      const known = this.list.has('yaka');
      const actor = this.ensure('yaka', { yakaType: view.yaka.type, quality: this.quality });
      actor.push(now, view.yaka);
      if (!known) actor.character.playTransform(true, view.yaka.type, true);
    }
    for (const [id, actor] of this.list) {
      if (seen.has(id)) continue;
      actor.missing += 1;
      if (actor.missing > 1 || actor.changing || id === 'yaka') {
        actor.dispose();
        this.list.delete(id);
      }
    }
  }

  ensure(id, options) {
    if (!this.list.has(id)) this.list.set(id, new Actor(options, this.scene, this.fx));
    return this.list.get(id);
  }

  update(dt, clock, onStep) {
    for (const [id, actor] of this.list) {
      actor.place(clock);
      actor.update(dt);
      if (actor.state.firefly) continue;
      actor.stride += Math.min(actor.walked, 1);
      const gap = actor.state.speed > 3 ? 1.55 : 1.15;
      if (actor.stride > gap) {
        actor.stride = 0;
        onStep(actor.character.group.position, id === 'yaka' ? 1.15 : 0.8);
      }
    }
  }

  setQuality(level) {
    this.quality = level;
    for (const { character } of this.list.values()) character.setQuality?.(level);
  }

  torches() {
    const list = [];
    for (const { state, character } of this.list.values()) {
      if (!state?.torch) continue;
      const { position, rotation } = character.group;
      list.push({ x: position.x, y: position.y + 0.86, z: position.z, yaw: rotation.y, pitch: state.pitch });
    }
    return list;
  }

  positionOf(id) {
    return this.list.get(id)?.character.group.position || null;
  }

  isFirefly(id) {
    return Boolean(this.list.get(id)?.firefly);
  }

  dispose() {
    for (const actor of this.list.values()) actor.dispose();
    this.list.clear();
  }
}
