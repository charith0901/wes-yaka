import { clamp01, mix, smooth } from './builder.js';
import { GESTURES } from './gestures.js';
import { BONES } from './rig.js';

const TURN = Math.PI * 2;

const ONCE = {
  throw: {
    duration: 0.62,
    tracks: {
      armR: [[0, 0, 0, -0.1], [0.32, -2.5, 0, -0.35], [0.5, -1.5, 0.1, -0.1], [0.68, -0.6, 0.3, 0], [1, -0.1, 0, -0.1]],
      foreR: [[0, -0.6, 0, 0], [0.32, -1.75, 0, 0], [0.5, -0.15, 0, 0], [1, -0.3, 0, 0]],
      armL: [[0, 0, 0, 0.1], [0.32, -0.9, 0, 0.35], [0.6, 0.35, 0, 0.3], [1, 0, 0, 0.1]],
      chest: [[0, 0, 0, 0], [0.32, -0.12, -0.5, 0], [0.55, 0.25, 0.45, 0], [1, 0, 0, 0]],
    },
  },
  net: {
    duration: 0.75,
    tracks: {
      armR: [[0, -0.4, 0, -0.1], [0.35, -0.5, -0.7, -0.9], [0.6, -1.7, 0.3, -0.2], [1, -0.4, 0, -0.1]],
      foreR: [[0, -0.8, 0, 0], [0.35, -0.5, 0, 0], [0.6, -0.1, 0, 0], [1, -0.4, 0, 0]],
      armL: [[0, -0.4, 0, 0.1], [0.35, -0.8, -0.6, 0], [0.6, -1.7, 0, 0.35], [1, -0.4, 0, 0.1]],
      foreL: [[0, -0.8, 0, 0], [0.35, -1.1, 0, 0], [0.6, -0.1, 0, 0], [1, -0.4, 0, 0]],
      chest: [[0, 0, 0, 0], [0.35, 0.05, -0.7, 0], [0.6, 0.15, 0.4, 0], [1, 0, 0, 0]],
    },
  },
  chilli: {
    duration: 0.55,
    tracks: {
      armR: [[0, -0.6, 0, 0], [0.3, -1.0, 0, 0.35], [0.6, -1.45, 0, -0.45], [1, -0.4, 0, -0.1]],
      foreR: [[0, -1.2, 0, 0], [0.3, -1.7, 0, 0], [0.6, -0.1, 0, 0], [1, -0.5, 0, 0]],
      chest: [[0, 0, 0, 0], [0.3, 0, 0.25, 0], [0.6, 0.12, -0.3, 0], [1, 0, 0, 0]],
    },
  },
  pickup: {
    duration: 0.6,
    tracks: {
      spine: [[0, 0, 0, 0], [0.45, 0.55, 0, 0], [1, 0, 0, 0]],
      chest: [[0, 0, 0, 0], [0.45, 0.35, 0, 0], [1, 0, 0, 0]],
      armR: [[0, 0, 0, -0.05], [0.45, -1.35, 0, -0.05], [1, -0.6, 0, -0.05]],
      foreR: [[0, -0.3, 0, 0], [0.45, -0.2, 0, 0], [1, -1.2, 0, 0]],
      crouch: [[0, 0, 0, 0], [0.45, 0.62, 0, 0], [1, 0, 0, 0]],
    },
  },
  place: {
    duration: 0.75,
    tracks: {
      armR: [[0, -0.6, 0, 0], [0.5, -1.55, 0, 0.1], [0.75, -1.6, 0, 0.12], [1, -0.4, 0, 0]],
      foreR: [[0, -1.3, 0, 0], [0.5, -0.3, 0, 0], [0.75, -0.15, 0, 0], [1, -0.5, 0, 0]],
      armL: [[0, -0.6, 0, 0], [0.5, -1.55, 0, -0.1], [0.75, -1.6, 0, -0.12], [1, -0.4, 0, 0]],
      foreL: [[0, -1.3, 0, 0], [0.5, -0.3, 0, 0], [0.75, -0.15, 0, 0], [1, -0.5, 0, 0]],
    },
  },
  light: {
    duration: 0.7,
    tracks: {
      armR: [[0, -0.5, 0, 0], [0.45, -1.35, 0, 0], [0.75, -1.35, 0, 0], [1, -0.4, 0, 0]],
      foreR: [[0, -1.0, 0, 0], [0.45, -0.35, 0, 0], [0.75, -0.35, 0, 0], [1, -0.6, 0, 0]],
      head: [[0, 0, 0, 0], [0.45, 0.2, 0, 0], [1, 0, 0, 0]],
    },
  },
  hit: {
    duration: 0.45,
    tracks: {
      spine: [[0, 0, 0, 0], [0.25, -0.38, 0.15, 0], [1, 0, 0, 0]],
      head: [[0, 0, 0, 0], [0.25, -0.35, 0.3, 0.15], [1, 0, 0, 0]],
      armL: [[0, 0, 0, 0.2], [0.3, -1.2, 0, 0.7], [1, 0, 0, 0.1]],
      armR: [[0, 0, 0, -0.2], [0.3, -1.4, 0, -0.6], [1, 0, 0, -0.1]],
      foreL: [[0, -0.3, 0, 0], [0.3, -1.4, 0, 0], [1, -0.3, 0, 0]],
      foreR: [[0, -0.3, 0, 0], [0.3, -1.4, 0, 0], [1, -0.3, 0, 0]],
      jaw: [[0, 0, 0, 0], [0.25, 0.4, 0, 0], [1, 0, 0, 0]],
    },
  },
  catch: {
    duration: 0.6,
    tracks: {
      spine: [[0, -0.1, 0, 0], [0.4, 0.4, 0, 0], [1, 0, 0, 0]],
      armL: [[0, -0.6, 0, 0.7], [0.35, -1.7, 0, 0.6], [0.6, -1.45, 0, -0.3], [1, -0.2, 0, 0.2]],
      armR: [[0, -0.6, 0, -0.7], [0.35, -1.7, 0, -0.6], [0.6, -1.45, 0, 0.3], [1, -0.2, 0, -0.2]],
      foreL: [[0, -1.0, 0, 0], [0.35, -0.15, 0, 0], [0.6, -0.5, 0, 0], [1, -0.6, 0, 0]],
      foreR: [[0, -1.0, 0, 0], [0.35, -0.15, 0, 0], [0.6, -0.5, 0, 0], [1, -0.6, 0, 0]],
      jaw: [[0, 0, 0, 0], [0.35, 0.65, 0, 0], [0.7, 0.5, 0, 0], [1, 0, 0, 0]],
    },
  },
  ring: {
    duration: 0.8,
    tracks: {
      armR: [[0, -1.5, 0, -0.1], [0.3, -2.8, 0, -0.1], [0.6, -1.7, 0, -0.1], [1, -0.3, 0, -0.1]],
      foreR: [[0, -0.8, 0, 0], [0.3, -0.2, 0, 0], [0.6, -1.3, 0, 0], [1, -0.4, 0, 0]],
      spine: [[0, 0, 0, 0], [0.3, -0.1, 0, 0], [0.6, 0.28, 0, 0], [1, 0, 0, 0]],
    },
  },
  vote: {
    duration: 1.1,
    tracks: {
      armR: [[0, -0.4, 0, 0], [0.25, -1.5, 0, 0], [0.8, -1.5, 0, 0], [1, -0.4, 0, 0]],
      foreR: [[0, -1.2, 0, 0], [0.25, -0.05, 0, 0], [0.8, -0.05, 0, 0], [1, -0.5, 0, 0]],
    },
  },
};

const LOOP = {
  ...GESTURES,
  drum(t, set) {
    const l = Math.max(0, Math.sin(t * 15)) ** 2;
    const r = Math.max(0, Math.sin(t * 15 + Math.PI)) ** 2;
    set('armL', -0.36, 0, 0.42 + l * 0.12);
    set('armR', -0.36, 0, -0.42 - r * 0.12);
    set('foreL', -0.5, 0, -0.3 - (1 - l) * 0.18);
    set('foreR', -0.5, 0, 0.3 + (1 - r) * 0.18);
    set('head', 0.12 + 0.08 * Math.sin(t * 7.5), 0.12 * Math.sin(t * 3.7), 0);
  },
  incense(t, set) {
    set('armR', -1.0 + 0.22 * Math.sin(t * 4), 0.35 * Math.sin(t * 2), -0.12);
    set('foreR', -0.55, 0, 0);
    set('head', 0.22, 0.25 * Math.sin(t * 2), 0);
  },
  climb(t, set) {
    const s = Math.sin(t * 6);
    set('armL', -2.55 - s * 0.35, 0, -0.12);
    set('armR', -2.55 + s * 0.35, 0, 0.12);
    set('foreL', -0.75 + s * 0.5, 0, 0);
    set('foreR', -0.75 - s * 0.5, 0, 0);
    set('legL', -0.75 + s * 0.4, 0, 0.18);
    set('legR', -0.75 - s * 0.4, 0, -0.18);
    set('shinL', 1.25 - s * 0.45, 0, 0);
    set('shinR', 1.25 + s * 0.45, 0, 0);
    set('footL', -0.3, 0, 0);
    set('footR', -0.3, 0, 0);
    set('head', -0.45, 0, 0);
  },
  stunned(t, set) {
    set('spine', 0.3 + 0.08 * Math.sin(t * 5), 0, 0.16 * Math.sin(t * 3.2));
    set('chest', 0.22, 0.15 * Math.sin(t * 3.2 + 1), 0);
    set('head', 0.35 + 0.15 * Math.cos(t * 4), 0.2 * Math.sin(t * 4), 0.3 * Math.sin(t * 4 + 1));
    set('armL', -1.9, 0, -0.2);
    set('foreL', -2.05, 0, -0.6);
    set('armR', 0.1 + 0.1 * Math.sin(t * 3), 0, -0.35);
    set('foreR', -0.4, 0, 0);
    set('crouch', 0.3, 0, 0);
    set('jaw', 0.2, 0, 0);
  },
  caught(t, set) {
    const shake = 0.03 * Math.sin(t * 34);
    set('spine', 0.5, shake, 0);
    set('chest', 0.35, 0, shake);
    set('head', 0.4, 0, shake);
    set('armL', -2.0, 0, 0.35);
    set('armR', -2.0, 0, -0.35);
    set('foreL', -2.05, 0, -0.8);
    set('foreR', -2.05, 0, 0.8);
    set('crouch', 0.95, 0, 0);
  },
  charge(t, set) {
    set('spine', 0.5, 0, 0);
    set('chest', 0.4, 0.12 * Math.sin(t * 11), 0);
    set('head', -0.75, 0, 0);
    set('armL', 0.35 + 0.25 * Math.sin(t * 11), 0, 0.75);
    set('armR', 0.35 - 0.25 * Math.sin(t * 11), 0, -0.75);
    set('foreL', -1.3, 0, 0);
    set('foreR', -1.3, 0, 0);
    set('jaw', 0.55, 0, 0);
  },
  phase(t, set) {
    set('armL', -1.5, 0, 0.05 + 0.05 * Math.sin(t * 3));
    set('armR', -1.5, 0, -0.05 - 0.05 * Math.sin(t * 3));
    set('foreL', -0.12, 0, 0);
    set('foreR', -0.12, 0, 0);
    set('head', -0.15, 0, 0);
    set('jaw', 0.5, 0, 0);
  },
  sniff(t, set) {
    set('spine', 0.55, 0.15 * Math.sin(t * 2.4), 0);
    set('head', 0.15 + 0.08 * Math.sin(t * 13), 0.5 * Math.sin(t * 2.4), 0);
    set('crouch', 0.55, 0, 0);
  },
  cheer(t, set) {
    const s = Math.sin(t * 8);
    set('armL', -2.8, 0, 0.35 + s * 0.12);
    set('armR', -2.8, 0, -0.35 - s * 0.12);
    set('foreL', -0.3 - s * 0.15, 0, 0);
    set('foreR', -0.3 - s * 0.15, 0, 0);
    set('head', -0.2, 0, 0);
    set('lift', Math.max(0, s) * 0.09, 0, 0);
  },
};

const ALIAS = { pick: 'pickup', interact: 'place', free: 'place', freed: 'cheer', bell: 'ring' };
const ABILITY = { adura: 'incense', madinna: 'climb', drummer: 'drum', fisher: 'net', tuk: 'pickup', achchi: 'chilli', mahasona: 'charge', riri: 'sniff', mohini: 'phase' };
const NAMES = [...BONES.map((b) => b[0]), 'crouch', 'lift'];

export function resolveAction(action, kind) {
  if (!action) return null;
  const name = action === 'ability' ? ABILITY[kind] : ALIAS[action] || action;
  return ONCE[name] || LOOP[name] ? name : null;
}

export function sampleTrack(keys, t, out) {
  let k = 0;
  while (k < keys.length - 2 && t > keys[k + 1][0]) k += 1;
  const a = keys[k];
  const b = keys[k + 1];
  const f = smooth(0, 1, (t - a[0]) / (b[0] - a[0]));
  for (let i = 0; i < 3; i += 1) out[i] = mix(a[i + 1], b[i + 1], f);
  return out;
}

export class Animator {
  constructor(bones, rig, style, kind) {
    this.bones = bones;
    this.rig = rig;
    this.style = style;
    this.kind = kind;
    this.time = 0;
    this.phase = 0;
    this.speed = 0;
    this.carryR = 0;
    this.carryL = 0;
    this.last = null;
    this.once = null;
    this.loop = null;
    this.change = null;
    this.pose = Object.fromEntries(NAMES.map((n) => [n, [0, 0, 0]]));
    this.temp = [0, 0, 0];
    this.hipsY = bones.hips.position.y;
    this.thigh = rig.hips - rig.knee;
    this.shin = rig.knee - rig.ankle;
  }

  play(action) {
    const name = resolveAction(action, this.kind);
    if (name && ONCE[name]) this.once = { name, t: 0, weight: 0 };
  }

  update(dt, view) {
    const action = resolveAction(view.action, this.kind);
    if (action !== this.last) {
      if (action && ONCE[action]) this.once = { name: action, t: 0, weight: 0 };
      if (action && LOOP[action]) this.loop = { name: action, t: 0, weight: this.loop?.weight || 0 };
      this.last = action;
    }
    this.time += dt;
    const ease = 1 - Math.exp(-dt * 12);
    this.speed += ((view.speed || 0) - this.speed) * ease;
    const v = Math.abs(this.speed);
    const w = smooth(0.05, 1.1, v);
    const run = smooth(2.4, 4.8, v);
    const reach = (this.thigh + this.shin) / 0.845;
    const stride = mix(1.15, 2.25, run) * reach;
    this.phase = (this.phase + (this.speed / stride) * TURN * dt) % TURN;
    this.locomotion(w, run, view.pitch || 0);
    this.carry(ease, view.items || 0, view.twoHands);
    this.actions(dt, !!(action && LOOP[action]));
    if (this.change) this.transformation();
    this.apply(run * w);
  }

  locomotion(w, run, pitch) {
    const { style, pose, time } = this;
    const set = (name, x, y, z) => {
      const p = pose[name];
      p[0] = x;
      p[1] = y;
      p[2] = z;
    };
    const breath = Math.sin(time * (style.heavy ? 1.3 : 1.7));
    const hunch = style.hunch;
    const floating = style.float || 0;
    const ground = 1 - floating;
    const amp = w * mix(0.4, 0.78, run) * ground;
    const s = Math.sin(this.phase);
    const crouch = (style.crouch || 0) * (1 - 0.35 * run);
    pose.crouch[0] = crouch;
    pose.lift[0] = floating * (0.1 + 0.035 * breath);
    for (const [side, k, f] of [['L', 1, this.phase], ['R', -1, this.phase + Math.PI]]) {
      const swing = -Math.sin(f) * amp - run * w * 0.08 * ground;
      const lift = Math.max(0, Math.cos(f)) ** 1.4;
      const knee = w * ground * (0.1 + lift * mix(0.62, 1.35, run)) + floating * 0.35;
      set(`leg${side}`, swing + floating * (0.12 + w * 0.3), 0, k * 0.02);
      set(`shin${side}`, knee, 0, 0);
      set(`foot${side}`, -(swing + knee) * 0.62 + floating * 0.8, 0, 0);
      const armSwing = Math.sin(f) * amp * 0.85 * style.swing;
      set(`arm${side}`, armSwing + 0.04 * breath - (style.crouch || 0) * 0.35 - floating * (0.25 - w * 0.2), 0, k * (style.armOut + 0.012 * breath + run * w * 0.06));
      set(`fore${side}`, -(0.16 + (style.elbow || 0) + run * w * 0.95) - Math.max(0, -Math.sin(f)) * amp * 0.35, 0, 0);
      set(`hand${side}`, 0, 0, 0);
    }
    const twitch = style.twitch ? Math.max(0, Math.sin(time * 0.9) - 0.9) * 6 : 0;
    set('root', 0, 0, 0);
    set('hips', 0, -s * 0.07 * w * ground, Math.cos(this.phase) * 0.025 * w * ground);
    set('spine', hunch * 0.5 + run * w * 0.13 + floating * w * 0.22, s * 0.04 * w, 0);
    set('chest', hunch * 0.5 + 0.018 * breath, s * 0.1 * w * ground, 0);
    set('neck', -(style.headUp || hunch) * 0.5 - run * w * 0.06, 0, 0);
    set('head', -(style.headUp || hunch) * 0.5 - pitch * 0.55 - floating * w * 0.2, 0.05 * Math.sin(time * 0.6) * (1 - w) + twitch * 0.5 * Math.sin(time * 37), 0.02 * Math.sin(time * 0.43) + twitch * 0.35);
    set('jaw', (style.heavy || style.twitch || floating ? 0.1 : 0) + 0.02 * breath, 0, 0);
  }

  blend(name, x, y, z, k) {
    const p = this.pose[name];
    p[0] = mix(p[0], x, k);
    p[1] = mix(p[1], y, k);
    p[2] = mix(p[2], z, k);
  }

  carry(ease, items, twoHands) {
    this.carryR += ((items > 0 ? 1 : 0) - this.carryR) * ease;
    this.carryL += ((items > 1 || (items && twoHands) ? 1 : 0) - this.carryL) * ease;
    const bob = 0.03 * Math.sin(this.phase * 2);
    if (this.carryR > 0.01) {
      this.blend('armR', -0.42 + bob, 0, -0.14 - this.style.armOut * 0.5, this.carryR);
      this.blend('foreR', -1.2, 0, 0.12, this.carryR);
    }
    if (this.carryL > 0.01) {
      this.blend('armL', -0.42 - bob, 0, 0.14 + this.style.armOut * 0.5, this.carryL);
      this.blend('foreL', -1.2, 0, -0.12, this.carryL);
    }
  }

  actions(dt, looping) {
    if (this.loop) {
      this.loop.t += dt;
      this.loop.weight = clamp01(this.loop.weight + (looping ? dt : -dt) * 7);
      const k = smooth(0, 1, this.loop.weight);
      if (k > 0) LOOP[this.loop.name](this.loop.t, (name, x, y, z) => this.blend(name, x, y, z, k));
      else if (!looping) this.loop = null;
    }
    if (this.once) {
      const clip = ONCE[this.once.name];
      this.once.t += dt / clip.duration;
      const t = this.once.t;
      if (t >= 1) {
        this.once = null;
        return;
      }
      const k = smooth(0, 0.14, t) * (1 - smooth(0.74, 1, t));
      for (const name in clip.tracks) {
        sampleTrack(clip.tracks[name], t, this.temp);
        const additive = name === 'spine' || name === 'chest' || name === 'head';
        const p = this.pose[name];
        if (additive) for (let i = 0; i < 3; i += 1) p[i] += this.temp[i] * k;
        else this.blend(name, this.temp[0], this.temp[1], this.temp[2], k);
      }
    }
  }

  transformation() {
    const { t, form } = this.change;
    const shake = Math.sin(this.time * 47) * 0.05;
    if (form === 'villager') {
      const k = smooth(0, 0.22, t);
      const strain = k * (1 + 0.25 * Math.sin(this.time * 31));
      this.blend('spine', 0.35 * strain, shake * 2, shake, k);
      this.blend('chest', 0.25, -shake, shake * 2, k);
      this.blend('head', 0.1 - 0.75 * smooth(0.45, 0.7, t), shake * 3, shake * 2, k);
      this.blend('armL', -2.0, 0, 0.3 + shake, k);
      this.blend('armR', -2.0, 0, -0.3 + shake, k);
      this.blend('foreL', -2.0, 0, -0.75, k);
      this.blend('foreR', -2.0, 0, 0.75, k);
      this.blend('crouch', 0.55, 0, 0, k);
    } else {
      const rise = smooth(0.45, 0.8, t);
      const k = 1 - smooth(0.86, 1, t);
      this.blend('spine', mix(0.7, -0.28, rise), shake * rise, 0, k);
      this.blend('chest', mix(0.5, -0.2, rise), 0, shake, k);
      this.blend('neck', mix(0.2, -0.05, rise), 0, 0, k);
      this.blend('head', mix(0.4, -0.08, rise), shake * 2 * rise, 0, k);
      this.blend('armL', mix(-1.6, -0.75, rise), 0, mix(0.1, 1.25, rise), k);
      this.blend('armR', mix(-1.6, -0.75, rise), 0, -mix(0.1, 1.25, rise), k);
      this.blend('foreL', mix(-2.0, -0.95, rise), 0, 0, k);
      this.blend('foreR', mix(-2.0, -0.95, rise), 0, 0, k);
      this.blend('crouch', mix(0.75, 0.15, rise), 0, 0, k);
      this.blend('jaw', rise * 0.75, 0, 0, k);
    }
  }

  apply(flight) {
    const { pose, bones } = this;
    const crouch = pose.crouch[0];
    if (crouch) {
      for (const side of ['L', 'R']) {
        pose[`leg${side}`][0] -= crouch * 0.95;
        pose[`shin${side}`][0] += crouch * 1.75;
        pose[`foot${side}`][0] -= crouch * 0.8;
      }
    }
    for (const [name] of BONES) {
      const p = pose[name];
      bones[name].rotation.set(p[0], p[1], p[2]);
    }
    let drop = 0;
    for (const side of ['L', 'R']) {
      const a = pose[`leg${side}`][0];
      const b = a + pose[`shin${side}`][0];
      drop = Math.max(drop, Math.cos(a) * this.thigh + Math.cos(b) * this.shin);
    }
    const bounce = flight * 0.045 * Math.abs(Math.cos(this.phase));
    bones.hips.position.y = this.hipsY - (this.thigh + this.shin - drop) * (1 - (this.style.float || 0)) + bounce + pose.lift[0];
  }
}
