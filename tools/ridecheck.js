/* Walks every path through E-scooters & e-bikes. Checks amounts against the penalties in the Regulations, every guide link, and the rules that must always hold.
   PU: modified penalties read from the official text on 28 December 2026 (1 PU = $50, s.7 RT (Admin) Act). */
const fs=require('fs'),path=require('path'),root=[path.join(__dirname,'..'),path.join(__dirname,'..','app')].find(d=>fs.existsSync(path.join(d,'js/ride.js')));
const R=require(path.join(root,'js/ride.js')),G=JSON.parse(fs.readFileSync(path.join(root,'data/guide.json'))),ids=new Set(G.entries.map(e=>e.id).concat(['drive']));
const PU={'r.15(2) RTC':2,'r.15(3) RTC':2,'r.40(1) RTC':6,'r.206(1) RTC':[1,10],'r.206(3) RTC':1,'r.208 RTC':1,'r.209A(2) RTC':1,'r.209B(2) RTC':1,'r.210(1) RTC':2,'r.210A(a) RTC':2,'r.210A(b) RTC':2,'r.210B(1) RTC':[2,10],'r.211(1) RTC':1,'r.211(2) RTC':1,'r.212(1) RTC':1,'r.212(5) RTC':1,'r.213 RTC':1,'r.216(2) RTC':1,'r.216(3) RTC':1,'r.216(4) RTC':1,'r.218(1) RTC':1,'r.218A RTC':1,'r.219(2) RTC':1,'r.220(1) RTC':2,'r.221 RTC':2,'r.222(2) RTC':1,'r.223B(2) RTC':1,'r.224(1) RTC':2,'r.224(2) RTC':2,'r.224(2A) RTC':1,'r.224(3) RTC':1,'r.224(4) RTC':2,'r.228(1) RTC':1,'r.228(2) RTC':1,'r.229(a) RTC':2,'r.229(b) RTC':2,'r.229A RTC':2,'r.244(2) RTC':11,'r.253(1) RTC':2,'r.264(1) RTC':6,'r.265(2) RTC':10,'r.265(2A) RTC':20,'s.4(2) RT (Vehicles) Act':5,'s.44 RT (Admin) Act':12,'s.55 RTA':10,'s.62 RTA':6};
let bad=0,n=0;const refs=new Set(),kinds={},out={},fail=(m,x)=>{if(bad++<12)console.log('FAIL',m,JSON.stringify(x))};
const amount=(y,x)=>{const m=/^\$(\d{1,3}(?:,\d{3})*)/.exec(y[2]);if(!m)return;const d=+m[1].replace(/,/g,''),p=[].concat(PU[y[1]]||[]);if(!p.some(v=>v*50===d))fail('amount '+y,x)};
function leaf(x){
  n++;const k=R.kind(x),o=R.off(x),z=R.seize(x),w=R.warn(x),t=R.todo(x),y=R.why(x),s=x.seen,road=x.where!=='park',names=o.map(q=>q[0]).join('|');
  kinds[k]=(kinds[k]||0)+1;out[z[0]]=(out[z[0]]||0)+1;
  o.forEach(q=>{refs.add(q[1]);amount(q,x)});
  const text=[].concat(z[1],w,y,...t.map(g=>g[2]));text.forEach(l=>{if(typeof l!=='string'||!l.trim()||/undefined|\bnull\b|NaN|—/.test(l))fail('text '+l,x);for(const m of l.matchAll(/\{([^}]+)\}/g))refs.add(m[1])});
  [].concat(z[2],...t.map(g=>g[3])).filter(Boolean).forEach(l=>{if(!ids.has(l))fail('link '+l,x)});
  if(new Set(o.map(q=>q.join())).size!==o.length)fail('offence listed twice',x);
  /* rules that must always hold */
  if(k!=='mv'&&/Authority|Unlicensed|on a path$/.test(names.replace(/[^|]*side by side on a path|[^|]*left on a path|[^|]*way on a path|[^|]*pedestrian/g,'')))fail('licence offence on a legal device',x);
  if(k==='mv'&&road&&!/Unlicensed vehicle/.test(names))fail('unlicensed vehicle missing',x);
  if(k==='papc'&&/s\.(49|60|61|62|63)/.test(o.map(q=>q[1]).join()))fail('motor vehicle offence on an e-bike',x);
  if(!road&&o.some(q=>/RTC$/.test(q[1])||/s\.49|s\.4\(2\)/.test(q[1])))fail('road-only offence off road',x);
  const must=(s.reck&&k!=='papc')||(k==='mv'&&road&&x.lic==='lost'),may=!must&&k==='mv'&&road&&R.cycle(x);
  if(z[0]!==(must?'must':may?'may':'no'))fail('seizure '+z[0],x);
  if(x.age==='u16'&&!t.some(g=>g[2].some(l=>/Do not issue an infringement to a person under 16/.test(l))))fail('under 16 infringement rule missing',x);
  if(x.age==='ad'&&t.some(g=>g[0]==='Young rider'))fail('young rider steps for an adult',x);
}
function walk(x){
  const q=R.next(x);if(!q)return leaf(x);
  const o=R.ask(q,x)[1];
  if(R.TICK[q]){const sets=[{},...o.map(t=>({[t[0]]:true}))];if(q==='seen'){sets.push(Object.fromEntries(o.map(t=>[t[0],true])));for(const a of ['ad','care','reck','stop','crash'])for(const b of o)if(b[0]!==a)sets.push({[a]:true,[b[0]]:true});}else sets.push(Object.fromEntries(o.map(t=>[t[0],true])));sets.forEach(v=>walk({...x,[q]:v}));}
  else o.forEach(v=>walk({...x,[q]:v[0]}));
}
walk({});R.fines.forEach(y=>{refs.add(y[1]);amount(y,{guide:1});if(!PU[y[1]])fail('no source for '+y,{})});
console.log('paths',n,'failures',bad,'devices',JSON.stringify(kinds),'seizure',JSON.stringify(out));
if(process.argv[2]==='refs')console.log([...refs].sort().join('\n'));
process.exit(bad?1:0);
