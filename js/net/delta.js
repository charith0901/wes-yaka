// Sends a player's view as only the parts that changed since the last one. Needs a connection that keeps every message in order.
const PASSING = ['items', 'doors', 'opened', 'events'];

const difference = (known, value, skipped = []) => {
  const changed = {};
  const gone = [];
  for (const [key, entry] of Object.entries(value)) {
    if (entry === undefined || skipped.includes(key)) continue;
    const text = JSON.stringify(entry);
    if (known.get(key) === text) continue;
    known.set(key, text);
    changed[key] = entry;
  }
  for (const key of [...known.keys()]) {
    if (value[key] !== undefined) continue;
    known.delete(key);
    gone.push(key);
  }
  return { changed, gone };
};

const patch = (target, { changed, gone }) => {
  const next = { ...target, ...changed };
  for (const key of gone || []) delete next[key];
  return next;
};

export class ViewWriter {
  constructor() {
    this.view = new Map();
    this.me = new Map();
  }

  write({ me, ...view }) {
    const out = { t: 'v' };
    const outer = difference(this.view, view, PASSING);
    const inner = difference(this.me, me);
    if (Object.keys(outer.changed).length) out.d = outer.changed;
    if (outer.gone.length) out.dg = outer.gone;
    if (Object.keys(inner.changed).length) out.m = inner.changed;
    if (inner.gone.length) out.mg = inner.gone;
    if (view.items) out.items = view.items;
    if (view.doors) out.doors = view.doors;
    if (view.opened) out.opened = view.opened;
    if (view.events.length) out.events = view.events;
    return out;
  }
}

export class ViewReader {
  constructor() {
    this.view = {};
    this.me = {};
  }

  read(message) {
    this.view = patch(this.view, { changed: message.d, gone: message.dg });
    this.me = patch(this.me, { changed: message.m, gone: message.mg });
    const view = { ...this.view, me: { ...this.me }, events: message.events || [] };
    if (message.items) view.items = message.items;
    if (message.doors) view.doors = message.doors;
    if (message.opened) view.opened = message.opened;
    return view;
  }
}
