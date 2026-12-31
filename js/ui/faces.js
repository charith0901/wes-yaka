const INK = '#160d10';

const mirror = (body) => `${body}<g transform="matrix(-1 0 0 1 100 0)">${body}</g>`;

const maskParts = {
  naga: {
    face: '#2f8f4e', shade: '#1c6236', trim: '#f2b518',
    crown: mirror('<path d="M50 30C48 12 40 2 31 3c-9 1-10 12-3 16 4 3 8 5 9 13z" fill="#f2b518"/><circle cx="31" cy="10" r="2.4" fill="#160d10"/><path d="M27 34C22 22 14 15 8 19c-7 5-3 14 4 15 5 1 8 3 9 9z" fill="#d8402a"/><circle cx="10" cy="24" r="2" fill="#160d10"/>') +
      '<path d="M50 34c-9-8-11-20-7-28 3-6 11-6 14 0 4 8 2 20-7 28z" fill="#7cc04a"/><circle cx="46" cy="11" r="2" fill="#160d10"/><circle cx="54" cy="11" r="2" fill="#160d10"/>'
  },
  gurulu: {
    face: '#e2782a', shade: '#a94d17', trim: '#ffe08a',
    crown: mirror('<path d="M48 30C44 18 30 6 8 6c2 6 6 9 11 10-6 0-10 1-14 4 5 4 10 5 15 4-5 2-9 5-11 10 8 2 16-1 22-4z" fill="#d8402a"/><path d="M46 28C40 20 30 13 18 11c4 6 16 14 24 19z" fill="#f2b518"/>') +
      '<path d="M50 32c-6-8-6-18 0-28 6 10 6 20 0 28z" fill="#ffe08a"/>',
    beak: true
  },
  mayura: {
    face: '#2278b5', shade: '#144f7d', trim: '#59c3a0',
    crown: [-64, -42, -21, 0, 21, 42, 64].map((angle) =>
      `<g transform="rotate(${angle} 50 44)"><path d="M50 40C42 26 42 10 50 1c8 9 8 25 0 39z" fill="#1f8a5b"/><circle cx="50" cy="11" r="5.4" fill="#f2b518"/><circle cx="50" cy="11" r="3" fill="#15305f"/></g>`).join('')
  },
  gini: {
    face: '#c8321f', shade: '#8a1d12', trim: '#ffd34d',
    crown: mirror('<path d="M50 34C44 24 36 26 38 8 28 14 30 24 26 28 24 20 18 18 12 20c5 5 2 12 8 20z" fill="#f28a1c"/>') +
      '<path d="M50 34C40 24 44 12 52 0c0 9 10 14 6 26 -1 4-4 7-8 8z" fill="#ffd34d"/>'
  },
  maru: {
    face: '#3a3350', shade: '#221c33', trim: '#e8e2d0',
    crown: mirror('<path d="M34 34C22 30 12 18 14 1c6 10 14 14 24 18 5 3 8 8 8 15z" fill="#e8e2d0"/><path d="M20 18l7-4M25 25l7-5" stroke="#160d10" stroke-width="1.6"/>') +
      '<path d="M50 32l-8-14 8-10 8 10z" fill="#c8321f"/>'
  },
  ratnakuta: {
    face: '#efb21f', shade: '#b57a10', trim: '#c8321f',
    crown: '<path d="M16 36L20 14l12 8L50 2l18 20 12-8 4 22z" fill="#c8321f"/><path d="M16 36h68v-7H16z" fill="#ffe08a"/>' +
      mirror('<circle cx="33" cy="26" r="4" fill="#2aa58a"/><circle cx="21" cy="17" r="3.4" fill="#ffe08a"/>') +
      '<path d="M50 10l7 9-7 9-7-9z" fill="#4db4e8"/>'
  }
};

export function maskFace(id, className = '') {
  const part = maskParts[id] ?? maskParts.gini;
  const mouth = part.beak
    ? `<path d="M50 50c9 4 13 12 9 20-2 5-6 8-9 14-3-6-7-9-9-14-4-8 0-16 9-20z" fill="#f2b518" stroke="${INK}" stroke-width="2"/><path d="M41 68c6 3 12 3 18 0" fill="none" stroke="${INK}" stroke-width="2"/>`
    : `<path d="M28 71c12 5 32 5 44 0-1 14-10 20-22 20s-21-6-22-20z" fill="${INK}"/><path d="M33 74h34v5H33z" fill="#fff6e0"/>${mirror('<path d="M33 73l1 14 7-12z" fill="#fff6e0"/>')}<path d="M43 84c4-3 10-3 14 0-1 9-13 9-14 0z" fill="#d8402a"/>` +
      `<path d="M50 52c6 3 9 9 7 13-3 3-11 3-14 0-2-4 1-10 7-13z" fill="${part.shade}"/>`;
  return `<svg class="mask ${className}" viewBox="0 0 100 100" aria-hidden="true">${part.crown}` +
    mirror(`<path d="M20 46C8 42 3 50 6 60c2 7 9 9 14 5z" fill="${part.trim}"/><circle cx="11" cy="57" r="3" fill="${INK}"/>`) +
    `<path d="M50 30c22 0 32 10 32 28 0 22-14 39-32 39S18 80 18 58c0-18 10-28 32-28z" fill="${part.face}"/>` +
    mirror(`<path d="M22 46c6-10 18-11 25-3-8-2-17 0-25 3z" fill="${INK}"/><circle cx="35" cy="54" r="9.5" fill="#fff6e0"/><circle cx="36" cy="55" r="5" fill="${INK}"/><path d="M20 70c4-6 9-6 12-2-3 5-9 6-12 2z" fill="${part.trim}"/>`) +
    `${mouth}</svg>`;
}

const people = {
  adura: {
    skin: '#8a5434', cloth: '#efe6d2', bg: '#5b2f63',
    back: '<path d="M27 40c-3-28 49-28 46 0z" fill="#efe6d2"/>',
    front: '<path d="M27 38c12-8 34-8 46 0l-1-7C62 20 38 20 28 31z" fill="#efe6d2"/><path d="M30 30c13-6 27-6 40 1" stroke="#c9bca0" stroke-width="2" fill="none"/><path d="M34 56c2 18 9 23 16 23s14-5 16-23c-4 5-9 5-16 5s-12 0-16-5z" fill="#d9d2c4"/><path d="M34 88c10 8 22 8 32 0" stroke="#a3271b" stroke-width="4" stroke-dasharray="1 6" stroke-linecap="round" fill="none"/>'
  },
  madinna: {
    skin: '#7a4628', cloth: '#2f7a52', bg: '#2a5f6b',
    back: '<path d="M29 42c-4-28 46-28 42 0z" fill="#1c1210"/>',
    front: '<path d="M29 37c13-6 29-6 42 0v-7c-12-6-30-6-42 0z" fill="#c8321f"/><path d="M71 32l9 5-8 3z" fill="#c8321f"/><path d="M39 58c5-5 17-5 22 0-6 1-16 1-22 0z" fill="#1c1210"/><path d="M28 78l38 22M32 75l38 22" stroke="#d6b06a" stroke-width="4"/>'
  },
  drummer: {
    skin: '#965c38', cloth: '#a3271b', bg: '#7a5a12',
    back: '<path d="M26 38c-2-30 50-30 48 0z" fill="#fff6e0"/>',
    front: '<path d="M27 38c13-7 33-7 46 0v-6c-13-8-33-8-46 0z" fill="#c8321f"/><circle cx="50" cy="22" r="4" fill="#f2b518"/><path d="M41 58c4-3 14-3 18 0-5 1-13 1-18 0z" fill="#1c1210"/><path d="M20 82h60v18H20z" fill="#8a4a1c"/><path d="M22 82l8 18 8-18 8 18 8-18 8 18 8-18 8 18" stroke="#f2d9a0" stroke-width="2.4" fill="none"/>'
  },
  fisher: {
    skin: '#6f3f26', cloth: '#2f6fa8', bg: '#1d4a4a',
    back: '',
    front: '<path d="M12 36C28 30 34 8 50 8s22 22 38 28c-18 7-58 7-76 0z" fill="#d9b36a"/><path d="M28 27c14 4 30 4 44 0" stroke="#8a5a20" stroke-width="3" fill="none"/><path d="M36 58c2 12 8 15 14 15s12-3 14-15c-4 4-24 4-28 0z" fill="#1c1210"/><path d="M60 76l24 24M70 74l18 18M56 92l24-20M66 100l24-20" stroke="#efe6d2" stroke-width="1.8"/>'
  },
  tuk: {
    skin: '#a2683f', cloth: '#f2b518', bg: '#a33a1c',
    back: '<path d="M29 42c-4-30 46-30 42 0z" fill="#1c1210"/>',
    front: '<path d="M27 35c0-22 46-22 46 0l12 2c0 4-8 5-14 4-12-3-30-3-42 0z" fill="#1f7a4d"/><path d="M33 41h15v8c-4 4-12 4-15-1zM52 41h15v7c-3 5-11 5-15 1z" fill="#160d10"/><path d="M46 43h8" stroke="#160d10" stroke-width="2.5"/><path d="M34 84l8 16M58 100l8-16" stroke="#c8321f" stroke-width="4"/>',
    eyes: false
  },
  achchi: {
    skin: '#94603f', cloth: '#d9d0ea', bg: '#8a2340',
    back: '<circle cx="50" cy="15" r="11" fill="#cfc9c4"/><path d="M27 48c-5-36 51-36 46 0z" fill="#cfc9c4"/>',
    front: '<path d="M30 38c2-12 14-15 20-17 6 2 18 5 20 17-6-6-13-9-20-12-7 3-14 6-20 12z" fill="#e6e1dc"/><circle cx="40" cy="47" r="7.5" fill="none" stroke="#f2b518" stroke-width="2.4"/><circle cx="60" cy="47" r="7.5" fill="none" stroke="#f2b518" stroke-width="2.4"/><path d="M47 46h6" stroke="#f2b518" stroke-width="2.4"/><path d="M30 78l42 22H52L24 84z" fill="#c8321f"/>'
  }
};

const twins = {
  adura: { bg: '#1f3f78', cloth: '#b9cdea', skin: '#6f4329', swap: { '#efe6d2': '#b9cdea', '#d9d2c4': '#241b17', '#a3271b': '#2456a6' } },
  madinna: { bg: '#6b4a1a', cloth: '#a8562a', skin: '#99643f', swap: { '#c8321f': '#f0c040' } },
  drummer: { bg: '#184a3a', cloth: '#1d6b4a', skin: '#6d4129', swap: { '#fff6e0': '#e8c25a', '#c8321f': '#1d6b4a' } },
  fisher: { bg: '#5a2f1c', cloth: '#a8452c', skin: '#935c3a', swap: { '#d9b36a': '#a87a52', '#efe6d2': '#8fc4d8' } },
  tuk: { bg: '#174f58', cloth: '#2c7f8c', skin: '#74472c', swap: { '#1f7a4d': '#a82c24', '#c8321f': '#e9e4d6' } },
  achchi: { bg: '#1f4f42', cloth: '#c8606a', skin: '#7a4c30', swap: { '#cfc9c4': '#6a625e', '#e6e1dc': '#857b76', '#c8321f': '#3f8f7a' } }
};

const dressed = (role, look) => {
  const who = people[role];
  const twin = look && twins[role];
  if (!who || !twin) return who;
  const dye = (art) => art.replace(/#[0-9a-f]{6}/g, (color) => twin.swap[color] ?? color);
  return { ...who, ...twin, back: dye(who.back), front: dye(who.front) };
};

export function portrait(role, look = 0, className = '') {
  const who = dressed(role, look);
  if (!who) {
    return `<svg class="face ${className}" viewBox="0 0 100 100" aria-hidden="true"><path fill="#32262c" d="M0 0h100v100H0z"/><circle cx="50" cy="40" r="17" fill="#5b4a50"/><path d="M18 100c0-46 64-46 64 0z" fill="#5b4a50"/></svg>`;
  }
  const eyes = who.eyes === false ? '' : mirror(`<ellipse cx="40" cy="47" rx="3" ry="3.6" fill="${INK}"/><path d="M34 40c3-3 8-3 11 0" stroke="${INK}" stroke-width="2.4" fill="none"/>`);
  return `<svg class="face ${className}" viewBox="0 0 100 100" aria-hidden="true"><path fill="${who.bg}" d="M0 0h100v100H0z"/>${who.back}` +
    `<path d="M14 100c0-32 72-32 72 0z" fill="${who.cloth}"/><path d="M42 62h16v16c-4 5-12 5-16 0z" fill="${who.skin}"/>` +
    `<path d="M50 24c15 0 21 9 21 22 0 15-9 26-21 26S29 61 29 46c0-13 6-22 21-22z" fill="${who.skin}"/>${eyes}` +
    `<path d="M50 48l-3 8h6z" fill="${INK}" opacity=".28"/><path d="M44 64c4 3 8 3 12 0" stroke="${INK}" stroke-width="2.2" fill="none" stroke-linecap="round"/>${who.front}</svg>`;
}

export function splitFace(className = '') {
  const leftClip = '<clipPath id="sfLeft"><path d="M0 0h200v520H0z"/></clipPath>';
  const rightClip = '<clipPath id="sfRight"><path d="M200 0h200v520H200z"/></clipPath>';
  const flames = '<path d="M200 120c10-34-6-62 10-112 10 30 34 40 32 74 14-14 14-38 34-58 2 28 20 42 14 72 14-10 18-26 38-34-6 24 8 40-4 64 14-4 22-12 38-10-14 14-12 34-32 56z" fill="#e2621c"/><path d="M200 124c8-28 0-46 10-76 8 20 22 30 18 56 12-8 16-22 26-32 0 20 12 30 8 50 12-6 16-14 28-18-4 16 0 26-8 40z" fill="#ffc83a"/>';
  return `<svg class="split ${className}" viewBox="0 0 400 520" aria-hidden="true"><defs>${leftClip}${rightClip}</defs>
<g clip-path="url(#sfLeft)">
<path d="M78 210C60 90 120 52 200 52v160z" fill="#1c1210"/>
<path d="M200 86c-74 0-112 50-112 146 0 122 48 208 112 208z" fill="#8f5836"/>
<path d="M88 236c-22-10-30 14-24 40 5 22 18 32 32 26z" fill="#7d4a2c"/>
<path d="M200 60C128 58 84 104 84 196c26-52 60-74 116-78z" fill="#1c1210"/>
<path d="M200 86c-40 0-76 14-96 50 30-16 60-22 96-22z" fill="#c8321f"/><path d="M104 136c-10 4-26 20-34 44 14-6 26-20 40-30z" fill="#a3271b"/>
<path d="M112 214c16-16 44-18 64-6-20-2-42 0-64 6z" fill="#1c1210"/>
<path d="M116 248c14-20 46-20 60 2-16 14-44 14-60-2z" fill="#fff6e0"/><circle cx="150" cy="247" r="12" fill="#1c1210"/><circle cx="154" cy="243" r="3.5" fill="#fff6e0"/>
<path d="M200 244c-6 26-24 46-26 62 4 12 16 12 26 10z" fill="#7d4a2c"/>
<path d="M200 334c-18-12-42-6-56 10 18 2 38 2 56 0z" fill="#1c1210"/>
<path d="M200 362c-14-4-28-4-42 0 10 14 26 18 42 18z" fill="#6b2f22"/>
<path d="M100 300c8 60 44 130 100 140v-34c-40-10-76-46-100-106z" fill="#7d4a2c"/>
</g>
<g clip-path="url(#sfRight)">
${flames}
<path d="M200 118c78 0 124 42 124 128 0 116-54 202-124 202z" fill="#c8321f"/>
<path d="M318 210c40-26 68 0 60 46-6 34-34 50-62 38z" fill="#f2b518"/><path d="M334 226c18-10 30 2 26 24-4 16-16 24-30 18z" fill="#1f7a4d"/><circle cx="346" cy="292" r="13" fill="#ffc83a"/><circle cx="346" cy="292" r="6" fill="#1f7a4d"/>
<path d="M200 118c50 0 88 16 108 50-36-14-68-20-108-20z" fill="#f2b518"/><path d="M212 134a7 7 0 1 0 .1 0zM240 138a7 7 0 1 0 .1 0zM268 146a7 7 0 1 0 .1 0z" fill="#1f7a4d"/>
<path d="M208 206c22-36 74-40 100-2-30-8-62-8-100 2z" fill="#160d10"/>
<circle cx="258" cy="240" r="38" fill="#160d10"/><circle cx="258" cy="240" r="33" fill="#fff6e0"/><circle cx="254" cy="242" r="17" fill="#1f7a4d"/><circle cx="254" cy="242" r="9" fill="#160d10"/><circle cx="260" cy="235" r="4" fill="#fff6e0"/>
<path d="M200 246c14 14 40 44 34 66-6 14-24 12-34 8z" fill="#8a1d12"/><circle cx="218" cy="310" r="6" fill="#160d10"/>
<path d="M200 330c34-14 74-14 112-44-4 34-22 54-52 58-22 2-42-4-60-2z" fill="#160d10"/>
<path d="M200 344c34 4 66 2 92-10 0 54-38 84-92 86z" fill="#160d10"/>
<path d="M200 350h20v18h-20zM223 351h18v17h-18zM244 350l16-2v18l-16 2z" fill="#fff6e0"/><path d="M262 346c14-2 20-6 26-10 2 24-2 44-12 60-10-14-14-30-14-50z" fill="#fff6e0"/>
<path d="M200 386c18-4 34 0 40 8-6 34-22 44-40 46z" fill="#e2621c"/>
<path d="M296 262c16-2 22 12 14 26-12-2-18-12-14-26z" fill="#f2b518"/>
</g>
<path d="M200 60l-3 40 5 26-6 40 6 50-5 42 5 60-5 46 4 40-1 44" fill="none" stroke="#160d10" stroke-width="5" stroke-linejoin="round"/>
</svg>`;
}
