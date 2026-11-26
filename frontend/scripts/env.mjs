import fs from 'node:fs';
import path from 'node:path';

/** Reads VITE_API_BASE_URL from the process env, falling back to frontend/.env. Never reads secrets: only this one public value. */
export function apiBaseUrl(root) {
  let v = process.env.VITE_API_BASE_URL;
  if (!v) {
    try {
      const m = /^\s*VITE_API_BASE_URL\s*=\s*(.*)\s*$/m.exec(fs.readFileSync(path.join(root, '.env'), 'utf8'));
      if (m) v = m[1].replace(/^['"]|['"]$/g, '');
    } catch { /* no .env */ }
  }
  v = (v || '').trim().replace(/\/+$/, '');
  if (v && !/^https?:\/\/[^\s]+$/i.test(v)) throw new Error(`VITE_API_BASE_URL must start with http:// or https:// (got "${v}")`);
  return v;
}

export const runtimeConfigJs = (base) =>
  `/* Sinh tự động từ VITE_API_BASE_URL — không chứa bí mật. */\nwindow.IA_API_BASE = ${JSON.stringify(base)};\n`;
