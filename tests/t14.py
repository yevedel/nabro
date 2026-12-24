import sys, json; sys.path.insert(0,'/tmp/x'); import srv, t3data
from playwright.sync_api import sync_playwright
F=sys.argv[1] if len(sys.argv)>1 else '/home/claude/nabrosok.html'; EN='out' in F
L=(lambda ru,en: en if EN else ru)
res=[]
def ok(n,b,x=''): res.append(bool(b)); print('ok  ' if b else 'FAIL',n,x if not b else '')
ITEMS=t3data.ITEMS
with sync_playwright() as p:
    br=p.chromium.launch(args=['--no-proxy-server']); cx=br.new_context(viewport={'width':1400,'height':860}); errs=[]; ap=cx.new_page(); ap.on('pageerror',lambda e:errs.append(str(e))); ap.goto('file://'+F); ap.wait_for_timeout(500); ap.evaluate("localStorage.dock13='1';localStorage.dockV='0'"); ap.reload(); ap.wait_for_timeout(500); ap.evaluate("localStorage.barPos=JSON.stringify({side:'b',at:.1})"); ap.reload(); ap.wait_for_timeout(900)
    IT=lambda:ap.evaluate(ITEMS); FR=lambda:[i for i in IT() if i['t']=='frame'][0]; T=lambda t:[i for i in IT() if i['t']==t]
    fb=ap.evaluate("(()=>{const r=document.querySelector('#world [data-id=\"1\"]').getBoundingClientRect();return {x:r.left,y:r.top,r:r.right,b:r.bottom}})()"); R=fb['r']
    at=lambda x,y:ap.evaluate("([x,y])=>{const e=document.elementFromPoint(x,y),g=e&&e.closest('[data-id]');return g?g.dataset.id:(e?e.id||e.tagName:'')}",[x,y])
    # 3: обрезка по артборду
    ap.keyboard.press('r'); ap.mouse.move(R-120,300); ap.mouse.down(); ap.mouse.move(R+60,400,steps=5); ap.mouse.up(); ap.wait_for_timeout(1300); rc=T('rect')[0]
    cp=ap.evaluate("document.querySelector('#world [data-id=\"%d\"]').parentNode.getAttribute('clip-path')"%rc['id'])
    ap.keyboard.press('Escape'); ap.wait_for_timeout(150)
    ok('a shape crossing the artboard edge is clipped by it',cp=='url(#cf1)' and at(R-40,350)==str(rc['id']) and at(R+30,350)!=str(rc['id']) and rc['x']+rc['w']>FR()['x']+FR()['w'],(cp,at(R-40,350),at(R+30,350))); ap.screenshot(path='/tmp/x/k1.png')
    px=ap.evaluate("""async([x,y])=>{const c=document.createElement('canvas');return 0}""",[R+30,350])
    ap.mouse.click(R-40,350); ap.wait_for_timeout(200); ap.keyboard.press('n'); ap.wait_for_timeout(200); ap.keyboard.type('note on clipped'); ap.click('#cmOk'); ap.wait_for_timeout(300); pb=ap.locator('.pin').first.bounding_box()
    ok('1: the pin sits on the object, inside its visible part',pb and pb['x']>=R-120 and pb['x']+pb['width']<=R+1 and pb['y']>=300 and pb['y']+pb['height']<=400,(pb,R)); ap.screenshot(path='/tmp/x/k2.png')
    ap.click('.pin'); ap.wait_for_timeout(200); ok('1: clicking the pin opens that comment',ap.locator('#cm').is_visible() and ap.input_value('#cmT')=='note on clipped'); ap.keyboard.press('Escape')
    ap.mouse.move(R-40,350); ap.mouse.down(); ap.mouse.move(R+20,350,steps=4); ap.mouse.move(R+70,350,steps=4); ap.mouse.up(); ap.wait_for_timeout(300)
    cp2=ap.evaluate("document.querySelector('#world [data-id=\"%d\"]').parentNode.getAttribute('clip-path')"%rc['id']); ok('dragged out of the artboard it is whole again',cp2 is None and at(R+20,350)==str(rc['id']),(cp2,at(R+20,350)))
    ap.keyboard.press('Control+z'); ap.wait_for_timeout(300); ok('undo puts it back under the clip',ap.evaluate("document.querySelector('#world [data-id=\"%d\"]').parentNode.getAttribute('clip-path')"%rc['id'])=='url(#cf1)')
    ap.keyboard.press('Escape'); ap.mouse.click(120,700)
    # 2: текст
    ap.keyboard.press('t'); ap.mouse.click(200,300); ap.wait_for_timeout(200); ap.keyboard.type('Hello world'); ap.keyboard.press('Escape'); ap.wait_for_timeout(300)
    if not ap.locator('#ctx .fsz').count(): ap.mouse.click(215,310); ap.wait_for_timeout(250)
    t0=T('text')[0] if T('text') else {}; ap.wait_for_timeout(900); t0=T('text')[0]
    ok('2: text bar has size, weight and italic',ap.locator('#ctx .fsz').count()==1 and ap.locator('#ctx [data-fw]').count()==1 and ap.locator('#ctx [data-it]').count()==1 and ap.input_value('#ctx .fsz')==str(round(t0['fs'])),ap.inner_html('#ctx')[:400])
    ap.fill('#ctx .fsz','60'); ap.keyboard.press('Enter'); ap.wait_for_timeout(1300); t1=T('text')[0]; ok('2: typing a size changes the font size and the box grows',t1['fs']==60 and t1['w']>t0['w'] and t1['h']>t0['h'] and ap.input_value('#ctx .fsz')=='60',(t0.get('fs'),t1['fs'],t0['w'],t1['w']))
    ap.click('#ctx [data-fw]'); ap.click('.menu >> text=Bold, 700'); ap.wait_for_timeout(1300); t2=T('text')[0]; ok('2: weight menu sets the weight',t2.get('fw')==700 and ap.inner_text('#ctx [data-fw]')=='Bold' and ap.evaluate("document.querySelector('#world [data-id=\"%d\"] text').getAttribute('font-weight')"%t2['id'])=='700',t2.get('fw'))
    ap.click('#ctx [data-it]'); ap.wait_for_timeout(1300); t3=T('text')[0]; ok('2: italic button makes it italic',t3.get('it')==1 and ap.evaluate("document.querySelector('#world [data-id=\"%d\"] text').getAttribute('font-style')"%t3['id'])=='italic' and ap.get_attribute('#ctx [data-it]','aria-pressed')=='true',t3.get('it')); ap.screenshot(path='/tmp/x/k3.png')
    ap.click('#vM'); ap.wait_for_timeout(200); md=ap.inner_text('#md'); ok('2: brief names size, weight and italic','кегль 60, жирность 700, курсив' in md,md[:500]); ap.click('#vS'); ap.wait_for_timeout(200)
    ap.keyboard.press('Control+i'); ap.keyboard.press('Control+b'); ap.keyboard.press('Control+Shift+Period'); ap.wait_for_timeout(1300); t4=T('text')[0]; ok('2: Cmd+I, Cmd+B and Shift+Cmd+> work',t4.get('it') is None and t4.get('fw')==400 and t4['fs']==64,(t4.get('it'),t4.get('fw'),t4['fs']))
    ap.keyboard.press('Control+z'); ap.wait_for_timeout(1300); ok('2: undo steps back one change',T('text')[0]['fs']==60)
    ap.keyboard.press('Escape'); ap.mouse.click(120,700); ap.wait_for_timeout(200)
    # 4: цвет артборда
    lab=ap.locator('[data-frame]').first.bounding_box(); ap.mouse.click(lab['x']+10,lab['y']+6); ap.wait_for_timeout(700)
    ok('4: selecting the artboard shows its colour and size',ap.locator('#ctx').is_visible() and ap.locator('#ctx label[title="'+L('Цвет артборда','Artboard color')+'"]').count()==1 and ap.locator('#ctx button[title="'+L('Название и размер артборда','Artboard name and size')+'"]').count()==1 and ap.locator('#ctx button').count()==2,ap.inner_html('#ctx')[:500] if ap.locator('#ctx').is_visible() else 'hidden')
    ap.locator('#ctx input[type=color]').fill('#101820'); ap.wait_for_timeout(1300); f=FR(); ok('4: picking a colour repaints the artboard',f.get('fill')=='#101820' and ap.evaluate("document.querySelector('#world [data-id=\"1\"] rect').getAttribute('fill')")=='#101820',f.get('fill')); ap.screenshot(path='/tmp/x/k4.png')
    ap.click('#vM'); ap.wait_for_timeout(200); md=ap.inner_text('#md'); ok('4: brief names the background','Фон артборда #101820' in md,md[:200]); ap.click('#vS'); ap.wait_for_timeout(200)
    ap.locator('#ctx button[title="'+L('Название и размер артборда','Artboard name and size')+'"]').click(); ap.wait_for_timeout(300); ok('4: the artboard dialog has the colour too',ap.locator('#sz').is_visible() and ap.input_value('#szC')=='#101820')
    ap.locator('#szC').fill('#ffffff'); ap.click('#sz .dark'); ap.wait_for_timeout(1300); ok('4: white resets it',FR().get('fill') is None and len(T('text'))==1 and len(T('rect'))==1,FR().get('fill'))
    ap.keyboard.press('Escape'); ap.mouse.click(120,700); ap.keyboard.press('Shift+?'); ap.wait_for_timeout(200); m=ap.inner_text('.menu') if ap.locator('.menu').count() else ''; ok('version is shown in the shortcut list',L('Nabro 0.20','Nabro 0.16') in m and 'Cmd+B, Cmd+I' in m,m[-160:]); ap.keyboard.press('Escape')
    print('errors',errs); print('PASS' if all(res) and not errs else 'FAILED',sum(res),'/',len(res)); br.close()
