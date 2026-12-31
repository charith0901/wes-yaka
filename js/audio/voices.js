const FOLDER = new URL('../../audio/voice/', import.meta.url);

export function createVoiceLines(context) {
  const lines = new Map();

  async function load() {
    let slots;
    try {
      const response = await fetch(new URL('voices.json', FOLDER));
      if (!response.ok) return;
      slots = await response.json();
    } catch {
      return;
    }
    await Promise.all(Object.entries(slots).filter(([, file]) => file).map(async ([id, file]) => {
      try {
        const response = await fetch(new URL(encodeURIComponent(file), FOLDER));
        if (response.ok) lines.set(id, await context.decodeAudioData(await response.arrayBuffer()));
      } catch {
        lines.delete(id);
      }
    }));
  }

  return { load, get: (id) => lines.get(id) };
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
