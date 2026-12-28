/* Checks the Search warrant checklist: every link, section reference, key, quote and blank, both types of entry, the counts, and the points the Act decides. */
const fs=require('fs'),path=require('path'),root=[path.join(__dirname,'..'),path.join(__dirname,'..','app')].find(d=>fs.existsSync(path.join(d,'js/warrant.js')));
const W=require(path.join(root,'js/warrant.js')),G=JSON.parse(fs.readFileSync(path.join(root,'data/guide.json'))),ids=new Set(G.entries.map(e=>e.id));
let bad=0;const fail=(m,x)=>{bad++;console.log('FAIL',m,x===undefined?'':JSON.stringify(x))},keys=new Set(),refs=new Set();let steps=0,said=0,texts=[];
W.ST.forEach((s,i)=>{
  if(!s.t)fail('no title',i);(s.l||[]).forEach(l=>{if(!ids.has(l))fail('link '+l,s.t)});if(new Set(s.l||[]).size!==(s.l||[]).length)fail('link twice',s.t);
  s.s.forEach(x=>{
    if(!x.length){if(!x.h||(x.only&&!/^[kf]$/.test(x.only)))fail('heading',x);texts.push(x.h);return}
    steps++;if(keys.has(x[0]))fail('key used twice',x[0]);keys.add(x[0]);if(!x[1])fail('empty step',x);if(x[3]&&!/^[kf]$/.test(x[3]))fail('way',x);if(x[3]&&!s.way)fail('way without a switch',x);texts.push(x[1],x[2]||'x');
    if(/^“/.test(x[1])){said++;if(!/”$/.test(x[1])||(x[1].match(/“/g).length!==1)||x[1].match(/”/g).length!==1)fail('quote marks',x[1])}else if(/[“”<\[]/.test(x[1]))fail('blank or quote outside spoken words',x[1]);
  });
  (s.n||[]).forEach(n=>{if(!n.h||!n.u.length)fail('note',n);texts.push(n.h,...n.u)});
  for(const way of ['k','f']){
    const w={way,at:i,t:{}},a=W.steps(i,way),d=W.done(i,w);if(d[0]!==0||d[1]<1||d[1]>a.length)fail('count '+way,[s.t,d]);
    a.forEach(x=>w.t[x[0]]=1);const e=W.done(i,w);if(e[0]!==a.length||e[1]!==a.length)fail('count when all ticked '+way,[s.t,e]);
  }
});
texts.forEach(t=>{if(/undefined|null|NaN|—| - |'/.test(t)||t!==t.trim())fail('text',t);for(const m of t.matchAll(/\{([^}]+)\}/g)){refs.add(m[1]);if(!/^s\.\d+[A-Z]*(\(\w+\))*(, (\(\w+\)|\d+[A-Z]*(\(\w+\))*))* (CIA|MDA)$/.test(m[1]))fail('section format',m[1])}if(t.replace(/\{[^}]+\}/g,'').match(/[{}]/))fail('brace',t);for(const m of t.matchAll(/<([^>]+)>/g))if(!/^[TD]$/.test(m[1]))fail('marker',t)});
/* the points the Act decides */
const all=texts.join('\n'),must=[[/judicial officer.*\{s\.31\(6\) CIA\}/,'copy without the name'],[/Keep recording, if it is reasonably practicable/,'keep recording'],[/\{s\.45\(2\) CIA\}/,'s.45(2)'],[/reasonably suspect a strip search is necessary\. \{s\.72\(2\) CIA\}/,'strip search'],[/within 14 days of the charge.*\{s\.117\(1\) CIA\}/,'14 days'],[/execution details[\s\S]*\{s\.45\(3\) CIA\}/,'s.45(3)'],[/Do not question them.*\{s\.70\(3\)\(f\) CIA\}/,'no questions'],[/sergeant or above who is not involved.*not search it\. \{s\.44\(2\)\(a\), \(3\) CIA\}/,'nearby place']];
must.forEach(([r,n])=>{if(!r.test(all))fail('missing: '+n)});if(/written request/i.test(all))fail('written request is not in the Act');
/* the clock and the 12 hour limit */
const d=new Date(2026,11,5,7,4);if(W.clock(d)!=='07:04'||W.day(d)!=='5 December 2026')fail('clock',[W.clock(d),W.day(d)]);
const now=1e12,w={at:3,way:'f',t:{a:1},d:now-W.KEEP+1000};if(W.fresh(w,now)!==w)fail('kept too short');if(W.fresh({...w,d:now-W.KEEP-1},now).at!==0)fail('kept too long');if(W.fresh(undefined,now).way!=='k')fail('first open');
console.log('stages',W.ST.length,'steps',steps,'to say',said,'sections',refs.size,'failures',bad);process.exitCode=bad?1:0;
