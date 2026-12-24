import sys, json; sys.path.insert(0,'/tmp/x')
from playwright.sync_api import sync_playwright
F=sys.argv[1] if len(sys.argv)>1 else '/home/claude/nabrosok.html'; EN='out' in F
L=(lambda ru,en: en if EN else ru)
res=[]
def ok(n,b,x=''): res.append(bool(b)); print('ok  ' if b else 'FAIL',n,x if not b else '')
CORS={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}
PNG='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='
with sync_playwright() as p:
    br=p.chromium.launch(args=['--no-proxy-server']); cx=br.new_context(viewport={'width':1400,'height':860}); px=[]; direct=[]; mode={'v':'ok'}
    J=lambda r,st,o: r.fulfill(status=st,headers={**CORS,'content-type':'application/json'},body=json.dumps(o))
    def proxy(r):
        if r.request.method=='OPTIONS': return r.fulfill(status=204,headers=CORS)
        h=r.request.headers; b=json.loads(r.request.post_data); px.append({'u':r.request.url,'h':h,'b':b})
        E=lambda st,msg: J(r,st,{'type':'error','error':{'type':'nabro_error','message':msg}})
        if mode['v']=='off': return E(503,'nabro: not configured')
        if h.get('x-nabro-code')!='studio-2027': return E(401,'nabro: bad code')
        if r.request.url.endswith('/api/image'): return J(r,200,{'data':[{'b64_json':PNG}]})
        J(r,200,{'role':'assistant','content':[{'type':'text','text':'pong через общий доступ'}],'stop_reason':'end_turn'})
    def dire(r):
        if r.request.method=='OPTIONS': return r.fulfill(status=204,headers=CORS)
        direct.append({'u':r.request.url,'h':r.request.headers}); J(r,200,{'role':'assistant','content':[{'type':'text','text':'pong напрямую'}],'stop_reason':'end_turn'})
    cx.route('https://nabro-ledo.vercel.app/api/**',proxy); cx.route('https://api.anthropic.com/**',dire); cx.route('https://api.openai.com/**',dire)
    errs=[]; ap=cx.new_page(); ap.on('pageerror',lambda e:errs.append(str(e))); ap.goto('file://'+F); ap.wait_for_timeout(1000)
    ap.click('#cfgBtn'); ap.wait_for_timeout(200)
    ok('settings start with the tester code field above the keys',ap.locator('#cCode').is_visible() and ap.evaluate("()=>{const a=document.getElementById('cCode').getBoundingClientRect(),b=document.getElementById('cKey').getBoundingClientRect();return a.top<b.top}") and L('Код доступа тестера','Tester access code') in ap.inner_text('#cfg'))
    ap.click('#cTest'); ap.wait_for_timeout(300); a=ap.inner_text('#cTestS'); ok('check with nothing entered asks for a key or a code',a==L('Сначала вставь ключ или код доступа.','Paste a key or an access code first.') and not px and not direct,a)
    ap.fill('#cCode','wrong-code'); ap.click('#cTest'); ap.wait_for_timeout(700); a=ap.inner_text('#cTestS'); ok('a wrong code is explained',a.startswith(L('Код доступа не подошёл','The access code did not match')) and 'nabro:' not in a and px[-1]['u']=='https://nabro-ledo.vercel.app/api/claude' and px[-1]['b']['max_tokens']==8,a)
    mode['v']='off'; ap.click('#cTest'); ap.wait_for_timeout(700); a=ap.inner_text('#cTestS'); ok('an unconfigured server is explained',a.startswith(L('Общий доступ на сервере ещё не настроен','Shared access is not set up on the server yet')),a); mode['v']='ok'
    ap.fill('#cCode','  "studio-2027" '); ap.click('#cTest'); ap.wait_for_timeout(700); a=ap.inner_text('#cTestS'); h=px[-1]['h']
    ok('the right code passes the check and no key headers leave the browser',L('Код принят','The code is accepted') in a and ap.get_attribute('#cTestS','data-ok')=='1' and h.get('x-nabro-code')=='studio-2027' and 'x-api-key' not in h and 'anthropic-version' not in h and not direct,(a,h))
    ap.click('#cfg .dark'); ap.wait_for_timeout(500); n0=len(px); ap.mouse.click(300,300); ap.click('#sayIn'); ap.fill('#sayIn','привет'); ap.keyboard.press('Enter'); ap.wait_for_timeout(2500)
    ok('chat works with only a code, through the shared access',len(px)>n0 and px[n0]['u'].endswith('/api/claude') and px[n0]['h'].get('x-nabro-code')=='studio-2027' and 'pong через общий доступ' in ap.inner_text('#log') and not direct,ap.inner_text('#log')[-120:])
    ok('the request keeps the model, tools and messages',px[n0]['b'].get('model','').startswith('claude-') and isinstance(px[n0]['b'].get('tools'),list) and px[n0]['b']['messages'][-1]['role']=='user',list(px[n0]['b'].keys()))
    ap.reload(); ap.wait_for_timeout(1200); ap.click('#cfgBtn'); ap.wait_for_timeout(200); ok('the code survives a reload and the key stays empty',ap.input_value('#cCode')=='studio-2027' and ap.input_value('#cKey')=='')
    ap.fill('#cCode','wrong-code'); ap.click('#cfg .dark'); ap.wait_for_timeout(400); n0=len(px); ap.mouse.click(300,300); ap.click('#sayIn'); ap.fill('#sayIn','ещё'); ap.keyboard.press('Enter'); ap.wait_for_timeout(2500); tx=ap.inner_text('#say')+ap.inner_text('#log')
    ok('a wrong code in chat says what to do',len(px)>n0 and L('Код доступа не подошёл','The access code did not match') in tx,tx[-200:])
    ok('after a wrong code settings open on the code field',ap.locator('#cfg').evaluate('d=>d.open') and ap.evaluate("()=>document.activeElement.id")=='cCode',ap.evaluate("()=>document.activeElement.id")); ap.fill('#cCode','studio-2027'); ap.fill('#cKey','sk-ant-test-own'); ap.click('#cfg .dark'); ap.wait_for_timeout(400); n0=len(px); d0=len(direct); ap.mouse.click(300,300); ap.click('#sayIn'); ap.fill('#sayIn','своим ключом'); ap.keyboard.press('Enter'); ap.wait_for_timeout(2500)
    ok('an own key wins over the code and goes straight to Claude',len(px)==n0 and len(direct)>d0 and direct[d0]['u']=='https://api.anthropic.com/v1/messages' and direct[d0]['h'].get('x-api-key')=='sk-ant-test-own' and 'x-nabro-code' not in direct[d0]['h'] and direct[d0]['h'].get('anthropic-dangerous-direct-browser-access')=='true',(len(px)-n0,len(direct)-d0))
    print('errors',[e for e in errs if 'nabro' not in e]); print('PASS' if all(res) else 'FAILED',sum(res),'/',len(res)); br.close()
