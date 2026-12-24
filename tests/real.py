# Настоящая мышь и клавиатура через X11: проверка переноса со страницы в боковую панель
import subprocess, time, os, sys, shutil, json
sys.path.insert(0,'/tmp/x'); import srv; srv.go()
xv=subprocess.Popen(['Xvfb',':99','-screen','0','1500x950x24','-nolisten','tcp'],stderr=subprocess.DEVNULL); time.sleep(1.2)
os.environ['DISPLAY']=':99'
from Xlib import X, display, XK
from Xlib.ext import xtest
from PIL import Image
from playwright.sync_api import sync_playwright
d=display.Display(':99'); root=d.screen().root
def move(x,y): xtest.fake_input(d,X.MotionNotify,x=int(x),y=int(y)); d.sync()
def btn(down): xtest.fake_input(d,X.ButtonPress if down else X.ButtonRelease,1); d.sync()
def glide(a,b,n=30,dt=.02):
    for i in range(1,n+1): move(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n); time.sleep(dt)
def key(*names):
    codes=[d.keysym_to_keycode(XK.string_to_keysym(n)) for n in names]
    for c in codes: xtest.fake_input(d,X.KeyPress,c); d.sync(); time.sleep(.05)
    for c in reversed(codes): xtest.fake_input(d,X.KeyRelease,c); d.sync(); time.sleep(.05)
def shot(p):
    g=root.get_geometry(); raw=root.get_image(0,0,g.width,g.height,X.ZPixmap,0xffffffff); Image.frombytes('RGB',(g.width,g.height),raw.data,'raw','BGRX').save(p)
X_='/home/claude/ext/nabrosok'; shutil.rmtree('/tmp/x/pr',ignore_errors=True)
DB="(async()=>{const d=await new Promise(y=>{const r=indexedDB.open('nabrosok',1);r.onsuccess=()=>y(r.result)});if(!d.objectStoreNames.contains('tray')){d.close();indexedDB.deleteDatabase('nabrosok');return 'no db yet'}const g=(s,k)=>new Promise(y=>{const q=k?d.transaction(s).objectStore(s).get(k):d.transaction(s).objectStore(s).getAll();q.onsuccess=()=>y(q.result)});const S=await g('s','v1'),T=await g('tray');return {items:(S?.S?.items||[]).map(i=>[i.t,Math.round(i.x),Math.round(i.y),i.w,i.h]),tray:T.map(t=>[t.w,t.h,!!t.tmp,!!t.fail])}})()"
def run(body):
    with sync_playwright() as p:
        cx=p.chromium.launch_persistent_context('/tmp/x/pr',channel='chromium',headless=False,no_viewport=True,args=['--no-proxy-server','--window-position=0,0','--window-size=1500,950',f'--disable-extensions-except={X_}',f'--load-extension={X_}'])
        sw=cx.service_workers[0] if cx.service_workers else cx.wait_for_event('serviceworker')
        pg=cx.pages[0]; pg.goto('http://localhost:8001/'); pg.wait_for_timeout(600)
        try: body(cx,sw,pg)
        finally: cx.close(); xv.terminate()
def geo(pg): return pg.evaluate("({sx:screenX,sy:screenY,iw:innerWidth,ih:innerHeight,ow:outerWidth,oh:outerHeight})")
if __name__=='__main__':
    res=[]
    def ok(n,b,x=''): res.append(bool(b)); print('ok  ' if b else 'FAIL',n,x)
    def body(cx,sw,pg):
        move(900,700); time.sleep(.2); key('Alt_L','Shift_L','k'); time.sleep(2.5)
        g=geo(pg); top=g['sy']+g['oh']-g['ih']; left=g['sx']; ok('side panel opened',g['iw']<1300,g['iw'])
        px=left+g['iw']+9; print('   panel starts near x',px)
        # 1. обычное перетаскивание картинки в панель
        a=(left+250,top+150); move(*a); time.sleep(.3); btn(True); time.sleep(.15); glide(a,(px+180,top+330),40,.03); time.sleep(.5); shot('/tmp/x/r2.png'); btn(False); time.sleep(3.5)
        d=sw.evaluate(DB); im=[i for i in d['items'] if i[0]=='img']; ok('native drag lands on artboard',len(im)==1,d['items']); ok('dropped image is a sensible size',im and im[0][3]<=700,im and im[0][3:])
        # 2. сайт, который запрещает тащить
        pg.goto('http://localhost:8001/hostile'); pg.wait_for_timeout(700)
        a=(left+250,top+190); move(*a); time.sleep(.3); btn(True); time.sleep(.15); glide(a,(left+500,top+300),14,.03); time.sleep(.2); shot('/tmp/x/r4.png'); glide((left+500,top+300),(px+200,top+520),30,.03); time.sleep(.4); shot('/tmp/x/r5.png'); btn(False); time.sleep(4)
        d=sw.evaluate(DB); im=[i for i in d['items'] if i[0]=='img']; ok('own carry works where the site forbids dragging',len(im)==2,d['items']); ok('site did not get a stray click',pg.evaluate('window.clicks')==0)
        shot('/tmp/x/r6.png')
        # 3. отпустил на странице: ничего не добавилось, обычный клик работает
        a=(left+250,top+190); move(*a); time.sleep(.2); btn(True); glide(a,(left+420,top+330),12,.03); btn(False); time.sleep(1.2)
        d2=sw.evaluate(DB); ok('release on the page cancels',len(d2['items'])==len(d['items'])); move(left+200,top+200); time.sleep(.6); btn(True); time.sleep(.05); btn(False); time.sleep(.4); ok('plain click still reaches the site',pg.evaluate('window.clicks')==1,pg.evaluate('window.clicks'))
        # 4. в лоток
        a=(left+250,top+190); move(*a); time.sleep(.2); btn(True); time.sleep(.1); glide(a,(px+150,top+820),36,.03); time.sleep(.3); btn(False); time.sleep(4)
        d3=sw.evaluate(DB); ok('carry onto the tray keeps it in the tray',len([t for t in d3['tray'] if not t[2]])>=1 and len(d3['items'])==len(d['items']),d3['tray'])
        shot('/tmp/x/r7.png'); print('PASS' if all(res) else 'FAILED',sum(res),'/',len(res))
    run(body)
