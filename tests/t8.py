import sys, json; sys.path.insert(0,'/tmp/x'); import srv, t3data
LO="async(n)=>{const c=()=>document.querySelector('#ctx'),w=(ms)=>new Promise(r=>setTimeout(r,ms));let b=[...c().querySelectorAll('button')].find(x=>x.textContent==='Lorem');if(b){b.click();await w(500)}for(let k=0;k<60;k++){const cur=+c().querySelector('.lon').textContent;if(cur===n)break;c().querySelector('button[data-lo=\"'+(cur<n?'+':'-')+'\"]').click();await w(200)}const a=c().querySelector('button[data-al]');if(a.getAttribute('aria-pressed')!=='true'){a.click();await w(300)}}"
from playwright.sync_api import sync_playwright
res=[]
def ok(n,b,x=''): res.append(bool(b)); print('ok  ' if b else 'FAIL',n,x if not b else '')
CORS={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}
ITEMS=t3data.ITEMS.replace("vec:i.vec?i.vec.length:undefined","vec:i.vec?i.vec.length:undefined,grid:i.grid")
with sync_playwright() as p:
    br=p.chromium.launch(args=['--no-proxy-server']); cx=br.new_context(viewport={'width':1400,'height':860}); calls=[]
    def claude(r):
        if r.request.method=='OPTIONS': return r.fulfill(status=204,headers=CORS)
        b=json.loads(r.request.post_data); calls.append(b); last=b['messages'][-1]['content']
        if last[0]['type']=='tool_result': c=[]; sr='end_turn'
        elif 'Крупная типографика' in last[-1]['text']: c=[{'type':'text','text':'Понял, строим на типографике.'}]; sr='end_turn'
        else: c=[{'type':'tool_use','id':'q1','name':'choose','input':{'question':'На чём держится первый экран?','options':[{'label':'Крупная типографика','detail':'заголовок на весь экран'},{'label':'Фото','detail':'портрет слева'}]}}]; sr='tool_use'
        r.fulfill(status=200,headers={**CORS,'content-type':'application/json'},body=json.dumps({'role':'assistant','content':c,'stop_reason':sr}))
    cx.route('https://api.anthropic.com/**',claude)
    errs=[]; ap=cx.new_page(); ap.on('pageerror',lambda e:errs.append(str(e))); ap.goto('file:///home/claude/nabrosok.html'); ap.wait_for_timeout(500); ap.evaluate("localStorage.dock13='1';localStorage.dockV='0'"); ap.reload(); ap.wait_for_timeout(800)
    n=lambda:len([i for i in ap.evaluate(ITEMS) if i['t']!='frame'])
    ap.click('#chatBtn'); ap.fill('#sayIn','добавь блок про опыт'); ap.keyboard.press('Enter'); ap.wait_for_timeout(400); ap.fill('#sayIn','добавь блок про кейсы'); ap.keyboard.press('Enter'); ap.wait_for_timeout(1300); ap.keyboard.press('Escape'); ok('two blocks added',n()==2,n())
    ap.click('#zoomer button >> nth=0'); ap.wait_for_timeout(1300); a=n(); ap.click('#zoomer button >> nth=0'); ap.wait_for_timeout(1300); b=n(); ap.click('#zoomer button >> nth=1'); ap.wait_for_timeout(1300); c=n(); ok('undo, undo, redo buttons step through history',(a,b,c)==(1,0,1),(a,b,c))
    ap.click('#gridBtn'); ap.click('.menu >> text=Показать сетку'); ap.wait_for_timeout(500); g=ap.locator('#gridO'); ok('grid shows 12 columns on the artboard',g.is_visible() and g.locator('i').count()==12)
    ap.click('#gridBtn'); ap.click('.menu >> text=6 колонок'); ap.wait_for_timeout(500); ap.click('#gridBtn'); ap.click('.menu >> text=160 px поля'); ap.wait_for_timeout(600); z=float(ap.get_attribute('#world','transform').split('scale(')[1].split(')')[0]); gb=g.bounding_box(); ok('grid follows settings: 6 columns, 160 px margins',g.locator('i').count()==6 and abs(gb['width']-(1440-320)*z)<2,(gb['width'],z)); ap.screenshot(path='/tmp/x/g1.png')
    ap.click('#zoomer button >> nth=5'); ap.wait_for_timeout(400); gb2=g.bounding_box(); ok('grid stays glued when zooming',abs(gb2['width']/gb['width']-1.35)<.05,(gb,gb2)); ap.click('#zoomer button >> nth=4')
    it=[i for i in ap.evaluate(ITEMS) if i['t']=='slot'][0]; fr=[i for i in ap.evaluate(ITEMS) if i['t']=='frame'][0]; ap.wait_for_timeout(300); v=[float(x) for x in __import__('re').findall(r'-?[\d.]+',ap.get_attribute('#world','transform'))][:3]; sb=ap.locator('#stage').bounding_box()
    ap.mouse.click(sb['x']+v[0]+(it['x']+it['w']/2)*v[2],sb['y']+v[1]+(it['y']+it['h']/2)*v[2]); ap.wait_for_timeout(300); ap.evaluate(LO,5); ap.wait_for_timeout(1300)
    tx=[i for i in ap.evaluate(ITEMS) if i['t']=='text']; ok('placeholder text: 5 centred lines replace the block',len(tx)==1 and tx[0]['text'].count('\n')==4 and tx[0]['text'].startswith('Lorem ipsum') and tx[0].get('al')=='c' and not [i for i in ap.evaluate(ITEMS) if i['t']=='slot'],tx and tx[0]['text'][:60]); ap.screenshot(path='/tmp/x/g2.png')
    ok('hint can be closed for good',ap.locator('#hintOff').is_visible()); ap.click('#hintOff'); ap.wait_for_timeout(200); ok('hint closed',not ap.locator('#empty h2').is_visible())
    ap.evaluate("()=>{const d=new DataTransfer();d.setData('text/uri-list','https://dribbble.com/shots/123-thing');const s=document.getElementById('stage'),r=s.getBoundingClientRect();s.dispatchEvent(new DragEvent('drop',{dataTransfer:d,bubbles:true,cancelable:true,clientX:r.x+300,clientY:r.y+300}))}"); ap.wait_for_timeout(900); ok('dropping a page link explains what to do instead of pointing at a plus','Копировать изображение' in ap.inner_text('#say') and 'плюс' not in ap.inner_text('#say').lower(),ap.inner_text('#say'))
    ap.click('#cfgBtn'); ap.fill('#cKey','sk-test'); ap.click('#cfg .dark'); ap.wait_for_timeout(300); ap.click('#chatBtn'); ap.fill('#sayIn','помоги понять, что я строю'); ap.keyboard.press('Enter'); ap.wait_for_timeout(1500)
    ok('quiz question with option buttons',ap.locator('.quiz .opts button').count()==2 and 'choose' in [t.get('name') for t in calls[0]['tools']] and 'квиз' in calls[0]['system'])
    k=len(calls); ap.click('.quiz .opts button >> nth=0'); ap.wait_for_timeout(1500); ok('picking an option answers the question',len(calls)>k and calls[k]['messages'][-1]['content'][-1]['text']=='Крупная типографика' and 'строим на типографике' in ap.inner_text('#log')); ap.screenshot(path='/tmp/x/g3.png')
    ap.reload(); ap.wait_for_timeout(900); ok('grid and closed hint survive a reload',ap.locator('#gridO').is_visible() and not ap.locator('#empty h2').is_visible())
    print('errors',errs[:4]); print('PASS' if all(res) else 'FAILED',sum(res),'/',len(res)); br.close()
