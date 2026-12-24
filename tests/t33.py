# Glass on floating parts: bends the picture behind it, survives moves, text stays readable, the artboard itself is untouched.
# Run: python3 tests/t33.py [path to nabro.html]. CHROME_BIN picks another Chrome binary.
import os, sys, pathlib
from playwright.sync_api import sync_playwright
PAGE = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else pathlib.Path(__file__).parent.parent / 'dist/nabro.html').resolve().as_uri()
res = []
def ok(n, b, x=''): res.append(bool(b)); print('ok  ' if b else 'FAIL', n, x if not b else '')
FILT = "(q) => getComputedStyle(document.querySelector(q)).backdropFilter"
# the worst case for dark text is a black picture: blend the panel over black and measure
WORST = """(q) => { const p = document.querySelector(q), lum = (c) => { const [r, g, b] = c.map((v) => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; }, num = (s) => s.match(/[\\d.]+/g).map(Number), m = num(getComputedStyle(p).backgroundColor), bg = lum([0, 1, 2].map((i) => m[i] * (m[3] ?? 1))); let low = 99;
 for (const e of p.querySelectorAll('*')) { if (![...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim())) continue; let b = e, own = false; for (; b !== p; b = b.parentElement) if (!/, 0\\)$/.test(getComputedStyle(b).backgroundColor)) { own = true; break; } if (own) continue; const f = lum(num(getComputedStyle(e).color)); low = Math.min(low, (bg + .05) / (f + .05)); } return low; }"""
with sync_playwright() as p:
    br = p.chromium.launch(executable_path=os.environ.get('CHROME_BIN'), args=['--no-proxy-server']); cx = br.new_context(viewport={'width': 1400, 'height': 860}); cx.set_default_timeout(6000); errs = []; a = cx.new_page(); w = a.wait_for_timeout
    a.on('pageerror', lambda e: errs.append(str(e))); a.goto(PAGE); w(700)
    ok('toolbars and the chat line are glass', all('url(' in a.evaluate(FILT, q) for q in ('#bar', '#zoomer', '#chat')), [a.evaluate(FILT, q) for q in ('#bar', '#zoomer', '#chat')])
    ok('panels, the artboard and the shelf are not', all(a.evaluate(FILT, q) == 'none' for q in ('#stage', '#world', '#tray') if a.locator(q).count()))
    a.set_viewport_size({'width': 1100, 'height': 700}); w(400); ok('glass survives a layout change', 'url(' in a.evaluate(FILT, '#bar'))
    n = lambda: a.evaluate("() => document.querySelectorAll('filter[id^=gl]').length"); k = n()
    for _ in range(5): a.click('#projBtn'); w(60); g = a.evaluate(FILT, '.menu'); a.keyboard.press('Escape'); w(60)
    ok('menus are glass and leave nothing behind', 'url(' in g and n() == k, (g, k, n()))
    a.click('#projBtn'); w(100); c = [a.evaluate(WORST, '.menu')]; a.click('.menu >> text=Project context'); w(200); c.append(a.evaluate(WORST, '#pgAsk')); ok('text keeps 4.5:1 even over black', min(c) >= 4.5, c); a.click('#askX')
    a.emulate_media(reduced_motion='reduce'); s = cx.new_cdp_session(a); s.send('Emulation.setEmulatedMedia', {'features': [{'name': 'prefers-reduced-transparency', 'value': 'reduce'}]}); w(100)
    ok('reduced transparency gives solid panels', a.evaluate(FILT, '#bar') == 'none' and a.evaluate("() => getComputedStyle(document.querySelector('#bar')).backgroundColor") == 'rgb(255, 255, 255)')
    ok('no page errors', not errs, errs); br.close()
print(sum(res), 'of', len(res)); sys.exit(0 if all(res) else 1)
