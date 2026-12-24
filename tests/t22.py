import sys,shutil
from playwright.sync_api import sync_playwright
X=sys.argv[1]; shutil.rmtree('/tmp/x/profe',ignore_errors=True)
with sync_playwright() as p:
    cx=p.chromium.launch_persistent_context('/tmp/x/profe',channel='chromium',headless=True,viewport={'width':1400,'height':860},args=['--no-proxy-server',f'--disable-extensions-except={X}',f'--load-extension={X}'])
    sw=cx.service_workers[0] if cx.service_workers else cx.wait_for_event('serviceworker'); ID=sw.url.split('/')[2]; errs=[]; good=True
    for url,w in [(f'chrome-extension://{ID}/app.html',1400),(f'chrome-extension://{ID}/app.html?panel',380)]:
        ap=cx.new_page(); ap.set_viewport_size({'width':w,'height':860}); ap.on('pageerror',lambda e:errs.append(str(e))); ap.goto(url); ap.wait_for_timeout(1200); ap.click('#tourBtn'); moves={}; t=0
        while t<90000:
            ap.wait_for_timeout(400); t+=400
            st=ap.evaluate("(()=>{const b=document.getElementById('tourBar'),g=document.getElementById('tourGhost'),r=g.querySelector('svg').getBoundingClientRect();return [b.querySelector('.tt b').textContent.slice(0,1), g.hidden?'':Math.round(r.left)+','+Math.round(r.top)+','+(r.left>=-10&&r.top>=-10&&r.left<innerWidth&&r.top<innerHeight), !document.getElementById('tourFin').hidden]})()")
            if st[1]: moves.setdefault(st[0],set()).add(st[1])
            if st[2]: break
        seen={k:len(v) for k,v in sorted(moves.items())}; inside=all(x.endswith('true') for v in moves.values() for x in v)
        fin=ap.locator('#tourFin').is_visible(); ap.screenshot(path=f'/tmp/x/x{w}.png'); ap.click('#tourDone'); ap.wait_for_timeout(1800)
        okk=fin and sorted(seen)==['1','2','3','4','5'] and all(n>=2 for n in seen.values()) and inside and not ap.locator('#tourBar').is_visible(); good=good and okk
        print(w,'untouched run reached the finale in',t//1000,'s; cursor positions seen per step',seen,'inside the window',inside,'OK' if okk else 'BAD'); ap.close()
    print('errors',errs,'PASS' if good and not errs else 'FAILED'); cx.close()
