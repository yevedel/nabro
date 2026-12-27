# Several chat messages in a row. The stub checks thinking blocks the way the API does:
# a signature is valid only while everything before the block is unchanged.
# Run: python3 tests/t26.py [path to nabro.html]. CHROME_BIN picks another Chrome binary.
import os, sys, json, hashlib, pathlib
from playwright.sync_api import sync_playwright
PAGE = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else pathlib.Path(__file__).parent.parent / 'dist/nabro.html').resolve().as_uri()
CORS = {'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*'}
res = []
def ok(n, b, x=''): res.append(bool(b)); print('ok  ' if b else 'FAIL', n, x if not b else '')
sign = lambda b, before: hashlib.sha256(json.dumps([b['system'], b['tools'], before], sort_keys=True).encode()).hexdigest()
thinks = lambda b: [x for m in b['messages'] if m['role'] == 'assistant' for x in m['content'] if x['type'] == 'thinking']
calls, bad, state = [], [], {'fail': False}

def claude(r):
    if r.request.method == 'OPTIONS': return r.fulfill(status=204, headers=CORS)
    b = json.loads(r.request.post_data); calls.append(b); msgs = b['messages']
    def send(status, body): r.fulfill(status=status, headers={**CORS, 'content-type': 'application/json'}, body=json.dumps(body))
    def refuse(t): bad.append(t); send(400, {'type': 'error', 'error': {'type': 'invalid_request_error', 'message': t}})
    if state['fail']: state['fail'] = False; return send(529, {'type': 'error', 'error': {'message': 'Overloaded'}})
    for i, m in enumerate(msgs):
        if not m or not m['content']: return refuse(f'messages.{i}: empty')
        if m['role'] != 'assistant': continue
        for k, x in enumerate(m['content']):
            if x['type'] == 'thinking' and x['signature'] != sign(b, msgs[:i] + [m['content'][:k]]): return refuse(f'messages.{i}.content.{k}: Invalid `signature` in `thinking` block')
    think = {'type': 'thinking', 'thinking': '', 'signature': sign(b, msgs + [[]])}; last = msgs[-1]['content']
    if last[0]['type'] == 'tool_result': return send(200, {'role': 'assistant', 'content': [think, {'type': 'text', 'text': 'Done.'}], 'stop_reason': 'end_turn'})
    if 'only think' in last[-1]['text']: return send(200, {'role': 'assistant', 'content': [think], 'stop_reason': 'max_tokens'})
    send(200, {'role': 'assistant', 'content': [think, {'type': 'tool_use', 'id': f'u{len(calls)}', 'name': 'canvas', 'input': {'ops': [{'op': 'add_block', 'name': 'Hero'}]}}], 'stop_reason': 'tool_use'})

with sync_playwright() as p:
    br = p.chromium.launch(executable_path=os.environ.get('CHROME_BIN'), args=['--no-proxy-server']); cx = br.new_context(viewport={'width': 1400, 'height': 860}); errs = []
    cx.route('https://api.anthropic.com/**', claude); cx.route('**/api/claude', claude)
    ap = cx.new_page(); ap.on('pageerror', lambda e: errs.append(str(e))); ap.goto(PAGE); ap.wait_for_timeout(500)
    ap.evaluate("localStorage.cfg = JSON.stringify({ code: 'tester-code' }); localStorage.dock13 = '1'"); ap.reload(); ap.wait_for_timeout(800)
    ap.click('#askB')
    def say(t):
        ap.fill('#sayIn', t); ap.press('#sayIn', 'Enter'); ap.wait_for_timeout(100); ap.wait_for_function("() => !document.querySelector('#log .wait')"); return calls[-1]
    b = say('add a hero section'); ok('first message', not bad, bad)
    ok('thinking stays inside the tool loop', len(calls) == 2 and len(thinks(b)) == 1, len(calls))
    say('add another one'); ok('second message', not bad, bad)
    say('only think'); say('and one more'); ok('message after a reply with no text', not bad, bad)
    for k in range(8): say(f'block {k}')
    ok('long chat, old messages trimmed', not bad and len(calls[-1]['messages']) < 24, bad)
    state['fail'] = True; say('this one fails'); say('and this one works'); ok('chat goes on after a failed request', not bad and calls[-1]['messages'][-1]['content'][0]['type'] == 'tool_result', bad)
    ok('no page errors', not errs, errs); br.close()
print(sum(res), 'of', len(res)); sys.exit(0 if all(res) else 1)
