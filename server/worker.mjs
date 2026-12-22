// Cloudflare Worker for production. Deploy with `npx wrangler deploy` after
// `npx wrangler secret put ANTHROPIC_API_KEY`. Set ALLOWED_ORIGIN in
// wrangler.toml to the URL where the app is hosted, then point
// Profile → Coach server at https://<worker>.workers.dev/api/coach.

import { coach, validatePayload } from './coach.mjs';

function cors(env, req) {
  const origin = req.headers.get('origin') || '';
  const allowed = (env.ALLOWED_ORIGIN || '').split(',').map(s => s.trim()).filter(Boolean);
  return {
    'access-control-allow-origin': allowed.includes(origin) ? origin : (allowed[0] || ''),
    'access-control-allow-methods': 'GET, POST, OPTIONS',
    'access-control-allow-headers': 'content-type',
    'vary': 'origin'
  };
}

const json = (body, status, headers) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...headers } });

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const h = cors(env, req);
    if (url.pathname !== '/api/coach') return json({ error: 'Not found' }, 404, h);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: h });
    if (req.method === 'GET') return json({ ok: !!env.ANTHROPIC_API_KEY }, env.ANTHROPIC_API_KEY ? 200 : 503, h);
    if (req.method !== 'POST') return json({ error: 'POST only' }, 405, h);

    const raw = await req.text();
    if (raw.length > 40000) return json({ error: 'Too large' }, 413, h);
    let payload;
    try { payload = JSON.parse(raw); } catch (e) { return json({ error: 'Bad JSON' }, 400, h); }
    const bad = validatePayload(payload);
    if (bad) return json({ error: bad }, 400, h);

    try {
      return json(await coach(payload, env.ANTHROPIC_API_KEY), 200, h);
    } catch (e) {
      return json({ error: 'Coach unavailable' }, 502, h);
    }
  }
};
