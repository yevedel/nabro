import sys; sys.path.insert(0,'/tmp/x'); import srv
from playwright.sync_api import sync_playwright
res=[]
def ok(n,b,x=''): res.append(bool(b)); print('ok  ' if b else 'FAIL',n,x if not b else '')
with sync_playwright() as p:
    br=p.chromium.launch(args=['--no-proxy-server']); cx=br.new_context(viewport={'width':1400,'height':860}); errs=[]; ap=cx.new_page(); ap.on('pageerror',lambda e:errs.append(str(e))); ap.goto('file:///home/claude/nabrosok.html'); ap.wait_for_timeout(500); ap.evaluate("localStorage.dock13='1';localStorage.dockV='0'"); ap.reload(); ap.wait_for_timeout(800)
    bb=lambda s:ap.locator(s).bounding_box()
    b,s=bb('#board'),bb('#side'); ok('default: tray on the right',s['x']>b['x']+b['width']-1 and abs(s['height']-b['height'])<2)
    def pick(t): ap.click('#bgrip'); ap.click(f'.menu >> text={t}'); ap.wait_for_timeout(250)
    pick('Снизу'); b,s=bb('#board'),bb('#side'); ok('bottom: full width under the artboard',s['y']>b['y']+b['height']-1 and s['width']>1300 and b['width']>1300 and s['height']>=150,(b,s))
    with ap.expect_file_chooser() as fc: ap.click('#trayAdd')
    fc.value.set_files([{'name':f'r{i}.png','mimeType':'image/png','buffer':srv.png(500,400+i*90)} for i in range(3)]); ap.wait_for_timeout(1200); c=[ap.locator('.card').nth(i).bounding_box() for i in range(3)]; ok('cards run in a row',c[0]['x']<c[1]['x']<c[2]['x'] and abs(c[0]['y']-c[1]['y'])<2,c); ap.screenshot(path='/tmp/x/d1.png')
    h0=bb('#side')['height']; sp=bb('#split'); ap.mouse.move(sp['x']+300,sp['y']+5); ap.mouse.down(); ap.mouse.move(sp['x']+300,sp['y']-150,steps=5); ap.mouse.up(); ap.wait_for_timeout(200); ok('divider resizes by height',abs(bb('#side')['height']-h0-150)<8,(h0,bb('#side')['height']))
    pick('Сверху'); b,s=bb('#board'),bb('#side'); ok('top',s['y']<b['y'] and s['width']>1300)
    ap.wait_for_timeout(1500); ap.reload(); ap.wait_for_timeout(1000); print('   DBG',ap.evaluate("localStorage.dockV+' '+document.getElementById('app').className")); b,s=bb('#board'),bb('#side'); ok('layout survives a reload',s['y']<b['y'] and s['width']>1300)
    pick('Слева'); b,s=bb('#board'),bb('#side'); ok('left',s['x']<b['x'] and abs(s['height']-b['height'])<2)
    ap.set_viewport_size({'width':400,'height':800}); ap.wait_for_timeout(300); ok('narrow panel still stacks',ap.evaluate('document.documentElement.scrollWidth<=innerWidth') and bb('#side')['y']>bb('#board')['y'])
    h0=bb('#side')['height']; sp=bb('#split'); ap.mouse.move(sp['x']+200,sp['y']+6); ap.mouse.down(); ap.mouse.move(sp['x']+200,sp['y']-194,steps=5); ap.mouse.up(); ap.wait_for_timeout(200); ok('narrow panel: tray height can be dragged',abs(bb('#side')['height']-h0-200)<14 and ap.locator('#split').is_visible(),(h0,bb('#side')['height'])); ap.screenshot(path='/tmp/x/d2.png')
    ap.set_viewport_size({'width':1400,'height':860}); pick('Справа'); w0=bb('#side')['width']; sp=bb('#split'); ap.mouse.move(sp['x']+5,sp['y']+300); ap.mouse.down(); ap.mouse.move(sp['x']-295,sp['y']+300,steps=5); ap.mouse.up(); ap.wait_for_timeout(200); ok('wide: tray width can be dragged',bb('#side')['width']-w0>200,(w0,bb('#side')['width']))
    print('errors',errs[:4]); print('PASS' if all(res) else 'FAILED',sum(res),'/',len(res)); br.close()
