# Project files: .md loaded into a project, sorted into points, only the gaps are asked, the text goes with the build.
# Run: python3 tests/t32.py [path to nabro.html]. CHROME_BIN picks another Chrome binary, SHOTS a folder for screenshots.
import os, sys, json, pathlib
from playwright.sync_api import sync_playwright
PAGE = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else pathlib.Path(__file__).parent.parent / 'dist/nabro.html').resolve().as_uri()
SHOTS = os.environ.get('SHOTS')
CORS = {'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*'}
FACTS = [{'k': 'style', 'f': 'CLAUDE.md', 'a': 'Accent #2F6B4F, headings in Fraunces'}, {'k': 'project', 'f': 'brief.md', 'a': 'Fernhill, handmade ceramics studio'}, {'k': 'rules', 'f': 'CLAUDE.md', 'a': 'No stock photos'}]
GAP = [{'k': 'audience', 'q': 'Who is it for?', 'multi': False, 'options': ['Home owners', 'Interior studios', 'Gift buyers']}]
QS = [{'k': 'project', 'q': 'What is it?', 'multi': False, 'options': ['Shop', 'Blog', 'App']}, {'k': 'goal', 'q': 'What is the main action?', 'multi': False, 'options': ['Order', 'Visit', 'Subscribe']}, {'k': 'style', 'q': 'How should it feel?', 'multi': False, 'options': ['Calm', 'Bold', 'Warm']}]
MD = {'name': 'CLAUDE.md', 'mimeType': 'text/markdown', 'buffer': b'# Fernhill\nAccent #2F6B4F. UNIQUE-RULE-77: no stock photos.'}
BR = {'name': 'brief.md', 'mimeType': 'text/markdown', 'buffer': b'Handmade ceramics studio. UNIQUE-BRIEF-12'}
res = []; asks = []; builds = []; mode = {'facts': FACTS + GAP}
def ok(n, b, x=''): res.append(bool(b)); print('ok  ' if b else 'FAIL', n, x if not b else '')
def claude(r):
    if r.request.method == 'OPTIONS': return r.fulfill(status=204, headers=CORS)
    b = json.loads(r.request.post_data)
    if b.get('stream'):
        builds.append(b); ev = [{'type': 'content_block_delta', 'delta': {'type': 'text_delta', 'text': '<!doctype html><html><body><h1>Built</h1></body></html>'}}, {'type': 'message_delta', 'delta': {'stop_reason': 'end_turn'}}]
        return r.fulfill(status=200, headers={**CORS, 'content-type': 'text/event-stream'}, body=''.join('data: ' + json.dumps(e) + '\n\n' for e in ev))
    asks.append(b); out = mode['facts'] if 'Факты.' in b['system'] else QS
    if out is None: return r.fulfill(status=529, headers={**CORS, 'content-type': 'application/json'}, body='{"error":{"message":"Overloaded"}}')
    r.fulfill(status=200, headers={**CORS, 'content-type': 'application/json'}, body=json.dumps({'content': [{'type': 'text', 'text': json.dumps(out)}], 'stop_reason': 'end_turn'}))
with sync_playwright() as p:
    br = p.chromium.launch(executable_path=os.environ.get('CHROME_BIN'), args=['--no-proxy-server']); cx = br.new_context(viewport={'width': 1400, 'height': 860}, device_scale_factor=2 if SHOTS else 1); errs = []
    cx.route('**/api/claude', claude); cx.set_default_timeout(6000); a = cx.new_page(); a.on('pageerror', lambda e: errs.append(str(e))); a.goto(PAGE); a.wait_for_timeout(400)
    a.evaluate("localStorage.cfg = JSON.stringify({ code: 'tester-code' })"); a.reload(); a.wait_for_timeout(700); w = a.wait_for_timeout
    seen = lambda: a.evaluate("() => document.querySelector('#page').innerText + document.querySelector('#pgAsk').innerText")
    shot = lambda n: SHOTS and a.screenshot(path=f'{SHOTS}/{n}.png')
    vals = lambda: a.evaluate("() => [...document.querySelectorAll('.qs textarea')].map(t => t.value)")
    files = lambda: a.evaluate("() => [...document.querySelectorAll('.qf > span')].map(t => t.textContent)")
    def text(t): a.click('#vS'); a.keyboard.press('t'); a.mouse.click(700, 200); w(200); a.keyboard.type(t); a.keyboard.press('Escape'); w(200); a.click('#vP')
    def load(*f):
        with a.expect_file_chooser() as c: a.click('#askDoc')
        c.value.set_files(list(f)); w(700)
    menu = lambda: (a.click('#projBtn'), a.click('.menu >> text=Project context'), w(200))
    # an empty project: load files from the project menu
    menu(); ok('the project menu opens the context with a way to load a file', a.locator('#askDoc').is_visible() and 'CLAUDE.md' in seen(), seen()); shot('m0')
    load(MD, BR); ok('both files are listed', files() == ['CLAUDE.md', 'brief.md'], files()); ok('one request with both texts', len(asks) == 1 and 'UNIQUE-RULE-77' in json.dumps(asks[0]) and 'UNIQUE-BRIEF-12' in json.dumps(asks[0]))
    ok('points are grouped and editable', vals()[:3] == ['Fernhill, handmade ceramics studio', 'Accent #2F6B4F, headings in Fraunces', 'No stock photos'], vals()); ok('the gap is offered', 'Clarify what is missing, 1' in seen(), seen()); shot('m1')
    a.fill('.qs textarea >> nth=2', 'No stock photos, ever'); a.click('#pgAsk >> text=Clarify what is missing'); w(200); ok('only the missing question is asked', 'Who is it for?' in seen() and '1 ' in seen(), seen()); shot('m2')
    a.click('.qb >> text=Home owners'); w(400); a.click('#askNext') if a.locator('#askNext').is_visible() else None; w(200)
    ok('the summary joins file points, the edit and the answer', vals()[:4] == ['Fernhill, handmade ceramics studio', 'Home owners', 'Accent #2F6B4F, headings in Fraunces', 'No stock photos, ever'], vals()); a.click('#askX')
    a.reload(); w(900); menu(); ok('files and points survive a reload', files() == ['CLAUDE.md', 'brief.md'] and 'No stock photos, ever' in vals(), (files(), vals()))
    a.click('#askX'); text('Fernhill'); n = len(asks); a.click('#pgGo'); w(800); t = json.dumps(builds[-1]['messages']) if builds else ''
    ok('the build skips the quiz and gets points and full text', len(asks) == n and all(x in t for x in ('No stock photos, ever', 'UNIQUE-RULE-77', 'UNIQUE-BRIEF-12')), (len(asks) - n, len(builds)))
    # a newer version replaces the old one, removing a file drops its points
    mode['facts'] = [{'k': 'style', 'f': 'CLAUDE.md', 'a': 'Accent #000000'}]; menu(); load({**MD, 'buffer': b'Accent #000000 UNIQUE-NEW-9'}); ok('a file with the same name is replaced', files() == ['brief.md', 'CLAUDE.md'] and 'Accent #000000' in vals() and not any('2F6B4F' in v for v in vals()), (files(), vals()))
    a.click('.qf >> nth=1 >> button'); w(200); ok('removing a file removes its points only', files() == ['brief.md'] and 'Accent #000000' not in vals() and 'Fernhill, handmade ceramics studio' in vals(), vals()); a.click('#askX')
    # another project is clean, the file goes in from the quiz
    a.click('#projBtn'); a.click('.menu >> text=New project'); w(200); a.keyboard.press('Enter'); w(700); menu(); ok('another project does not see the files', files() == [] and not any(vals()), (files(), vals())); a.click('#askX')
    mode['facts'] = FACTS; text('Other'); a.click('#pgGo'); w(700); ok('the quiz offers a file on its first question', 'What is it?' in seen() and a.locator('#askDoc').is_visible(), seen()); shot('m3'); nb = len(builds)
    load(MD); ok('a full file ends the quiz with a summary', 'What is it?' not in seen() and 'Accent #2F6B4F, headings in Fraunces' in vals() and len(builds) == nb, (seen(), vals())); a.click('#askBuild'); w(800); ok('and the build goes', len(builds) == nb + 1 and 'UNIQUE-RULE-77' in json.dumps(builds[-1]['messages']))
    # drop, wrong type, Claude down
    drop = lambda name, body: (a.evaluate("([n, b]) => { const d = new DataTransfer(); d.items.add(new File([b], n)); dispatchEvent(new DragEvent('drop', { dataTransfer: d, bubbles: true, cancelable: true })); }", [name, body]), w(700))
    mode['facts'] = None; drop('notes.md', 'UNIQUE-NOTE-5'); ok('a dropped file is kept when Claude is down', 'notes.md' in files(), files()); a.click('#askX'); a.click('#pgRe'); a.click('.menu >> text=From board'); w(800); ok('and still goes with the build', 'UNIQUE-NOTE-5' in json.dumps(builds[-1]['messages']))
    a.evaluate("localStorage.cfg = '{}'"); a.reload(); w(900); menu(); n = len(asks); load(BR); ok('without a code the file is still saved', 'brief.md' in files() and len(asks) == n, files())
    a.set_viewport_size({'width': 380, 'height': 760}); w(200); shot('m380'); ok('fits a narrow panel', a.evaluate("() => { const e = document.querySelector('#pgAsk'); return e.scrollWidth <= e.clientWidth; }"))
    ok('no page errors', not errs, errs); br.close()
print(sum(res), 'of', len(res)); sys.exit(0 if all(res) else 1)
