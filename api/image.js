// Shared access for testers to image generation: the OpenAI key lives in Vercel environment variables.
const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'content-type, x-nabro-code',
  'access-control-allow-methods': 'POST, OPTIONS',
  'access-control-max-age': '86400',
};
const SIZES = new Set(['1024x1024', '1536x1024', '1024x1536']);

const fail = (status, message) =>
  new Response(JSON.stringify({ error: { type: 'nabro_error', message } }), {
    status,
    headers: { ...CORS, 'content-type': 'application/json', 'cache-control': 'no-store' },
  });

const same = (a, b) => {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
};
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
    if (!process.env.OPENAI_API_KEY || !codes().length) return fail(503, 'nabro: not configured');
    if (!codeOk(request)) return fail(401, 'nabro: bad code');
    let b;
    try { b = await request.json(); } catch { return fail(400, 'nabro: bad json'); }
    const model = String(b?.model || ''), prompt = String(b?.prompt || '').slice(0, 4000);
    if (!/^gpt-image[\w.-]*$/.test(model) || !prompt) return fail(400, 'nabro: model not allowed');
    let up;
    try {
      up = await fetch('https://api.openai.com/v1/images/generations', {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: 'Bearer ' + process.env.OPENAI_API_KEY },
        body: JSON.stringify({ model, prompt, n: 1, size: SIZES.has(b.size) ? b.size : '1024x1024' }),
      });
    } catch { return fail(502, 'nabro: upstream unreachable'); }
    return new Response(up.body, {
      status: up.status,
      headers: { ...CORS, 'content-type': up.headers.get('content-type') || 'application/json', 'cache-control': 'no-store' },
    });
  },
};
