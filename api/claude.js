// Shared access for testers: the Claude key lives in Vercel environment variables,
// requests are let through only with the access code from NABRO_CODE.
const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'content-type, x-nabro-code',
  'access-control-allow-methods': 'POST, OPTIONS',
  'access-control-max-age': '86400',
};
const MODELS = new Set(['claude-sonnet-5-6', 'claude-opus-5-6', 'claude-fable-5-2', 'claude-haiku-5-5']);

const fail = (status, message) =>
  new Response(JSON.stringify({ type: 'error', error: { type: 'nabro_error', message } }), {
    status,
    headers: { ...CORS, 'content-type': 'application/json', 'cache-control': 'no-store' },
  });

const same = (a, b) => {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
};
// NABRO_CODE holds one code or several separated by commas. Codes shorter than 6 characters are ignored.
const codes = () => (process.env.NABRO_CODE || '').split(',').map((s) => s.trim()).filter((s) => s.length >= 6);
const codeOk = (request) => {
  const got = (request.headers.get('x-nabro-code') || '').trim();
  return !!got && codes().some((w) => same(w, got));
};

export const config = { maxDuration: 300 };

export default {
  async fetch(request) {
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    if (request.method !== 'POST') return fail(405, 'nabro: POST only');
    if (!process.env.ANTHROPIC_API_KEY || !codes().length) return fail(503, 'nabro: not configured');
    if (!codeOk(request)) return fail(401, 'nabro: bad code');
    let body;
    try { body = await request.json(); } catch { return fail(400, 'nabro: bad json'); }
    if (!body || !Array.isArray(body.messages) || !MODELS.has(body.model)) return fail(400, 'nabro: model not allowed');
    body.max_tokens = Math.min(Math.max(1, +body.max_tokens || 1024), 32000);
    const ws = process.env.ANTHROPIC_WORKSPACE_ID;
    let up;
    try {
      up = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-api-key': process.env.ANTHROPIC_API_KEY,
          'anthropic-version': '2023-06-01',
          ...(ws ? { 'anthropic-workspace-id': ws } : {}),
        },
        body: JSON.stringify(body),
      });
    } catch { return fail(502, 'nabro: upstream unreachable'); }
    // The body is passed through as is, so streamed page builds keep streaming.
    return new Response(up.body, {
      status: up.status,
      headers: { ...CORS, 'content-type': up.headers.get('content-type') || 'application/json', 'cache-control': 'no-store' },
    });
  },
};
