// Voice for browsers without a speech service of their own: one recorded phrase in, text out. The OpenAI key lives in Vercel environment variables.
const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'content-type, x-nabro-code',
  'access-control-allow-methods': 'POST, OPTIONS',
  'access-control-max-age': '86400',
};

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

export const config = { maxDuration: 60 };

const TYPES = { 'audio/webm': 'webm', 'audio/mp4': 'mp4', 'audio/ogg': 'ogg' };

export default {
  async fetch(request) {
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    if (request.method !== 'POST') return fail(405, 'nabro: POST only');
    if (!process.env.OPENAI_API_KEY || !codes().length) return fail(503, 'nabro: not configured');
    if (!codeOk(request)) return fail(401, 'nabro: bad code');
    const type = (request.headers.get('content-type') || '').split(';')[0].trim(), ext = TYPES[type];
    const audio = ext ? await request.arrayBuffer() : null;
    // The editor sends an empty body to ask whether voice is switched on.
    if (!audio?.byteLength || audio.byteLength > 4e6) return fail(400, 'nabro: no audio');
    const lang = new URL(request.url).searchParams.get('lang') || '';
    const form = new FormData();
    form.append('model', 'gpt-transcribe');
    if (/^[a-z]{2}$/.test(lang)) form.append('languages[]', lang);
    form.append('file', new Blob([audio], { type }), 'voice.' + ext);
    let up;
    try {
      up = await fetch('https://api.openai.com/v1/audio/transcriptions', {
        method: 'POST',
        headers: { authorization: 'Bearer ' + process.env.OPENAI_API_KEY },
        body: form,
      });
    } catch { return fail(502, 'nabro: upstream unreachable'); }
    return new Response(up.body, {
      status: up.status,
      headers: { ...CORS, 'content-type': up.headers.get('content-type') || 'application/json', 'cache-control': 'no-store' },
    });
  },
};
