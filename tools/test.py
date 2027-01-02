import sys; sys.path.insert(0,'tools')
from shots import *
import json
G=json.load(open('data/guide.json')); ids=[e['id'] for e in G['entries']]+[c['id'] for c in G['chapters']]+['home','chapters','offences','saved','rights','drive','drugs','about','ride','rideguide','fv','fv19','drink','drinkguide','young','youngsch','cir','warrant','crash']
from bs4 import BeautifulSoup; import re
nz=lambda s: re.sub(r'\s+','',s)
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome')
    for w,size in ((320,'xl'),(375,None),(430,None)):
        cx=b.new_context(viewport={'width':w,'height':700},service_workers='block'); pg=cx.new_page(); er=[]; pg.on('pageerror',lambda e:er.append(str(e)))
        if size: pg.add_init_script("localStorage.setItem('28w',JSON.stringify({size:'xl'}))")
        pg.goto('http://127.0.0.1:8123/'); pg.wait_for_selector('.tools')
        r=pg.evaluate("""async ids=>{const bad=[],txt={};for(const i of ids){location.hash=i;await new Promise(r=>{addEventListener('hashchange',r,{once:true});setTimeout(r,60)});if(document.documentElement.scrollWidth>innerWidth)bad.push([i,document.documentElement.scrollWidth]);const c=document.querySelector('.card'),d=document.querySelector('#doc');if(d)txt[i]=[(c?c.textContent:''),d.textContent]}return {bad,txt}}""",ids)
        print(w,size,'pages',len(ids),'too wide',len(r['bad']),r['bad'][:8],'errors',er)
        if w==375:
            miss=0
            for e in G['entries']:
                src=nz(BeautifulSoup(e['h'],'lxml').get_text()); c,d=r['txt'][e['id']]; o=e.get('o',{})
                want=[src] if 'b' not in o else [nz(BeautifulSoup(o['b'],'lxml').get_text())]
                if nz(d)!=want[0] or (o.get('p') and nz(BeautifulSoup(o['p'],'lxml').get_text()) not in nz(c)): miss+=1; print('TEXT',e['id'])
            print('entries whose text on screen matches the guide:',len(G['entries'])-miss,'/',len(G['entries']))
        cx.close()
    # pinch and double tap must not zoom; motion must run, finish, never widen the page, and stop when Reduce Motion is on
    for rm in ('no-preference','reduce'):
        cx=b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,reduced_motion=rm,service_workers='block'); pg=cx.new_page(); pg.goto('http://127.0.0.1:8123/'); pg.wait_for_selector('.tools'); cd=cx.new_cdp_session(pg); seen=[]
        for sel in ('.tools a[href="#drive"]','.opts button >> nth=2','.opts button >> nth=0','.path button >> nth=0','.tabs a >> nth=1','.rows a >> nth=7','.rows a >> nth=9','#back','#back','.tabs a >> nth=2','.tabs a >> nth=0'):
            pg.click(sel); pg.wait_for_timeout(60); seen.append(pg.evaluate("[document.getAnimations().filter(a=>a.playState==='running').length,document.documentElement.scrollWidth>innerWidth]"))
        pg.wait_for_timeout(1100); print('motion',rm,'running after each tap',[x[0] for x in seen],'too wide',any(x[1] for x in seen),'left running',pg.evaluate("document.getAnimations().length"))
        if rm=='reduce':
            for i in ('home','ss-trespass','ss-disqualified-suspended'):
                pg.evaluate("x=>{location.hash=x}",i); pg.wait_for_timeout(150); cd.send('Input.synthesizePinchGesture',{'x':200,'y':400,'scaleFactor':3,'relativeSpeed':800}); pg.touchscreen.tap(200,300) if i=='home' else None
                print('zoom after a pinch on',i,pg.evaluate("visualViewport.scale"))
        cx.close()
    # FV Pathway: walk every kind of outcome at the smallest and usual sizes; nothing too wide, links work, answers can be changed, nothing is stored
    walks=[['fvro','imm','t:child,sfvo'],['po','ext','yes','t:child'],['po','imm','yes','t:'],['other','imm','no','t:child','yes','po'],['other','ext','no','t:','no','reasons'],['other','ext','yes','t:sfvo','yes','reasons'],['other','imm','no','t:','no','po'],['other','ext','no','t:','yes','tel'],['other','trust','no','t:']]
    for vw,sz in ((320,'xl'),(390,None)):
        cx=b.new_context(viewport={'width':vw,'height':760},service_workers='block'); pg=cx.new_page(); er=[]; pg.on('pageerror',lambda e:er.append(str(e))); pg.goto('http://127.0.0.1:8123/#fv'); pg.wait_for_selector('.ask')
        if sz: pg.evaluate("document.documentElement.setAttribute('data-size','xl')")
        wide=0; got=[]; dead=[]
        for w in walks:
            for x in w:
                if x.startswith('t:'):
                    for k in filter(None,x[2:].split(',')): pg.click(f'label:has([data-fvt={k}])')
                    pg.click('#fvgo')
                else: pg.click(f'[data-fv={x}]')
                wide+=pg.evaluate("document.documentElement.scrollWidth>innerWidth")
            got.append(pg.inner_text('.out b')); dead+=pg.evaluate("[...document.querySelectorAll('.lk a')].filter(a=>!a.textContent.trim()).length")and[w] or []
            top=pg.evaluate("scrollY"); pg.click('#fvnew')
        for x in ('other','imm','no'): pg.click(f'[data-fv={x}]')
        pg.click('[data-fvback=cat]'); back=pg.inner_text('.ask'); print('fv',vw,got,'too wide',wide,'blank links',dead,'back to:',back.replace(chr(10),' '),'stored:',pg.evaluate("localStorage.getItem('28w')"),'errors',er); cx.close()
    # E-scooters & e-bikes: walk each kind of device at the smallest and usual sizes; nothing too wide, links open, answers can be changed, nothing is stored
    rides=[['board','t:','ad','foot','t:helmet,speed,phone,ad,crash'],['board','t:v,w','two','u16','path','none','t:reck,stop'],['board','t:v','oth','ad','road','car','t:'],['bike','t:','16','road','t:ad,bbell'],['bike','t:o250','ad','road','lost','t:care'],['dirt','u16','park','t:ad,reck,crash'],['kids','t:','u16','r80','t:line,lights'],['kids','t:v10','t:','u16','r70','t:pax']]
    for vw,sz in ((320,'xl'),(390,None)):
        cx=b.new_context(viewport={'width':vw,'height':760},service_workers='block'); pg=cx.new_page(); er=[]; pg.on('pageerror',lambda e:er.append(str(e))); pg.goto('http://127.0.0.1:8123/'); pg.wait_for_selector('.tools')
        if sz: pg.evaluate("document.documentElement.setAttribute('data-size','xl')")
        w=lambda: pg.evaluate("document.documentElement.scrollWidth>innerWidth"); wide=0; got=[]; pg.click('.tools a[href="#ride"]'); links=set()
        for r in rides:
            for x in r:
                if x.startswith('t:'):
                    for k in filter(None,x[2:].split(',')): pg.click(f'label:has([data-rdt="{k}"])')
                    pg.click('#rdgo')
                else: pg.click(f'[data-rd="{x}"]')
                wide+=w()
            got.append(pg.inner_text('.out b')+': '+pg.inner_text('b.yn')); links|=set(pg.evaluate("[...document.querySelectorAll('.lk a')].map(a=>a.getAttribute('href')+(a.textContent.trim()?'':' BLANK'))")); pg.click('#rdnew')
        for x in ('board',): pg.click(f'[data-rd="{x}"]')
        pg.click('label:has([data-rdt="v"])'); pg.click('#rdgo'); pg.click('[data-rdback=lim]'); kept=pg.is_checked('[data-rdt="v"]'); pg.click('.seg.two a >> nth=1'); pg.wait_for_selector('.fl'); wide+=w()
        for l in links: pg.evaluate("x=>{location.hash=x}",l); pg.wait_for_timeout(40); er+=[l] if pg.locator('h1').count()!=1 or 'home' in pg.evaluate("document.body.className") else []
        print('ride',vw,got,'too wide',wide,'links',len(links),'ticks kept on change',kept,'stored:','ride' in str(pg.evaluate("localStorage.getItem('28w')")),'errors',er); cx.close()
    # 1-9's: answer all five, type details, edit, rebuild, change an answer, copy, clear; nothing too wide, nothing stored
    for vw,sz in ((320,'xl'),(390,None)):
        cx=b.new_context(viewport={'width':vw,'height':760},service_workers='block',permissions=['clipboard-read','clipboard-write']); pg=cx.new_page(); er=[]; pg.on('pageerror',lambda e:er.append(str(e))); pg.goto('http://127.0.0.1:8123/#home'); pg.wait_for_selector('.tools')
        if sz: pg.evaluate("document.documentElement.setAttribute('data-size','xl')")
        w=lambda: pg.evaluate("document.documentElement.scrollWidth>innerWidth"); wide=0; tile=pg.inner_text('.tools a[href="#fv"]'); pg.click('.tools a[href="#fv"]'); wide+=w(); pg.click('.seg.two a >> nth=1'); pg.wait_for_selector('.opts.yn'); wide+=w()
        pg.click('[data-f19now=yes]'); pg.fill('[data-f19d=now]','Suspect threatened the victim'); wide+=w(); pg.click('#f19go')
        blocked=pg.is_disabled('#f19go'); pg.click('label:has([data-f19="1"])'); pg.fill('[data-f19d="1"]','Two years ago, not reported'); pg.click('label:has([data-f19="6"])'); kept=pg.input_value('[data-f19d="1"]'); wide+=w(); pg.click('#f19go')
        pg.click('label:has([data-f19="0"])'); pg.click('label:has([data-f19=none])'); only=pg.locator('.f19 input:checked').count(); wide+=w(); pg.click('#f19go')
        pg.click('label:has([data-f19="6"])'); pg.click('#f19go'); pg.click('label:has([data-f19="4"])'); wide+=w(); last=pg.inner_text('#f19go'); pg.click('#f19go'); pg.wait_for_selector('#f19out'); wide+=w(); out=pg.input_value('#f19out')
        fits=pg.evaluate("(()=>{const o=document.querySelector('#f19out');return o.scrollHeight<=o.clientHeight+2})()"); hid=pg.is_hidden('#f19build'); pg.click('#f19copy'); pg.wait_for_timeout(200); clip=pg.evaluate('navigator.clipboard.readText()')==out
        pg.fill('#f19out',out+' Edited.'); shown=pg.is_visible('#f19build'); pg.click('[data-f19at="3"]'); pg.click('label:has([data-f19="7"])'); pg.click('#f19go'); keep=pg.input_value('#f19out').endswith('Edited.'); note=pg.locator('.box.nt').count(); pg.click('#f19build'); re_=pg.input_value('#f19out'); wide+=w()
        pg.click('.seg.two a >> nth=0'); pg.wait_for_selector('.ask'); pg.click('.seg.two a >> nth=1'); pg.wait_for_selector('#f19out'); still=pg.input_value('#f19out')==re_
        pg.click('#f19new'); a1=pg.inner_text('#f19new'); pg.click('#f19new'); gone=pg.locator('.opts.yn').count(); pg.click('#back'); pg.wait_for_timeout(150)
        print("1-9's",vw,'| tile:',tile,'| too wide',wide,'| blocked until ticked',blocked,'| detail kept',bool(kept),'| none clears others',only==1,'| last button:',last,'| text fits',fits,'| rebuild hidden then shown',hid,shown,'| copied',clip,'| edit kept, note',keep,note,'| rebuilt','Attempts to separate' in re_ and 'Edited' not in re_,'| kept across tabs',still,'| clear:',a1,gone,'| back to',pg.evaluate('location.hash'),'| stored',pg.evaluate("localStorage.getItem('28w')"),er)
        if vw==390: print(out)
        cx.close()
    # Clear on the Home page empties Recent, keeps Saved, and stays cleared
    cx=b.new_context(viewport={'width':390,'height':844},has_touch=True,service_workers='block'); pg=cx.new_page(); pg.goto('http://127.0.0.1:8123/'); pg.wait_for_selector('.tools'); none=pg.locator('.clr').count()
    for i in ('ss-trespass','ss-burglary','ss-caution'): pg.evaluate("x=>{location.hash=x}",i); pg.wait_for_timeout(120)
    pg.click('[data-do=save]'); pg.evaluate("location.hash='home'"); pg.wait_for_timeout(150); pg.screenshot(path='shots/clear1.png'); bx=pg.locator('.clr').bounding_box(); print('title animation replays on return:',pg.evaluate("document.documentElement.classList.contains('launch')")); pg.click('.clr'); pg.wait_for_timeout(300); pg.screenshot(path='shots/clear2.png')
    hd=lambda: pg.evaluate("[...document.querySelectorAll('h2.sec')].map(x=>x.textContent)"); a=hd(); pg.reload(); pg.wait_for_selector('.tools'); print('clear: buttons with no history',none,'size',round(bx['width']),round(bx['height']),'headings after',a,'after reload',hd(),'on Home',pg.evaluate("location.hash")); cx.close()
    # offline: load once, cut the network, open cold
    cx=b.new_context(viewport={'width':390,'height':844}); pg=cx.new_page(); pg.goto('http://127.0.0.1:8123/'); pg.wait_for_selector('.tools'); pg.evaluate("navigator.serviceWorker.ready"); pg.wait_for_timeout(1200)
    print('stored files',pg.evaluate("caches.keys().then(async k=>{const c=await caches.open(k[0]);return [k,(await c.keys()).length]})"))
    pg.close(); cx.set_offline(True); srv.shutdown(); srv.server_close()
    pg=cx.new_page(); pg.goto('http://127.0.0.1:8123/#drugs'); pg.wait_for_selector('#dl li'); pg.fill('#q','s.70 cia'); pg.wait_for_timeout(300)
    print('offline search:',pg.evaluate("[...document.querySelectorAll('.row b')].slice(0,3).map(x=>x.textContent)"),pg.evaluate("document.fonts.check('16px \"Atkinson Hyperlegible Next\"')"))
    pg.click('.rows a'); pg.wait_for_timeout(200); pg.click('[data-do=save]'); pg.reload(); pg.wait_for_selector('.acts'); print('saved survives reload:',pg.get_attribute('[data-do=save]','aria-pressed')); pg.click('#back'); pg.wait_for_timeout(200); print('back returns to:',pg.evaluate('location.hash'))
    b.close()
