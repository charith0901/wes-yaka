import * as THREE from 'three';
import { layout } from '../world/layout.js';
import { createCampfire, createCharacter, createFramePacer, createFx, createQualityScaler, createWorld, loadModel, preload, prepareTextures } from './kit.js';
import { sharedRenderer } from './renderer.js';

const FIRE = { x: -1.3, z: 25 };
const CAMERA = { height: 1.5, away: 8.4 };
const LAMPS = ['lampVerandah', 'lampUpperHall'];
const LAMP_STRENGTH = 13;
const NARROW = 720;
const FPS = 30;
const SLOW_FPS = 20;
const LEVELS = ['low', 'medium', 'high'];
const TAG_HEIGHT = 1.98;
const WALK = 1.7;
const LOOPS = { warm: [3, 6], squat: [4, 7], wave: [1.6, 2.6], laugh: [2, 3.2], dance: [3.5, 6], clap: [1.8, 3], stretch: [2.9, 3], peer: [3, 5], shiver: [2, 3.5], cheer: [1.4, 2.2], drum: [3, 5], incense: [2.5, 4] };
const COMMON = ['warm', 'warm', 'warm', 'squat', 'wave', 'laugh', 'dance', 'clap', 'stretch', 'peer', 'shiver', 'cheer', 'talk', 'talk', 'talk', 'feed'];
const OWN = { adura: 'incense', madinna: 'dance', drummer: 'drum', fisher: 'net', tuk: 'feed', achchi: 'chilli' };
const OWN_SHARE = 0.22;

const between = ([low, high]) => low + Math.random() * (high - low);
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const turnTo = (from, to) => Math.atan2(from.x - to.x, from.z - to.z);

const GAP = 0.85;

function slotAt(index, count) {
  const left = Math.floor(count / 2);
  const onLeft = index < left;
  const size = onLeft ? left : count - left;
  const step = onLeft ? left - 1 - index : index - left;
  const reach = Math.min(3.6, 0.9 + 0.9 * size);
  const away = size > 1 ? GAP + (step / (size - 1)) * (reach - GAP) : 1.25;
  return { x: FIRE.x + (onLeft ? -away : away), z: FIRE.z - 1.6 + (away * 0.27) ** 2 * 2 };
}

class Guest {
  constructor(player, slot, arriving) {
    this.slot = slot;
    this.at = arriving ? { x: FIRE.x + Math.sign(slot.x - FIRE.x || 1) * 8, z: slot.z - 1.5 } : { ...slot };
    this.yaw = turnTo(this.at, { x: FIRE.x, z: FIRE.z + 3.5 });
    this.speed = 0;
    this.action = null;
    this.until = 0;
    this.restUntil = between([0.2, 3]);
    this.character = null;
    this.player = player;
  }

  get kind() {
    return `${this.player.role}:${this.player.look}`;
  }

  get free() {
    return Boolean(this.character) && !this.action && !this.speed;
  }

  start(action, until) {
    this.action = action;
    this.until = until;
  }

  walk(dt) {
    const dx = this.slot.x - this.at.x;
    const dz = this.slot.z - this.at.z;
    const left = Math.hypot(dx, dz);
    const step = Math.min(left, WALK * dt);
    this.speed = left > 0.04 ? WALK : 0;
    if (left > 0.001) {
      this.at.x += (dx / left) * step;
      this.at.z += (dz / left) * step;
    }
    if (this.speed) {
      this.action = null;
      this.partner = null;
    }
    return left > 0.3 ? turnTo(this.at, this.slot) : null;
  }

  drop() {
    this.character?.dispose();
    this.character = null;
  }
}

export class Camp {
  constructor({ canvas, ui, audio }) {
    this.canvas = canvas;
    this.ui = ui;
    this.audio = audio;
    this.guests = new Map();
    this.time = 0;
    this.sparkAt = 0;
    this.crackleAt = 0;
    this.camera = new THREE.PerspectiveCamera(32, 1, 0.1, 120);
    this.point = new THREE.Vector3();
    this.frame = this.frame.bind(this);
    this.resize = this.resize.bind(this);
    window.addEventListener('resize', this.resize);
  }

  setPlayers(players) {
    const mine = players.findIndex((p) => p.isMe);
    const middle = Math.floor(players.length / 2);
    const shift = mine < 0 ? 0 : mine - middle + players.length;
    const first = !this.guests.size;
    const present = new Set(players.map((p) => p.id));
    for (const [id, guest] of this.guests) {
      if (present.has(id)) continue;
      if (guest.character) this.fx?.burst('dust', { x: guest.at.x, y: 0.8, z: guest.at.z });
      guest.drop();
      this.guests.delete(id);
    }
    players.forEach((_, index) => {
      const player = players[(index + shift) % players.length];
      const slot = slotAt(index, players.length);
      const guest = this.guests.get(player.id);
      if (guest) {
        guest.slot = slot;
        guest.player = player;
      } else this.guests.set(player.id, new Guest(player, slot, !first));
    });
    this.resize();
    if (this.fx) this.dress();
  }

  async build() {
    this.renderer = sharedRenderer(this.canvas);
    await prepareTextures();
    if (this.disposed) return;
    this.scene = new THREE.Scene();
    this.scene.add(this.camera);
    this.pacer = createFramePacer();
    this.automatic = this.ui.settings.quality === 'auto';
    this.quality = createQualityScaler({ renderer: this.renderer, pacer: this.pacer, setting: this.ui.settings.quality }).level;
    this.world = createWorld({ scene: this.scene, layout, quality: this.quality });
    this.fx = createFx({ scene: this.scene, camera: this.camera, world: this.world, quality: this.quality });
    this.fire = createCampfire(FIRE);
    this.scene.add(this.fire.group);
    this.world.group.traverse((node) => {
      if (node.name.startsWith('grass-')) node.visible = false;
    });
    for (const id of LAMPS) {
      this.world.setLamp(id, true);
      this.world.surroundings.lamps.get(id).intensity = LAMP_STRENGTH;
    }
    this.resize();
    await this.dress();
    if (!this.disposed) await this.renderer.compileAsync(this.scene, this.camera);
  }

  // Builds the scene and its shader programs while the menu shows, so that the lobby opens at once. Drawing it once sends
  // it to the graphics chip. The house, the textures and the programs stay there, the rest is made again.
  async warmUp() {
    this.setPlayers([{ id: '', role: 'adura', look: 0 }]);
    await this.build();
    if (this.disposed) return;
    this.renderer.render(this.scene, this.camera);
    this.dispose();
  }

  async open() {
    try {
      await new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)));
      if (!this.disposed) await this.build();
      if (this.disposed) return;
      this.audio.setAmbience({ rain: 0.05, indoors: 0 });
      this.ready = true;
      this.last = performance.now();
      this.watch = { time: 0, frames: 0 };
      requestAnimationFrame(this.frame);
      this.prepareMatch();
    } catch (error) {
      console.error(error);
      this.release();
    }
  }

  // While everyone sits at the fire, gets the yakas, masks and shader programs of the first match ready.
  prepareMatch() {
    const { renderer, scene, camera, quality } = this;
    const roles = [...new Set([...this.guests.values()].map(({ player }) => player.role))];
    preload({ renderer, scene, camera, roles, quality, isCancelled: () => this.disposed }).catch((error) => console.warn(error));
  }

  dress() {
    return Promise.all([...this.guests.values()].map((guest) => this.dressOne(guest)));
  }

  async dressOne(guest) {
    const { kind } = guest;
    if (guest.worn === kind) return;
    guest.worn = kind;
    const { id, role, look } = guest.player;
    await loadModel(role);
    if (this.disposed || guest.kind !== kind || this.guests.get(id) !== guest) return;
    const changed = Boolean(guest.character);
    guest.drop();
    guest.character = createCharacter({ role, look, quality: this.quality });
    guest.action = null;
    guest.restUntil = this.time + (changed ? 0.4 : between([0.2, 3]));
    this.scene.add(guest.character.group);
    this.place(guest);
    guest.character.update(0.016, { speed: 0 });
    if (changed) {
      this.fx.burst('mask', { x: guest.at.x, y: 1, z: guest.at.z });
      guest.start('wave', this.time + 1.8);
    }
  }

  resize() {
    const width = window.innerWidth;
    const height = Math.max(1, window.innerHeight);
    const { top: head, bottom } = this.ui.campFrame();
    const top = head + (width < NARROW ? 26 : 0);
    const { camera } = this;
    const aspect = width / height;
    const wide = Math.max(0.6, (height / Math.max(80, bottom - top)) * 0.155 * aspect);
    camera.aspect = aspect;
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(wide / aspect));
    camera.position.set(FIRE.x, CAMERA.height, FIRE.z - 0.6 + CAMERA.away);
    camera.rotation.set(-Math.atan((CAMERA.height - 1.08) / CAMERA.away), 0, 0);
    camera.setViewOffset(width, height, 0, height / 2 - (top + bottom) / 2, width, height);
    camera.updateMatrixWorld(true);
    if (this.scene) this.renderer.setSize(width, height, false);
    this.size = { width, height };
    this.placeTags();
  }

  place(guest) {
    const { group } = guest.character;
    group.position.set(guest.at.x, 0, guest.at.z);
    group.rotation.y = guest.yaw;
  }

  placeTags() {
    const { width, height } = this.size;
    this.ui.placeTags([...this.guests].map(([id, { at, character, player }]) => {
      this.point.set(at.x, player.role === 'achchi' ? TAG_HEIGHT - 0.17 : TAG_HEIGHT, at.z).project(this.camera);
      return { id, x: (this.point.x * 0.5 + 0.5) * width, y: (0.5 - this.point.y * 0.5) * height, shown: Boolean(this.ready && character) };
    }));
  }

  choose(guest) {
    const { role } = guest.player;
    const action = Math.random() < OWN_SHARE ? OWN[role] : pick(COMMON);
    const now = this.time;
    if (action === 'talk') {
      const others = [...this.guests.values()].filter((g) => g !== guest && g.free && Math.abs(g.slot.x - guest.slot.x) < 2.4);
      if (!others.length) return;
      const other = pick(others);
      const until = now + between([3.5, 6]);
      guest.start('talk', until);
      other.start(Math.random() < 0.3 ? 'laugh' : 'listen', until);
      guest.partner = other;
      other.partner = guest;
      return;
    }
    if (LOOPS[action]) {
      guest.start(action, now + between(LOOPS[action]));
      if (action === 'drum') this.audio.play('drum_ability', undefined, { gain: 0.3 });
      return;
    }
    guest.start(action === 'feed' ? 'pickup' : action, now + 0.9);
    guest.sparks = { at: now + 0.45, type: action === 'chilli' ? 'chilli' : action === 'feed' ? 'drum' : null };
  }

  direct(guest, dt) {
    const now = this.time;
    const heading = guest.walk(dt);
    if (guest.action && now >= guest.until) {
      guest.action = null;
      guest.partner = null;
      guest.restUntil = now + between([0.5, 3.5]);
    } else if (guest.free && now >= guest.restUntil) this.choose(guest);
    if (guest.sparks && now >= guest.sparks.at) {
      if (guest.sparks.type) this.fx.burst(guest.sparks.type, { x: FIRE.x, y: 0.6, z: FIRE.z });
      guest.sparks = null;
    }
    const aim = heading ?? turnTo(guest.at, guest.partner?.at ?? { x: FIRE.x, z: FIRE.z + (guest.action === 'wave' ? 7 : 2.6) });
    const gap = Math.atan2(Math.sin(aim - guest.yaw), Math.cos(aim - guest.yaw));
    guest.yaw += gap * (guest.partner ? 0.75 : 1) * (1 - Math.exp(-dt * 5));
    if (!guest.character) return;
    this.place(guest);
    guest.character.update(dt, { speed: guest.speed, action: guest.action, carrying: null });
  }

  frame(stamp) {
    if (this.disposed) return;
    requestAnimationFrame(this.frame);
    if (!this.pacer.due(stamp, FPS)) return;
    const real = (stamp - this.last) / 1000;
    this.last = stamp;
    if (real <= 0) return;
    const dt = Math.min(real, 0.1);
    this.time += dt;
    for (const guest of this.guests.values()) this.direct(guest, dt);
    if (this.time > this.sparkAt) {
      this.sparkAt = this.time + between([0.15, 0.5]);
      this.fx.burst('hearth', { x: FIRE.x, y: 0.75, z: FIRE.z });
    }
    if (this.time > this.crackleAt) {
      this.crackleAt = this.time + between([0.9, 1.3]);
      this.audio.play('campfire');
    }
    this.fire.update(this.time);
    this.world.update(dt, { camera: this.camera });
    this.fx.update(dt, { camera: this.camera, calm: true, dry: true, lights: [this.fire.light] });
    this.placeTags();
    this.renderer.render(this.scene, this.camera);
    this.ui.showCamp(true);
    this.ease(real);
  }

  ease(real) {
    if (!this.automatic || real > 0.5) return;
    const { watch } = this;
    watch.time += real;
    watch.frames += 1;
    if (watch.time < 3) return;
    const slow = watch.frames / watch.time < SLOW_FPS;
    this.watch = { time: 0, frames: 0 };
    if (!slow) return;
    const level = LEVELS[LEVELS.indexOf(this.quality) - 1];
    if (level) {
      this.quality = level;
      for (const part of [this.world, this.fx]) part.setQuality(level);
      for (const { character } of this.guests.values()) character?.setQuality(level);
    } else if (this.renderer.getPixelRatio() > 0.65) {
      this.renderer.setPixelRatio(Math.max(0.65, this.renderer.getPixelRatio() * 0.8));
    }
  }

  dispose() {
    window.removeEventListener('resize', this.resize);
    if (!this.disposed) this.release();
  }

  release() {
    this.disposed = true;
    this.ui.showCamp(false);
    for (const guest of this.guests.values()) guest.drop();
    this.fire?.dispose();
    this.fx?.dispose();
    this.world?.dispose();
    this.scene?.clear();
    this.scene = null;
    this.fx = null;
    if (this.ready) this.audio.setAmbience({ rain: 0, indoors: 0 });
    this.ready = false;
  }
}
