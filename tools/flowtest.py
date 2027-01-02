"""Drink & drug driving, Young offenders, CIR & ODIR in a real browser: every kind of outcome at the smallest and usual phone sizes.
   Nothing too wide, no script errors, links open, answers can be changed, a bad reading is refused, nothing is stored, works with no signal."""
import sys, json; sys.path.insert(0, 'tools')
from shots import *
W = [('drink', 'pre bre =0.06', 'Require a breath analysis'), ('drink', 'pre bre =.03 none', 'No breath analysis on this reading'), ('drink', 'pre bre zero', 'No breath analysis on this reading'), ('drink', 'pre ora pos', 'Require an oral fluid sample'), ('drink', 'pre ora neg', 'No oral fluid sample needed'),
     ('drink', 'res =0.01 per none', 'Any alcohol, zero limit applies'), ('drink', 'res =0.03 veh none', '0.02 or above, zero limit applies'), ('drink', 'res =0.062 none none n', '0.05 or above'), ('drink', 'res =085 none 1', '0.08 or above'), ('drink', 'res =0.19 none b', 'DUI: alcohol'), ('drink', 'res =0.19 pos 2', 'DUI: alcohol and a drug'), ('drink', 'res zero pos 1', 'Prescribed illicit drug in oral fluid or blood'), ('drink', 'res =0.11 ref 2', '0.08 or above, and refused or failed the drug test requirement'), ('drink', 'res zero none', 'None on this result'),
     ('drink', 'imp alc', 'Require breath for analysis, or blood'), ('drink', 'imp dru', 'Require a driver assessment'), ('drink', 'ref pb n', 'Refused or failed a preliminary test'), ('drink', 'ref ba warn', 'Refused after a crash that killed or injured someone'), ('drink', 'ref ba not a', 'Refused or failed to give breath or blood, or to accompany'), ('drink', 'ref as 2', 'Refused or failed a driver assessment, or its blood sample'), ('drink', 'ref ofl zero 1', 'Refused or failed to give oral fluid or blood, or to accompany'),
     ('young', 'u10', 'No charge'), ('young', '10 no none yes', 'Consider a caution first'), ('young', '14 ?robbery s2:cc392', 'No caution and no JJT'), ('young', '16 ?knife w:wa6A(1) none dk', 'Consider a JJT referral'), ('young', '16 no many inf no', 'Consider an infringement'), ('young', '14 no many no no', 'Court is open to you'), ('young', '16 n:mda6(2) many cir yes', 'Consider a CIR'),
     ('cir', 'no', 'No CIR or ODIR'), ('cir', 'yes can le ad t:', 'You may give a CIR'), ('cir', 'yes can le yp t:two', 'No CIR'), ('cir', 'yes can gt ad', 'No CIR'), ('cir', 'yes oth wt ?ice Methylamphetamine le ad t:', 'You may give an ODIR'), ('cir', 'yes oth tab gt ad', 'No ODIR'), ('cir', 'yes syn ad t:odir,viol', 'No ODIR'), ('cir', 'yes gear yp', 'No ODIR'), ('cir', 'yes plt', 'No CIR or ODIR')]
TILE = {'drink': 'drink', 'young': 'young'}
def go(pg, acts, wide):
    for a in acts.split():
        if a.startswith('='): pg.fill('#flr', a[1:]); pg.press('#flr', 'Enter')
        elif a.startswith('?'): pg.fill('#flw', a[1:])
        elif a.startswith('t:'):
            for k in filter(None, a[2:].split(',')): pg.click(f'label:has([data-flt={k}])')
            pg.click('#flgo')
        else: pg.click(f'[data-fl="{a}"]')
        if pg.evaluate('document.documentElement.scrollWidth>innerWidth'): wide.append(acts)
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome')
    for w, size, dark in ((320, 'xl', 0), (390, '', 0), (430, '', 1)):
        cx = b.new_context(viewport={'width': w, 'height': 780}, service_workers='block', color_scheme='dark' if dark else 'light'); pg = cx.new_page(); er = []; pg.on('pageerror', lambda e: er.append(str(e))); pg.goto('http://127.0.0.1:8123/'); pg.wait_for_selector('.tools')
        if size: pg.evaluate("document.documentElement.setAttribute('data-size','xl')")
        wide, wrong, dead, seen = [], [], [], set()
        for r, acts, want in W:
            pg.evaluate("location.hash='home'"); pg.wait_for_selector('.tools')
            if r in TILE: pg.click(f'.tools a[href="#{TILE[r]}"]')
            else: pg.click('.tools a[href="#drugs"]'); pg.click('.seg.two a:nth-child(2)'); pg.wait_for_function("location.hash==='#cir' && document.querySelector('.seg.two a[aria-current]').getAttribute('href')==='#cir'")
            pg.wait_for_selector('.seg.two'); s = pg.query_selector('#flnew')
            if s: s.click()
            go(pg, acts, wide); got = pg.inner_text('.out b')
            if got != want: wrong.append((acts, got))
            seen |= set(pg.evaluate("[...document.querySelectorAll('.lk a')].map(a=>a.getAttribute('href').slice(1))"))
            if pg.evaluate("[...document.querySelectorAll('.lk a')].some(a=>!a.textContent.trim())"): dead.append(acts)
        for l in seen:
            pg.evaluate("x=>{location.hash='home'}", 0); pg.evaluate("x=>{location.hash=x}", l); pg.wait_for_timeout(25)
            if pg.evaluate("document.documentElement.classList.contains('at-home')"): dead.append(l)
        # a bad reading is refused, then corrected; going back keeps the earlier answers
        pg.evaluate("location.hash='drink'"); pg.wait_for_selector('.seg.two'); pg.click('#flnew'); pg.click('[data-fl=res]'); pg.fill('#flr', '8.5'); pg.click('#flform button'); bad = pg.inner_text('.err'); pg.fill('#flr', '0.085'); pg.click('#flform button'); pg.click('[data-fl=none]'); pg.click('[data-fl="1"]'); pg.click('[data-flback=bac]'); kept = pg.input_value('#flr'), len(pg.query_selector_all('.path li'))
        pg.evaluate("location.hash='youngsch'"); pg.wait_for_selector('#ysw'); pg.fill('#ysw', 'burglary'); f = pg.inner_text('#ysl').replace('\n', ' '); pg.fill('#ysw', '392'); f2 = pg.inner_text('#ysl').replace('\n', ' ')
        hits = {}
        for q in ('drink driving', 'juvenile', 'odir', 'caution'): pg.evaluate("location.hash='home'"); pg.wait_for_timeout(40); pg.fill('#q', q); pg.wait_for_timeout(200); hits[q] = pg.evaluate("[...document.querySelectorAll('.rows.hit b')].map(b=>b.textContent)")
        print(w, size or 'usual size', 'dark' if dark else 'light', '| outcomes', len(W), 'wrong', wrong, '| too wide', wide, '| links', len(seen), 'dead', dead, '| errors', er, '|', bad, '| back', kept, '| stored', [k for k in pg.evaluate("Object.keys(JSON.parse(localStorage.getItem('28w')||'{}'))")])
        if w == 390: print('  list:', f, '//', f2, '\n  search:', hits)
        cx.close()
    cx = b.new_context(viewport={'width': 390, 'height': 780}); pg = cx.new_page(); pg.goto('http://127.0.0.1:8123/'); pg.wait_for_selector('.tools'); pg.evaluate("navigator.serviceWorker.ready"); pg.wait_for_timeout(900); pg.reload(); pg.wait_for_selector('.tools'); cx.set_offline(True); pg.reload(); pg.wait_for_selector('.tools')
    pg.click('.tools a[href="#drink"]'); go(pg, 'res =0.09 none n', []); print('no signal:', pg.inner_text('.out b'), pg.evaluate("caches.keys()")); b.close()
