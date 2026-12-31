import { getLanguage, onLanguage } from '../lang.js';

const FOLDER = new URL('../../audio/voice/', import.meta.url);

const read = async (file) => {
  const response = await fetch(new URL(encodeURIComponent(file), FOLDER));
  if (!response.ok) throw new Error(file);
  return response;
};

export function createVoiceLines(context) {
  const own = new Map();
  const packs = new Map();
  const ready = new Map();
  let index = null;

  async function loadOwn() {
    const slots = await (await read('voices.json')).json();
    await Promise.all(Object.entries(slots).filter(([, file]) => file).map(async ([id, file]) => {
      try {
        own.set(id, await context.decodeAudioData(await (await read(file)).arrayBuffer()));
      } catch {
        own.delete(id);
      }
    }));
  }

  async function loadPack(language) {
    if (packs.has(language)) return;
    packs.set(language, null);
    try {
      index ??= (await read('lines.json')).json();
      const clips = (await index)[language];
      const bytes = await (await read(`lines-${language}.bin`)).arrayBuffer();
      packs.set(language, { clips, bytes });
    } catch {
      index = null;
      packs.delete(language);
    }
  }

  function load() {
    loadOwn().catch(() => {});
    loadPack(getLanguage());
    onLanguage(loadPack);
  }

  async function clip(language, id) {
    const key = `${language}/${id}`;
    if (ready.has(key)) return ready.get(key);
    const pack = packs.get(language);
    if (!pack?.clips[id]) {
      if (!pack) loadPack(language);
      return null;
    }
    const [from, size] = pack.clips[id];
    const buffer = await context.decodeAudioData(pack.bytes.slice(from, from + size)).catch(() => null);
    ready.set(key, buffer);
    return buffer;
  }

  async function get(id, slot = id) {
    const language = getLanguage();
    const mine = own.get(slot);
    if (language === 'si' && mine) return mine;
    return (await clip(language, id)) ?? mine ?? null;
  }

  return { load, get };
}

export function createVoiceChat(context, output, makePanner, place) {
  const people = new Map();

  function remove(id) {
    const person = people.get(id);
    if (!person) return;
    person.source.disconnect();
    person.panner.disconnect();
    person.element.srcObject = null;
    people.delete(id);
  }

  return {
    add(id, stream) {
      remove(id);
      const element = new Audio();
      element.muted = true;
      element.srcObject = stream;
      element.play().catch(() => {});
      const source = context.createMediaStreamSource(stream);
      const panner = makePanner(2.2, 1.7);
      source.connect(panner).connect(output);
      people.set(id, { element, source, panner });
    },
    move(id, position) {
      const person = people.get(id);
      if (person) place(person.panner, position);
    },
    remove
  };
}
