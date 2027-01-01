const beat = (t, rate) => Math.sin(t * rate);

export const GESTURES = {
  warm(t, set) {
    const rub = 0.1 * beat(t, 9) * Math.max(0, beat(t, 0.9));
    set('armL', -0.78 + rub, 0, -0.1);
    set('armR', -0.78 - rub, 0, 0.1);
    set('foreL', -0.72, 0, -0.1);
    set('foreR', -0.72, 0, 0.1);
    set('handL', -0.35, 0, 0);
    set('handR', -0.35, 0, 0);
    set('spine', 0.12, 0, 0);
    set('head', 0.2, 0.12 * beat(t, 0.8), 0);
  },
  squat(t, set) {
    set('crouch', 0.85, 0, 0);
    set('spine', 0.28, 0, 0);
    set('armL', -1.05 + 0.05 * beat(t, 2), 0, -0.05);
    set('armR', -1.05 - 0.05 * beat(t, 2), 0, 0.05);
    set('foreL', -0.45, 0, -0.1);
    set('foreR', -0.45, 0, 0.1);
    set('head', -0.15, 0.3 * beat(t, 0.9), 0);
  },
  wave(t, set) {
    set('armR', -2.55, 0, -0.5);
    set('foreR', -0.35, 0, 0.42 * beat(t, 9));
    set('head', -0.08, 0, 0.1);
    set('chest', 0, 0, 0.05 * beat(t, 4.5));
  },
  talk(t, set) {
    const left = Math.max(0, beat(t, 2.3));
    const right = Math.max(0, beat(t, 3.1 + 0.4));
    set('armL', -0.35 - 0.35 * left, 0, 0.22);
    set('foreL', -1.25 + 0.3 * beat(t, 4.6), 0, -0.15 + 0.4 * left);
    set('armR', -0.35 - 0.45 * right, 0, -0.22);
    set('foreR', -1.25 + 0.3 * beat(t, 5.2), 0, 0.15 - 0.4 * right);
    set('head', 0.08 * beat(t, 5), 0.1 * beat(t, 1.7), 0.06 * beat(t, 2.1));
    set('jaw', 0.08 + 0.08 * beat(t, 13), 0, 0);
  },
  listen(t, set) {
    set('head', 0.05 + 0.1 * Math.max(0, beat(t, 4)), 0, 0.1);
    set('armL', -0.35, 0, -0.1);
    set('armR', -0.35, 0, 0.1);
    set('foreL', -1.5, 0, -0.7);
    set('foreR', -1.35, 0, 0.7);
  },
  laugh(t, set) {
    const shake = 0.05 * beat(t, 17);
    set('spine', -0.16 + 0.24 * Math.max(0, beat(t, 1.6)), 0, 0);
    set('chest', shake, 0, 0);
    set('head', -0.28 + shake, 0, 0);
    set('jaw', 0.28, 0, 0);
    set('armL', -0.4, 0, 0.05);
    set('armR', -0.4, 0, -0.05);
    set('foreL', -1.45 + shake, 0, -0.75);
    set('foreR', -1.45 - shake, 0, 0.75);
  },
  dance(t, set) {
    const step = beat(t, 5.4);
    const lift = Math.abs(beat(t, 5.4));
    set('crouch', 0.18 + 0.2 * (1 - lift), 0, 0);
    set('hips', 0, 0.28 * step, 0.07 * step);
    set('chest', 0, -0.3 * step, -0.06 * step);
    set('head', -0.05, 0.3 * step, 0.12 * step);
    set('armL', -0.7 - 0.9 * Math.max(0, step), 0, 1.0);
    set('armR', -0.7 - 0.9 * Math.max(0, -step), 0, -1.0);
    set('foreL', -1.15, 0, -0.35);
    set('foreR', -1.15, 0, 0.35);
    set('legL', -0.75 * Math.max(0, step), 0, 0.12);
    set('shinL', 1.05 * Math.max(0, step), 0, 0);
    set('legR', -0.75 * Math.max(0, -step), 0, -0.12);
    set('shinR', 1.05 * Math.max(0, -step), 0, 0);
  },
  clap(t, set) {
    const open = 0.5 + 0.5 * beat(t, 11);
    set('armL', -0.85, 0, 0.05 + 0.2 * open);
    set('armR', -0.85, 0, -0.05 - 0.2 * open);
    set('foreL', -0.85, 0, -0.5 + 0.25 * open);
    set('foreR', -0.85, 0, 0.5 - 0.25 * open);
    set('head', -0.05, 0, 0.08 * beat(t, 5.5));
  },
  stretch(t, set) {
    const reach = 0.5 - 0.5 * Math.cos(Math.min(t, 3) * 2.1);
    set('armL', -0.2 - 2.6 * reach, 0, 0.3);
    set('armR', -0.2 - 2.6 * reach, 0, -0.3);
    set('foreL', -0.5 * reach, 0, 0);
    set('foreR', -0.5 * reach, 0, 0);
    set('spine', -0.16 * reach, 0, 0);
    set('head', -0.3 * reach, 0, 0);
    set('jaw', 0.3 * reach, 0, 0);
  },
  peer(t, set) {
    const turn = beat(t, 1.1);
    set('armR', -1.75, 0, -0.35);
    set('foreR', -1.95, 0, 0.55);
    set('chest', 0.06, 0.45 * turn, 0);
    set('head', 0.02, 0.5 * turn, 0);
  },
  shiver(t, set) {
    const shake = 0.035 * beat(t, 41);
    set('armL', -0.62, 0, -0.16);
    set('armR', -0.62, 0, 0.16);
    set('foreL', -1.75 + shake, 0, -0.75);
    set('foreR', -1.75 - shake, 0, 0.75);
    set('spine', 0.14, shake, 0);
    set('head', 0.12, shake, shake);
  },
};
