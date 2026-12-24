import sys, json, math; sys.path.insert(0,'/tmp/x'); import srv, t3data
from playwright.sync_api import sync_playwright
F=sys.argv[1] if len(sys.argv)>1 else '/home/claude/nabrosok.html'; EN='out' in F
L=(lambda ru,en: en if EN else ru)
res=[]
def ok(n,b,x=''): res.append(bool(b)); print('ok  ' if b else 'FAIL',n,x if not b else '')
CORS={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}
PAGE='<!doctype html><html><head><meta charset="utf-8"><title>A</title></head><body><h1>Hi</h1></body></html>'
def corner(i,u,v):
    t=math.radians(i.get('rot') or 0); a=(u-.5)*i['w']; b=(v-.5)*i['h']; return (i['x']+i['w']/2+a*math.cos(t)-b*math.sin(t), i['y']+i['h']/2+a*math.sin(t)+b*math.cos(t))
with sync_playwright() as p:
    br=p.chromium.launch(args=['--no-proxy-server']); cx=br.new_context(viewport={'width':1400,'height':860}); calls=[]
    def claude(r):
        if r.request.method=='OPTIONS': return r.fulfill(status=204,headers=CORS)
        b=json.loads(r.request.post_data); calls.append(b)
        sse='event: message_start\ndata: {"type":"message_start"}\n\n'+'event: content_block_delta\ndata: '+json.dumps({'type':'content_block_delta','index':0,'delta':{'type':'text_delta','text':PAGE}})+'\n\ndata: {"type":"message_stop"}\n\n'
        return r.fulfill(status=200,headers={**CORS,'content-type':'text/event-stream'},body=sse)
    cx.route('https://api.anthropic.com/**',claude)
    errs=[]; ap=cx.new_page(); ap.on('pageerror',lambda e:errs.append(str(e))); ap.goto('file://'+F); ap.wait_for_timeout(500); ap.evaluate("localStorage.dock13='1';localStorage.dockV='0'"); ap.reload(); ap.wait_for_timeout(500); ap.evaluate("localStorage.barPos=JSON.stringify({side:'b',at:.1})"); ap.reload(); ap.wait_for_timeout(900)
    T=lambda t:[i for i in ap.evaluate(t3data.ITEMS) if i['t']==t]
    def spin(deg,shift=False,r=110):
        h=ap.locator('#rotH').bounding_box(); hx,hy=h['x']+8,h['y']+8; c=ap.evaluate("(()=>{const r=document.querySelector('#ui [stroke-width=\"1.5\"]').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()")
        a0=math.atan2(hy-c[1],hx-c[0]); ap.mouse.move(hx,hy); ap.mouse.down()
        if shift: ap.keyboard.down('Shift')
        for k in range(1,9): a=a0+math.radians(deg)*k/8; ap.mouse.move(c[0]+r*math.cos(a),c[1]+r*math.sin(a))
        ap.mouse.up()
        if shift: ap.keyboard.up('Shift')
        ap.wait_for_timeout(1300)
    ap.keyboard.press('r'); ap.mouse.move(240,280); ap.mouse.down(); ap.mouse.move(460,400,steps=5); ap.mouse.up(); ap.wait_for_timeout(400)
    h=ap.locator('#rotH').bounding_box(); ok('a selected object shows a rotate handle under it',ap.locator('#rotH').is_visible() and abs(h['x']+8-350)<4 and 400<h['y']<440,h)
    spin(30); o=T('rect')[0]; tf=ap.evaluate("document.querySelector('#world [data-id=\"%d\"]').getAttribute('transform')"%o['id'])
    ok('dragging the handle rotates the object',abs((o.get('rot') or 0)-30)<2.5 and 'rotate(' in tf and ap.locator('#ctx [data-rot]').count()==1,(o.get('rot'),tf)); ap.screenshot(path='/tmp/x/o1.png')
    spin(17,shift=True); o=T('rect')[0]; ok('with Shift it snaps to 15 degree steps',o.get('rot')==45,o.get('rot'))
    ap.fill('#ctx [data-rot]','90'); ap.keyboard.press('Enter'); ap.wait_for_timeout(1300); o=T('rect')[0]; ok('the angle can be typed',o.get('rot')==90,o.get('rot'))
    ap.click('#vM'); ap.wait_for_timeout(200); md=ap.inner_text('#md'); ok('brief mentions the rotation','поворот 90°' in md,md[:400]); ap.click('#vS'); ap.wait_for_timeout(300)
    b0=T('rect')[0]; nw0=corner(b0,0,0); hb=ap.locator('[data-h="se"]').bounding_box(); hx,hy=hb['x']+hb['width']/2,hb['y']+hb['height']/2
    ap.mouse.move(hx,hy); ap.mouse.down(); ap.mouse.move(hx-20,hy+25,steps=4); ap.mouse.move(hx-40,hy+50,steps=4); ap.mouse.up(); ap.wait_for_timeout(1300); b1=T('rect')[0]; nw1=corner(b1,0,0)
    ok('a rotated object resizes with its opposite corner fixed',(b1['w']!=b0['w'] or b1['h']!=b0['h']) and b1['w']>b0['w'] and abs(nw0[0]-nw1[0])<2 and abs(nw0[1]-nw1[1])<2 and b1.get('rot')==90,(b0,b1,nw0,nw1)); ap.screenshot(path='/tmp/x/o2.png')
    ap.fill('#ctx [data-rot]','0'); ap.keyboard.press('Enter'); ap.wait_for_timeout(1300); o=T('rect')[0]; ok('zero resets it and the field goes away',o.get('rot') is None and ap.locator('#ctx [data-rot]').count()==0,o.get('rot'))
    ap.keyboard.press('Control+z'); ap.wait_for_timeout(1300); ok('undo brings the angle back',T('rect')[0].get('rot')==90)
    ap.keyboard.press('Control+z'); ap.keyboard.press('Control+z'); ap.wait_for_timeout(400)
    ap.keyboard.press('Escape'); ap.mouse.click(760,640); ap.keyboard.press('r'); ap.mouse.move(560,300); ap.mouse.down(); ap.mouse.move(700,380,steps=5); ap.mouse.up(); ap.wait_for_timeout(300)
    ap.keyboard.down('Shift'); ap.mouse.click(300,330); ap.keyboard.up('Shift'); ap.wait_for_timeout(1300); a=T('rect'); g0=[(i['x']+i['w']/2,i['y']+i['h']/2,i.get('rot') or 0) for i in a]; C0=((min(i['x'] for i in a)+max(i['x']+i['w'] for i in a))/2,(min(i['y'] for i in a)+max(i['y']+i['h'] for i in a))/2)
    spin(90,r=160); a=T('rect'); g1=[(i['x']+i['w']/2,i['y']+i['h']/2,i.get('rot') or 0) for i in a]
    exp=[(C0[0]-(y-C0[1]),C0[1]+(x-C0[0])) for x,y,_ in g0]
    ok('several objects rotate together around their common centre',len(a)==2 and all(abs(((g1[n][2]-g0[n][2]+540)%360-180)-90)<3 for n in range(2)) and all(abs(g1[n][0]-exp[n][0])<12 and abs(g1[n][1]-exp[n][1])<12 for n in range(2)),(g0,g1,exp)); ap.screenshot(path='/tmp/x/o3.png')
    # модель
    ap.keyboard.press('Escape'); ap.mouse.click(760,640)
    ap.click('#cfgBtn'); opts=ap.evaluate("[...document.querySelectorAll('#cModel option')].map(o=>o.value)"); ap.fill('#cKey','sk-test'); ap.click('#cfg .dark'); ap.wait_for_timeout(300)
    ap.click('#give'); m=ap.inner_text('.menu'); ok('the build menu shows the model',L('Модель: Sonnet 5.6','Model: Sonnet 5.6') in m and 'claude-fable-5-2' in opts and len(opts)==4,(m[:120],opts))
    ap.click('.menu >> text='+L('Модель:','Model:')); ap.wait_for_timeout(200); ap.click('.menu >> text=Fable 5.2'); ap.wait_for_timeout(300)
    ap.click('#give'); m=ap.inner_text('.menu'); ap.click('.menu >> text='+L('Собрать страницу','Build page')); ap.click('#askSkip'); ap.wait_for_timeout(2500)
    ok('the chosen model builds the page',calls and calls[-1]['model']=='claude-fable-5-2' and L('Модель: Fable 5.2','Model: Fable 5.2') in m and ap.inner_text('#pgModel')=='Fable 5.2' and ap.locator('#pgFrame').is_visible(),(calls[-1]['model'] if calls else None,ap.inner_text('#pgModel')))
    ap.click('#pgModel'); ap.click('.menu >> text=Opus 5.6'); ap.wait_for_timeout(200); ap.click('#cfgBtn'); ok('the picker and the settings stay in sync',ap.input_value('#cModel')=='claude-opus-5-6' and ap.inner_text('#pgModel')=='Opus 5.6',ap.input_value('#cModel'))
    print('errors',errs); print('PASS' if all(res) and not errs else 'FAILED',sum(res),'/',len(res)); br.close()
