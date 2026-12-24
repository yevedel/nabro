import sys;sys.path.insert(0,'/tmp/x')
import srv,shutil;srv.go()
from playwright.sync_api import sync_playwright
from PIL import Image
res=[]
def ok(n,b,x=''): res.append(bool(b));print('ok  ' if b else 'FAIL',n,x)
X='/home/claude/ext/nabrosok';shutil.rmtree('/tmp/x/prof',ignore_errors=True)
with sync_playwright() as p:
    cx=p.chromium.launch_persistent_context('/tmp/x/prof',channel='chromium',headless=True,viewport={'width':1280,'height':860},args=['--no-proxy-server',f'--disable-extensions-except={X}',f'--load-extension={X}'])
    sw=cx.service_workers[0] if cx.service_workers else cx.wait_for_event('serviceworker');ID=sw.url.split('/')[2]
    errs=[]
    pg=cx.new_page();pg.goto('http://localhost:8001/');pg.wait_for_timeout(500);pg.on('pageerror',lambda e:errs.append('page '+str(e)))
    pg.mouse.move(200,150);pg.wait_for_timeout(150);ok('silent while closed',pg.locator('nabrosok-ui').count()==0)
    ap=cx.new_page();ap.on('pageerror',lambda e:errs.append('app '+str(e)));ap.on('console',lambda m:m.type=='error' and errs.append('app '+m.text));ap.goto(f'chrome-extension://{ID}/app.html'); ap.wait_for_timeout(500); ap.evaluate("localStorage.dock13='1';localStorage.dockV='0'"); ap.reload();ap.wait_for_timeout(500);ap.screenshot(path='/tmp/x/1.png')
    T="(async()=>{const d=await new Promise(y=>{const r=indexedDB.open('nabrosok',1);r.onsuccess=()=>y(r.result)});return new Promise(y=>{const q=d.transaction('tray').objectStore('tray').getAll();q.onsuccess=()=>y(q.result.map(t=>({id:t.id,w:t.w,h:t.h,tags:t.tags,n:t.name,tmp:t.tmp,parts:(t.parts||[]).map(p=>[p.t,p.text||'',p.fs||0,p.fill||''])})))})})()"
    tray=lambda:ap.evaluate(T)
    # plus on image under link
    pg.bring_to_front();pg.mouse.move(300,200);pg.mouse.move(305,205);pg.wait_for_timeout(200);pg.screenshot(path='/tmp/x/2.png')
    pg.mouse.click(60,60);pg.wait_for_timeout(1500);t=tray();ok('plus takes original from srcset',len(t)==1 and t[0]['w']==1600,t and t[0]['w']);ok('stayed on page',pg.url.endswith('8001/'));pg.screenshot(path='/tmp/x/3.png')
    # tag in page toast: first button
    pg.mouse.click(545,816);pg.wait_for_timeout(300);print('   tags',tray()[0]['tags'])
    # blocked image -> screen crop
    pg.mouse.move(900,200);pg.mouse.move(905,205);pg.wait_for_timeout(200);pg.mouse.click(685,60);pg.wait_for_timeout(2500);t=tray();ok('refused image falls back',len(t)==2,[x['w'] for x in t])
    # alt block
    pg.keyboard.down('Alt');pg.mouse.move(500,430);pg.mouse.move(400,440);pg.wait_for_timeout(200)
    pg.mouse.move(700,640);pg.wait_for_timeout(200);pg.screenshot(path='/tmp/x/4.png');pg.mouse.click(700,560);pg.keyboard.up('Alt');pg.wait_for_timeout(1800);t=[x for x in tray() if x['parts']];ok('alt block with live text',t and any('Good taste' in q[1] for q in t[0]['parts']),t and t[0]['parts'])
    # normal click still follows link
    # native drag gives our id
    pg.evaluate("window.__d=null;document.addEventListener('dragend',e=>window.__d='end')")
    n=len(tray());pg.mouse.move(300,220);pg.mouse.down();pg.mouse.move(330,260,steps=6);pg.wait_for_timeout(1500);pg.mouse.up();pg.wait_for_timeout(300);t=tray();tm=[x for x in t if x['tmp']];ok('native drag stages image',len(tm)==1,len(t)-n)
    # app
    ap.bring_to_front();ap.wait_for_timeout(300);ok('tray cards',ap.locator('.card').count()==3,ap.inner_text('#count'))
    md=lambda:(ap.click('#vM'),ap.inner_text('#mdBody'),ap.click('#vS'))[1]
    if tm:
        ap.evaluate("id=>{const dt=new DataTransfer();dt.setData('text/x-nabrosok',id);const s=document.getElementById('stage'),r=s.getBoundingClientRect();s.dispatchEvent(new DragEvent('drop',{bubbles:true,dataTransfer:dt,clientX:r.left+300,clientY:r.top+520}))}",tm[0]['id']);ap.wait_for_timeout(500);ok('drop from site onto artboard','Картинка-референс' in md())
    c=ap.locator('.card .pic').nth(0).bounding_box();b=ap.locator('#stage').bounding_box()
    ap.mouse.move(c['x']+40,c['y']+30);ap.mouse.down();ap.mouse.move(b['x']+400,b['y']+180,steps=10);ap.mouse.up();ap.wait_for_timeout(300);m=md();ok('block on artboard','Блок-референс' in m and 'Georgia' in m)
    ap.click('[data-tg]');ap.click('.menu button:has-text("Шрифт")');ap.wait_for_timeout(200);ap.click('.menu button:has-text("Цвет")');ap.wait_for_timeout(150);ap.screenshot(path='/tmp/x/5.png');ap.keyboard.press('Escape');ap.wait_for_timeout(100);ok('take tags in brief','Взять: шрифт, цвет' in md())
    # mobile
    for _ in range(2): ap.click('#frameBtn');ap.click('.menu button:has-text("мобильный")')
    ap.wait_for_timeout(200)
    ap.evaluate("()=>{const s=document.getElementById('stage');s.dispatchEvent(new WheelEvent('wheel',{deltaX:-150,bubbles:true,cancelable:true}))}")
    fr=ap.evaluate("[...document.querySelectorAll('#ui .fl')].map(t=>[t.textContent,+t.getAttribute('x'),+t.getAttribute('y')])");print('   ',fr)
    fs=[f for f in fr if 'Экран' in f[0]];ap.keyboard.press('Shift+L')
    ap.mouse.move(b['x']+fs[0][1]+60,b['y']+300);ap.mouse.down();ap.mouse.move(b['x']+fs[1][1]+60,b['y']+300,steps=8);ap.mouse.up();ap.wait_for_timeout(150);m=md();ok('flow in brief','Экран 1 → Экран 2' in m)
    ap.click('#chatBtn');ap.fill('#sayIn','Добавь блок про баланс');ap.keyboard.press('Enter');ap.wait_for_timeout(100);ap.keyboard.press('Escape');ok('mobile block','«Баланс»' in md());ap.screenshot(path='/tmp/x/6.png')
    ap.click('#give')
    with ap.expect_download() as d: ap.click('.menu button:has-text("PNG")')
    d.value.save_as('/tmp/x/out.png');ok('png',True,Image.open('/tmp/x/out.png').size)
    ap.wait_for_timeout(500);m=md();ap.reload();ap.wait_for_timeout(600);ok('autosave',md()==m)
    # figma
    H=open('/tmp/x/fig.html').read();H2=open('/tmp/x/fig2.html').read()
    cx.route('https://img.test/*',lambda r:r.fulfill(body=srv.png(900,600),content_type='image/png'))
    paste="h=>{const d=new DataTransfer();d.setData('text/html',h);document.body.dispatchEvent(new ClipboardEvent('paste',{clipboardData:d,bubbles:true,cancelable:true}))}"
    ap.evaluate(paste,H);ap.wait_for_timeout(1500);print('   SAY',ap.inner_text('#say'),errs);m=md();ok('figma page -> sections',m.count('Готовый блок из Figma')==3 and '«Hero»' in m and 'node-id=1-11' in m);ap.screenshot(path='/tmp/x/8.png')
    sb=ap.locator('#stage').bounding_box();z=ap.evaluate("(()=>{const m=document.getElementById('world').getAttribute('transform').match(/scale\\(([\\d.]+)/);return +m[1]})()");o=ap.evaluate("(()=>{const t=[...document.querySelectorAll('#ui .fl')].find(t=>t.textContent=='About');return [+t.getAttribute('x'),+t.getAttribute('y')+9]})()")
    ap.mouse.click(sb['x']+o[0]+300*z,sb['y']+o[1]+740*z);ap.wait_for_timeout(100);ap.click('#ctx button:has-text("Придумать заново")');m=md();ok('section freed for new idea','«Карточки», придумать заново' in m)
    ap.locator('.card .pic').nth(0).click();ap.wait_for_timeout(200)
    c=ap.locator('.card .pic').nth(0).bounding_box();ap.mouse.move(c['x']+30,c['y']+20);ap.mouse.down();ap.mouse.up();ap.wait_for_timeout(300);m=md();ok('reference takes its place','на место «Карточки»' in m)
    ap.evaluate(paste,H2);ap.wait_for_timeout(1500);print('   ',ap.inner_text('#say'));m=md();ok('second paste updates, keeps my idea','Новый заголовок' in m and 'на место «Карточки»' in m and m.count('Готовый блок')==2);ap.screenshot(path='/tmp/x/9.png')
    # panel
    pn=cx.new_page();pn.on('pageerror',lambda e:errs.append('panel '+str(e)));pn.set_viewport_size({'width':380,'height':820});pn.goto(f'chrome-extension://{ID}/app.html?panel');pn.wait_for_timeout(600);ok('panel fits',pn.evaluate("[document.documentElement.scrollWidth<=380,document.querySelector('.head').scrollWidth<=document.querySelector('.head').clientWidth,document.getElementById('bar').getBoundingClientRect().right<=380].every(Boolean)"))
    pn.click('#frameBtn');pn.click('.menu button:has-text("About 1")');pn.wait_for_timeout(200);pn.screenshot(path='/tmp/x/7.png')
    print('errors',errs);cx.close()
print(sum(res),'/',len(res))
