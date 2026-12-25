// A thing taken apart the way it was made, once for each kind: every member by its own matter. Hollow things come apart in
// panels and boards that have a back and an edge, solid stone and concrete in lumps with a broken face where they parted,
// posts and rails across their length. Pieces keep the thing's own frame, so that each starts where it stood. Pure.
import {boxOf,islands} from '../../world/support.js';
import {measure} from './panels.js';
import {rng} from '../../core/rng.js';

// size: metres a broken piece is long, about. skin: how thick the shell of a hollow thing is. kg: a square metre of that shell
// weighs (of stone and concrete: a cubic metre). hold: the blow it takes to part a piece from the rest. raw: a fresh break. back: the inside.
export const BREAK={
  wood:{size:.95,skin:.022,kg:14,hold:15,raw:[.45,.33,.19],back:[.3,.225,.145],ribs:true},
  sheet:{size:1.15,skin:.012,kg:15,hold:24,raw:[.27,.28,.29],back:[.25,.26,.265]},
  steel:{size:1.9,skin:.014,kg:46,hold:62,raw:[.23,.235,.24],back:[.2,.2,.205]},
  plastic:{size:.6,skin:.012,kg:9,hold:17,raw:[.42,.42,.43],back:[.3,.3,.31]},
  concrete:{size:.62,skin:.14,kg:2400,hold:74,raw:[.37,.36,.34],back:[.33,.32,.3],solid:true},
  brick:{size:.5,skin:.1,kg:1900,hold:52,raw:[.33,.17,.12],back:[.4,.38,.34],solid:true},
  stone:{size:.6,skin:.14,kg:2600,hold:112,raw:[.36,.35,.33],back:[.3,.29,.28],solid:true},
  glass:{size:.35,skin:.008,kg:15,hold:6,raw:[.3,.4,.4],back:[.24,.32,.33]},
  net:{size:1.4,skin:.006,kg:2,hold:12,raw:[.2,.2,.2],back:[.2,.2,.2]},
  cloth:{size:1.2,skin:.004,kg:1,hold:9,raw:[.3,.3,.3],back:[.3,.3,.3]},
  rubber:{size:.6,skin:.03,kg:30,hold:40,raw:[.03,.03,.03],back:[.03,.03,.03]},
  leaf:{size:.7,skin:.05,kg:20,hold:8,raw:[.24,.2,.1],back:[.24,.2,.1]},
};
// What the finish painted on a vertex (gen/recreation/model.js) says of its member. Stone finish on something light is only its covering.
const FINISH=[null,'steel','plastic','wood','cloth','stone',null,'glass','cloth'];
/** Slot numbers from here on are not paint: a fresh break, whatever colour the thing was given. */
export const RAW=255;
const PRINTED=[.5,.51,.52],SMALL=.26,MOST=96,HUGE=190,V=10; // numbers a corner has: place, normal, colour, slot

const key=(p,q=80)=>`${Math.round(p[0]*q)},${Math.round(p[1]*q)},${Math.round(p[2]*q)}`;
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const unit=a=>{const l=Math.hypot(a[0],a[1],a[2]) || 1;return [a[0]/l,a[1]/l,a[2]/l];};
const face=t=>cross(sub(t[1],t[0]),sub(t[2],t[0]));

/** A drawn part as triangles of V numbers a corner, and the finish of each. */
function corners({geometry:g,material}) {
  const {position:p,normal:n,color:c,uv}=g.attributes,ix=g.index,count=ix?ix.count:p.count,out=[],finish=[],piece=material?.name==='piece',flat=material?.color ?? {r:.5,g:.5,b:.5};
  for (let k=0;k<count;k+=3) {
    const tri=[];
    for (let i=0;i<3;i++) {
      const v=ix?ix.getX(k+i):k+i,slot=piece && uv.getX(v)>.5?Math.round(uv.getX(v)):0,ink=!piece && uv && uv.getX(v)>=0;
      tri.push([p.getX(v),p.getY(v),p.getZ(v),n?.getX(v) ?? 0,n?.getY(v) ?? 1,n?.getZ(v) ?? 0,...(ink?PRINTED:c?[c.getX(v),c.getY(v),c.getZ(v)]:[flat.r,flat.g,flat.b]),slot]);
    }
    out.push(tri);finish.push(piece?FINISH[Math.round(uv.getY(ix?ix.getX(k):k))] ?? null:null);
  }
  return {tris:out,finish};
}
const mix=(p,q,t)=>{const m=p.map((v,i)=>v+(q[i]-v)*t);m[9]=p[9]===RAW || q[9]===RAW?RAW:Math.round(m[9]);return m;};
/** Triangles parted by the plane n.p=d: [below, above], each closed over the cut when `raw` gives the colour of the break. */
export function part(list,n,d,raw=null) {
  const lo=[],hi=[],rim=[],fan=(poly,out)=>{for (let k=1;k<poly.length-1;k++) out.push([poly[0],poly[k],poly[k+1]]);};
  for (const tri of list) {
    const s=tri.map(v=>dot(v,n)-d);
    if (s.every(v=>v<=1e-6)) {lo.push(tri);continue;}
    if (s.every(v=>v>=-1e-6)) {hi.push(tri);continue;}
    const a=[],b=[],cut=[];
    for (let k=0;k<3;k++) {
      const p=tri[k],q=tri[(k+1)%3],u=s[k],v=s[(k+1)%3];
      (u<=0?a:b).push(p);
      if ((u<=0)!==(v<=0)) {const m=mix(p,q,u/(u-v));a.push(m);b.push(m);cut.push(m);}
    }
    if (a.length>2) fan(a,lo);
    if (b.length>2) fan(b,hi);
    if (cut.length===2) rim.push(cut);
  }
  if (raw && rim.length>2 && lo.length && hi.length) {
    // Round the middle of the cut, corner by corner: right for anything a line from its middle can reach, which members are.
    const m=[0,0,0],u=unit(Math.abs(n[1])<.9?cross(n,[0,1,0]):cross(n,[1,0,0])),v=cross(n,u),round=new Map();
    for (const [p,q] of rim) for (let i=0;i<3;i++) m[i]+=(p[i]+q[i])/2/rim.length;
    for (const p of rim.flat()) {const o=sub(p,m);round.set(key(p,300),[Math.atan2(dot(o,v),dot(o,u)),p]);}
    let ring=[...round.values()].sort((p,q)=>p[0]-q[0]).map(q=>q[1]);
    ring=ring.filter((p,i)=>{const a=unit(sub(p,ring.at(i-1))),b=unit(sub(ring[(i+1)%ring.length],p));return dot(a,b)<.998;});
    if (ring.length>2) for (const [out,f] of [[lo,1],[hi,-1]]) {
      const N=n.map(v=>v*f),at=(p,k)=>[p[0],p[1],p[2],...N,...raw.map(v=>v*k),RAW],turn=t=>dot(face(t),N)<0?[t[0],t[2],t[1]]:t;
      if (ring.length<7) for (let k=1;k<ring.length-1;k++) out.push(turn([at(ring[0],1),at(ring[k],1.05),at(ring[k+1],.93)]));
      else ring.forEach((p,k)=>out.push(turn([at(m,.9),at(p,1.05),at(ring[(k+1)%ring.length],1.05)])));
    }
  }
  return [lo,hi];
}
/** Faces of a hollow thing: triangles that join and look about the same way. */
function facesOf(tris) {
  const edges=new Map(),normals=tris.map(t=>unit(face(t))),areas=tris.map(t=>Math.hypot(...face(t))),ids=tris.map(t=>t.map(v=>key(v))),seen=new Uint8Array(tris.length),out=[];
  ids.forEach((q,t)=>{for (let k=0;k<3;k++) {const e=q[k]<q[(k+1)%3]?q[k]+'|'+q[(k+1)%3]:q[(k+1)%3]+'|'+q[k];if (!edges.has(e)) edges.set(e,[]);edges.get(e).push(t);}});
  for (const s of tris.map((_,t)=>t).sort((a,b)=>areas[b]-areas[a])) {
    if (seen[s]) continue;
    const blot=[s];
    seen[s]=1;
    for (let i=0;i<blot.length;i++) {const q=ids[blot[i]];for (let k=0;k<3;k++) for (const t of edges.get(q[k]<q[(k+1)%3]?q[k]+'|'+q[(k+1)%3]:q[(k+1)%3]+'|'+q[k])) if (!seen[t] && dot(normals[t],normals[s])>.8) {seen[t]=1;blot.push(t);}}
    out.push(blot.map(t=>tris[t]));
  }
  return out;
}
/** Every edge met by two triangles? */
function closed(tris) {
  const edges=new Map();
  for (const t of tris) {const q=t.map(v=>key(v,400));for (let k=0;k<3;k++) {const e=q[k]<q[(k+1)%3]?q[k]+'|'+q[(k+1)%3]:q[(k+1)%3]+'|'+q[k];edges.set(e,(edges.get(e) ?? 0)+1);}}
  let bare=0;
  for (const n of edges.values()) if (n===1) bare++;
  return bare<=edges.size*.04;
}
/** Give a shell its thickness: a back in the colour of the inside, and the broken edge between. */
function thicken(list,{skin,raw,back},random) {
  const out=list.slice(),edges=new Map(),shade=.8+random()*.35,tone=back.map(v=>v*shade),off=v=>[v[0]-v[3]*skin,v[1]-v[4]*skin,v[2]-v[5]*skin];
  for (const t of list) {
    const b=[t[0],t[2],t[1]].map(v=>[...off(v),-v[3],-v[4],-v[5],...tone,RAW]);
    out.push(b);
    const q=t.map(v=>key(v,400));
    for (let k=0;k<3;k++) {const i=q[k],j=q[(k+1)%3],e=i<j?i+'|'+j:j+'|'+i;if (edges.has(e)) edges.set(e,null);else edges.set(e,[t[k],t[(k+1)%3]]);}
  }
  for (const e of edges.values()) if (e) {
    const [p,q]=e,n=unit(cross(sub(q,p),[p[3],p[4],p[5]])),k=.8+random()*.4,at=v=>[v[0],v[1],v[2],...n,...raw.map(c=>c*k),RAW],a=at(p),b=at(q),c=at(off(q)),d=at(off(p));
    out.push([a,d,c],[a,c,b]);
  }
  return out;
}
/** A turned box as triangles: middle, axes, half sizes, colour. */
function block(m,[u,v,w],[a,b,c],colour) {
  const out=[];
  for (const [n,s,t,hn,hs,ht] of [[u,v,w,a,b,c],[v,w,u,b,c,a],[w,u,v,c,a,b]]) for (const f of [1,-1]) {
    const at=(i,j)=>[...[0,1,2].map(k=>m[k]+n[k]*hn*f+s[k]*hs*i+t[k]*ht*j),...n.map(x=>x*f),...colour,RAW],q=[at(-1,-1),at(1,-1),at(1,1),at(-1,1)];
    out.push(...[[q[0],q[1],q[2]],[q[0],q[2],q[3]]].map(t3=>dot(face(t3),n)*f<0?[t3[0],t3[2],t3[1]]:t3));
  }
  return out;
}
const sized=list=>measure({tris:list.map(t=>[null,t])});

/**
 * parts: [{geometry,material}] of a prototype, matter: what the thing as a whole is made of (world/matter.js).
 * -> {pieces:[{p,n,c,s: numbers of its corners, count, matter, c0 middle, axes, half [long,wide,thin], box: upright box, kg a square metre it shows}], glass:[[x,y,z,area]]}
 * or null when there is nothing in it to break. At most MOST pieces, HUGE of something very large.
 */
export function breakup(kind,parts,matter='wood') {const g=breaking(kind,parts,matter);for (;;) {const n=g.next();if (n.done) return n.value;}}
/** The same a little at a time. */
export function* breaking(kind,parts,matter='wood') {
  const random=rng([...kind].reduce((h,c)=>Math.imul(h,31)+c.charCodeAt(0)|0,7)>>>0),work=[],small=[],glass=[],own=BREAK[matter]?matter:'steel';
  let longest=0,done=0;
  for (const p of parts) {
    const {tris,finish}=corners(p);
    if (p.material?.transparent) { // panes and netting: shards, no pieces
      for (const f of facesOf(tris)) {const m=sized(f);if (m) glass.push([...m.c,m.area/2]);}
      continue;
    }
    if (tris.length>24000) return null;
    yield;
    const pos=new Float32Array(tris.length*9);
    tris.forEach((t,k)=>{for (let i=0;i<3;i++) for (let j=0;j<3;j++) pos[k*9+i*3+j]=t[i][j];});
    for (const isle of islands(pos)) {
      if ((done+=isle.length)%600<isle.length) yield;
      const list=isle.map(t=>tris[t]),m=sized(list);
      if (!m) continue;
      const [l,w,t]=m.half.map(v=>v*2),says=finish[isle[0]],solid=BREAK[own].solid;
      // Its own finish names its matter; metal that is broad and thin is sheet, stone finish on what is not stone is a covering.
      const stuff=says==='stone' || !says || solid && says==='wood' && own===matter && t>.3?own:says==='steel'?(w>.3?'sheet':'steel'):says,spec=BREAK[stuff];
      longest=Math.max(longest,l);
      const thinOpen=t<.02 && !closed(list);
      if (thinOpen && w<.045) continue; // a drawn line, not a thing
      if (l<SMALL) {small.push({list,m,stuff});continue;}
      if (thinOpen) {work.push({list,m,stuff,skin:true});continue;}
      if (spec.solid || w<.2 || t<.15 && closed(list)) {work.push({list,m,stuff,skin:false});continue;}
      const ribs=spec.ribs && w>1.1;
      for (const f of facesOf(list)) {const q=sized(f);if (!q) continue;if (q.half[1]<.03 && q.half[0]<.3) small.push({list:f,m:q,stuff});else work.push({list:f,m:q,stuff,skin:true,ribs});}
    }
  }
  if (!work.length) {if (!small.length) return glass.length?{pieces:[],glass}:null;work.push(...small.splice(0).map(s=>({...s,skin:false})));}
  // The two faces of one thin sheet drawn apart are one sheet.
  const sheets=work.filter(q=>q.skin && q.m.half[2]<.02).slice(0,400);
  for (const a of sheets) if (!a.out) for (const b of sheets) if (b!==a && !b.out && Math.hypot(...sub(a.m.c,b.m.c))<.13 && Math.abs(a.m.area-b.m.area)<a.m.area*.15 && dot(unit(face(a.list[0])),unit(face(b.list[0])))<-.9) {
    (unit(face(a.list[0]))[1]<-.2?a:b).out=true;
    break;
  }
  const pieces=[],want=q=>{const s=BREAK[q.stuff];return (q.skin || s.solid?1:1.35)*s.size*(.55+1.25*random()*random())*(longest>14?1.7:1);};
  for (const q of work) if (!q.out) {q.want=want(q);pieces.push(q);}
  yield;
  // The one furthest over its size parts first, until all are small enough or there are enough of them.
  const most=longest>7?HUGE:BREAK[own].solid?MOST*.6:MOST,over=q=>q.whole?0:Math.max(q.m.half[0]*2/q.want,q.stuff==='wood' && q.skin?q.m.half[1]*2/(q.want*.55):0);
  for (let n=0;pieces.length<most && n<most*3;n++) {
    if (n%12===11) yield;
    let k=-1,worst=1;
    for (let i=0;i<pieces.length;i++) {const v=over(pieces[i]);if (v>worst) {worst=v;k=i;}}
    if (k<0) break;
    const q=pieces[k],{half,axes,c}=q.m,wide=q.stuff==='wood' && q.skin && half[1]*2/(q.want*.55)>half[0]*2/q.want?1:0,a=axes[wide],b=axes[1-wide],lean=(random()-.5)*(wide?.12:BREAK[q.stuff].solid?.9:.5),tip=q.skin?0:(random()-.5)*(BREAK[q.stuff].solid?.7:.3);
    const n0=unit([0,1,2].map(i=>a[i]+b[i]*lean+axes[2][i]*tip)),at=(random()-.5)*.36*half[wide]*2,d=dot(n0,[0,1,2].map(i=>c[i]+a[i]*at)),two=part(q.list,n0,d,q.skin?null:BREAK[q.stuff].raw).map(list=>({...q,list,m:list.length?sized(list):null}));
    if (two.some(t=>!t.m)) {q.whole=true;continue;}
    for (const t of two) t.want=want(t);
    pieces.splice(k,1,...two);
  }
  // Fittings go with the piece they are fixed to.
  const near=(m,c)=>{const o=sub(c,m.c);return Math.hypot(...m.axes.map((a,i)=>Math.max(0,Math.abs(dot(o,a))-m.half[i])));};
  for (const s of small) {
    let best=null,gap=.16;
    for (const q of pieces) if (!q.loose) {const g=near(q.m,s.m.c);if (g<gap) {gap=g;best=q;}}
    if (best) (best.extra??=[]).push(...s.list);else if (pieces.length<most+30) pieces.push({...s,skin:false,loose:true});
  }
  yield;
  const out=[];
  for (const q of pieces) {
    const spec=BREAK[q.stuff];
    let list=q.skin?thicken(q.list,spec,random):q.list;
    if (q.ribs && q.m.area>.35) { // the frame it was nailed to
      const n=unit(face(q.list.reduce((a,b)=>Math.hypot(...face(b))>Math.hypot(...face(a))?b:a)));
      const up=q.m.axes.slice().sort((a,b)=>Math.abs(b[1])-Math.abs(a[1]))[0],flat=unit(cross(up,n)),v=unit(cross(n,flat)),k=.85+random()*.3,s=(random()-.5)*.5*q.m.half[1];
      const reach=Math.max(...q.list.flat().map(p=>Math.abs(dot(sub(p,q.m.c),v))));
      list=list.concat(block([0,1,2].map(i=>q.m.c[i]-n[i]*(spec.skin+.032)+flat[i]*s),[v,flat,n],[reach*.92,.019,.03],spec.raw.map(c=>c*k)));
    }
    if (q.extra) list=list.concat(q.extra);
    const count=list.length*3,p=new Float32Array(count*3),n=new Float32Array(count*3),c=new Float32Array(count*3),s=new Uint8Array(count);
    let i=0;
    for (const t of list) for (const v of t) {p.set([v[0],v[1],v[2]],i*3);n.set([v[3],v[4],v[5]],i*3);c.set([v[6],v[7],v[8]],i*3);s[i++]=v[9];}
    const thick=Math.max(q.skin?spec.skin:0,q.m.half[2]*2);
    out.push({p,n,c,s,count,matter:q.stuff,c0:q.m.c,axes:q.m.axes,half:q.m.half.map((h,k)=>k===2?Math.max(h,q.skin?spec.skin/2:h):h),box:boxOf(p),kg:spec.solid?spec.kg*Math.min(1.2,thick):spec.kg*(q.stuff==='wood'?Math.max(1,Math.min(5,thick/.03)):1),area:q.m.area});
  }
  return {pieces:out,glass};
}

/** The blow left at d metres from a blast of `power` whose heart is `core` metres about. */
export const blowAt=(power,core,d)=>power/(1+(d/core)**2);
/** How fast (m/s) a blow throws a piece: a square metre of it catches the same push whatever its size, and weighs what its matter weighs. */
export const thrownAt=(blow,kg)=>17*Math.min(1.15,Math.pow(Math.max(0,blow)/225,.6))/(1+kg/55);
