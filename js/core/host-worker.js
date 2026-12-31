import { Runner } from './runner.js';

export const live = new Runner({
  onStarted: (players) => self.postMessage({ type: 'started', players }),
  onViews: (views) => self.postMessage({ type: 'views', views }),
});

self.addEventListener('message', ({ data }) => {
  if (data.type === 'start') live.start(data.players);
  else if (data.type === 'stop') live.stop();
  else if (data.type === 'input') live.input(data.id, data.data);
  else if (data.type === 'command') live.command(data.id, data.message);
  else if (data.type === 'leave') live.leave(data.id);
});
