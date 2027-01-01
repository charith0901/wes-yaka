const PHONE_STEPS = [
  { level: 'high', ratio: 1.6, fps: 60 },
  { level: 'high', ratio: 1.3, fps: 60 },
  { level: 'medium', ratio: 1.15, fps: 60 },
  { level: 'medium', ratio: 0.95, fps: 60 },
  { level: 'low', ratio: 0.85, fps: 60 },
  { level: 'low', ratio: 0.65, fps: 60 },
];

const DESKTOP_STEPS = [
  { level: 'high', ratio: 1.6, fps: 60 },
  { level: 'high', ratio: 1.6, fps: 30 },
  { level: 'high', ratio: 1.3, fps: 30 },
  { level: 'medium', ratio: 1.15, fps: 30 },
  { level: 'medium', ratio: 0.95, fps: 30 },
  { level: 'low', ratio: 0.85, fps: 30 },
  { level: 'low', ratio: 0.65, fps: 30 },
];

const FIXED = { high: [PHONE_STEPS[0]], low: [PHONE_STEPS[4]] };
const SAMPLES = 90;
const WEAK = 0.83;
const DESKTOP_WEAK = 0.93;
const STEADY = 0.95;

export const isPhone = () => globalThis.matchMedia?.('(pointer: coarse)').matches ?? false;

function plan(setting) {
  if (FIXED[setting]) return { steps: FIXED[setting], start: 0 };
  const cores = navigator.hardwareConcurrency ?? 4;
  const memory = navigator.deviceMemory ?? 4;
  if (!isPhone()) return { steps: DESKTOP_STEPS, start: cores >= 4 ? 0 : 3 };
  if (cores >= 8 && memory >= 6) return { steps: PHONE_STEPS, start: 1 };
  return { steps: PHONE_STEPS, start: cores >= 6 && memory >= 4 ? 2 : 4 };
}

export function createFramePacer() {
  const gaps = [];
  let refresh = 1000 / 60;
  let seen = null;
  let drawn = -Infinity;

  const every = (fps) => Math.max(1, Math.floor(1000 / refresh / fps + 0.25));

  return {
    rate: (fps) => 1000 / refresh / every(fps),
    due(stamp, fps) {
      if (seen !== null && stamp > seen) gaps.push(stamp - seen);
      seen = stamp;
      if (gaps.length >= SAMPLES) {
        gaps.sort((a, b) => a - b);
        refresh = Math.min(refresh, Math.max(1000 / 360, gaps[Math.floor(SAMPLES / 10)]));
        gaps.length = 0;
      }
      if (stamp - drawn < (every(fps) - 0.5) * refresh) return false;
      drawn = stamp;
      return true;
    },
  };
}

export function createQualityScaler({ renderer, pacer, setting = 'auto', onLevel = () => {} }) {
  const { steps, start } = plan(setting);
  const desktop = steps === DESKTOP_STEPS;
  const longest = desktop ? 320 : 80;
  const patienceForDips = desktop ? 3 : 1;
  let step = start;
  let elapsed = 0;
  let frames = 0;
  let steady = 0;
  let dips = 0;
  let patience = 10;
  let settle = 2;
  let trial = null;
  let hold = 0;
  let holdLength = 45;

  const ratioOf = ({ ratio }) => Math.min(globalThis.devicePixelRatio || 1, ratio);
  const same = (a, b) => a.level === b.level && ratioOf(a) === ratioOf(b) && pacer.rate(a.fps) === pacer.rate(b.fps);

  function neighbour(direction) {
    let next = step + direction;
    while (steps[next] && same(steps[next], steps[step])) next += direction;
    return steps[next] ? next : null;
  }

  function apply(next) {
    const changed = steps[next].level !== steps[step].level;
    const resized = ratioOf(steps[next]) !== ratioOf(steps[step]);
    step = next;
    if (resized) renderer.setPixelRatio(ratioOf(steps[step]));
    if (changed) onLevel(steps[step].level);
    settle = 1.5;
    elapsed = 0;
    frames = 0;
    steady = 0;
    dips = 0;
  }

  renderer.setPixelRatio(ratioOf(steps[step]));

  function judge(share) {
    const lower = neighbour(1);
    const slower = desktop && lower !== null && steps[lower].fps < steps[step].fps;
    const weak = slower ? DESKTOP_WEAK : WEAK;
    dips = share < weak ? dips + 1 : 0;
    if (trial) {
      const helped = share > trial.share * 1.06;
      const wasted = helped ? 0 : trial.wasted + 1;
      const { from } = trial;
      trial = null;
      if (wasted >= 2) {
        hold = holdLength;
        holdLength = Math.min(600, holdLength * 4);
        apply(from);
        return;
      }
      if (share < weak && lower !== null && !desktop) {
        trial = { share, wasted, from: wasted ? from : step };
        apply(lower);
        return;
      }
    }
    if (dips >= (slower ? 1 : patienceForDips) && hold <= 0 && lower !== null) {
      trial = { share, wasted: 0, from: step };
      patience = Math.min(longest, patience * 2);
      apply(lower);
      return;
    }
    steady = share > STEADY ? steady + 2 : 0;
    const higher = neighbour(-1);
    if (steady >= patience && higher !== null) apply(higher);
  }

  return {
    get level() {
      return steps[step].level;
    },
    get step() {
      return step;
    },
    get fps() {
      return steps[step].fps;
    },
    tick(dt) {
      if (dt > 0.5 || globalThis.document?.hidden) {
        settle = 1;
        return;
      }
      hold -= dt;
      if (settle > 0) {
        settle -= dt;
        return;
      }
      elapsed += dt;
      frames++;
      if (elapsed < 2) return;
      const share = frames / elapsed / Math.min(60, pacer.rate(steps[step].fps));
      elapsed = 0;
      frames = 0;
      judge(share);
    },
  };
}
