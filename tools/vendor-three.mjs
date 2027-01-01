// Rebuilds vendor/three.min.js: `node tools/vendor-three.mjs 0.188.0`. Same library, one file, without comments and spaces.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const [version] = process.argv.slice(2);
if (!version) throw new Error('Name a version, such as 0.188.0');
const out = new URL('../vendor/three.min.js', import.meta.url).pathname;
const folder = mkdtempSync(join(tmpdir(), 'three-'));
const run = (command, ...args) => execFileSync(command, args, { cwd: folder, stdio: 'inherit' });
writeFileSync(join(folder, 'package.json'), '{}');
run('npm', 'install', '--silent', `three@${version}`, 'esbuild@0.28.2');
run('npx', 'esbuild', 'node_modules/three/build/three.module.js', '--bundle', '--minify', '--format=esm', '--target=es2022', '--legal-comments=inline', `--outfile=${out}`);
