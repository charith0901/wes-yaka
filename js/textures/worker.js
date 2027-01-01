import { bake, PICTURES } from './recipes.js';

for (const name of PICTURES) {
  const pictures = bake(name);
  self.postMessage({ name, pictures }, Object.values(pictures).map(({ data }) => data.buffer));
}
self.close();
