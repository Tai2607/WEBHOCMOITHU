import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { apiBaseUrl, runtimeConfigJs } from './env.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'dist');
const base = apiBaseUrl(root);
if (!base) {
  console.error('VITE_API_BASE_URL is required for a production build (e.g. https://api.example.com/api).');
  process.exit(1);
}
if (/^http:\/\/(?!localhost|127\.0\.0\.1)/i.test(base)) console.warn('WARNING: VITE_API_BASE_URL is not HTTPS — login cookies will not be secure.');

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
fs.copyFileSync(path.join(root, 'index.html'), path.join(out, 'index.html'));
fs.cpSync(path.join(root, 'assets'), path.join(out, 'assets'), { recursive: true });
fs.writeFileSync(path.join(out, 'assets', 'js', 'runtime-config.js'), runtimeConfigJs(base));
console.log(`Built frontend -> ${out}\nAPI base: ${base}`);
