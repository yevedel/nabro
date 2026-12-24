import sys, re; sys.path.insert(0,'/tmp/x'); import srv, t3data
from playwright.sync_api import sync_playwright
res=[]
def ok(n,b,x=''): res.append(bool(b)); print('ok  ' if b else 'FAIL',n,x if not b else '')
with sync_playwright() as p:
    br=p.chromium.launch(args=['--no-proxy-server']); cx=br.new_context(viewport={'width':1400,'height':860}); errs=[]; ap=cx.new_page(); ap.on('pageerror',lambda e:errs.append(str(e))); ap.on('console',lambda m:m.type=='error' and errs.append(m.text)); ap.goto('file:///home/claude/out/nabrosok.html'); ap.wait_for_timeout(500); ap.evaluate("localStorage.dock13='1';localStorage.dockV='0'"); ap.reload(); ap.wait_for_timeout(900)
    cyr=lambda s:re.findall(r'[А-Яа-яЁё]{3,}',s)
    body=ap.inner_text('body'); ok('visible interface is English',not cyr(body) and 'Board' in body and 'Result' in body and 'Shelf' in body and 'Export' in body,cyr(body)[:12])
    tt=ap.evaluate("[...document.querySelectorAll('[title],[aria-label],[placeholder]')].map(e=>(e.title||'')+' '+(e.getAttribute('aria-label')||'')+' '+(e.placeholder||'')).join(' | ')"); ok('tooltips and placeholders are English',not cyr(tt),cyr(tt)[:12])
    ap.keyboard.press('k'); ap.wait_for_timeout(600); ok('toast in English','Text box' in ap.inner_text('#say'),ap.inner_text('#say'))
    ok('context bar in English',ap.get_attribute('#ctx button[data-lo="+"]','title')=='More lines' and ap.get_attribute('#ctx button[data-al]','title')=='Align center' and ap.inner_text('#ctx .lon')=='4'); ap.click('#ctx button[data-lo="+"]'); ap.wait_for_timeout(400); ok('line count follows the plus',ap.inner_text('#ctx .lon')=='5'); ap.click('#ctx button[data-al]'); ap.wait_for_timeout(1300)
    t=[i for i in ap.evaluate(t3data.ITEMS) if i['t']=='text']; ok('text block works in the English build',len(t)==1 and t[0]['text'].count('\n')==4)
    ap.keyboard.press('Escape'); ap.click('#frameBtn'); m=ap.inner_text('.menu'); ok('artboard menu in English',not cyr(m) and 'Artboard name and size' in m,m[:200]); ap.keyboard.press('Escape'); ap.mouse.click(700,300)
    ap.click('#gridBtn'); m=ap.inner_text('.menu'); ok('grid menu in English','Show grid' in m and '12 columns' in m and not cyr(m),m[:120]); ap.click('.menu >> text=Show grid')
    ap.click('#vP'); ok('result view in English','Build from board' in ap.inner_text('#page') and not cyr(ap.inner_text('#page')),ap.inner_text('#page')[:200]); ap.click('#pgGo'); ap.wait_for_timeout(400); ok('settings in English',ap.locator('#cfg').is_visible() and 'Claude API key' in ap.inner_text('#cfg') and not cyr(ap.inner_text('#cfg')),ap.inner_text('#cfg')[:200]); ap.screenshot(path='/tmp/x/e1.png'); ap.click('#cNo')
    ap.click('#vS'); ap.click('#give'); m=ap.inner_text('.menu'); ok('export menu in English',m.startswith('Build page') and not cyr(m),m[:160]); ap.keyboard.press('Escape'); ap.wait_for_timeout(200); ap.screenshot(path='/tmp/x/e2.png')
    print('errors',errs[:4]); print('PASS' if all(res) else 'FAILED',sum(res),'/',len(res)); br.close()
