const arrow = (x, y, angle) => `<path transform="translate(${x} ${y}) rotate(${angle})" d="M-11 8L0-8l11 16z"/>`;

const key = (x, y, letter) => `
  <rect x="${x}" y="${y}" width="58" height="58" rx="10" fill="#1a1218" fill-opacity=".85" stroke="#f2b518" stroke-width="4"/>
  <text x="${x + 29}" y="${y + 39}" text-anchor="middle" font-family="Noto Sans Sinhala, sans-serif" font-weight="700" font-size="28" fill="#fff3dc">${letter}</text>`;

const thumb = (x, y, angle) => `
  <g transform="translate(${x} ${y}) rotate(${angle})">
    <path d="M-29 0c0-39 58-39 58 0l10 190h-78z" fill="#a5673f" stroke="#120c10" stroke-width="4"/>
    <path d="M-17-5c0-26 34-26 34 0 0 11-34 11-34 0z" fill="#e2ab84"/>
  </g>`;

const art = {
  thumbMove: `
    <circle cx="180" cy="240" r="92" fill="#120c10" fill-opacity=".55" stroke="#fff3dc" stroke-width="4"/>
    <g fill="#f2b518">${arrow(180, 168, 0)}${arrow(252, 240, 90)}${arrow(180, 312, 180)}${arrow(108, 240, 270)}</g>
    ${thumb(180, 236, -14)}`,
  thumbLook: `
    <path d="M330 220c70-52 190-52 260 0" fill="none" stroke="#f2b518" stroke-width="8" stroke-linecap="round" stroke-dasharray="2 20"/>
    <g fill="#f2b518">${arrow(318, 230, 235)}${arrow(602, 230, 125)}</g>
    ${thumb(470, 214, 14)}`,
  keysMove: ([up, left, down, right]) => `${key(331, 218, up)}${key(265, 284, left)}${key(331, 284, down)}${key(397, 284, right)}`,
  mouseLook: `
    <g fill="#f2b518">${arrow(258, 262, 270)}${arrow(462, 262, 90)}${arrow(360, 152, 0)}${arrow(360, 372, 180)}</g>
    <rect x="312" y="184" width="96" height="156" rx="48" fill="#1a1218" fill-opacity=".9" stroke="#fff3dc" stroke-width="5"/>
    <path d="M312 246h96M360 184v62" stroke="#fff3dc" stroke-width="4"/>
    <rect x="353" y="204" width="14" height="28" rx="7" fill="#f2b518"/>`
};

export function controlArt(name, caps) {
  const drawing = art[name];
  return `<svg viewBox="0 0 720 405" aria-hidden="true">${typeof drawing === 'function' ? drawing(caps) : drawing}</svg>`;
}
