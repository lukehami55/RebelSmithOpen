// Assemble: borders, pool coping and water, docks. Geometry that follows an outline.
import earcut from 'earcut';
import {samples} from '../../core/line.js';
import {COLOURS,PATTERN,boundsOf} from './builder.js';
import {insideShape,ringArea,ringDistance} from './geometry.js';

const owner=tile=>{const [w,n,e,s]=tile.bounds;return (x,z)=>x>=w && x<e && z>=n && z<s;};
const clockwise=ring=>ringArea(ring)<0?ring:ring.slice().reverse();

/** Timber or concrete edge round a play surface. */
export function buildBorder({ring,style},{build,tile}) {
  const own=owner(tile),timber=style==='timber',w=timber?.09:.075,top=timber?.16:.045;
  for (let i=0;i<ring.length;i++) {
    const a=ring[i],b=ring[(i+1)%ring.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);
    if (l<.05) continue;
    const n=Math.max(1,Math.round(l/2.4));
    for (let k=0;k<n;k++) {
      const p=[a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n],q=[a[0]+(b[0]-a[0])*(k+1)/n,a[1]+(b[1]-a[1])*(k+1)/n],mx=(p[0]+q[0])/2,mz=(p[1]+q[1])/2;
      if (!own(mx,mz)) continue;
      const g=Math.max(tile.height(...p),tile.height(...q)),lo=Math.min(tile.height(...p),tile.height(...q));
      build.box(mx,mz,(b[0]-a[0])/l,(b[1]-a[1])/l,l/n/2+(timber?.04:0),w,lo-.25,g+top,timber?COLOURS.timber:COLOURS.concrete,timber?PATTERN.timber:PATTERN.stone,{fade:260});
    }
  }
}

/** Coping, tiled walls and water of one pool. Owned by the tile holding its centre. */
export function buildPool({ring:source,depth,lap=[]},{build,tile,level}) {
  const ring=clockwise(source),n=ring.length,own=owner(tile),cx=ring.reduce((s,p)=>s+p[0],0)/n,cz=ring.reduce((s,p)=>s+p[1],0)/n;
  if (!own(cx,cz)) return null;
  const top=level+.035,water=level-.11,out=.32,normal=i=>{
    const a=ring[(i+n-1)%n],p=ring[i],b=ring[(i+1)%n],u=[p[0]-a[0],p[1]-a[1]],v=[b[0]-p[0],b[1]-p[1]],lu=Math.hypot(...u) || 1,lv=Math.hypot(...v) || 1;
    // Clockwise ring in x-east z-south: outward is to the left of travel.
    const n1=[u[1]/lu,-u[0]/lu],n2=[v[1]/lv,-v[0]/lv],m=[n1[0]+n2[0],n1[1]+n2[1]],l=Math.hypot(...m) || 1,k=Math.min(1.8,1/Math.max(.45,(m[0]*n1[0]+m[1]*n1[1])/l));
    return [m[0]/l*k,m[1]/l*k];
  };
  const normals=ring.map((_,i)=>normal(i)),probe=[ring[0][0]+normals[0][0]*.05,ring[0][1]+normals[0][1]*.05],sign=insideShape(...probe,{outer:ring,holes:[]})?-1:1;
  const at=(i,d,y)=>{const k=((i%n)+n)%n;return [ring[k][0]+normals[k][0]*sign*d,y,ring[k][1]+normals[k][1]*sign*d];};
  let s=0;
  for (let i=0;i<n;i++) {
    const l=Math.hypot(ring[(i+1)%n][0]-ring[i][0],ring[(i+1)%n][1]-ring[i][1]),uv=(a,b)=>[[s,a],[s+l,a],[s+l,b],[s,b]];
    const face=(p,q,r,t,w,colour,pattern,fade)=>facing(build,p,q,r,t,w,colour,pattern,fade);
    // Coping: bullnose over the water, flat top, small outer drop.
    face(at(i,out,top),at(i+1,out,top),at(i+1,-.04,top),at(i,-.04,top),uv(0,out),COLOURS.coping,PATTERN.stone,320);
    face(at(i,-.04,top),at(i+1,-.04,top),at(i+1,-.04,top-.07),at(i,-.04,top-.07),uv(0,.07),COLOURS.coping,PATTERN.stone,200);
    face(at(i,out,level-.3),at(i+1,out,level-.3),at(i+1,out,top),at(i,out,top),uv(0,.3),COLOURS.coping,PATTERN.stone,200);
    face(at(i,0,top-.06),at(i+1,0,top-.06),at(i+1,0,water-.35),at(i,0,water-.35),uv(0,.4),COLOURS.tile,PATTERN.tile,320);
    s+=l;
  }
  // Water: the outline plus an inner ring so the shelf-to-deep shading has somewhere to live.
  const inner=ring.map((p,i)=>at(i,-Math.min(1.1,Math.sqrt(Math.abs(ringArea(ring)))*.16),water)),position=[],uv=[],index=[];
  const usable=inner.every(p=>insideShape(p[0],p[2],{outer:ring,holes:[]})),vertex=(x,z,d)=>{position.push(x,water,z);uv.push(d,depth);return position.length/3-1;};
  const rim=ring.map(p=>vertex(p[0],p[1],0));
  let core=rim,coreRing=ring;
  if (usable) {
    core=inner.map(p=>vertex(p[0],p[2],ringDistance(p[0],p[2],ring)));
    coreRing=inner.map(p=>[p[0],p[2]]);
    for (let i=0;i<n;i++) {const j=(i+1)%n;index.push(rim[i],core[i],rim[j],rim[j],core[i],core[j]);}
  }
  const tri=earcut(coreRing.flat());
  for (let k=0;k<tri.length;k+=3) index.push(core[tri[k]],core[tri[k+1]],core[tri[k+2]]);
  // Upward winding.
  for (let k=0;k<index.length;k+=3) {
    const [a,b,c]=[index[k]*3,index[k+1]*3,index[k+2]*3],cross=(position[b]-position[a])*(position[c+2]-position[a+2])-(position[b+2]-position[a+2])*(position[c]-position[a]);
    if (cross>0) {const t=index[k+1];index[k+1]=index[k+2];index[k+2]=t;}
  }
  const P=new Float32Array(position),N=new Int16Array(P.length);
  for (let k=1;k<N.length;k+=3) N[k]=32767;
  // Lane ropes float along the lanes.
  const ropes=[];
  for (let k=0;k+1<lap.length;k++) {
    const [a,b]=lap[k].points,[c,d]=lap[k+1].points;
    ropes.push([[(a[0]+c[0])/2,(a[1]+c[1])/2],[(b[0]+d[0])/2,(b[1]+d[1])/2]]);
  }
  for (const [a,b] of ropes) for (const [i,q] of samples([a,b],1.5).entries()) {
    if (!i) continue;
    const l=1.5;
    build.bar([q.x-q.dx*l/2,water+.02,q.z-q.dz*l/2],[q.x+q.dx*l/2,water+.02,q.z+q.dz*l/2],.04,i%2?[.5,.05,.04]:[.75,.75,.72],PATTERN.plain,180);
  }
  return {material:'recPool',position:P,normal:N,uv:new Float32Array(uv),color:null,index:new Uint32Array(index),castShadow:false,receiveShadow:true,lod:'all',bounds:boundsOf(P)};
}
// Quad turned to face up or away from the pool as needed: both candidates tested against the wanted side.
function facing(build,a,b,c,d,uv,colour,pattern,fade) {
  const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[d[0]-a[0],d[1]-a[1],d[2]-a[2]],ny=u[2]*v[0]-u[0]*v[2];
  const flat=Math.abs(a[1]-c[1])<1e-6;
  if (flat && ny<0) build.quad(a,d,c,b,[uv[0],uv[3],uv[2],uv[1]],colour,pattern,fade);
  else build.quad(a,b,c,d,uv,colour,pattern,fade);
}

/** Deck on piles over water; on land it lies just above the bank. */
export function buildDock(dock,{build,tile,pieces}) {
  const own=owner(tile),wet=(x,z)=>tile.vectors.water.some(w=>x>=w.box[0] && x<=w.box[2] && z>=w.box[1] && z<=w.box[3] && insideShape(x,z,w));
  const probes=dock.points?samples(dock.points,2):dock.outer.map(([x,z])=>({x,z})),levels=probes.filter(p=>wet(p.x,p.z)).map(p=>tile.waterLevel?.(p.x,p.z) ?? tile.rawHeight(p.x,p.z));
  const water=levels.length?Math.min(...levels):Infinity,deck=(x,z)=>Math.max(tile.height(x,z)+.1,water===Infinity?-1e9:water+.52);
  if (dock.points) {
    const list=samples(dock.points,1.6),h=dock.width/2;
    for (let i=1;i<list.length;i++) {
      const p=list[i-1],q=list[i],mx=(p.x+q.x)/2,mz=(p.z+q.z)/2;
      if (!own(mx,mz)) continue;
      const y0=deck(p.x,p.z),y1=deck(q.x,q.z),L=(s,o,y)=>[s.x-s.dz*o,y,s.z+s.dx*o];
      build.quad(L(p,h,y0),L(q,h,y1),L(q,-h,y1),L(p,-h,y0),[[p.s,0],[q.s,0],[q.s,h*2],[p.s,h*2]],COLOURS.weathered,PATTERN.planks,420);
      for (const o of [-h,h]) {
        const a=L(p,o,y0),b=L(q,o,y1),c=L(q,o,y1-.24),d=L(p,o,y0-.24);
        if (o>0) build.quad(d,c,b,a,[[0,0],[1.6,0],[1.6,.24],[0,.24]],COLOURS.weathered,PATTERN.timber,300);else build.quad(a,b,c,d,[[0,0],[1.6,0],[1.6,.24],[0,.24]],COLOURS.weathered,PATTERN.timber,300);
      }
      if (i%2===0 && water!==Infinity) for (const o of [-h+.12,h-.12]) {
        const x=q.x-q.dz*o,z=q.z+q.dx*o;
        if (!wet(x,z)) continue;
        pieces.push({kind:'site.pile',x,z,yaw:0,y:water-1.4,sy:y1-water+1.4+(i%4===0?.75:0),r:0});
      }
    }
    return;
  }
  const cx=dock.outer.reduce((s,p)=>s+p[0],0)/dock.outer.length,cz=dock.outer.reduce((s,p)=>s+p[1],0)/dock.outer.length;
  if (!own(cx,cz)) return;
  const y=Math.max(...dock.outer.map(([x,z])=>deck(x,z))),flat=[...dock.outer,...dock.holes.flat()],starts=[];
  let at=dock.outer.length;
  for (const h of dock.holes) {starts.push(at);at+=h.length;}
  const tri=earcut(flat.flat(),starts),base=build.count;
  for (const [x,z] of flat) build.vertex([x,y,z],[0,1,0],COLOURS.weathered,x*.8+z*.6,z*.8-x*.6,PATTERN.planks,420);
  for (let k=0;k<tri.length;k+=3) {
    const [a,b,c]=[flat[tri[k]],flat[tri[k+1]],flat[tri[k+2]]],cross=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
    build.i.push(base+tri[k],...(cross<0?[base+tri[k+1],base+tri[k+2]]:[base+tri[k+2],base+tri[k+1]]));
  }
  const ring=clockwise(dock.outer);
  for (let i=0;i<ring.length;i++) {const a=ring[i],b=ring[(i+1)%ring.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);build.quad([b[0],y-.3,b[1]],[a[0],y-.3,a[1]],[a[0],y,a[1]],[b[0],y,b[1]],[[0,0],[l,0],[l,.3],[0,.3]],COLOURS.weathered,PATTERN.timber,300);}
}
