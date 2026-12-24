"""Offence card fields: penalty core, arrest status, infringement lines."""
import re, json
from bs4 import BeautifulSoup
def T(n): return re.sub(r'\s+',' ',n.get_text(' ',strip=True)).strip()
def split(html):
    s=BeautifulSoup('<div>'+html+'</div>','lxml').div
    return s,[k for k in s.children if getattr(k,'name',None)]
def analyse(e):
    s,kids=split(e['html'])
    idx=[i for i,k in enumerate(kids) if k.name=='p' and 'pen' in k.get('class',[])]
    if not idx: return None
    i=idx[0]; core=[]; j=i+1
    if j<len(kids): core=[kids[j]]
    # keep "intro line:" + list together
    if core and core[0].name=='p' and T(core[0]).endswith((':','is:','apply:')) and j+1<len(kids) and kids[j+1].name=='ul': core.append(kids[j+1])
    after=kids[i+1+len(core):]
    simple=len(idx)==1 and not after
    return dict(core=''.join(map(str,core)),simple=simple,body=''.join(str(k) for k in kids[:i]) if simple else e['html'],coretext=' '.join(T(c) for c in core))
YRS=re.compile(r'(\d+)\s*(?:-\s*)?years?',re.I)
def tiers(core):
    s=BeautifulSoup(core,'lxml'); L=[T(x) for x in s.find_all('li') if not x.find('ul')] or [T(x) for x in s.find_all('p')]
    out=[]
    for t in L:
        t0=re.sub(r'\([^()]*(?:summar|Summar)[^()]*(?:\([^()]*\))?[^()]*\)','',t)      # drop summary-conviction brackets
        t0=re.sub(r'(?i)summary conviction.*','',t0)
        t0=re.sub(r'(?i)disqualif.*?(?:;|$)|not more than \d+ years older|\d+ years (?:of age|or over)|within \d+ years','',t0)
        if re.search(r'(?i)\blife\b(?! imprisonment, 14)',t0) and not re.search(r'(?i)principal',t0): out.append((99,t)); continue
        y=[int(v) for v in YRS.findall(t0)]
        out.append((max(y) if y else 0,t))
        if len(y)>1: out.append((min(y),t))
    return out
def status(core):
    y=[a for a,_ in tiers(core)]
    if not y: return 'none'
    if min(y)>=5: return 'serious'
    if max(y)>=5: return 'some'
    return 'none'
if __name__=='__main__':
    d=json.load(open('build/raw.json')); E=d['entries']
    from collections import defaultdict
    G=defaultdict(list)
    for i,e in enumerate(E):
        a=analyse(e)
        if a: G[status(a['core'])].append((i,e['title'][:48],[y for y,_ in tiers(a['core'])],'' if a['simple'] else '*'))
    for k in ('serious','some','none'):
        print('=====',k,len(G[k]))
        for x in G[k]: print(*x)
