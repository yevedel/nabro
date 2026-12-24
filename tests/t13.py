import sys, re; sys.path.insert(0,'/tmp/x'); import srv, t3data
from playwright.sync_api import sync_playwright
F=sys.argv[1] if len(sys.argv)>1 else '/home/claude/nabrosok.html'
res=[]
def ok(n,b,x=''): res.append(bool(b)); print('ok  ' if b else 'FAIL',n,x if not b else '')
hit=lambda a,b: a['x']<b['x']+b['width'] and b['x']<a['x']+a['width'] and a['y']<b['y']+b['height'] and b['y']<a['y']+a['height']
with sync_playwright() as p:
    br=p.chromium.launch(args=['--no-proxy-server']); cx=br.new_context(viewport={'width':1400,'height':860}); errs=[]; ap=cx.new_page(); ap.on('pageerror',lambda e:errs.append(str(e))); ap.goto('file://'+F); ap.wait_for_timeout(500); ap.evaluate("localStorage.dock13='1';localStorage.dockV='0'"); ap.reload(); ap.wait_for_timeout(900)
    bb=lambda s:ap.locator(s).bounding_box()
    def drag(x,y):
        g=bb('#barGrip'); ap.mouse.move(g['x']+g['width']/2,g['y']+g['height']/2); ap.mouse.down(); ap.mouse.move(g['x']+40,g['y']+60,steps=3); ap.mouse.move(x,y,steps=8); ap.mouse.up(); ap.wait_for_timeout(250)
    b,st=bb('#bar'),bb('#stage'); ok('starts vertical on the right with a grip',b['height']>b['width']*3 and b['x']>st['x']+st['width']-80 and ap.locator('#barGrip').is_visible() and not hit(b,bb('#zoomer')),b)
    drag(st['x']+30,st['y']+300); b=bb('#bar'); ok('dragged to the left edge it stays vertical there',b['height']>b['width']*3 and b['x']-st['x']<20 and abs(b['y']-(st['y']+300))<80,b); ap.screenshot(path='/tmp/x/b1.png')
    ap.keyboard.press('r'); ap.mouse.move(300,300); ap.mouse.down(); ap.mouse.move(460,420,steps=4); ap.mouse.up(); ap.wait_for_timeout(1300); ok('tools still work after the move',len([i for i in ap.evaluate(t3data.ITEMS) if i['t']=='rect'])==1)
    ap.keyboard.press('Escape'); ap.mouse.click(700,700)
    drag(st['x']+st['width']/2-100,st['y']+20); b=bb('#bar'); ok('dragged to the top it turns horizontal',b['width']>b['height']*3 and b['y']-st['y']<20 and not hit(b,bb('#zoomer')),b); ap.screenshot(path='/tmp/x/b2.png')
    drag(st['x']+st['width']-60,st['y']+16); b=bb('#bar'); ok('near the zoom buttons it does not cover them',not hit(b,bb('#zoomer')) and b['x']+b['width']<=st['x']+st['width'],(b,bb('#zoomer')))
    drag(st['x']+200,st['y']+st['height']-30); b=bb('#bar'); ok('dragged to the bottom it sits above the Claude line',b['width']>b['height']*3 and b['y']>st['y']+st['height']-140 and not hit(b,bb('#chat')),(b,bb('#chat'))); ap.screenshot(path='/tmp/x/b3.png')
    ap.reload(); ap.wait_for_timeout(900); b2=bb('#bar'); ok('position survives a reload',abs(b2['x']-b['x'])<3 and abs(b2['y']-b['y'])<3 and b2['width']>b2['height']*3,(b,b2))
    ap.set_viewport_size({'width':390,'height':800}); ap.wait_for_timeout(400); b=bb('#bar'); stn=bb('#stage'); ok('stays inside a phone-width stage',b['x']>=stn['x'] and b['x']+b['width']<=stn['x']+stn['width']+1 and not hit(b,bb('#chat')),(b,stn)); ap.set_viewport_size({'width':1400,'height':860}); ap.wait_for_timeout(400)
    ap.dblclick('#barGrip'); ap.wait_for_timeout(250); b=bb('#bar'); st=bb('#stage'); ok('double click returns it to the right',b['height']>b['width']*3 and b['x']>st['x']+st['width']-80,b)
    ap.focus('#barGrip'); ap.keyboard.press('Enter'); ap.wait_for_timeout(200); b=bb('#bar'); ok('Enter on the grip cycles the edge',b['width']>b['height']*3,b); ap.dblclick('#barGrip')
    ap.set_viewport_size({'width':390,'height':800}); ap.wait_for_timeout(400); b=bb('#bar'); ok('phone: vertical bar does not cover the Claude line',not hit(b,bb('#chat')) and not hit(b,bb('#zoomer')),(b,bb('#chat')))
    print('errors',errs); print('PASS' if all(res) and not errs else 'FAILED',sum(res),'/',len(res)); br.close()
