import sys, json, io, zipfile; sys.path.insert(0,'/tmp/x'); import srv, t3data
from playwright.sync_api import sync_playwright
F=sys.argv[1] if len(sys.argv)>1 else '/home/claude/nabrosok.html'; EN='out' in F
L=(lambda ru,en: en if EN else ru)
res=[]
def ok(n,b,x=''): res.append(bool(b)); print('ok  ' if b else 'FAIL',n,x if not b else '')
CORS={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}
PAGE='<!doctype html><html><head><meta charset="utf-8"><title>A</title><style>h1{font-size:48px}</style></head><body><h1>Hi</h1></body></html>'
INIT="""navigator.mediaDevices.getDisplayMedia = async () => { const c = document.createElement('canvas'); c.width = 800; c.height = 500; const g = c.getContext('2d'); let t = 0; const iv = setInterval(() => { t += 1; g.fillStyle = '#fff'; g.fillRect(0,0,800,500); g.fillStyle = '#2f3cff'; g.globalAlpha = Math.min(1, t/30); g.fillRect(40 + (t*6) % 600, 200, 120, 120); g.globalAlpha = 1; g.fillStyle='#000'; g.font='30px sans-serif'; g.fillText('f'+t, 20, 40); }, 33); const s = c.captureStream(30); s.getVideoTracks()[0].addEventListener('ended', () => clearInterval(iv)); return s; };"""
TRAY="(async()=>{const d=await new Promise(y=>{const r=indexedDB.open('nabrosok',1);r.onsuccess=()=>y(r.result)});return await new Promise(y=>{const q=d.transaction('tray').objectStore('tray').getAll();q.onsuccess=()=>y(q.result.sort((a,b)=>b.ts-a.ts).map(T=>({w:T.w,h:T.h,dur:T.dur,n:T.frames?T.frames.length:0,vid:T.vid instanceof Blob?T.vid.size:0,f0:T.frames?T.frames[0].length:0,same:T.frames?T.frames[0]===T.frames[T.frames.length-1]:null,src:T.src===(T.frames||[])[ (T.frames||[]).length-1]})))})})()"
with sync_playwright() as p:
    br=p.chromium.launch(args=['--no-proxy-server']); cx=br.new_context(viewport={'width':1400,'height':860},accept_downloads=True); calls=[]
    def claude(r):
        if r.request.method=='OPTIONS': return r.fulfill(status=204,headers=CORS)
        b=json.loads(r.request.post_data); calls.append(b)
        if b.get('stream'):
            sse='event: message_start\ndata: {"type":"message_start"}\n\n'+'event: content_block_delta\ndata: '+json.dumps({'type':'content_block_delta','index':0,'delta':{'type':'text_delta','text':PAGE}})+'\n\ndata: {"type":"message_stop"}\n\n'
            return r.fulfill(status=200,headers={**CORS,'content-type':'text/event-stream'},body=sse)
        r.fulfill(status=200,headers={**CORS,'content-type':'application/json'},body=json.dumps({'role':'assistant','content':[{'type':'text','text':'Синий квадрат проявляется и едет слева направо.'}],'stop_reason':'end_turn'}))
    cx.route('https://api.anthropic.com/**',claude); cx.add_init_script(INIT)
    errs=[]; ap=cx.new_page(); ap.on('pageerror',lambda e:errs.append(str(e))); ap.goto('file://'+F); ap.wait_for_timeout(500); ap.evaluate("localStorage.dock13='1';localStorage.dockV='0'"); ap.reload(); ap.wait_for_timeout(500); ap.evaluate("localStorage.barPos=JSON.stringify({side:'b',at:.1})"); ap.reload(); ap.wait_for_timeout(900)
    IT=lambda:ap.evaluate(t3data.ITEMS.replace("vec:i.vec?i.vec.length:undefined","vec:i.vec?i.vec.length:undefined,frames:i.frames?i.frames.length:undefined,cf:i.cf?i.cf.length:undefined")); T=lambda t:[i for i in IT() if i['t']==t]
    ap.click('#cfgBtn'); ap.fill('#cKey','sk-test'); ap.click('#cfg .dark'); ap.wait_for_timeout(300)
    # пресеты
    ap.keyboard.press('r'); ap.mouse.move(200,260); ap.mouse.down(); ap.mouse.move(420,400,steps=5); ap.mouse.up(); ap.wait_for_timeout(300); ap.keyboard.press('n'); ap.wait_for_timeout(200)
    ok('preset controls are hidden until it is about animation',not ap.locator('#cmA').is_visible()); ap.check('#cmM'); ap.wait_for_timeout(100)
    ok('then type, trigger, duration and delay appear',ap.locator('#cmK').is_visible() and ap.locator('#cmW').is_disabled() and not ap.locator('#cmPlay').is_visible(),ap.inner_html('#cmA')[:300])
    ap.select_option('#cmK','up'); ap.wait_for_timeout(80); rid=T('rect')[0]['id'] if T('rect') else 2
    an=ap.evaluate("document.querySelector('#world [data-id=\"%d\"]').getAnimations().length"%rid); ok('choosing a preset plays it on the object',an==1 and ap.locator('#cmPlay').is_visible() and ap.locator('#cmW').is_enabled(),an)
    ap.select_option('#cmW','scroll'); ap.fill('#cmD','800'); ap.fill('#cmDl','100'); ap.click('#cmOk'); ap.wait_for_timeout(1400); o=T('rect')[0]
    ok('preset is saved without any text and still gets a pin',o.get('mk')=='up' and o.get('mt')=='scroll' and o.get('md')==800 and o.get('mw')==100 and o.get('mo')==1 and o.get('note') is None and ap.locator('.pin.mo').count()==1,o)
    ap.click('#vM'); ap.wait_for_timeout(200); md=ap.inner_text('#md'); ok('brief spells the motion out for Claude','АНИМАЦИЯ, реализовать: тип «' in md and 'opacity 0→1 и сдвиг по Y 40px→0' in md and 'при появлении в окне во время прокрутки, 800 мс, задержка 100 мс, кривая cubic-bezier(.2,.8,.2,1)' in md and '## Анимации' in md,md[:700]); ap.click('#vS'); ap.wait_for_timeout(200)
    ap.keyboard.press('Escape'); ap.mouse.click(700,650); ap.wait_for_timeout(150)
    # запись
    ok('record button sits in the shelf header',ap.locator('#recBtn').is_visible() and not ap.locator('#recPill').is_visible())
    ap.click('#recBtn'); ap.wait_for_timeout(400); ok('recording shows a pill with a timer and Stop',ap.locator('#recPill').is_visible() and ap.inner_text('#recStop')==L('Стоп','Stop'))
    ap.wait_for_timeout(1800); ap.click('#recStop'); ap.wait_for_selector('#clip[open]',timeout=30000); ap.wait_for_timeout(400)
    mx=int(ap.get_attribute('#clipA','max')); dims=ap.evaluate("[document.getElementById('clipC').width,document.getElementById('clipC').height]")
    ok('after Stop the clip editor opens with frames',not ap.locator('#recPill').is_visible() and mx>=5 and dims==[800,500] and ap.inner_text('#clipI').endswith(L(' с',' s')),(mx,dims,ap.inner_text('#clipI'))); ap.screenshot(path='/tmp/x/v1.png')
    ap.click('#clipOk'); ap.wait_for_timeout(1500); tr=ap.evaluate(TRAY)
    ok('saved clip lands in the shelf with frames and the video',ap.locator('.card .pic.clip').count()==1 and ap.inner_text('.card .cb').startswith('▶') and len(tr)==1 and 6<=tr[0]['n']<=12 and tr[0]['vid']>2000 and tr[0]['w']==800 and tr[0]['same'] is False and 1<=tr[0]['dur']<=3.5,tr)
    ap.click('#recBtn'); ap.wait_for_timeout(1700); ap.click('#recStop'); ap.wait_for_selector('#clip[open]',timeout=30000); ap.wait_for_timeout(400)
    cb=ap.locator('#clipC').bounding_box(); ap.mouse.move(cb['x']+cb['width']*.25,cb['y']+cb['height']*.25); ap.mouse.down(); ap.mouse.move(cb['x']+cb['width']*.5,cb['y']+cb['height']*.5,steps=4); ap.mouse.move(cb['x']+cb['width']*.75,cb['y']+cb['height']*.75,steps=4); ap.mouse.up()
    ap.evaluate("(()=>{const a=document.getElementById('clipA');a.value=3;a.dispatchEvent(new Event('input',{bubbles:true}))})()"); ap.wait_for_timeout(200); ap.screenshot(path='/tmp/x/v2.png'); d2=ap.inner_text('#clipI')
    ap.click('#clipOk'); ap.wait_for_timeout(1500); tr=ap.evaluate(TRAY); ok('crop and trim are applied to the saved clip',len(tr)==2 and abs(tr[0]['w']-400)<12 and abs(tr[0]['h']-250)<12 and tr[0]['dur']<tr[1]['dur']+.4,(tr,d2))
    # клип на артборд
    ap.locator('.card .pic.clip').nth(1).click(); ap.wait_for_timeout(1400); im=[i for i in T('img') if i.get('frames')]
    ok('a clip dropped on the artboard keeps its frames and shows a play badge',len(im)==1 and im[0]['frames']>=6 and ap.evaluate("!!document.querySelector('#world [data-id=\"%d\"] circle')"%im[0]['id']),im)
    hs=set()
    for _ in range(8): hs.add(ap.evaluate("document.querySelector('#world [data-id=\"%d\"] image').getAttribute('href').length"%im[0]['id'])); ap.wait_for_timeout(180)
    ok('while selected it plays as a flipbook',len(hs)>=2,hs); ap.screenshot(path='/tmp/x/v3.png')
    ap.click('#vM'); ap.wait_for_timeout(200); md=ap.inner_text('#md'); ok('brief lists the clip as an animation reference','Клип-референс анимации (' in md and 'раскадровка clip-%d.png'%im[0]['id'] in md and '- клип-референс (y' in md,md[:900]); ap.click('#vS'); ap.wait_for_timeout(200)
    # клип к комментарию и описание по кадрам
    ap.keyboard.press('Escape'); ap.mouse.click(700,650); ap.wait_for_timeout(150); ap.click('.pin.mo'); ap.wait_for_timeout(250)
    ap.click('#cmCl'); ap.wait_for_timeout(150); ap.locator('.menu button').first.click(); ap.wait_for_timeout(150)
    ok('a shelf clip can be attached to the animation comment',ap.inner_text('#cmCl').startswith(L('Клип: ','Clip: ')) and ap.locator('#cmAI').is_visible() and ap.locator('#cm').is_visible(),ap.inner_text('#cmCl'))
    n0=len(calls); ap.click('#cmAI'); ap.wait_for_timeout(1200); b=calls[-1] if len(calls)>n0 else {}
    ok('Describe sends eight frames and writes the answer into the comment',len(calls)==n0+1 and [x['type'] for x in b['messages'][0]['content']]==['text']+['image']*8 and 'Синий квадрат' in ap.input_value('#cmT'),(len(calls)-n0,ap.input_value('#cmT')))
    ap.click('#cmOk'); ap.wait_for_timeout(1400); o=T('rect')[0]; ok('comment keeps the clip frames',o.get('cf',0)>=6 and o.get('note','').startswith('Синий квадрат'),o)
    ap.click('#give'); ap.click('.menu >> text='+L('Собрать страницу','Build page')); ap.click('#askSkip'); ap.wait_for_timeout(2500); b=calls[-1]; c=b['messages'][0]['content']; tx=[x['text'] for x in c if x['type']=='text']; ci=[n for n,x in enumerate(c) if x['type']=='text' and x['text'].startswith('Клип-пример анимации')]
    ok('page build gets both clips as ordered frames',b.get('stream') and len(ci)==2 and all([x['type'] for x in c[n+1:n+7]]==['image']*6 for n in ci) and 'Клип-пример: ' in tx[0],([x['type'] for x in c],tx[0][:300]))
    ap.click('#vS'); ap.wait_for_timeout(300)
    with ap.expect_download(timeout=20000) as dlw: ap.click('#give'); ap.click('.menu >> text='+L('Скачать бриф с клипами, zip','Download brief with clips, zip'))
    z=zipfile.ZipFile(dlw.value.path()); nm=z.namelist(); ok('zip holds the brief, the sketch, storyboards and the video',z.testzip() is None and 'about-1.md' in nm and 'about-1.png' in nm and sum(x.startswith('clip-') and x.endswith('.png') for x in nm)==2 and sum(x.endswith('.webm') for x in nm)==1 and z.read([x for x in nm if x.startswith('clip-') and x.endswith('.png')][0])[:4]==b'\x89PNG',nm)
    open('/tmp/x/sheet.png','wb').write(z.read([x for x in nm if x.startswith('clip-') and x.endswith('.png')][0]))
    print('errors',errs); print('PASS' if all(res) and not errs else 'FAILED',sum(res),'/',len(res)); br.close()
