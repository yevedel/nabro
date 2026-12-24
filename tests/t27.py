# The Result tab always shows what is going on: waiting, errors, a cut-off reply, a finished page.
# Run: python3 tests/t27.py [path to nabro.html]. CHROME_BIN picks another Chrome binary.
import os, sys, json, pathlib
from playwright.sync_api import sync_playwright
PAGE = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else pathlib.Path(__file__).parent.parent / 'dist/nabro.html').resolve().as_uri()
SHOTS = os.environ.get('SHOTS')
CORS = {'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*'}
HTML = '<!doctype html><html><head><title>x</title></head><body><h1>Hello from Claude</h1></body></html>'
res = []; held = []
def ok(n, b, x=''): res.append(bool(b)); print('ok  ' if b else 'FAIL', n, x if not b else '')
def sse(text, stop):
    ev = [{'type': 'message_start'}, {'type': 'content_block_delta', 'index': 0, 'delta': {'type': 'thinking_delta', 'thinking': ''}}]
    if text: ev.append({'type': 'content_block_delta', 'index': 1, 'delta': {'type': 'text_delta', 'text': text}})
    if stop: ev += [{'type': 'message_delta', 'delta': {'stop_reason': stop}}, {'type': 'message_stop'}]
    return ''.join('data: ' + json.dumps(e) + '\n\n' for e in ev)
with sync_playwright() as p:
    br = p.chromium.launch(executable_path=os.environ.get('CHROME_BIN'), args=['--no-proxy-server']); cx = br.new_context(viewport={'width': 1400, 'height': 860}); errs = []
    cx.route('**/api/claude', lambda r: r.fulfill(status=204, headers=CORS) if r.request.method == 'OPTIONS' else held.append(r))
    a = cx.new_page(); a.on('pageerror', lambda e: errs.append(str(e))); a.goto(PAGE); a.wait_for_timeout(400)
    a.evaluate("localStorage.cfg = JSON.stringify({ code: 'tester-code' })"); a.reload(); a.wait_for_timeout(700)
    seen = lambda: a.evaluate("() => document.querySelector('#page').innerText")
    shot = lambda n: SHOTS and a.screenshot(path=f'{SHOTS}/{n}.png')
    def reply(**k): held.pop().fulfill(headers={**CORS, 'content-type': k.pop('ct', 'text/event-stream')}, **k); a.wait_for_timeout(500)
    def go(btn='#pgGo'):
        a.click(btn); btn == '#pgRe' and a.click('.menu >> text=From board')
        for _ in range(40):  # the questions come first, this suite is about the build itself
            if a.locator('#askSkip').is_visible(): a.wait_for_timeout(100); held.clear(); a.click('#askSkip')
            elif held: break
            a.wait_for_timeout(100)
    a.click('#vP'); a.click('#pgGo'); a.wait_for_timeout(500); ok('empty artboard is explained on the Result tab', not held and 'artboard is empty' in seen().lower(), seen()); shot('empty')
    a.click('#vS'); a.keyboard.press('t'); a.mouse.click(700, 200); a.wait_for_timeout(200); a.keyboard.type('Hello'); a.keyboard.press('Escape'); a.wait_for_timeout(300)
    a.click('#vP'); go(); ok('request sent', len(held) == 1); a.wait_for_timeout(1200)
    ok('waiting is visible instead of a blank page', 'Claude is planning the page' in seen(), seen()); shot('wait')
    reply(status=529, body='{"error":{"message":"Overloaded"}}', ct='application/json'); a.wait_for_timeout(5000)
    ok('a failure stays on screen', 'overloaded' in seen().lower() and a.locator('#pgGo').is_visible(), seen()); shot('fail')
    go(); reply(status=200, body=sse('', 'max_tokens')); ok('a reply without a page is explained', 'cut off' in seen(), seen())
    go(); reply(status=200, body=sse(HTML[:-14], None)); ok('a cut-off page is shown with a warning', 'incomplete' in seen() and a.frame_locator('#pgFrame').locator('h1').is_visible(), seen()); shot('cut')
    go('#pgRe'); reply(status=200, body=sse(HTML, 'end_turn')); ok('the finished page is shown and the warning is gone', 'incomplete' not in seen() and 'page is ready' in seen() and a.frame_locator('#pgFrame').locator('h1').inner_text() == 'Hello from Claude', seen()); shot('done')
    ok('no page errors', not errs, errs); br.close()
print(sum(res), 'of', len(res)); sys.exit(0 if all(res) else 1)
