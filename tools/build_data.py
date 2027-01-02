"""Build app/data/guide.json from build/raw.json"""
import json, re, sys, os
sys.path.insert(0,'tools')
from bs4 import BeautifulSoup
from cards import analyse, status, T
raw=json.load(open('build/raw.json')); E=raw['entries']; CH=raw['chapters']

# ---------- headings in sentence case ----------
KEEP={'RBO','CIA','MDA','GBH','ID','FV','FVRO','VRO','IR','FVIR','CAD','SFVO','JJT','PU','MDL','WA','DUI','BAC','ERD','EPA','CIIPA','1A','3D','BAC.','V12.0','V13.0','V14.0','V15.0','V16.0','V16.1','V17.0','68E'}
ACTS=['Misuse of Drugs Act','Restraining Orders Act','High Risk Serious Offenders Act','Sentence Administration Act','Sentencing Act','Community Protection (Offender Reporting) Act','Firearms Act','Bail Act','Government Railways Act','Road Traffic Act','Liquor Control Act','Medicines and Poisons Act','Weapons Act','Mental Health Act','Graffiti Vandalism Act','Protective Custody Act','Criminal Code','Road Traffic Code']
FIX={'TRESSPASS':'TRESPASS','BEHAVIOR':'BEHAVIOUR','REQUEST IDENTIFY PARTICULARS':'REQUEST IDENTIFYING PARTICULARS'}
def nice(t):
    for a,b in FIX.items(): t=t.replace(a,b)
    out=[]
    for w in t.split(' '):
        core=w.strip('()“”‘’,:;')
        if core in KEEP or re.fullmatch(r'[“‘]?[IP][”’]?',w): out.append(w)
        elif core=='VRO’S': out.append(w.replace('VRO’S','VROs'))
        elif re.match(r'\(?[sr]\d',w): out.append(w)
        else: out.append(w.lower())
    s=' '.join(out)
    for a in ACTS: s=re.sub(re.escape(a.lower()),a,s)
    s=s.replace('(category b)','(category B)')
    m=re.search(r'[A-Za-z]',s)
    if m and s[m.start()].islower() and not re.match(r's\d',s[m.start():]) and not re.search(r'\d',s[:m.start()]): s=s[:m.start()]+s[m.start()].upper()+s[m.start()+1:]
    return s

byid={e['id']:e for e in E}
OLD=json.load(open('tools/order.json'))   # entry and chapter order on 24/12/2026: the hand-set lists below use these numbers, so new entries never shift them
# ---------- offence cards ----------
LN=lambda i,l:f'<a href="#{i}">{l}</a>'
SEVEN=LN('ss-power-of-arrest','seven conditions')
DEFAULT={'serious':'<b>Serious offence.</b> Arrest under <em class="r">s128(2) CIA</em>.',
 'some':f'<b>Serious offence where the penalty is 5 years or more.</b> Arrest under <em class="r">s128(2) CIA</em>. Below 5 years, <em class="r">s128(3) CIA</em> applies: one of the {SEVEN} must be met.',
 'none':f'<b>Not a serious offence.</b> <em class="r">s128(3) CIA</em> applies: one of the {SEVEN} must be met.',
 'dep':'<b>Depends on the principal offence.</b> It is a serious offence if its own penalty is 5 years or more (<em class="r">s128(1)(a) CIA</em>).'}
FVN=' Certain family violence offences are serious offences whatever the penalty (<em class="r">s128(1)(c) CIA</em>).'
N=lambda i:OLD['entries'][i]; CN={i:c for i,c in enumerate(OLD['chapters'])}
SET={}   # id -> status after reading each penalty by hand
for i in (137,138,173,177,179,264,266,405,410,132): SET[N(i)]='serious'
SET[N(221)]='some'
for i in ('ss-burglary-with-intent','ss-burglary-commit'): SET[i]='serious'   # 14 years or more; the shorter terms in the text are summary and minimum terms
for i in (105,110,175,284,285,286): SET[N(i)]='dep'
own=lambda t,s='own':(s,t)
RTA={ 624:'The offender may be arrested where <em class="r">s49(3)(a), (b), (ca), (c), (d) or (da) RTA</em> applies (<em class="r">s49(3) RTA</em>).',
 646:'The offender may be arrested (<em class="r">s67(3A) RTA</em>).',647:'The offender may be arrested (<em class="r">s67(3A) RTA</em>).',
 649:'The offender may be arrested (<em class="r">s63(3A) RTA</em>).',650:'The offender may be arrested (<em class="r">s64(1) RTA</em>).',
 661:'The offender may be arrested (<em class="r">s49(3) RTA</em>).',664:'The offender may be arrested (<em class="r">s64AB(1) RTA</em>).',
 666:'The offender may be arrested (<em class="r">s64AC(2) RTA</em>).',674:'The offender may be arrested (<em class="r">s67AB(2) RTA</em>).',
 676:'The offender may be arrested (<em class="r">s63(3A) RTA</em>).',677:'The offender may be arrested (<em class="r">s64B(6) RTA</em>).',
 678:'The offender may be arrested (<em class="r">s64B(6) RTA</em>).',689:'The offender may be arrested (<em class="r">s49(3) RTA</em>).',
 694:'The offender may be arrested (<em class="r">s60C RTA</em>).',
 693:'An infringement cannot be issued and there is no power to seize or arrest.',
 644:'There are no powers of arrest for failing to provide a preliminary breath test. The driver can be required to accompany police to provide a sample of breath (<em class="r">s66(2) RTA</em>).'}
ARREST={N(i):t for i,t in RTA.items()}
LIST={N(k):v for k,v in {97:'<b>Serious offence.</b> Listed in <em class="r">s128(1)(d) CIA</em>. Arrest under <em class="r">s128(2) CIA</em>.',
 526:'<b>Serious offence.</b> Listed in <em class="r">s128(1)(b) CIA</em>. Arrest under <em class="r">s128(2) CIA</em>.',
 531:'<b>Serious offence.</b> Breach of a police order is listed in <em class="r">s128(1)(b) CIA</em>. Arrest under <em class="r">s128(2) CIA</em>.'}.items()}
FV=[N(i) for i in (127,158,198)]

def rows(eid):
    s=BeautifulSoup(byid[eid]['html'],'lxml')
    return [[' / '.join(x.strip() for x in c.get_text('\n').split('\n') if x.strip()) if i==2 else T(c) for i,c in enumerate(r.select('td'))] for r in s.select('tbody tr')]
INF={}
lq={r[1]:r for r in rows('ss-liquor-infringement-notices')}; lqr=rows('ss-liquor-infringement-notices')
LQ={341:['s115(1) LCA'],342:['s115(2) LCA'],347:['s119(1) LCA'],348:['s119(2) LCA'],349:['s152O(1) LCA'],350:['s121(4) LCA','s121(9) LCA'],351:['s123(1) LCA'],352:['s123(2) LCA'],353:['s121(1) LCA'],354:['s124 LCA'],356:['s126(2) LCA'],369:['s152L(1) LCA','s152L(2) LCA'],378:['s152ZB(1) LCA'],379:['s152ZA(2) LCA']}
for i,ss in LQ.items():
    L=[]
    for r in lqr:
        if r[1] in ss: L.append(f'{r[0]} ({r[1]}): {r[2].replace(' / ',', ')}')
    assert L,(i,ss); INF[N(i)]=L
for i in (344,345,346,355,357,368,364,366): INF[N(i)]=['No infringement notice applies.']
tb=rows('ss-tobacco-infringements'); pick=lambda k:[f'{r[0]}: {r[1]}' for r in tb if k in r[0]]
INF[N(393)]=pick('(s6)')+pick('(s7)'); INF[N(395)]=pick('s100(2)'); INF[N(396)]=pick('s107D(2)'); INF[N(397)]=pick('s107A')+pick('s107B')+pick('s107C')
INF[N(697)]=['24 PU ($1,200), or 30 PU ($1,500) for a heavy vehicle (r23 RT (Admin) Regs), and 7 demerit points (14 in a holiday period) (r65 RT (AtD) Regs).']
LINKS={N(i):[N(659)] for i in (649,650)}; LINKS[N(651)]=[N(658),N(659)]; LINKS[N(652)]=[N(657)]; LINKS[N(653)]=[N(657)]
for i in (676,677,678,679,680): LINKS[N(i)]=[N(682)]
# offences the guide sets out without a "Penalty" label
EXTRA={N(k):v for k,v in {690:dict(inf=['6 PU ($300) (r23 RT (Admin) Regs) and 3 demerit points (r65 RT (AtD) Regs).'],st='none'),
       531:dict(pen='<p>$10,000 or 2 years, or both (<em class="r">s61(2a) ROA</em>).</p>',st='serious'),
       708:dict(inf=['See the table below.'],st='none')}.items()}
assert 'Penalty (breach of police order' in byid[N(531)]['text'] and '$10,000 or 2 years, or both' in byid[N(531)]['text']

out=[]; review=[]
for i,e in enumerate(E):
    o=dict(id=e['id'],c=e['c'],t=nice(e['title']),r=e['ref'],h=e['html'])
    g=nice(e['grp'] or e['bar']) if (e['grp'] or e['bar']) else ''
    if g and g!=o['t']: o['g']=g
    a=analyse(e); x=EXTRA.get(e['id'])
    if (a or x) and CH[e['c']]['id']!='ch-road-closures':
        st=SET.get(e['id']) or (x and x['st']) or status(a['core'])
        k=dict(s=st)
        if a:
            k['p']=a['core']
            if a['simple']: k['b']=a['body']
        elif x.get('pen'): k['p']=x['pen']
        if e['id'] in ARREST: k['a']=ARREST[e['id']]; k['s']='own'
        elif e['id'] in LIST: k['a']=LIST[e['id']]; k['s']='serious'
        else: k['a']=DEFAULT[st]+(FVN if e['id'] in FV else '')
        inf=INF.get(e['id']) or (x and x.get('inf'))
        if inf: k['i']=inf
        elif a and re.search(r'infringement|modified penalt',a['coretext'],re.I) and 'Refer to' not in a['coretext']: k['inP']=1
        if e['id'] in LINKS: k['l']=LINKS[e['id']]
        o['o']=k; review.append((i,o['t'],k['s']))
    out.append(o)
# lossless check: offence panel + shortened body carries every character of the entry
strip=lambda h: re.sub(r'\s+','',BeautifulSoup(h,'lxml').get_text())
for o,e in zip(out,E):
    k=o.get('o')
    if k and 'b' in k: assert strip(k['b'])+strip('<p>Penalty</p>')+strip(k['p'])==strip(e['html']) or strip(e['html']).replace(strip(k['b']),'',1).endswith(strip(k['p'])),e['id']

# ---------- No Authority to Drive rows ----------
drive={}
for key,eid in dict(never='ss-never-held-wa-mdl',cond='ss-breaching-conditions',novice='ss-novice-drivers-2',disq='ss-disqualified-suspended',other='ss-other').items():
    for n,r in enumerate(BeautifulSoup(byid[eid]['html'],'lxml').select('tbody tr')):
        c=r.select('td'); drive[f'{key}{n}']=dict(e=eid,c=[''.join(map(str,x.contents)).strip() for x in c])
print('drive rows',len(drive))
# ---------- drugs ----------
AL={'Alprazolam':'xanax kalma','Amphetamine (amfetamine)':'speed goey','Benzylpiperazine (BZP)':'bzp','Buprenorphine':'suboxone subutex bupe','Cannabis prepared':'medicinal cannabis medical marijuana weed','Cannabis, other':'weed marijuana pot gunja yarndi hash hashish buds','Cathinones':'bath salts meow meow mdpv','Clonazepam':'rivotril paxam','Cocaine':'coke blow','Codeine compounded':'panadeine forte','Codeine, other':'codeine','Dexamfetamine':'dexies dex','Diazepam':'valium','Fentanyl':'durogesic','Flunitrazepam':'rohypnol roofies hypnodorm','GHB':'fantasy g','Heroin':'smack hammer gear','Hydromorphone':'dilaudid jurnista','Ketamine':'ket special k','Kratom':'kratom','Lisdexamfetamine':'vyvanse','LSD':'acid tabs trips','MDMA, other':'ecstasy molly eckies pingers caps','MDMA for':'ecstasy molly','Methadone':'physeptone biodone','Methylamphetamine':'meth ice crystal shard methamphetamine methylamphetamine glass','Methylphenidate':'ritalin concerta','Morphine':'ms contin kapanol','Nandrolone':'deca steroids anabolic steroid','Nitrous oxide for':'nangs laughing gas','Nitrous oxide, other':'nangs bulbs whippets laughing gas','Oxazepam':'serepax','Oxycodone':'endone oxycontin oxynorm targin','Phencyclidine':'angel dust','Pregabalin':'lyrica','Psilocybine':'magic mushrooms shrooms mushies','Psilocine':'magic mushrooms','Quetiapine':'seroquel','Synthetic cannabinomimetics':'spice kronic synthetic cannabis k2','Tapentadol':'palexia','Temazepam':'normison temaze','Testosterone':'steroids anabolic steroid roids','Tramadol':'tramal','Zolpidem':'stilnox','Gabapentin':'neurontin','Pseudoephedrine':'sudafed cold and flu'}
PRES={'Amphetamine (amfetamine)':['2.0g'],'Cannabis, other':['100.0g','Cannabis resin: 20.0g','Cannabis cigarettes: 80 (containing any portion)','Plants: 10 (s11(b), Schedule VI MDA)'],'Cocaine':['2.0g'],'Heroin':['2.0g'],'Methylamphetamine':['2.0g']}
ptext=byid['ss-presumption-of-sell-supply']['text']
for k in ('Amphetamine - 2.0g','Cannabis - 100.0g','Cannabis Resin - 20.0g','80 Cigarettes','Cocaine - 2.0g','Heroin - 2.0g','Methylamphetamine - 2.0g','Cannabis - 10 Plants'): assert k in ptext,k
REP=('Clonazepam','Diazepam','Oxazepam','Temazepam','Codeine compounded','Gabapentin','Pregabalin','Quetiapine','Tramadol','Zolpidem')
drugs=[]
used=set()
for r in BeautifulSoup(byid['ss-schedules-of-selected-substances']['html'],'lxml').select('tbody tr'):
    c=[T(x) for x in r.select('td')]; d=dict(n=c[0],s=c[1],o=c[2]); al=[]
    for k,v in AL.items():
        if c[0].startswith(k): al.append(v); used.add(k)
    if al: d['a']=' '.join(al)
    for k,v in PRES.items():
        if c[0].startswith(k): d['q']=v
    if c[1]=='4' and c[0].startswith(REP): d['rep']=1
    drugs.append(d)
print('drugs',len(drugs),'unused aliases',set(AL)-used)
# ---------- sources (from the V17 build notes) ----------
SRC={0:'Criminal Investigation Act 2006; Government Railways Act 1904 (09-i0-00, as at 1 Oct 2024)',7:'Criminal Code (19-aq0-01)',8:'Graffiti Vandalism Act 2016 (00-d0-02)',9:'Environmental Protection Act 1986 (09-y0-00)',10:'Misuse of Drugs Act 1981 (08-i0-00, as at 13 May 2026); Misuse of Drugs Regulations 1982 (04-d0-00, as at 29 Oct 2026); Medicines and Poisons Act 2014 (00-l0-00, as at 26 Sep 2025); Medicines and Poisons Regulations 2016 (00-w0-00, as at 30 Nov 2026); Poisons Standard December 2026',11:'Liquor Control Act 1988 (08-z0-00, as at 28 Oct 2026); Liquor Control Regulations 1989 (14-av0-00, as at 11 Nov 2026)',12:'Protective Custody Act 2000 (01-g0-00)',13:'Tobacco and Other Products Control Act 2006 (03-a0-01); Regulations (03-s0-00)',14:'Animal Welfare Act 2002 (03-a0-00)',15:'Weapons Act 1999 (01-h0-00); Weapons Regulations 1999 (03-l0-00, as at 30 Nov 2026)',16:'Firearms Act 2024 (00-f0-00, as at 31 Mar 2025); Firearms Regulations 2024 (00-e0-01, as at 3 Dec 2026)',17:'Restraining Orders Act 1997 (05-u0-01)',18:'Children and Community Services Act 2004 (05-x0-00); Young Offenders Act 1994 (07-w0-00)',19:'Bail Act 1982 (09-z0-00, as at 18 Dec 2024)',20:'Mental Health Act 2014 (02-b0-02, as at 25 Sep 2025)',21:'Road Traffic Act 1974 (14-u0-00, as at 28 Oct 2026); Road Traffic (Administration) Act 2008 (02-m0-00, as at 10 Jan 2025) and Regulations (00-ay0-00, as at 9 Jul 2026); Road Traffic (Authorisation to Drive) Act 2008 (01-o0-00, as at 28 Oct 2026) and Regulations (00-bc0-00, as at 1 Dec 2026); Road Traffic (Vehicles) Act 2012 (01-j0-00, as at 7 Oct 2024) and Regulations (01-aw0-00, as at 12 Nov 2026)',22:'Road Traffic Code 2000 (05-aa0-00, as at 14 May 2026)'}
SRC={CN[i]:v for i,v in SRC.items()}
SRC['ch-retail-barring-orders']='Retail Barring Orders Act 2026 (00-b0-00, as at 3 Dec 2026); Retail Barring Orders Regulations 2026 (00-a0-00, as at 3 Dec 2026)'
CT={6:'Criminal responsibility',7:'Criminal Code offences',5:'Out of control gatherings & unlawful assemblies',10:'Misuse of drug offences and powers'}
CT={CN[i]:v for i,v in CT.items()}
chapters=[dict(t=CT.get(c['id']) or nice(c['title']),id=c['id'],**({'src':SRC[c['id']]} if c['id'] in SRC else {})) for c in CH]
s=BeautifulSoup(open('src/guide.html',encoding='utf-8').read(),'lxml')
# About page wording is in about.md, not here. The guide's front notes stay out of the app.
os.makedirs('app/data',exist_ok=True)
J=lambda x: json.dumps(x,ensure_ascii=False,separators=(',',':'))
with open('app/data/guide.json','w',encoding='utf-8') as f:
    f.write('{"version":"V17.0","date":"04/11/2026",\n"chapters":[\n'+',\n'.join(map(J,chapters))+'],\n"drive":{\n'+',\n'.join(J(k)+':'+J(v) for k,v in drive.items())+'},\n"drugs":[\n'+',\n'.join(map(J,drugs))+'],\n"entries":[\n'+',\n'.join(map(J,out))+']}\n')
json.load(open('data/guide.json'))
from collections import Counter
print('offences',len(review),Counter(x[2] for x in review),os.path.getsize('app/data/guide.json')//1024,'KB')
print([c['t'] for c in chapters])
ts=sorted({o['t'] for o in out}|{o.get('g','') for o in out}); print(' | '.join(ts)[:9000])
print({k:INF[k] for k in list(INF)[:14]})
