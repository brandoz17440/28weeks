import sys,threading,http.server,functools,os
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',8123),functools.partial(Q,directory='.')); threading.Thread(target=srv.serve_forever,daemon=True).start()
os.makedirs('shots',exist_ok=True)
def run(jobs,w=390,h=844,scheme='light',tag='',size=None):
    with sync_playwright() as p:
        b=p.chromium.launch(channel='chrome'); cx=b.new_context(viewport={'width':w,'height':h},device_scale_factor=1.5,color_scheme=scheme,has_touch=True,service_workers='block')
        pg=cx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
        if size: pg.add_init_script("localStorage.setItem('28w',JSON.stringify({size:'%s'}))"%size)
        pg.goto('http://127.0.0.1:8123/'); pg.wait_for_selector('.tools')
        for name,act in jobs:
            act(pg); pg.wait_for_timeout(220); pg.screenshot(path=f'shots/{tag}{name}.png')
            ov=pg.evaluate("document.documentElement.scrollWidth-innerWidth")
            if ov>0: print('OVERFLOW',name,ov)
        print('errors',errs); b.close()
def h(x): return lambda pg: pg.evaluate("x=>{location.hash=x}",x)
def s(x): return lambda pg: (pg.fill('#q',x),pg.wait_for_timeout(200))
def sheet(names,out,tag=''):
    from PIL import Image
    im=[Image.open(f'shots/{tag}{n}.png') for n in names]; W=sum(i.width for i in im)+12*(len(im)-1); c=Image.new('RGB',(W,max(i.height for i in im)),'#888'); x=0
    for i in im: c.paste(i,(x,0)); x+=i.width+12
    c.save(f'shots/{out}.png')
