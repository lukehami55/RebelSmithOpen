// Seating: the raked stands of a stadium drawn as parts. A stand rises from the side that faces the field.
import {area,centroid,edgeDistance,inside} from './poly.js';
import {polygon} from './mesh.js';
import {grid,panel,trim} from './parts-emit.js';
import {triangles} from './parts-roof.js';
import {FINISH,ROOF,WALL,mix,scale,rgb} from './style.js';
import {groundAt} from './site.js';
import {hashString} from '../../core/rng.js';
import {fromRing,intersect,offset,polygonRegion,subtract,toPolygons} from '../ground/clip.js';

const SEATS=['#27364f','#5a2b2b','#2f4a38','#5c5f63','#3c4a58','#7a7d80'].map(rgb),VIVID=['#7a2426','#8a3a26','#1f5c46','#2d4f93','#4b2f6b','#a8842f','#27364f'].map(rgb);
const hue=c=>{const m=Math.max(...c),d=m-Math.min(...c) || 1e-6;return ((m===c[0]?(c[1]-c[2])/d:m===c[1]?2+(c[2]-c[0])/d:4+(c[0]-c[1])/d)*60+360)%360;};
/** Seats fade and wash out in the sun: their hue stays. */
const byHue=c=>VIVID.map(v=>{const d=Math.abs(hue(v)-hue(c));return [Math.min(d,360-d),v];}).sort((a,b)=>a[0]-b[0])[0][1];
const RAKE=.62;
/** Marks the solids people sit on: s.seating {field (ring), d0, d1, low}. */
export function stadiumParts(solids,p,tile) {
  const list=solids.filter(s=>s.y0<4 && s.y1>6 && (s.area>260 && s.span>8 || s.holes.length && s.area>1500) && (s.shape==='flat' || s.shape==='skillion'));
  if (!list.length) return;
  const box=solids.reduce((m,s)=>[Math.min(m[0],s.box[0]),Math.min(m[1],s.box[1]),Math.max(m[2],s.box[2]),Math.max(m[3],s.box[3])],[Infinity,Infinity,-Infinity,-Infinity]);
  const pitch=(tile.vectors.pitches ?? []).filter(q=>{const [x,z]=centroid(q.outer);return x>box[0] && x<box[2] && z>box[1] && z<box[3];}).sort((a,b)=>Math.abs(area(b.outer))-Math.abs(area(a.outer)))[0];
  const hole=solids.flatMap(s=>s.holes).concat(p.b.holes ?? []).sort((a,b)=>Math.abs(area(b))-Math.abs(area(a)))[0];
  const field=pitch?.outer ?? (hole && Math.abs(area(hole))>1500?hole:null) ?? [[-2,-2],[2,-2],[2,2],[-2,2]].map(([a,c])=>[(box[0]+box[2])/2+a,(box[1]+box[3])/2+c]);
  // An outline drawn round the whole ground leaves the field open.
  if (pitch) for (const s of list) {
    if (s.holes.length || !inside(...centroid(pitch.outer),s.ring)) continue;
    const apron=toPolygons(offset(polygonRegion([pitch]),3.5))[0];
    if (apron) s.holes=[fromRing(apron.outer)];
    s.seating=null;
  }
  // The picture shows which colour the seats are.
  const colour=p.tint?.share>.12 && p.tint.colour?byHue(p.tint.colour):SEATS[hashString(String(p.b.id))%SEATS.length];
  for (const s of list) {
    const ds=[...s.ring,...s.holes.flat()].map(([x,z])=>inside(x,z,field)?0:edgeDistance(x,z,field)),d0=Math.min(...ds),d1=Math.max(...ds);
    if (d1-d0<8) continue;
    // Half circles and corners reach far back: what most of it spans is its depth.
    s.shape='flat';s.rh=0;s.steps=false;
    s.seating={field:field.map(q=>[q[0],q[1]]),d0,d1,low:Math.max(1.4,s.y1-RAKE*(d1-d0)),colour};
  }
  // The stand nearest the field starts at its edge; what lies behind another starts above it.
  const [fx,fz]=centroid(field);
  for (const s of list) {
    if (!s.seating || (s.y1-1.4)/(s.seating.d1-s.seating.d0)>1.15) continue;
    const edge=s.ring.concat(...s.holes).map(q=>({q,d:edgeDistance(...q,field)})).sort((a,b)=>a.d-b.d)[0].q;
    if (![.12,.25,.4].some(t=>{const x=edge[0]+(fx-edge[0])*t,z=edge[1]+(fz-edge[1])*t;return !inside(x,z,field) && list.some(o=>o!==s && o.seating && inside(x,z,o.ring) && !o.holes.some(h=>inside(x,z,h)));})) s.seating.low=1.4;
  }
}
/** Surface of a stand: {kind,eave,at}. */
export function rakeOf(s) {
  const {field,d0,d1,low}=s.seating,rise=tiers(s);
  return {kind:'rake',eave:low,planes:null,at:(x,z)=>rise(Math.max(0,Math.min(d1-d0,(inside(x,z,field)?0:edgeDistance(x,z,field))-d0)))};
}
/** Two decks where there is depth for them: the upper one stands back over a wall and rakes steeper. */
const split2=s=>s.seating.d1-s.seating.d0>34 && s.y1-s.seating.low>15;
const STEP=3.2;
function tiers(s) {
  const {d0,d1,low}=s.seating,D=Math.max(1,d1-d0),H=s.y1-low;
  if (!split2(s)) return d=>low+H*d/D;
  const m=D*.5,a=(H-STEP)*.4;
  return d=>d<m?low+a*d/m:low+a+STEP+(H-STEP-a)*(d-m)/(D-m);
}
const split=(t,size,emit)=>{
  let k=0,best=0;
  for (let i=0;i<3;i++) {const l=Math.hypot(t[i][0]-t[(i+1)%3][0],t[i][1]-t[(i+1)%3][1]);if (l>best) {best=l;k=i;}}
  if (best<=size) {emit(t);return;}
  const a=t[k],b=t[(k+1)%3],c=t[(k+2)%3],m=[(a[0]+b[0])/2,(a[1]+b[1])/2];
  split([a,m,c],size,emit);split([m,b,c],size,emit);
};
function bowl(sink,s,floor,seed,lod='all',tile=null) {
  const far=lod==='far',b=far?sink.buf('bldgFar','far',false):sink.buf('bldgRoof'),{field,d0,colour}=s.seating;
  const cut=split2(s)?d0+(s.seating.d1-d0)*.5:0,F=polygonRegion([{outer:field}]),whole=polygonRegion([{outer:s.ring,holes:s.holes}]),rise=tiers(s);
  const boundary=cut?offset(F,cut):null,decks=cut?[intersect(whole,boundary),subtract(whole,boundary)]:[whole];
  // Facing wall of the upper deck.
  if (cut) for (const q of toPolygons(boundary)) {
    const r=fromRing(q.outer),loop=area(r)>0?r:r.slice().reverse();
    for (let i=0;i<loop.length;i++) {
      const a=loop[i],c=loop[(i+1)%loop.length],mx=(a[0]+c[0])/2,mz=(a[1]+c[1])/2;
      if (!inside(mx,mz,s.ring) || s.holes.some(h=>inside(mx,mz,h))) continue;
      const y0=floor+rise(cut-d0-.01),y1=floor+rise(cut-d0+.01)+.9;
      polygon(far?b:sink.buf('bldgTrim'),[[a[0],y0,a[1]],[c[0],y0,c[1]],[c[0],y1,c[1]],[a[0],y1,a[1]]],[.34,.33,.31],null,far?[0,0,0,0]:[FINISH.concrete,0]);
    }
  }
  const depth=(x,z)=>Math.max(0,(inside(x,z,field)?0:edgeDistance(x,z,field))-d0),mid=cut-d0,D=s.seating.d1-d0;
  const height=(x,z,k,d=depth(x,z))=>{
    const run=cut?k?Math.max(mid+.01,Math.min(D,d)):Math.min(mid-.01,d):Math.min(D,d);
    return Math.max(tile?groundAt(tile,x,z)+.25:-Infinity,floor+rise(run));
  };
  if (!far) {aisles(sink,s,height,cut,F);board(sink,s,floor);}
  // Each split shares its endpoints and midpoint. Sample grade and field
  // distance once per point, retaining separate lips at the two deck heights.
  const extra=far?[0,0,0,2]:[ROOF.seam*256+seed],uv=far?null:p=>[p[3]*.5,(p[0]+p[2])*.707];
  for (const [k,deck] of decks.entries()) {
    const tone=k?scale(colour,.92):colour,points=new Map();
    const vertex=q=>{
      let p=points.get(q);
      if (!p) {
        const [x,z]=q,d=depth(x,z);
        points.set(q,p=[x,height(x,z,k,d),z,d]);
      }
      return p;
    };
    const emit=t=>polygon(b,(area(t)>0?t.reverse():t).map(vertex),tone,uv,extra);
    for (const q of toPolygons(deck)) for (const t of triangles(fromRing(q.outer),q.holes.map(fromRing))) split(t,far?22:7,emit);
  }
}
/** Stairs between blocks of seats: straight out from the field every dozen metres. */
function aisles(sink,s,height,cut,F) {
  const T=sink.buf('bldgTrim','all',false),{d0,d1}=s.seating,inner=toPolygons(offset(F,d0+.6))[0];
  if (!inner) return;
  const r=fromRing(inner.outer),loop=area(r)>0?r:r.slice().reverse();
  let run=0;
  for (let i=0;i<loop.length;i++) {
    const a=loop[i],b=loop[(i+1)%loop.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);
    if (l<.01) continue;
    const ux=(b[0]-a[0])/l,uz=(b[1]-a[1])/l,nx=uz,nz=-ux;
    for (let q=Math.ceil(run/13)*13-run;q<l;q+=13) {
      const px=a[0]+ux*q,pz=a[1]+uz*q;
      let last=null;
      for (let d=0;d<=d1-d0-.6;d+=3) {
        const x=px+nx*d,z=pz+nz*d,k=cut && d+d0+.6>cut?1:0,ok=inside(x,z,s.ring) && !s.holes.some(h=>inside(x,z,h));
        if (!ok) {last=null;continue;}
        const y=height(x,z,k)+.14,p=[x,y,z,k];
        if (last && last[3]===k) polygon(T,[[last[0]-ux*.6,last[1],last[2]-uz*.6],[last[0]+ux*.6,last[1],last[2]+uz*.6],[x+ux*.6,y,z+uz*.6],[x-ux*.6,y,z-uz*.6]],[.42,.41,.39],null,[FINISH.concrete,0]);
        last=p;
      }
    }
    run+=l;
  }
}
/** A score board over one end. */
function board(sink,s,floor) {
  const {field}=s.seating;
  if (s.area<9000) return;
  const [cx,cz]=centroid(field);
  // Along the field's long side.
  let ux=1,uz=0,most=0;
  field.forEach((a,i)=>{const b=field[(i+1)%field.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if (l>most) {most=l;ux=(b[0]-a[0])/l;uz=(b[1]-a[1])/l;}});
  let d=0;
  while (d<260 && !(d>most*.5 && !inside(cx+ux*(d+6),cz+uz*(d+6),s.ring))) d+=2;
  if (d>=260) return;
  const x=cx+ux*d,z=cz+uz*d,y=floor+s.y1+1,F=(q,h,o)=>[x-uz*q-ux*o,h,z+ux*q-uz*o],T=sink.buf('bldgTrim');
  for (const q of [-9,9]) polygon(T,[F(q-.5,y-4,0),F(q+.5,y-4,0),F(q+.5,y+1,0),F(q-.5,y+1,0)],[.3,.3,.3],null,[FINISH.metal,0]);
  for (const [o,c,f] of [[.5,[.03,.035,.045],FINISH.glass],[-.5,[.25,.25,.25],FINISH.metal]]) {
    const pts=[F(-13,y,o),F(13,y,o),F(13,y+9,o),F(-13,y+9,o)];
    polygon(T,o>0?pts:pts.reverse(),c,null,[f,0]);
    const h=o>0?y+9:y;
    polygon(T,[F(-13,h,o),F(13,h,o),F(13,h,-o),F(-13,h,-o)],[.2,.2,.2],null,[FINISH.metal,0]);
  }
}
/** Outside of a stand: open concourses between piers, plain above. */
function wall(sink,v) {
  const {e,s0,s1,y0,y1,seed,floor}=v,len=s1-s0,H=y1-y0,c=v.wall.colour,body={colour:c,code:WALL.concrete};
  if (H<3 || !v.ground || len<1.5) {panel(sink,e,s0,s1,y0,y0,y1,y1,body,{floor,seed});return;}
  // The break below the upper rake sets the circulation level. Adjacent
  // spans follow the same datum even around a curved bowl.
  const stand=v.s?.seating,split=stand && split2(v.s);
  const tier=split?stand.low+(v.s.y1-stand.low-STEP)*.4+STEP:0;
  const open=split?Math.min(H-.9,tier,22):Math.min(H*.62,18),n=Math.max(1,Math.round(open/5.5));
  const k=Math.max(1,Math.round(len/9));
  grid(sink,e,s0,s1,y0,y0+open,{floorH:open/n,bay:len/k,style:(stand && open>=3.3?10:6)+48,colour:c,seed});
  panel(sink,e,s0,s1,y0+open,y0+open,y1,y1,body,{floor,seed});
  for (let i=0;i<=k;i++) {const s=s0+len*i/k;trim(sink,e,s-.4,s+.4,y0-.4,y1-.3,0,.6,mix(c,[.6,.59,.56],.3),{skip:'bd',shadow:true});}
  for (let y=y0+open+6;y<y1-3;y+=7) trim(sink,e,s0,s1,y,y+.5,0,.3,mix(c,[.5,.5,.5],.4));
  trim(sink,e,s0-.05,s1+.05,y1-1,y1+.05,0,.35,mix(c,[.7,.69,.66],.4),{finish:FINISH.concrete});
}
function colliders(sink,s,floor,g) {
  const {field,d0,d1,low}=s.seating,n=4,ring=polygonRegion([{outer:s.ring,holes:s.holes}]),F=polygonRegion([{outer:field}]);
  for (let k=0;k<n;k++) {
    const d=d0+(d1-d0)*k/n,rest=k?subtract(ring,offset(F,d)):ring;
    for (const q of toPolygons(rest)) {
      const r=fromRing(q.outer);
      if (q.holes.length || Math.abs(area(r))<6) {if (!q.holes.length) continue;}
      if (q.holes.length) continue; // a full ring would fill the field
      sink.colliders.push({type:'prism',ring:r,y0:g.lo-1,y1:floor+low+(s.y1-low)*k/n+.2,kind:'building'});
    }
  }
}
export const seats={wall,bowl,colliders};
