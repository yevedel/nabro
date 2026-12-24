# захват области по команде при закрытом Наброске: расширение, локальная страница
import sys;sys.path.insert(0,'/tmp/x')
import srv,shutil,json;srv.go()
from playwright.sync_api import sync_playwright
res=[]
def ok(n,b,x=''): res.append(bool(b));print('ok  ' if b else 'FAIL',n,x if not b else '')
X=sys.argv[1] if len(sys.argv)>1 else '/home/claude/ext/nabrosok'; EN='out' in X; shutil.rmtree('/tmp/x/prof19',ignore_errors=True)
TRAY="(async()=>{const d=await new Promise(y=>{const r=indexedDB.open('nabrosok',1);r.onupgradeneeded=()=>{r.result.createObjectStore('s');r.result.createObjectStore('tray',{keyPath:'id'})};r.onsuccess=()=>y(r.result)});return await new Promise(y=>{const q=d.transaction('tray').objectStore('tray').getAll();q.onsuccess=()=>y(q.result.sort((a,b)=>a.ts-b.ts).map(T=>({w:T.w,h:T.h,url:T.url,name:T.name,title:T.title,css:T.css||null,src:(T.src||'').slice(0,22),len:(T.src||'').length})))})})()"
REG="chrome.tabs.query({}).then(ts=>chrome.tabs.sendMessage(ts.find(t=>(t.url||'').includes('/cap')).id,{t:'region'})).then(()=>true,e=>String(e))"
with sync_playwright() as p:
    cx=p.chromium.launch_persistent_context('/tmp/x/prof19',channel='chromium',headless=True,viewport={'width':1280,'height':860},args=['--no-proxy-server',f'--disable-extensions-except={X}',f'--load-extension={X}'])
    sw=cx.service_workers[0] if cx.service_workers else cx.wait_for_event('serviceworker');ID=sw.url.split('/')[2]; errs=[]
    cmd=sw.evaluate("chrome.commands.getAll().then(l=>l.map(c=>c.name+':'+c.shortcut))"); ok('the extension declares a capture hotkey',any(c.startswith('capture:') for c in cmd),cmd)
    pg=cx.new_page();pg.on('pageerror',lambda e:errs.append('page '+str(e)));pg.goto('http://localhost:8001/cap');pg.wait_for_timeout(600)
    ok('nothing is drawn on the page before the command',pg.locator('nabrosok-ui').count()==0)
    r=sw.evaluate(REG); pg.wait_for_timeout(300); ok('the command opens the capture overlay with the panel closed',r is True and pg.locator('nabrosok-ui').count()==1,r); pg.screenshot(path='/tmp/x/g1.png')
    pg.mouse.move(50,50); pg.mouse.down(); pg.mouse.move(300,200,steps=5); pg.mouse.move(850,400,steps=6); pg.screenshot(path='/tmp/x/g2.png'); pg.mouse.up(); pg.wait_for_timeout(2500)
    ap=cx.new_page(); ap.on('pageerror',lambda e:errs.append('app '+str(e))); ap.goto(f'chrome-extension://{ID}/app.html'); ap.wait_for_timeout(500); ap.evaluate("localStorage.dock13='1';localStorage.dockV='0'"); ap.reload(); ap.wait_for_timeout(900); tr=ap.evaluate(TRAY); c=(tr[0]['css'] if tr else None) or {}
    f=c.get('fonts',[]); ok('a dragged area is saved with the page address',len(tr)==1 and abs(tr[0]['w']-800)<30 and abs(tr[0]['h']-350)<30 and tr[0]['url'].endswith('/cap') and tr[0]['title']=='Cap Demo' and tr[0]['len']>3000,tr and {k:tr[0][k] for k in ('w','h','url','title','len')})
    ok('fonts are read from the live page',any(x['ff']=='Helvetica' and x['fs']==56 and x['fw']==700 and x.get('lh')==1.1 for x in f) and any(x['ff']=='Georgia' and x['fs']==18 for x in f),f)
    ok('colours, radii and the button are read too','#ffffff' in c.get('text',[]) and '#0a2540' in c.get('bg',[]) and '24px' in c.get('radius',[]) and 'pill' in c.get('radius',[]) and c.get('btn') and c['btn'][0]['bg']=='#635bff' and c['btn'][0]['pad']=='12px 24px' and c.get('page',{}).get('bg')=='#f6f9fc',c)
    ok('the shelf card shows the styles badge',ap.locator('.card .aa').count()==1)
    ap.locator('.card .pic').first.click(); ap.wait_for_timeout(1200); ap.click('#vM'); ap.wait_for_timeout(200); md=ap.inner_text('#md'); ok('the brief gets the source and its styles','Стили с сайта: шрифты (семейство кегль/жирность): Helvetica 56/700' in md and 'кнопка: фон #635bff' in md and 'localhost:8001/cap' in md,md[:700]); ap.close()
    pg.bring_to_front(); sw.evaluate(REG); pg.wait_for_timeout(300); pg.mouse.move(300,150); pg.wait_for_timeout(200); pg.screenshot(path='/tmp/x/g3.png'); pg.mouse.click(300,150); pg.wait_for_timeout(2500)
    sw.evaluate(REG); pg.wait_for_timeout(300); pg.keyboard.press('Enter'); pg.wait_for_timeout(2500)
    sw.evaluate(REG); pg.wait_for_timeout(300); pg.keyboard.press('Escape'); pg.wait_for_timeout(600)
    ap=cx.new_page(); ap.goto(f'chrome-extension://{ID}/app.html'); ap.wait_for_timeout(900); tr=ap.evaluate(TRAY)
    ok('a click takes the element under the cursor',len(tr)==3 and abs(tr[1]['w']-780)<12 and tr[1]['css'] and tr[1]['css']['btn'],[(x['w'],x['h']) for x in tr])
    ok('Enter saves the whole visible page and Esc saves nothing',len(tr)==3 and abs(tr[2]['w']-1280)<20 and abs(tr[2]['h']-860)<40 and tr[2]['css']['page']['bg']=='#f6f9fc',[(x['w'],x['h']) for x in tr])
    ok('the panel has a capture button',ap.locator('#capBtn').count()==1)
    print('errors',errs); print('PASS' if all(res) and not errs else 'FAILED',sum(res),'/',len(res)); cx.close()
