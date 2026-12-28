# Windows: reference windows beside the artboard, any width and height, side by side or stacked, floating, full screen.
# Run: python3 tests/t31.py [path to nabro.html]. CHROME_BIN picks another Chrome binary, SHOTS=dir saves screenshots.
import os, sys, pathlib
from playwright.sync_api import sync_playwright
PAGE = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else pathlib.Path(__file__).parent.parent / 'dist/nabro.html').resolve().as_uri()
SHOTS = os.environ.get('SHOTS'); res = []
def ok(n, b, x=''): res.append(bool(b)); print('ok  ' if b else 'FAIL', n, x if not b else '')
SEED = """() => new Promise((y) => { const r = indexedDB.open('nabrosok', 1); r.onsuccess = () => { const t = r.result.transaction('tray', 'readwrite'), c = document.createElement('canvas'); c.width = 600; const g = c.getContext('2d');
 [['#f2d9c9', '#e0563a', 'Studio site', 900], ['#d6e4dc', '#2f5d50', 'Cards', 420], ['#dfe3f7', '#3048c0', 'Pricing', 760], ['#efe7d3', '#a37b22', 'Type', 420]].forEach(([b, f, n, h], k) => { c.height = h; g.fillStyle = b; g.fillRect(0, 0, 600, h); g.fillStyle = f; g.font = '700 64px Georgia'; g.fillText(n, 40, 110); g.fillRect(40, 150, 520, 160); for (let i = 0; i < 3; i++) g.fillRect(40 + i * 180, 340, 160, 50); for (let j = 0; j < 6; j++) g.fillRect(40, 440 + j * 60, 300 + 40 * (j % 3), 18); t.objectStore('tray').put({ id: 'k' + k, name: n, url: '', title: n, tags: [], ts: 9 - k, src: c.toDataURL(), w: 600, h }); }); t.oncomplete = y; }; })"""
with sync_playwright() as p:
    br = p.chromium.launch(executable_path=os.environ.get('CHROME_BIN'), args=['--no-proxy-server']); cx = br.new_context(viewport={'width': 1400, 'height': 860}); errs = []
    cx.route('https://ok.test/**', lambda r: r.fulfill(content_type='text/html', body='<body style="background:#dff">live site</body>')); a = cx.new_page(); a.set_default_timeout(4000); a.on('pageerror', lambda e: errs.append(str(e))); a.goto(PAGE); a.wait_for_timeout(500); a.evaluate(SEED); a.reload(); a.wait_for_timeout(800)
    w = a.wait_for_timeout; shot = lambda n: SHOTS and a.screenshot(path=f'{SHOTS}/{n}.png'); B = lambda s: a.locator(s).first.bounding_box(); W = lambda k: a.locator('.rw').nth(k)
    def drag(x, y, dx, dy, drop=True): a.mouse.move(x, y); a.mouse.down(); a.mouse.move(x + dx / 2, y + dy / 2, steps=3); a.mouse.move(x + dx, y + dy, steps=3); drop and a.mouse.up(); w(150)
    def corner(s, dx, dy): b = B(s); drag(b['x'] + b['width'] - 5, b['y'] + b['height'] - 5, dx, dy)
    # the artboard itself gives way
    b0 = B('#board'); drag(b0['x'] + b0['width'] - 3, b0['y'] + 300, -330, 0); b1 = B('#board'); ok('the artboard narrows from its right edge and frees a place for windows', b1['width'] < b0['width'] - 280 and a.locator('#refs .rwadd').is_visible(), (b0, b1))
    # from the shelf menu and by dragging a card
    a.locator('#refs .rwadd').click(); a.click('.menu >> text=From the shelf'); w(150); shot('w0'); a.locator('.rwpick button').first.click(); w(200); ok('a shelf image opens as a window right of the artboard', a.locator('#refs .rw').count() == 1 and B('.rw')['x'] > B('#board')['x'] + B('#board')['width'])
    c = B('.card:nth-child(2) .pic'); t = B('#refs .rwadd'); drag(c['x'] + 40, c['y'] + 40, t['x'] + 60 - c['x'] - 40, t['y'] + 40 - c['y'] - 40); ok('a card dragged there becomes the second window, below', a.locator('#refs .rw').count() == 2 and W(1).bounding_box()['y'] > W(0).bounding_box()['y'] + 50); shot('w1')
    # width and height
    r0 = B('.rw'); corner('.rw', -170, -110); r1 = B('.rw'); ok('the corner makes a window narrower and lower at once', abs(r0['width'] - r1['width'] - 170) < 4 and abs(r0['height'] - r1['height'] - 110) < 4, (r0, r1))
    r1 = W(1).bounding_box(); a.mouse.move(r1['x'] + r1['width'] - 3, r1['y'] + 80); a.mouse.down(); a.mouse.move(r1['x'] + 140, r1['y'] + 80, steps=4); a.mouse.up(); w(150); x, y = W(0).bounding_box(), W(1).bounding_box()
    ok('two small cards stand side by side', abs(x['y'] - y['y']) < 3 and y['x'] >= x['x'] + x['width'], (x, y))
    s = B('#splitR'); drag(s['x'] + 5, s['y'] + 200, -160, 0); ok('the column of windows gets wider', B('#refs')['width'] > 440)
    # sites
    a.click('#meB'); a.click('.menu >> text=Add a window'); a.wait_for_timeout(60); a.fill('.menu input', 'ok.test'); a.keyboard.press('Enter'); w(600); ok('a site that allows it opens live', a.frame_locator('.rw iframe').locator('body').inner_text() == 'live site')
    a.click('#meB'); a.click('.menu >> text=Add a window'); a.wait_for_timeout(60); a.fill('.menu input', 'https://dribbble.com/shots'); a.keyboard.press('Enter'); w(200); ok('a site that forbids it says so and offers a tab', 'does not allow' in W(3).inner_text() and a.locator('.rw >> text=Open in a tab').last.is_visible()); shot('w2')
    # full width and back
    q = W(0).bounding_box(); W(0).locator('.rwm').click(); w(150); f = W(0).bounding_box(); shot('w3'); ok('one button gives a window the whole screen', f['width'] == 1380 and f['height'] == 840, f); W(0).locator('.rwm').click(); w(150); ok('and the same button puts it back', W(0).bounding_box() == q)
    W(0).locator('.rwm').click(); a.keyboard.press('Escape'); w(500); ok('Esc puts it back too', W(0).bounding_box() == q)
    # anywhere on the screen
    h = W(0).bounding_box(); drag(h['x'] + 30, h['y'] + 14, 300 - h['x'], 260 - h['y']); fl = a.locator('#floats .rw'); g = fl.bounding_box(); ok('a window dragged over the artboard floats there', fl.count() == 1 and 250 < g['x'] < 350, g)
    drag(g['x'] + 2, g['y'] + 60, -90, 0); g2 = fl.bounding_box(); ok('a floating window grows from the left edge too', abs(g2['width'] - g['width'] - 90) < 4 and abs(g2['x'] + 90 - g['x']) < 4, (g, g2)); shot('w4')
    n = a.locator('.rw').count(); a.reload(); w(900); ok('the layout survives a reload', a.locator('.rw').count() == n and abs(fl.bounding_box()['x'] - g2['x']) < 2 and abs(B('#refs')['width'] - 480) < 40, B('#refs'))
    sh = B('#side'); drag(g2['x'] + 60, g2['y'] + 14, 900 - g2['x'] - 60, sh['y'] + 100 - g2['y'] - 14); ok('dropped on the shelf row it stands beside the shelf', a.locator('#side .rw').count() == 1 and abs(B('#side .rw')['y'] - B('#tray')['y']) < 3, B('#tray'))
    t0 = B('#tray'); drag(t0['x'] + t0['width'] - 3, t0['y'] + 100, -400, 0); ok('the shelf narrows as well', B('#tray')['width'] < t0['width'] - 350, (t0, B('#tray'))); shot('w5')
    b = a.locator('#side .rw img').bounding_box(); k = a.evaluate("() => document.querySelectorAll('#world > *').length"); drag(b['x'] + 30, b['y'] + 30, 300 - b['x'], 300 - b['y']); w(300); ok('the image goes from the window onto the artboard', a.evaluate("() => document.querySelectorAll('#world > *').length") > k)
    a.locator('#side .rw [aria-label="Close window"]').click(); w(150); ok('close', a.locator('#side .rw').count() == 0); shot('w7'); a.click('#say button'); w(150); ok('and undo', a.locator('#side .rw').count() == 1)
    a.click('#meB'); a.click('.menu >> text=Add a window'); a.wait_for_timeout(60); a.click('.menu >> text=Built page'); w(200); ok('the built page can stand next to the board', a.locator('.rwb.pg').is_visible() and a.locator('#stage').is_visible())
    a.click('#maxB'); w(500); ok('the artboard takes the full width with one button', B('#board')['width'] == 1380); a.click('#maxB'); w(500)
    a.set_viewport_size({'width': 390, 'height': 800}); w(400); shot('w6'); ok('on a narrow panel windows line up in a row under the artboard', B('#refs')['y'] > B('#board')['y'] + B('#board')['height'] - 1 and B('#board')['height'] > 200 and a.evaluate("document.documentElement.scrollWidth") <= 390, (B('#refs'), B('#board')))
    # 0.22.6: Nabro next to another site is about 760 px wide, and there everything works as on a wide screen
    a.close(); cx = br.new_context(viewport={'width': 764, 'height': 920}); a = cx.new_page(); a.set_default_timeout(4000); a.on('pageerror', lambda e: errs.append(str(e))); a.goto(PAGE); w = a.wait_for_timeout; w(800);
    b0, t0 = B('#board'), B('#tray'); mid = lambda s: (B(s)['x'] + B(s)['width'] / 2, B(s)['y'] + B(s)['height'] / 2); drag(*mid('#boardLeft'), 90, 0); drag(*mid('#trayLeft'), 120, 0); drag(*mid('#tray > .rz.s'), 0, -70); b1, t1 = B('#board'), B('#tray'); shot('w7')
    ok('a 764 px frame has the handles: left, right and bottom', a.locator('#maxB').is_visible() and abs(b1['x'] - b0['x'] - 90) < 3 and abs(t1['x'] - t0['x'] - 120) < 3 and abs(t0['y'] + t0['height'] - t1['y'] - t1['height'] - 70) < 6, (b0, b1, t0, t1))
    a.click('#maxB'); w(600); full = B('#board'); ok('full screen hides the other windows and says how to get them back', full['x'] == 10 and full['width'] == 744 and not a.locator('#tray').is_visible() and a.locator('#shelfBtn').is_visible(), full); a.click('#shelfBtn'); w(500); ok('the shelf button brings them back at their size', B('#board') == b1 and B('#tray') == t1, (B('#board'), B('#tray')))
    a.click('#meB'); a.click('.menu >> text=Window layout'); w(60); a.click('.menu >> text=Reset window sizes'); w(500); ok('one line puts all sizes back', B('#board') == b0 and B('#tray')['width'] == t0['width'], (B('#board'), B('#tray')))
    ok('no page errors', not errs, errs); br.close()
print(sum(res), 'of', len(res)); sys.exit(0 if all(res) else 1)
