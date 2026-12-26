# Liquid Glass: the library's glass, lens, menus and form controls on Nabro's own markup. The artboard itself stays untouched, and without WebGL there is a plain look.
# Run: python3 tests/t33.py [path to nabro.html]. CHROME_BIN picks another Chrome binary, SHOTS a folder for screenshots.
import os, sys, pathlib
from playwright.sync_api import sync_playwright
PAGE = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else pathlib.Path(__file__).parent.parent / 'dist/nabro.html').resolve().as_uri(); SHOTS = os.environ.get('SHOTS')
res = []
def ok(n, b, x=''): res.append(bool(b)); print('ok  ' if b else 'FAIL', n, x if not b else '', flush=True)
READY = "(q) => [...document.querySelectorAll(q)].filter((n) => n.offsetWidth).every((n) => n.hasAttribute('data-glass-ready') && [...n.children].some((c) => c.tagName === 'CANVAS' && c.width > 0))"
HOSTS = '#bar, #zoomer, #chat, .seg, #projBtn, #frameBtn, #skillBtn, #give, .hg'
BLACK = "() => new Promise((y) => { const c = document.createElement('canvas'); c.width = 900; c.height = 900; c.getContext('2d').fillRect(0, 0, 900, 900); c.toBlob((b) => { const d = new DataTransfer(); d.items.add(new File([b], 'k.png', { type: 'image/png' })); const t = document.elementFromPoint(700, 420); for (const k of ['dragenter', 'dragover', 'drop']) t.dispatchEvent(new DragEvent(k, { dataTransfer: d, bubbles: true, cancelable: true, clientX: 700, clientY: 420 })); y(); }); })"
def till(f, n=60):
    while not f() and n: n -= 1; a.wait_for_timeout(200)
with sync_playwright() as p:
    br = p.chromium.launch(executable_path=os.environ.get('CHROME_BIN'), args=['--no-proxy-server', '--enable-unsafe-swiftshader']); cx = br.new_context(viewport={'width': 1400, 'height': 860}); cx.set_default_timeout(12000); cx.add_init_script("try { localStorage.glass = '1'; } catch {}"); errs = []; a = cx.new_page(); w = a.wait_for_timeout
    a.on('pageerror', lambda e: errs.append(str(e))); a.goto(PAGE); till(lambda: a.evaluate(READY, HOSTS))
    ok('header, toolbar, tabs and the chat line are glass', a.evaluate(READY, HOSTS)); ok('the artboard and the shelf are not', not a.evaluate("() => !!document.querySelector('#stage[data-glass-host], #world [data-glass-host], #cards[data-glass-host]')"))
    ok('icons come from one set', a.evaluate("() => [...document.querySelectorAll('#app button svg')].every((s) => s.getAttribute('viewBox') === '0 0 24 24')"))
    on = lambda q: a.evaluate("(q) => [...document.querySelectorAll(q + ' button')].filter((b) => b.querySelector('[data-glass-highlight]')).map((b) => b.id || b.dataset.tool)", q)
    a.keyboard.press('t'); w(100); r = on('#bar'); a.keyboard.press('v'); a.click('#tLib'); w(100); ok('the lens follows the tool and the tab', r == ['text'] and on('#bar') == ['move'] and on('#sideSeg') == ['tLib'], (r, on('#bar'), on('#sideSeg'))); a.click('#tTray')
    n = lambda: a.evaluate("() => [document.querySelectorAll('.mn').length, [...NBG.hosts()].length]"); k = n()
    for _ in range(3): a.click('#projBtn'); w(250); a.keyboard.press('Escape'); w(150)
    a.click('#shapes'); w(300); alone = a.locator('.menu.alone').count(); a.keyboard.press('Escape'); till(lambda: not a.locator('.mn').count()); ok('menus open from their button and leave nothing behind', alone == 1 and n() == k, (k, n()))
    a.click('#projBtn'); a.click('.menu >> text=New project') if a.locator('.menu >> text=New project').count() else a.keyboard.press('Escape'); w(200); a.keyboard.press('Escape'); w(200)
    a.click('#cfgBtn'); w(300); a.click('#cfg .gsel button >> nth=0'); a.click('#cfg [role=option] >> text=Haiku'); w(200); v = a.eval_on_selector('#cModel', 'n => n.value'); a.evaluate("() => { document.getElementById('cModel').value = 'claude-opus-5-6'; }"); w(200)
    ok('a glass select and the native one stay in step', v == 'claude-haiku-5-5' and 'Opus' in a.inner_text('#cfg .gsel button >> nth=0'), (v, a.inner_text('#cfg .gsel button >> nth=0'))); SHOTS and a.screenshot(path=f'{SHOTS}/glass-settings.png'); a.click('#cNo'); w(200)
    a.keyboard.press('n'); a.click('#cm .cmM .gchk button'); w(200); c1 = a.is_checked('#cmM') and a.is_visible('#cmA'); a.click('#cm .cmM span:text("animation")'); w(200); ok('a glass checkbox works, by its label too', c1 and not a.is_checked('#cmM') and a.locator('#cm .gchk').count() == 1, (c1, a.locator('#cm .gchk').count())); a.keyboard.press('Escape')
    a.evaluate(BLACK); w(900); a.mouse.click(300, 700); px = a.evaluate("async () => { const m = document.querySelector('#world image'); return [getComputedStyle(document.getElementById('mir')).filter, getComputedStyle(m).filter, getComputedStyle(m).opacity, document.getElementById('mir').getContext('2d').getImageData(300, 200, 1, 1).data.join()]; }")
    ok('the picture is shown as it is, its copy for the glass is hidden', px[0] == 'opacity(0)' and px[1] == 'none' and px[2] == '1', px); a.evaluate("() => { for (let k = 0; k < 6; k++) document.getElementById('svg').dispatchEvent(new WheelEvent('wheel', { deltaY: 40, bubbles: true, cancelable: true })); }"); w(1500); SHOTS and a.screenshot(path=f'{SHOTS}/glass-black.png')
    t = a.evaluate("() => { const c = document.getElementById('chat'); return [c.dataset.glassTone, getComputedStyle(document.getElementById('sayIn')).color]; }"); ok('over black the text turns light with the glass', t[0] != 'dark' or t[1] == 'rgb(255, 255, 255)', t)
    ok('no page errors', not errs, errs); cx.close()
    cx = br.new_context(viewport={'width': 1400, 'height': 860}); a = cx.new_page(); s = cx.new_cdp_session(a); s.send('Emulation.setEmulatedMedia', {'features': [{'name': 'prefers-reduced-transparency', 'value': 'reduce'}]}); a.goto(PAGE); a.wait_for_timeout(400)
    ok('reduced transparency gives solid panels', a.evaluate("() => { const c = getComputedStyle(document.querySelector('#bar')); return [NBG.on, c.backdropFilter, c.backgroundColor].join(); }") == 'false,none,rgb(255, 255, 255)'); br.close()
print(sum(res), 'of', len(res)); sys.exit(0 if all(res) else 1)
