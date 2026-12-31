import { RATE } from './synth.js';
import { renderJob } from './render.js';

const PAUSE = 30;

export function createBank(context) {
  const buffers = new Map();
  const asked = new Map();
  const queue = [];
  let worker = null;
  let running = false;

  function store(key, samples) {
    const buffer = context.createBuffer(1, samples.length, RATE);
    buffer.copyToChannel(samples, 0);
    buffers.set(key, buffer);
    asked.get(key)?.forEach((done) => done(buffer));
    asked.delete(key);
  }

  function work() {
    const job = queue.shift();
    if (!job) {
      running = false;
      return;
    }
    running = true;
    if (worker) {
      worker.postMessage(job);
      return;
    }
    if (!buffers.has(job.key)) store(job.key, renderJob(job));
    setTimeout(work, PAUSE);
  }

  function dropWorker(event) {
    event?.preventDefault?.();
    worker?.terminate();
    worker = null;
    for (const key of asked.keys()) {
      if (!queue.some((job) => job.key === key)) queue.unshift(toJob(key));
    }
    work();
  }

  const toJob = (key) => {
    const [kind, name, variant] = key.split(':');
    return { key, kind, name, variant: Number(variant) };
  };

  try {
    worker = new Worker(new URL('worker.js', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }) => {
      store(data.key, data.samples);
      work();
    };
    worker.onerror = dropWorker;
  } catch {
    worker = null;
  }

  function ask(kind, name, variant, done) {
    const key = `${kind}:${name}:${variant}`;
    const ready = buffers.get(key);
    if (ready) {
      done?.(ready);
      return ready;
    }
    if (asked.has(key)) {
      if (done) asked.get(key).push(done);
      return null;
    }
    asked.set(key, done ? [done] : []);
    queue.push(toJob(key));
    if (!running) work();
    return null;
  }

  return { ask };
}
