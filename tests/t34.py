# Link with Claude Code: the real server file, the real extension, JSON-RPC as Claude Code sends it.
# Run: python3 tests/t34.py [path to the unpacked extension]. CHROME_BIN picks another Chrome binary, SHOTS a folder for screenshots.
import os, sys, json, pathlib, subprocess, tempfile, threading, queue, urllib.request, urllib.error, re, base64
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).parent.parent; EXT = str(pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else ROOT / 'dist/nabrosok').resolve()); SHOTS = os.environ.get('SHOTS')
res = []; tmp = pathlib.Path(tempfile.mkdtemp())
def ok(n, b, x=''): res.append(bool(b)); print('ok  ' if b else 'FAIL', n, x if not b else '', flush=True)
class Server:
    def __init__(s, key):
        s.p = subprocess.Popen(['node', str(ROOT / 'dist/nabro-mcp.mjs')], stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, cwd=tmp, env={**os.environ, 'NABRO_KEY': key}); s.n = 0; s.q = queue.Queue(); s.port = 0
        threading.Thread(target=lambda: [s.q.put(l) for l in s.p.stdout], daemon=True).start(); s.port = int(re.search(r':(\d+)', s.p.stderr.readline()).group(1))
        s.info = s.rpc('initialize', {'protocolVersion': '2025-06-18', 'capabilities': {}, 'clientInfo': {'name': 't', 'version': '1'}}); s.p.stdin.write('{"jsonrpc":"2.0","method":"notifications/initialized"}\n'); s.p.stdin.flush()
    def rpc(s, m, params=None): s.n += 1; s.p.stdin.write(json.dumps({'jsonrpc': '2.0', 'id': s.n, 'method': m, 'params': params or {}}) + '\n'); s.p.stdin.flush(); r = json.loads(s.q.get(timeout=20)); assert r['id'] == s.n; return r
    def tool(s, name, **a): r = s.rpc('tools/call', {'name': name, 'arguments': a})['result']; return r, r['content'][0]['text'], bool(r.get('isError'))
    def close(s): s.p.stdin.close(); s.p.wait(5)
def http(port, path='/next', **h):
    try: return urllib.request.urlopen(urllib.request.Request(f'http://127.0.0.1:{port}{path}', headers=h), timeout=2).status
    except urllib.error.HTTPError as e: return e.code
    except Exception as e: return type(e).__name__
(tmp / 'CLAUDE.md').write_text('# Fernhill\nAccent #2F6B4F. UNIQUE-77'); (tmp / 'secret.env').write_text('KEY=1')
PTS = [{'group': 'project', 'text': 'Fernhill, handmade ceramics studio'}, {'group': 'style', 'text': 'Accent #2F6B4F'}, {'group': 'rules', 'text': 'No stock photos'}]
with sync_playwright() as p:
    cx = p.chromium.launch_persistent_context(str(tmp / 'prof'), **({'executable_path': os.environ['CHROME_BIN']} if os.environ.get('CHROME_BIN') else {'channel': 'chromium'}), headless=True, viewport={'width': 1280, 'height': 860}, device_scale_factor=2 if SHOTS else 1, args=['--no-proxy-server', f'--disable-extensions-except={EXT}', f'--load-extension={EXT}']); cx.set_default_timeout(6000)
    sw = cx.service_workers[0] if cx.service_workers else cx.wait_for_event('serviceworker'); url = f"chrome-extension://{sw.url.split('/')[2]}/app.html"; errs = []; a = cx.new_page(); w = a.wait_for_timeout; a.on('pageerror', lambda e: errs.append(str(e)))
    shot = lambda n: SHOTS and a.screenshot(path=f'{SHOTS}/{n}.png'); st = lambda: a.get_attribute('#lkSt', 'data-s'); menu = lambda t: (a.click('#projBtn'), a.click(f'.menu >> text={t}'), w(200))
    a.goto(url); w(900); reqs = []; a.on('request', lambda r: '127.0.0.1' in r.url and reqs.append(r.url)); w(4500); ok('nothing is contacted before the link is turned on', not reqs, reqs[:2])
    menu('Claude Code link'); cmd = a.inner_text('#lkCmd'); key = re.search(r'NABRO_KEY=(\w+)', cmd).group(1); ok('the command has a key and the page waits', len(key) == 36 and st() == 'wait', cmd); shot('link-wait')
    s = Server(key); ok('Claude Code gets the tools', s.info['result']['serverInfo']['name'] == 'nabro' and len(s.rpc('tools/list')['result']['tools']) == 5); a.wait_for_selector('#lkSt[data-s=on]', state='attached'); ok('the page connects by itself', True); shot('link-on'); a.click('#lnk >> text=Done') if a.locator('#lnk >> text=Done').count() else a.keyboard.press('Escape')
    ok('no key, a wrong key, a site or a foreign host get nothing', [http(s.port), http(s.port, **{'x-nabro-key': 'zz'}), http(s.port, **{'x-nabro-key': key, 'Origin': 'https://evil.example'}), http(s.port, **{'x-nabro-key': key, 'Host': 'evil.example'})] == [401, 401, 403, 403])
    _, t, e = s.tool('nabro_status'); ok('status names the project and the artboard', 'Open project: "Project 1"' in t and 'About 1' in t and not e, t)
    _, t, e = s.tool('nabro_set_context', points=PTS, files=['CLAUDE.md']); ok('context is written', not e and 'CLAUDE.md' in t, t)
    menu('Project context'); vals = lambda: a.evaluate("() => [...document.querySelectorAll('.qs textarea')].map(t => t.value)"); ok('the designer sees the points and the file', vals()[:3] == [x['text'] for x in PTS] and 'CLAUDE.md' in a.inner_text('#pgAsk'), vals()); shot('link-context')
    a.fill('.qs textarea >> nth=1', 'Accent #111111'); a.fill('#askMore', 'My own rule'); a.click('#pgAsk >> text=Save'); w(200)
    _, t, e = s.tool('nabro_set_context', points=[PTS[0], PTS[1], {'group': 'rules', 'text': 'No gradients'}]); _, c, _ = s.tool('nabro_read_context'); ok('a new sync keeps edits and own points, replaces the rest', 'Accent #111111' in t and all(x in c for x in ('Accent #111111', 'My own rule', 'No gradients', 'Fernhill')) and '2F6B4F' not in c and 'No stock' not in c, (t, c))
    menu('Project context'); a.fill('.qs textarea >> nth=0', 'Fernhill edited'); s.tool('nabro_set_context', points=PTS[:1]); w(200); ok('a sync under the open window does not lose typing', vals()[0] == 'Fernhill edited' and 'No gradients' not in vals(), vals()); a.click('#askX')
    a.reload(); w(900); r = s.tool('nabro_read_context'); ok('it reconnects after a reload and nothing is lost', 'Fernhill edited' in r[1] and 'CLAUDE.md' in r[1], r[1])
    ok('other files are refused', s.tool('nabro_set_context', points=[], files=['secret.env'])[2] and s.tool('nabro_set_context', points=[], files=['nope.md'])[2]); r = s.tool('nabro_set_context', project='Nope', points=PTS); ok('a wrong project name lists the real ones', r[2] and 'Project 1' in r[1], r[1])
    a.click('#vS'); a.keyboard.press('t'); a.mouse.click(600, 200); w(200); a.keyboard.type('Hello board'); a.keyboard.press('Escape'); w(200); r, t, e = s.tool('nabro_read_board'); ok('the board comes with a brief and a picture', 'Hello board' in t and 'Fernhill edited' in t and base64.b64decode(r['content'][1]['data'])[:2] == b'\xff\xd8', t[:300])
    r = s.tool('nabro_read_result'); ok('no page yet is explained', r[2] and 'No page' in r[1], r[1])
    a.evaluate("""() => new Promise((y) => { const r = indexedDB.open('nabrosok', 1); r.onsuccess = () => { const o = r.result.transaction('s', 'readwrite').objectStore('s'), q = o.get('p:p1'); q.onsuccess = () => { const d = q.result; d.S.items = d.S.items.map((i) => i.t === 'frame' ? { ...i, page: '<!doctype html><h1>Built 42</h1>', pts: 1 } : i); o.put(d, 'p:p1').onsuccess = y; }; }; })"""); a.reload(); w(900)
    r = s.tool('nabro_read_result', artboard='about 1'); f = re.search(r'saved to (\S+\.html)', r[1]); ok('the built page is saved as a file', f and 'Built 42' in pathlib.Path(f.group(1)).read_text(), r[1])
    s2 = Server(key); r = [s2.tool('nabro_status')[1], s.tool('nabro_status')[1]]; ok('a second Claude Code session works too', s2.port != s.port and all('Project 1' in t for t in r), (s.port, s2.port, r)); s2.close()
    s.close(); w(500); menu('Claude Code link'); w(300); ok('closing Claude Code is noticed', st() == 'wait', st()); s = Server('other'); a.wait_for_selector('#lkSt[data-s=bad]', state='attached'); ok('an old command is explained', True); shot('link-bad')
    a.click('#lnk >> text=Turn off'); w(200); reqs.clear(); w(4500); ok('off means off', not reqs, reqs[:2]); s.close(); ok('no page errors', not errs, errs); cx.close()
print(sum(res), 'of', len(res)); sys.exit(0 if all(res) else 1)
