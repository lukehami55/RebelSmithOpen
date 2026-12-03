// Seating: the raked stands of a stadium drawn as parts. A stand rises from the side that faces the field.
import {area,centroid,edgeDistance,inside} from './poly.js';
import {polygon} from './mesh.js';
import {grid,panel,trim} from './parts-emit.js';
import {triangles} from './parts-roof.js';
import {FINISH,ROOF,WALL,mix,scale,rgb} from './style.js';
import {hashString} from '../../core/rng.js';
import {fromRing,offset,polygonRegion,subtract,toPolygons} from '../ground/clip.js';

const SEATS=['#27364f','#5a2b2b','#2f4a38','#5c5f63','#3c4a58','#7a7d80'].map(rgb);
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
  const colour=SEATS[hashString(String(p.b.id))%SEATS.length];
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
  const {field,d0,d1,low}=s.seating,k=(s.y1-low)/Math.max(1,d1-d0);
  return {kind:'rake',eave:low,planes:null,at:(x,z)=>low+k*Math.max(0,Math.min(d1-d0,(inside(x,z,field)?0:edgeDistance(x,z,field))-d0))};
}
const split=(t,size,out)=>{
  let k=0,best=0;
  for (let i=0;i<3;i++) {const l=Math.hypot(t[i][0]-t[(i+1)%3][0],t[i][1]-t[(i+1)%3][1]);if (l>best) {best=l;k=i;}}
  if (best<=size) {out.push(t);return;}
  const a=t[k],b=t[(k+1)%3],c=t[(k+2)%3],m=[(a[0]+b[0])/2,(a[1]+b[1])/2];
  split([a,m,c],size,out);split([m,b,c],size,out);
};
function bowl(sink,s,floor,seed,lod='all') {
  const far=lod==='far',b=far?sink.buf('bldgFar','far',false):sink.buf('bldgRoof'),tris=[],{field,d0,colour}=s.seating,[fx,fz]=centroid(field);
  for (const t of triangles(s.ring,s.holes)) split(t,far?22:9,tris);
  for (const t of tris) {
    const q=area(t)>0?t.slice().reverse():t,mx=(t[0][0]+t[1][0]+t[2][0])/3,mz=(t[0][1]+t[1][1]+t[2][1])/3,sector=Math.floor(Math.atan2(mz-fz,mx-fx)*9);
    polygon(b,q.map(([x,z])=>[x,floor+s.top.at(x,z),z]),scale(colour,sector%2?1:.93),p=>[(edgeDistance(p[0],p[2],field)-d0)/.82*.41,0],far?[0,0,0,2]:[ROOF.seam*256+seed]);
  }
}
/** Outside of a stand: open concourses between piers, plain above. */
function wall(sink,v) {
  const {e,s0,s1,y0,y1,seed,floor}=v,len=s1-s0,H=y1-y0,c=v.wall.colour,body={colour:c,code:WALL.concrete};
  if (H<3 || !v.ground || len<1.5) {panel(sink,e,s0,s1,y0,y0,y1,y1,body,{floor,seed});return;}
  const open=Math.min(H*.62,18),n=Math.max(1,Math.round(open/5.5));
  grid(sink,e,s0,s1,y0,y0+open,{floorH:open/n,bay:8.4,style:6+48,colour:c,seed});
  panel(sink,e,s0,s1,y0+open,y0+open,y1,y1,body,{floor,seed});
  const k=Math.max(1,Math.round(len/9));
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
