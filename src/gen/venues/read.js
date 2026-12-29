// What stands round a field, out of the laser survey: banks of seats (front and back rows, how steeply they rise), roofs over them and the
// solid masses between and behind. Read section by section, then joined round the field, so a bank is one piece that may swell, dip or stop.
import {inside} from '../buildings/poly.js';
import {along,curveOf} from './curve.js';

const BIN=1.5,DEEP=126,BINS=Math.ceil((DEEP+3)/BIN),AT=j=>(j+.5)*BIN-3,KEYS=['d0','y0','ym','d1','y1'];
const pick=(l,q=.5)=>l.length?l.sort((a,b)=>a-b)[Math.min(l.length-1,Math.floor(l.length*q))]:NaN;
const mix=(a,b,t=.5)=>a+(b-a)*t;

/**
 * -> {curve,level (absolute height of the field, null unseen),strips,ends:[how far out the outlines reach by section],outer:[ground behind]}.
 * plate: {x,z,bx,bz} home and the way into the field, for a ballpark nobody surveyed.
 * strip: {kind:'seat'|'roof'|'mass',under,from,loop,list:[{d0,y0,ym,d1,y1}]}, heights over the field, one entry a section.
 */
export function readVenue(v,cells,plate=null) {
  const c=curveOf(v.field),n=c.n,on=(x,z)=>v.stands.some(b=>x>b.box[0] && x<b.box[2] && z>b.box[1] && z<b.box[3] && inside(x,z,b.outer) && !b.holes.some(h=>inside(x,z,h)));
  const spot=(k,t,d)=>{const a=along(c,k,d),b=along(c,k+1,d);return [mix(a[0],b[0],t),mix(a[1],b[1],t)];};
  const cover=c.rays.map((_,k)=>Array.from({length:BINS},(_,j)=>[.2,.5,.8].filter(t=>on(...spot(k,t,AT(j)))).length>1));
  const seen=cells && sections(c,cells),y0=seen?.level ?? 0,spans=[],ends=[],outer=[];
  for (let k=0;k<n;k++) {
    const m=cover[k],h=seen?.top[k];
    let first=m.indexOf(true),end=first;
    if (first>=0) for (let j=first,gap=0;j<BINS;j++) {if (m[j]) {end=j;gap=0;} else if (++gap>4) break;}
    if (first>=0 && AT(first)>48) first=-1;
    // Seats run on in front of what was drawn, down to the field.
    if (first>0 && h) while (first>1 && h[first-1]>y0+.7 && h[first-1]<h[first]+.4) first--;
    spans.push(first<0?null:[first,end]);
    ends.push(first<0?null:AT(end)+BIN/2);
    outer.push(first<0 || !seen?NaN:pick(seen.low[k].slice(end+2,end+12).filter(y=>y===y),.4)-y0);
  }
  // An outline that runs far back over a few sections only holds a house behind the seats there, not a stand twice as high as those beside it.
  const held=ends.map((e,k)=>e===null?null:Math.min(e,pick(Array.from({length:9},(_,i)=>ends[(k+i-4+n)%n]).filter(q=>q!==null))+1.5));
  if (!seen) return {curve:c,level:null,ends,outer,strips:pressed(strips(spans.flatMap((s,k)=>s?guess(AT(s[0]),held[k],v.stands,k,spot):[]),n),v,n,k=>spot(k,.5,0),ends,plate && c.locate(plate.x-plate.bx*9,plate.z-plate.bz*9)?.k)};
  // Each section is read with the two beside it, which takes single odd returns out and keeps corners.
  const h=spans.map((s,k)=>{
    if (!s) return null;
    const own=filled(seen.top[k].slice(0,s[1]+1),y0),l=spans[(k+n-1)%n] && seen.top[(k+n-1)%n],r=spans[(k+1)%n] && seen.top[(k+1)%n];
    return own.map((y,j)=>{const three=[y,(l?.[j] ?? NaN)-y0,(r?.[j] ?? NaN)-y0].filter(q=>q===q);return three.length===3?pick(three):y;});
  });
  // Under a roof the survey sees no seats: high right behind the field's edge.
  const hid=spans.map((s,k)=>{
    if (!s || AT(s[0])>13) return false;
    const a=h[k].findIndex((y,j)=>j>=s[0] && y>6.5);
    if (a<0 || AT(a)>=13) return false;
    // Rows that begin high, over a passage or another stand, climb on step by step; a roof does not.
    const up=h[k].slice(a,s[1]+1).filter(y=>y===y),m=Math.min(up.length-1,16);
    if (m>6 && up[m]-up[0]>m*BIN*.25 && up.slice(1,m+1).every((y,j)=>y-up[j]<3.4) && up.slice(1,m+1).filter((y,j)=>y-up[j]>-.4 && y-up[j]<1.9).length>=m*.85) return false;
    return !(a>s[0] && h[k][a-1]>1.4 && h[k][a]-h[k][a-1]<1.8);
  });
  // One sheet carries on over the sections beside it, also where it swings away from the field: as high, as level, and nothing before it.
  const sheet=k=>{const s=spans[k],a=s?h[k].findIndex((y,j)=>j>=s[0] && y>6.5):-1;if (a<0 || a>s[0] && h[k].slice(s[0],a-1).some(y=>y>4.6)) return null;let e=a;while (e<s[1] && h[k][e+1]>h[k][a]*.55) e++;const l=h[k].slice(a+1,e+1);return e-a>3 && pick(l,.9)-pick(l,.1)<2.4?pick(l):null;};
  for (const turn of [1,-1]) for (let i=0;i<2*n;i++) {const k=((turn*i)%n+n)%n,o=(k-turn+n)%n;if (!hid[k] && hid[o]) {const y=sheet(k),q=sheet(o);if (y!==null && q!==null && Math.abs(y-q)<1.5) hid[k]=true;}}
  const covered=hid.map((q,k)=>[hid[(k+n-1)%n],q,hid[(k+1)%n]].filter(Boolean).length>1 && Boolean(spans[k])),list=[];
  for (let k=0;k<n;k++) if (spans[k]) list.push(...covered[k]?roofed(h[k],...spans[k],k):seats(h[k],...spans[k],k));
  const banks=strips(list,n);
  return {curve:c,level:y0,ends,outer,strips:[...banks,...masses(h,spans,covered,banks,n)],towers:towers(cells,c,on,y0,v.others ?? [],ends)};
}

/** Round ramps beside a big bowl: a high ring about an open middle, off the outlines. {x,z,r,y} */
function towers(g,c,on,y0,others,ends) {
  const {cols,rows,step}=g,found=[],Y=(x,z,l=g.top)=>{const i=Math.floor((x-g.x0)/step),j=Math.floor((z-g.z0)/step);return i<0 || j<0 || i>=cols || j>=rows?NaN:l[j*cols+i]-y0;},N=16,dir=Array.from({length:N},(_,i)=>[Math.cos(i/N*Math.PI*2),Math.sin(i/N*Math.PI*2)]);
  let q;
  for (let j=2;j<rows-2;j+=2) for (let i=2;i<cols-2;i+=2) {
    const x=g.x0+(i+.5)*step,z=g.z0+(j+.5)*step,mid=Y(x,z,g.low);
    if (on(x,z) || !((q=c.locate(x,z))?.d>30) || q.d>(ends[q.k] ?? 0)+26) continue;
    for (const r of [13,15]) {
      const ring=dir.map(([a,b])=>Y(x+a*r*.72,z+b*r*.72)),high=ring.filter(y=>y>9);
      if (high.length<11 || ring.filter(y=>y<=9).length>2) continue;
      const y=pick(high),level=high.filter(q=>Math.abs(q-y)<4).length,hole=dir.filter((_,i)=>i%4===0).map(([a,b])=>Y(x+a*r*.16,z+b*r*.16,g.low)).concat(mid).filter(q=>q===q),out=dir.map(([a,b])=>Y(x+a*r*1.3,z+b*r*1.3,g.low)).filter(q=>q<y-8.5).length;
      // Low in the middle and low outside: neither a tree nor a block. The side at the bowl is as high as the ring or higher.
      if (level<high.length*.86 || hole.length && pick(hole)>y-8.5 || out<6) continue;
      // Not a corner of the block across the street.
      if (others.some(b=>[[x,z],...dir.map(([a,b])=>[x+a*r*.72,z+b*r*.72])].filter(p=>p[0]>b.box[0] && p[0]<b.box[2] && p[1]>b.box[1] && p[1]<b.box[3] && inside(...p,b.outer)).length>5) && !others.some(b=>Math.abs((b.box[0]+b.box[2])/2-x)<5 && Math.abs((b.box[1]+b.box[3])/2-z)<5 && b.box[2]-b.box[0]<r*2.6)) continue;
      found.push({x,z,r,y,even:Math.max(...high)-Math.min(...high)<6,score:level+out*.5+(hole.length?3:0)});
    }
  }
  const best=[];
  // A ramp fits from more than one middle close by, and evenly from one at least; the well of a building does not.
  const sure=t=>{const l=found.filter(q=>Math.hypot(q.x-t.x,q.z-t.z)<7);return l.length>1 && l.some(q=>q.even);};
  for (const t of found.sort((a,b)=>b.score-a.score)) if (sure(t) && !best.some(q=>Math.hypot(q.x-t.x,q.z-t.z)<q.r+t.r)) {
    // Those that fit as well about the same middle are averaged.
    const like=found.filter(q=>q.r===t.r && q.score>t.score-1 && Math.hypot(q.x-t.x,q.z-t.z)<6),m=k=>like.reduce((s,q)=>s+q[k],0)/like.length;
    best.push({x:m('x'),z:m('z'),r:t.r,y:t.y});
  }
  return best.slice(0,8);
}
function sections(c,g) {
  const grid=()=>Array.from({length:c.n},()=>Array.from({length:BINS},()=>[])),top=grid(),low=grid(),field=[];
  for (let j=0;j<g.rows;j++) for (let i=0;i<g.cols;i++) {
    const o=j*g.cols+i,y=g.top[o];
    if (y!==y) continue;
    const q=c.locate(g.x0+(i+.5)*g.step,g.z0+(j+.5)*g.step);
    if (!q) continue;
    if (q.d<-8) field.push(g.low[o]);
    const b=Math.floor((q.d+3)/BIN);
    if (b<0 || b>=BINS) continue;
    top[q.k][b].push(y);low[q.k][b].push(g.low[o]);
  }
  return field.length<60?null:{level:pick(field),top:top.map(s=>s.map(l=>pick(l))),low:low.map(s=>s.map(l=>pick(l,.3)))};
}
/** Holes closed: what no pulse came back from lies between what stands either side of it. */
function filled(h,y0) {
  const out=h.map(y=>y-y0);
  for (let j=0;j<out.length;j++) if (out[j]!==out[j]) {
    let e=j;
    while (e<out.length && out[e]!==out[e]) e++;
    const a=out[j-1],b=out[e];
    if (e-j<=9) for (let q=j;q<e;q++) out[q]=a===undefined?b:b===undefined?a:Math.abs(b-a)<3?mix(a,b,(q-j+1)/(e-j+1)):Math.max(a,b);
    j=e;
  }
  return out;
}

/** The banks of seats in one section: heights that keep on rising. */
function seats(h,first,end,k) {
  const out=[],s=j=>h[j+1]-h[j];
  for (let j=first;j<end;j++) {
    let e=j,flat=0,last=j;
    for (;e<end;e++) {
      const r=s(e)/BIN;
      if (r!==r || r>1.25 || r<-.3) break;
      if (r<.13) {if (++flat>2) break;} else {flat=0;last=e+1;}
    }
    if (last-j<3 || h[last]-h[j]<1.2 || h[last]-h[j]<(last-j)*BIN*.19) continue;
    let b=j;
    while (b<last-3 && s(b)/BIN<.1) b++;
    const m=(b+last)/2;
    out.push({k,kind:'seat',d0:AT(b)-BIN/2,y0:h[b],ym:(h[Math.floor(m)]+h[Math.ceil(m)])/2,d1:AT(last)+BIN/2,y1:h[last]+s(last-1)*.5});
    j=last;
  }
  return out;
}
/** A roof over the seats, and under it the rake that puts the back row a little below it. */
function roofed(h,first,end,k) {
  let a=first,e;
  while (a<end && !(h[a]>6.5)) a++;
  for (e=a;e<end && h[e+1]>h[a]*.55;) e++;
  const d0=AT(a)-BIN/2,d1=AT(e)+BIN/2,y=(p,q)=>pick(h.slice(p,q+1)),y0=y(a,Math.min(e,a+3)),y1=y(Math.max(a,e-3),e),ym=y(Math.max(a,((a+e)>>1)-1),Math.min(e,((a+e)>>1)+1)),front=Math.max(1.5,Math.min(d0,Math.max(6,AT(first))));
  if (d1-d0<6) return [];
  const D=d1-front-3,rise=Math.min(D*.52,Math.min(y1,ym)-4.5);
  return [{k,kind:'roof',d0,y0,ym,d1,y1},...D>4 && rise>1.5?[{k,kind:'seat',under:true,d0:front,y0:1.2,ym:1.2+rise*.42,d1:front+D,y1:1.2+rise}]:[]];
}
/** Nothing was surveyed: the depth of the outline tells the kind. A deep one has two decks. */
function guess(d0,d1,stands,k,spot) {
  const b=stands.find(b=>inside(...spot(k,.5,(d0+d1)/2),b.outer)),D=d1-d0,q=(d0,y0,d1,y1)=>({k,kind:'seat',d0,y0,ym:mix(y0,y1,.46),d1,y1});
  if (D<5) return [];
  // Bleachers rise less steeply than a stand that holds rooms, and no higher than the map has them.
  if (D<15 && !(b?.height>9)) return [q(d0,1,d1,Math.max(2.2,Math.min(b?.height>2.4?b.height-.6:99,1+D*.37)))];
  const H=Math.min(b?.height>9?b.height:60,D*(D<40?.5:.56)+1.3),back=D>24?4:0,m=d0+D*.44,low=1.3+D*.44*.36;
  return D<44?[q(d0,1.3,d1-back,H)]:[q(d0,1.3,m,low),q(m+1,low+4.4,d1-back,Math.max(H,low+9))];
}

/** A big ground nobody surveyed still has its press box and suites: on the back rows of the deeper long side; in a ballpark behind home. */
function pressed(list,v,n,front,ends,home) {
  if (v.open || /racing|rodeo/.test(v.sport)) return list;
  const back=new Map(),[cx,cz]=v.mid,far=Array.from({length:n},(_,k)=>front(k)),park=/base|soft/.test(v.sport),behind=park && home!==undefined && home!==null,turn=far.reduce((t,[x,z])=>{const a=Math.atan2(z-cz,x-cx),r=(x-cx)**2+(z-cz)**2;return [t[0]+r*Math.cos(a*2),t[1]+r*Math.sin(a*2)];},[0,0]),long=Math.atan2(turn[1],turn[0])/2,N=5;
  for (const s of list) if (s.kind==='seat') s.list.forEach((q,i)=>{const k=(s.from+i)%n,o=back.get(k);back.set(k,{d0:Math.min(q.d0,o?.d0 ?? 1e3),d1:Math.max(q.d1,o?.d1 ?? 0),y1:Math.max(q.y1,o?.y1 ?? 0)});});
  let best=null;
  for (let k=0;k<n;k++) {
    const l=Array.from({length:N},(_,i)=>back.get((k+i)%n)),[x,z]=far[(k+(N>>1))%n],off=behind?Math.min((k+(N>>1)-home+2*n)%n,(home-k-(N>>1)+2*n)%n):0,aside=park?1:Math.abs(Math.sin(Math.atan2(z-cz,x-cx)-long));
    if (l.some(q=>!q || q.d1-q.d0<(behind?12:30)) || aside<.8 || off>3) continue;
    const D=l.map((q,i)=>park?Math.max(q.d1,ends[(k+i)%n] ?? 0):q.d1),deep=(l.reduce((t,q,i)=>t+D[i]-q.d0,0)-Math.abs(D[0]-D[N-1]))*aside**6-off*200;
    if (!best || deep>best.deep) best={k,l,D,deep};
  }
  if (!best) return list;
  // In a ballpark it fills what the outline has behind the seats.
  const d=Math.min(...best.l.map(q=>q.d1)),top=pick(best.l.map(q=>q.y1))+6;
  return [...list,{kind:'mass',house:park,under:false,from:best.k,loop:false,list:best.D.map(e=>({d0:d-4,y0:top,ym:top,d1:park?Math.max(d+4,Math.min(e,d+16)):d+4,y1:top}))}];
}

/** Pieces of neighbouring sections joined where they carry on into one another. */
function strips(list,n) {
  const by=Array.from({length:n},()=>[]),out=[],Y=(q,d)=>mix(q.y0,q.y1,(d-q.d0)/(q.d1-q.d0));
  for (const q of list) by[q.k].push(q);
  const cost=(a,b,far)=>{
    const d0=Math.max(a.d0,b.d0),d1=Math.min(a.d1,b.d1);
    if (a.kind!==b.kind || d1-d0<Math.min(a.d1-a.d0,b.d1-b.d0)*.45) return Infinity;
    // The same rake may stop at different rows; what counts is that they lie in one plane where both are.
    const front=Math.abs(a.d0-b.d0),off=Math.max(Math.abs(Y(a,d0)-Y(b,d0)),Math.abs(Y(a,d1)-Y(b,d1)));
    return front>9*far || off>3.4*far?Infinity:front*.5+off*2+Math.abs(a.d1-b.d1)*.2;
  };
  for (const step of [1,2,3]) for (let k=0;k<n;k++) {
    const pairs=[];
    for (const a of by[k]) if (!a.next) for (const b of by[(k+step)%n]) if (!b.prev && a!==b) {const c=cost(a,b,step>1?1.4:1);if (c<Infinity) pairs.push([c,a,b]);}
    for (const [,a,b] of pairs.sort((p,q)=>p[0]-q[0])) if (!a.next && !b.prev) {
      // A section whose own reading failed is like those beside it.
      let last=a;
      for (let s=1;s<step;s++) {const q={kind:a.kind,k:(k+s)%n,under:a.under};for (const key of KEYS) q[key]=mix(a[key],b[key],s/step);last.next=q;q.prev=last;last=q;}
      last.next=b;b.prev=last;
    }
  }
  const done=new Set();
  for (const q of list) if (!done.has(q)) {
    let a=q;
    while (a.prev && a.prev!==q) a=a.prev;
    const run=[];
    for (let p=a;p && !done.has(p) && run.length<n;p=p.next) {done.add(p);run.push(p);}
    const loop=run.length===n && Boolean(a.prev);
    if (run.length>1) out.push({kind:q.kind,under:Boolean(q.under),from:run[0].k,loop,list:smooth(run,loop)});
  }
  return out;
}
/** A bank is built to one drawing: single sections that stray are brought back. */
function smooth(run,loop) {
  const n=run.length,at=(i,l)=>loop?l[(i+n)%n]:l[Math.max(0,Math.min(n-1,i))],out=run.map(()=>({}));
  for (const key of KEYS) {
    const raw=run.map(q=>q[key]),m=raw.map((_,i)=>pick([-2,-1,0,1,2].map(o=>at(i+o,raw))));
    out.forEach((q,i)=>{q[key]=(at(i-1,m)+2*m[i]+at(i+1,m))/4;});
  }
  return out;
}

/** What is left over is level: press boxes, suites, decks behind, whole buildings. Grown over the sections as one flat roof each. */
function masses(h,spans,covered,banks,n) {
  const free=spans.map((s,k)=>s && !covered[k]?h[k].map((y,j)=>j>=s[0] && y>2.2):null),out=[];
  for (const b of banks) b.list.forEach((q,i)=>{const f=free[(b.from+i)%n];if (f) for (let j=0;j<f.length;j++) if (AT(j)>q.d0 && AT(j)<q.d1-BIN*.4) f[j]=false;});
  for (let k0=0;k0<n;k0++) for (let j0=0;j0<(free[k0]?.length ?? 0);j0++) if (free[k0][j0]) {
    const y=h[k0][j0],cells=[],todo=[[k0,j0]];
    free[k0][j0]=false;
    while (todo.length) {
      const [k,j]=todo.pop();
      cells.push([k,j]);
      for (const [p,q] of [[k,j-1],[k,j+1],[(k+1)%n,j],[(k+n-1)%n,j]]) if (free[p]?.[q] && Math.abs(h[p][q]-h[k][j])<1.5 && Math.abs(h[p][q]-y)<2.6) {free[p][q]=false;todo.push([p,q]);}
    }
    if (cells.length<4) continue;
    const by=new Map();
    for (const [k,j] of cells) by.set(k,[Math.min(by.get(k)?.[0] ?? j,j),Math.max(by.get(k)?.[1] ?? j,j)]);
    const top=pick(cells.map(([k,j])=>h[k][j])),keys=[...by.keys()].sort((a,b)=>a-b),start=keys.length===n?0:keys.find(k=>!by.has((k+n-1)%n)),run=[];
    for (let k=start;run.length<n && by.has(k%n);k++) run.push(by.get(k%n));
    const side=(i,s)=>pick([run[Math.max(0,i-1)][s],run[i][s],run[Math.min(run.length-1,i+1)][s]]);
    out.push({kind:'mass',under:false,from:start,loop:run.length===n,cells:cells.length,list:run.map((_,i)=>({d0:AT(side(i,0))-BIN/2,y0:top,ym:top,d1:AT(side(i,1))+BIN/2,y1:top}))});
  }
  return out;
}
/** What a strip measures at ray k (between section k-1 and k), or null beyond its ends. */
export function atRay(s,k,n) {
  const i=((k-s.from)%n+n)%n,m=s.list.length,a=s.list[s.loop?(i+m-1)%m:i-1],b=s.list[s.loop?i%m:i];
  if (!s.loop && i>m || !a && !b) return null;
  return Object.fromEntries(KEYS.map(key=>[key,a && b?(a[key]+b[key])/2:(a ?? b)[key]]));
}
