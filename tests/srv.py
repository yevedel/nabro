import http.server,threading,io
from PIL import Image,ImageDraw
def png(w,h):
    im=Image.new('RGB',(w,h),'#ffb8d2');ImageDraw.Draw(im).ellipse((w*.3,h*.2,w*.7,h*.8),fill='#2b4bd8');o=io.BytesIO();im.save(o,'PNG');return o.getvalue()
class A(http.server.BaseHTTPRequestHandler):
    def log_message(s,*a):pass
    def do_GET(s):
        s.send_response(200);s.send_header('content-type','text/html; charset=utf-8');s.end_headers();s.wfile.write(open('/tmp/x/page.html','rb').read() if s.path=='/' else open('/tmp/x/hostile.html','rb').read() if s.path=='/hostile' else open('/tmp/x/cap.html','rb').read() if s.path=='/cap' else b'OTHER')
class B(A):
    def do_GET(s):
        if 'deny' in s.path and not s.headers.get('referer'): s.send_response(403);s.end_headers();return
        s.send_response(200);s.send_header('content-type','image/png');s.end_headers();s.wfile.write(png(1600,1200) if 'big' in s.path else png(400,300))
def go():
    for p,h in((8001,A),(8002,B)): threading.Thread(target=http.server.ThreadingHTTPServer(('127.0.0.1',p),h).serve_forever,daemon=True).start()
