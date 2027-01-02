/* Walks every path through Drink & drug driving, Young offenders and CIR & ODIR.
   Checks each link, section format and piece of text, compares the penalties with the guide's own tables, and tests the rules that must always hold. */
const fs=require('fs'),path=require('path'),root=[path.join(__dirname,'..'),path.join(__dirname,'..','app')].find(d=>fs.existsSync(path.join(d,'js/flow.js')));
const FLOW=require(path.join(root,'js/flow.js')),D=require(path.join(root,'js/drink.js')),Y=require(path.join(root,'js/young.js')),V=require(path.join(root,'js/divert.js'));
const G=JSON.parse(fs.readFileSync(path.join(root,'data/guide.json'))),BY=Object.fromEntries(G.entries.map(e=>[e.id,e])),ids=new Set(G.entries.map(e=>e.id).concat(['drive','ride','drink','drinkguide','young','youngsch','cir','drugs']));
FLOW.TOOL.drugs=FLOW.TOOL.drugs||'';if(!FLOW.TOOL.drugs){console.log('FAIL no title for the drugs link');process.exitCode=1}
let bad=0;const refs=new Set(),fail=(m,x)=>{bad++;if(bad<25)console.log('FAIL',m,JSON.stringify(x))};
const strip=h=>h.replace(/<\/(t[dh]|p|li|tr|h\d)>/g,'$& ').replace(/<[^>]+>/g,'').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&').replace(/\s+/g,' ');
function texts(o){return [o.hd[2],...o.cards.filter(Boolean).flatMap(c=>[c.p,...(c.u||[]),...(c.f||[]).map(y=>y[1])])].filter(t=>t!==undefined&&t!=='')}
function common(o,x){
  if(o.hd.length!==3||o.hd.some(t=>!t))fail('heading',x);
  const cs=o.cards.filter(Boolean);cs.forEach(c=>{if(!c.h)fail('card without a heading',x);(c.l||[]).filter(Boolean).forEach(l=>{if(!ids.has(l))fail('link '+l,x)});if(!(c.u||[]).length&&!(c.f||[]).length&&!c.p&&!(c.l||[]).filter(Boolean).length)fail('empty card '+c.h,x);(c.f||[]).forEach(y=>{if(!y[2])fail('row '+y,x)})});
  texts(o).concat(o.hd,cs.flatMap(c=>[c.h,c.yn||'x',...(c.f||[]).flatMap(y=>[y[0],y[2]])])).forEach(t=>{if(typeof t!=='string'||!t.trim()||/undefined|\bnull\b|NaN|—|\bfalse\b/.test(t))fail('text '+t,x);for(const m of t.matchAll(/\{([^}]+)\}/g)){refs.add(m[1]);if(!/^((s|r)\d|cl\.\d)/.test(m[1]))fail('section '+m[1],x)}});
}
function walk(F,x,leaf,reads){
  const k=F.next(x);if(!k)return leaf(x);const a=F.ask(k,x);let vals;
  if(!a||!a.q)return fail('no question '+k,x);
  if(a.type==='read')vals=reads;else if(a.type==='ticks'){const n=a.opts.length;vals=[...Array(1<<n).keys()].map(b=>Object.fromEntries(a.opts.filter((o,i)=>b>>i&1).map(o=>[o[0],true])))}
  else if(a.type==='pick')vals=[...a.opts.map(o=>o[0]),...a.list().map(o=>o.id)];else vals=a.opts.map(o=>o[0]);
  if(new Set(vals.map(v=>JSON.stringify(v))).size!==vals.length)fail('two options share a value at '+k,x);
  vals.forEach(v=>walk(F,{...x,[k]:v},leaf,reads));
}
/* ---- drink and drug driving ---- */
const money=s=>s.replace(/[$,\s]/g,'').split(/to|-/).map(Number);
function cell(id,row,col){const h=BY[id].h,tr=[...h.matchAll(/<tr>(.*?)<\/tr>/gs)].map(m=>[...m[1].matchAll(/<t[dh][^>]*>(.*?)<\/t[dh]>/gs)].map(c=>strip(c[1]).trim()));const r=tr.find(r=>r[0]&&r[0].replace(/\s*\(s64C.*$/,'')===row);return r&&r[col]}
const A='ss-penalty-table-court-penalties-for-drink-driving-',B='ss-penalty-table-court-penalties-for-drink-drug-dri';
const BANDS=[[50,70,'≥ 0.05 but < 0.07'],[70,80,'≥ 0.07 but < 0.08'],[80,90,'≥ 0.08 but < 0.09'],[90,110,'≥ 0.09 but < 0.11'],[110,130,'≥ 0.11 but < 0.13'],[130,150,'≥ 0.13 but < 0.15']];
let compared=0;
function table(o,x){                                        /* what the guide's court tables say for this reading and history */
  const id=D.pickOff(x),b=x.bac,col={n:1,1:2,2:3}[x.hist||'n'],pe=o.cards.find(c=>c&&/^(Court penalty|Penalty)$/.test(c.h));if(!pe||!col)return;
  const fine=pe.f[0][2],dq=pe.f.find(y=>y[0]==='Disqualification')[2];let t='';const band=(BANDS.find(z=>b>=z[0]&&b<z[1])||[])[2];
  if(/^e0[58]$/.test(id))t=cell(A,band,col);if(/^d0[58]$/.test(id)||id==='r08')t=cell(B,band,col);if(id==='d00')t=cell(B,'Any BAC < 0.02',col);if(id==='d02')t=cell(B,'≥ 0.02 but < 0.05',col);
  if(id==='dui'||id==='duid'){const s=strip(BY[id==='dui'?A:B].h),i=s.search(/BAC ≥ 0\.15/),z=s.slice(i),k={n:/no relevant prior convictions\) ([^.]*?\(min\))/,1:/Second Offence ([^.]*?\(min\))/,2:/Subsequent Offence ([^.]*?for life)/}[x.hist||'n'];t=(k.exec(z)||[])[1]}
  if(!t){if(/^(e0[58]|d0|dui)/.test(id))fail('guide row not found',x);return}
  compared++;const m=/(\$[\d,]+(?: ?- ?\$[\d,]+)?)( \(max\))?/.exec(t),g=money(m[1]),w=/^Up to/.test(fine)?money(fine.replace('Up to','')):money(fine);
  if(g.join()!==w.join())fail('fine '+fine+' guide '+t,x);
  const q=/(\d+) months disqualification/.exec(t),e=/for life/.test(t)?'Permanent':q?'At least '+q[1]+' months':'No minimum';if(e!==dq)fail('disqualification '+dq+' guide '+t,x);
}
/* penalty units the guide states in words for the other offences: [entry, first min, first max, second min, second max, third max] */
const PU=(id,re)=>[...strip(BY[id].h).matchAll(re)].map(m=>m.slice(1).map(Number));
let paths=0;const READS=[0,1,19,20,49,50,59,60,69,70,79,80,89,90,109,110,129,130,149,150,220,410],seen={};
walk(D,{},x=>{paths++;const o=D.out(x);common(o,x);const id=x.what==='res'||x.what==='ref'?D.pickOff(x):'';if(id)seen[id]=1;
  if(x.what==='res'||(x.what==='ref'&&x.bac!=null))table(o,x);
  const b=x.bac,yes=(h)=>o.cards.some(c=>c&&c.h===h&&/^Yes/.test(c.yn||''));
  if(x.what==='res'&&id){
    const z=x.lim==='per'||x.lim==='veh';
    if(yes('Disqualification notice')!==(b>=80))fail('disqualification notice at '+b,x);
    if(yes('Infringement')!==((x.drug==='none')&&((b>=50&&b<80&&x.hist==='n')||(z&&b>0&&b<20))))fail('infringement',x);
    if(yes('Arrest')!==(b>=80||(b>=50&&x.drug!=='none')||x.drug==='ref'))fail('arrest',x);
  }
  if(x.what==='res'&&!id&&!(x.drug==='none'&&b<50&&!(b>0&&/per|veh/.test(x.lim||''))))fail('offence missed',x);
  if(x.what==='pre'&&x.ptest==='bre'){const go=/^Require/.test(o.hd[1]),want=b>=50||(b>0&&/per|veh/.test(x.lim||''));if(go!==want)fail('requirement on a preliminary reading',x)}
  if(x.what==='ref'&&x.rwhat==='ba'&&x.inj!=='warn'&&!(yes('Arrest')&&yes('Disqualification notice')))fail('refusal powers',x);
},READS);
const nd=paths;const miss=Object.keys(D.OFF).filter(k=>!seen[k]);if(miss.length)fail('offences no path reaches '+miss,{});
/* fines the guide gives in penalty units */
const T=(o,h)=>{const p=o.pen(0)[h];return p};
[['ba','ss-fail-to-comply-with-requirement-to-provide-sampl',/no less than (\d+) PU \(\$[\d,]+\) and no more than (\d+) ?PU/g],['pre','ss-offence-for-failing-to-provide-preliminary-breat',/No less than (\d+) PU \(\$[\d,]+\) or more than (\d+) ?PU/g],['as','ss-driving-whilst-drug-impaired',/Not less than (\d+) ?PU \(\$[\d,]+\), not more than (\d+) ?PU/g]].forEach(([k,id,re])=>{const g=PU(id,re),o=D.OFF[k],w=['n','1','2'].slice(0,g.length).map(h=>T(o,h));compared+=g.length;if(!g.length||g.some((q,i)=>q[0]!==w[i][0]||q[1]!==w[i][1]))fail('guide penalty units '+k+' '+JSON.stringify(g)+' '+JSON.stringify(w),{})});
/* readings typed by an officer */
[['0.085',85],['.085',85],['0.08',80],['085',85],['0,062',62],['0',0],['0.000',0],['.15',150],['0.2',null],['185',185],['8.5',null],['85',null],['abc',null],['',null],['1.2',null],['0.700',null]].forEach(([t,n])=>{if(FLOW.reading(t)!==n)fail('reading '+t+' gave '+FLOW.reading(t),{})});

/* ---- young offenders ---- */
paths=0;const L=Y.LIST;walk(Y,{},x=>{paths++;const o=Y.out(x);common(o,x);if(x.age==='u10')return;
  const row=n=>{const c=o.cards.find(c=>c&&c.h==='Your options');return (c.f.find(y=>y[0]===n)||[])[2]},it=L.find(l=>l.id===x.off),k=it?it.k:'n',s=k==='s1'||k==='s2';
  if(s&&(row('Caution')!=='No'||row('Juvenile justice team')!=='No'))fail('scheduled offence with a caution or JJT',x);
  if(k==='w'&&(row('Caution')!=='No'||(x.acc!=='no'&&row('Juvenile justice team')==='No')))fail('weapon offence',x);
  if(!s&&k!=='w'&&x.hist!=='many'&&row('Caution')!=='Preferred')fail('caution not preferred',x);
  if(row('Take no action')!=='Open')fail('no action missing',x);if(x.age==='10'&&!o.cards.some(c=>c&&c.h==='Under 14'))fail('capacity rule missing',x);
  if(x.age==='14'&&x.tkt==='inf'&&row('Infringement or CIR')==='Open')fail('infringement under 16',x);
});const ny=paths;
/* section numbers copied a second time from the official Schedules (07-w0-00), in their order */
const S1='cc125 cc134 cc144 cc186 cc288 cc290 cc293 cc295 cc304(2) cc305 cc317A(c) cc320(2) cc320(3) cc321(2) cc321(3) cc329(2) cc329(3) cc330(2) cc330(3) cc331B cc331C cc331D cc343 cc390B_5 cc398 cc449 cc451 cc451A cc454 cc511 mda6(1)(a) mda6(1)(c) mda7(1)(a) mda7(1)(b) mda33(1) mda33(2) mda33(3) rta49 rta60 rta60A rta61 rta62 rta62A rta63 rta64AB rta64AC rta64 rta64AA rta64A rta64B rta64C rta67 rta67AA rta67AB rta67AC rta67AD rta67A mar75BD(1) mar75BE(1) mar75BF mar75C(1) mar75CA(1) mar75CD(1) mar75D(1) mar75DA(1) mar75DB(1) mar75DC(1) mar75DD(1) mar75H(1) mar75HB(1) mar75HC(1) mar75HD(1) mar75HE(1) mar75HG(1) mar75HH(1) mar75HI(1)';
const S2='cc221E(1) cc221F(1) cc279 cc280 cc281 cc283 cc292 cc294 cc297 cc301 cc304(2) cc317 cc317A(a) cc317A(b) cc318 cc318B cc323 cc324 cc325 cc326 cc331B cc331C cc331D cc332 cc333 cc378(2) cc392 cc393 cc444 bf32 coc99(1) coc99(3) coc102 coc103 coc106 coc107(2) coc107(3) pro7 pro16 pro17 pro18 rta54 rta59 rta59A rta59BA(1) mar64A(2) mar75B(1) mar75B(2) mar75BA(1) mar75BA(2) mar75BB(1) mar75BB(3) mar75BC(1)';
[[Y.S1,S1],[Y.S2,S2]].forEach(([a,b])=>{const x=a.map(o=>(o[0]+o[1]).replace(' ','_')).join(' ');if(x!==b)fail('Schedule differs from the official list',x.split(' ').filter(q=>!b.split(' ').includes(q)))});
if(Y.S1.length!==76||Y.S2.length!==53)fail('Schedule length '+Y.S1.length+' '+Y.S2.length,{});
const sch=new Set(Y.S1.concat(Y.S2).map(o=>o[0]+o[1]));Y.NOT.concat(Y.WP).forEach(o=>{if(sch.has(o[0]+o[1]))fail('listed as not scheduled '+o,{})});
/* the guide's own list of common offences that cannot go to a JJT must all be found in the Schedules */
[['cc','444'],['cc','317'],['cc','297'],['cc','301'],['cc','318'],['cc','323'],['mda','6(1)(a)'],['mda','7(1)(a)'],['rta','49'],['rta','60'],['rta','61'],['rta','62'],['rta','63'],['rta','67'],['rta','62A'],['cc','318B'],['cc','392'],['cc','393'],['cc','332'],['cc','333'],['cc','378(2)']].forEach(q=>{if(!sch.has(q.join('')))fail('guide says no JJT for '+q,{})});

/* ---- CIR and ODIR ---- */
paths=0;walk(V,{},x=>{paths++;const o=V.out(x);common(o,x);const t=o.hd[1],h=x.hist||{},cir=/^You may give a CIR/.test(t),od=/^You may give an ODIR/.test(t),can=x.item==='can'||x.item==='imp';
  const wc=x.use==='yes'&&can&&x.age!=='u14'&&x.amt!=='gt'&&!Object.keys(h).length,wo=x.use==='yes'&&!can&&x.item!=='plt'&&x.age==='ad'&&x.amt!=='gt'&&!Object.keys(h).length;
  if(cir!==!!wc)fail('CIR '+t,x);if(od!==!!wo)fail('ODIR '+t,x);
});const nv=paths;
const drugT=strip(BY['ss-eligible-drug-quantities'].h);[['Heroin',/Heroin - ([\d.]+g)/],['Methylamphetamine',/Methamphetamine - ([\d.]+g)/],['Cocaine',/Cocaine - ([\d.]+g)/]].forEach(([n,re])=>{if(V.quarter(n).replace(' ','')!==re.exec(drugT)[1])fail('ODIR limit '+n,{})});
const pre=strip(BY['ss-presumption-of-sell-supply'].h);[['Amphetamine',/ Amphetamine - ([\d.]+)g/],['Cocaine',/Cocaine - ([\d.]+)g/],['Heroin',/Heroin - ([\d.]+)g/],['Methylamphetamine',/Methylamphetamine - ([\d.]+)g/],['Opium',/Opium - ([\d.]+)g/]].forEach(([n,re])=>{if(V.AMT.find(a=>a[0]===n)[1]!==+re.exec(pre)[1])fail('Schedule V '+n,{})});
/* the quick guide and the list page */
const I=new Proxy({},{get:()=>'<svg></svg>'}),H=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'),TT=i=>{if(!BY[i])fail('title '+i,{});return BY[i]?BY[i].t:''};
const g=D.guide(H,I,TT,()=>true),y=Y.lists(H,I,TT,()=>true,'');for(const m of (g+y).matchAll(/href="#([^"]+)"/g))if(!ids.has(m[1]))fail('guide link '+m[1],{});if(/undefined|NaN|\{|\}/.test((g+y).replace(/<[^>]+>/g,'')))fail('guide text',{});
console.log('drink paths',nd,'young paths',ny,'CIR/ODIR paths',nv,'penalties compared with the guide',compared,'failures',bad,'sections cited',refs.size);
if(process.argv[2]==='refs')console.log([...refs].sort().join('\n'));process.exit(bad?1:0);
