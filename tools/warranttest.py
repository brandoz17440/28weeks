"""Search warrant checklist in a real browser at three sizes: every stage, both types of entry, ticks kept after a restart and dropped after 12 hours,
   the clock, the clear button, section links that do not tick the step, and no signal."""
import sys, json; sys.path.insert(0, 'tools')
from shots import *
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome')
    for w, size, dark in ((320, 'xl', 0), (390, '', 0), (430, '', 1)):
        cx = b.new_context(viewport={'width': w, 'height': 780}, service_workers='block', color_scheme='dark' if dark else 'light'); pg = cx.new_page(); er = []; pg.on('pageerror', lambda e: er.append(str(e)))
        if size: pg.add_init_script("var o=JSON.parse(localStorage.getItem('28w')||'{}');o.size='xl';localStorage.setItem('28w',JSON.stringify(o))")
        pg.goto('http://127.0.0.1:8123/'); pg.wait_for_selector('.tools'); wide, dead, links = [], [], set()
        T = lambda: pg.evaluate("Object.keys(((JSON.parse(localStorage.getItem('28w'))||{}).w||{t:{}}).t).length")
        pg.click('.tools a[href="#warrant"]'); pg.wait_for_selector('.wb')
        for way in 'kf':
            pg.click('.ws [data-wat="1"]'); pg.click(f'[data-wway={way}]'); assert pg.get_attribute(f'[data-wway={way}]', 'aria-pressed') == 'true'
            for i in range(9):
                pg.click(f'.ws [data-wat="{i}"]'); pg.evaluate("Promise.all(document.getAnimations().map(a=>a.finished.catch(()=>0)))"); assert f'Stage {i+1} of 9' in pg.inner_text('.ask')
                if pg.evaluate('document.documentElement.scrollWidth>innerWidth || [...document.querySelectorAll("main *")].some(x=>x.getBoundingClientRect().right>innerWidth+1||x.getBoundingClientRect().left<-1)'): wide.append((way, i))
                links |= set(pg.evaluate("[...document.querySelectorAll('.lk a')].map(a=>a.getAttribute('href').slice(1))"))
        # walk with Next and Back
        pg.click('.ws [data-wat="0"]')
        for i in range(8): pg.click('.acts .btn.wide'); assert f'Stage {i+2} of 9' in pg.inner_text('.ask') and pg.evaluate('scrollY') == 0
        pg.click('.acts .btn >> text=Back'); assert 'Stage 8' in pg.inner_text('.ask')
        # tick everything in stage 1, close and reopen
        pg.click('.ws [data-wat="0"]'); n = len(pg.query_selector_all('[data-w]'))
        for k in range(n): pg.locator('[data-w]').nth(k).check()
        c1 = pg.inner_text('#wn'); r1 = pg.inner_text('[data-wc="0"]'); pg.reload(); pg.wait_for_selector('.wb'); kept = len(pg.query_selector_all('[data-w]:checked'))
        # a section link opens the search and does not change the tick
        before = T(); pg.click('.wl em.r'); pg.wait_for_timeout(200); q = pg.input_value('#q'), T() == before; pg.go_back(); pg.wait_for_selector('.wb')
        # clearing takes two taps
        pg.click('#wnew'); one = T(); pg.click('#wnew'); pg.wait_for_timeout(50); two = T(); assert 'Stage 1' in pg.inner_text('.ask')
        # ticks older than 12 hours are dropped
        pg.locator('[data-w]').first.check(); pg.evaluate("var o=JSON.parse(localStorage.getItem('28w'));o.w.d-=13*36e5;localStorage.setItem('28w',JSON.stringify(o))"); pg.reload(); pg.wait_for_selector('.wb'); old = len(pg.query_selector_all('[data-w]:checked'))
        for l in links:
            pg.evaluate("x=>{location.hash=x}", l); pg.wait_for_timeout(20)
            if pg.evaluate("document.documentElement.classList.contains('at-home')"): dead.append(l)
        hits = {}
        for s in ('search warrant', 'warrant', 'house search', 's.45 cia', 'arrest warrant'): pg.evaluate("location.hash='home'"); pg.wait_for_timeout(40); pg.fill('#q', s); pg.wait_for_timeout(220); hits[s] = pg.evaluate("[...document.querySelectorAll('.rows.hit b')].map(b=>b.textContent)")
        pg.evaluate("location.hash='ss-search-warrant-timing'"); pg.wait_for_timeout(80); onentry = pg.evaluate("[...document.querySelectorAll('.rows.hit b')].map(b=>b.textContent)")
        print(w, size or 'usual size', 'dark' if dark else 'light', '| too wide', wide, '| links', len(links), 'dead', dead, '| errors', er, '|', c1, '|', r1, '| kept', kept, 'of', n, '| section link', q, '| clear', one, '->', two, '| after 13 hours', old, '| entry', onentry)
        if w == 390: print('  search:', hits)
        cx.close()
    # the clock moves, and the page works with no signal
    cx = b.new_context(viewport={'width': 390, 'height': 780}); pg = cx.new_page(); pg.goto('http://127.0.0.1:8123/'); pg.wait_for_selector('.tools'); pg.evaluate("navigator.serviceWorker.ready"); pg.wait_for_timeout(900); pg.reload(); pg.wait_for_selector('.tools'); cx.set_offline(True); pg.reload(); pg.wait_for_selector('.tools')
    pg.click('.tools a[href="#warrant"]'); pg.click('.ws [data-wat="3"]'); pg.evaluate("document.querySelectorAll('[data-ck]').forEach(x=>x.textContent='old')"); pg.wait_for_timeout(5400); print('no signal:', pg.evaluate("[...document.querySelectorAll('[data-ck]')].map(x=>x.textContent)"), pg.evaluate("caches.keys()")); b.close()
