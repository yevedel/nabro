# Saving: the last edit survives closing the tab and a killed browser, two windows do not wipe each other, a failed read or write loses nothing,
# history, deleted projects, a copy in a file, and data left by 0.21.
# Run: python3 tests/t36.py [part ...], parts: close windows fail history file upgrade. CHROME_BIN picks another Chrome binary, OLD a 0.21 nabro.html, SHOTS a folder for screenshots.
import os, sys, json, pathlib, tempfile, threading, http.server, signal, subprocess, time
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).parent.parent; EXT = str(ROOT / 'dist/nabrosok'); SHOTS = os.environ.get('SHOTS'); BIN = os.environ.get('CHROME_BIN'); parts = sys.argv[1:] or ['close', 'windows', 'fail', 'history', 'file', 'upgrade']; res = []
def ok(n, b, x=''): res.append(bool(b)); print('ok  ' if b else 'FAIL', n, x if not b else '', flush=True)
PAGE = {'html': (ROOT / 'dist/nabro.html').read_bytes()}
class H(http.server.BaseHTTPRequestHandler):
    def do_GET(s): s.send_response(200); s.send_header('Content-Type', 'text/html; charset=utf-8'); s.end_headers(); s.wfile.write(PAGE['html'])
    def log_message(s, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), H); threading.Thread(target=srv.serve_forever, daemon=True).start(); U = f'http://127.0.0.1:{srv.server_port}/'
DB = """() => new Promise((y, n) => { const r = indexedDB.open('nabrosok', 1); r.onerror = () => n(r.error); r.onsuccess = () => { const d = r.result, t = d.transaction('s', 'readwrite'), s = t.objectStore('s'); const q = (FN)(s); t.oncomplete = () => { d.close(); y(q && q.result); }; t.onabort = () => n(t.error); }; })"""
db = lambda a, f: a.evaluate(DB.replace('FN', f))  # an extension page allows no eval
keys = lambda a: db(a, "(s) => s.getAllKeys()"); items = lambda a, k='v1': (db(a, f"(s) => s.get({json.dumps(k)})") or {}).get('S', {}).get('items', [])
dom = lambda a: a.locator('#world [data-id]').count(); say = lambda a: a.inner_text('#say') if a.is_visible('#say') else ''
def rect(a, x=500, y=330): a.keyboard.press('Escape'); a.keyboard.press('r'); a.mouse.move(x, y); a.mouse.down(); a.mouse.move(x + 60, y + 50, steps=3); a.mouse.up()
def ready(a): a.wait_for_function("() => document.getElementById('svB').textContent === 'Saved'"); a.wait_for_timeout(150)
def tab(cx, url=U, init=None):
    a = cx.new_page(); a.set_default_timeout(8000); a.errs = []; a.on('pageerror', lambda e: a.errs.append(str(e)))
    if init: a.add_init_script(init)
    a.goto(url); return a
def settle(a, ms=700): a.wait_for_timeout(ms)
def pmenu(a, t): a.click('#projBtn'); a.click(f'.menu >> text={t}')
def new_project(a, n): pmenu(a, 'New project'); a.fill('#nmI', n); a.keyboard.press('Enter'); a.wait_for_function("(n) => document.querySelector('#projBtn span').textContent === n", arg=n); settle(a, 300)

with sync_playwright() as p:
    launch = lambda: p.chromium.launch(executable_path=BIN, args=['--no-proxy-server']); view = {'width': 1440, 'height': 900}
    if 'close' in parts:
        prof = tempfile.mkdtemp()
        def ext():
            cx = p.chromium.launch_persistent_context(prof, **({'executable_path': BIN} if BIN else {'channel': 'chromium'}), headless=True, viewport=view, args=['--no-proxy-server', f'--disable-extensions-except={EXT}', f'--load-extension={EXT}']); sw = cx.service_workers[0] if cx.service_workers else cx.wait_for_event('serviceworker'); return cx, f"chrome-extension://{sw.url.split('/')[2]}/app.html"
        cx, X = ext(); a = tab(cx, X); ready(a)
        # a heavy project, about 40 MB, the size of a few imported pages
        db(a, """(s) => { const b = Array.from({ length: 2e5 }, () => String.fromCharCode(65 + Math.random() * 26 | 0)).join('').repeat(10), it = [{ id: 1, t: 'frame', x: 0, y: 0, w: 1440, h: 2200, name: 'Big' }]; for (let i = 2; i < 22; i++) it.push({ id: i, t: 'img', x: i * 40, y: 1500, w: 30, h: 30, src: 'data:image/png;base64,' + i + b }); s.put({ S: { items: it, notes: [], skills: [] }, nid: 30, cur: 1, split: .68, swapped: false, pj: 'p1', rev: 'big' }, 'v1'); s.put({ rev: 'big', pj: 'p1' }, 'v1m'); }""")
        a.reload(); ready(a); n = dom(a); bad = []
        for k in range(5):
            rect(a, 420 + k * 70); a.close(); a = tab(cx, X); ready(a); n += 1
            if dom(a) != n: bad.append((k, dom(a), n)); n = dom(a)
        ok('extension, 40 MB: an edit made right before closing the tab is there, 5 of 5', not bad, bad)
        rect(a, 800); a.reload(); ready(a); n += 1; ok('and right before a reload', dom(a) == n, (dom(a), n))
        a.keyboard.press('Escape'); a.keyboard.press('t'); a.mouse.click(900, 250); settle(a, 200); a.keyboard.type('Half typed'); settle(a, 200); a.close(); a = tab(cx, X); ready(a); ok('text still being typed is kept', 'Half typed' in ' '.join(a.locator('#world text').all_text_contents()), a.locator('#world text').all_text_contents()); n = dom(a)
        a.keyboard.press('Escape'); a.keyboard.press('t'); a.mouse.click(300, 250); a.wait_for_selector('#edit'); a.keyboard.type('Reloaded'); a.reload(); ready(a); ok('a reload in the middle of typing too', 'Reloaded' in ' '.join(a.locator('#world text').all_text_contents()), (a.locator('#world text').all_text_contents(), [k for k in keys(a) if str(k)[0] in 'jh'], [(i['id'], i.get('text')) for i in items(a) if i['t'] == 'text'])); n = dom(a)
        rect(a, 960); settle(a, 2000); pids = [int(x) for x in subprocess.run(['pgrep', '-f', prof], capture_output=True, text=True).stdout.split()]
        for q in pids:
            try: os.kill(q, signal.SIGKILL)
            except ProcessLookupError: pass
        try: cx.close()
        except Exception: pass
        time.sleep(.5); pathlib.Path(prof, 'SingletonLock').unlink(missing_ok=True); cx, X = ext(); a = tab(cx, X); ready(a); ok('a killed browser keeps everything older than two seconds', dom(a) == n + 1, (dom(a), n + 1)); ok('no page errors', not a.errs, a.errs); cx.close()
    if 'windows' in parts:
        b = launch(); cx = b.new_context(viewport=view); a = tab(cx); ready(a); c = tab(cx); ready(c)
        for k in range(4): rect(a, 450 + k * 70)
        settle(a); ok('the second window shows the edits of the first', dom(c) == 5, dom(c)); rect(c, 850); settle(c); ok('and saves on top of them', len(items(a)) == 6 and dom(a) == 6, len(items(a)))
        # two edits at the same moment: one wins, the other stays in history
        a.keyboard.press('r'); c.keyboard.press('r')
        for q, x in ((a, 500), (c, 700)): q.mouse.move(x, 500); q.mouse.down(); q.mouse.move(x + 50, 540, steps=2)
        a.mouse.up(); c.mouse.up(); settle(a, 1200); K = [k for k in keys(a) if ':w:' in str(k)]; ok('edits at the same moment: the live copy has one, history has the other', len(items(a)) == 7 and len(K) == 1 and len(items(a, K[0])) == 7, (len(items(a)), K)); ok('and it says so', 'another window' in say(a) + say(c), (say(a), say(c)))
        new_project(a, 'Second'); settle(a); ok('a new project opens in both windows', c.inner_text('#projBtn span') == 'Second' and dom(c) == 1, (c.inner_text('#projBtn span'), dom(c))); c.keyboard.press('Control+z'); settle(c, 400); ok('undo in the other window does not bring the old project into it', dom(c) == 1 and len(items(c)) == 1, dom(c))
        # one window switches while the other is in the middle of a drag
        c.keyboard.press('r'); c.mouse.move(500, 400); c.mouse.down(); c.mouse.move(560, 450, steps=2); pmenu(a, 'Project 1'); settle(a); c.mouse.up(); settle(c, 2200); ok('an edit finished after the switch lands in its own project', len(items(a)) == 7 and len(items(a, next(k for k in keys(a) if str(k).startswith('p:') and k != 'p:p1'))) == 2, [len(items(a, k)) for k in keys(a) if str(k).startswith('p:')]); ok('then that window follows', c.inner_text('#projBtn span') == 'Project 1' and dom(c) == 7, (c.inner_text('#projBtn span'), dom(c)))
        ok('no page errors', not a.errs + c.errs, a.errs + c.errs); b.close()
    if 'fail' in parts:
        b = launch(); cx = b.new_context(viewport=view); a = tab(cx); ready(a); rect(a); rect(a, 650); settle(a); a.close()
        a = tab(cx, init="const g = IDBObjectStore.prototype.get; let n = 0; IDBObjectStore.prototype.get = function (k) { if (k === 'v1' && n++ < 2) throw new Error('disk'); return g.call(this, k); }"); ready(a); ok('a read that fails twice is tried again', dom(a) == 3, dom(a)); a.close()
        a = tab(cx, init="const g = IDBObjectStore.prototype.get; IDBObjectStore.prototype.get = function (k) { if (k === 'v1' && !window.fine) throw new Error('disk'); return g.call(this, k); }"); a.wait_for_function("() => document.getElementById('svB').textContent === 'Not saved'", timeout=9000); rect(a); settle(a, 900); a.evaluate('window.fine = 1'); ok('if it never reads, nothing is written over the saved work', len(items(a)) == 3 and 'Reload' in say(a), (len(items(a)), say(a))); a.close()
        a = tab(cx, init="const u = IDBObjectStore.prototype.put; IDBObjectStore.prototype.put = function (v, k) { if (window.full) { this.transaction.abort(); throw new DOMException('no space', 'QuotaExceededError'); } return u.call(this, v, k); }"); ready(a); a.evaluate('window.full = 1'); rect(a, 800); settle(a, 600); ok('no space: a red mark and a message that stays', a.inner_text('#svB') == 'Not saved' and 'Could not save' in say(a), say(a)); SHOTS and a.screenshot(path=f'{SHOTS}/save-failed.png'); a.evaluate('window.full = 0'); a.wait_for_function("() => document.getElementById('svB').textContent === 'Saved'", timeout=9000); ok('it saves by itself once there is space', len(items(a)) == 4, len(items(a))); b.close()
    if 'history' in parts:
        b = launch(); cx = b.new_context(viewport=view); a = tab(cx); ready(a); rect(a); rect(a, 650); a.keyboard.press('Control+s'); settle(a); ok('Cmd+S keeps a version', any(':s:' in str(k) for k in keys(a)) and 'Saved' in say(a), keys(a))
        a.keyboard.press('Control+a'); a.keyboard.press('Delete'); settle(a); ok('everything is deleted', dom(a) == 1, dom(a)); a.click('#meB'); a.click('.menu >> text=Version history'); SHOTS and a.screenshot(path=f'{SHOTS}/history.png'); a.click('.menu >> text=saved by hand'); settle(a); ok('the version comes back', dom(a) == 3 and len(items(a)) == 3, dom(a)); rect(a, 800); settle(a, 400); I = [i['id'] for i in items(a)]; ok('new layers get their own ids', len(set(I)) == len(I) == 4, I)
        db(a, "(s) => { for (let i = 0; i < 30; i++) s.put({ S: { items: [] } }, 'h:p1:' + String(Date.now() - 864e5 * 3 - i * 6e4).padStart(13, '0') + ':a:3:1'); }"); a.keyboard.press('Control+s'); settle(a); H1 = [k for k in keys(a) if str(k).startswith('h:')]; ok('old versions are thinned out, the newest stay', 8 <= len(H1) <= 11 and sum(':s:' in k for k in H1) == 2, H1)
        new_project(a, 'Trash me'); rect(a); settle(a); pmenu(a, 'Delete this project'); a.click('.menu >> text=Yes, delete'); settle(a); ok('a deleted project leaves the list', a.inner_text('#projBtn span') == 'Project 1' and dom(a) == 4, dom(a)); a.click('#meB'); a.click('.menu >> text=Version history'); a.click('.menu >> text=Trash me'); settle(a); ok('and can be brought back', a.inner_text('#projBtn span') == 'Trash me' and dom(a) == 2, (a.inner_text('#projBtn span'), dom(a))); ok('no page errors', not a.errs, a.errs)
        a.set_viewport_size({'width': 620, 'height': 800}); a.click('#projBtn'); a.click('.menu >> text=History and copies'); a.wait_for_selector('.menu >> text=Download a copy'); ok('in a narrow panel history opens from the project menu', a.locator('.menu >> text=Download a copy').count() == 1); b.close()
    if 'file' in parts:
        b = launch(); cx = b.new_context(viewport=view); a = tab(cx); ready(a); rect(a); rect(a, 650); settle(a); a.click('#meB'); a.click('.menu >> text=Version history')
        with a.expect_download() as d: a.click('.menu >> text=Download a copy')
        f = pathlib.Path(tempfile.mkdtemp(), 'x.nabro'); d.value.save_as(f); D = json.loads(f.read_text()); ok('the copy has the project', D['name'] == 'Project 1' and len(D['S']['items']) == 3 and d.value.suggested_filename.endswith('.nabro'), d.value.suggested_filename); cx.close()
        cx = b.new_context(viewport=view); a = tab(cx); ready(a); rect(a); settle(a); put = lambda q: (f.write_text(json.dumps(q)), a.set_input_files('input[accept^=".nabro"]', str(f)), settle(a, 900)); D['name'] = 'From file'; put(D); ok('on another computer it opens as a new project', a.inner_text('#projBtn span') == 'From file' and dom(a) == 3, dom(a)); ok('the project that was there is untouched', len(items(a, 'p:p1')) == 2)
        E = json.loads(json.dumps(D)); E['name'] = 'Evil'; E['S']['items'] += [{'id': 90, 't': 'fig', 'x': 0, 'y': 0, 'w': 50, 'h': 50, 'vw': 50, 'vh': 50, 'svg': '<image href="x" onerror="window.pwn=1"/><rect width="9" height="9" fill="#f00"/><script>window.pwn=2</script><foreignObject><img src=x onerror="window.pwn=3"></foreignObject>'}, {'id': 91, 't': 'rect', 'x': 0, 'y': 0, 'w': 50, 'h': 50, 'fill': '"/><image href="x" onerror="window.pwn=4"/><rect fill="'}, {'id': 92, 't': 'ellipse', 'x': 60, 'y': 0, 'w': '9"><image href=x onerror="window.pwn=5"/>', 'h': 50}]; put(E); ok('markup hidden in a file does not run, the drawing stays', a.evaluate('window.pwn') is None and dom(a) == 5 and a.locator('#world rect[fill="#f00"]').count() == 1, (a.evaluate('window.pwn'), dom(a)))
        n = len(a.evaluate("() => [...document.querySelectorAll('#world [data-id]')].map((e) => e.dataset.id)")); f.write_text('{"a":1}'); a.set_input_files('input[accept^=".nabro"]', str(f)); settle(a, 300); ok('any other file is refused', 'not a copy' in say(a) and dom(a) == n, say(a)); ok('no page errors', not a.errs, a.errs); b.close()
    if 'upgrade' in parts:
        old = os.environ.get('OLD'); PAGE['html'] = pathlib.Path(old).read_bytes() if old else subprocess.run(['git', 'show', '175865c:dist/nabro.html'], cwd=ROOT, capture_output=True, check=True).stdout
        b = launch(); cx = b.new_context(viewport=view); a = tab(cx); settle(a, 800); rect(a); settle(a); pmenu(a, 'New project'); a.fill('#nmI', 'Two'); a.keyboard.press('Enter'); settle(a); rect(a); rect(a, 650); settle(a); pmenu(a, 'Project 1'); settle(a); rect(a, 800); rect(a, 900); settle(a)
        db(a, "(s) => { const q = s.get('v1'); q.onsuccess = () => s.put(q.result, 'p:lost1'); }"); PAGE['html'] = (ROOT / 'dist/nabro.html').read_bytes(); a.reload(); ready(a); settle(a, 400)
        ok('work from 0.21 opens as it was', dom(a) == 4 and a.inner_text('#projBtn span') == 'Project 1', dom(a)); ok('an older copy of it goes to history', any(':o:' in str(k) for k in keys(a)), keys(a)); a.click('#projBtn'); ok('a project that fell off the list is found', a.locator('.menu >> text=Recovered project 1').count() == 1); a.click('.menu >> text=Two'); settle(a); ok('the other project is whole', dom(a) == 3, dom(a)); pmenu(a, 'Recovered project 1'); settle(a); ok('so is the found one', dom(a) == 4, dom(a)); ok('no page errors', not a.errs, a.errs); b.close()
print(sum(res), 'of', len(res)); sys.exit(0 if res and all(res) else 1)
