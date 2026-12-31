export const STEPS = [
  { level: 'high', ratio: 1.6 },
  { level: 'high', ratio: 1.3 },
  { level: 'medium', ratio: 1.15 },
  { level: 'medium', ratio: 0.95 },
  { level: 'low', ratio: 0.85 },
  { level: 'low', ratio: 0.65 },
];

export function guessStep() {
  const phone = globalThis.matchMedia?.('(pointer: coarse)').matches ?? false;
  const cores = navigator.hardwareConcurrency ?? 4;
  const memory = navigator.deviceMemory ?? 4;
  if (!phone) return cores >= 4 ? 0 : 2;
  if (cores >= 8 && memory >= 6) return 1;
  return cores >= 6 && memory >= 4 ? 2 : 4;
}

export function createQualityScaler({ renderer, onLevel = () => {}, start = guessStep() }) {
  let step = start;
  let elapsed = 0;
  let frames = 0;
  let steady = 0;
  let patience = 10;
  let settle = 2;
  let trial = null;
  let hold = 0;
  let holdLength = 45;

  function apply(next) {
    const changed = STEPS[next].level !== STEPS[step].level;
    step = next;
    renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio || 1, STEPS[step].ratio));
    if (changed) onLevel(STEPS[step].level);
    settle = 1.5;
    elapsed = 0;
    frames = 0;
    steady = 0;
  }

  renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio || 1, STEPS[step].ratio));

  function judge(rate) {
    if (trial) {
      const helped = rate > trial.rate * 1.06;
      const wasted = helped ? 0 : trial.wasted + 1;
      const from = trial.from;
      trial = null;
      if (wasted >= 2) {
        hold = holdLength;
        holdLength = Math.min(600, holdLength * 4);
        apply(from);
        return;
      }
      if (rate < 50 && step < STEPS.length - 1) {
        trial = { rate, wasted, from: wasted ? from : step };
        apply(step + 1);
        return;
      }
    }
    if (rate < 50 && hold <= 0 && step < STEPS.length - 1) {
      trial = { rate, wasted: 0, from: step };
      patience = Math.min(80, patience * 2);
      apply(step + 1);
      return;
    }
    steady = rate > 57 ? steady + 2 : 0;
    if (steady >= patience && step > 0) apply(step - 1);
  }

  return {
    get level() {
      return STEPS[step].level;
    },
    get step() {
      return step;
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
      const rate = frames / elapsed;
      elapsed = 0;
      frames = 0;
      judge(rate);
    },
  };
}
