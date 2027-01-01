import * as THREE from 'three';
import { layout } from '../world/layout.js';
import { floorAt, move, prepareNavigation, roomAt, sightBlock } from './nav.js';
import { RULES } from './rules.js';
import { Actors } from './actors.js';
import { Input } from './input.js';
import {
  BEAM_LENGTH,
  configureRenderer,
  createFramePacer,
  createFx,
  createHands,
  createMask,
  createProp,
  createQualityScaler,
  createWorld,
  prepareTextures,
  preload,
} from './kit.js';

// A room starts without a player who is still loading after 25 s (host-worker.js), so stop waiting for models before that.
const ROOM_PATIENCE = 17000;
const SOLO_PATIENCE = 60000;
const EYE = 1.55;
const YAKA_EYE = 1.78;
const FLY_EYE = 1.6;
const SEND_EVERY = 1 / 20;
const REFRESH_EVERY = 1 / 20;
const VIEW_DELAY = 0.14;
const ITEM_RANGE = 20;
const ALERT = new Set(['mask_place', 'cellar_open', 'bell', 'blackout', 'firefly', 'vote_lock']);
const BURSTS = {
  transform: 'transform',
  transform_back: 'revert',
  yaka_hit: 'hit',
  yaka_beaten: 'transform',
  chilli_land: 'chilli',
  clay_break: 'dust',
  net_land: 'net',
  mask_place: 'mask',
  door_break: 'dust',
  well_rise: 'splash',
  firefly: 'firefly',
  drum_ability: 'drum',
};
const SOUNDS = { net_land: 'net', chilli_land: 'chilli' };
const SPOKEN = new Set(['wrongCarving', 'handsFull', 'caught', 'freed', 'becameFirefly', 'smokeYes', 'smokeNo', 'yakaBeaten', 'yakaBack', 'locked', 'noLock', 'released', 'minuteLeft', 'playerLeft']);
const URGENT = new Set(['caught', 'yakaBack', 'minuteLeft']);
const OWN_STATE = { attic: 'caught', firefly: 'becameFirefly', store: 'locked' };
const MENU_FPS = 30;
const roomInfo = Object.fromEntries(layout.rooms.map((r) => [r.id, r]));
const ease = (rate, dt) => 1 - Math.exp(-rate * dt);

let shared = null;

const sharedRenderer = (canvas) => {
  if (!shared) {
    shared = new THREE.WebGLRenderer({ canvas, alpha: false, antialias: devicePixelRatio < 2, powerPreference: 'high-performance' });
    configureRenderer(shared);
  }
  return shared;
};

export class Game {
  constructor({ canvas, ui, audio, session, info, texts }) {
    this.canvas = canvas;
    this.ui = ui;
    this.audio = audio;
    this.session = session;
    this.me = info.me;
    this.roster = info.players;
    this.names = new Map(info.players.map((p) => [p.id, p]));
    this.role = this.names.get(this.me).role;
    this.texts = texts;
    this.view = null;
    this.running = false;
    this.disposed = false;
    this.position = { x: 0, y: 0, z: 28 };
    this.tp = 0;
    this.doors = Object.fromEntries(layout.doors.map((d) => [d.id, { open: d.open, broken: false }]));
    this.clock = null;
    this.sendIn = 0;
    this.refreshIn = 0;
    this.time = 0;
    this.eye = EYE;
    this.bob = 0;
    this.stride = 0;
    this.speed = 0;
    this.shake = 0;
    this.lamps = new Set();
    this.placed = new Set();
    this.items = new Map();
    this.shots = new Map();
    this.models = new Map();
    this.heartAt = 0;
    this.lastCount = null;
    this.handsForm = null;
    this.muted = false;
    this.frame = this.frame.bind(this);
  }

  async load(progress) {
    const startedAt = performance.now();
    this.renderer = sharedRenderer(this.canvas);
    prepareNavigation();
    await prepareTextures((p) => progress(p * 0.2, { stage: 'house' }));
    if (this.disposed) return;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(72, 1, 0.05, 120);
    this.camera.rotation.order = 'YXZ';
    this.scene.add(this.camera);
    this.pacer = createFramePacer();
    this.createScaler();
    this.quality = this.scaler.level;
    this.world = createWorld({ scene: this.scene, layout, quality: this.quality });
    this.fx = createFx({ scene: this.scene, camera: this.camera, world: this.world, quality: this.quality, onThunder: (delay) => this.thunder(delay) });
    progress(0.25, { stage: 'house' });
    this.actors = new Actors({ scene: this.scene, fx: this.fx, roster: this.roster, quality: this.quality });
    this.hands = createHands(this.role, this.names.get(this.me).look);
    this.camera.add(this.hands.group);
    this.fx.adopt?.(this.hands.group);
    this.loose = new THREE.Group();
    this.scene.add(this.loose);
    this.input = new Input({
      canvas: this.canvas,
      ui: this.ui,
      look: () => this.ui.settings.look,
      on: {
        action: (id, down) => this.action(id, down),
        slot: (index) => this.slot(index),
        wheel: () => {
          this.ui.toggleWheel();
          this.input.unlock();
        },
        map: () => this.ui.toggleMap(),
        voice: () => this.toggleVoice?.(),
        pause: () => this.pause(),
        unlocked: () => {
          if (this.running && !this.ui.isBlocking() && !this.releasing) this.ui.setPause(true);
        },
      },
    });
    this.resize = this.resize.bind(this);
    window.addEventListener('resize', this.resize);
    this.resize();
    this.camera.position.set(0, EYE, 28);
    await preload({
      renderer: this.renderer,
      scene: this.scene,
      camera: this.camera,
      quality: this.quality,
      patience: this.session.code ? Math.max(0, ROOM_PATIENCE - (performance.now() - startedAt)) : SOLO_PATIENCE,
      onDownload: ({ loaded, size, slow }) => progress(0.25 + (loaded / size) * 0.55, { stage: 'models', loaded, size, slow }),
      onProgress: (p) => progress(0.8 + p * 0.18, { stage: 'build' }),
    });
    if (this.disposed) return;
    this.applyQueued();
    this.renderer.compile(this.scene, this.camera);
    this.renderer.render(this.scene, this.camera);
    progress(1, { stage: 'ready' });
    this.loaded = true;
    this.last = performance.now();
    requestAnimationFrame(this.frame);
  }

  createScaler() {
    this.scaler = createQualityScaler({
      renderer: this.renderer,
      pacer: this.pacer,
      setting: this.ui.settings.quality,
      onLevel: (level) => this.setQuality(level),
    });
  }

  chooseQuality() {
    if (!this.loaded || this.disposed) return;
    this.createScaler();
    this.setQuality(this.scaler.level);
  }

  setQuality(level) {
    this.quality = level;
    this.world?.setQuality?.(level);
    this.fx?.setQuality?.(level);
    this.actors?.setQuality(level);
    this.resize?.();
  }

  begin() {
    this.running = true;
    this.input.setActive(true);
  }

  pause() {
    this.input.unlock();
    this.ui.setPause();
  }

  resize() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    if (!this.camera) return;
    this.camera.aspect = width / Math.max(1, height);
    this.camera.fov = this.camera.aspect > 1.9 ? 66 : 72;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  }

  thunder(delay) {
    setTimeout(() => !this.disposed && this.audio.play('thunder'), delay * 1000);
  }

  action(id, down) {
    if (!this.running) return;
    if (id === 'run') {
      this.input.running = down;
      return;
    }
    if (id === 'use') this.session.command({ name: 'use', down });
    else if (down) this.session.command({ name: id });
    if (down) this.sendInput();
  }

  slot(index) {
    this.session.command({ name: 'slot', index });
  }

  receive(view) {
    if (this.disposed) return;
    const pending = this.view && !this.loaded ? this.view : null;
    if (pending) {
      view.items ||= pending.items;
      view.doors ||= pending.doors;
      view.opened ||= pending.opened;
      view.events = [...pending.events, ...view.events];
    }
    this.view = view;
    if (this.loaded) this.apply(view);
  }

  applyQueued() {
    if (!this.view) return;
    this.world.setMaskSet?.(this.view.masks.map((m) => m.id));
    this.apply(this.view);
  }

  apply(view) {
    const { me } = view;
    if (me.tp !== this.tp) {
      this.tp = me.tp;
      const far = Math.hypot(me.x - this.position.x, me.z - this.position.z) > 1.5;
      this.position = { x: me.x, y: me.y, z: me.z };
      if (far || this.clock === null) {
        this.input.yaw = me.yaw;
        this.input.pitch = 0;
        this.eyeY = null;
      }
    }
    if (this.clock === null) this.clock = view.now - VIEW_DELAY;
    this.speakState(view);
    if (view.doors) this.syncDoors(view.doors);
    if (view.opened) for (const id of view.opened) this.world.setContainer(id, true);
    if (view.items) this.syncItems(view.items);
    this.syncLamps(view.lamps);
    this.syncMasks(view.masks);
    this.actors.sync(view.now, view);
    this.syncShots(view.shots);
    this.syncHands(me);
    for (const event of view.events) this.handle(event);
    view.events = [];
    if (view.result && !this.finished) {
      this.finished = true;
      this.running = false;
      this.input.setActive(false);
      this.onResult?.(view.result);
    }
  }

  syncDoors(doors) {
    for (const [id, state] of Object.entries(doors)) {
      if (this.doors[id].state === state) continue;
      this.doors[id] = { state, open: state !== 'closed', broken: state === 'broken' };
      this.world.setDoor(id, state);
    }
  }

  syncLamps(lit) {
    const now = new Set(lit);
    for (const id of now) if (!this.lamps.has(id)) this.world.setLamp(id, true);
    for (const id of this.lamps) if (!now.has(id)) this.world.setLamp(id, false);
    this.lamps = now;
  }

  syncMasks(masks) {
    for (const mask of masks) {
      if (!mask.placed || this.placed.has(mask.id)) continue;
      this.placed.add(mask.id);
      this.world.setMaskPlaced(mask.id);
    }
  }

  model(kind, type) {
    const key = `${kind}:${type}`;
    if (!this.models.has(key)) {
      const model = kind === 'mask' ? createMask(type) : createProp(type);
      const bounds = new THREE.Box3().setFromObject(model);
      model.userData.lift = -bounds.min.y;
      this.models.set(key, model);
    }
    const copy = this.models.get(key).clone();
    copy.userData.lift = this.models.get(key).userData.lift;
    this.fx.adopt?.(copy);
    return copy;
  }

  syncItems(list) {
    const present = new Set();
    for (const item of list) {
      present.add(item.id);
      if (this.items.has(item.id)) continue;
      const model = this.model(item.kind, item.type);
      const scale = item.scale || 1;
      model.scale.multiplyScalar(scale);
      model.position.set(item.x, item.y + (item.pitch ? 0 : model.userData.lift * scale - (item.scale ? 0 : 0.04)), item.z);
      model.rotation.set(item.pitch || 0, item.yaw ?? (item.id * 2.4) % 6.28, 0, 'YXZ');
      model.updateMatrixWorld(true);
      model.traverse((part) => {
        part.matrixAutoUpdate = false;
        part.matrixWorldAutoUpdate = false;
      });
      this.loose.add(model);
      this.items.set(item.id, { ...item, model });
    }
    for (const [id, item] of this.items) {
      if (present.has(id)) continue;
      this.loose.remove(item.model);
      this.items.delete(id);
    }
  }

  syncShots(list) {
    const present = new Set();
    for (const shot of list) {
      present.add(shot.id);
      let entry = this.shots.get(shot.id);
      if (!entry) {
        const model = this.model('prop', shot.type === 'net' ? 'netOpen' : shot.type);
        model.position.set(shot.x, shot.y, shot.z);
        this.loose.add(model);
        entry = { model, target: new THREE.Vector3() };
        this.shots.set(shot.id, entry);
      }
      entry.target.set(shot.x, shot.y, shot.z);
    }
    for (const [id, entry] of this.shots) {
      if (present.has(id)) continue;
      this.loose.remove(entry.model);
      this.shots.delete(id);
    }
  }

  syncHands(me) {
    const form = me.form === 'yaka' ? me.yakaType : null;
    if (form !== this.handsForm) {
      this.handsForm = form;
      this.hands.setYaka?.(form);
      this.fx.adopt?.(this.hands.group);
    }
    this.hands.group.visible = me.status !== 'firefly' && me.status !== 'well';
    const muted = me.status === 'firefly' || Boolean(form) || me.status === 'well';
    if (muted !== this.muted) {
      this.muted = muted;
      this.session.voice?.setMuted(muted);
    }
  }

  announce(line) {
    if (!SPOKEN.has(line) || this.silenced === line) return;
    this.audio.announce(line, { urgent: URGENT.has(line) });
  }

  speakState(view) {
    const { status } = view.me;
    this.silenced = null;
    if (status !== this.status && OWN_STATE[status]) {
      this.silenced = OWN_STATE[status];
      this.audio.announce(status, { urgent: true });
    }
    this.status = status;
    if (view.vote && !this.voting) this.audio.announce('vote');
    this.voting = Boolean(view.vote);
  }

  handle(event) {
    const at = 'x' in event ? { x: event.x, y: event.y + 0.8, z: event.z } : undefined;
    const { type } = event;
    if (type === 'toast') {
      this.ui.toast(event.key, event.params);
      this.announce(event.key.slice('toast.'.length));
      return;
    }
    if (type === 'quote') {
      const from = this.names.get(event.from);
      this.audio.say(event.line, event.yaka || from.role, {
        position: event.from === this.me ? undefined : at,
        speaker: event.yaka || event.from,
        twin: Boolean(from?.look),
        polite: event.line.startsWith('idle'),
      });
      return;
    }
    if (type === 'step') {
      this.footstep(at, 0.45);
      return;
    }
    if (type === 'chat') {
      const from = this.names.get(event.from);
      this.ui.chat({ name: from.name, role: from.role, look: from.look, id: event.chat, playerId: event.from });
      this.audio.say(event.chat, from.role, { position: event.from === this.me ? undefined : at, speaker: event.from, twin: Boolean(from.look) });
      return;
    }
    if (type === 'flicker') this.flicker = { x: event.x, z: event.z, range: RULES.flicker.range, until: this.time + RULES.flicker.seconds };
    if (type === 'transform' && event.stage === 'start') this.fx.burst('dust', at);
    else if (type === 'incense') this.fx.burst(event.found ? 'incenseFound' : 'incense', at);
    else if (BURSTS[type] && at) this.fx.burst(BURSTS[type], at);
    if (!(type === 'transform' && event.stage === 'done')) this.audio.play(SOUNDS[type] || type, ALERT.has(type) ? undefined : at);
    if (type === 'mask_place') {
      this.ui.toast('toast.maskPlaced', { mask: this.texts(`mask.${event.mask}`) });
      this.audio.announce(`mask_${event.mask}`);
    }
    else if (type === 'bell') this.world.ringBell?.();
    else if (type === 'blackout') {
      this.world.setBlackout(true);
      this.audio.announce('blackout', { urgent: true });
      this.ui.toast('toast.blackout');
      this.shake = 0.5;
    } else if (type === 'catch' || type === 'yaka_hit' || type === 'door_break') {
      if (at && Math.hypot(at.x - this.position.x, at.z - this.position.z) < 5) this.shake = 0.35;
    }
  }

  sendInput() {
    const { x, y, z } = this.position;
    const cut = (v) => Math.round(v * 1000) / 1000;
    this.session.input({ x: cut(x), y: cut(y), z: cut(z), yaw: cut(this.input.yaw), pitch: cut(this.input.pitch), speed: cut(this.speed), tp: this.tp });
  }

  stepPlayer(dt) {
    const { me } = this.view;
    const pad = this.input.read();
    const wanted = Math.hypot(pad.x, pad.y);
    if (me.forced) {
      const k = ease(16, dt);
      this.position.x += (me.x - this.position.x) * k;
      this.position.y += (me.y - this.position.y) * k;
      this.position.z += (me.z - this.position.z) * k;
      this.speed = 0;
      return;
    }
    if (!this.running || this.ui.isBlocking() || wanted < 0.01 || me.maxSpeed <= 0) {
      this.speed = 0;
      return;
    }
    const sin = Math.sin(this.input.yaw);
    const cos = Math.cos(this.input.yaw);
    const speed = me.maxSpeed * Math.min(1, wanted) * (pad.y < -0.3 ? 0.85 : 1);
    const dx = ((pad.x * cos - pad.y * sin) / wanted) * speed * dt;
    const dz = ((-pad.x * sin - pad.y * cos) / wanted) * speed * dt;
    const next = move(this.position, dx, dz, this.doors);
    this.speed = dt > 0 ? Math.min(speed, next.travelled / dt) : 0;
    this.stride += next.travelled;
    this.bob += next.travelled;
    this.position = { x: next.x, y: next.y, z: next.z };
    const gap = speed > 3 ? 1.6 : 1.2;
    if (this.stride > gap && me.status !== 'firefly') {
      this.stride = 0;
      this.footstep(this.position, speed > 3 ? 0.55 : 0.3, false);
    }
  }

  footstep(at, gain, spatial = true) {
    const room = roomAt(at.x, at.y, at.z);
    const surface = room === 'cellar' || room === 'cellarStair' || room === 'courtyard' ? 'stone' : room === 'yard' || room === 'cartShed' ? (this.stepWet ? 'water' : 'earth') : room === 'kitchen' || room === 'verandah' || room === 'grainStore' ? 'stone' : 'wood';
    this.stepWet = !this.stepWet && Math.random() < 0.2;
    this.audio.play('footstep', spatial ? at : undefined, { surface, gain, rate: 0.92 + Math.random() * 0.16 });
  }

  placeCamera(dt) {
    const { me } = this.view;
    const monster = me.form === 'yaka';
    const height = me.status === 'firefly' ? FLY_EYE + Math.sin(this.time * 1.7) * 0.12 : monster ? YAKA_EYE : EYE;
    this.eye += (height - this.eye) * ease(6, dt);
    const target = this.position.y + this.eye;
    if (this.eyeY === null || this.eyeY === undefined || Math.abs(target - this.eyeY) > 1.4) this.eyeY = target;
    this.eyeY += (target - this.eyeY) * ease(14, dt);
    const sway = me.status === 'firefly' ? 0 : Math.min(1, this.speed / 3);
    this.shake = Math.max(0, this.shake - dt);
    const jolt = this.shake * 0.05;
    this.camera.position.set(
      this.position.x + (Math.random() - 0.5) * jolt,
      this.eyeY + Math.sin(this.bob * 3.9) * 0.028 * sway + (Math.random() - 0.5) * jolt,
      this.position.z + (Math.random() - 0.5) * jolt,
    );
    this.camera.rotation.set(this.input.pitch, this.input.yaw, Math.sin(this.bob * 1.95) * 0.004 * sway);
    if (me.status === 'well') {
      this.camera.position.set(layout.well.x, -0.6, layout.well.z);
      this.camera.rotation.set(1.25, this.time * 0.08, 0);
    }
  }

  frame(stamp) {
    if (this.disposed) return;
    requestAnimationFrame(this.frame);
    const blocked = this.ui.isBlocking();
    if (!this.pacer.due(stamp, blocked ? Math.min(MENU_FPS, this.scaler.fps) : this.scaler.fps)) return;
    const real = (stamp - this.last) / 1000;
    this.last = stamp;
    if (real <= 0 || !this.view) return;
    const dt = Math.min(real, 0.1);
    this.time += dt;
    const target = this.view.now - VIEW_DELAY;
    this.clock += dt;
    this.clock += (target - this.clock) * ease(3, dt);
    this.clock = Math.min(this.clock, this.view.now + 0.05);
    this.stepPlayer(dt);
    this.sendIn -= dt;
    if (this.sendIn <= 0 && !this.finished) {
      this.sendIn = SEND_EVERY;
      this.sendInput();
    }
    this.actors.update(dt, this.clock, (at, gain) => {
      if (Math.hypot(at.x - this.position.x, at.z - this.position.z) < 16) this.footstep(at, gain);
    });
    for (const entry of this.shots.values()) {
      entry.model.position.lerp(entry.target, ease(18, dt));
      entry.model.rotation.x += dt * 9;
    }
    this.placeCamera(dt);
    this.updateLoose();
    const { me } = this.view;
    this.hands.update(dt, { speed: this.speed, action: me.action, carrying: me.items[me.slot] ? [me.items[me.slot].id] : [] });
    this.updateScene(dt);
    this.refreshIn -= dt;
    if (this.refreshIn <= 0) {
      this.refreshIn = Math.max(0, this.refreshIn + REFRESH_EVERY);
      this.updateSound(REFRESH_EVERY);
      this.updateHud();
    }
    this.renderer.render(this.scene, this.camera);
    if (!blocked) this.scaler.tick(real);
  }

  updateLoose() {
    const p = this.position;
    for (const { model } of this.items.values()) {
      const { position } = model;
      model.visible = Math.abs(position.y - p.y) < 4.5 && Math.hypot(position.x - p.x, position.z - p.z) < ITEM_RANGE;
    }
  }

  updateScene(dt) {
    const { view } = this;
    const room = roomAt(this.position.x, this.position.y, this.position.z);
    this.room = room;
    const scene = {
      camera: this.camera,
      position: this.position,
      room,
      time: this.time,
      danger: view.me.danger,
      escape: view.phase === 'escape',
      rain: 1,
      lampsLit: view.lamps,
      clouds: view.clouds,
      torch: view.me.torch,
      torches: this.torches(),
      flicker: this.flicker && this.flicker.until > this.time ? this.flicker : null,
      nightSight: view.me.form === 'yaka',
    };
    if (view.me.prints) {
      scene.footprints = view.me.prints.map(([x, y, z, yaw, age]) => ({ x, y, z, yaw, fresh: Math.max(0, 1 - age / RULES.footprintSeconds) }));
    }
    this.world.update(dt, scene);
    this.fx.update(dt, scene);
  }

  torches() {
    return this.actors.torches().map((torch) => {
      const { x, y, z, yaw, pitch } = torch;
      const length = BEAM_LENGTH * Math.cos(pitch);
      const end = { x: x - Math.sin(yaw) * length, y: y + Math.sin(pitch) * BEAM_LENGTH, z: z - Math.cos(yaw) * length };
      return { ...torch, room: roomAt(x, y - 0.86, z), reach: sightBlock(torch, end, this.doors, false) ?? 1 };
    });
  }

  updateSound(dt) {
    const { view, audio } = this;
    audio.setListener(this.camera.position, this.input.yaw);
    const info = roomInfo[this.room];
    const indoors = info.floor === 'cellar' ? 1 : info.indoor ? (this.room === 'gallery' ? 0.45 : 0.8) : info.roof ? 0.3 : 0;
    this.indoors = (this.indoors ?? indoors) + (indoors - (this.indoors ?? indoors)) * ease(3, dt);
    audio.setAmbience({ rain: 1, indoors: this.indoors });
    const placed = view.masks.filter((m) => m.placed).length / view.masks.length;
    const calm = view.phase === 'escape' ? 0.85 + 0.15 * (1 - view.left / RULES.escapeSeconds) : placed * 0.6;
    audio.setIntensity(this.finished ? 0 : Math.max(calm, view.me.danger * 0.75));
    if (view.me.danger > 0.25 && this.time > this.heartAt) {
      this.heartAt = this.time + 1.15 - view.me.danger * 0.6;
      audio.play('heartbeat', undefined, { gain: 0.4 + view.me.danger * 0.6 });
    }
    const count = Math.ceil(view.left);
    if (view.phase === 'escape' && count <= 10 && count > 0 && count !== this.lastCount) audio.play('countdown');
    this.lastCount = count;
    for (const id of this.voices || []) {
      const at = this.finished ? this.position : this.actors.isFirefly(id) ? null : this.actors.positionOf(id);
      audio.setVoicePosition(id, at || { x: this.position.x, y: this.position.y + 200, z: this.position.z });
    }
  }

  haze() {
    const { me, clouds } = this.view;
    if (me.blind > 0) return { kind: 'chilli', amount: Math.min(1, me.blind / 1.5) };
    if (me.form === 'yaka' || me.status === 'firefly') return null;
    const { x, y, z } = this.position;
    const near = Math.min(Infinity, ...clouds.filter((c) => Math.abs(c[1] - y) < 2.5).map((c) => Math.hypot(c[0] - x, c[2] - z)));
    const amount = Math.min(1, (RULES.smoke.radius + 0.4 - near) / 1.2);
    return amount > 0 ? { kind: 'smoke', amount } : null;
  }

  updateHud() {
    const { view } = this;
    const { me } = view;
    this.ui.updateHud({
      timeLeft: view.left,
      escape: view.phase === 'escape',
      masks: view.masks,
      prompt: me.prompt,
      at: { x: this.position.x, z: this.position.z, yaw: this.input.yaw, room: this.room },
      danger: me.danger,
      haze: this.haze(),
      players: view.roster.map((r) => {
        const p = this.names.get(r.id);
        return { id: r.id, name: p.name, role: p.role, look: p.look, status: r.status, isMe: r.id === this.me, talking: false };
      }),
      me: {
        role: this.role,
        isYaka: me.isYaka,
        yakaType: me.yakaType,
        form: me.form || 'human',
        change: me.change || 0,
        status: me.status,
        statusLeft: me.left,
        items: me.items,
        capacity: me.items.length,
        slot: me.slot,
        ability: me.ability,
        canChange: Boolean(me.canChange),
        torch: me.torch,
        jammed: me.jammed,
        dark: me.dark,
        hits: me.hits || 0,
      },
      vote: view.vote && {
        left: view.vote.left,
        mine: view.vote.mine,
        players: view.vote.players.map((v) => ({ id: v.id, votes: v.votes, name: this.names.get(v.id).name, role: this.names.get(v.id).role, look: this.names.get(v.id).look })),
      },
      voice: { available: Boolean(this.session.voice?.available), on: Boolean(this.session.voice?.active) },
    });
    if (view.vote && this.input.locked) {
      this.releasing = true;
      this.input.unlock();
      setTimeout(() => {
        this.releasing = false;
      }, 300);
    }
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.running = false;
    window.removeEventListener('resize', this.resize);
    this.input?.dispose();
    this.actors?.dispose();
    this.hands?.dispose();
    this.fx?.dispose?.();
    this.world?.dispose();
    this.scene?.traverse((node) => {
      node.geometry?.dispose?.();
    });
    this.scene?.clear();
  }
}
