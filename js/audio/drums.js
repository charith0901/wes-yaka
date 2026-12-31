const VARIANTS = 3;
const AHEAD = 0.28;
const TICK = 70;
const STROKES = ['dhom', 'nang', 'thath', 'dith', 'gejji'];
const NAMES = { D: 'dhom', n: 'nang', t: 'thath', d: 'dith' };

const BARS = [
  ['D......n......', 'D......d..n...'],
  ['D..t.n.D..d.n.', 'D..t.n.D.dn.t.', 'D..d.n.D..t.nt'],
  ['D.tn.t.D.dnt.n', 'Dt.n.tnD.d.ntn', 'D.tnt.nDd.ntnt'],
  ['DtnDt.nDtdntnt', 'DtntDtnDdtnDtn', 'Dtn.DtnDtntntn'],
  ['DtnDtnDtnDtntn', 'DDtnDtnDDtnDtn', 'DtntntDtntntDD']
];
const FILLS = ['D.....ntntntnt', 'DtDtDtDtntntnt'];

const lerp = (from, to, mix) => from + (to - from) * mix;

export function createDrums(context, output, bank) {
  const main = context.createGain();
  const left = context.createStereoPanner();
  const right = context.createStereoPanner();
  left.pan.value = -0.3;
  right.pan.value = 0.38;
  left.connect(main);
  right.connect(main);
  main.gain.value = 0;
  main.connect(output);

  let intensity = 0;
  let next = 0;
  let step = 0;
  let bar = 0;
  let pattern = '';
  let force = 0;
  let timer = null;

  const sound = (name, variant) => bank.ask('stroke', name, variant);

  function hit(name, time, gain, rate, target) {
    const buffer = sound(name, Math.floor(Math.random() * VARIANTS)) ?? sound(name, 0);
    if (!buffer) return;
    const source = context.createBufferSource();
    const level = context.createGain();
    source.buffer = buffer;
    source.playbackRate.value = rate * (0.99 + Math.random() * 0.02);
    level.gain.value = gain * (0.85 + Math.random() * 0.15);
    source.connect(level).connect(target);
    source.start(time);
  }

  function startBar() {
    force = intensity;
    const tier = Math.min(BARS.length - 1, Math.floor(force * BARS.length));
    const choices = BARS[tier];
    const last = bar % 4 === 3 && tier > 0;
    pattern = last ? FILLS[tier > 2 ? 1 : 0] : choices[bar % 4 === 2 ? choices.length - 1 : Math.floor(Math.random() * choices.length)];
    main.gain.setTargetAtTime(lerp(0.32, 0.85, force), context.currentTime, 0.4);
    bar += 1;
  }

  function schedule() {
    if (intensity <= 0.02 && step === 0) {
      main.gain.setTargetAtTime(0, context.currentTime, 0.5);
      next = 0;
      return;
    }
    if (next < context.currentTime) next = context.currentTime + 0.08;
    while (next < context.currentTime + AHEAD) {
      if (step === 0) startBar();
      const pulse = lerp(0.27, 0.118, force ** 1.2);
      const accent = step === 0 || step === 7;
      const name = NAMES[pattern[step]];
      if (name) hit(name, next, accent ? 1 : 0.62, 1, left);
      if (force > 0.55 && accent) hit('dhom', next + 0.012, 0.75, 0.84, right);
      if (force > 0.6 && step % 7 === 3) hit('dith', next, 0.6, 1.22, right);
      if (force > 0.78 && step % 2 === 1) hit('thath', next + pulse / 2, 0.34, 1.25, right);
      if (force > 0.45 && (step === 0 || step === 3 || step === 7 || step === 10)) hit('gejji', next, 0.16 + force * 0.14, 1, right);
      next += pulse * (accent ? 1.02 : 1);
      step = (step + 1) % 14;
      if (step === 0 && intensity <= 0.02) break;
    }
  }

  return {
    warm() {
      STROKES.forEach((name) => {
        for (let variant = 0; variant < VARIANTS; variant += 1) sound(name, variant);
      });
    },
    start() {
      if (!timer) timer = setInterval(schedule, TICK);
    },
    stop() {
      clearInterval(timer);
      timer = null;
      step = 0;
    },
    setIntensity(value) {
      intensity = Math.min(1, Math.max(0, value || 0));
    }
  };
}
