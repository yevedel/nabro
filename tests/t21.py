import sys, json, re; sys.path.insert(0,'/tmp/x'); import srv, t3data
from playwright.sync_api import sync_playwright
F=sys.argv[1] if len(sys.argv)>1 else '/home/claude/nabrosok.html'; EN='out' in F
L=(lambda ru,en: en if EN else ru)
res=[]
def ok(n,b,x=''): res.append(bool(b)); print('ok  ' if b else 'FAIL',n,x if not b else '')
DB="(async()=>{const d=await new Promise(y=>{const r=indexedDB.open('nabrosok',1);r.onsuccess=()=>y(r.result)});const g=(st,k)=>new Promise(y=>{const q=k?d.transaction(st).objectStore(st).get(k):d.transaction(st).objectStore(st).getAll();q.onsuccess=()=>y(q.result)});const pj=await g('s','projects'),tr=await g('tray');return {pj:(pj?.list||[]).map(p=>p.id),cur:pj?.cur,demo:tr.filter(T=>T.demo).length,tray:tr.length}})()"
with sync_playwright() as p:
    br=p.chromium.launch(args=['--no-proxy-server']); cx=br.new_context(viewport={'width':1400,'height':860}); errs=[]; ap=cx.new_page(); ap.on('pageerror',lambda e:errs.append(str(e))); ap.on('console',lambda m: m.type=='warning' and 'tour' in m.text and errs.append('warn '+m.text[:200])); ap.goto('file://'+F); ap.wait_for_timeout(1000)
    IT=lambda:ap.evaluate(t3data.ITEMS); T=lambda t:[i for i in IT() if i['t']==t]; mode=lambda:ap.get_attribute('#tourBar','data-mode'); step=lambda:ap.inner_text('#tourBar .tt b')[:3]; ghost=lambda:ap.evaluate("!document.getElementById('tourGhost').hidden")
    def until(fn,ms=12000):
        t=0
        while t<ms:
            if fn(): return True
            ap.wait_for_timeout(200); t+=200
        return False
    P1=L('Проект 1','Project 1'); ap.keyboard.press('r'); ap.mouse.move(300,200); ap.mouse.down(); ap.mouse.move(460,320,steps=4); ap.mouse.up(); ap.wait_for_timeout(1300); ap.keyboard.press('Escape')
    # свой реф в лотке: тур не должен его трогать
    with ap.expect_file_chooser() as fc: ap.click('#trayAdd')
    fc.value.set_files([{'name':'mine.png','mimeType':'image/png','buffer':srv.png(400,300)}]); ap.wait_for_timeout(900)
    ap.click('#keysBtn'); ap.wait_for_timeout(150); m=ap.inner_text('.menu'); ok('the tour is offered in the question mark menu',L('Тур на живом примере','Tour on a live example') in m and 'Nabro 0.20' in m and not ap.locator('#tourBar').is_visible(),m[:80])
    ap.locator('.menu button').first.click(); ap.wait_for_timeout(900); db=ap.evaluate(DB)
    ok('the tour opens a demo project with a pretend site, a ghost cursor and a Next button',ap.locator('#tourBar').is_visible() and ap.inner_text('#projBtn').strip()==L('Демо','Demo') and ap.locator('#tourSite').is_visible() and ghost() and mode()=='show' and step()=='1/5' and db['cur']=='demo' and len(T('rect'))==0 and ap.locator('#tourNext').is_visible() and ap.inner_text('#tourNext').strip()==L('Дальше','Next'),(mode(),step(),db))
    a=until(lambda:mode()=='you'); ap.wait_for_timeout(500); db=ap.evaluate(DB)
    ok('step 1: the cursor itself presses the plus and the reference really lands on the shelf',a and db['demo']==1 and db['tray']==2 and ap.locator('#cards .card').count()==2 and ap.locator('#tourSite figure[data-done]').count()==1 and not ghost(),(a,db))
    ok('then it is your turn: two more pluses pulse and a tip points at one',ap.locator('#tourSite .ts-plus.tp').count()==2 and ap.locator('#tourTip').is_visible() and ap.inner_text('#tourTip')==L('Нажми плюс','Press the plus') and L('Попробуй сам','Try it yourself') in ap.inner_text('#tourBar .tt'),(ap.locator('.tp').count(),ap.inner_text('#tourBar .tt')))
    ap.hover('#tourSite figure >> nth=1'); ap.click('#tourSite figure >> nth=1 >> .ts-plus'); a=until(lambda:mode()=='done',3000); tx=ap.inner_text('#tourBar .tt'); b=until(lambda:step()=='2/5' and mode()=='show',4000)
    ok('doing it yourself is acknowledged and moves to step 2',a and L('Получилось','You did it') in tx and b and ap.evaluate(DB)['demo']==2 and not ap.locator('#tourSite').is_visible(),(a,tx,b))
    a=until(lambda:step()=='2/5' and mode()=='you'); ap.wait_for_timeout(1300); im=T('img'); ok('step 2: the cursor really drags a card onto the artboard',a and len(im)==1 and im[0].get('from')=='fernhill.example' and ap.locator('#cards .card .pic.tp').count()==2 and ap.inner_text('#tourTip')==L('Тащи на артборд','Drag to the artboard'),(a,len(im)))
    ap.wait_for_timeout(10500); a=step(); ok('untouched, the tour moves on by itself',a=='3/5' and len(T('img'))==1,a)
    a=until(lambda:step()=='3/5' and mode()=='you'); ap.wait_for_timeout(1300); it=IT(); ok('step 3: the cursor really places a section from the library',a and any(i.get('lm')=='Hero' for i in it) and ap.get_attribute('#tLib','aria-pressed')=='true' and ap.locator('#libG>.lc.tp').count()==4,(a,[i.get('lm') for i in it if i.get('lm')][:2]))
    st=ap.locator('#stage').bounding_box(); ap.mouse.click(st['x']+60,st['y']+st['height']-30); ap.wait_for_timeout(11000); a=(step(),mode()); ok('once you touch the interface it waits for you',a==('3/5','you'),a)
    ap.locator('#libG>.lc',has_text='Stats').click(); a=until(lambda:step()=='4/5',5000); ok('adding your own section moves on',a and any(i.get('lm')=='Stats' for i in IT()),a)
    ap.wait_for_timeout(700); ap.click('#tourNext'); a=until(lambda:step()=='5/5',4000); ap.wait_for_timeout(1300); im=T('img')
    ok('Next in the middle of a show still completes that step',a and im[0].get('mo')==1 and im[0].get('mk')=='up',(a,im and im[0].get('mk')))
    a=until(lambda:mode()=='you'); md=ap.inner_text('#mdBody'); ok('step 5: the brief opens and the three lines the tour produced are highlighted',a and ap.locator('#md').is_visible() and ap.locator('#mdBody .ml.hl').count()>=3 and 'fernhill.example' in md and 'Секция «Hero» из библиотеки' in md and 'АНИМАЦИЯ' in md,(a,ap.locator('#mdBody .ml.hl').count()))
    ap.click('#tourNext'); a=until(lambda:ap.locator('#tourFin').is_visible(),4000); ok('the finale shows the loop',a and ap.locator('#tourFin .tn').count()==5 and ap.locator('.tp').count()==0 and not ap.locator('#tourTip').is_visible() and not ap.locator('#tourNext').is_visible(),a)
    ap.click('#tourRe'); a=until(lambda:step()=='1/5' and mode()=='show',4000); ap.wait_for_timeout(1300); db=ap.evaluate(DB); ok('Run it again starts clean and keeps my own reference',a and db['demo']<=1 and db['tray']-db['demo']==1 and len(IT())==1 and ap.locator('#stage').is_visible() and not ap.locator('#tourFin').is_visible(),(a,db,len(IT())))
    until(lambda:mode()=='you'); p2=cx.new_page(); p2.on('pageerror',lambda e:errs.append('p2 '+str(e))); p2.goto('file://'+F); p2.wait_for_timeout(2200); db=ap.evaluate(DB)
    ok('a second window opened during the tour does not clean it away',db['cur']=='demo' and db['demo']>=1 and 'demo' in db['pj'] and p2.inner_text('#projBtn').strip()==L('Демо','Demo'),db); p2.close(); ap.bring_to_front()
    ap.click('#tourExit'); ap.wait_for_timeout(1800); db=ap.evaluate(DB)
    ok('Exit brings my project back and removes only what the tour made',ap.inner_text('#projBtn').strip()==P1 and len(T('rect'))==1 and len(IT())==2 and db=={'pj':['p1'],'cur':'p1','demo':0,'tray':1} and not ap.locator('#tourBar').is_visible() and not ap.locator('#tourSite').is_visible() and not ghost() and ap.locator('.tp').count()==0 and ap.locator('#cards .card').count()==1,(ap.inner_text('#projBtn'),db,len(IT())))
    ap.click('#keysBtn'); ap.locator('.menu button').first.click(); until(lambda:mode()=='show'); until(lambda:mode()=='you'); ap.wait_for_timeout(1300); a=ap.evaluate(DB); ap.reload(); ap.wait_for_timeout(2200); db=ap.evaluate(DB)
    ok('a tour cut short by a reload cleans up on the next start',a['cur']=='demo' and a['demo']==1 and db=={'pj':['p1'],'cur':'p1','demo':0,'tray':1} and ap.inner_text('#projBtn').strip()==P1 and len(T('rect'))==1 and not ap.locator('#tourBar').is_visible(),(a,db))
    cx2=br.new_context(viewport={'width':380,'height':820}); sm=cx2.new_page(); sm.on('pageerror',lambda e:errs.append('sm '+str(e))); sm.goto('file://'+F); sm.wait_for_timeout(1000); sm.click('#tourBtn'); sm.wait_for_timeout(1500)
    fit=sm.evaluate("(()=>{const b=document.getElementById('tourBar'),s=document.getElementById('tourSite').getBoundingClientRect(),st=document.getElementById('stage').getBoundingClientRect();return [document.documentElement.scrollWidth<=380,b.scrollWidth<=b.clientWidth,s.left>=st.left&&s.right<=st.right&&s.bottom<=st.bottom+1]})()")
    ok('at 380 px the tour starts from the empty shelf, the bar wraps and the site stays inside the stage',all(fit),fit); sm.screenshot(path='/tmp/x/u8.png'); sm.click('#tourExit'); sm.wait_for_timeout(1500)
    print('errors',errs); print('PASS' if all(res) and not errs else 'FAILED',sum(res),'/',len(res)); br.close()
