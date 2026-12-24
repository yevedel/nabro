import sys, json; sys.path.insert(0,'/tmp/x'); import srv; srv.go()
from playwright.sync_api import sync_playwright
import t3data
res=[]
def ok(n,b,x=''): res.append(bool(b)); print('ok  ' if b else 'FAIL',n,x if not b else '')
CORS={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}
ITEMS=t3data.ITEMS
with sync_playwright() as p:
    br=p.chromium.launch(args=['--no-proxy-server']); cx=br.new_context(viewport={'width':1400,'height':860},permissions=['clipboard-read','clipboard-write']); calls=[]
    def claude(r):
        if r.request.method=='OPTIONS': return r.fulfill(status=204,headers=CORS)
        calls.append(json.loads(r.request.post_data)); n=len(calls)
        c=[{'type':'tool_use','id':'t1','name':'canvas','input':{'ops':[{'op':'add_block','text':'Кейсы'}]}}] if n==1 else [{'type':'text','text':'Добавил блок под кейсы.'}]
        r.fulfill(status=200,headers={**CORS,'content-type':'application/json'},body=json.dumps({'role':'assistant','content':c,'stop_reason':'tool_use' if n==1 else 'end_turn'}))
    def figma(r):
        if r.request.method=='OPTIONS': return r.fulfill(status=204,headers=CORS)
        u=r.request.url
        if '/images/' in u: ids=u.split('ids=')[1].split('&')[0].replace('%3A',':').replace('%2C',',').split(','); return r.fulfill(headers={**CORS,'content-type':'application/json'},body=json.dumps({'images':{i:'https://img.test/'+i.replace(':','_')+'.png' for i in ids}}))
        r.fulfill(headers={**CORS,'content-type':'application/json'},body=json.dumps({'nodes':{'1:2':{'document':t3data.DOC}}}))
    cx.route('https://api.anthropic.com/**',claude); cx.route('https://api.figma.com/**',figma); cx.route('https://img.test/*',lambda r:r.fulfill(body=srv.png(600,400),headers={**CORS,'content-type':'image/png'}))
    errs=[]; ap=cx.new_page(); ap.on('pageerror',lambda e:errs.append(str(e))); ap.on('console',lambda m:m.type=='error' and 'CORS' not in m.text and 'ERR_FAILED' not in m.text and errs.append(m.text)); ap.goto('file:///home/claude/nabrosok.html'); ap.wait_for_timeout(500); ap.evaluate("localStorage.dock13='1';localStorage.dockV='0'"); ap.reload(); ap.wait_for_timeout(900)
    ok('opens as a plain file',ap.locator('#bar button').count()>=6 and 'одном файле' in ap.inner_text('#empty')); ap.screenshot(path='/tmp/x/h1.png')
    ap.click('#chatBtn'); ap.fill('#sayIn','добавь блок про опыт'); ap.keyboard.press('Enter'); ap.wait_for_timeout(500); it=ap.evaluate(ITEMS); ok('without a key simple commands work',[i['text'] for i in it if i['t']=='slot']==['Опыт'],[i.get('text') for i in it])
    ap.click('#cfgBtn'); ap.fill('#cKey','sk-test'); ap.fill('#cFig','figd_x'); ap.click('#cfg .dark'); ap.wait_for_timeout(400)
    ap.fill('#sayIn','ещё блок под кейсы'); ap.keyboard.press('Enter'); ap.wait_for_timeout(1800); it=ap.evaluate(ITEMS); ok('chat with key changes the artboard',len(calls)==2 and [i['text'] for i in it if i['t']=='slot']==['Опыт','Кейсы'],(len(calls),[i.get('text') for i in it]))
    ap.keyboard.press('Escape'); ap.click('#stage',position={'x':30,'y':200}); ap.evaluate("async()=>{const b=await (await fetch('https://img.test/x.png')).blob(),d=new DataTransfer();d.items.add(new File([b],'a.png',{type:'image/png'}));document.body.dispatchEvent(new ClipboardEvent('paste',{clipboardData:d,bubbles:true,cancelable:true}))}"); ap.wait_for_timeout(1000)
    ap.click('#ctx button:has-text("Перерисовать")'); ap.wait_for_timeout(5000); it=ap.evaluate(ITEMS); ok('paste image and redraw to vector',len([i for i in it if i.get('vec')])==1,ap.inner_text('#say'))
    ap.keyboard.press('Escape'); ap.evaluate("()=>{const d=new DataTransfer();d.setData('text/uri-list','http://localhost:8002/small.png');const s=document.getElementById('stage'),r=s.getBoundingClientRect();s.dispatchEvent(new DragEvent('drop',{dataTransfer:d,bubbles:true,cancelable:true,clientX:r.x+300,clientY:r.y+300}))}"); ap.wait_for_timeout(1500); it2=ap.evaluate(ITEMS); ok('image dragged from a site that blocks download still lands',len([i for i in it2 if i['t']=='img'])==2,ap.inner_text('#say'))
    ap.evaluate("t=>{const d=new DataTransfer();d.setData('text/plain',t);document.body.dispatchEvent(new ClipboardEvent('paste',{clipboardData:d,bubbles:true,cancelable:true}))}",'https://www.figma.com/design/KEY/About?node-id=1-2'); ap.wait_for_timeout(2500); it=ap.evaluate(ITEMS); ok('figma by link',len([i for i in it if i['t']=='fig' and i['src']])==2,ap.inner_text('#say'))
    ap.click('#fbBtn'); ap.fill('#fbGood','быстро'); ap.click('#fb .dark'); ap.wait_for_timeout(400); cb=ap.evaluate('navigator.clipboard.readText()'); ok('feedback copied as text','Что зашло: быстро' in cb and 'Чего не хватает: ничего' in cb,cb)
    ap.click('#vM'); ok('brief builds',ap.inner_text('#md').count('Готовый блок из Figma')==2,ap.inner_text('#md')[:300]); ap.click('#vS'); ap.wait_for_timeout(300); ap.screenshot(path='/tmp/x/h2.png')
    ap.reload(); ap.wait_for_timeout(900); ok('work survives a reload',len(ap.evaluate(ITEMS))==len(it)+0)
    print('errors',errs[:5]); print('PASS' if all(res) else 'FAILED',sum(res),'/',len(res)); br.close()
