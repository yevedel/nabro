import sys, json; sys.path.insert(0,'/tmp/x'); import srv, t3data; srv.go()
from playwright.sync_api import sync_playwright
res=[]
def ok(n,b,x=''): res.append(bool(b)); print('ok  ' if b else 'FAIL',n,x if not b else '')
CORS={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}
PAGE='<!doctype html><html lang="ru"><head><meta charset="utf-8"><title>About</title><style>body{margin:0;font-family:Georgia}h1{font-size:48px;margin:60px}p{margin:60px}</style></head><body><h1>Дизайн, который доезжает до продакшена</h1><p>Десять лет в продукте.</p></body></html>'
ITEMS=t3data.ITEMS.replace("vec:i.vec?i.vec.length:undefined","vec:i.vec?i.vec.length:undefined,page:i.page")
with sync_playwright() as p:
    br=p.chromium.launch(args=['--no-proxy-server']); cx=br.new_context(viewport={'width':1400,'height':860},permissions=['clipboard-read','clipboard-write']); calls=[]
    def claude(r):
        if r.request.method=='OPTIONS': return r.fulfill(status=204,headers=CORS)
        b=json.loads(r.request.post_data); calls.append(b)
        if b.get('stream'):
            parts=['Вот страница:\n```html\n',PAGE[:120],PAGE[120:400],PAGE[400:],'\n```']; sse='event: message_start\ndata: {"type":"message_start"}\n\n'+''.join('event: content_block_delta\ndata: '+json.dumps({'type':'content_block_delta','index':0,'delta':{'type':'text_delta','text':t}})+'\n\n' for t in parts)+'event: content_block_delta\ndata: {"type":"content_block_delta","index":0,"delta":{"type":"thinking_delta","thinking":"x"}}\n\ndata: {"type":"message_stop"}\n\n'
            return r.fulfill(status=200,headers={**CORS,'content-type':'text/event-stream'},body=sse)
        last=b['messages'][-1]['content']
        if last[0]['type']=='tool_result': c=[{'type':'text','text':'Сделал заголовок крупнее.'}]; sr='end_turn'
        elif 'собери' in last[-1].get('text',''): c=[{'type':'tool_use','id':'t2','name':'build_page','input':{'from':'tray'}}]; sr='tool_use'
        else: c=[{'type':'tool_use','id':'t1','name':'edit_page','input':{'edits':[{'find':'h1{font-size:48px','replace':'h1{font-size:88px'},{'find':'нет такого','replace':'x'}]}}]; sr='tool_use'
        r.fulfill(status=200,headers={**CORS,'content-type':'application/json'},body=json.dumps({'role':'assistant','content':c,'stop_reason':sr}))
    cx.route('https://api.anthropic.com/**',claude); cx.route('https://img.test/*',lambda r:r.fulfill(body=srv.png(600,400),headers={**CORS,'content-type':'image/png'}))
    errs=[]; ap=cx.new_page(); ap.on('pageerror',lambda e:errs.append(str(e))); ap.on('console',lambda m:m.type=='error' and errs.append(m.text)); ap.goto('file:///home/claude/nabrosok.html'); ap.wait_for_timeout(500); ap.evaluate("localStorage.dock13='1';localStorage.dockV='0'"); ap.reload(); ap.wait_for_timeout(900)
    ap.click('#vP'); ok('page view opens with an empty state',ap.locator('#pgNone').is_visible() and not ap.locator('#stage').is_visible())
    ap.click('#pgGo'); ap.wait_for_timeout(400); ok('no key: asks for it, sends nothing',ap.locator('#cfg').is_visible() and not calls); ap.fill('#cKey','sk-test'); ap.click('#cfg .dark'); ap.wait_for_timeout(300)
    ap.click('#pgGo'); ap.wait_for_timeout(500); ok('empty artboard: says so',not calls and 'пустой' in ap.inner_text('#pgErr'),ap.inner_text('#pgErr'))
    ap.click('#vS'); ap.click('#stage',position={'x':30,'y':200}); ap.evaluate("async()=>{const b=await (await fetch('https://img.test/x.png')).blob(),d=new DataTransfer();d.items.add(new File([b],'a.png',{type:'image/png'}));document.body.dispatchEvent(new ClipboardEvent('paste',{clipboardData:d,bubbles:true,cancelable:true}))}"); ap.wait_for_timeout(900); ap.keyboard.press('Escape')
    ap.click('#give'); ap.click('.menu >> text=Собрать страницу'); ap.click('#askSkip'); ap.wait_for_timeout(2500); b=calls[-1]; c=b['messages'][0]['content']
    ok('build request: streamed, brief, sketch, reference',b.get('stream') and 'один полный HTML' in b['system'] and 'Бриф дизайнера' in c[0]['text'] and [x['type'] for x in c]==['text','text','image','text','image'] and c[3]['text'].startswith('Референс'),[x['type'] for x in c])
    ok('page shown, cleaned of chatter',ap.locator('#pgFrame').is_visible() and __import__('re').sub(r' data-nb="\d+"','',ap.get_attribute('#pgFrame','srcdoc'))==PAGE and ap.get_attribute('#pgFrame','sandbox')=='allow-same-origin',ap.get_attribute('#pgFrame','srcdoc')[:80])
    ok('rendered inside the frame',ap.frame_locator('#pgFrame').locator('h1').inner_text().startswith('Дизайн, который'))
    ap.click('#pgC'); ok('code tab',ap.inner_text('#pgCode').startswith('<!doctype html>')); ap.click('#pgCopy'); ap.wait_for_timeout(200); ok('copy code',ap.evaluate('navigator.clipboard.readText()')==PAGE); ap.click('#pgV'); ap.wait_for_timeout(600); ap.screenshot(path='/tmp/x/p1.png'); ap.set_viewport_size({'width':390,'height':844}); ap.wait_for_timeout(400); ap.screenshot(path='/tmp/x/p3.png'); ap.set_viewport_size({'width':1400,'height':860}); ap.wait_for_timeout(300)
    n=len(calls); ap.fill('#pgIn','сделай заголовок крупнее'); ap.keyboard.press('Enter'); ap.wait_for_timeout(1800); q=calls[n]['messages'][-1]['content']
    ok('edit request carries the page html','смотрит на собранную страницу' in q[0]['text'] and 'h1{font-size:48px' in q[0]['text'] and 'edit_page' in [t['name'] for t in calls[n]['tools'] if 'name' in t])
    ok('edit applied to preview, bad edit reported',('h1{font-size:88px' in ap.get_attribute('#pgFrame','srcdoc')) and 'встречается 0 раз' in calls[n+1]['messages'][-1]['content'][0]['content'],calls[n+1]['messages'][-1]['content'][0]['content'])
    ap.keyboard.press('Control+z') if False else None
    pg=[i for i in ap.evaluate(ITEMS) if i['t']=='frame'][0].get('page',''); ok('page saved with the artboard','font-size:88px' in pg)
    ap.click('#vS'); ap.wait_for_timeout(200); ok('back to artboard',ap.locator('#stage').is_visible() and not ap.locator('#page').is_visible())
    ap.click('#lazy') if ap.locator('#lazy').is_visible() else None
    ap.set_input_files('#fImg',[]); ap.evaluate("()=>{}"); 
    with ap.expect_file_chooser() as fc: ap.click('#trayAdd')
    ap.click('#tTray'); fc.value.set_files({'name':'ref.png','mimeType':'image/png','buffer':srv.png(500,700)}); ap.wait_for_timeout(1000)
    print('   DBG',ap.locator('.card').count(),ap.get_attribute('#cards','hidden'),ap.evaluate("getComputedStyle(document.getElementById('lazy')).display+' '+document.getElementById('lazy').getBoundingClientRect().height+' '+document.querySelectorAll('.menu').length")); ap.screenshot(path='/tmp/x/p2.png')
    ok('lazy button appears with cards',ap.locator('#lazy').is_visible()); n=len(calls); ap.click('#lazy'); ap.click('#askSkip'); ap.wait_for_timeout(2500); n+=[bool(x.get('stream')) for x in calls[n:]].index(True); c=calls[n]['messages'][0]['content']
    ok('lazy build: only tray pictures',calls[n].get('stream') and 'Набросок дизайнер не делал' in c[0]['text'] and [x['type'] for x in c]==['text','text','image'] and ap.locator('#pgFrame').is_visible(),[x['type'] for x in c])
    n=len(calls); ap.click('#vS'); ap.click('#chatBtn'); ap.fill('#sayIn','собери страницу из лотка'); ap.keyboard.press('Enter'); ap.click('#askSkip'); ap.wait_for_timeout(3000); ok('chat can start a build',any(x.get('stream') for x in calls[n:]) and ap.locator('#page').is_visible())
    ap.reload(); ap.wait_for_timeout(900); ap.click('#vP'); ap.wait_for_timeout(300); ok('page survives a reload',ap.locator('#pgFrame').is_visible() and '<h1' in ap.get_attribute('#pgFrame','srcdoc'))
    cx2=br.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True); 
    print('errors',errs[:5]); print('PASS' if all(res) else 'FAILED',sum(res),'/',len(res)); br.close()
