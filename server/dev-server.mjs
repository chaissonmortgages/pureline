// Local dev server: serves the Pureline app and the /api/coach endpoint.
//   ANTHROPIC_API_KEY=sk-... node dev-server.mjs
// (or put ANTHROPIC_API_KEY=... in server/.env). Without a key the app still
// works and falls back to its on-device coach.
//
// To test on your phone over Wi-Fi, open http://<this-PC's-LAN-IP>:8422.
// Note: phones only allow camera/recording on https or localhost. File
// upload/recording via the file picker works over plain http.

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { coach, validatePayload } from './coach.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(here, '..');
const PORT = Number(process.env.PORT || 8422);

// minimal .env loader
try {
  for (const line of fs.readFileSync(path.join(here, '.env'), 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
} catch (e) { /* no .env */ }

const KEY = process.env.ANTHROPIC_API_KEY;

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png'
};

function send(res, status, body, type = 'application/json') {
  res.writeHead(status, { 'content-type': type, 'cache-control': 'no-store' });
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');

  if (url.pathname === '/api/coach') {
    if (req.method === 'GET') return KEY ? send(res, 200, { ok: true }) : send(res, 503, { ok: false, error: 'No ANTHROPIC_API_KEY set' });
    if (req.method !== 'POST') return send(res, 405, { error: 'POST only' });
    if (!KEY) return send(res, 503, { error: 'No ANTHROPIC_API_KEY set' });
    let raw = '';
    for await (const chunk of req) { raw += chunk; if (raw.length > 40000) return send(res, 413, { error: 'Too large' }); }
    try {
      const payload = JSON.parse(raw);
      const bad = validatePayload(payload);
      if (bad) return send(res, 400, { error: bad });
      const t0 = Date.now();
      const out = await coach(payload, KEY);
      console.log(`coach ok in ${Date.now() - t0}ms`);
      return send(res, 200, out);
    } catch (e) {
      console.error('coach error:', e.message);
      return send(res, 502, { error: 'Coach unavailable' });
    }
  }

  // static files
  let p = decodeURIComponent(url.pathname);
  if (p.endsWith('/')) p += 'index.html';
  const file = path.normalize(path.join(ROOT, p));
  if (!file.startsWith(ROOT) || file.includes(`${path.sep}server${path.sep}`)) return send(res, 404, 'Not found', 'text/plain');
  fs.readFile(file, (err, data) => {
    if (err) return send(res, 404, 'Not found', 'text/plain');
    send(res, 200, data, TYPES[path.extname(file)] || 'application/octet-stream');
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Pureline running at http://localhost:${PORT}`);
  console.log(KEY ? 'AI coach: Claude connected' : 'AI coach: no ANTHROPIC_API_KEY, so the app will use its on-device coach');
});
