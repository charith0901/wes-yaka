import { t, getLanguage, setLanguage } from '../lang.js';
import { h } from './dom.js';
import { icon } from './icons.js';
import { maskFace, portrait, splitFace } from './faces.js';
import { backdrop } from './backdrop.js';
import { controlArt } from './controls.js';
import { DEFAULT_KEYS, describeKeys, firstKey, keyCap, shortName } from './keys.js';

export const ROLES = ['adura', 'madinna', 'drummer', 'fisher', 'tuk', 'achchi'];
const YAKA_MASK = { mahasona: 'maru', riri: 'gini', mohini: 'ratnakuta' };
const CODE_LENGTH = 8;

const button = (name, text, onclick, className = '') =>
  h('button', { class: `btn ${className}`, type: 'button', onclick, html: icon(name) }, text ? h('span', null, text) : null);

const round = (name, label, onclick, className = 'round') =>
  h('button', { class: className, type: 'button', 'aria-label': label, title: label, onclick, html: icon(name) });

const pic = (html, className = 'pic') => h('span', { class: className, html });

function langButton() {
  const next = getLanguage() === 'si' ? 'en' : 'si';
  return h('button', { class: 'lang', type: 'button', lang: next, onclick: () => setLanguage(next) }, t(`language.${next}`));
}

function sheet(title, onclose, ...body) {
  return h('div', { class: 'screen sheet' },
    h('div', { class: 'card', role: 'dialog', 'aria-label': title },
      h('div', { class: 'cardHead' }, h('h2', null, title), onclose ? round('close', t('menu.close'), onclose) : null),
      ...body));
}

export function titleScreen(ctx) {
  const { emit, state, open } = ctx;
  const name = h('input', {
    class: 'field', type: 'text', maxLength: 12, autocomplete: 'off', value: state.name,
    placeholder: t('menu.name'), 'aria-label': t('menu.name'), oninput: () => ctx.setName(name.value)
  });
  return h('div', { class: 'screen title' },
    h('div', { class: 'scene', html: backdrop() }),
    h('div', { class: 'left' },
      h('div', null,
        h('h1', { class: 'logo' }, t('game.name')),
        h('p', { class: 'tagline' }, t('game.tagline'))),
      h('div', { class: 'stack' },
        name,
        h('div', { class: 'pair' },
          button('house', t('menu.host'), () => emit('host', { name: ctx.playerName() }), 'primary'),
          button('people', t('menu.join'), () => open('join'))),
        button('person', t('menu.solo'), () => open('solo')))),
    h('div', { html: splitFace() }),
    h('div', { class: 'corner' },
      langButton(),
      round('help', t('menu.help'), () => open('help')),
      round('settings', t('menu.settings'), () => open('settings')),
      document.fullscreenEnabled ? round('full', t('menu.fullscreen'), ctx.fullscreen) : null));
}

export function joinPanel(ctx, close) {
  const go = h('button', { class: 'btn primary', type: 'submit' }, t('menu.joinGo'));
  const clean = () => {
    code.value = code.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, CODE_LENGTH);
    go.disabled = code.value.length < 4;
  };
  const code = h('input', {
    class: 'field code', type: 'text', autocomplete: 'off', autocapitalize: 'characters', spellcheck: false,
    'aria-label': t('menu.code'), value: ctx.state.code ?? '', oninput: clean
  });
  const name = h('input', {
    class: 'field', type: 'text', maxLength: 12, autocomplete: 'off', value: ctx.state.name,
    placeholder: t('menu.name'), 'aria-label': t('menu.name'), oninput: () => ctx.setName(name.value)
  });
  clean();
  return sheet(t('menu.code'), close,
    h('form', {
      class: 'stack',
      onsubmit: (event) => {
        event.preventDefault();
        if (!go.disabled) ctx.emit('join', { code: code.value, name: ctx.playerName() });
      }
    }, code, h('div', { class: 'row' }, h('div', { class: 'grow' }, name), go)));
}

export function soloPanel(ctx, close) {
  return sheet(t('menu.players'), close,
    h('div', { class: 'seg' }, ...[4, 5, 6, 7, 8].map((count) =>
      h('button', {
        class: 'btn', type: 'button', style: 'font-size:26px',
        onclick: () => ctx.emit('solo', { name: ctx.playerName(), players: count })
      }, String(count)))));
}

export function settingsPanel(ctx, close) {
  const { settings } = ctx;
  const range = (key, min, max) => h('input', {
    type: 'range', min, max, step: 0.05, value: settings[key], 'aria-label': t(`settings.${key}`),
    oninput: (event) => ctx.setSetting(key, Number(event.target.value))
  });
  const choice = (key, options, value, pick) => h('div', { class: 'seg' }, ...options.map(([id, label]) =>
    h('button', {
      type: 'button', 'aria-pressed': String(id === value), lang: key === 'language' ? id : undefined,
      onclick: (event) => {
        event.currentTarget.parentNode.childNodes.forEach((node) => node.setAttribute('aria-pressed', String(node === event.currentTarget)));
        pick(id);
      }
    }, label)));
  const line = (key, control) => h('div', { class: 'setting' }, h('span', { class: 'label' }, t(`settings.${key}`)), control);
  return sheet(t('menu.settings'), close,
    line('language', choice('language', ['si', 'en'].map((id) => [id, t(`language.${id}`)]), getLanguage(), setLanguage)),
    line('volume', range('volume', 0, 1)),
    line('look', range('look', 0.3, 2)),
    line('quality', choice('quality', ['auto', 'low', 'high'].map((id) => [id, t(`settings.${id}`)]), settings.quality, (id) => ctx.setSetting('quality', id))),
    ctx.keys ? line('controls', button('mouse', t('settings.change'), () => ctx.open('keys'))) : null);
}

export function keysPanel(ctx, close) {
  const list = h('div', { class: 'keyList' });
  const draw = () => {
    list.replaceChildren(...Object.keys(DEFAULT_KEYS).map((id) => h('div', { class: `keyRow ${firstKey(ctx.settings.keys, id) ? '' : 'unset'}` },
      h('span', null, t(id === 'use' ? 'keys.use' : `button.${id}`)),
      ...ctx.settings.keys[id].map((code, slot) => h('button', {
        type: 'button', class: 'keyPick', 'aria-label': `${t(`button.${id}`)} ${slot + 1}`, html: keyCap(code) || '+',
        onclick: (event) => {
          const node = event.currentTarget;
          node.blur();
          ctx.waitForKey(id, slot, draw);
          node.classList.add('waiting');
          node.textContent = t('keys.press');
        }
      })))));
  };
  draw();
  const panel = sheet(t('settings.controls'), close,
    h('p', { class: 'keyHint' }, t('keys.hint')),
    list,
    button('change', t('keys.reset'), () => {
      ctx.resetKeys();
      draw();
    }));
  panel.firstChild.classList.add('keyCard');
  return panel;
}

const keyNames = (ctx) => (ctx.touch ? { use: t('help.useTouch') } : describeKeys(ctx.settings.keys));

export function helpPanel(ctx, close) {
  const names = keyNames(ctx);
  const caps = ['forward', 'left', 'backward', 'right'].map((id) => shortName(firstKey(ctx.settings.keys, id)));
  const guide = [
    ['find', 'change', 'help.find'], ['place', 'place', 'help.place'], ['lamp', 'lamp', 'help.lamp'], ['torch', 'torch', 'help.torch'],
    ['throw', 'throw', 'help.throw'], ['free', 'free', 'help.free'], ['escape', 'cellar', 'help.escape'],
    ['move', 'run', ctx.touch ? 'help.move' : 'help.moveKeys', ctx.touch ? 'thumbMove' : 'keysMove'],
    ['look', 'eye', ctx.touch ? 'help.look' : 'help.lookMouse', ctx.touch ? 'thumbLook' : 'mouseLook']
  ];
  const panel = sheet(t('menu.help'), close,
    h('div', { class: 'guide' }, ...guide.map(([picture, glyph, key, control]) => h('section', null,
      h('div', { class: 'guidePic' },
        h('img', { src: `images/guide/${picture}.webp`, alt: '', width: 720, height: 405, decoding: 'async', draggable: false }),
        control ? pic(controlArt(control, caps), 'guideArt') : null),
      h('h3', { html: icon(glyph) }, h('span', null, t(key))),
      h('p', null, t(`${key}More`, names))))));
  panel.firstChild.classList.add('guideCard');
  return panel;
}

export function connectingScreen(ctx) {
  return h('div', { class: 'screen sheet' },
    h('div', { class: 'card center' },
      h('div', { class: 'spin', html: maskFace('gini') }),
      h('b', null, t('menu.connecting')),
      button('close', t('menu.cancel'), () => ctx.emit('leave'))));
}

const SPLASH = ['images/splash/night.webp', 'images/splash/yaka.webp'].map((src) => {
  const image = new Image();
  image.decoding = 'async';
  image.src = src;
  return image;
});
const TIPS = ['help.find', 'help.place', 'help.lamp', 'help.torch', 'help.throw', 'help.free', 'help.escape'];
const TIP_TIME = 9000;
const STAGES = { house: 'loading.house', models: 'loading.models', build: 'loading.build', ready: 'loading.build' };
const megabytes = (bytes) => (bytes / 1e6).toFixed(1);
let tipIndex = Math.floor(Math.random() * TIPS.length);

const splash = (image, name) => h('img', { class: name, src: image.src, alt: '', decoding: 'async', draggable: false });

export function loadingScreen(ctx, data) {
  const names = keyNames(ctx);
  const tip = h('p', { class: 'loadTip' });
  const node = h('div', { class: 'screen loading' },
    h('div', { class: 'art', 'aria-hidden': 'true' },
      splash(SPLASH[0], 'night'),
      splash(SPLASH[1], 'yaka'),
      h('div', { class: 'lampGlow' })),
    h('div', { class: 'loadRain', 'aria-hidden': 'true' }, h('div', { class: 'rain far' }), h('div', { class: 'rain near' })),
    h('div', { class: 'loadName' },
      h('h1', { class: 'logo' }, t('game.name').split(' ').map((word) => h('span', null, word))),
      h('p', { class: 'tagline' }, t('game.tagline'))),
    h('div', { class: 'loadFoot' },
      tip,
      h('div', { class: 'wick', role: 'progressbar', 'aria-label': t('menu.loading'), 'aria-valuemin': 0, 'aria-valuemax': 100 },
        h('i'), h('div', { class: 'wickHead' }, h('span', { class: 'flame' }))),
      h('div', { class: 'loadLine' }, h('b', { class: 'loadStage' }), h('span', { class: 'loadSize' }), h('b', { class: 'loadPercent' })),
      data.canSkip ? h('button', { class: 'btn loadSkip', type: 'button', onclick: () => ctx.emit('skipLoading') }, t('loading.skip')) : null));
  const showTip = () => {
    const key = TIPS[tipIndex % TIPS.length];
    tip.replaceChildren(h('b', null, t(key)), ' ', t(`${key}More`, names));
  };
  const turnTip = () => {
    if (!node.isConnected) return;
    tipIndex += 1;
    showTip();
    setTimeout(turnTip, TIP_TIME);
  };
  tipIndex += 1;
  showTip();
  setTimeout(turnTip, TIP_TIME);
  updateLoading(node, data);
  return node;
}

export function updateLoading(node, { progress = 0, stage, loaded, size, slow }) {
  const part = Math.min(1, Math.max(0, progress));
  const percent = Math.round(part * 100);
  const find = (name) => node.querySelector(`.${name}`);
  node.style.setProperty('--done', part);
  node.style.setProperty('--yaka', Math.min(1, Math.max(0, (part - 0.25) / 0.5)));
  node.classList.toggle('slow', Boolean(slow));
  find('loadStage').textContent = t(slow ? 'loading.slow' : STAGES[stage] ?? 'menu.loading');
  find('loadSize').textContent = stage === 'models' && size ? `${megabytes(loaded)} / ${megabytes(size)} MB` : '';
  find('loadPercent').textContent = `${percent}%`;
  find('wick').setAttribute('aria-valuenow', percent);
}

function campTag(ctx, player, canRemove) {
  const mark = player.isHost ? ['crown', t('lobby.host')] : player.isBot ? ['bot', t('lobby.bot')] : null;
  return h('div', { class: `campTag ${player.isMe ? 'me' : ''}`, 'data-id': player.id, title: t(`role.${player.role}`) },
    pic(portrait(player.role, player.look)),
    h('div', { class: 'campName' },
      mark ? h('span', { class: 'tag', title: mark[1], html: icon(mark[0]) }) : null,
      h('b', { 'aria-label': player.isMe ? `${player.name}, ${t('lobby.you')}` : undefined }, player.name),
      canRemove ? round('close', `${t('lobby.removeBot')}: ${player.name}`, () => ctx.emit('removeBot', { id: player.id }), 'kick') : null));
}

export function lobbyScreen(ctx, data) {
  const { players = [], isHost, min = 4, max = 8, seats: roleSeats = 1, code, link } = data;
  const me = players.find((player) => player.isMe);
  const people = players.filter((player) => !player.isMe && !player.isBot).map((player) => player.role);
  const taken = new Set(ROLES.filter((id) => people.filter((other) => other === id).length >= roleSeats));
  const ready = players.length >= min;
  const role = me?.role ?? ROLES[0];
  const wait = !ready ? t('lobby.waitPlayers') : isHost ? '' : t('lobby.waitHost');
  return h('div', { class: 'screen lobby' },
    h('div', { class: 'scene', html: backdrop() }),
    h('div', { class: 'campTags' }, ...players.map((player) => campTag(ctx, player, isHost && player.isBot))),
    h('div', { class: 'lobbyHead' },
      round('back', t('menu.back'), () => ctx.emit('leave')),
      code ? h('span', { class: 'codeText', 'aria-label': t('menu.code') }, code) : null,
      code ? button('share', t('lobby.share'), () => ctx.share(code, link)) : h('h2', null, t('menu.solo')),
      h('span', { class: 'space' }),
      h('span', { class: 'headCount', html: icon('people') }, h('b', null, `${players.length}/${max}`)),
      isHost && players.length < max
        ? h('button', { class: 'btn addBot', type: 'button', 'aria-label': t('lobby.addBot'), title: t('lobby.addBot'), onclick: () => ctx.emit('addBot'), html: icon('plus') + icon('bot') })
        : null,
      langButton()),
    h('div', { class: 'lobbyFoot' },
      h('div', { class: 'picker' },
        h('div', { class: 'roles', 'aria-label': t('lobby.pick') }, ...ROLES.map((id) => h('button', {
          type: 'button', disabled: taken.has(id), 'aria-pressed': String(id === role),
          'aria-label': taken.has(id) ? `${t(`role.${id}`)}, ${t('lobby.taken')}` : t(`role.${id}`),
          onclick: () => ctx.emit('pickRole', { role: id }), html: portrait(id)
        }))),
        h('div', { class: 'roleInfo' }, h('b', null, t(`role.${role}`)), h('span', null, t(`ability.${role}`)))),
      h('div', { class: 'lobbyGo' },
        wait ? h('span', { class: 'label' }, wait) : null,
        isHost ? button('door', t('menu.start'), () => ctx.emit('start'), 'primary start') : null)));
}

export function lobbyReady(node, data) {
  const start = node.querySelector('.start');
  if (start) start.disabled = (data.players?.length ?? 0) < (data.min ?? 4);
}

export function revealScreen(ctx, { isYaka, yakaType, role, look }) {
  const kind = isYaka ? yakaType : role;
  const label = isYaka ? `yaka.${kind}` : `role.${kind}`;
  const skill = isYaka ? `yakaAbility.${kind}` : `ability.${kind}`;
  return h('div', { class: `screen reveal ${isYaka ? 'isYaka' : ''}` },
    h('div', { class: 'art', html: isYaka ? maskFace(YAKA_MASK[yakaType]) : portrait(role, look) }),
    h('div', null,
      h('h1', null, t(isYaka ? 'reveal.yaka' : 'reveal.villager')),
      h('p', null, t(isYaka ? 'reveal.yakaGoal' : 'reveal.villagerGoal')),
      h('div', { class: 'kind', html: icon(kind) }, h('div', null, h('b', null, t(label)), h('span', null, t(skill))))));
}

const CAUGHT = new Set(['attic', 'firefly']);

export function resultScreen(ctx, { winner, reason, players = [], online }) {
  const yakaWon = winner === 'yaka';
  const yaka = players.find((player) => player.isYaka);
  const count = players.filter((player) => !player.isYaka && player.status === 'cellar').length;
  const why = reason === 'escaped' ? t(count === 1 ? 'result.escapedOne' : 'result.escaped', { count }) : reason ? t(`result.${reason}`) : '';
  return h('div', { class: `screen result ${yakaWon ? 'yakaWon' : ''}` },
    h('div', null, h('h1', null, t(yakaWon ? 'result.yaka' : 'result.villagers')), h('p', null, why)),
    h('div', { class: 'lineup' }, ...players.map((player) => {
      const out = !player.isYaka && (yakaWon ? player.status !== 'cellar' : CAUGHT.has(player.status));
      return h('div', { class: player.isYaka ? 'yaka' : out ? 'out' : '' },
        pic(player.isYaka ? maskFace(YAKA_MASK[player.yakaType]) : portrait(player.role, player.look)),
        h('span', null, player.name),
        player.isYaka && player.yakaType ? h('span', null, t(`yaka.${player.yakaType}`)) : null);
    })),
    h('div', { class: 'actions', 'aria-label': yaka ? t('result.yakaWas', { name: yaka.name }) : undefined },
      button('back', t(online ? 'result.leave' : 'result.menu'), () => ctx.emit('menu')),
      button('change', t('result.again'), () => ctx.emit('again'), 'primary')));
}

export function messagePanel(ctx, key, params, close) {
  return sheet(t('error.title'), null,
    h('p', { style: 'margin:0;font-size:17px' }, t(key, params)),
    button('check', t('menu.ok'), close, 'primary'));
}

export function pausePanel(ctx, close) {
  return sheet(t('pause.title'), null,
    h('div', { class: 'stack' },
      button('run', t('pause.resume'), close, 'primary'),
      h('div', { class: 'pair' },
        button('settings', t('menu.settings'), () => ctx.open('settings')),
        button('help', t('menu.help'), () => ctx.open('help'))),
      button('back', t('pause.leave'), () => ctx.emit('leave'), 'danger')));
}
