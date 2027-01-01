// Run `node tools/pack.mjs` after every change, before committing.
// It packs new models/<kind>.glb files, writes their sizes to js/characters/model.js and lists the files for offline play in sw.js.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

process.chdir(new URL('..', import.meta.url).pathname);

const rewrite = (file, change) => writeFileSync(file, change(readFileSync(file, 'utf8')));
const sha1 = (data) => createHash('sha1').update(data).digest('hex');

for (const name of readdirSync('models').filter((file) => file.endsWith('.glb'))) {
  writeFileSync(`models/${name}.gz`, gzipSync(readFileSync(`models/${name}`), { level: 9 }));
  rmSync(`models/${name}`);
}
rewrite('js/characters/model.js', (source) => readdirSync('models').reduce((text, name) => {
  const data = readFileSync(`models/${name}`);
  const kind = name.split('.')[0];
  const line = new RegExp(`^  ${kind}: \\[.*\\],$`, 'm');
  if (!line.test(text)) throw new Error(`${kind} is not in FILES in js/characters/model.js`);
  return text.replace(line, `  ${kind}: [${data.length}, '${sha1(data).slice(0, 8)}'],`);
}, source));

// The models are left out: model.js keeps them in a cache of their own, and listing them here would download them twice.
const notPlayed = /^(sw\.js|tools\/|server\/|models\/|\.)|\.(md|txt)$|preview\.jpg$/;
const files = execFileSync('git', ['ls-files', '-co', '--exclude-standard', '-z'], { encoding: 'utf8' })
  .split('\0')
  .filter((file) => file && existsSync(file) && !notPlayed.test(file))
  .sort();
const version = createHash('sha1');
for (const file of files) version.update(file).update(readFileSync(file));
rewrite('sw.js', (source) => source
  .replace(/wes-yaka-[0-9a-f]{10}/, `wes-yaka-${version.digest('hex').slice(0, 10)}`)
  .replace(/const FILES = \[[^\]]*\];/, `const FILES = [\n${['', ...files].map((file) => `  './${file}',\n`).join('')}];`));
console.log(`${files.length} files for offline play`);
