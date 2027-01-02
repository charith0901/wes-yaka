import { t } from '../lang.js';

// The first key of each action is the one shown on its button.
export const DEFAULT_KEYS = {
  use: ['Mouse2', 'KeyF'],
  throw: ['Mouse0', null],
  ability: ['KeyQ', null],
  change: ['KeyR', null],
  drop: ['KeyG', null],
  torch: ['KeyT', null],
  forward: ['KeyW', 'ArrowUp'],
  backward: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  run: ['Shift', null],
  map: ['KeyM', null],
  chat: ['KeyC', null],
  voice: ['KeyV', null],
  pause: ['KeyP', null]
};

const NAMES = {
  ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Shift: '⇧', Space: '␣', Enter: '↵', Backspace: '⌫', CapsLock: '⇪',
  Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Backslash: '\\', Semicolon: ';', Quote: "'", Backquote: '`',
  Comma: ',', Period: '.', Slash: '/'
};
const MICE = { Mouse0: 'left', Mouse1: 'middle', Mouse2: 'right' };
const PRESS = {
  Mouse0: 'M10 2a8 8 0 0 0-8 8v2h8z',
  Mouse1: 'M8 5h4v6H8z',
  Mouse2: 'M10 2a8 8 0 0 1 8 8v2h-8z'
};
// Digits choose items and votes, Escape frees the mouse, and the others belong to the browser.
const TAKEN = /^(Digit\d|Escape|Tab|F\d+|Control|Alt|Meta|ContextMenu|PrintScreen|Unidentified)|^$/;

export const keyCode = (event) => (event.code.startsWith('Shift') ? 'Shift' : event.code);
export const mouseCode = (event) => `Mouse${event.button}`;
export const canBind = (code) => !TAKEN.test(code) && (!code.startsWith('Mouse') || code in MICE);

export const freshKeys = () => structuredClone(DEFAULT_KEYS);

export function readKeys(stored) {
  const keys = freshKeys();
  const used = new Set();
  for (const id of Object.keys(keys)) {
    const pair = stored?.[id];
    if (Array.isArray(pair)) keys[id] = [0, 1].map((slot) => (typeof pair[slot] === 'string' && canBind(pair[slot]) ? pair[slot] : null));
    keys[id] = keys[id].map((code) => {
      if (!code || used.has(code)) return null;
      used.add(code);
      return code;
    });
  }
  return keys;
}

// A key that another action already has changes places with the old key, so no key does two things.
export function bindKey(keys, id, slot, code) {
  const old = keys[id][slot];
  for (const pair of Object.values(keys)) {
    const at = pair.indexOf(code);
    if (at >= 0) pair[at] = old;
  }
  keys[id][slot] = code;
}

export const actionOf = (keys, code) => Object.keys(keys).find((id) => keys[id].includes(code));

export const shortName = (code) => {
  if (!code) return '';
  if (code in MICE) return `M${Number(code[5]) + 1}`;
  return NAMES[code] ?? code.replace(/^Key/, '').replace(/^Numpad/, 'Num ');
};

export const keyCap = (code) => (code in MICE
  ? `<svg viewBox="0 0 20 28"><rect x="2" y="2" width="16" height="24" rx="8"/><path class="press" d="${PRESS[code]}"/><path d="M2 12h16M10 2v10"/></svg>`
  : shortName(code));

export const firstKey = (keys, id) => keys[id][0] ?? keys[id][1];

const fullName = (code) => {
  if (code in MICE) return t(`key.${MICE[code]}`);
  return code === 'Shift' || code === 'Space' ? code : shortName(code);
};

export const describeKeys = (keys) => Object.fromEntries(Object.entries(keys)
  .map(([id, pair]) => [id, pair.filter(Boolean).map(fullName).join(t('key.or')) || t('key.none')]));
