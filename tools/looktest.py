"""The layout of January 2027 in a real browser: Home groups, entry page, folding offences, chapter groups, and one style for sections and amounts on every page."""
import sys, json, re; sys.path.insert(0, 'tools')
from shots import *
G = json.load(open('data/guide.json')); ids = [e['id'] for e in G['entries']] + [c['id'] for c in G['chapters']] + ['home', 'chapters', 'offences', 'saved', 'rights', 'drive', 'drugs', 'ride', 'rideguide', 'fv', 'fv19', 'drink', 'drinkguide', 'young', 'youngsch', 'cir', 'warrant', 'crash']
OLD = re.compile(r'(?<![A-Za-z])[sSrR]\. ?\d|(?<![A-Za-z])S\d|\$\d{4,}|–|—|\)(?:RTA|CC|CIA|MDA|ROA|LCA|BA)\b|\dPU\b|(?<![A-Za-z])[Ss]ection \d(?!\d*[A-Z]* Notice)')
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome')
    for w, h, size in ((390, 844, ''), (375, 667, ''), (320, 640, 'xl')):
        cx = b.new_context(viewport={'width': w, 'height': h}, service_workers='block'); pg = cx.new_page(); er = []; pg.on('pageerror', lambda e: er.append(str(e)))
        if size: pg.add_init_script("var o=JSON.parse(localStorage.getItem('28w')||'{}');o.size='xl';localStorage.setItem('28w',JSON.stringify(o))")
        pg.goto('http://127.0.0.1:8123/'); pg.wait_for_selector('.tools'); pg.wait_for_timeout(700)
        R = lambda s: pg.evaluate(s)
        tiles = R("[...document.querySelectorAll('.tools a')].map(a=>[a.getAttribute('href'),getComputedStyle(a).backgroundColor,Math.round(a.getBoundingClientRect().height),a.scrollWidth>a.clientWidth+1])"); end = R("Math.round(Math.max(...[...document.querySelectorAll('.tools a')].map(a=>a.getBoundingClientRect().bottom)))"); bar = R("Math.round(document.querySelector('.tabs').getBoundingClientRect().top)")
        # entry: save, leave, come back, remove
        pg.evaluate("location.hash='ss-burglary-commit'"); pg.wait_for_selector('.bm'); bx = pg.locator('.bm').bounding_box(); a0 = pg.get_attribute('.bm', 'aria-pressed'); pg.click('.bm'); a1 = pg.get_attribute('.bm', 'aria-pressed'); pg.evaluate("location.hash='saved'"); pg.wait_for_timeout(150); sv = R("[...document.querySelectorAll('.rows')][0].textContent"); pg.go_back(); pg.wait_for_selector('.bm'); a2 = pg.get_attribute('.bm', 'aria-pressed'); pg.click('.bm'); pg.evaluate("localStorage.setItem('x',1);location.hash='saved'"); pg.wait_for_timeout(150); em = pg.locator('.empty.big').count()
        # offences: folded at first, stay open after going into one and back, open when searching or filtering to a chapter, counts add up
        pg.evaluate("location.hash='offences'"); pg.wait_for_selector('details.fo'); op = lambda: R("[...document.querySelectorAll('details.fo')].filter(d=>d.open).length"); o0 = op(); cnt = R("[...document.querySelectorAll('.fo summary .rf')].reduce((n,x)=>n+ +x.textContent,0)"); rows = R("document.querySelectorAll('.fo li').length"); tall = R("+(document.documentElement.scrollHeight/innerHeight).toFixed(1)")
        pg.click("details.fo:has-text('Criminal Code offences') summary"); pg.wait_for_timeout(80); pg.click("details.fo[open] li:nth-child(6) a"); pg.wait_for_selector('.bm'); pg.go_back(); pg.wait_for_selector('details.fo'); pg.wait_for_timeout(200); o1 = op(); y = R("scrollY")
        pg.fill('#fw', 'assault'); pg.wait_for_timeout(200); o2 = op(), R("document.querySelectorAll('details.fo').length"); pg.fill('#fw', ''); pg.wait_for_timeout(200); o3 = op(); pg.click('[data-k=s]'); pg.wait_for_timeout(100); ser = R("[...document.querySelectorAll('.fo summary .rf')].reduce((n,x)=>n+ +x.textContent,0)"), R("document.querySelectorAll('.fo li').length")
        pg.evaluate("location.hash='chapters'"); pg.wait_for_selector('.ci'); ch = R("[...document.querySelectorAll('h2.ci')].map(x=>x.textContent)"), R("document.querySelectorAll('.rows a').length")
        print(w, size or 'usual size', '| buttons', len(tiles), 'colours', len({t[1] for t in tiles}), 'lowest', min(t[2] for t in tiles), 'cut off', [t[0] for t in tiles if t[3]], 'end', end, 'bar', bar, '| save', a0, a1, a2, 'size', round(bx['width']), 'listed', 'commit' in sv, 'empty', em, '| offences open', o0, 'then', o1, 'scroll kept', y > 0, 'search', o2, 'cleared', o3, 'rows', rows, 'counts', cnt, 'serious', ser, 'screens', tall, '| chapters', ch, '| errors', er); cx.close()
    # every page: no old style of section, amount or dash anywhere on screen
    pg = b.new_context(viewport={'width': 390, 'height': 844}, service_workers='block').new_page(); pg.goto('http://127.0.0.1:8123/'); pg.wait_for_selector('.tools'); bad = {}; split = 0
    for i in ids:
        pg.evaluate("x=>{location.hash=x}", i); pg.wait_for_timeout(8); t = pg.evaluate("document.querySelector('#view').textContent")
        for m in OLD.finditer(t): bad.setdefault(i, []).append(t[max(0, m.start() - 12):m.end() + 12])
        split += pg.evaluate("[...document.querySelectorAll('.doc em.r:not(.lg),.card em.r:not(.lg)')].filter(x=>x.getClientRects().length>1).length")
    print('pages', len(ids), 'with an old style', len(bad), list(bad.items())[:12], '| short references split over two lines', split); b.close()
