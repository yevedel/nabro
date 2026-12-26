# одна HTML-страница из редактора расширения: всё, что может жить без расширения
import base64, re
import os; ROOT=os.path.dirname(os.path.abspath(__file__))+'/'
D=ROOT+'extension/'; rd=lambda f:open(D+f,encoding='utf8').read(); b64=lambda f:base64.b64encode(open(D+f,'rb').read()).decode()
def rep(s,a,b,n=1):
    assert s.count(a)==n,(a[:60],s.count(a)); return s.replace(a,b)
css=rd('glass-ui.css')+rd('app.css')+rd('more.css')
for f in ('onest-latin-wght-normal.woff2','onest-cyrillic-wght-normal.woff2'): css=rep(css,f'url({f})',f'url(data:font/woff2;base64,{b64(f)})')
css+='''
#fb{border:0;border-radius:16px;padding:0;width:min(460px,calc(100vw - 24px));box-shadow:0 20px 60px rgba(22,24,26,.35);color:var(--ink)}#fb::backdrop{background:rgba(22,24,26,.45)}
#fb form{display:flex;flex-direction:column;gap:12px;padding:20px}#fb h2{margin:0;font-size:18px}#fb p{margin:0;color:var(--mut);font-size:14px}
#fb label{display:flex;flex-direction:column;gap:6px;font-weight:600;font-size:14px}
#fb textarea,#fb select{border:1px solid #b9c0c1;border-radius:10px;padding:9px 12px;font:inherit;font-weight:400;background:#fff;color:inherit;resize:vertical}#fb select{height:40px}
#fb textarea:focus-visible,#fb select:focus-visible{outline:2px solid var(--sel);outline-offset:1px}
#fb .row{display:flex;justify-content:flex-end;gap:8px}#fb .plain{height:40px;padding:0 14px;border-radius:10px}#fb .plain:hover{background:var(--soft)}
#fbBtn{height:34px;padding:0 12px;border-radius:9px;font-weight:600}#fbBtn:hover{background:var(--soft)}
#empty .tc{display:none}@media(pointer:coarse){#empty .pc{display:none}#empty .tc{display:list-item}}
@media(max-width:520px){#skillBtn{display:none}}
#empty .lite{margin:10px 0 0;padding:10px 12px;border-radius:10px;background:var(--soft);font-size:13px;color:var(--mut)}
'''
css+=rd('glass.css')
js=rd('app.js')
js=rep(js,"new Worker('trace.js')","new Worker(URL.createObjectURL(new Blob([document.getElementById('tracer').textContent], { type: 'text/javascript' })))")
js=rep(js,"  const q = await fetch(src, { credentials: 'include' }); if (!q.ok) throw new Error('http'); const u = URL.createObjectURL(await q.blob());","  let q = null; try { q = await fetch(src); } catch {} if (!q || !q.ok) { const im = await load(src); return { src, w: im.naturalWidth, h: im.naturalHeight, name }; } const u = URL.createObjectURL(await q.blob());")
js=js.rstrip(); assert js.endswith('}')
js=js[:-1]+r'''
/* отзыв тестера: собирается в текст и копируется, никуда сам не уходит */
$('fbBtn').onclick = () => $('fb').showModal(); $('fbNo').onclick = () => $('fb').close();
$('fb').addEventListener('close', async () => {
  if ($('fb').returnValue !== 'ok') return; const v = (i) => $(i).value.trim() || 'ничего';
  const t = `Отзыв на Набросок\nСтал бы пользоваться: ${$('fbUse').value}\nЧто зашло: ${v('fbGood')}\nЧто мешает или непонятно: ${v('fbBad')}\nЧего не хватает: ${v('fbMore')}`;
  try { await navigator.clipboard.writeText(t); tell('Скопировал. Вставь отзыв в сообщение автору.'); } catch { const a = el('textarea', { value: t }); document.body.append(a); a.select(); document.execCommand('copy'); a.remove(); tell('Скопировал. Вставь отзыв в сообщение автору.'); }
});
}
'''
h=rd('app.html')
h=rep(h,'<title>Набросок</title>','<title>Набросок, тестовая версия</title>')
h=rep(h,'<link rel="icon" href="icon48.png">',f'<link rel="icon" href="data:image/png;base64,{b64("icon48.png")}">')
h=rep(h,'<link rel="stylesheet" href="glass-ui.css">\n<link rel="stylesheet" href="app.css">\n<link rel="stylesheet" href="more.css">\n<link rel="stylesheet" href="glass.css">','<style>\n'+css+'\n</style>')
h=rep(h,'<button class="hot" id="give"','<button id="fbBtn" title="Написать, что понравилось и что нет">Фидбэк</button><button class="hot" id="give"')
a=h.index('<div id="empty">'); b=h.index('<div id="sites"></div></div>')
h=h[:a]+'<div id="empty"><h2>Собирай всё, что нравится</h2><ul><li class="pc">Вставь скриншот или картинку: Cmd+V</li><li class="pc">Перетащи сюда файлы или картинку прямо с сайта</li><li class="pc">Артборд из Figma: Cmd+C там, Cmd+V здесь</li><li class="tc">Нажми плюс и выбери картинки из галереи</li><li class="tc">Коснись картинки в лотке, она ляжет на артборд</li><li class="tc">Два пальца масштабируют и двигают артборд</li><li>Голос и чат внизу артборда, бриф по кнопке «Отдать Claude»</li></ul><p class="lite">Это версия в одном файле, всё хранится в твоём браузере. Плюс на картинках и захват целых блоков с сайтов есть только в расширении для Chrome.</p>'+h[b:]
h=rep(h,'<script src="fzstd.js"></script>','<script>\n'+rd('fzstd.js')+'\n</script>')
h=rep(h,'<script src="glass-ui.js"></script>','<script>\n'+rd('glass-ui.js').replace('</script','<\\/script')+'\n</script>')
h=rep(h,'<script src="figma.js"></script>','<script>\n'+rd('figma.js')+'\n</script>')
fb='''<dialog id="fb" aria-labelledby="fbT"><form method="dialog"><h2 id="fbT">Что скажешь?</h2><p>Пара честных строк полезнее похвалы. Отзыв скопируется, отправь его автору.</p>
<label>Стал бы пользоваться?<select id="fbUse"><option>да, в работе</option><option>иногда</option><option>нет</option></select></label>
<label>Что зашло<textarea id="fbGood" rows="2"></textarea></label>
<label>Что мешает или непонятно<textarea id="fbBad" rows="2"></textarea></label>
<label>Чего не хватает<textarea id="fbMore" rows="2"></textarea></label>
<div class="row"><button type="button" id="fbNo" class="plain">Отмена</button><button value="ok" class="dark">Скопировать отзыв</button></div></form></dialog>
<script type="text/plain" id="tracer">
'''+rd('trace.js')+'''
</script>
<script>
'''+js+'''
</script>'''
h=rep(h,'<script src="app.js"></script>',fb)
assert '</script' not in rd('trace.js') and 'src="' not in re.sub(r'data:[^"\']+','',h.split('<script>')[0])
os.makedirs(ROOT+'../build',exist_ok=True)
h+='\n<!--\n'+rd('LICENSES.txt').replace('-->','')+'\n-->\n'
open(ROOT+'../build/nabro-ru.html','w',encoding='utf8').write(h); print(len(h))
