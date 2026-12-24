import sys, json, re, base64; sys.path.insert(0,'/tmp/x'); import srv, t3data
from playwright.sync_api import sync_playwright
F=sys.argv[1] if len(sys.argv)>1 else '/home/claude/nabrosok.html'; EN='out' in F
L=(lambda ru,en: en if EN else ru)
res=[]; LEAK=[]
def ok(n,b,x=''): res.append(bool(b)); print('ok  ' if b else 'FAIL',n,x if not b else '')
CORS={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}
PNG=base64.b64encode(srv.png(64,48)).decode()
TRAY="(async()=>{const d=await new Promise(y=>{const r=indexedDB.open('nabrosok',1);r.onsuccess=()=>y(r.result)});return await new Promise(y=>{const q=d.transaction('tray').objectStore('tray').getAll();q.onsuccess=()=>y(q.result.sort((a,b)=>a.ts-b.ts).map(T=>({id:T.id,cat:T.cat||'',pj:T.pj||[],css:!!T.css,name:T.name})))})})()"
PJ="(async()=>{const d=await new Promise(y=>{const r=indexedDB.open('nabrosok',1);r.onsuccess=()=>y(r.result)});return await new Promise(y=>{const q=d.transaction('s').objectStore('s').get('projects');q.onsuccess=()=>y(q.result)})})()"
CSSREC={'id':'css-0001-aaaa','name':'stripe.com','url':'https://stripe.com/','title':'Stripe','tags':[],'ts':1,'w':64,'h':48,'css':{'fonts':[{'ff':'Sohne','fs':56,'fw':600,'lh':1.1},{'ff':'Sohne','fs':18,'fw':400}],'text':['#0a2540','#425466'],'bg':['#ffffff','#f6f9fc'],'radius':['8px','pill'],'btn':[{'bg':'#635bff','color':'#ffffff','r':16,'pad':'8px 16px','fs':15,'fw':600}],'page':{'ff':'Sohne','bg':'#ffffff'}}}
with sync_playwright() as p:
    br=p.chromium.launch(args=['--no-proxy-server']); cx=br.new_context(viewport={'width':1400,'height':860}); calls=[]; img=[]
    def claude(r):
        if r.request.method=='OPTIONS': return r.fulfill(status=204,headers=CORS)
        b=json.loads(r.request.post_data); calls.append(b); txt=json.dumps(b['messages'],ensure_ascii=False); J=lambda c,stop='end_turn': r.fulfill(status=200,headers={**CORS,'content-type':'application/json'},body=json.dumps({'role':'assistant','content':c,'stop_reason':stop}))
        if b.get('stream'):
            m=re.search(r'img:(\d+)',txt); page='<!doctype html><html><head><meta charset="utf-8"><title>A</title></head><body><h1>Hi</h1>'+('<img src="img:%s" alt="x">'%m.group(1) if m else '')+'</body></html>'
            sse='event: message_start\ndata: {"type":"message_start"}\n\n'+'event: content_block_delta\ndata: '+json.dumps({'type':'content_block_delta','index':0,'delta':{'type':'text_delta','text':page}})+'\n\ndata: {"type":"message_stop"}\n\n'
            return r.fulfill(status=200,headers={**CORS,'content-type':'text/event-stream'},body=sse)
        sysm=b.get('system','')
        if 'фидбэк клиента' in sysm: return J([{'type':'text','text':'Вот правки:\n[{"where":"Первый экран","what":"Заменить заголовок на Hello"},{"where":"Футер","what":"Добавить телефон"}]'}])
        if 'арт-директор' in sysm: return J([{'type':'text','text':json.dumps([{'id':int(x),'prompt':'PROMPT for %s, soft light'%x} for x in re.findall(r'id (\d+): блок',b['messages'][0]['content'][0]['text'])])}])
        last=b['messages'][-1]; lc=last['content'] if isinstance(last['content'],list) else []
        tr=[x for x in lc if x.get('type')=='tool_result']
        if tr:
            c=tr[0]['content']
            if isinstance(c,list): ids=re.findall(r'id ([0-9a-z-]{8})',' '.join(x.get('text','') for x in c if x.get('type')=='text'))[:2]; return J([{'type':'tool_use','id':'t2','name':'shelf','input':{'op':'use','ids':ids}}],'tool_use')
            return J([{'type':'text','text':'Готово.'}])
        ut=' '.join(x.get('text','') for x in lc if x.get('type')=='text')
        if 'песочниц' in ut: return J([{'type':'tool_use','id':'t1','name':'shelf','input':{'op':'list','query':'hero'}}],'tool_use')
        if 'через edit_page' in ut: return J([{'type':'tool_use','id':'t3','name':'edit_page','input':{'edits':[{'find':'<h1>Hi</h1>','replace':'<h1>Hello</h1>'}]}}],'tool_use')
        return J([{'type':'text','text':'Понял.'}])
    def openai(r):
        if r.request.method=='OPTIONS': return r.fulfill(status=204,headers=CORS)
        img.append({'b':json.loads(r.request.post_data),'auth':r.request.headers.get('authorization') or ('code '+str(r.request.headers.get('x-nabro-code')))}); r.fulfill(status=200,headers={**CORS,'content-type':'application/json'},body=json.dumps({'created':1,'data':[{'b64_json':PNG}]}))
    cx.route('https://nabro-ledo.vercel.app/api/claude',claude); cx.route('https://nabro-ledo.vercel.app/api/image',openai); cx.route('https://api.anthropic.com/**',lambda r:(LEAK.append(r.request.url),r.abort())); cx.route('https://api.openai.com/**',lambda r:(LEAK.append(r.request.url),r.abort()))
    errs=[]; ap=cx.new_page(); ap.on('pageerror',lambda e:errs.append(str(e))); ap.goto('file://'+F); ap.wait_for_timeout(500); ap.evaluate("localStorage.dock13='1';localStorage.dockV='0'"); ap.reload(); ap.wait_for_timeout(500); ap.evaluate("localStorage.barPos=JSON.stringify({side:'b',at:.1})"); ap.reload(); ap.wait_for_timeout(900)
    IT=lambda:ap.evaluate(t3data.ITEMS.replace("vec:i.vec?i.vec.length:undefined","vec:i.vec?i.vec.length:undefined,gen:i.gen,css:i.css?1:undefined,hist:i.hist?i.hist.length:undefined,page:i.page?i.page.length:undefined,pg:i.page")); T=lambda t:[i for i in IT() if i['t']==t]
    menu=lambda btn,txt: (ap.click(btn), ap.wait_for_timeout(120), ap.locator('.menu button',has_text=txt).first.click(), ap.wait_for_timeout(250))
    # --- проекты
    P1=L('Проект 1','Project 1'); ok('a project button shows the first project',ap.inner_text('#projBtn').strip()==P1,ap.inner_text('#projBtn'))
    ap.keyboard.press('r'); ap.mouse.move(200,260); ap.mouse.down(); ap.mouse.move(420,400,steps=5); ap.mouse.up(); ap.wait_for_timeout(1300); ap.keyboard.press('Escape')
    menu('#projBtn',L('Новый проект','New project')); ok('New project asks for a name',ap.locator('#nm').is_visible() and ap.input_value('#nmI')==L('Проект 2','Project 2'),ap.locator('#nm').is_visible())
    ap.fill('#nmI','Client A'); ap.click('#nm .dark'); ap.wait_for_timeout(1500); ok('the new project opens empty',ap.inner_text('#projBtn').strip()=='Client A' and len(T('rect'))==0 and len(T('frame'))==1,(ap.inner_text('#projBtn'),len(T('rect'))))
    ap.keyboard.press('t'); ap.mouse.click(300,300); ap.wait_for_timeout(200); ap.keyboard.type('Second'); ap.keyboard.press('Escape'); ap.wait_for_timeout(1300)
    menu('#projBtn',P1); ap.wait_for_timeout(1300); ok('switching back restores the first project',ap.inner_text('#projBtn').strip()==P1 and len(T('rect'))==1 and len(T('text'))==0,(len(T('rect')),len(T('text'))))
    menu('#projBtn',L('Переименовать проект','Rename project')); ap.fill('#nmI','Main'); ap.keyboard.press('Enter'); ap.wait_for_timeout(500)
    ap.reload(); ap.wait_for_timeout(1200); pj=ap.evaluate(PJ); ok('projects survive a reload',ap.inner_text('#projBtn').strip()=='Main' and len(T('rect'))==1 and [x['name'] for x in pj['list']]==['Main','Client A'],pj)
    menu('#projBtn','Client A'); ap.wait_for_timeout(1300); a=len(T('text')); menu('#projBtn',L('Удалить этот проект','Delete this project')); ap.wait_for_timeout(200); ap.locator('.menu button',has_text=L('Да, удалить','Yes, delete')).click(); ap.wait_for_timeout(1500); pj=ap.evaluate(PJ)
    ok('a project can be deleted after a second confirmation',a==1 and len(pj['list'])==1 and ap.inner_text('#projBtn').strip()=='Main' and len(T('rect'))==1,(a,pj))
    # --- лоток: категории, проект, стили
    for n in range(3):
        with ap.expect_file_chooser() as fc: ap.click('#trayAdd')
        fc.value.set_files([{'name':'r%d.png'%n,'mimeType':'image/png','buffer':srv.png(500,300+n*40)}]); ap.wait_for_timeout(900)
    ap.locator('.card').first.locator('.meta .ib').click(); ap.wait_for_timeout(120); ap.locator('.menu button',has_text=L('В категорию','To category')).click(); ap.wait_for_timeout(200); ap.locator('.menu button',has_text=L('Новая категория','New category')).click(); ap.wait_for_timeout(200); ap.fill('#nmI','Hero'); ap.click('#nm .dark'); ap.wait_for_timeout(600)
    tr=ap.evaluate(TRAY); ok('a shelf card gets a category',[x['cat'] for x in tr].count('Hero')==1 and ap.locator('.card small.cat').count()==1 and ap.inner_text('.card small.cat')=='Hero',tr)
    menu('#catBtn','Hero'); a=ap.locator('.card').count(); menu('#catBtn',L('Все','All')); ok('the shelf filters by category',a==1 and ap.locator('.card').count()==3 and ap.text_content('#catBtn').strip()==L('Все','All'),(a,ap.locator('.card').count()))
    ap.locator('.card .pic').nth(1).click(); ap.wait_for_timeout(1300); menu('#catBtn',L('Этот проект','This project')); a=ap.locator('.card').count(); menu('#catBtn',L('Все','All')); tr=ap.evaluate(TRAY)
    ok('a card used on the artboard joins the project',a==1 and sum(len(x['pj']) for x in tr)==1,(a,tr))
    ap.evaluate("(async(rec)=>{const c=document.createElement('canvas');c.width=64;c.height=48;c.getContext('2d').fillRect(0,0,64,48);rec.src=c.toDataURL('image/png');rec.ts=Date.now();const d=await new Promise(y=>{const r=indexedDB.open('nabrosok',1);r.onsuccess=()=>y(r.result)});await new Promise(y=>{const q=d.transaction('tray','readwrite').objectStore('tray').put(rec);q.onsuccess=y});new BroadcastChannel('nabrosok').postMessage({t:'tray',id:rec.id})})",CSSREC); ap.wait_for_timeout(900)
    ok('a capture with site styles shows an Aa badge',ap.locator('.card .aa').count()==1 and 'Sohne 56/600' in (ap.get_attribute('.card .aa','title') or ''),ap.get_attribute('.card .aa','title') if ap.locator('.card .aa').count() else ap.locator('.card').count())
    ap.keyboard.press('Escape'); ap.mouse.click(700,650); ap.locator('.card .pic').first.click(); ap.wait_for_timeout(1300); ap.click('#vM'); ap.wait_for_timeout(200); md=ap.inner_text('#md'); ap.click('#vS'); ap.wait_for_timeout(200)
    ok('the brief carries exact fonts, colours and the button from the site','Стили с сайта: шрифты (семейство кегль/жирность): Sohne 56/600 lh 1.1, Sohne 18/400; цвет текста #0a2540 #425466; фон #ffffff #f6f9fc; скругления 8px, pill; кнопка: фон #635bff, текст #ffffff, r 16px, отступы 8px 16px, 15/600' in md,md[:900])
    # --- Claude подбирает из лотка
    ap.click('#cfgBtn'); ap.fill('#cCode','studio-2027'); ok('settings have an OpenAI key and image model',ap.input_value('#cImg')=='gpt-image-2.5-flare'); ap.click('#cfg .dark'); ap.wait_for_timeout(300)
    n0=len(T('img')); c0=len(calls); ap.keyboard.press('Escape'); ap.mouse.click(700,650); ap.click('#sayIn'); ap.fill('#sayIn','подбери из песочницы что-нибудь для hero'); ap.keyboard.press('Enter'); ap.wait_for_timeout(3500)
    cl=calls[c0:]; trs=[x for m in cl[1]['messages'] if isinstance(m['content'],list) for x in m['content'] if x.get('type')=='tool_result'] if len(cl)>1 else []
    ok('Claude lists the shelf with pictures and puts its picks on the artboard',len(cl)==3 and any(t['name']=='shelf' for t in cl[0]['tools']) and trs and isinstance(trs[0]['content'],list) and sum(x['type']=='image' for x in trs[0]['content'])==4 and len(T('img'))==n0+2 and '11. Песочница' in cl[0]['system'],(len(cl),len(T('img')),n0)); ap.screenshot(path='/tmp/x/s1.png')
    # --- сборка, правки клиента, версии
    ap.keyboard.press('Escape'); ap.mouse.click(700,650); ap.click('#tFb'); ap.wait_for_timeout(200); ok('the Feedback tab opens with an empty state',ap.locator('#fbP').is_visible() and ap.locator('#fbL .fbC').count()==0 and ap.locator('#fbL .fbE').count()==1)
    ap.fill('#fbkT','Привет! В целом нравится. На первом экране давай заменим заголовок на Hello. И в футер добавьте телефон, пожалуйста. По срокам обсудим позже.'); ap.click('#fbkGo'); ap.wait_for_timeout(1200)
    ok('Claude turns the transcript into a round of edits',ap.locator('#fbL .fbC').count()==1 and ap.locator('#fbL li').count()==2 and ap.locator('.fbA .plain').is_disabled() and 'Hello' in ap.inner_text('#fbL') and ap.get_attribute('#tFb','data-n')=='2' and ap.input_value('#fbkT')=='',ap.inner_text('#fbL')); ap.screenshot(path='/tmp/x/s2.png')
    menu('#give',L('Собрать страницу','Build page')); ap.click('#askSkip'); ap.wait_for_timeout(2500); f=T('frame')[0]; ok('page is built',f.get('page') and '<h1>Hi</h1>' in f['pg'])
    ap.click('#tFb'); ap.wait_for_timeout(200); ap.locator('#fbL li input').nth(1).check(); ap.wait_for_timeout(400); ok('a ticked edit is closed, the round stays and the page button is active',ap.locator('#fbL li').count()==2 and ap.locator('#fbL li.done').count()==1 and ap.locator('.fbA .plain').is_enabled() and ap.get_attribute('#tFb','data-n')=='1')
    ap.click('#vM'); ap.wait_for_timeout(200); md=ap.inner_text('#md'); ok('the brief lists only the open client edits','## Правки от клиента' in md and '- Раунд 1, не сделано: Первый экран: Заменить заголовок на Hello' in md and 'Добавить телефон' not in md,md[-500:]); ap.click('#vP'); ap.wait_for_timeout(300)
    c0=len(calls); ap.click('.fbA .plain'); ap.wait_for_timeout(3500); f=T('frame')[0]; sent=json.dumps(calls[c0]['messages'],ensure_ascii=False) if len(calls)>c0 else ''
    ok('applying to the page edits it, keeps the old version and closes the round','<h1>Hello</h1>' in f['pg'] and f.get('hist')==1 and 'Заменить заголовок на Hello' in sent and 'Добавить телефон' not in sent and ap.locator('#page').is_visible() and ap.locator('#fbL li.done').count()==2 and ap.locator('.fbA').count()==0 and (ap.get_attribute('#tFb','data-n') or '')=='',(f.get('hist'),sent[-300:]))
    ap.click('#pgVer'); ap.wait_for_timeout(150); m=ap.inner_text('.menu'); ap.locator('.menu button').nth(1).click(); ap.wait_for_timeout(1300); f=T('frame')[0]; ok('Versions brings the earlier page back',L('правка словами','edit by words') in m and '<h1>Hi</h1>' in f['pg'] and f.get('hist')==1,(m,f.get('hist')))
    ap.click('#vS'); ap.wait_for_timeout(300); ap.fill('#fbkOne','Footer: add a phone number'); ap.keyboard.press('Enter'); ap.wait_for_timeout(400); ok('a typed edit joins the latest round',ap.locator('#fbL .fbC').count()==1 and ap.locator('#fbL li').count()==3 and 'Footer:' in ap.inner_text('#fbL li >> nth=2'),ap.inner_text('#fbL'))
    c0=len(calls); ap.click('.fbA .dark'); ap.wait_for_timeout(2500); sent=json.dumps(calls[c0]['messages'],ensure_ascii=False) if len(calls)>c0 else ''
    ok('applying to the artboard works on a copy and links the round to that version',len(T('frame'))==2 and 'копия артборда' in sent and 'add a phone number' in sent and ap.locator('#stage').is_visible() and ap.locator('.fbV').count()==1,(len(T('frame')),sent[-200:]))
    # --- генерация картинок
    ap.keyboard.press('Escape'); ap.keyboard.press('f'); ap.mouse.move(760,330); ap.mouse.down(); ap.mouse.move(860,420,steps=5); ap.mouse.up(); ap.wait_for_timeout(500)
    sl=T('slot'); ap.keyboard.press('n'); ap.wait_for_timeout(200); ap.keyboard.type('mountain at dawn'); ap.click('#cmOk'); ap.wait_for_timeout(1300); sl=T('slot'); sid=sl[-1]['id'] if sl else 0
    ap.keyboard.press('Escape'); ap.mouse.click(120,720); menu('#give',L('Сгенерировать картинки','Generate images')); ap.wait_for_timeout(1500)
    rows=ap.locator('#genL .gr').count(); pv=ap.locator('#genL textarea').last.input_value() if rows else ''
    ok('the image dialog lists empty blocks with prompts written by Claude',ap.locator('#gen').is_visible() and rows==len(sl) and rows>=1 and pv=='PROMPT for %d, soft light'%sid and str(rows) in ap.inner_text('#genGo'),(rows,len(sl),pv,ap.inner_text('#genGo') if ap.locator('#gen').is_visible() else 'closed')); ap.screenshot(path='/tmp/x/s3.png')
    for k in range(rows-1): ap.locator('#genL input[type=checkbox]').nth(k).uncheck()
    ap.click('#genGo'); ap.wait_for_timeout(2500); g=[i for i in T('img') if i.get('gen')]
    ok('generation fills the block with the picture and keeps the comment',len(img)==1 and img[0]['b']['model']=='gpt-image-2.5-flare' and img[0]['b']['prompt']=='PROMPT for %d, soft light'%sid and img[0]['auth']=='code studio-2027' and len(g)==1 and g[0]['id']==sid and g[0].get('note')=='mountain at dawn' and not ap.locator('#gen').is_visible(),(img,g,ap.inner_text('#genS') if ap.locator('#gen').is_visible() else ''))
    ap.keyboard.press('Control+z'); ap.wait_for_timeout(400); a=len([i for i in T('slot') if i['id']==sid]); ap.keyboard.press('Control+Shift+z'); ap.wait_for_timeout(1300); ok('undo returns the empty block',a==1 and len([i for i in T('img') if i.get('gen')])==1,a)
    c0=len(calls); menu('#give',L('Собрать страницу','Build page')); ap.click('#askSkip'); ap.wait_for_timeout(2500); c0+=[bool(x.get('stream')) for x in calls[c0:]].index(True); cur=[f for f in T('frame') if f.get('page')][-1]; sd=ap.evaluate("document.getElementById('pgFrame').srcdoc"); tx=json.dumps(calls[c0]['messages'],ensure_ascii=False)
    ok('the built page shows the generated picture','img:%d'%sid in cur['pg'] and 'src="data:image/webp' in sd and 'img:%d'%sid not in sd and 'Своя картинка дизайнера, адрес img:%d'%sid in tx and 'Свои картинки дизайнера' in calls[c0]['system'],(cur['pg'][-120:],sd[-80:]))
    print('errors',errs); print('direct calls that leaked:',LEAK); res.append(not LEAK); print('PASS' if all(res) and not errs else 'FAILED',sum(res),'/',len(res)); br.close()
