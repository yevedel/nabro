# Share: a link made in the editor (site and extension), the viewer, update, closing, failures. The store is in memory, the real one is not touched.
# Run: python3 tests/t37.py. CHROME_BIN picks another Chrome binary, SHOTS a folder for screenshots.
import os, sys, json, pathlib, subprocess, tempfile, urllib.request
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).parent.parent; EXT = str(ROOT / 'dist/nabrosok'); SHOTS = os.environ.get('SHOTS'); BIN = os.environ.get('CHROME_BIN'); SITE = 'https://nabro-ledo.vercel.app'; res = []
def ok(n, b, x=''): res.append(bool(b)); print('ok  ' if b else 'FAIL', n, x if not b else '', flush=True)
srv = subprocess.Popen(['node', str(ROOT / 'tests/share-srv.mjs')], stdout=subprocess.PIPE, text=True); L = 'http://127.0.0.1:' + srv.stdout.readline().strip()
keys = lambda q='': json.load(urllib.request.urlopen(L + '/__keys' + q))
def route(cx): cx.route(SITE + '/**', lambda r: r.fulfill(response=r.fetch(url=r.request.url.replace(SITE, L))))
def shot(a, n): SHOTS and a.screenshot(path=f'{SHOTS}/{n}.png')
PAGE = '<!doctype html><html><head><title>t</title><style>body{margin:0;font-family:Onest}h1{padding:80px}</style></head><body><h1>Built page</h1><a href="https://example.com/">out</a><script>parent.HACK=1;document.title="ran"</script></body></html>'
PUT = """([page]) => new Promise((y) => { let PJ0; const r = indexedDB.open('nabrosok', 1); r.onsuccess = () => { const t = r.result.transaction('s', 'readwrite'), s = t.objectStore('s'); const q = s.get('v1'); q.onsuccess = () => { const d = q.result; d.S.items = d.S.items.map((i) => (i.t === 'frame' ? { ...i, page } : i)); d.S.skills = [{ name: 'SECRETSKILL', body: 'x' }]; s.put(d, 'v1'); PJ0 = d.pj; }; const p = s.get('projects'); p.onsuccess = () => { const v = p.result || { list: [{ id: PJ0, name: 'Client site', ts: 1 }], cur: PJ0 }; v.list[0].ctx = { ts: 1, list: [{ k: 'project', q: '', a: 'SECRETCTX' }] }; s.put(v, 'projects'); }; t.oncomplete = () => { r.result.close(); y(); }; }; })"""
def rect(a, x=500, y=330): a.keyboard.press('Escape'); a.keyboard.press('r'); a.mouse.move(x, y); a.mouse.down(); a.mouse.move(x + 160, y + 120, steps=3); a.mouse.up()
def say(a, t): a.wait_for_function("(t) => document.getElementById('say').textContent.includes(t)", arg=t)
def saved(a): a.wait_for_function("() => document.getElementById('svB').textContent === 'Saved'"); a.wait_for_timeout(400)
def item(a, t): a.click('#shBtn'); a.click(f'.menu >> text={t}')
def code(a): a.click('#cfgBtn'); a.fill('#cCode', 'studio-2027'); a.click('#cfg button[value=ok]')
try:
  with sync_playwright() as p:
    br = p.chromium.launch(executable_path=BIN, args=['--no-proxy-server']); cx = br.new_context(viewport={'width': 1440, 'height': 900}, device_scale_factor=2 if SHOTS else 1, permissions=['clipboard-read', 'clipboard-write']); cx.set_default_timeout(8000); route(cx)
    a = cx.new_page(); errs = []; a.on('pageerror', lambda e: errs.append(str(e))); a.goto(SITE + '/'); saved(a); rect(a); a.keyboard.press('t'); a.mouse.click(420, 250); a.wait_for_selector('#edit'); a.wait_for_timeout(200); a.keyboard.type('Hello team'); a.keyboard.press('Escape'); saved(a)
    a.goto('about:blank'); a.goto(SITE + '/share.html'); a.evaluate(PUT, [PAGE]); a.goto(SITE + '/'); saved(a)
    item(a, 'Create link'); ok('without an access code Settings open', a.is_visible('#cfg') and not keys()); a.click('#cNo'); code(a)
    keys('?down=1'); item(a, 'Create link'); say(a, 'Could not send'); a.click('#shBtn'); ok('a failed upload makes no link', a.locator('.menu >> text=Create link').count() == 1); a.keyboard.press('Escape'); keys('?down=0')
    a.click('#shBtn'); a.wait_for_timeout(500); shot(a, 'share-menu-1'); a.keyboard.press('Escape'); item(a, 'Create link'); say(a, 'Link copied'); url = a.evaluate('() => navigator.clipboard.readText()'); ok('the link is copied', url.startswith(SITE + '/s/') and len(keys()) == 2, (url, keys()))
    a.click('#shBtn'); a.wait_for_timeout(500); shot(a, 'share-menu-2'); a.keyboard.press('Escape'); item(a, 'Copy link'); say(a, 'Link copied')
    c2 = br.new_context(viewport={'width': 1440, 'height': 900}, device_scale_factor=2 if SHOTS else 1, permissions=['clipboard-read', 'clipboard-write']); c2.set_default_timeout(8000); route(c2); g = c2.new_page(); ge = []; g.on('pageerror', lambda e: ge.append(str(e))); g.goto(url); g.wait_for_selector('header:visible'); g.wait_for_timeout(500)
    f = g.frame_locator('#board iframe'); ok('a guest sees the board', f.locator('text=Hello team').count() == 1 and f.locator('svg rect').count() > 1); shot(g, 'viewer-board'); z = g.inner_text('#zoom button >> nth=1')
    g.click('[aria-label="Zoom in"]'); g.mouse.move(700, 400); g.mouse.down(); g.mouse.move(760, 430); g.mouse.up(); ok('zoom and drag work', g.inner_text('#zoom button >> nth=1') != z); g.click('[title=Fit]')
    g.click('[data-t=page]'); h = g.frame_locator('#page iframe'); h.locator('h1').wait_for(); ok('Result opens, its scripts do not run', h.locator('text=Built page').count() == 1 and g.evaluate("() => window.HACK === undefined && document.querySelector('#page iframe').contentDocument === null")); shot(g, 'viewer-result')
    g.click('#copy'); ok('a developer copies the code', 'Built page' in g.evaluate('() => navigator.clipboard.readText()'));
    with g.expect_download() as d: g.click('#save')
    ok('and downloads it', d.value.suggested_filename.endswith('.html'), d.value.suggested_filename); g.click('[data-t=brief]'); b = g.inner_text('#brief'); ok('the brief is there without context and skills', 'Hello team' in b and 'SECRET' not in b, b[:300]); shot(g, 'viewer-brief')
    raw = g.evaluate("async () => { const id = location.pathname.split('/').pop(), m = await (await fetch('/api/share?id=' + id)).json(), r = await fetch(`/api/share?id=${id}&v=${m.v}&n=0`); return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).text(); }"); ok('nor are they in the data', 'SECRET' not in raw and 'Hello team' in raw)
    ok('the project itself is untouched', a.evaluate("() => new Promise((y) => { const r = indexedDB.open('nabrosok', 1); r.onsuccess = () => { const s = r.result.transaction('s').objectStore('s'), q = s.get('v1'), p = s.get('projects'); p.onsuccess = () => y(q.result.S.skills[0]?.name + p.result.list[0].ctx.list[0].a); }; })") == 'SECRETSKILLSECRETCTX')
    a.keyboard.press('Escape'); a.keyboard.press('t'); a.mouse.click(420, 450); a.wait_for_selector('#edit'); a.wait_for_timeout(200); a.keyboard.type('Second round'); a.keyboard.press('Escape'); saved(a); g.reload(); g.wait_for_selector('header:visible'); f.locator('text=Hello team').wait_for(); old = f.locator('text=Second round').count()
    item(a, 'Update to the current version'); say(a, 'Updated'); g.reload(); f.locator('text=Second round').wait_for(); ok('later edits show only after Update, on the same link', old == 0 and len(keys()) == 2, keys())
    g.set_viewport_size({'width': 390, 'height': 844}); g.reload(); g.wait_for_selector('header:visible'); g.wait_for_timeout(400); ok('the viewer fits a phone', g.evaluate('() => document.documentElement.scrollWidth <= 390')); shot(g, 'viewer-phone')
    a.reload(); saved(a); item(a, 'Stop sharing'); say(a, 'Access closed'); g.reload(); g.wait_for_selector('text=This link is closed'); ok('a closed link opens for nobody', keys() == []); item(a, 'Create link'); say(a, 'Link copied'); n = len(keys()); a.click('#projBtn'); a.click('.menu >> text=New project'); a.fill('#nmI', 'Second'); a.keyboard.press('Enter'); a.wait_for_timeout(500); a.click('#projBtn'); a.click('.menu >> text=Client site'); a.wait_for_timeout(500)
    a.click('#projBtn'); a.click('.menu >> text=Delete this project'); a.click('.menu >> text=Yes, delete'); say(a, 'Project deleted'); ok('deleting a project closes its link', n == 2 and keys() == [], (n, keys())); ok('no page errors', not errs and not ge, (errs, ge)); br.close()
    x = p.chromium.launch_persistent_context(tempfile.mkdtemp(), executable_path=BIN, headless=True, channel=None if BIN else 'chromium', viewport={'width': 1440, 'height': 900}, args=[f'--disable-extensions-except={EXT}', f'--load-extension={EXT}', '--no-proxy-server']); x.set_default_timeout(8000); route(x)
    sw = x.service_workers[0] if x.service_workers else x.wait_for_event('serviceworker'); e = x.new_page(); e.goto(f'chrome-extension://{sw.url.split("/")[2]}/app.html'); saved(e); rect(e); saved(e); code(e); item(e, 'Create link'); e.wait_for_function("() => /Link copied|link is ready/.test(document.getElementById('say').textContent)")
    k = keys(); v = x.new_page(); v.goto(SITE + '/s/' + k[0].split('/')[1]); v.wait_for_selector('header:visible'); ok('the extension makes the same link', len(k) == 2 and v.locator('#board iframe').count() == 1); x.close()
finally: srv.kill()
print('PASS' if all(res) else 'FAILED', sum(res), '/', len(res)); sys.exit(not all(res))
