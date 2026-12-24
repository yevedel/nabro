import sys, json; sys.path.insert(0,'/tmp/x')
from playwright.sync_api import sync_playwright
F=sys.argv[1] if len(sys.argv)>1 else '/home/claude/nabrosok.html'; EN='out' in F
L=(lambda ru,en: en if EN else ru)
res=[]
def ok(n,b,x=''): res.append(bool(b)); print('ok  ' if b else 'FAIL',n,x if not b else '')
CORS={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}
ORG='This API key is not scoped to a workspace, so this request must include the anthropic-workspace-id header with the ID of the workspace to use. Add the header, or use an API key that is scoped to a workspace.'
with sync_playwright() as p:
    br=p.chromium.launch(args=['--no-proxy-server']); cx=br.new_context(viewport={'width':1400,'height':860}); calls=[]
    def claude(r):
        if r.request.method=='OPTIONS': return r.fulfill(status=204,headers=CORS)
        h=r.request.headers; b=json.loads(r.request.post_data); calls.append({'h':h,'b':b})
        E=lambda st,ty,msg: r.fulfill(status=st,headers={**CORS,'content-type':'application/json'},body=json.dumps({'type':'error','error':{'type':ty,'message':msg}}))
        if h.get('x-api-key')=='sk-ant-test-bad': return E(401,'authentication_error','invalid x-api-key')
        if not h.get('anthropic-workspace-id'): return E(400,'invalid_request_error',ORG)
        if h['anthropic-workspace-id']!='wrkspc_ok': return E(404,'not_found_error','Workspace `1234` not found.')
        r.fulfill(status=200,headers={**CORS,'content-type':'application/json'},body=json.dumps({'role':'assistant','content':[{'type':'text','text':'pong'}],'stop_reason':'end_turn'}))
    cx.route('https://api.anthropic.com/**',claude)
    errs=[]; ap=cx.new_page(); ap.on('pageerror',lambda e:errs.append(str(e))); ap.goto('file://'+F); ap.wait_for_timeout(1000)
    ap.click('#cfgBtn'); ap.wait_for_timeout(200); ok('settings have a Check button and a workspace field',ap.locator('#cTest').is_visible() and ap.locator('#cWs').is_visible() and ap.inner_text('#cTestS')=='')
    ap.click('#cTest'); ap.wait_for_timeout(300); a=ap.inner_text('#cTestS'); ok('checking with no key asks for one and sends nothing',a==L('Сначала вставь ключ или код доступа.','Paste a key or an access code first.') and len(calls)==0,a)
    ap.fill('#cKey','  "sk-ant-test-bad"\n'); ap.click('#cTest'); ap.wait_for_timeout(700); a=ap.inner_text('#cTestS'); ok('a wrong key is explained in plain words',L('Claude не принял ключ','Claude rejected the key') in a and 'invalid x-api-key' in a and calls[-1]['h'].get('x-api-key')=='sk-ant-test-bad' and calls[-1]['b']['max_tokens']==8,a)
    ap.fill('#cKey','sk-ant-test-org'); ap.click('#cTest'); ap.wait_for_timeout(700); a=ap.inner_text('#cTestS'); ok('an organization key without a workspace is recognised',L('выпущен на всю организацию','scoped to the whole organization') in a and ap.get_attribute('#cTestS','data-ok')=='',a)
    ap.fill('#cWs','wrkspc_nope'); ap.click('#cTest'); ap.wait_for_timeout(700); a=ap.inner_text('#cTestS'); ok('a wrong workspace ID is recognised',L('Workspace с таким ID не найден','No workspace with this ID') in a,a)
    ap.fill('#cWs',' wrkspc_ok '); ap.click('#cTest'); ap.wait_for_timeout(700); a=ap.inner_text('#cTestS'); ok('with the right workspace the check passes',L('Ключ работает','The key works') in a and ap.get_attribute('#cTestS','data-ok')=='1' and calls[-1]['h'].get('anthropic-workspace-id')=='wrkspc_ok' and calls[-1]['h'].get('anthropic-dangerous-direct-browser-access')=='true',a)
    ap.click('#cfg .dark'); ap.wait_for_timeout(500); c0=len(calls); ap.mouse.click(300,300); ap.click('#sayIn'); ap.fill('#sayIn','привет'); ap.keyboard.press('Enter'); ap.wait_for_timeout(2500)
    ok('chat requests carry the saved key and workspace',len(calls)>c0 and calls[c0]['h'].get('x-api-key')=='sk-ant-test-org' and calls[c0]['h'].get('anthropic-workspace-id')=='wrkspc_ok' and 'pong' in ap.inner_text('#log'),(len(calls)-c0,ap.inner_text('#log')[-80:]))
    ap.reload(); ap.wait_for_timeout(1200); ap.click('#cfgBtn'); ap.wait_for_timeout(200); ok('key and workspace survive a reload',ap.input_value('#cKey')=='sk-ant-test-org' and ap.input_value('#cWs')=='wrkspc_ok')
    ap.fill('#cWs',''); ap.click('#cfg .dark'); ap.wait_for_timeout(400); c0=len(calls); ap.mouse.click(300,300); ap.click('#sayIn'); ap.fill('#sayIn','ещё'); ap.keyboard.press('Enter'); ap.wait_for_timeout(2500); tx=ap.inner_text('#say')+ap.inner_text('#log')
    ok('in chat the organization key error says what to do',len(calls)>c0 and 'anthropic-workspace-id' not in calls[c0]['h'] and L('выпущен на всю организацию','scoped to the whole organization') in tx,tx[-200:])
    print('errors',[e for e in errs if 'not scoped' not in e and 'Workspace' not in e]); print('PASS' if all(res) else 'FAILED',sum(res),'/',len(res)); br.close()
