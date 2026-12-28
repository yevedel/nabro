import sys, json, re; sys.path.insert(0,'/tmp/x'); import srv, t3data
from playwright.sync_api import sync_playwright
F=sys.argv[1] if len(sys.argv)>1 else '/home/claude/nabrosok.html'; EN='out' in F
L=(lambda ru,en: en if EN else ru)
res=[]
def ok(n,b,x=''): res.append(bool(b)); print('ok  ' if b else 'FAIL',n,x if not b else '')
CORS={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}
PJ="(async()=>{const d=await new Promise(y=>{const r=indexedDB.open('nabrosok',1);r.onsuccess=()=>y(r.result)});return await new Promise(y=>{const q=d.transaction('s').objectStore('s').get('projects');q.onsuccess=()=>y(q.result)})})()"
ST="(async()=>{const d=await new Promise(y=>{const r=indexedDB.open('nabrosok',1);r.onsuccess=()=>y(r.result)});return await new Promise(y=>{const q=d.transaction('s').objectStore('s').get('p:p1');q.onsuccess=()=>y({fb:q.result?.S?.fb||[],notes:q.result?.S?.notes||[]})})})()"
with sync_playwright() as p:
    br=p.chromium.launch(args=['--no-proxy-server']); cx=br.new_context(viewport={'width':1400,'height':860}); calls=[]; SET={}
    def claude(r):
        if r.request.method=='OPTIONS': return r.fulfill(status=204,headers=CORS)
        b=json.loads(r.request.post_data); calls.append(b); J=lambda c,stop='end_turn': r.fulfill(status=200,headers={**CORS,'content-type':'application/json'},body=json.dumps({'role':'assistant','content':c,'stop_reason':stop}))
        if 'фидбэк клиента' in b.get('system',''): return J([{'type':'text','text':'[{"where":"Hero","what":"Сделать заголовок короче"},{"where":"Footer","what":"Добавить телефон"},{"where":"","what":"Убрать третий блок"}]'}])
        last=b['messages'][-1]; lc=last['content'] if isinstance(last['content'],list) else []
        if [x for x in lc if x.get('type')=='tool_result']: return J([{'type':'text','text':'Готово.'}])
        ut=' '.join(x.get('text','') for x in lc if x.get('type')=='text')
        if 'Дизайнер смотрит бриф' in ut: return J([{'type':'tool_use','id':'t1','name':'canvas','input':{'ops':[{'op':'set','id':SET.get('id'),'text':'Hi there'}]}}],'tool_use')
        return J([{'type':'text','text':'Понял.'}])
    cx.route('https://api.anthropic.com/**',claude)
    errs=[]; ap=cx.new_page(); ap.on('pageerror',lambda e:errs.append(str(e))); ap.goto('file://'+F); ap.wait_for_timeout(1000)
    IT=lambda:ap.evaluate(t3data.ITEMS); T=lambda t:[i for i in IT() if i['t']==t]
    box=lambda s:ap.locator(s).bounding_box(); menu=lambda btn,txt: (ap.click(btn), ap.wait_for_timeout(120), ap.locator('.menu button',has_text=txt).first.click(), ap.wait_for_timeout(300))
    Z=lambda:[float(x) for x in re.findall(r'-?[\d.]+',ap.get_attribute('#world','transform'))][:3]
    # --- панель снизу по умолчанию
    bb=box('#board'); sb=box('#side'); ok('shelf and chat sit at the bottom as a low panel by default',ap.evaluate("document.getElementById('app').classList.contains('vert')") and abs(sb['height']-250)<3 and sb['y']>bb['y']+bb['height']-2 and sb['width']>1300,(sb,bb))
    ok('the panel has four tabs',[ap.locator('#sideSeg button').nth(k).get_attribute('id') for k in range(4)]==['tTray','tLib','tFb','tTalk'] and ap.locator('#loBtn').count()==0)
    # --- быстрое имя
    P1=L('Проект 1','Project 1'); w0=box('#projBtn + .qp')['width']; ap.hover('#projBtn'); ap.wait_for_timeout(300); w1=box('#projBtn + .qp')['width']
    ap.click('#projBtn + .qp'); ap.wait_for_timeout(200); v=ap.input_value('.qn .qi'); ap.keyboard.type('Acme site'); ap.keyboard.press('Enter'); ap.wait_for_timeout(700); pj=ap.evaluate(PJ)
    ok('a pencil appears on hover and renames the project in place',w0<2 and w1>20 and v==P1 and ap.inner_text('#projBtn').strip()=='Acme site' and pj['list'][0]['name']=='Acme site' and ap.locator('.qi').count()==0,(w0,w1,v,ap.inner_text('#projBtn')))
    ap.hover('#projBtn'); ap.click('#projBtn + .qp'); ap.keyboard.type('Nope'); ap.keyboard.press('Escape'); ap.wait_for_timeout(200); ok('Escape keeps the old project name',ap.inner_text('#projBtn').strip()=='Acme site' and ap.locator('.qi').count()==0)
    ap.dblclick('#frameBtn'); ap.wait_for_timeout(250); ap.keyboard.type('Landing'); ap.keyboard.press('Enter'); ap.wait_for_timeout(1300); f=T('frame')[0]
    ok('double-click renames the artboard in place',f['name']=='Landing' and ap.inner_text('#frameName')=='Landing' and ap.inner_text('#vM').strip()=='landing.md' and ap.locator('.menu').count()==0,(f['name'],ap.inner_text('#vM')))
    # --- текст: клик печатает, рамка даёт рыбу
    ap.mouse.click(200,480); ap.keyboard.press('t'); ap.mouse.click(300,200); ap.wait_for_timeout(300); e=ap.locator('#edit').count(); ap.keyboard.type('Hello'); ap.keyboard.press('Escape'); ap.wait_for_timeout(1300); t=T('text')
    ok('the text tool still types on a click',e==1 and len(t)==1 and t[0]['text']=='Hello',(e,t))
    z=Z()[2]; ap.keyboard.press('t'); ap.mouse.move(420,300); ap.mouse.down(); ap.mouse.move(600,360,steps=4); seen=ap.locator('#txBox').count(); ap.mouse.move(820,430,steps=4); ap.mouse.up(); ap.wait_for_timeout(1300); t=[i for i in T('text') if i.get('raw')]
    want=max(1,min(40,round(130/z/(20*1.45)))); n=t[0]['text'].count('\n')+1 if t else 0
    ok('dragging a box with the text tool gives placeholder text of that size',seen==1 and ap.locator('#txBox').count()==0 and len(t)==1 and t[0]['raw'].startswith('Lorem ipsum') and abs(t[0]['bw']-400/z)<3 and n==want and ap.inner_text('#ctx .lon')==str(n),(seen,n,want,t and t[0].get('bw'),400/z))
    ap.click('#ctx button[data-lo="+"]'); ap.wait_for_timeout(400); ap.click('#ctx button[data-lo="+"]'); ap.wait_for_timeout(400); ap.click('#ctx button[data-lo="-"]'); ap.wait_for_timeout(400); ap.click('#ctx button[data-al]'); ap.wait_for_timeout(1300); m=[i for i in T('text') if i.get('raw')][0]
    ok('plus, minus and centre on the object bar change the placeholder',m['text'].count('\n')+1==n+1 and m.get('al')=='c' and m['bw']==t[0]['bw'] and ap.inner_text('#ctx .lon')==str(n+1) and ap.get_attribute('#ctx button[data-al]','aria-pressed')=='true',(m['text'].count('\n')+1,n,m.get('al')))
    ap.keyboard.press('Escape'); ap.keyboard.press('f'); ap.mouse.move(900,200); ap.mouse.down(); ap.mouse.move(1100,330,steps=4); ap.mouse.up(); ap.wait_for_timeout(500); ap.locator('#ctx button',has_text='Lorem').click(); ap.wait_for_timeout(1300)
    ok('Lorem on an empty block turns it into placeholder text',len(T('slot'))==0 and len([i for i in T('text') if i.get('raw')])==2,(len(T('slot')),len(T('text'))))
    # --- панель навигации
    st=box('#stage'); zb=box('#zoomer'); ok('the navigation bar starts top right',abs(zb['y']-st['y']-10)<2 and abs(st['x']+st['width']-zb['x']-zb['width']-10)<2,(zb,st))
    g=box('#navGrip'); ap.mouse.move(g['x']+g['width']/2,g['y']+g['height']/2); ap.mouse.down(); ap.mouse.move(st['x']+400,st['y']+300,steps=5); ap.mouse.move(st['x']+150,st['y']+st['height']-70,steps=5); ap.mouse.up(); ap.wait_for_timeout(300); zb=box('#zoomer'); bar=box('#bar')
    hit=lambda a,b: a['x']<b['x']+b['width'] and b['x']<a['x']+a['width'] and a['y']<b['y']+b['height'] and b['y']<a['y']+a['height']
    ok('dragged down, it sticks to the bottom edge',ap.get_attribute('#zoomer','data-side')=='b' and abs(zb['x']-st['x']-10)<2 and st['y']+st['height']-zb['y']-zb['height'] in (14,76) and not hit(zb,bar),(zb,st))
    ap.evaluate("localStorage.barPos=JSON.stringify({side:'b',at:.01})"); ap.reload(); ap.wait_for_timeout(1100); zb=box('#zoomer'); bar=box('#bar'); st=box('#stage')
    ok('the place survives a reload and the toolbar moves aside in the same row',ap.get_attribute('#zoomer','data-side')=='b' and not hit(zb,bar) and abs(bar['y']+bar['height']-zb['y']-zb['height'])<3 and bar['x']>zb['x']+zb['width'],(zb,bar))
    ap.dblclick('#navGrip'); ap.wait_for_timeout(300); zb=box('#zoomer'); ok('double-click sends it back to the top',ap.get_attribute('#zoomer','data-side')=='t' and abs(zb['y']-st['y']-10)<2)
    # --- развернуть окно
    h0=box('#stage')['height']; ap.click('#maxB'); ap.wait_for_timeout(300); h1=box('#stage')['height']; sv=ap.locator('#side').is_visible(); pr=ap.get_attribute('#maxB','aria-pressed'); ap.click('#maxB'); ap.wait_for_timeout(300)
    ok('the artboard window expands to the whole window and back',h1>h0+200 and not sv and pr=='true' and abs(box('#stage')['height']-h0)<2 and ap.locator('#side').is_visible() and abs(box('#side')['height']-250)<3,(h0,h1,sv))
    ap.click('#maxS'); ap.wait_for_timeout(300); a=(ap.locator('#board').is_visible(),box('#side')['height']); ap.click('#maxS'); ap.wait_for_timeout(300)
    ok('the panel window expands and restores too',a[0] is False and a[1]>780 and ap.locator('#board').is_visible() and abs(box('#side')['height']-250)<3,a)
    hd=box('#board .head'); ap.mouse.dblclick(hd['x']+hd['width']*.5,hd['y']+hd['height']/2); ap.wait_for_timeout(300); a=ap.locator('#side').is_visible(); ap.keyboard.press('s'); ap.wait_for_timeout(300); ok('double-click on a window header expands it, S brings the panel back',a is False and ap.locator('#side').is_visible(),a)
    # --- бриф: правка на месте пишет в артборд
    ap.click('#vM'); ap.wait_for_timeout(300); foc=ap.evaluate("document.activeElement.id"); md=ap.inner_text('#mdBody')
    ok('the brief opens with a chat line in focus',foc=='mdIn' and '# Landing' in md and '«Hello»' in md and ap.locator('#mdBody .mv').count()==3,(foc,ap.locator('#mdBody .mv').count()))
    ap.locator('#mdBody .mv',has_text='Hello').click(); ap.wait_for_timeout(150); ap.keyboard.type('Hello world'); ap.keyboard.press('Enter'); ap.wait_for_timeout(1300); t=[i for i in T('text') if not i.get('raw')]
    ok('editing a text line in the brief changes the text on the artboard',len(t)==1 and t[0]['text']=='Hello world' and '«Hello world»' in ap.inner_text('#mdBody'),t)
    ap.fill('#mdIn','Calm tone'); ap.keyboard.press('Enter'); ap.wait_for_timeout(1300); md=ap.inner_text('#mdBody'); st0=ap.evaluate(ST)
    ok('without a key the line is saved as a note of the brief','## Указания' in md and '- Calm tone' in md and st0['notes']==[{'f':1,'t':'Calm tone'}] and ap.get_attribute('#vM','data-n')=='1' and ap.inner_text('#mdSay')!='',(md[-200:],st0['notes']))
    ap.locator('#mdBody .mv',has_text='Calm tone').click(); ap.wait_for_timeout(150); ap.keyboard.type('Calm tone, no hype'); ap.keyboard.press('Enter'); ap.wait_for_timeout(1300); a=ap.evaluate(ST)['notes']; ap.locator('#mdBody .ml',has_text='Calm tone').hover(); ap.click('#mdBody .mx2'); ap.wait_for_timeout(1300); b=ap.evaluate(ST)['notes']
    ok('a note is edited and removed in place',a==[{'f':1,'t':'Calm tone, no hype'}] and b==[] and (ap.get_attribute('#vM','data-n') or '')=='' and '## Указания' not in ap.inner_text('#mdBody'),(a,b))
    ap.click('#vS'); ap.wait_for_timeout(200); ap.click('#cfgBtn'); ap.fill('#cKey','sk-test'); ap.click('#cfg .dark'); ap.wait_for_timeout(300)
    SET['id']=t[0]['id']; ap.click('#vM'); ap.wait_for_timeout(300); c0=len(calls); ap.fill('#mdIn','make the headline shorter'); ap.keyboard.press('Enter'); ap.wait_for_timeout(3000); t=[i for i in T('text') if not i.get('raw')]; sent=json.dumps(calls[c0]['messages'],ensure_ascii=False) if len(calls)>c0 else ''
    ok('with a key the line asks Claude, who changes the artboard, and the brief follows',len(calls)>=c0+2 and 'Дизайнер смотрит бриф и просит: «make the headline shorter»' in sent and t[0]['text']=='Hi there' and '«Hi there»' in ap.inner_text('#mdBody') and ap.locator('#log .m.me').last.inner_text()=='make the headline shorter',(len(calls)-c0,t[0]['text'],sent[-200:]))
    ap.click('#vS'); ap.wait_for_timeout(300)
    # --- библиотека
    ap.click('#tLib'); ap.wait_for_timeout(300); n0=len(IT()); r0=len(T('rect'))
    ok('the Library tab lists ready sections',ap.locator('#lib').is_visible() and ap.locator('#libG .lc').count()==12 and ap.locator('#libG .lc svg').count()==12 and ap.locator('#libT button').count()==5 and not ap.locator('#cards').is_visible(),ap.locator('#libG .lc').count())
    ap.locator('#libG .lc',has_text='Hero').click(); ap.wait_for_timeout(1300); it=IT(); new=[i for i in it if i.get('lm')=='Hero']
    ok('a click puts the section on the artboard as one group',len(new)>=7 and len(set(i['gid'] for i in new))==1 and min(i['y'] for i in new)>=max(i['y']+i['h'] for i in it if not i.get('lm') and i['t']!='frame') and any(i['t']=='slot' for i in new) and L('Разгруппировать','Ungroup') in ap.inner_text('#ctx'),(len(new),ap.inner_text('#ctx')))
    ap.click('#vM'); ap.wait_for_timeout(300); md=ap.inner_text('#mdBody'); ap.click('#vS'); ap.wait_for_timeout(300)
    ok('the brief names the section instead of listing its rectangles','Секция «Hero» из библиотеки' in md and md.count('Прямоугольник')==0 and '«Headline that says' in md,md[:700])
    ap.locator('#libT button').nth(1).click(); ap.wait_for_timeout(200); c=ap.locator('#libG .lc').count(); st=box('#stage'); z=Z(); card=box('#libG .lc >> nth=0'); ap.mouse.move(card['x']+40,card['y']+30); ap.mouse.down(); ap.mouse.move(card['x']+80,card['y']-40,steps=4); gh=ap.locator('#ghost').count(); ap.mouse.move(st['x']+500,st['y']+260,steps=6); ap.mouse.up(); ap.wait_for_timeout(1300)
    ch=[i for i in IT() if i.get('lm')=='Bar chart']; wy=(260-z[1])/z[2]
    ok('a chart card can be dragged to a place on the artboard',c==5 and gh==1 and ap.locator('#ghost').count()==0 and len(ch)>=9 and abs(min(i['y'] for i in ch)-wy)<3,(c,gh,len(ch),ch and min(i['y'] for i in ch),wy))
    ap.locator('#libT button').nth(2).click(); ap.wait_for_timeout(200); c=ap.locator('#libG .lc').count(); ap.locator('#libG .lc[data-mk="scale"]').click(); ap.wait_for_timeout(1300); ch=[i for i in IT() if i.get('lm')=='Bar chart']
    ap.click('#vM'); ap.wait_for_timeout(300); md=ap.inner_text('#mdBody'); ap.click('#vS'); ap.wait_for_timeout(300)
    ok('a motion preset is saved to the selected objects and reaches the brief',c==9 and all(i.get('mo')==1 and i.get('mk')=='scale' for i in ch) and '## Анимации' in md and 'scale 0.92→1' in md,(c,md[-400:]))
    ap.keyboard.press('Escape'); ap.wait_for_timeout(200); ap.keyboard.press('Control+z'); ap.wait_for_timeout(400)
    ap.locator('#libT button').nth(0).click(); ap.wait_for_timeout(200); ap.locator('#libG .lc',has_text='Stats').click(); ap.wait_for_timeout(600); ap.click('#ctx button[data-lib]'); ap.wait_for_timeout(300); dv=ap.input_value('#nmI'); ap.fill('#nmI','My stats'); ap.click('#nm .dark'); ap.wait_for_timeout(900)
    ok('a selection is saved to the library under a name',dv==L('Модуль 1','Module 1') and ap.locator('#libT [aria-pressed=true]').get_attribute('data-k')=='my' and ap.locator('#libG .lc').count()==1 and 'My stats' in ap.inner_text('#libG'),(dv,ap.inner_text('#libG')))
    ap.reload(); ap.wait_for_timeout(1200); ap.click('#tLib'); ap.locator('#libT button').nth(4).click(); ap.wait_for_timeout(300); a=ap.locator('#libG .lc').count(); n1=len(IT()); ap.locator('#libG .lc').first.click(); ap.wait_for_timeout(1300); mine=[i for i in IT() if i.get('lm')=='My stats']
    ap.click('#libG .lcw .fbX'); ap.wait_for_timeout(150); ap.locator('.menu button',has_text=L('Да, удалить','Yes, delete')).click(); ap.wait_for_timeout(600)
    ok('own modules survive a reload, can be placed and deleted',a==1 and len(mine)==8 and len(IT())==n1+8 and ap.locator('#libG .lc').count()==0 and ap.locator('#libG .fbE').count()==1,(a,len(mine)))
    ap.locator('#libT button').nth(3).click(); ap.wait_for_timeout(200); ok('clips have their own section with a hint when empty',ap.locator('#libG .fbE').count()==1 and ap.locator('#libG .lc').count()==0)
    # --- правки клиента раундами
    ap.keyboard.press('Escape'); ap.click('#tFb'); ap.wait_for_timeout(200); ap.fill('#fbkOne','Hero: shorter headline'); ap.keyboard.press('Enter'); ap.fill('#fbkOne','Make the button louder'); ap.keyboard.press('Enter'); ap.wait_for_timeout(1300); fb=ap.evaluate(ST)['fb']
    ok('typed edits open round 1',len(fb)==1 and [(e['where'],e['what'],e['st']) for e in fb[0]['edits']]==[('Hero','shorter headline',0),('','Make the button louder',0)] and ap.get_attribute('#tFb','data-n')=='2' and L('Раунд 1','Round 1') in ap.inner_text('#fbL .fbC header'),fb)
    ap.locator('#fbL li input').first.check(); ap.wait_for_timeout(400); ok('ticking an edit closes it',ap.get_attribute('#tFb','data-n')=='1' and ap.locator('#fbL li.done').count()==1 and '1/2' in ap.inner_text('#fbL .fbC header'),ap.inner_text('#fbL .fbC header'))
    ap.fill('#fbkT','Long call transcript about the page with three requests in it.'); ap.click('#fbkGo'); ap.wait_for_timeout(1500); fb=ap.evaluate(ST)['fb']
    ok('a transcript becomes a new round, newest first',len(fb)==2 and len(fb[1]['edits'])==3 and all(e['st']==0 for e in fb[1]['edits']) and ap.locator('#fbL .fbC').count()==2 and L('Раунд 2','Round 2') in ap.locator('#fbL .fbC header').first.inner_text() and ap.get_attribute('#tFb','data-n')=='4',fb)
    ap.screenshot(path='/tmp/x/n6.png'); nf=len(T('frame')); c0=len(calls); ap.locator('#fbL .fbC').first.locator('.fbA .dark').click(); ap.wait_for_timeout(2800); fb=ap.evaluate(ST)['fb']; fr=T('frame'); sent=json.dumps(calls[c0]['messages'],ensure_ascii=False) if len(calls)>c0 else ''
    ok('a round goes into a new artboard version and remembers it',len(fr)==nf+1 and fb[1].get('ver')==fr[-1]['id'] and all(e['st']==1 for e in fb[1]['edits']) and 'копия артборда' in sent and 'Убрать третий блок' in sent and 'shorter headline' not in sent and ap.locator('#fbL .fbC').first.locator('.fbV').inner_text()==fr[-1]['name'] and ap.get_attribute('#tFb','data-n')=='1' and ap.locator('#log .m.me').last.inner_text().startswith(L('Раунд 2','Round 2')),(len(fr),nf,fb[1].get('ver'),sent[-200:]))
    ap.locator('#fbL .fbC').first.locator('header .ib').click(); ap.wait_for_timeout(150); ap.locator('.menu button',has_text=L('Удалить раунд','Delete round')).click(); ap.wait_for_timeout(1300); a=len(ap.evaluate(ST)['fb']); ap.mouse.click(700,300); ap.keyboard.press('Control+z'); ap.wait_for_timeout(1300); b=len(ap.evaluate(ST)['fb'])
    ok('a round can be deleted and the deletion undone',a==1 and b==2 and ap.locator('#fbL .fbC').count()==2,(a,b))
    ap.click('#vM'); ap.wait_for_timeout(300); md=ap.inner_text('#mdBody'); ok('open edits of every round go into the brief','- Раунд 1, не сделано: Make the button louder' in md and 'shorter headline' not in md and 'Убрать третий блок' not in md,md[-400:]); ap.click('#vS')
    # --- панель справа: вкладки сжимаются в иконки
    ap.evaluate("localStorage.dockV='0'"); ap.reload(); ap.wait_for_timeout(1200); hd=ap.evaluate("(()=>{const h=document.querySelector('#tray .head');return [h.scrollWidth,h.clientWidth]})()")
    ok('docked to the right, the tabs shrink to icons and the header fits',not ap.evaluate("document.getElementById('app').classList.contains('vert')") and ap.evaluate("document.getElementById('tray').classList.contains('slim')") and hd[0]<=hd[1] and not ap.locator('#tLib .tl').is_visible() and ap.locator('#tLib .ti').is_visible() and ap.locator('#tTray .tl').is_visible() and ap.locator('#cfgBtn').is_visible(),hd)
    ap.set_viewport_size({'width':1040,'height':860}); ap.wait_for_timeout(500); hd=ap.evaluate("(()=>{const h=document.querySelector('#tray .head');return [h.scrollWidth,h.clientWidth]})()"); ap.click('#trayMore'); ap.wait_for_timeout(150); m=ap.inner_text('.menu'); ap.keyboard.press('Escape'); ap.click('#tFb'); ap.wait_for_timeout(300); ok('in a narrower panel settings and recording move into the menu',hd[0]<=hd[1] and not ap.locator('#cfgBtn').is_visible() and not ap.locator('#recBtn').is_visible() and L('Настройки','Settings') in m and L('Записать экран','Record screen') in m and ap.locator('#fbP').is_visible() and ap.locator('#fbL .fbC').count()==2,(hd,m)); ap.screenshot(path='/tmp/x/n7.png')
    sm=cx.new_page(); sm.set_viewport_size({'width':380,'height':820}); sm.on('pageerror',lambda e:errs.append('sm '+str(e))); sm.goto('file://'+F); sm.wait_for_timeout(1000)
    fit=sm.evaluate("[document.documentElement.scrollWidth<=380,...[...document.querySelectorAll('.head')].map(h=>h.scrollWidth<=h.clientWidth)]"); sm.click('#tLib'); sm.wait_for_timeout(300)
    ok('at 380 px both headers fit and the library opens',all(fit) and not sm.locator('#maxB').is_visible() and sm.locator('#libG .lc').count()==12,fit); sm.screenshot(path='/tmp/x/n8.png')
    print('errors',errs); print('PASS' if all(res) and not errs else 'FAILED',sum(res),'/',len(res)); br.close()
