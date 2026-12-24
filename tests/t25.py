# общий доступ внутри расширения: страница chrome-extension:// ходит на абсолютный адрес сервера
import sys,shutil,json;sys.path.insert(0,'/tmp/x')
from playwright.sync_api import sync_playwright
res=[]
def ok(n,b,x=''): res.append(bool(b));print('ok  ' if b else 'FAIL',n,x if not b else '')
X=sys.argv[1] if len(sys.argv)>1 else '/home/claude/ext/nabrosok'; shutil.rmtree('/tmp/x/prof25',ignore_errors=True)
CORS={'access-control-allow-origin':'*','access-control-allow-headers':'content-type, x-nabro-code','access-control-allow-methods':'POST, OPTIONS'}
with sync_playwright() as p:
    cx=p.chromium.launch_persistent_context('/tmp/x/prof25',channel='chromium',headless=True,viewport={'width':1280,'height':860},args=['--no-proxy-server',f'--disable-extensions-except={X}',f'--load-extension={X}'])
    sw=cx.service_workers[0] if cx.service_workers else cx.wait_for_event('serviceworker');ID=sw.url.split('/')[2]; px=[]; leak=[]; errs=[]
    def proxy(r):
        if r.request.method=='OPTIONS': return r.fulfill(status=204,headers=CORS)
        h=r.request.headers; px.append({'u':r.request.url,'h':h,'b':json.loads(r.request.post_data)})
        if h.get('x-nabro-code')!='studio-2027': return r.fulfill(status=401,headers={**CORS,'content-type':'application/json'},body=json.dumps({'type':'error','error':{'type':'nabro_error','message':'nabro: bad code'}}))
        r.fulfill(status=200,headers={**CORS,'content-type':'application/json'},body=json.dumps({'role':'assistant','content':[{'type':'text','text':'pong из расширения'}],'stop_reason':'end_turn'}))
    cx.route('https://nabro-ledo.vercel.app/api/**',proxy); cx.route('https://api.anthropic.com/**',lambda r:(leak.append(r.request.url),r.abort()))
    ap=cx.new_page(); ap.on('pageerror',lambda e:errs.append(str(e))); ap.goto(f'chrome-extension://{ID}/app.html'); ap.wait_for_timeout(1200)
    ok('the extension reports version 0.15',sw.evaluate("chrome.runtime.getManifest().version")=='0.15.0')
    ap.click('#cfgBtn'); ap.wait_for_timeout(200); ap.fill('#cCode','studio-2027'); ap.click('#cTest'); ap.wait_for_timeout(900); a=ap.inner_text('#cTestS')
    ok('the check passes from an extension page',ap.get_attribute('#cTestS','data-ok')=='1' and px and px[-1]['u']=='https://nabro-ledo.vercel.app/api/claude' and px[-1]['h'].get('origin','').startswith('chrome-extension://'),(a,px[-1]['h'].get('origin') if px else None))
    ap.click('#cfg .dark'); ap.wait_for_timeout(500); n0=len(px); ap.mouse.click(300,300); ap.click('#sayIn'); ap.fill('#sayIn','hello'); ap.keyboard.press('Enter'); ap.wait_for_timeout(2500)
    ok('chat in the extension answers through the shared access',len(px)>n0 and 'pong из расширения' in ap.inner_text('#log') and not leak,(ap.inner_text('#log')[-100:],leak))
    sp=cx.new_page(); sp.on('pageerror',lambda e:errs.append('panel '+str(e))); sp.set_viewport_size({'width':380,'height':800}); sp.goto(f'chrome-extension://{ID}/app.html?panel'); sp.wait_for_timeout(1200); sp.click('#cfgBtn') if sp.locator('#cfgBtn').is_visible() else (sp.click('#trayMore'), sp.click('.menu >> text=/Настройки|Settings/')); sp.wait_for_timeout(300)
    bx=sp.locator('#cCode').bounding_box(); ok('the side panel shows the saved code and the field fits 380 px',sp.input_value('#cCode')=='studio-2027' and bx and bx['x']>=0 and bx['x']+bx['width']<=380,bx); sp.screenshot(path='/tmp/x/s25.png')
    print('errors',errs); print('PASS' if all(res) else 'FAILED',sum(res),'/',len(res)); cx.close()
