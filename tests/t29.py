# Voice where the browser's own speech recognition answers "network": phrases are recorded, cut by pauses and transcribed.
# Run: python3 tests/t29.py [path to nabro.html]. CHROME_BIN picks another Chrome binary.
import os, sys, json, math, pathlib, struct, tempfile, wave
from playwright.sync_api import sync_playwright
PAGE = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else pathlib.Path(__file__).parent.parent / 'dist/nabro.html').resolve().as_uri()
CORS = {'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'content-type': 'application/json'}
wav = tempfile.NamedTemporaryFile(suffix='.wav', delete=False).name  # the fake microphone: 1.2 s of tone, 2.8 s of silence, on repeat
with wave.open(wav, 'wb') as f:
    f.setnchannels(1); f.setsampwidth(2); f.setframerate(16000)
    f.writeframes(b''.join(struct.pack('<h', int(9000 * math.sin(i * .17)) if i < 19200 else 0) for i in range(64000)))
res = []; voice = []; chat = []; mode = {'st': 200}
def ok(n, b, x=''): res.append(bool(b)); print('ok  ' if b else 'FAIL', n, x if not b else '')
def hear(r):
    if r.request.method == 'OPTIONS': return r.fulfill(status=204, headers=CORS)
    b = r.request.post_data_buffer or b''; voice.append((len(b), r.request.url, r.request.headers.get('content-type')))
    if mode['st'] != 200: return r.fulfill(status=mode['st'], headers=CORS, body='{"error":{"message":"nabro"}}')
    r.fulfill(status=200 if b else 400, headers=CORS, body=json.dumps({'text': 'Make the headline red'} if b else {'error': {'message': 'nabro: no audio'}}))
def claude(r):
    if r.request.method == 'OPTIONS': return r.fulfill(status=204, headers=CORS)
    chat.append(json.loads(r.request.post_data)); r.fulfill(status=200, headers=CORS, body=json.dumps({'content': [{'type': 'text', 'text': 'Done'}], 'stop_reason': 'end_turn'}))
FAKE = "window.SpeechRecognition = window.webkitSpeechRecognition = class { start() { window.tried = (window.tried || 0) + 1; setTimeout(() => { this.onerror({ error: 'network' }); this.onend(); }, 50); } stop() {} };"
with sync_playwright() as p:
    br = p.chromium.launch(executable_path=os.environ.get('CHROME_BIN'), args=['--no-proxy-server', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--use-file-for-fake-audio-capture=' + wav])
    cx = br.new_context(viewport={'width': 1200, 'height': 800}); cx.add_init_script(FAKE); cx.route('**/api/voice*', hear); cx.route('**/api/claude', claude); errs = []
    a = cx.new_page(); a.on('pageerror', lambda e: errs.append(str(e))); a.goto(PAGE); a.evaluate("localStorage.cfg = JSON.stringify({ code: 'tester-code', lang: 'ru-RU' })"); a.reload(); a.wait_for_timeout(700)
    said = lambda: a.evaluate("() => document.querySelector('#say').hidden ? '' : document.querySelector('#say').textContent"); live = lambda: a.evaluate("() => !!document.querySelector('#mic.live')")
    mode['st'] = 503; a.click('#mic'); a.wait_for_timeout(700); ok('no key on the server: says what to do', 'Google Chrome' in said() and not live(), said())
    mode['st'] = 200; voice.clear(); a.click('#mic'); a.wait_for_timeout(600); ok('the microphone stays on after a network error', live() and 'Listening' in said(), said())
    a.wait_for_timeout(6500); sent = [v for v in voice if v[0]]; ok('a phrase is sent after a pause, with the language', sent and sent[0][0] > 500 and 'lang=ru' in sent[0][1] and sent[0][2].startswith('audio/webm'), voice)
    ok('the words reach the chat', chat and 'Make the headline red' in json.dumps(chat[0]['messages'][-1]), len(chat)); ok('it keeps listening', live())
    a.click('#mic'); a.wait_for_timeout(1500); n = len(voice); ok('the button turns it off', not live()); a.wait_for_timeout(3000); ok('nothing is sent after that', len(voice) == n)
    a.reload(); a.wait_for_timeout(700); mode['st'] = 200; a.click('#mic'); a.wait_for_timeout(500); ok('next time it goes straight to recording', live() and not a.evaluate('window.tried')); mode['st'] = 500; a.wait_for_timeout(6000); ok('a failed transcription is explained and stops', not live() and 'transcribe' in said(), said())
    ok('no page errors', not errs, errs); br.close()
os.unlink(wav); print(sum(res), 'of', len(res)); sys.exit(0 if all(res) else 1)
