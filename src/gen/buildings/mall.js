// Shopping malls. A mall is not one box: big stores stand out of a lower hall, each with its own walls, parapet and way in, and
// the hall between them has glass over its walk and tall glass gates to the car parks. All of it is read from the outline and
// the measured decks; the stores' names come from the records that lie in their block.
import {area as ringArea,centroid,edgeDistance,inside} from './poly.js';
import {simplify} from '../golf/outline.js';
import {box,polygon} from './mesh.js';
import {against,lettering} from './signs.js';
import {FINISH,WALL,deckTone,mix,rgb,scale} from './style.js';
import {recipeById} from '../brands/catalogue.js';
import {recipeFor} from '../brands/match.js';
import {hashString} from '../../core/rng.js';
import {fromRing,intersect,polygonRegion,subtract,toPolygons} from '../ground/clip.js';
import {cap,ringEdges,wallQuad} from './flat.js';
import {laid} from './roof-wings.js';

const NAME=/\b(mall|galleria|fashion (square|center|centre|place)|town ?cent(er|re)|outlets?|marketplace|shopping cent(er|re)|promenade)\b/i;
// Walls big stores are built with: tilt-up or stucco over a darker foot, brick, stone-faced precast.
const COATS=[[WALL.brick,'#8d5f49','#cdbfa8','#6f4a3a','#d8cfbe'],[WALL.eifs,'#d8cfbe','#b9a98f','#8f8272','#a5876a'],[WALL.concrete,'#c3bcae','#aaa294','#8b857a','#dad5ca'],[WALL.brick,'#a98a6b','#d6cab4','#7f6650','#e2dac8'],
  [WALL.eifs,'#cbb79b','#e1d7c4','#8d7a63','#7d4b3a'],[WALL.panel,'#b9bcbc','#8e9395','#6d7274','#e6e6e2'],[WALL.eifs,'#e4dfd3','#c9c1b1','#9a9184','#5d6d78']];
const STORE=/^(department_store|superstore|warehouse_store|home_improvement_store|sporting_goods|furniture_store|discount_store|movie_theater|cinema|electronics|bowling_alley|gym|supermarket|grocery_store)$/;

/** Stretches of outline that stand out between two inner corners, as rings. */
export function blocksOf(ring) {
  const s0=simplify(ring,5),s=ringArea(s0)>0?s0:s0.slice().reverse(),n=s.length,out=[];
  if (n<8) return out;
  const turn=i=>{const a=s[(i+n-1)%n],b=s[i],c=s[(i+1)%n];return ((b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]))/Math.max(1e-6,Math.hypot(b[0]-a[0],b[1]-a[1])*Math.hypot(c[0]-b[0],c[1]-b[1]));};
  const inner=s.map((_,i)=>i).filter(i=>turn(i)<-.35);
  inner.forEach((i,k)=>{
    const j=inner[(k+1)%inner.length],pts=[];
    for (let q=i;;q=(q+1)%n) {pts.push(s[q]);if (q===j) break;if (pts.length>n) return;}
    if (pts.length<4) return;
    const A=Math.abs(ringArea(pts)),a=pts[0],b=pts.at(-1),chord=Math.hypot(b[0]-a[0],b[1]-a[1]),deep=Math.max(...pts.map(q=>Math.abs((q[0]-a[0])*(b[1]-a[1])-(q[1]-a[1])*(b[0]-a[0]))/Math.max(1,chord)));
    if (A>1400 && deep>13 && chord>26) out.push(pts);
  });
  return out;
}

/** Marks a recipe as a mall: {blocks:[{ring,c,pal,text,brand}], walk:[[a,b]], gates:[...]} or null. */
export function mallPlan(p,places,seen=()=>null) {
  if (p.kind!=='bigbox' || p.brand || p.wharf || p.b.area<14000) return null;
  const ring=p.reg.ring,within=places.filter(q=>q.x>p.b.box[0]-6 && q.x<p.b.box[2]+6 && q.z>p.b.box[1]-6 && q.z<p.b.box[3]+6 && inside(q.x,q.z,ring));
  if (!NAME.test(p.b.name ?? '') && !within.some(q=>/^(shopping_mall|shopping_center|outlet_mall|fashion_mall)$/.test(q.category)) && within.length<9) return null;
  const rings=blocksOf(ring),seed=hashString(String(p.b.id)),named=new Set(),blocks=rings.map((r,i)=>{
    const c=centroid(r),coat=COATS[(seed+i*3+(hashString(`${p.b.id} ${i}`)&1))%COATS.length];
    return {ring:r,c,area:Math.abs(ringArea(r)),pal:{code:coat[0],wall:rgb(coat[1]),upper:rgb(coat[2]),base:{code:WALL.stone,colour:rgb(coat[3])},accent:rgb(coat[4]),coping:rgb('#8f877a'),frame:[.05,.05,.05],trim:rgb(coat[2])},text:'',brand:'',lift:.6+(hashString(`${p.b.id} rim ${i}`)%5)*.3,roof:deckTone(seen(r))};
  });
  // The big stores the records name, the surest first, each to the block it lies in or stands beside.
  for (const q of within.concat(places.filter(q=>!within.includes(q) && edgeDistance(q.x,q.z,ring)<14)).sort((a,b)=>b.confidence-a.confidence || (a.name<b.name?-1:1))) {
    const r=recipeFor(q);
    if (q.confidence<.6 || !(STORE.test(q.category) && !(r?.fit?.[1]<900) || r?.fit?.[0]>=1500) || named.has(q.name)) continue;
    const to=blocks.filter(b=>!b.text).map(b=>({b,d:inside(q.x,q.z,b.ring)?0:edgeDistance(q.x,q.z,b.ring)})).sort((a,b)=>a.d-b.d)[0];
    if (!to || to.d>30) continue;
    named.add(q.name);to.b.text=r?.text ?? String(q.name).slice(0,26);to.b.brand=r?.id ?? '';
    // A chain keeps its own colours on its own block.
    if (r?.wall) Object.assign(to.b.pal,{code:WALL[r.wall[0]] ?? to.b.pal.code,wall:rgb(r.wall[1]),upper:mix(rgb(r.wall[1]),[.7,.68,.64],.25),accent:rgb(r.accent ?? r.wall[1])});
  }
  return {blocks,hall:deckTone(seen(null)),walk:walkOf(p,blocks),name:/\b(former|vacant)\b/i.test(p.b.name ?? '')?'':String(p.b.name ?? '')};
}

/** The covered walk: straight runs down the middle of the hall between the blocks. */
function walkOf(p,blocks) {
  const f=p.reg.frame,[u0,v0,u1,v1]=p.reg.box,long=u1-u0>=v1-v0,[a0,a1,c0,c1]=long?[u0,u1,v0,v1]:[v0,v1,u0,u1],w=(a,c)=>long?f.world(a,c):f.world(c,a);
  const boxed=ring=>({ring,box:ring.reduce((m,[x,z])=>[Math.min(m[0],x),Math.min(m[1],z),Math.max(m[2],x),Math.max(m[3],z)],[Infinity,Infinity,-Infinity,-Infinity])});
  const taken=[...(p.b.holes ?? []),...blocks.map(b=>b.ring)].map(boxed),mids=[];
  const hall=(x,z)=>!taken.some(({ring,box:q})=>x>=q[0] && x<=q[2] && z>=q[1] && z<=q[3] && inside(x,z,ring)) && inside(x,z,p.reg.ring);
  for (let a=a0+4;a<a1;a+=8) {
    let best=null,from=null;
    for (let c=c0;c<=c1+3;c+=3) {
      const ok=c<=c1 && hall(...w(a,c));
      if (ok && from===null) from=c;
      if (!ok && from!==null) {if (c-from>(best?best[1]-best[0]:24)) best=[from,c];from=null;}
    }
    mids.push(best && {a,c:(best[0]+best[1])/2});
  }
  const runs=[];
  for (const m of [...mids,null]) {
    const r=runs.at(-1);
    if (!m) {if (r) r.done=true;continue;}
    if (r && !r.done && Math.abs(m.c-r.sum/r.n)<11) {r.sum+=m.c;r.n++;r.a1=m.a;} else {if (r) r.done=true;runs.push({a0:m.a,a1:m.a,sum:m.c,n:1});}
  }
  return runs.filter(r=>r.a1-r.a0>=30).map(r=>[w(r.a0,r.sum/r.n),w(r.a1,r.sum/r.n)]);
}

/** Which block a wall belongs to, or null for the hall. */
export function blockAt(p,x,z) {
  let best=null,near=6;
  for (const b of p.mall?.blocks ?? []) {const d=inside(x,z,b.ring)?0:edgeDistance(x,z,b.ring);if (d<near) {near=d;best=b;}}
  return best;
}
/** A recipe as one big store wears it. */
export const asStore=(p,b)=>({...p,mall:null,brand:recipeById(b.brand)?b.brand:'',b:{...p.b,name:b.text},biz:b.text?{anchor:{text:b.text,brand:b.brand,place:{category:'department_store',kinds:[],confidence:1}},tenants:[]}:null});

/** Doors open where people walk: a storey below the main floor when the car park on that side lies that much lower. */
export const doorLevel=(floor,ground)=>ground<floor-2?ground+.06:floor;
const GLASS=[.075,.115,.135];
/** Way into the hall: a tall glazed bay between two piers under a flat canopy, the mall's name over it. */
export function gate(sink,e,s,w,{floor,top,name,colour,far=false}) {
  const b=far?sink.buf('bldgFar','far',false):sink.buf('bldgTrim'),fin=k=>far?[0,0,0,0]:[k,0],G=e.F,up=top+2.6,a=s-w/2,z=s+w/2,pier=mix(colour,[.72,.69,.63],.5),head=floor+3.4;
  for (const q of [a,z]) box(b,G,q-1.1,q+1.1,floor-.5,up,-.5,2.1,pier,fin(FINISH.concrete),'d');
  box(b,G,a+1.1,z-1.1,top-.9,up-.5,-.4,1.8,scale(pier,.94),fin(FINISH.concrete),'lr');
  polygon(b,[G(a+1.1,floor-.4,1.1),G(z-1.1,floor-.4,1.1),G(z-1.1,top-.9,1.1),G(a+1.1,top-.9,1.1)],GLASS,null,fin(FINISH.glass));
  box(b,G,a-.6,z+.6,head,head+.42,1.1,4.6,[.6,.61,.6],fin(FINISH.metal),'');
  if (far) return;
  const metal=[.55,.56,.56],n=Math.max(3,Math.round((w-2.2)/1.9));
  for (let i=0;i<=n;i++) {const q=a+1.1+(w-2.2)*i/n;box(b,G,q-.05,q+.05,floor-.4,top-.9,1.1,1.24,metal,[FINISH.metal,0],'bud');}
  for (let y=floor+2.4;y<top-1.4;y+=1.9) box(b,G,a+1.1,z-1.1,y-.05,y+.05,1.1,1.22,metal,[FINISH.metal,0],'blr');
  // Doors in the middle bays: brighter frames and a kick rail.
  for (const k of [-1,1]) for (const q of [.95,2.75]) box(b,G,s+k*q-.85,s+k*q+.85,floor+.02,floor+.16,1.12,1.3,[.75,.75,.73],[FINISH.metal,0],'blr');
  if (name) lettering(sink,G,s,top-.55,1.15,name,against(scale(pier,.94),[.93,.92,.88]),w-3,1.86,.3);
  sink.colliders.push({type:'prism',ring:[[a-1.1,0],[a+1.1,0],[a+1.1,2.1],[a-1.1,2.1]].map(([q,o])=>e.at(q,o)),y0:floor-1,y1:up,kind:'building'},{type:'prism',ring:[[z-1.1,0],[z+1.1,0],[z+1.1,2.1],[z-1.1,2.1]].map(([q,o])=>e.at(q,o)),y0:floor-1,y1:up,kind:'building'});
}
/** Where a stretch of the hall's wall has its gate: {s,w} or null. One to a wall, none within 60 m of the last. */
export function gateOn(p,e,gates) {
  if (e.len<20 || e.role==='rear' && !((p.lots?.[e.side] ?? 0)>.1)) return null;
  const s=e.len/2,[x,z]=e.at(s,0);
  if (gates.some(g=>Math.hypot(g[0]-x,g[1]-z)<60)) return null;
  gates.push([x,z]);
  return {s,w:Math.min(17,Math.max(11,e.len*.4))};
}

/** Glass over the walk: a long ridge in strings, and a raised lantern over the middle court. deck(x,z) -> roof height or null. */
export function skylit(sink,p,deck,far=false) {
  const b=far?sink.buf('bldgFar','far',false):sink.buf('bldgTrim'),glass=far?[.22,.29,.32]:[.12,.17,.19],x0=far?[0,0,0,2]:[FINISH.glass,0],metal=far?[0,0,0,2]:[FINISH.metal,0],taken=[];
  let court=0;
  for (const [a,c] of p.mall?.walk ?? []) {
    const L=Math.hypot(c[0]-a[0],c[1]-a[1]),ux=(c[0]-a[0])/L,uz=(c[1]-a[1])/L,half=3.4,at=(s,o)=>[a[0]+ux*s-uz*o,a[1]+uz*s+ux*o],P=(s,y,o)=>{const [x,z]=at(s,o);return [x,y,z];};
    const level=(s0,s1,w)=>{const y=deck(...at((s0+s1)/2,0));return y!=null && [[s0,-w],[s0,w],[s1,-w],[s1,w]].every(q=>Math.abs((deck(...at(...q)) ?? -99)-y)<.1)?y:null;};
    const n=Math.max(1,Math.round(L/23)),mid=n>>1;
    for (let i=0;i<n;i++) {
      const s0=L*i/n+2.5,s1=L*(i+1)/n-2.5;
      if (i===mid && L>60 && court<2) {
        // The court: a square drum with a glass pyramid.
        const m=(s0+s1)/2,r=8.5,y=level(m-r,m+r,r);
        if (y!=null) {
          court++;{const [x,z]=at(m,0);taken.push({x,z,r:r+3});}
          const q=[[m-r,-r],[m+r,-r],[m+r,r],[m-r,r]],y1=y+2.2,tip=P(m,y+6.4,0);
          q.forEach((v,k)=>{const w=q[(k+1)%4],A=P(v[0],y,v[1]),B=P(w[0],y,w[1]);polygon(b,[B,A,[A[0],y1,A[2]],[B[0],y1,B[2]]],[.62,.6,.55],null,far?[0,0,0,0]:[FINISH.concrete,0]);polygon(b,[[B[0],y1,B[2]],[A[0],y1,A[2]],tip],glass,null,x0);});
          if (!far) for (const v of q) for (const k of [0,.5]) {const w=q[(q.indexOf(v)+1)%4],s=v[0]+(w[0]-v[0])*k,o=v[1]+(w[1]-v[1])*k;rib(b,P(s,y1,o),tip,.09,metal);}
          continue;
        }
      }
      const y=level(s0,s1,half);
      if (y==null) continue;
      for (let s=s0+3;s<=s1;s+=6) {const [x,z]=at(s,0);taken.push({x,z,r:6.4});}
      const k=y+.7,top=y+2.5;
      for (const o of [-1,1]) {
        const base=[P(s0,y,o*half),P(s1,y,o*half),P(s1,k,o*half),P(s0,k,o*half)],pane=[P(s0,k,o*half),P(s1,k,o*half),P(s1,top,0),P(s0,top,0)];
        polygon(b,o<0?base.reverse():base,[.6,.59,.55],null,far?[0,0,0,0]:[FINISH.concrete,0]);polygon(b,o<0?pane.reverse():pane,glass,null,x0);
      }
      for (const [s,d] of [[s0,1],[s1,-1]]) {const t=[P(s,y,-half),P(s,y,half),P(s,k,half),P(s,top,0),P(s,k,-half)];polygon(b,d<0?t.reverse():t,scale(glass,.9),null,x0);}
      if (!far) for (let s=s0;s<=s1+.01;s+=(s1-s0)/Math.max(2,Math.round((s1-s0)/2.4))) for (const o of [-1,1]) rib(b,P(s,k,o*half),P(s,top,0),.07,metal);
    }
  }
  return taken;
}
function rib(b,a,c,w,x) {
  const l=Math.hypot(c[0]-a[0],c[2]-a[2]) || 1,nx=-(c[2]-a[2])/l*w,nz=(c[0]-a[0])/l*w,q=[[a[0]-nx,a[1]+.05,a[2]-nz],[c[0]-nx,c[1]+.05,c[2]-nz],[c[0]+nx,c[1]+.05,c[2]+nz],[a[0]+nx,a[1]+.05,a[2]+nz]];
  polygon(b,q,[.62,.63,.63],null,x);polygon(b,q.reverse(),[.62,.63,.63],null,x);
}
/** The wall of each big store that carries its doors: the longest one with cars before it, or on the street side. */
export function storeFronts(p,edges) {
  const best=new Map();
  for (const e of edges) {
    const b=e.len>14 && blockAt(p,...e.at(e.len/2,-1));
    if (!b) continue;
    const score=Math.min(e.len,60)*((p.lots?.[e.side] ?? 0)>.1?1.6:1)*(e.role==='rear'?.5:e.role==='front'?1.3:1);
    if (score>(best.get(b)?.score ?? 0)) best.set(b,{score,e});
  }
  return new Map([...best].map(([b,q])=>[b,q.e]));
}

/** A roof cut along the blocks of a mall and the wings the picture shows: [{outer,holes,colour}], each in the covering seen on it. */
export function tinted(p,outer,holes,colour) {
  if (!p.mall) return laid(p.wings,outer,holes,colour);
  let rest=polygonRegion([{outer,holes}]);
  const out=[],put=(region,c)=>{for (const q of toPolygons(region)) out.push({outer:fromRing(q.outer),holes:q.holes.map(fromRing),colour:c});};
  for (const b of p.mall.blocks) if (b.roof) {const B=polygonRegion([{outer:b.ring}]),own=intersect(rest,B);if (own.length) {put(own,b.roof);rest=subtract(rest,B);}}
  for (const q of toPolygons(rest)) out.push(...laid(p.wings,fromRing(q.outer),q.holes.map(fromRing),p.mall.hall ?? colour));
  return out;
}
/** Roof of a mall mapped as one flat outline: a deck to each block behind its own taller parapet. */
export function mallRoof(sink,p,{y,top,code,colour,seed,tone=c=>c},far=false) {
  const b=far?sink.buf('bldgFar','far',false):sink.buf('bldgRoof'),W=far?null:sink.buf('bldgTrim');
  for (const q of tinted(p,p.reg.ring,p.b.holes ?? [],colour)) cap(b,q.outer,q.holes,y,tone(q.colour),far?[0,0,0,2]:[code*256+seed],true,p.reg.frame);
  const whole=polygonRegion([{outer:p.reg.ring,holes:p.b.holes ?? []}]);
  for (const k of p.mall.blocks) for (const q of toPolygons(intersect(whole,polygonRegion([{outer:k.ring}])))) {
    const r=fromRing(q.outer),up=top+k.lift;
    for (const e of ringEdges(ringArea(r)>0?r:r.slice().reverse())) {
      if (e.len<.4) continue;
      const open=edgeDistance(...e.at(e.len/2,0),p.reg.ring)>1.2;
      if (far) {if (open) polygon(b,[e.F(0,y),e.F(e.len,y),e.F(e.len,up),e.F(0,up)],mix(k.pal.upper,[.5,.5,.5],.2),null,[0,0,0,0]);continue;}
      if (open) wallQuad(sink,e,0,e.len,y,up,k.pal.code,k.pal.upper,seed,{top:up,floor:y});
      box(W,e.F,0,e.len,y,up,-.32,open?-.01:0,scale(k.pal.upper,.9),[FINISH.concrete,0],open?'d':'df');
    }
  }
}
