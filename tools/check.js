const fs=require('fs'),S=require('../js/search.js'),G=JSON.parse(fs.readFileSync('data/guide.json'));
const ids=new Set(G.entries.map(e=>e.id).concat(G.chapters.map(c=>c.id)));
const js=fs.readFileSync('js/app.js','utf8'); let bad=0;
for(const m of js.matchAll(/["#](ss?-[a-z0-9-]+)["']/g)) if(!ids.has(m[1])){bad++;console.log('missing id',m[1]);}
for(const e of G.entries){ for(const m of (e.h+JSON.stringify(e.o||'')).matchAll(/href=\\?"#([^"\\]+)/g)) if(!ids.has(m[1])) {bad++;console.log('bad link',e.id,m[1]);} for(const l of (e.o&&e.o.l)||[]) if(!ids.has(l)){bad++;console.log('bad l',l);} }
const rows=new Set([...js.matchAll(/"=([a-z]+\d)"/g)].map(m=>m[1])); for(const k in G.drive) if(!rows.has(k)) console.log('unreachable row',k); for(const r of rows) if(!G.drive[r]) console.log('bad row',r);
console.log('links bad:',bad,'licence outcomes reachable:',rows.size,'/',Object.keys(G.drive).length);
S.build(G.entries,G.chapters);
const Q=process.argv.slice(2);
const T=Date.now();
for(const q of Q.length?Q:['caution','s.68 CIA','section 128','s 378 cc','r.265','703','swab','dv','breach vro','drink driving','meth','trespass','steal','burglary','disqualified driver','phone','escooter','defect','move on','strip search','police order duration','protected forensic area','fail to stop','loud party','common assault','knife','nangs','bail','fake id','s49','reckless','crash','mental health','s.61(2a) roa','handcuffs','tresspass','restraining order breach penalty','child in car','pfa','obstruct']){
  const r=S.run(q); console.log(q.padEnd(34),String(r.list.length).padStart(3)+(r.loose?'~':' '),r.list.slice(0,4).map(x=>G.entries[x.i].t+(G.entries[x.i].r?' ['+G.entries[x.i].r+']':'')).join(' | ').slice(0,230));
}
console.log('ms',Date.now()-T);
