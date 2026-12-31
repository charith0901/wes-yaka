import { soundInfo, soundNames } from './sounds.js';
import { createBank } from './bank.js';
import { createDrums } from './drums.js';
import { createVoiceChat, createVoiceLines } from './voices.js';

const MAX_SOUNDS = 22;
const HEARING = 45;
const CREAK_MIN = 9;
const CREAK_RANGE = 16;
const NIGHT = [
  { name: 'night_owl', wait: [25, 70], away: [12, 20], up: 5 },
  { name: 'night_cricket', wait: [9, 26], away: [6, 13], up: -1.2 },
  { name: 'night_firefly', wait: [22, 55], away: [3, 7], up: 0 }
];
const NIGHT_FEAR = 0.65;
const STALE = 5000;
const QUEUE = 2;
const DUCKED = 0.5;
const TWIN_RATE = 0.92;
const WARM_FIRST = ['ui_tap', 'ui_confirm', 'footstep_wood', 'transform', 'bell', 'clay_break', 'blackout', 'heartbeat'];

const clamp = (value) => Math.min(1, Math.max(0, value || 0));

export function createAudio() {
  const Context = globalThis.AudioContext ?? globalThis.webkitAudioContext;
  const listener = { x: 0, y: 0, z: 0, yaw: 0 };
  const ambience = { rain: 0, indoors: 0 };
  let context = null;
  let bank = null;
  let bus = null;
  let drums = null;
  let lines = null;
  let chat = null;
  let volume = 0.8;
  let intensity = 0;
  let playing = 0;
  let creakTimer = null;
  let waiting = [];
  let queue = [];
  let speaking = null;
  let turn = 0;
  const speakers = new Map();
  const outside = [];
  const roof = [];

  const sound = (name, variant) => bank.ask('sound', name, variant);

  function place(panner, position) {
    if (!position) return;
    if (panner.positionX) {
      const now = context.currentTime;
      panner.positionX.setTargetAtTime(position.x, now, 0.03);
      panner.positionY.setTargetAtTime(position.y, now, 0.03);
      panner.positionZ.setTargetAtTime(position.z, now, 0.03);
    } else {
      panner.setPosition(position.x, position.y, position.z);
    }
  }

  function makePanner(reference, rolloff) {
    const panner = context.createPanner();
    panner.panningModel = 'equalpower';
    panner.distanceModel = 'inverse';
    panner.refDistance = reference;
    panner.rolloffFactor = rolloff;
    panner.maxDistance = 80;
    return panner;
  }

  function pannerAt(position, reference, rolloff) {
    const panner = makePanner(reference, rolloff);
    if (panner.positionX) {
      panner.positionX.value = position.x;
      panner.positionY.value = position.y;
      panner.positionZ.value = position.z;
    } else {
      panner.setPosition(position.x, position.y, position.z);
    }
    return panner;
  }

  function makeRoom() {
    const length = Math.floor(context.sampleRate * 1.1);
    const channels = [0, 1].map(() => {
      const data = new Float32Array(length);
      let smooth = 0;
      for (let index = 0; index < length; index += 1) {
        const time = index / context.sampleRate;
        smooth += (Math.random() * 2 - 1 - smooth) * (0.5 * Math.exp(-time * 2.4) + 0.06);
        data[index] = smooth * Math.exp(-time / 0.26) * Math.min(1, time / 0.006);
      }
      return data;
    });
    const room = context.createConvolver();
    room.buffer = context.createBuffer(2, length, context.sampleRate);
    channels.forEach((data, channel) => room.buffer.copyToChannel(data, channel));
    return room;
  }

  function loop(buffer, side) {
    const source = context.createBufferSource();
    const gain = context.createGain();
    const pan = context.createStereoPanner();
    pan.pan.value = side * 0.85;
    source.buffer = buffer;
    source.loop = true;
    gain.gain.value = 0;
    source.connect(gain).connect(pan).connect(bus.master);
    source.start();
    return gain;
  }

  function build() {
    context = new Context({ latencyHint: 'interactive' });
    bank = createBank(context);
    const master = context.createGain();
    const limiter = context.createDynamicsCompressor();
    limiter.threshold.value = -9;
    limiter.knee.value = 6;
    limiter.ratio.value = 12;
    limiter.attack.value = 0.003;
    limiter.release.value = 0.16;
    master.gain.value = volume;
    master.connect(limiter).connect(context.destination);
    const effects = context.createGain();
    const send = context.createGain();
    const room = makeRoom();
    send.gain.value = 0.18;
    effects.connect(master);
    effects.connect(send).connect(room).connect(master);
    bus = { master, effects, send };
    drums = createDrums(context, effects, bank);
    drums.setIntensity(intensity);
    drums.start();
    lines = createVoiceLines(context);
    lines.load();
    chat = createVoiceChat(context, master, makePanner, place);
    warm();
    waiting.forEach((action) => action());
    waiting = [];
    scheduleCreak();
    NIGHT.forEach(scheduleNight);
  }

  function warm() {
    WARM_FIRST.forEach((name) => sound(name, 0));
    drums.warm();
    [-1, 1].forEach((side, channel) => {
      bank.ask('rain', 'open', channel, (buffer) => { outside.push(loop(buffer, side)); applyAmbience(); });
      bank.ask('roof', 'open', channel, (buffer) => { roof.push(loop(buffer, side)); applyAmbience(); });
    });
    soundNames.forEach((name) => {
      for (let variant = 0; variant < (soundInfo(name).variants ?? 1); variant += 1) sound(name, variant);
    });
  }

  function applyAmbience() {
    if (!bus) return;
    const now = context.currentTime;
    outside.forEach((gain) => gain.gain.setTargetAtTime(ambience.rain * (0.42 - 0.34 * ambience.indoors), now, 0.35));
    roof.forEach((gain) => gain.gain.setTargetAtTime(ambience.rain * ambience.indoors * 0.22, now, 0.35));
    bus.send.gain.setTargetAtTime(0.06 + 0.2 * ambience.indoors, now, 0.35);
  }

  function scheduleCreak() {
    clearTimeout(creakTimer);
    creakTimer = setTimeout(() => {
      if (ambience.indoors > 0.5 && context.state === 'running') {
        const angle = Math.random() * Math.PI * 2;
        play('creak', { x: listener.x + Math.sin(angle) * 7, y: listener.y + 2.5, z: listener.z + Math.cos(angle) * 7 }, { gain: 0.8 });
      }
      scheduleCreak();
    }, (CREAK_MIN + Math.random() * CREAK_RANGE) * 1000);
  }

  const between = ([low, high]) => low + Math.random() * (high - low);

  function scheduleNight(kind) {
    setTimeout(() => {
      const busy = speaking || speakers.size || intensity > NIGHT_FEAR;
      if (ambience.rain && !busy) {
        const angle = Math.random() * Math.PI * 2;
        const away = between(kind.away);
        play(kind.name, { x: listener.x + Math.sin(angle) * away, y: listener.y + kind.up, z: listener.z + Math.cos(angle) * away }, { gain: 1 - 0.55 * ambience.indoors });
      }
      scheduleNight(kind);
    }, between(kind.wait) * 1000);
  }

  function start(buffer, position, { gain = 1, rate = 1, far = 2.6, rolloff = 1.3 }) {
    const source = context.createBufferSource();
    const level = context.createGain();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    level.gain.value = gain;
    source.connect(level);
    let last = level;
    if (position) {
      last = pannerAt(position, far, rolloff);
      level.connect(last);
    }
    last.connect(bus.effects);
    playing += 1;
    source.onended = () => {
      playing -= 1;
      last.disconnect();
    };
    source.start();
  }

  function speak(buffer, output, rate, done) {
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    source.connect(output);
    source.onended = () => {
      if (output !== bus.master) output.disconnect();
      done();
    };
    source.start();
    return source;
  }

  function duck(on) {
    bus.effects.gain.setTargetAtTime(on ? DUCKED : 1, context.currentTime, on ? 0.06 : 0.3);
  }

  function hush() {
    queue = [];
    turn += 1;
    const old = speaking;
    speaking = null;
    old?.source?.stop();
    if (old) duck(false);
    speakers.forEach((source) => source.stop());
    speakers.clear();
  }

  async function nextLine() {
    if (speaking) return;
    queue = queue.filter((line) => performance.now() - line.at < STALE);
    const line = queue.shift();
    if (!line) return;
    const mine = { source: null };
    speaking = mine;
    const buffer = await lines.get(line.id, line.slot);
    if (speaking !== mine) return;
    const done = () => {
      if (speaking !== mine) return;
      speaking = null;
      duck(false);
      nextLine();
    };
    if (!buffer || context.state !== 'running') {
      done();
      return;
    }
    duck(true);
    mine.source = speak(buffer, bus.master, 1, done);
  }

  function announce(id, { urgent = false, slot = id } = {}) {
    if (!context || context.state !== 'running') return;
    if (urgent) {
      queue = [];
      const old = speaking;
      speaking = null;
      old?.source?.stop();
    }
    if (queue.some((line) => line.id === id)) return;
    queue.push({ id, slot, at: performance.now() });
    if (queue.length > QUEUE) queue.shift();
    nextLine();
  }

  async function say(line, voice, { position, speaker = voice, twin = false, polite = false } = {}) {
    if (!context || context.state !== 'running') return;
    if (polite && (speaking || speakers.size)) return;
    if (position && Math.hypot(position.x - listener.x, position.y - listener.y, position.z - listener.z) > HEARING) return;
    const mine = turn;
    const buffer = await lines.get(`${line}_${voice}`, line);
    if (!buffer || mine !== turn) return;
    speakers.get(speaker)?.stop();
    const output = position ? pannerAt(position, 5, 1) : context.createGain();
    output.connect(bus.master);
    const source = speak(buffer, output, twin ? TWIN_RATE : 1, () => {
      if (speakers.get(speaker) === source) speakers.delete(speaker);
    });
    speakers.set(speaker, source);
  }

  function play(event, position, options = {}) {
    if (!context || context.state !== 'running') return;
    const step = event === 'footstep';
    const name = step ? `footstep_${options.surface ?? 'wood'}` : event;
    const info = soundInfo(name);
    if (!info || (step && playing > MAX_SOUNDS / 2) || playing > MAX_SOUNDS) return;
    if (position && Math.hypot(position.x - listener.x, position.y - listener.y, position.z - listener.z) > HEARING * (info.far ? 2 : 1)) return;
    const variant = Math.floor(Math.random() * (info.variants ?? 1));
    const buffer = sound(name, variant) ?? sound(name, 0);
    if (!buffer) return;
    const wobble = event.startsWith('ui_') ? 1 : 0.96 + Math.random() * 0.08;
    start(buffer, position, { gain: info.gain * (options.gain ?? 1), rate: (options.rate ?? 1) * wobble, far: info.far });
  }

  const whenReady = (action) => {
    if (context) action();
    else waiting.push(action);
  };

  return {
    play,
    unlock() {
      if (!Context) return;
      if (!context) build();
      if (context.state !== 'running') context.resume().catch(() => {});
    },
    setListener(position, yaw) {
      Object.assign(listener, { x: position.x, y: position.y, z: position.z, yaw });
      if (!context) return;
      const ear = context.listener;
      const forwardX = -Math.sin(yaw);
      const forwardZ = -Math.cos(yaw);
      if (ear.positionX) {
        ear.positionX.value = position.x;
        ear.positionY.value = position.y;
        ear.positionZ.value = position.z;
        ear.forwardX.value = forwardX;
        ear.forwardY.value = 0;
        ear.forwardZ.value = forwardZ;
      } else {
        ear.setPosition(position.x, position.y, position.z);
        ear.setOrientation(forwardX, 0, forwardZ, 0, 1, 0);
      }
    },
    setIntensity(value) {
      intensity = clamp(value);
      drums?.setIntensity(intensity);
    },
    setAmbience({ rain = ambience.rain, indoors = ambience.indoors }) {
      if (rain === ambience.rain && indoors === ambience.indoors) return;
      ambience.rain = clamp(rain);
      ambience.indoors = clamp(indoors);
      applyAmbience();
    },
    setVolume(value) {
      volume = clamp(value);
      if (bus) bus.master.gain.setTargetAtTime(volume, context.currentTime, 0.05);
    },
    announce,
    say,
    hush,
    addVoice: (id, stream) => whenReady(() => chat.add(id, stream)),
    setVoicePosition: (id, position) => chat?.move(id, position),
    removeVoice: (id) => whenReady(() => chat.remove(id)),
    suspend: () => context?.suspend().catch(() => {}),
    resume: () => context?.resume().catch(() => {})
  };
}
