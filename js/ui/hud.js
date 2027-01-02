import { t } from '../lang.js';
import { h, clamp, clock } from './dom.js';
import { icon, petalRing } from './icons.js';
import { maskFace, portrait } from './faces.js';
import { createMap } from './map.js';
import { firstKey, keyCap } from './keys.js';

export const CHAT = ['come', 'foundMask', 'run', 'thatIsYaka', 'notMe', 'saveMe'];
const PETALS = 16;
const RING = 138;
const RUN_PULL = 1.25;
const CHAT_TIME = 4500;

export function createHud(ctx) {
  const seen = new Map();
  const changed = (key, value) => {
    if (seen.get(key) === value) return false;
    seen.set(key, value);
    return true;
  };

  const labelled = [];
  const label = (node, key, params) => {
    labelled.push([node, key, params]);
    return node;
  };

  const act = (id, className, glyph = id) => {
    const node = label(h('button', { type: 'button', class: `act ${className}`, html: icon(glyph) }, h('span', { class: 'key', 'data-key': id })), `button.${id}`);
    const release = () => {
      if (!node.classList.contains('held')) return;
      node.classList.remove('held');
      ctx.emit('action', { id, down: false });
    };
    node.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      node.setPointerCapture?.(event.pointerId);
      node.classList.add('held');
      ctx.emit('action', { id, down: true });
    });
    node.addEventListener('pointerup', release);
    node.addEventListener('pointercancel', release);
    node.addEventListener('lostpointercapture', release);
    node.release = release;
    return node;
  };

  const small = (id, onclick, glyph = id) =>
    label(h('button', { type: 'button', class: 'small', onclick, html: icon(glyph) }, h('span', { class: 'key', 'data-key': id })), `button.${id}`);

  const swap = (node, html) => {
    node.querySelector('svg').outerHTML = html;
  };

  const edge = h('div', { class: 'edge' });
  const haze = h('div', { class: 'haze' });
  const pause = small('pause', () => ctx.setPause(true));
  const mic = small('voice', () => ctx.emit('voice', { on: !seen.get('voiceOn') }), 'micOff');
  const time = h('div', { class: 'time' });
  const sockets = h('div', { class: 'sockets' });
  const crew = h('div', { class: 'crew' });
  const chatButton = small('chat', () => ctx.toggleWheel());
  const aim = h('div', { class: 'aim', html: '<svg viewBox="0 0 54 54"><circle cx="27" cy="27" r="22" transform="rotate(-90 27 27)"/><circle class="dot" cx="27" cy="27" r="2.4"/></svg>' });
  const ring = aim.querySelector('circle');
  const prompt = h('div', { class: 'prompt', hidden: true });
  const stateBox = h('div', { class: 'state', hidden: true });
  const hits = h('div', { class: 'hits', hidden: true }, h('i'), h('i'), h('i'));
  const slots = h('div', { style: 'display:flex;gap:6px' });
  const drop = act('drop', 'dropBtn');
  const bag = h('div', { class: 'bag' }, slots, drop);
  const said = h('div', { class: 'said' });
  const stick = h('div', { class: 'stick idle' }, h('i'));
  const knob = stick.firstChild;
  const use = act('use', 'useBtn');
  const throwing = act('throw', 'throwBtn');
  const ability = act('ability', 'abilityBtn', 'adura');
  ability.insertAdjacentHTML('beforeend', petalRing());
  const petals = [...ability.querySelectorAll('.petals path')];
  const change = act('change', 'changeBtn');
  const run = act('run', 'runBtn');
  const torch = act('torch', 'torchBtn');
  const voteBody = h('div', { class: 'voteBody' });
  const voteChat = small('chat', () => ctx.toggleWheel());
  const voteSaid = h('div', { class: 'said' });
  const voteBox = h('div', { class: 'veil vote', hidden: true }, voteBody, voteSaid, voteChat);
  const bubbles = new Map();
  const map = createMap(ctx);

  const node = h('div', { class: 'hud', hidden: true },
    haze, edge, aim, prompt, stateBox, stick,
    h('div', { class: 'topLeft' }, pause, mic),
    h('div', { class: 'topMid' }, time, sockets),
    h('div', { class: 'topRight' }, crew, chatButton),
    map.button, said, hits, bag, run, use, throwing, ability, change, torch, map.sheet);

  const restStick = () => {
    stick.classList.add('idle');
    stick.classList.remove('running');
    stick.style.transform = `translate(calc(var(--safe-l) + 66px), calc(${window.innerHeight}px - var(--safe-b) - 66px))`;
    knob.style.transform = '';
  };

  function setStick(value) {
    if (!value) {
      restStick();
      return;
    }
    stick.classList.remove('idle');
    stick.style.transform = `translate(${value.x}px, ${value.y}px)`;
    const length = Math.hypot(value.dx, value.dy);
    const running = (value.pull ?? 0) >= RUN_PULL;
    const reach = running ? 56 : 40;
    const scale = length > 1 || (running && length) ? reach / length : reach;
    stick.classList.toggle('running', running);
    knob.style.transform = `translate(${value.dx * scale}px, ${value.dy * scale}px)`;
  }

  function updateSlots(me) {
    const capacity = me.capacity ?? 2;
    const items = Array.from({ length: capacity }, (unused, index) => me.items?.[index] ?? null);
    const slot = me.slot ?? 0;
    if (!changed('items', `${capacity}|${slot}|${items.map((item) => (item ? `${item.kind}:${item.id}` : '-')).join()}`)) return;
    slots.replaceChildren(...items.map((item, index) => h('button', {
      type: 'button', class: `slot ${item ? '' : 'bare'}`, 'aria-pressed': String(index === slot), 'aria-label': t('button.slot', { number: index + 1 }),
      onpointerdown: (event) => {
        event.preventDefault();
        ctx.emit('slot', { index });
      },
      html: !item ? '' : item.kind === 'mask' ? maskFace(item.id) : icon(item.id)
    }, h('span', { class: 'key' }, String(index + 1)))));
    const holding = Boolean(items[slot]);
    drop.classList.toggle('off', !holding);
    throwing.classList.toggle('off', items[slot]?.kind !== 'prop');
  }

  function updateMe(me) {
    updateSlots(me);
    const wild = me.isYaka && me.form === 'yaka';
    const skill = wild ? me.yakaType : me.role;
    if (skill && changed('skill', skill)) swap(ability, icon(skill));
    const lit = Math.round(clamp(me.ability ?? 1, 0, 1) * PETALS);
    if (changed('petals', lit)) {
      petals.forEach((petal, index) => petal.classList.toggle('lit', index < lit));
      ability.classList.toggle('off', lit < PETALS);
    }
    if (changed('isYaka', Boolean(me.isYaka))) {
      change.hidden = !me.isYaka;
      hits.hidden = !me.isYaka;
    }
    const power = wild ? { riri: 'smoke', mohini: 'flicker' }[me.yakaType] : 'torch';
    if (changed('torch', `${power}|${wild}|${me.torch}|${me.jammed}|${wild && me.dark < 1}`)) {
      torch.classList.toggle('none', !power);
      swap(torch, icon(power ?? 'torch'));
      torch.classList.toggle('on', !wild && Boolean(me.torch));
      torch.classList.toggle('off', wild ? me.dark < 1 : Boolean(me.jammed));
      const key = `button.${power ?? 'torch'}`;
      torch.setAttribute('aria-label', t(key));
      torch.title = t(key);
    }
    if (changed('canChange', Boolean(me.canChange))) change.classList.toggle('off', !me.canChange);
    if (changed('form', wild)) swap(change, icon(wild ? 'person' : 'change'));
    if (changed('hits', me.hits ?? 0)) [...hits.children].forEach((pip, index) => pip.classList.toggle('gone', index < (me.hits ?? 0)));

    const status = me.status ?? 'free';
    const seconds = me.statusLeft > 0 && status !== 'attic' ? Math.ceil(me.statusLeft) : '';
    if (changed('state', `${status}|${seconds}`)) {
      const free = status === 'free' || status === 'gone';
      stateBox.hidden = free;
      const away = status !== 'free';
      hits.hidden = away || !me.isYaka;
      [use, throwing, ability, bag, run].forEach((part) => { part.hidden = away; });
      torch.hidden = status === 'firefly' || status === 'well';
      if (away) {
        change.hidden = true;
        [use, throwing, ability, drop, run, torch].forEach((part) => part.release());
      } else {
        change.hidden = !me.isYaka;
      }
      if (!free) {
        const hint = status === 'store' ? '' : t(`state.${status}Hint`);
        stateBox.innerHTML = icon(status);
        stateBox.append(h('div', null, h('b', null, t(`state.${status}`)), hint ? h('span', null, hint) : null), seconds ? h('b', { style: 'font-size:24px' }, String(seconds)) : '');
      }
    }
  }

  function updateCrew(players) {
    const key = players.map((player) => `${player.id}${player.status}${player.talking ? 1 : 0}${player.isMe ? 1 : 0}`).join();
    if (!changed('crew', key)) return;
    crew.replaceChildren(...players.filter((player) => !player.isMe).map((player) => {
      const status = !player.status || player.status === 'well' ? 'free' : player.status;
      const bad = status !== 'free';
      return h('div', {
        class: `${bad ? `bad ${status}` : ''} ${player.talking ? 'talk' : ''}`, title: player.name,
        html: portrait(player.role, player.look) + (bad ? icon(status) : '')
      });
    }));
  }

  function endVote() {
    if (!changed('vote', '')) return;
    voteBox.hidden = true;
    ctx.vote = null;
    bubbles.clear();
    voteSaid.replaceChildren();
  }

  function updateVote(vote) {
    if (!vote) {
      endVote();
      return;
    }
    const left = Math.ceil(vote.left ?? 0);
    const key = `${vote.mine}|${vote.players.map((player) => `${player.id}:${player.votes ?? 0}`).join()}`;
    if (changed('vote', key)) {
      voteBox.hidden = false;
      const pick = (target) => () => ctx.emit('vote', { target });
      voteBody.replaceChildren(
        h('h2', { html: icon('bell') }, h('span', null, t('vote.title')), h('em', null, String(left))),
        h('div', { class: 'suspects' }, ...vote.players.map((player, index) => h('button', {
          type: 'button', 'aria-pressed': String(vote.mine === player.id), onclick: pick(player.id)
        },
        h('span', { class: 'pic', html: portrait(player.role, player.look) }),
        bubbles.get(player.id),
        h('span', { class: 'nm' }, h('span', { class: ctx.keys ? '' : 'num' }, ctx.keys ? `${index + 1} ` : ''), player.name),
        h('span', { class: 'marks' }, ...Array.from({ length: player.votes ?? 0 }, () => h('i')))))),
        h('button', { class: 'btn', type: 'button', 'aria-pressed': String(vote.mine === null), onclick: pick(null), html: icon('close') }, h('span', null, t('vote.skip'))));
      seen.set('voteLeft', left);
      ctx.vote = vote;
    } else if (changed('voteLeft', left)) {
      voteBody.querySelector('em').textContent = String(left);
    }
  }

  function update(view) {
    if (!view) return;
    const total = view.timeLeft ?? 0;
    if (changed('escape', Boolean(view.escape))) node.classList.toggle('escape', Boolean(view.escape));
    if (changed('time', `${view.escape}${Math.ceil(total)}`)) time.innerHTML = `${view.escape ? icon('cellar') : ''} ${clock(total)}`;
    const masks = view.masks ?? [];
    if (changed('masks', masks.map((mask) => `${mask.id}${mask.placed}`).join())) {
      sockets.replaceChildren(...masks.map((mask) => h('span', { class: mask.placed ? 'in' : '', title: t(`mask.${mask.id}`), html: maskFace(mask.id) })));
    }
    const hint = view.prompt;
    if (changed('prompt', hint ? `${hint.verb}|${hint.mask ?? ''}` : '')) {
      prompt.hidden = !hint;
      use.classList.toggle('live', Boolean(hint));
      swap(use, icon(hint?.verb ?? 'use'));
      if (hint) prompt.innerHTML = `${hint.mask ? maskFace(hint.mask) : ''}<span>${t(`verb.${hint.verb}`)}</span>`;
    }
    const changing = view.me?.form === 'changing';
    const hold = Math.round(RING * (1 - clamp(changing ? view.me.change ?? 0 : hint?.hold ?? 0, 0, 1)));
    if (changed('hold', hold)) ring.style.strokeDashoffset = hold;
    const danger = Math.round(clamp(view.danger ?? 0, 0, 1) * 20) / 20;
    if (changed('danger', danger)) edge.style.opacity = danger;
    const fog = view.haze;
    if (changed('haze', fog ? `${fog.kind}${Math.round(fog.amount * 20)}` : '')) {
      haze.className = `haze ${fog?.kind ?? ''}`;
      haze.style.opacity = fog ? fog.amount : 0;
    }
    if (view.players) updateCrew(view.players);
    if (view.me) updateMe(view.me);
    map.update(view.at);
    updateVote(view.vote);
    const voice = view.voice ?? {};
    if (changed('voiceAvailable', Boolean(voice.available))) mic.hidden = !voice.available;
    if (changed('voiceOn', Boolean(voice.on))) {
      swap(mic, icon(voice.on ? 'mic' : 'micOff'));
      mic.classList.toggle('live', Boolean(voice.on));
    }
  }

  function addLine(box, limit, { name, role, look, id }) {
    const line = h('div', null, h('span', { class: 'pic', html: portrait(role, look) }), h('span', null, h('small', null, name), t(`chat.${id}`)));
    box.append(line);
    while (box.children.length > limit) box.firstChild.remove();
    setTimeout(() => line.remove(), CHAT_TIME);
  }

  function addBubble(index, playerId, id) {
    bubbles.get(playerId)?.remove();
    const bubble = h('span', { class: 'bubble' }, t(`chat.${id}`));
    bubbles.set(playerId, bubble);
    voteBody.querySelectorAll('.suspects button')[index].append(bubble);
    setTimeout(() => {
      bubble.remove();
      if (bubbles.get(playerId) === bubble) bubbles.delete(playerId);
    }, CHAT_TIME);
  }

  function chat(line) {
    if (!CHAT.includes(line.id)) return;
    addLine(said, 3, line);
    if (voteBox.hidden || !ctx.vote) return;
    const index = ctx.vote.players.findIndex((player) => (line.playerId === undefined
      ? player.role === line.role && player.name === line.name
      : player.id === line.playerId));
    if (index < 0) addLine(voteSaid, 1, line);
    else addBubble(index, ctx.vote.players[index].id, line.id);
  }

  function showKeys() {
    for (const cap of [...node.querySelectorAll('[data-key]'), ...voteBox.querySelectorAll('[data-key]')]) {
      const code = firstKey(ctx.settings.keys, cap.dataset.key);
      cap.hidden = !code;
      cap.innerHTML = code ? keyCap(code) : '';
    }
  }

  function relabel() {
    showKeys();
    labelled.forEach(([target, key, params]) => {
      target.setAttribute('aria-label', t(key, params));
      target.title = t(key, params);
    });
    ['prompt', 'state', 'vote', 'items', 'masks', 'torch'].forEach((key) => seen.delete(key));
    map.relabel();
  }

  function reset() {
    endVote();
    seen.clear();
    said.replaceChildren();
    map.toggle(false);
    [use, throwing, ability, change, drop, run, torch].forEach((part) => part.release());
    update({ timeLeft: 0, me: {} });
    restStick();
  }

  relabel();
  reset();
  window.addEventListener('resize', () => {
    if (stick.classList.contains('idle')) restStick();
  });

  return { node, voteBox, update, setStick, chat, relabel, showKeys, reset, endVote, toggleMap: map.toggle, isVoting: () => !voteBox.hidden };
}
