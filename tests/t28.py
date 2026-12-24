# Questions about the project before the first build: tailored, saved with the project, sent with the build, not asked twice.
# Run: python3 tests/t28.py [path to nabro.html]. CHROME_BIN picks another Chrome binary, SHOTS a folder for screenshots.
import os, sys, json, pathlib
from playwright.sync_api import sync_playwright
PAGE = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else pathlib.Path(__file__).parent.parent / 'dist/nabro.html').resolve().as_uri()
SHOTS = os.environ.get('SHOTS')
CORS = {'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*'}
HTML = '<!doctype html><html><body><h1>Built</h1></body></html>'
QS = [{'k': 'style', 'q': 'How should it feel?', 'multi': True, 'options': ['Calm', 'Bold', 'Warm']}, {'k': 'project', 'q': 'What does Fernhill sell?', 'multi': False, 'options': ['Ceramics', 'Plants', 'Furniture']},
      {'k': 'audience', 'q': 'Who is it for?', 'multi': False, 'options': ['Home owners', 'Interior studios', 'Gift buyers']}, {'k': 'goal', 'q': 'What is the main action?', 'multi': False, 'options': ['Order', 'Visit the shop', 'Subscribe']}]
res = []; asks = []; builds = []; mode = {'ask': 'ok'}
def ok(n, b, x=''): res.append(bool(b)); print('ok  ' if b else 'FAIL', n, x if not b else '')
def claude(r):
    if r.request.method == 'OPTIONS': return r.fulfill(status=204, headers=CORS)
    b = json.loads(r.request.post_data)
    if b.get('stream'):
        builds.append(b); ev = [{'type': 'content_block_delta', 'delta': {'type': 'text_delta', 'text': HTML}}, {'type': 'message_delta', 'delta': {'stop_reason': 'end_turn'}}]
        return r.fulfill(status=200, headers={**CORS, 'content-type': 'text/event-stream'}, body=''.join('data: ' + json.dumps(e) + '\n\n' for e in ev))
    asks.append(b)
    if mode['ask'] == 'hold': mode['held'] = r; return
    if mode['ask'] == 'down': return r.fulfill(status=529, headers={**CORS, 'content-type': 'application/json'}, body='{"error":{"message":"Overloaded"}}')
    r.fulfill(status=200, headers={**CORS, 'content-type': 'application/json'}, body=json.dumps({'content': [{'type': 'thinking', 'thinking': '', 'signature': 'x'}, {'type': 'text', 'text': '```json\n' + json.dumps(QS) + '\n```'}], 'stop_reason': 'end_turn'}))
with sync_playwright() as p:
    br = p.chromium.launch(executable_path=os.environ.get('CHROME_BIN'), args=['--no-proxy-server']); cx = br.new_context(viewport={'width': 1400, 'height': 860}); errs = []
    cx.route('**/api/claude', claude); a = cx.new_page(); a.on('pageerror', lambda e: errs.append(str(e))); a.goto(PAGE); a.wait_for_timeout(400)
    a.evaluate("localStorage.cfg = JSON.stringify({ code: 'tester-code' })"); a.reload(); a.wait_for_timeout(700)
    seen = lambda: a.evaluate("() => document.querySelector('#page').innerText + document.querySelector('#pgAsk').innerText"); w = a.wait_for_timeout
    shot = lambda n: SHOTS and a.screenshot(path=f'{SHOTS}/{n}.png')
    def text(t): a.click('#vS'); a.keyboard.press('t'); a.mouse.click(700, 200); w(200); a.keyboard.type(t); a.keyboard.press('Escape'); w(200); a.click('#vP')
    a.click('#vP'); a.click('#pgGo'); w(300); ok('an empty artboard asks nothing', not asks and 'empty' in seen(), seen())
    text('Fernhill'); mode['ask'] = 'hold'; a.click('#pgGo'); w(700); ok('the wait for questions is visible', 'looking at the board' in seen() and not builds, seen()); shot('q0')
    c = asks[-1]['messages'][0]['content']; ok('questions are based on the artboard', 'Fernhill' in json.dumps(c) and any(x['type'] == 'image' for x in c))
    ok('the artboard stays on screen under a small popup', a.locator('#stage').is_visible() and a.locator('#pgAsk').bounding_box()['height'] < 240)
    a.click('#vP'); w(100); a.click('#vS'); ok('switching tabs keeps the questions', 'looking at the board' in seen(), seen())
    mode['ask'] = 'ok'; claude(mode['held']); asks.pop(); w(400); ok('first question with options, no build yet', 'How should it feel?' in seen() and a.locator('.qb').count() == 3 and not builds, seen()); shot('q1')
    a.click('.qb >> text=Calm'); a.click('.qb >> text=Warm'); w(400); ok('several answers stay on the question', a.locator('.qb[aria-pressed=true]').count() == 2); a.click('#askNext')
    a.click('.qb >> text=Ceramics'); w(500); ok('a single answer moves on', 'Who is it for?' in seen(), seen()); a.click('#askBack'); ok('back keeps the answer', a.locator('.qb[aria-pressed=true]').inner_text() == 'Ceramics'); a.click('#askNext')
    a.click('#vS'); a.keyboard.press('Escape'); a.keyboard.press('t'); a.mouse.click(300, 200); w(200); a.keyboard.type('Added meanwhile'); a.keyboard.press('Escape'); w(200); ok('the artboard can be edited between answers', 'Added meanwhile' in a.evaluate("() => document.querySelector('#world').textContent") and 'Who is it for?' in seen())
    a.click('#askX'); ok('closing builds nothing', not a.locator('#pgAsk').is_visible() and not builds); na = len(asks); a.click('#vP'); a.click('#pgGo'); w(300); ok('reopening continues from the same question', 'Who is it for?' in seen() and len(asks) == na, seen())
    a.fill('#askOwn', 'Cafes and hotels'); shot('q3'); a.press('#askOwn', 'Enter'); w(100); ok('own answer by Enter', 'main action' in seen(), seen()); a.click('#askNext'); w(100)
    lab = a.evaluate("() => [...document.querySelectorAll('.qs textarea')].map(t => t.value)"); ok('summary is grouped, skipped question left out', lab == ['Ceramics', 'Cafes and hotels', 'Calm, Warm', ''], lab)
    a.fill('.qs textarea >> nth=0', 'Handmade ceramics'); a.fill('#askMore', 'Never say luxury'); shot('q5'); ok('still nothing built', not builds); a.click('#askBuild'); w(700)
    t = json.dumps(builds[-1]['messages'], ensure_ascii=False) if builds else ''; ok('the build gets the answers', len(builds) == 1 and all(x in t for x in ('Added meanwhile', 'Handmade ceramics', 'Cafes and hotels', 'Calm, Warm', 'Never say luxury')), t[:600])
    ok('the page is shown', a.frame_locator('#pgFrame').locator('h1').inner_text() == 'Built'); n = len(asks); shot('q6')
    a.click('#pgRe'); a.click('.menu >> text=From board'); w(700); ok('a rebuild does not ask again', len(builds) == 2 and len(asks) == n, (len(builds), len(asks)))
    a.click('#pgCtx'); a.fill('.qs textarea >> nth=1', 'Restaurants'); a.click('#askSave'); w(300); a.click('#vM'); w(200); md = a.inner_text('#mdBody'); ok('edited context is in the brief', 'Restaurants' in md and 'Cafes and hotels' not in md and 'Project context' in md, md[:500])
    a.click('#vS'); a.click('#stage', position={'x': 60, 'y': 300}); [a.keyboard.press('Control+z') for _ in range(6)]; w(200); a.reload(); w(900); a.click('#vP'); w(200); a.click('#pgCtx0' if a.locator('#pgCtx0').is_visible() else '#pgCtx'); ok('context survives undo and reload', a.input_value('.qs textarea >> nth=1') == 'Restaurants'); a.click('#askX')
    a.click('#projBtn'); a.click('.menu >> text=New project'); w(200); a.keyboard.press('Enter'); w(700); text('Other'); mode['ask'] = 'down'; nb = len(builds); a.click('#pgGo'); w(900)
    ok('a new project asks again, and general questions step in when Claude is down', 'What is this project?' in seen() and 'general ones' in seen() and len(builds) == nb, seen()); a.click('#askSkip'); w(700)
    ok('build without questions works', len(builds) == nb + 1 and 'Restaurants' not in json.dumps(builds[-1]['messages'])); mode['ask'] = 'hold'
    a.click('#pgRe'); a.click('.menu >> text=From board'); w(400); a.click('#askSkip'); w(300); mode['held'].fulfill(status=200, headers={**CORS, 'content-type': 'application/json'}, body=json.dumps({'content': [{'type': 'text', 'text': json.dumps(QS)}]})); w(500)
    ok('late questions do not cover the page', a.locator('#pgFrame').is_visible() and not a.locator('#pgAsk').is_visible(), seen())
    a.set_viewport_size({'width': 380, 'height': 760}); mode['ask'] = 'ok'; a.click('#pgRe'); a.click('.menu >> text=From board'); w(700); shot('q380'); ok('fits a narrow panel', a.evaluate("() => { const e = document.querySelector('#pgAsk'); return e.scrollWidth <= e.clientWidth; }"))
    ok('no page errors', not errs, errs); br.close()
print(sum(res), 'of', len(res)); sys.exit(0 if all(res) else 1)
