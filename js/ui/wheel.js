import { t } from '../lang.js';
import { h } from './dom.js';
import { icon } from './icons.js';
import { CHAT } from './hud.js';

const STEP = Math.PI / 3;
const INNER = 20;
const OUTER = 99;

const point = (angle, radius) => `${(100 + Math.sin(angle) * radius).toFixed(2)} ${(100 - Math.cos(angle) * radius).toFixed(2)}`;

function wedge(index) {
  const from = index * STEP - STEP / 2;
  const to = from + STEP;
  return `<path data-index="${index}" d="M${point(from, INNER)}L${point(from, OUTER)}A${OUTER} ${OUTER} 0 0 1 ${point(to, OUTER)}L${point(to, INNER)}A${INNER} ${INNER} 0 0 0 ${point(from, INNER)}z"/>`;
}

export function createWheel(onPick, onClose) {
  const lines = CHAT.map((id, index) => {
    const angle = index * STEP;
    return h('div', {
      class: 'say', html: icon(id),
      style: `left:${50 + Math.sin(angle) * 32}%;top:${50 - Math.cos(angle) * 33}%`
    }, h('span', null, h('span', { class: 'num' }, `${index + 1} `), t(`chat.${id}`)));
  });
  const wedges = h('div', { html: `<svg class="wedges" viewBox="0 0 200 200">${CHAT.map((id, index) => wedge(index)).join('')}</svg>` }).firstChild;
  const paths = [...wedges.children];
  const wheel = h('div', { class: 'wheel' }, wedges, ...lines,
    h('button', { class: 'round shut', type: 'button', 'aria-label': t('menu.close'), html: icon('close') }));
  const node = h('div', { class: 'veil' }, wheel);
  let marked = -1;

  const find = (event) => {
    const box = wheel.getBoundingClientRect();
    const x = event.clientX - box.left - box.width / 2;
    const y = event.clientY - box.top - box.height / 2;
    const distance = Math.hypot(x, y) / (box.width / 2);
    if (distance < INNER / 100 || distance > 1.1) return -1;
    return Math.round((Math.atan2(x, -y) + Math.PI * 2) / STEP) % 6;
  };

  const mark = (index) => {
    if (index === marked) return;
    marked = index;
    paths.forEach((path, at) => path.classList.toggle('on', at === index));
    lines.forEach((line, at) => line.classList.toggle('on', at === index));
  };

  node.addEventListener('pointermove', (event) => mark(find(event)));
  node.addEventListener('pointerdown', (event) => mark(find(event)));
  node.addEventListener('pointerup', (event) => {
    const index = find(event);
    if (index < 0) onClose();
    else onPick(CHAT[index]);
  });
  node.addEventListener('touchend', (event) => event.preventDefault(), { passive: false });
  wheel.lastChild.addEventListener('click', onClose);
  return node;
}
