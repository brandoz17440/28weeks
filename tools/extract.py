"""Split the published guide (src/guide.html) into entries: build/raw.json"""
import json, re
from bs4 import BeautifulSoup
s = BeautifulSoup(open('src/guide.html', encoding='utf-8').read(), 'lxml')
doc = s.select_one('.sheet.body')
kids = [k for k in doc.children if getattr(k, 'name', None)]
chapters, entries = [], []
ch = -1; bar = ''; grp = ''; cur = None
def cls(k): return k.get('class', []) if k is not None else []
def is_head(k): return k is None or 'sub' in cls(k) or k.name in ('h2', 'section')
def new(id_, title, ref):
    global cur
    cur = dict(id=id_, c=ch, bar=bar, grp=grp, title=title, ref=ref, nodes=[])
    entries.append(cur)
for i, k in enumerate(kids):
    nx = kids[i + 1] if i + 1 < len(kids) else None
    if k.name == 'section':
        ch += 1; bar = grp = ''; cur = None
        chapters.append(dict(id=k['id'], title=k.h1.get_text(' ', strip=True)))
    elif k.name == 'h2':
        bar = k.get_text(' ', strip=True); grp = ''; cur = None
        if not is_head(nx): new(k['id'], bar, '')
    elif 'sub' in cls(k):
        t = k.h3.get_text(' ', strip=True)
        r = k.select_one('.ref'); r = r.get_text(' ', strip=True) if r else ''
        if is_head(nx): grp = t; cur = None
        else: new(k['id'], t, r)
    else:
        if cur is None: new(chapters[ch]['id'] + '-intro', chapters[ch]['title'], '')
        cur['nodes'].append(k)
for e in entries:
    e['html'] = '\n'.join(str(n) for n in e['nodes'])
    e['text'] = re.sub(r'\s+', ' ', ' '.join(n.get_text(' ') for n in e['nodes'])).strip()
    del e['nodes']
# completeness: every character of the guide body is in a heading or an entry
norm = lambda x: re.sub(r'\s+', '', x)
full = norm(doc.get_text())
parts = sum(len(norm(c['title'])) for c in chapters) + sum(len(norm(e['text'])) for e in entries)
heads = sum(len(norm(k.get_text())) for k in kids if k.name == 'h2' or 'sub' in cls(k))
print('chapters', len(chapters), 'entries', len(entries), 'chars', len(full), 'accounted', parts + heads)
ids = [e['id'] for e in entries]; print('dup ids', len(ids) - len(set(ids)))
json.dump(dict(chapters=chapters, entries=entries), open('build/raw.json', 'w'), ensure_ascii=False, indent=0)
