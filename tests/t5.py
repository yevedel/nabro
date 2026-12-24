import sys, re; sys.path.insert(0,'/tmp/x'); import srv, t3data
from playwright.sync_api import sync_playwright
res=[]
def ok(n,b,x=''): res.append(bool(b)); print('ok  ' if b else 'FAIL',n,x if not b else '')
with sync_playwright() as p:
    br=p.chromium.launch(args=['--no-proxy-server']); cx=br.new_context(viewport={'width':390,'height':844},device_scale_factor=3,is_mobile=True,has_touch=True)
    errs=[]; ap=cx.new_page(); ap.on('pageerror',lambda e:errs.append(str(e))); ap.goto('file:///home/claude/nabrosok.html'); ap.wait_for_timeout(500); ap.evaluate("localStorage.dock13='1';localStorage.dockV='0'"); ap.reload(); ap.wait_for_timeout(900); cdp=cx.new_cdp_session(ap)
    V=lambda:[float(v) for v in re.findall(r'-?[\d.]+',ap.get_attribute('#world','transform'))][:3]
    def touch(kind,pts): cdp.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':[{'x':x,'y':y,'id':i} for i,(x,y) in enumerate(pts)]})
    ap.screenshot(path='/tmp/x/m1.png'); ok('no sideways scroll',ap.evaluate('document.documentElement.scrollWidth<=innerWidth'))
    v0=V(); touch('touchStart',[(150,300),(240,300)]); 
    for d in range(1,9): touch('touchMove',[(150-d*8,300),(240+d*8,300)]); ap.wait_for_timeout(20)
    touch('touchEnd',[]); ap.wait_for_timeout(200); v1=V(); ok('pinch zooms in',v1[2]>v0[2]*1.8,(v0,v1))
    touch('touchStart',[(200,350)]); 
    for d in range(1,7): touch('touchMove',[(200+d*10,350+d*12)]); ap.wait_for_timeout(20)
    touch('touchEnd',[]); ap.wait_for_timeout(200); v2=V(); ok('one finger on empty space pans',abs(v2[0]-v1[0]-60)<3 and abs(v2[1]-v1[1]-72)<3 and len(ap.evaluate(t3data.ITEMS))<=1,(v1,v2))
    ap.tap('#zoomer button >> nth=4'); ap.wait_for_timeout(200); v3=V(); ok('fit button shows the whole artboard',abs(v3[2]-v0[2])<.01,(v0,v3))
    ap.tap('#zoomer button >> nth=5'); ap.wait_for_timeout(150); ok('plus button zooms',V()[2]>v3[2]*1.3); ap.tap('#zoomer button >> nth=4')
    ap.set_input_files('#fImg',{'name':'a.png','mimeType':'image/png','buffer':srv.png(600,400)}); ap.wait_for_timeout(900); it=ap.evaluate(t3data.ITEMS); im=[i for i in it if i['t']=='img']; ok('picking a photo puts it on the artboard',len(im)==1,[i['t'] for i in it]); ap.screenshot(path='/tmp/x/m2.png')
    if im:
        i=im[0]; v=V(); sb=ap.locator('#stage').bounding_box(); cx0=sb['x']+v[0]+(i['x']+i['w']/2)*v[2]; cy0=sb['y']+v[1]+(i['y']+i['h']/2)*v[2]
        touch('touchStart',[(cx0,cy0)])
        for d in range(1,7): touch('touchMove',[(cx0+d*6,cy0+d*10)]); ap.wait_for_timeout(20)
        touch('touchEnd',[]); ap.wait_for_timeout(500); j=[q for q in ap.evaluate(t3data.ITEMS) if q['t']=='img'][0]; ok('one finger on a picture moves the picture',abs((j['x']-i['x'])*v[2]-36)<4 and abs((j['y']-i['y'])*v[2]-60)<4 and V()==v,(i['x'],i['y'],j['x'],j['y'],v))
    ap.tap('#chatBtn'); ap.wait_for_timeout(200); ap.fill('#sayIn','добавь блок про опыт'); ap.keyboard.press('Enter'); ap.wait_for_timeout(500); ok('command line works',any(q['t']=='slot' for q in ap.evaluate(t3data.ITEMS)))
    ap.tap('#tTalk'); ap.wait_for_timeout(300); ap.screenshot(path='/tmp/x/m3.png'); ap.tap('#tTray')
    ap.tap('#give'); ap.wait_for_timeout(300); ap.screenshot(path='/tmp/x/m4.png')
    print('errors',errs[:4]); print('PASS' if all(res) else 'FAILED',sum(res),'/',len(res)); br.close()
