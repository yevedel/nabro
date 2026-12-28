# Result tab: zoom, click to edit, versions, Send to board. Shelf: quick delete.
# Run: python3 tests/t30.py [path to nabro.html]. CHROME_BIN picks another Chrome binary, SHOTS=dir saves screenshots.
import os, sys, json, pathlib
from playwright.sync_api import sync_playwright
PAGE = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else pathlib.Path(__file__).parent.parent / 'dist/nabro.html').resolve().as_uri()
SHOTS = os.environ.get('SHOTS'); CORS = {'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*'}
CARD = '<article><h3>%s</h3><p>Three rounds of critique, notes in one place and a clear next step for the team.</p><a href="https://example.com">Read more</a></article>'
HTML = '''<!doctype html><html><head><title>Loop &lt;b&gt;</title><style>*{box-sizing:border-box}body{margin:0;font-family:Georgia,serif;color:#1c1a17;background:#f4efe6}header{display:flex;justify-content:space-between;padding:28px 64px;border-bottom:1px solid #cdbfa8}
.hero{min-height:100vh;padding:120px 64px;display:grid;grid-template-columns:1.2fr 1fr;gap:48px;align-items:center}h1{font-size:88px;line-height:1.02;margin:0 0 24px}.hero p{font-size:22px;line-height:1.5;max-width:34em}.btn{display:inline-block;padding:18px 30px;background:#c8452b;color:#fff;border-radius:999px}
.pic{height:460px;border-radius:24px;background:linear-gradient(#2f5d50,#17332c)}.cards{background:#1c1a17;color:#f4efe6;padding:96px 64px;display:grid;grid-template-columns:repeat(3,1fr);gap:24px}article{padding:28px;border:1px solid #5a5347;border-radius:16px}article a{color:#f0a58f}
@keyframes up{from{opacity:0}}@media (prefers-reduced-motion: no-preference){.cards article{animation:up linear both;animation-timeline:view()}}footer{padding:48px 64px}</style></head><body><!-- <h1>not me</h1> --><header><b>Loop</b><nav>Work &nbsp; About &nbsp; Contact</nav></header>
<main><section class="hero"><div><h1>Design reviews that <em>end</em></h1><p>Loop keeps feedback short, visible and done by Friday.</p><a class="btn" href="#x">Start a review</a></div><div class="pic"></div></section><section class="cards">''' + ''.join(CARD % t for t in ('Notes', 'Rounds', 'Decisions')) + '''</section></main><footer>Loop, 2026</footer></body></html>'''
res = []; held = []
def ok(n, b, x=''): res.append(bool(b)); print('ok  ' if b else 'FAIL', n, x if not b else '')
with sync_playwright() as p:
    br = p.chromium.launch(executable_path=os.environ.get('CHROME_BIN'), args=['--no-proxy-server']); cx = br.new_context(viewport={'width': 1400, 'height': 860}); errs = []
    cx.route('**/api/claude', lambda r: r.fulfill(status=204, headers=CORS) if r.request.method == 'OPTIONS' else held.append(r))
    a = cx.new_page(); a.on('pageerror', lambda e: errs.append(str(e))); a.goto(PAGE); a.wait_for_timeout(400); a.evaluate("localStorage.cfg = JSON.stringify({ code: 'tester-code' })"); a.reload(); a.wait_for_timeout(700)
    shot = lambda n: SHOTS and a.screenshot(path=f'{SHOTS}/{n}.png'); w = a.wait_for_timeout; F = a.frame_locator('#pgFrame')
    db = lambda: a.evaluate("() => new Promise((y) => { const r = indexedDB.open('nabrosok', 1); r.onsuccess = () => { const q = r.result.transaction('s').objectStore('s').get('p:p1'); q.onsuccess = () => y(q.result.S.items); }; })")
    frame = lambda: next(i for i in db() if i['t'] == 'frame'); zoom = lambda: a.inner_text('#pgZ')
    a.click('#vS'); a.keyboard.press('t'); a.mouse.click(700, 200); w(200); a.keyboard.type('Hello'); a.keyboard.press('Escape'); w(500)
    # put the page in the way a finished build does, without the questions and the network
    def build(html):
        a.click('#vP'); w(100); a.click('#pgRe' if a.locator('#pgRe').is_visible() else '#pgGo'); a.locator('.menu >> text=From board').count() and a.click('.menu >> text=From board')
        for _ in range(80):  # the questions come first, this suite skips them
            if held and json.loads(held[-1].request.post_data).get('stream'): break
            if a.locator('#askSkip').is_visible(): held.clear(); a.click('#askSkip')
            w(80)
        ev = [{'type': 'content_block_delta', 'index': 0, 'delta': {'type': 'text_delta', 'text': html}}, {'type': 'message_delta', 'delta': {'stop_reason': 'end_turn'}}]
        held.pop().fulfill(headers={**CORS, 'content-type': 'text/event-stream'}, body=''.join('data: ' + json.dumps(e) + '\n\n' for e in ev)); held.clear(); w(900)
    build(HTML); shot('r1')
    g = a.evaluate("() => { const v = document.querySelector('#pgView').getBoundingClientRect(), f = document.querySelector('#pgFrame').getBoundingClientRect(); return [v.width, f.width, v.height, f.height] }")
    ok('the whole page width fits the pane', abs(g[0] - g[1]) < 2 and 'Auto' not in zoom(), (g, zoom()))
    ok('no scripts are allowed in the page', a.get_attribute('#pgFrame', 'sandbox') == 'allow-same-origin'); ok('the first screen does not stretch with zoom', a.evaluate("() => document.querySelector('#pgFrame').contentDocument.querySelector('.hero').offsetHeight") == 900)
    z0 = zoom(); a.click('#pgZoom button:last-child'); w(150); z1 = zoom(); ok('plus zooms in and the page scrolls sideways', int(z1[:-1]) > int(z0[:-1]) and a.evaluate("() => { const v = document.querySelector('#pgView'); return v.scrollWidth > v.clientWidth }"), (z0, z1)); shot('r2')
    for _ in range(4): a.click('#pgZoom button:first-child'); w(80)
    shot('r3'); ok('minus zooms out below fit', int(zoom()[:-1]) < int(z0[:-1]), zoom())
    b = a.locator('#pgView').bounding_box(); a.mouse.move(b['x'] + b['width'] / 2, b['y'] + 120); a.keyboard.down('Control'); a.mouse.wheel(0, -200); a.keyboard.up('Control'); w(150); ok('Ctrl and wheel zoom too', int(zoom()[:-1]) != int(z0[:-1]))
    a.click('#pgZ'); a.click('.menu >> text=Fit to width'); w(150); ok('fit is one click away', zoom() == z0, zoom())
    # direct text
    F.locator('h1').click(); w(200); shot('r4'); ok('a click opens a small editor at the element', a.locator('#pgPick').is_visible() and 'Heading' in a.inner_text('#pgPick')); 
    a.click('#pgPick .tb'); w(100); a.keyboard.type('Reviews that end'); a.keyboard.press('Enter'); w(500); f = frame()
    ok('typed text lands in the page source', '<h1>Reviews that end</h1>' in f['page'] and '<!-- <h1>not me</h1> -->' in f['page'] and 'data-nb' not in f['page'] and '100vh' in f['page'], f['page'][-900:])
    ok('the page shows it', F.locator('h1').inner_text() == 'Reviews that end'); ok('the edit is a new version, the build is kept', len(f['hist']) == 1 and f['hist'][0]['h'] == HTML and 'Version 2 of 2' in a.inner_text('#pgVer'), a.inner_text('#pgVer'))
    F.locator('article p').nth(1).dblclick(); w(150); a.keyboard.type('Second'); a.keyboard.press('Escape'); w(200); ok('Esc drops the typing', 'Second' not in F.locator('article p').nth(1).inner_text())
    F.locator('article').nth(2).click(position={'x': 6, 'y': 6}); w(150); a.click('#pgPick [aria-label="Delete element"]'); w(500); ok('an element can be removed', F.locator('article').count() == 2 and 'Decisions' not in frame()['page'])
    # words
    F.locator('.btn').click(); w(150); ok('links do not navigate', F.locator('h1').count() == 1); a.fill('#pgPick input', 'make it green'); a.keyboard.press('Enter'); w(700); q = json.loads(held[-1].request.post_data)['messages'][-1]['content']
    t = ' '.join(c.get('text', '') for c in q); ok('Claude gets the clicked element and the request', 'class="btn"' in t.split('make it green')[0][-300:] and '#1c1a17' in t, t[-400:]); shot('r5')
    r = lambda c, s: held.pop().fulfill(headers={**CORS, 'content-type': 'application/json'}, body=json.dumps({'content': c, 'stop_reason': s}))
    r([{'type': 'tool_use', 'id': 't1', 'name': 'edit_page', 'input': {'edits': [{'find': '<a class="btn"', 'replace': '<a class="btn" style="background:#0a7d3c"'}]}}], 'tool_use'); w(700); r([{'type': 'text', 'text': 'Done'}], 'end_turn'); w(500)
    ok('the button is recoloured', '10, 125, 60' in F.locator('.btn').evaluate('(e) => getComputedStyle(e).backgroundColor'))
    # versions
    n = a.inner_text('#pgVer'); a.click('#pgVs [aria-label="Previous version"]'); w(500); ok('back one version', '#0a7d3c' not in frame()['page'] and a.inner_text('#pgVer') != n, a.inner_text('#pgVer')); a.click('#pgVs [aria-label="Next version"]'); w(500); ok('and forward again, nothing lost', '#0a7d3c' in frame()['page'] and a.inner_text('#pgVer') == n)
    k = len(frame()['hist']); build(HTML.replace('Loop keeps', 'New build keeps')); ok('a new build is its own version', len(frame()['hist']) == k + 1 and 'New build' in frame()['page']); a.click('#pgVer'); w(150); shot('r6'); a.locator('.menu button').last.click(); w(500); ok('the first build opens from the list', frame()['page'] == HTML and len(frame()['hist']) == k + 1)
    # to the board
    before = len(db()); a.click('#pgSend'); w(2500); it = db(); fr = [i for i in it if i['t'] == 'frame']; nf = fr[-1]; new = [i for i in it if i.get('pg')]; tx = [i for i in new if i['t'] == 'text']; shot('r7')
    ok('a new artboard next to the old one', len(fr) == 2 and nf['x'] >= fr[0]['x'] + fr[0]['w'] and nf['fill'] == '#f4efe6' and any(i.get('text') == 'Hello' for i in it), nf.get('name')); ok('the board is open on it', a.locator('#stage').is_visible() and 'from Result' in a.inner_text('#frameName'), a.inner_text('#frameName'))
    ok('sections are separate groups', len({i['gid'] for i in new}) == 4, {i['lm'] for i in new}); ok('texts are live, animated ones too', sum(i['text'] in ('Notes', 'Rounds', 'Decisions') for i in tx) == 3 and any(i['fs'] == 88 for i in tx), [i['text'][:20] for i in tx])
    hh = next(i for i in tx if i['fs'] == 88); ok('and sit where they were', nf['x'] + 60 < hh['x'] < nf['x'] + 70 and nf['h'] > 1200, (hh['x'] - nf['x'], nf['h'])); ok('the page came along', nf['page'] == HTML)
    a.keyboard.press('Control+z'); w(500); ok('one undo removes it', len(db()) == before, (len(db()), before))
    # shelf
    a.evaluate("""() => new Promise((y) => { const r = indexedDB.open('nabrosok', 1); r.onsuccess = () => { const t = r.result.transaction('tray', 'readwrite'), c = document.createElement('canvas'); c.width = 300; c.height = 200; const g = c.getContext('2d'); ['#e0563a', '#2f5d50', '#3048c0'].forEach((f, k) => { g.fillStyle = f; g.fillRect(0, 0, 300, 200); t.objectStore('tray').put({ id: 'k' + k, name: 'ref' + k, url: '', title: '', tags: [], ts: k, src: c.toDataURL(), w: 300, h: 200 }); }); t.oncomplete = y; }; })"""); a.reload(); w(900)
    c = a.locator('.card'); d = a.locator('.card .del'); bb = c.first.bounding_box(); db_ = d.first.bounding_box(); shot('r8'); ok('a round bin sits in the top right corner of every card', d.count() == 3 and bb['x'] + bb['width'] - db_['x'] - db_['width'] < 10 and db_['y'] - bb['y'] < 10); d.first.click(); w(300); ok('one click deletes', c.count() == 2); a.click('#say button'); w(300); ok('and can be undone', a.locator('.card').count() == 3)
    ok('no page errors', not errs, errs); br.close()
print(sum(res), 'of', len(res)); sys.exit(0 if all(res) else 1)
