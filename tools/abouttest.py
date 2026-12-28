"""Edits to about.md must reach the app without a release, survive with no signal, and never break it."""
import http.server, functools, threading, shutil, tempfile, os, re, time, sys
from playwright.sync_api import sync_playwright
src='app' if os.path.isdir('app') else '.'; d=tempfile.mkdtemp(); shutil.copytree(src,d+'/s',ignore=shutil.ignore_patterns('tools','.git')); f=d+'/s/about.md'; live=open(f).read(); slow=[0]
# a fixed sample for the edit tests, so the live wording can change freely
base='// a note\n\n# About this document\n\nA quick reference guide.\n\n## THE FINE PRINT:\n\nThis document is NOT endorsed by WAPOL.\n\niPhone steps: Tap Share, then Add to Home Screen.\n\nPrivacy note: Nothing leaves this phone.\n\nMain screen link: About, text size and offline use\n'
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    def do_GET(self):
        if 'about.md' in self.path and slow[0]: time.sleep(slow[0])
        super().do_GET()
def serve():
    s=http.server.ThreadingHTTPServer(('127.0.0.1',8131),functools.partial(Q,directory=d+'/s')); s.daemon_threads=True; threading.Thread(target=s.serve_forever,daemon=True).start(); return s
def put(t): open(f,'w').write(t); os.utime(f,(time.time()+put.n,time.time()+put.n)); put.n+=5
put.n=5
s=serve()
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome'); cx=b.new_context(viewport={'width':390,'height':844}); pg=cx.new_page(); er=[]; pg.on('pageerror',lambda e:er.append(str(e)))
    def see(): pg.goto('http://127.0.0.1:8131/#home'); pg.reload(); pg.wait_for_selector('.tools'); pg.wait_for_timeout(500); l=pg.inner_text('#abl'); pg.click('#abl'); pg.wait_for_timeout(300); return l,pg.inner_text('main')
    nz=lambda s:re.sub(r'\s+','',s); lines=[nz(re.sub(r'^(iPhone steps|Privacy note):|^#+ |^- |\*\*','',x)) for x in live.split('\n') if x.strip() and not x.startswith(('//','Main screen link:'))]
    l,m=see(); pg.wait_for_function("navigator.serviceWorker.controller||navigator.serviceWorker.ready.then(()=>1)"); pg.wait_for_timeout(1200)
    print('as shipped:',l,'| live wording missing',[x for x in lines if x not in nz(m)],'| notes hidden','//' not in m and 'Commit changes' not in m)
    print('html',pg.evaluate("document.querySelector('main .doc').innerHTML"))
    put(base.replace('# About this document','# About the app').replace('NOT endorsed by WAPOL.','**NOT** endorsed by WAPOL.\n\n- One\n- Two\nA new line').replace('Main screen link: About, text size and offline use','Main screen link: About and settings').replace('Privacy note:','privacy note :'))
    l,m=see(); print('edited, no release:',l,'| heading','About the app' in m,'| dot points',pg.locator('main .doc li').count(),'| bold',pg.inner_text('main .doc p strong'),'| privacy','leaves this phone' in m)
    s.shutdown(); s.server_close(); l,m=see(); print('no signal:',l,'| edit kept','About the app' in m); s=serve()
    slow[0]=6; t=time.time(); l,m=see(); print('very slow signal:',l,'| app opened in',round(time.time()-t,1),'s'); slow[0]=0; pg.wait_for_timeout(7000)
    put('Just <b onclick=alert(1)>one</b> line <script>alert(1)</script>'); l,m=see(); print('odd file:',l,'| shown as typed','<script>' in m,'| settings still there','Text size' in m)
    put(''); l,m=see(); print('empty file:',l,'| settings still there','Text size' in m and 'Change log' in m)
    os.remove(f); l,m=see(); print('file missing:',l,'| settings still there','Text size' in m); print('errors',er); b.close()
