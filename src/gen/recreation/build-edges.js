// Assemble: borders, pool coping and water, docks. Geometry that follows an outline.
import {rng} from '../../core/rng.js';
import earcut from 'earcut';
import {samples} from '../../core/line.js';
import {COLOURS,PATTERN,boundsOf} from './builder.js';
import {insideShape,lineDistance,rectFrame,ringArea,ringDistance} from './geometry.js';

const owner=tile=>{const [w,n,e,s]=tile.bounds;return (x,z)=>x>=w && x<e && z>=n && z<s;};
const clockwise=ring=>ringArea(ring)<0?ring:ring.slice().reverse();

/** Timber or concrete edge round a play surface. */
export function buildBorder({ring,style,access=[],chips=false},{build,tile}) {
  const own=owner(tile),timber=style==='timber',w=timber?.09:.075,top=timber?.16:.045;
  // A few pockets of loose fill either side of the border. These quads
  // share the timber draw and dissolve with the last of the chip relief.
  const random=chips?rng(ring.length*71):null;
  let spills=0;
  for (let i=0;i<ring.length;i++) {
    const a=ring[i],b=ring[(i+1)%ring.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);
    if (l<.05) continue;
    const n=Math.max(1,Math.round(l/2.4));
    for (let k=0;k<n;k++) {
      const p=[a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n],q=[a[0]+(b[0]-a[0])*(k+1)/n,a[1]+(b[1]-a[1])*(k+1)/n],mx=(p[0]+q[0])/2,mz=(p[1]+q[1])/2;
      if (random && spills<6 && l/n>1 && random()<.38) {
        spills++;
        for (let j=0;j<8;j++) {
          const u=random()*.36-.18,v=(random()<.5?-1:1)*(.125+.22*random()**2);
          const x=mx+((b[0]-a[0])*u-(b[1]-a[1])*v)/l,z=mz+((b[1]-a[1])*u+(b[0]-a[0])*v)/l;
          const t=random()*Math.PI,dx=Math.cos(t),dz=Math.sin(t),r=.022+.031*random(),c=.6+.65*random();
          if (!own(x,z) || access.some(w=>lineDistance(x,z,w.points)<w.half+.06)) continue;
          const y=tile.height(x,z)+.011;
          const at=(a,b)=>[x+dx*a-dz*b,y+.3*b,z+dz*a+dx*b];
          build.quad(at(-r,.009),at(r,.013),at(r*.72,-.011),at(-r,-.008),
            [[0,0],[1,0],[1,1],[0,1]],[.31*c,.19*c,.095*c],0,12);
        }
      }
      if (!own(mx,mz) || access.some(w=>lineDistance(mx,mz,w.points)<w.half+l/n*.5)) continue;
      const g=Math.max(tile.height(...p),tile.height(...q)),lo=Math.min(tile.height(...p),tile.height(...q));
      build.box(mx,mz,(b[0]-a[0])/l,(b[1]-a[1])/l,l/n/2+(timber?.04:0),w,lo-.25,g+top,timber?COLOURS.timber:COLOURS.concrete,timber?PATTERN.timber:PATTERN.stone,{fade:260});
    }
  }
}

/** Coping, tiled walls and water of one pool. Owned by the tile holding its centre. */
export function buildPool({ring:source,depth,lap=[],observed,stripes=observed,well,rail},{build,tile,level}) {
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
    const face=(p,q,r,t,w,colour,pattern,fade)=>{
      // At mitred corners the outer edge can be longer than the inner
      // one. Project both onto the same axis so the 60 cm joints stay straight.
      const [x,z]=ring[i],[a,b]=ring[(i+1)%n],ux=(a-x)/(l || 1),uz=(b-z)/(l || 1);
      for (const [k,v] of [p,q,r,t].entries()) w[k][0]=s+(v[0]-x)*ux+(v[2]-z)*uz;
      facing(build,p,q,r,t,w,colour,pattern,fade);
    };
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
  const rim=ring.map(p=>vertex(p[0],p[1],usable?0:.85));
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
  const laneFrame=new Float32Array(P.length/3*4),laneSize=new Float32Array(laneFrame.length);
  // All basins use the same material. Keep measurements in metres in the
  // local frame, including pools where the lanes run across the short axis.
  const basin=new Float32Array(laneFrame.length),deep=new Float32Array(laneFrame.length),fence=new Float32Array(laneFrame.length);
  const f=rectFrame(source),g=stripes ?? f;
  const reach=(du,dv)=>{
    if (!rail) return 0;
    for (let d=du?f.hu:f.hv;d<Math.max(f.hu,f.hv)+30;d+=.5) {
      if (!insideShape(...f.at(du*d,dv*d),{outer:rail,holes:[]})) return d;
    }
    return 0;
  };
  const sides=[reach(-1,0),reach(0,-1),reach(1,0),reach(0,1)];
  for (let i=0;i<P.length/3;i++) {
    const x=P[i*3],z=P[i*3+2],dx=x-g.x,dz=z-g.z;
    if (stripes) laneFrame.set([dx*g.ux+dz*g.uz,(dz*g.ux-dx*g.uz-g.first)/g.pitch,g.width/g.pitch,g.count],i*4);
    laneSize.set([g.hu,g.pitch ?? 1,g.ux,g.uz],i*4);
    basin.set([...f.local(x,z),f.ux,f.uz],i*4);
    if (well) deep.set(well,i*4);
    fence.set(sides,i*4);
  }
  return {extra:{aLaneFrame:{array:laneFrame,itemSize:4},aLaneSize:{array:laneSize,itemSize:4},
    aBasin:{array:basin,itemSize:4},aWell:{array:deep,itemSize:4},aRail:{array:fence,itemSize:4}},material:'recPool',position:P,normal:N,uv:new Float32Array(uv),color:null,index:new Uint32Array(index),castShadow:false,receiveShadow:true,lod:'all',bounds:boundsOf(P)};
}
// Quad turned to face up or away from the pool as needed: both candidates tested against the wanted side.
function facing(build,a,b,c,d,uv,colour,pattern,fade) {
  const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[d[0]-a[0],d[1]-a[1],d[2]-a[2]],ny=u[2]*v[0]-u[0]*v[2];
  const flat=Math.abs(a[1]-c[1])<1e-6;
  if (flat && ny<0) build.quad(a,d,c,b,[uv[0],uv[3],uv[2],uv[1]],colour,pattern,fade);
  else build.quad(a,b,c,d,uv,colour,pattern,fade);
}

// Docks belong to the water kit.
export {buildDock} from '../water/docks.js';
