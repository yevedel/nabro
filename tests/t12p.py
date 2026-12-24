import sys, json, re; sys.path.insert(0,'/tmp/x'); import srv, t3data
from playwright.sync_api import sync_playwright
F=sys.argv[1] if len(sys.argv)>1 else '/home/claude/nabrosok.html'; EN='out' in F
L=(lambda ru,en: en if EN else ru)
res=[]; LEAK=[]
def ok(n,b,x=''): res.append(bool(b)); print('ok  ' if b else 'FAIL',n,x if not b else '')
CORS={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}
PAGE='<!doctype html><html><head><meta charset="utf-8"><title>A</title><style>h1{font-size:48px}</style></head><body><h1>Hi</h1></body></html>'
ITEMS=t3data.ITEMS
with sync_playwright() as p:
    br=p.chromium.launch(args=['--no-proxy-server']); cx=br.new_context(viewport={'width':1400,'height':860}); calls=[]
    def claude(r):
        if r.request.method=='OPTIONS': return r.fulfill(status=204,headers=CORS)
        b=json.loads(r.request.post_data); calls.append(b)
        if b.get('stream'):
            sse='event: message_start\ndata: {"type":"message_start"}\n\n'+'event: content_block_delta\ndata: '+json.dumps({'type':'content_block_delta','index':0,'delta':{'type':'text_delta','text':PAGE}})+'\n\ndata: {"type":"message_stop"}\n\n'
            return r.fulfill(status=200,headers={**CORS,'content-type':'text/event-stream'},body=sse)
        r.fulfill(status=200,headers={**CORS,'content-type':'application/json'},body=json.dumps({'role':'assistant','content':[{'type':'text','text':'ok'}],'stop_reason':'end_turn'}))
    cx.route('https://nabro-ledo.vercel.app/api/claude',claude); cx.route('https://api.anthropic.com/**',lambda r:(LEAK.append(r.request.url),r.abort()))
    errs=[]; ap=cx.new_page(); ap.on('pageerror',lambda e:errs.append(str(e))); ap.goto('file://'+F); ap.wait_for_timeout(500); ap.evaluate("localStorage.dock13='1';localStorage.dockV='0'"); ap.reload(); ap.wait_for_timeout(900)
    IT=lambda:[i for i in ap.evaluate(ITEMS)]; OB=lambda:[i for i in IT() if i['t']!='frame']; FR=lambda:[i for i in IT() if i['t']=='frame'][0]
    ap.keyboard.press('r'); ap.mouse.move(200,260); ap.mouse.down(); ap.mouse.move(420,400,steps=5); ap.mouse.up(); ap.wait_for_timeout(300)
    ap.keyboard.press('n'); ap.wait_for_timeout(200); ok('N opens a comment box for the selected object',ap.locator('#cm').is_visible() and ap.inner_text('#cmH')==L('Комментарий к объекту','Comment on the object') and ap.evaluate("document.activeElement.id")=='cmT',ap.inner_text('#cmH') if ap.locator('#cm').is_visible() else 'hidden')
    ap.keyboard.type('Slides up from below, gs kx'); ap.keyboard.press('Backspace'); ap.keyboard.press('Backspace'); ap.keyboard.press('Backspace')
    ap.check('#cmM'); ok('animation flag changes the hint',ap.get_attribute('#cmT','placeholder')==L('Что движется, когда (загрузка, прокрутка, наведение) и как быстро','What moves, when (load, scroll, hover) and how fast'),ap.get_attribute('#cmT','placeholder'))
    ap.fill('#cmL','dribbble.com/shots/123'); ap.click('#cmOk'); ap.wait_for_timeout(1400); o=OB()
    ok('comment, link and flag are saved on the object; typing did not trigger hotkeys',len(o)==1 and o[0].get('note')=='Slides up from below, gs' and o[0].get('link')=='https://dribbble.com/shots/123' and o[0].get('mo')==1 and not ap.locator('#cm').is_visible(),o)
    pb=ap.locator('.pin').first.bounding_box() if ap.locator('.pin').count() else None
    ok('a purple animation pin sits at the object corner',ap.locator('.pin').count()==1 and ap.locator('.pin.mo').count()==1 and pb and pb['x']>=380 and pb['x']+pb['width']<=421 and pb['y']>=260 and pb['y']<300,pb); ap.screenshot(path='/tmp/x/c1.png')
    ap.click('.pin'); ap.wait_for_timeout(200); ok('clicking the pin reopens it with the values',ap.locator('#cm').is_visible() and ap.input_value('#cmT')=='Slides up from below, gs' and ap.input_value('#cmL')=='https://dribbble.com/shots/123' and ap.is_checked('#cmM')); ap.screenshot(path='/tmp/x/c2.png')
    ap.fill('#cmT','changed'); ap.keyboard.press('Escape'); ap.wait_for_timeout(1300); ok('Esc closes without saving',not ap.locator('#cm').is_visible() and OB()[0]['note']=='Slides up from below, gs')
    ap.click('#vM'); ap.wait_for_timeout(200); md=ap.inner_text('#md'); ok('brief carries the comment, the link and an animation list','АНИМАЦИЯ, реализовать: Slides up from below, gs. Пример по ссылке: https://dribbble.com/shots/123' in md and '## Анимации' in md and 'Пример: https://dribbble.com/shots/123' in md,md[:900]); ap.click('#vS'); ap.wait_for_timeout(200)
    ap.mouse.click(60,700); ap.wait_for_timeout(150); ap.keyboard.press('n'); ap.wait_for_timeout(200); ok('with nothing selected the comment goes to the whole artboard',ap.locator('#cm').is_visible() and ap.inner_text('#cmH')==L('Комментарий ко всему артборду','Comment on the whole artboard'),ap.inner_text('#cmH') if ap.locator('#cm').is_visible() else 'hidden')
    ap.keyboard.type('Dark theme everywhere'); ap.mouse.click(60,760); ap.wait_for_timeout(1400); f=FR(); ok('clicking outside saves it',not ap.locator('#cm').is_visible() and f.get('note')=='Dark theme everywhere' and ap.locator('.pin').count()==2 and ap.locator('.pin.mo').count()==1 and len(OB())==1,(f.get('note'),ap.locator('.pin').count(),len(OB())))
    ap.click('#vM'); ap.wait_for_timeout(200); md=ap.inner_text('#md'); ok('artboard comment is in the brief','- Dark theme everywhere' in md,md[-500:]); ap.click('#vS'); ap.wait_for_timeout(200)
    ap.click('#give'); ap.click('.menu >> text='+L('Собрать страницу','Build page')); ap.wait_for_timeout(400)
    if ap.locator('#cfg').is_visible(): ap.fill('#cCode','studio-2027'); ap.click('#cfg .dark'); ap.wait_for_timeout(300); ap.click('#give'); ap.click('.menu >> text='+L('Собрать страницу','Build page'))
    ap.click('#askSkip'); ap.wait_for_timeout(2500); b=calls[-1] if calls else {}; t=b.get('messages',[{}])[0].get('content',[{}])[0].get('text','')
    ok('page build gets the comments and the animation rule',b.get('stream') and 'АНИМАЦИЯ' in b['system'] and 'только на CSS' in b['system'] and 'Slides up from below, gs' in t and 'https://dribbble.com/shots/123' in t and 'Dark theme everywhere' in t,t[:600])
    ap.click('#vS'); ap.wait_for_timeout(300); ap.click('#sayIn'); ap.fill('#sayIn','что думаешь'); ap.keyboard.press('Enter'); ap.wait_for_timeout(1500); b=calls[-1]; t=json.dumps(b['messages'],ensure_ascii=False)
    ok('chat sees the comments too',not b.get('stream') and 'заметка: АНИМАЦИЯ, реализовать: Slides up from below, gs' in t and 'Комментарий ко всему артборду] Dark theme everywhere' in t and '10. «заметка:»' in b['system'],t[:700])
    ap.keyboard.press('Escape'); ap.mouse.click(60,700); ap.wait_for_timeout(200)
    ap.click('.pin.mo'); ap.wait_for_timeout(200); ap.click('#cmDel'); ap.wait_for_timeout(1400); o=OB(); ok('Delete removes the comment and its pin',ap.locator('.pin.mo').count()==0 and ap.locator('.pin').count()==1 and o[0].get('note') is None and o[0].get('link') is None and o[0].get('mo') is None,o)
    ap.keyboard.press('Control+z'); ap.wait_for_timeout(1400); ok('undo brings it back',ap.locator('.pin.mo').count()==1 and OB()[0].get('link')=='https://dribbble.com/shots/123',OB())
    ap.mouse.click(300,330); ap.wait_for_timeout(250); ok('object bar has a comment button',ap.locator('#ctx button[title="'+L('Комментарий для Claude (N)','Comment for Claude (N)')+'"]').count()==1,ap.inner_html('#ctx')[:300] if ap.locator('#ctx').count() else '')
    ap.screenshot(path='/tmp/x/c4.png'); print('   DBG',ap.locator('#ctx').is_visible(),ap.locator('#ctx').bounding_box(),ap.evaluate("document.getElementById('ctx').hidden+' '+getComputedStyle(document.getElementById('ctx')).cssText.slice(0,0)+document.getElementById('ctx').style.cssText")); ap.locator('#ctx button[title="'+L('Комментарий для Claude (N)','Comment for Claude (N)')+'"]').click(timeout=4000); ap.wait_for_timeout(200); print('   DBG2',ap.locator('#cm').is_visible(),ap.locator('#cmM').is_visible(),ap.is_checked('#cmM'),ap.locator('#cm').bounding_box()); ap.screenshot(path='/tmp/x/c5.png'); ap.uncheck('#cmM',timeout=4000); ap.keyboard.press('Control+Enter') if False else ap.click('#cmOk'); ap.wait_for_timeout(1400)
    ap.click('#vM'); ap.wait_for_timeout(200); md=ap.inner_text('#md'); ok('a plain comment reads as a note with a link','Заметка: Slides up from below, gs. Ссылка: https://dribbble.com/shots/123' in md and '## Анимации' not in md and ap.locator('.pin.mo').count()==0,md[:700]); ap.click('#vS')
    ap.keyboard.press('Shift+?'); ap.wait_for_timeout(200); m=ap.inner_text('.menu') if ap.locator('.menu').count() else ''; ok('N is in the shortcut list',L('Комментарий к объекту','Comment on the object') in m,m[-200:]); ap.keyboard.press('Escape')
    ap.set_viewport_size({'width':390,'height':800}); ap.wait_for_timeout(400); ap.locator('.pin').nth(1).click(timeout=5000); ap.wait_for_timeout(250); c=ap.locator('#cm').bounding_box(); ok('fits a phone width',c and c['x']>=0 and c['x']+c['width']<=390,c); ap.screenshot(path='/tmp/x/c3.png')
    print('errors',errs); print('direct calls that leaked:',LEAK); res.append(not LEAK); print('PASS' if all(res) and not errs else 'FAILED',sum(res),'/',len(res)); br.close()
