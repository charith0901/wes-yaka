const glyphs = {
  use: '<path d="M15 27V13a3 3 0 0 1 6 0v10V8a3 3 0 0 1 6 0v15-12a3 3 0 0 1 6 0v14-8a3 3 0 0 1 6 0v14c0 8-5 13-13 13-6 0-9-2-12-7L7 27c-2-4 3-6 5-3z"/>',
  throw: '<path d="M6 40C8 20 20 10 34 14" class="line dash"/><circle cx="37" cy="17" r="7"/><path d="M36 30l6 6m-13-5l3 9" class="line"/>',
  run: '<circle cx="30" cy="8" r="5"/><path d="M12 20l10-5 8 5-6 10 8 6-2 9M23 30l-5 8H8M30 20l9 3" class="line thick"/>',
  drop: '<path d="M24 6v20m-9-8l9 9 9-9" class="line thick"/><path d="M8 34h32v6H8z"/>',
  change: '<path d="M24 5c10 0 15 6 15 16 0 12-7 22-15 22S9 33 9 21C9 11 14 5 24 5zm-9 15c0 4 6 5 7 1-2-3-5-3-7-1zm18 0c-2-2-5-2-7 1 1 4 7 3 7-1zM16 30c3 6 13 6 16 0-5 2-11 2-16 0z" fill-rule="evenodd"/><path d="M8 9L3 2l10 4zM40 9l5-7-10 4z"/>',
  chat: '<path d="M8 8h32a4 4 0 0 1 4 4v18a4 4 0 0 1-4 4H24l-11 9v-9H8a4 4 0 0 1-4-4V12a4 4 0 0 1 4-4zm6 10v6h4v-6zm8 0v6h4v-6zm8 0v6h4v-6z" fill-rule="evenodd"/>',
  mic: '<rect x="17" y="4" width="14" height="25" rx="7"/><path d="M10 22c0 18 28 18 28 0M24 36v8m-8 0h16" class="line"/>',
  micOff: '<rect x="17" y="4" width="14" height="25" rx="7"/><path d="M10 22c0 18 28 18 28 0M24 36v8m-8 0h16M6 6l36 36" class="line"/>',
  pause: '<rect x="11" y="9" width="9" height="30" rx="2"/><rect x="28" y="9" width="9" height="30" rx="2"/>',
  close: '<path d="M11 11l26 26M37 11L11 37" class="line thick"/>',
  back: '<path d="M29 9L14 24l15 15" class="line thick"/>',
  plus: '<path d="M24 9v30M9 24h30" class="line thick"/>',
  minus: '<path d="M9 24h30" class="line thick"/>',
  share: '<path d="M14 24L34 12M14 24l20 12" class="line"/><circle cx="12" cy="24" r="7"/><circle cx="36" cy="11" r="7"/><circle cx="36" cy="37" r="7"/>',
  help: '<path d="M16 17c0-12 17-11 17-1 0 7-9 7-9 14" class="line thick"/><circle cx="24" cy="39" r="3.5"/>',
  mouse: '<path d="M12 20v10a12 12 0 0 0 24 0V20zM22 17V5a12 12 0 0 0-10 12zM26 17V5a12 12 0 0 1 10 12z"/>',
  settings: '<path d="M8 14h32M8 24h32M8 34h32" class="line"/><circle cx="31" cy="14" r="5.5"/><circle cx="16" cy="24" r="5.5"/><circle cx="29" cy="34" r="5.5"/>',
  full: '<path d="M7 18V7h11M30 7h11v11M41 30v11H30M18 41H7V30" class="line thick"/>',
  house: '<path d="M4 23L24 7l20 16-3 3-3-2v17H28V30h-8v11H10V24l-3 2z"/>',
  people: '<circle cx="16" cy="15" r="7"/><circle cx="34" cy="17" r="6"/><path d="M3 40c0-20 26-20 26 0zM32 40c0-6-1-9-4-12 8-5 17 0 17 12z"/>',
  person: '<circle cx="24" cy="14" r="9"/><path d="M7 43c0-24 34-24 34 0z"/>',
  crown: '<path d="M6 36L4 14l11 9 9-15 9 15 11-9-2 22z"/>',
  bot: '<path d="M10 16h28v22H10z"/><path d="M24 16V7" class="line"/><circle cx="24" cy="6" r="3"/><circle cx="18" cy="26" r="3.5" class="hole"/><circle cx="30" cy="26" r="3.5" class="hole"/><path d="M4 22h4v10H4zM40 22h4v10h-4z"/>',
  door: '<path d="M10 5h28v38H10z"/><path d="M15 10h7v12h-7zM26 10h7v12h-7zM15 27h7v12h-7zM26 27h7v12h-7z" class="hole"/>',
  doorOpen: '<path d="M8 5h32v38h-4V9H8z"/><path d="M8 9l18 5v32L8 43z"/><circle cx="21" cy="29" r="2.2" class="hole"/>',
  lamp: '<path d="M24 3c7 8 7 15 0 18-7-3-7-10 0-18z" class="flame"/><path d="M6 24h36c-1 8-7 12-14 12v3h7v5H13v-5h7v-3C13 36 7 32 6 24z"/>',
  torch: '<path d="M17 17l14 14-4 2-14 14-9-9 14-14z" transform="translate(-1 -3)"/><path d="M18 13l17 17 4-8-13-13z"/><path d="M33 8l5-6M39 14l7-4M28 5l1-4" class="line"/>',
  flicker: '<path d="M24 4c7 8 7 14 0 17-7-3-7-9 0-17z" class="flame" opacity=".55"/><path d="M8 27h32c-1 7-6 11-12 11v3h6v4H14v-4h6v-3C14 38 9 34 8 27z"/><path d="M5 4l38 38" class="line thick"/>',
  smoke: '<path d="M12 39C3 39 2 27 11 26 8 15 22 9 27 17c7-5 16 2 12 10 9 2 7 12-1 12z"/><path d="M14 31c4-4 8-4 11 0M25 27c3-3 6-3 9 0" class="holeLine"/>',
  lock: '<path d="M14 21v-6c0-13 20-13 20 0v6" class="line thick"/><path d="M9 21h30v22H9z"/><path d="M22 28h4v8h-4z" class="hole"/>',
  free: '<path d="M14 21v-7c0-12 17-13 20-3" class="line thick"/><path d="M9 21h30v22H9z"/><path d="M22 28h4v8h-4z" class="hole"/>',
  climb: '<path d="M33 3v42" class="line"/><circle cx="17" cy="11" r="5"/><path d="M31 14l-12 6-2 12 8 3-1 9M19 21l12 6" class="line thick"/>',
  bell: '<path d="M24 5c10 0 12 8 12 17 0 6 2 9 5 12H7c3-3 5-6 5-12 0-9 2-17 12-17z"/><circle cx="24" cy="39" r="5"/>',
  firefly: '<ellipse cx="24" cy="31" rx="7" ry="11" class="flame"/><circle cx="24" cy="15" r="6"/><path d="M19 22C6 14 3 22 5 27c4 3 10 1 14-3zM29 22c13-8 16 0 14 5-4 3-10 1-14-3z" opacity=".65"/><path d="M21 10l-4-6m10 6l4-6" class="line thin"/>',
  well: '<path d="M7 24h34l-3 19H10z"/><path d="M11 24V10M37 24V10" class="line"/><path d="M4 12L24 2l20 10z"/><path d="M12 30h9v4h-9zM26 36h9v3h-9z" class="hole"/>',
  hide: '<path d="M4 24c10-18 30-18 40 0-10 18-30 18-40 0z"/><circle cx="24" cy="24" r="7" class="hole"/><path d="M8 42L40 6" class="line thick"/>',
  eye: '<path d="M4 24c10-18 30-18 40 0-10 18-30 18-40 0z"/><circle cx="24" cy="24" r="7" class="hole"/>',
  place: '<path d="M8 5h32v38H8z"/><path d="M24 12c6 0 8 4 8 10s-4 13-8 13-8-7-8-13 2-10 8-10z" class="hole"/>',
  cellar: '<path d="M4 12h11v8h10v8h10v8h9v7H4z"/><path d="M29 6h11m0 0v12m0-12L26 19" class="line"/>',
  adura: '<path d="M11 27h26c0 8-5 12-9 13v4h-8v-4c-4-1-9-5-9-13z"/><path d="M18 22c-6-6 4-8 0-16M26 22c-6-6 5-9 1-18M34 22c-5-5 3-7 0-13" class="line"/>',
  madinna: '<path d="M29 3c-14 7 6 14-8 21s8 13-4 21" class="line thick"/><path d="M36 6v34M31 14h10M31 26h10" class="line thin"/>',
  drummer: '<path d="M11 13h26c4 7 4 15 0 22H11c-4-7-4-15 0-22z"/><ellipse cx="9" cy="24" rx="5" ry="13" class="soft"/><ellipse cx="39" cy="24" rx="5" ry="13" class="soft"/><path d="M14 13l6 22 5-22 5 22 5-22" class="holeLine"/>',
  fisher: '<path d="M24 4C10 10 5 26 6 40c12 5 24 5 36 0C43 26 38 10 24 4zM24 4v39M24 4C15 16 14 30 16 42M24 4c9 12 10 26 8 38M10 19c9 4 19 4 28 0M7 30c11 5 23 5 34 0" class="line thin"/><circle cx="6" cy="41" r="3"/><circle cx="16" cy="44" r="3"/><circle cx="32" cy="44" r="3"/><circle cx="42" cy="41" r="3"/>',
  tuk: '<path d="M7 34V17C8 9 13 7 20 7h12c5 0 8 9 10 18v9z"/><path d="M13 13h9v10h-9zM26 13h6c2 2 3 6 4 10H26z" class="hole"/><circle cx="14" cy="36" r="6"/><circle cx="36" cy="36" r="6"/><circle cx="14" cy="36" r="2" class="hole"/><circle cx="36" cy="36" r="2" class="hole"/>',
  achchi: '<path d="M14 14c12-6 20 2 20 12 0 9-7 16-19 18 7-6 8-11 6-17-1-5-3-9-7-13z"/><path d="M16 14C14 9 15 6 19 3" class="line"/><circle cx="7" cy="28" r="2"/><circle cx="10" cy="36" r="2"/><circle cx="5" cy="20" r="2"/>',
  mahasona: '<path d="M4 6c0 13 5 18 12 20 0 10 3 16 8 18 5-2 8-8 8-18 7-2 12-7 12-20-4 7-9 9-14 9H18C13 15 8 13 4 6z"/><path d="M17 24l5 3-5 2zM31 24l-5 3 5 2z" class="hole"/>',
  riri: '<path d="M12 8c6-3 10 3 9 10-1 5-7 7-9 2-2-4-3-10 0-12zM12 25l8-2c1 5-6 7-8 2zM30 19c6-2 9 5 7 11-1 5-7 6-9 1-1-4-1-10 2-12zM28 37l8-1c0 5-7 6-8 1z"/>',
  mohini: '<path d="M20 5h22v38H20z" opacity=".4"/><path d="M8 20C8 8 28 8 28 20c0 9 3 15 6 21-5 2-7-1-9-3-3 4-6 4-9 0-3 3-7 4-11 2 3-6 3-12 3-20z"/><circle cx="15" cy="20" r="2.5" class="hole"/><circle cx="22" cy="20" r="2.5" class="hole"/>',
  come: '<circle cx="13" cy="13" r="7"/><path d="M2 42c0-22 22-22 22 0z"/><path d="M45 24H30m7-8l-8 8 8 8" class="line thick"/>',
  thatIsYaka: '<path d="M3 21h15v18H3z"/><path d="M18 22h22a4 4 0 0 1 0 8H29c2 5-1 11-6 11h-5z"/><path d="M28 16L25 4l8 5h5l8-5-3 12z"/>',
  notMe: '<path d="M12 22V11a3 3 0 0 1 6 0v9V7a3 3 0 0 1 6 0v13V8a3 3 0 0 1 6 0v13-9a3 3 0 0 1 6 0v18c0 8-5 13-12 13S14 40 11 33l-4-8c-1-4 3-5 5-3z"/><path d="M40 6l4-3M42 13h5M38 3V0" class="line thin"/>',
  saveMe: '<circle cx="24" cy="17" r="6"/><path d="M12 43c0-22 24-22 24 0z"/><path d="M15 25L6 8M33 25L42 8" class="line thick"/>',
  pot: '<path d="M16 6h16v5c0 2-1 3-2 4 8 3 12 8 12 14 0 9-8 14-18 14S6 38 6 29c0-6 4-11 12-14-1-1-2-2-2-4z"/><path d="M10 26c9 4 19 4 28 0" class="holeLine"/>',
  coconut: '<circle cx="24" cy="26" r="17"/><circle cx="18" cy="20" r="2.4" class="hole"/><circle cx="27" cy="18" r="2.4" class="hole"/><circle cx="24" cy="26" r="2.4" class="hole"/>',
  stone: '<path d="M5 33l6-16 13-7 14 6 6 16-9 9H13z"/><path d="M15 21l9-5 8 4" class="holeLine"/>',
  mango: '<path d="M27 10c12 0 16 10 13 19-4 11-18 16-27 9C5 31 9 22 16 18c5-3 5-8 11-8z"/><path d="M28 10c0-4 3-7 9-7 0 4-3 7-9 7z" class="soft"/>',
  stick: '<path d="M8 42L38 6M27 19l10 2" class="line thick"/>',
  prop: '<path d="M7 14l17-8 17 8v20l-17 8-17-8z"/><path d="M8 15l16 7 16-7M24 22v19" class="holeLine"/>',
  rotate: '<rect x="15" y="4" width="18" height="32" rx="3" class="line"/><path d="M7 30c2 9 10 14 20 13m-5-6l6 6-7 4" class="line"/>',
  check: '<path d="M8 25l11 11 21-25" class="line thick"/>'
};

const aliases = {
  take: 'use', open: 'door', close: 'doorOpen', light: 'lamp', snuff: 'flicker', catch: 'use', foundMask: 'change',
  attic: 'lock', store: 'lock', gone: 'close', human: 'person'
};

export function icon(name, className = '') {
  const body = glyphs[name] ?? glyphs[aliases[name]] ?? glyphs.prop;
  return `<svg class="ico ${className}" viewBox="0 0 48 48" aria-hidden="true">${body}</svg>`;
}

const ringPetals = Array.from({ length: 16 }, (unused, index) =>
  `<path transform="rotate(${index * 22.5} 50 50)" d="M50 1c5 4 5 9 0 13-5-4-5-9 0-13z"/>`).join('');

export function petalRing() {
  return `<svg class="petals" viewBox="0 0 100 100" aria-hidden="true">${ringPetals}</svg>`;
}
