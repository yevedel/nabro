import sys, json, time; sys.path.insert(0,'/tmp/x'); import real, srv
res=[]
def ok(n,b,x=''): res.append(bool(b)); print('ok  ' if b else 'FAIL',n,x if not b else '')
ITEMS="(async()=>{const d=await new Promise(y=>{const r=indexedDB.open('nabrosok',1);r.onsuccess=()=>y(r.result)});return await new Promise(y=>{const q=d.transaction('s').objectStore('s').get('v1');q.onsuccess=()=>y((q.result?.S?.items||[]).map(i=>({...i,src:i.src?'S':undefined,svg:i.svg?'V':undefined,vec:i.vec?i.vec.length:undefined})))})})()"
calls=[]; mode={'v':'ok'}
def claude(route):
    rq=route.request; b=json.loads(rq.post_data); calls.append((dict(rq.headers),b))
    if mode['v']=='401': return route.fulfill(status=401,content_type='application/json',body=json.dumps({'type':'error','error':{'type':'authentication_error','message':'invalid x-api-key'}}))
    n=len(calls)
    if n==1: c=[{'type':'text','text':'Добавляю блок.'},{'type':'tool_use','id':'tu1','name':'canvas','input':{'ops':[{'op':'add_block','text':'Отзывы','y':120,'h':420},{'op':'note','text':'Отзывы ставим сразу под героем'}]}}]; sr='tool_use'
    elif n==2: c=[{'type':'server_tool_use','id':'st1','name':'web_search','input':{'query':'testimonial section design'}},{'type':'web_search_tool_result','tool_use_id':'st1','content':[{'type':'web_search_result','url':'https://example.test/a','title':'A','encrypted_content':'xx'}]}]; sr='pause_turn'
    elif n==3: c=[{'type':'tool_use','id':'tu2','name':'references','input':{'title':'Отзывы: куда смотреть','queries':[{'label':'Крупные цитаты','q':'big quote testimonial','sites':['dribbble','cosmos']},{'label':'Видео-отзывы','q':'video testimonial grid'}],'links':[{'title':'Пример A','url':'https://example.test/a','why':'цитата на весь экран'}]}}]; sr='tool_use'
    else: c=[{'type':'text','text':'Собрал три направления. '},{'type':'text','text':'Начни с крупных цитат.','citations':[{'type':'web_search_result_location','url':'https://example.test/a','title':'A','cited_text':'x','encrypted_index':'y'}]}]; sr='end_turn'
    route.fulfill(status=200,content_type='application/json',body=json.dumps({'id':'m','type':'message','role':'assistant','content':c,'stop_reason':sr,'usage':{}}))
B=lambda x,y,w,h:{'x':x,'y':y,'width':w,'height':h}
DOC={'id':'1:2','name':'About','type':'FRAME','absoluteBoundingBox':B(100,200,1440,1700),'fills':[{'type':'SOLID','color':{'r':1,'g':1,'b':1,'a':1}}],'children':[
 {'id':'1:10','name':'Hero','type':'FRAME','absoluteBoundingBox':B(100,200,1440,800),'fills':[{'type':'SOLID','color':{'r':.07,'g':.09,'b':.1,'a':1}}],'children':[
   {'id':'1:11','name':'Title','type':'TEXT','absoluteBoundingBox':B(180,300,600,192),'characters':'Design that ships and keeps shipping','fills':[{'type':'SOLID','color':{'r':1,'g':1,'b':1,'a':1}}],'style':{'fontFamily':'Inter','fontWeight':700,'fontSize':80,'lineHeightPx':96,'textAlignHorizontal':'LEFT','textAutoResize':'HEIGHT'}},
   {'id':'1:12','name':'Photo','type':'RECTANGLE','absoluteBoundingBox':B(900,280,520,640),'cornerRadius':24,'fills':[{'type':'IMAGE','imageRef':'ref1','scaleMode':'FILL'}]},
   {'id':'1:13','name':'Icon','type':'VECTOR','absoluteBoundingBox':B(180,560,48,48),'fills':[{'type':'SOLID','color':{'r':1,'g':.3,'b':.2,'a':1}}]},
   {'id':'1:14','name':'Hidden','type':'TEXT','visible':False,'absoluteBoundingBox':B(180,700,100,20),'characters':'nope','style':{'fontSize':12}},
   {'id':'1:15','name':'Btn','type':'FRAME','absoluteBoundingBox':B(180,640,200,56),'cornerRadius':28,'fills':[{'type':'SOLID','color':{'r':1,'g':.35,'b':.2,'a':1}}],'children':[{'id':'1:16','name':'L','type':'TEXT','absoluteBoundingBox':B(230,658,100,20),'characters':'Write me','fills':[{'type':'SOLID','color':{'r':0,'g':0,'b':0,'a':1}}],'style':{'fontFamily':'Inter','fontWeight':500,'fontSize':16,'lineHeightPx':20,'textAlignHorizontal':'CENTER','textAutoResize':'WIDTH_AND_HEIGHT'}}]}]},
 {'id':'1:20','name':'Numbers','type':'FRAME','absoluteBoundingBox':B(100,1000,1440,900),'fills':[],'children':[{'id':'1:21','name':'n','type':'TEXT','absoluteBoundingBox':B(180,1100,300,60),'characters':'10+ years','fills':[{'type':'SOLID','color':{'r':0,'g':0,'b':0,'a':1}}],'style':{'fontFamily':'Inter','fontWeight':600,'fontSize':48,'lineHeightPx':60,'textAutoResize':'WIDTH_AND_HEIGHT'}}]}]}
fig=[]
def figma(route):
    u=route.request.url; fig.append((u,route.request.headers.get('x-figma-token')))
    if '/images/' in u:
        ids=u.split('ids=')[1].split('&')[0].replace('%3A',':').replace('%2C',',').split(','); return route.fulfill(content_type='application/json',body=json.dumps({'err':None,'images':{i:'https://img.test/'+i.replace(':','_')+'.png' for i in ids}}))
    if u.endswith('/images'): return route.fulfill(content_type='application/json',body=json.dumps({'error':False,'status':200,'meta':{'images':{'ref1':'https://img.test/ref1.png'}}}))
    one='ids=1%3A10' in u
    route.fulfill(content_type='application/json',body=json.dumps({'name':'F','nodes':{('1:10' if one else '1:2'):{'document':DOC['children'][0] if one else DOC}}}))
def body(cx,sw,pg):
    ID=sw.url.split('/')[2]; sw.evaluate("chrome.storage.local.set({cfg:{key:'sk-test',model:'claude-sonnet-5-6',figma:'figd_test',lang:'ru-RU'}})")
    cx.route('https://api.anthropic.com/**',claude); cx.route('https://api.figma.com/**',figma); cx.route('https://dribbble.com/**',lambda r:r.fulfill(body='<title>d</title>',content_type='text/html')); cx.route('https://img.test/*',lambda r:r.fulfill(body=srv.png(600,400),content_type='image/png'))
    errs=[]; ap=cx.new_page(); ap.on('pageerror',lambda e:errs.append(str(e))); ap.on('console',lambda m:m.type in('error','warning') and errs.append(m.text)); ap.set_viewport_size({'width':1400,'height':860}); ap.goto(f'chrome-extension://{ID}/app.html'); ap.wait_for_timeout(500); ap.evaluate("localStorage.dock13='1';localStorage.dockV='0'"); ap.reload(); ap.wait_for_timeout(900)
    # чат
    ap.click('#chatBtn'); ap.fill('#sayIn','добавь блок с отзывами и найди референсы'); ap.keyboard.press('Enter'); ap.wait_for_timeout(2500)
    h,b=calls[0]; ok('api headers',h.get('x-api-key')=='sk-test' and h.get('anthropic-version')=='2023-06-01' and h.get('anthropic-dangerous-direct-browser-access')=='true',h)
    ok('request shape',b['model']=='claude-sonnet-5-6' and [t.get('type') or t['name'] for t in b['tools']]==['canvas','edit_page','build_page','choose','references','shelf','web_search_20250305'] and b['messages'][0]['content'][0]['text'].startswith('[Артборд') and b['messages'][0]['content'][-1]['text'].startswith('добавь блок'),json.dumps(b,ensure_ascii=False)[:600])
    ok('4 calls: tool, pause, tool, end',len(calls)==4,len(calls))
    ok('tool_result returned',calls[1][1]['messages'][-1]['content'][0]['type']=='tool_result' and '#' in calls[1][1]['messages'][-1]['content'][0]['content'])
    ok('pause_turn resent unchanged',calls[2][1]['messages'][-1]['role']=='assistant' and calls[2][1]['messages'][-1]['content'][0]['type']=='server_tool_use')
    it=ap.evaluate(ITEMS); sl=[i for i in it if i['t']=='slot']; ok('claude added a block',len(sl)==1 and sl[0]['text']=='Отзывы' and sl[0]['y']==120 and sl[0]['w']==1440,sl)
    ap.click('#vM'); ok('note in brief','Отзывы ставим сразу под героем' in ap.inner_text('#md')); ap.click('#vS')
    ok('references card opened chat',ap.locator('#talk').is_visible() and ap.locator('.refs .chips button').count()==5 and ap.locator('.refs .lk').count()==1,ap.inner_text('#log')[:300])
    ok('reply with source chip','Начни с крупных цитат' in ap.inner_text('#log') and ap.locator('.srcs a').count()==1 and ap.locator('.m.wait').count()==0)
    ap.screenshot(path='/tmp/x/c1.png')
    ap.click('.refs .chips button >> nth=0'); ap.wait_for_timeout(700); tabs=sw.evaluate("chrome.tabs.query({}).then(t=>t.map(x=>x.pendingUrl||x.url))"); ok('search variant opens the site',any(u.startswith('https://dribbble.com/search/big%20quote') for u in tabs),tabs); ap.bring_to_front()
    mode['v']='401'; ap.fill('#sayIn','ещё'); ap.keyboard.press('Enter'); ap.wait_for_timeout(1200); ok('bad key: clear message and settings',ap.locator('.m.err').count()==1 and ap.locator('#cfg').is_visible(),ap.inner_text('#log')[-200:]); ap.screenshot(path='/tmp/x/c2.png'); ap.click('#cNo'); mode['v']='ok'
    # Figma по ссылке
    paste="t=>{const d=new DataTransfer();d.setData('text/plain',t);document.body.dispatchEvent(new ClipboardEvent('paste',{clipboardData:d,bubbles:true,cancelable:true}))}"
    ap.click('#stage',position={'x':40,'y':300}); ap.evaluate(paste,'https://www.figma.com/design/KEY123/About?node-id=1-2&t=abc'); ap.wait_for_timeout(2500); print('   SAY',ap.inner_text('#say'))
    it=ap.evaluate(ITEMS); fg=[i for i in it if i['t']=='fig']; fr=[i for i in it if i['t']=='frame' and i.get('fid')=='1:2']
    ok('figma api: token sent, 2 calls',len(fig)==2 and all(t=='figd_test' for u,t in fig) and '/files/KEY123/nodes?ids=1%3A2' in fig[0][0] and 'scale=2' in fig[1][0],fig)
    ok('figma: artboard + 2 exact sections',len(fr)==1 and fr[0]['w']==1440 and fr[0]['h']==1700 and [(i['name'],i['w'],i['h'],i['src']) for i in fg]==[('Hero',1440,800,'S'),('Numbers',1440,900,'S')],[(i['name'],i['w'],i['h'],i.get('src')) for i in fg])
    ap.screenshot(path='/tmp/x/c3.png')
    # на слои
    f0=fr[0]; ap.evaluate("()=>0"); z=ap.evaluate("(()=>{const m=document.getElementById('world').getAttribute('transform');return [+m.match(/translate\\(([-\\d.]+)/)[1],+m.match(/translate\\([-\\d.]+[ ,]+([-\\d.]+)/)[1],+m.match(/scale\\(([\\d.]+)/)[1]]})()"); sb=ap.locator('#stage').bounding_box()
    ap.mouse.click(sb['x']+z[0]+(f0['x']+700)*z[2],sb['y']+z[1]+(f0['y']+760)*z[2]); ap.wait_for_timeout(300); ap.click('#ctx button:has-text("На слои")'); ap.wait_for_timeout(2500); print('   SAY',ap.inner_text('#say'))
    it=ap.evaluate(ITEMS); ly=[i for i in it if i.get('bk') and i.get('fid')=='1:10']; kinds=[(i['t'],i.get('text','')[:24].replace('\n','|'),i['x']-f0['x'],i['y']-f0['y'],i['w'],i['h']) for i in ly]
    ok('layers: bg, wrapped title, photo, icon, button, label',[k[0] for k in kinds]==['rect','text','img','img','rect','text'] and kinds[1][2:4]==(80,100) and kinds[1][1].count('|')==1 and ly[1].get('lw') and kinds[2][2:]==(800,80,520,640) and kinds[4][2:]==(80,440,200,56) and not any('nope' in k[1] for k in kinds),kinds)
    ok('layers keep images and radius',all(i['src']=='S' for i in ly if i['t']=='img') and [i.get('r') for i in ly if i['t']=='img'][0]==24 and [i.get('al') for i in ly if i['t']=='text']==[None,'c'])
    ap.click('#vM'); m=ap.inner_text('#md'); ok('brief: layers still a finished Figma block',m.count('Готовый блок из Figma')==2 and 'Design that ships' in m,m[:500]); ap.click('#vS'); ap.screenshot(path='/tmp/x/c4.png')
    # вектор
    ap.keyboard.press('Escape'); ap.evaluate("async()=>{const b=await (await fetch('https://img.test/x.png')).blob(),d=new DataTransfer();d.items.add(new File([b],'a.png',{type:'image/png'}));document.body.dispatchEvent(new ClipboardEvent('paste',{clipboardData:d,bubbles:true,cancelable:true}))}"); ap.wait_for_timeout(1200)
    ap.click('#ctx button:has-text("Перерисовать")'); ap.wait_for_timeout(5000); it=ap.evaluate(ITEMS); v=[i for i in it if i.get('vec')]; ok('redraw to vector in background',len(v)==1 and v[0]['vec']>500,[i.get('vec') for i in it if i['t']=='img']); print('   SAY',ap.inner_text('#say')); ap.screenshot(path='/tmp/x/c5.png')
    ok('back to photo',ap.locator('#ctx button:has-text("Вернуть фото")').count()==1)
    ap.click('#cfgBtn'); ap.wait_for_timeout(300); ok('settings keep the key masked',ap.get_attribute('#cKey','type')=='password' and ap.input_value('#cKey')=='sk-test'); ap.screenshot(path='/tmp/x/c6.png'); ap.click('#cNo')
    print('errors',[e for e in errs if '401' not in e][:6]); print('PASS' if all(res) else 'FAILED',sum(res),'/',len(res))
real.run(body)
