import { renderJob } from './render.js';

self.onmessage = ({ data }) => {
  const samples = renderJob(data);
  self.postMessage({ key: data.key, samples }, [samples.buffer]);
};
