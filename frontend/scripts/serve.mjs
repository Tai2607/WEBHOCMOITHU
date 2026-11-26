import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { apiBaseUrl, runtimeConfigJs } from './env.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = process.argv.includes('--dist') ? path.join(root, 'dist') : root;
const port = Number(process.env.PORT || 5173);

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon', '.json': 'application/json', '.woff2': 'font/woff2'
};

http.createServer((req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost');
  let rel = decodeURIComponent(url.pathname);
  if (rel === '/') rel = '/index.html';
  if (rel === '/assets/js/runtime-config.js') {
    res.writeHead(200, { 'Content-Type': MIME['.js'], 'Cache-Control': 'no-store' });
    return res.end(runtimeConfigJs(apiBaseUrl(root)));
  }
  const file = path.normalize(path.join(dir, rel));
  if (!file.startsWith(dir + path.sep) && file !== dir) { res.writeHead(403); return res.end('Forbidden'); }
  if (/(^|[\\/])(\.env|node_modules|scripts|package\.json)/.test(path.relative(dir, file))) { res.writeHead(404); return res.end('Not found'); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(data);
  });
}).listen(port, () => {
  const base = apiBaseUrl(root);
  console.log(`IMMORTAL ACADEMY frontend: http://localhost:${port}  (API: ${base || 'auto: http://localhost:4000/api'})`);
});
