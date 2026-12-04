// Sheer edges: bulkheads, seawalls and quays. The face is part of the ground, drawn at every distance; coping, piles,
// fenders, bollards and ladders are kit pieces close by. What a wall is made of is one choice for a stretch of shore.
import {boundsOf,COLOURS,PATTERN} from '../recreation/builder.js';
import {hashPoint} from '../../core/rng.js';
import {fixedOf} from '../../core/fixed.js';
import * as clip from '../ground/clip.js';
import {CODE} from './kinds.js';
import {SHORE} from './shore.js';

const STEP=2.5,LEAST=.15,REACH=96;
const MAKES={concrete:{colour:COLOURS.concrete,pattern:PATTERN.plain,post:0},sheet:{colour:COLOURS.weathered,pattern:PATTERN.vinyl,post:0},
  timber:{colour:COLOURS.weathered,pattern:PATTERN.timber,post:1},block:{colour:COLOURS.block,pattern:PATTERN.block,post:0}};

/** Make of the wall at a point: one for some hundred metres of shore. Pure. */
export function makeOf(name,code,x,z,origin=null) {
  const h=hashPoint(...fixedOf(x,z,origin).map(v=>Math.floor(v/REACH)*REACH),17)%10;
  if (name==='quay') return 'concrete';
  if (code===CODE.ocean || code===CODE.bay || code===CODE.canal) return h<6?'concrete':h<8?'sheet':'timber';
  return h<3?'timber':h<6?'block':h<8?'sheet':'concrete';
}

/** Faces, the packet drawn with the ground. build: near pieces. */
export function buildWalls(tile,plan,build,collide) {
  const [w,n,e,s]=tile.bounds,own=(x,z)=>x>=w && x<e && z>=n && z<s,position=[],normal=[],index=[];
  for (const ring of plan.regions.all) {
    const points=clip.fromRing(ring);
    for (let i=0;i<points.length;i++) {
      const a=points[i],b=points[(i+1)%points.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]),k=Math.max(1,Math.ceil(l/STEP)),dx=(b[0]-a[0])/l,dz=(b[1]-a[1])/l;
      if (l<.02) continue;
      const mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;
      if (mx<w-l || mx>e+l || mz<n-l || mz>s+l) continue;
      let nx=dz,nz=-dx; // toward land
      if (plan.distance(mx+nx*.6,mz+nz*.6)<plan.distance(mx-nx*.6,mz-nz*.6)) {nx=-nx;nz=-nz;}
      for (let j=0;j<k;j++) {
        const p=[a[0]+(b[0]-a[0])*j/k,a[1]+(b[1]-a[1])*j/k],q=[a[0]+(b[0]-a[0])*(j+1)/k,a[1]+(b[1]-a[1])*(j+1)/k],x=(p[0]+q[0])/2,z=(p[1]+q[1])/2;
        if (!own(x,z) || plan.shore.sheer(x,z)<LEAST) continue;
        const level=plan.level(x,z);
        if (Number.isNaN(level)) continue;
        const tp=tile.height(...p)+.02,tq=tile.height(...q)+.02,foot=level-2.4;
        // Nor one that nothing stands behind.
        if (Math.max(tp,tq)<level+.12 || Math.max(tp,tq)-tile.height(x+nx*3.2,z+nz*3.2)>1.5) continue;
        const o=position.length/3;
        position.push(p[0],foot,p[1],q[0],foot,q[1],q[0],tq,q[1],p[0],tp,p[1]);
        for (let t=0;t<4;t++) normal.push(-nx,0,-nz);
        // Seen from the water: wound so that the outside faces it.
        if (dx*nz-dz*nx>0) index.push(o,o+2,o+1,o,o+3,o+2);else index.push(o,o+1,o+2,o,o+2,o+3);
        dress(tile,plan,build,collide,{x,z,dx,dz,nx,nz,len:l/k,level,top:(tp+tq)/2,tp,tq});
      }
    }
  }
  if (!index.length) return null;
  const P=new Float32Array(position);
  return {material:'concrete',position:P,normal:Int16Array.from(normal,v=>Math.round(v*32767)),uv:null,color:null,index:new Uint32Array(index),castShadow:false,receiveShadow:true,lod:'all',bounds:boundsOf(P)};
}

/** A length of coping that follows the ground from end to end: outer face, top and inner face. */
function coping(build,{x,z,dx,dz,nx,nz,len,tp,tq},half,rise) {
  // A little over at each end, so that lengths meet round a bend.
  const reach=len/2+half*.3,slope=(tq-tp)/len,at=(u,v,y)=>[x+dx*u+nx*v,(tp+tq)/2+slope*u+y,z+dz*u+nz*v],out=-.14,inn=half*2-.14,turned=dx*nz-dz*nx>0;
  const face=(a,b,c,d,w,h)=>{const uv=[[0,0],[w,0],[w,h],[0,h]];if (turned) build.quad(a,b,c,d,uv,COLOURS.concrete,PATTERN.plain,460);else build.quad(b,a,d,c,uv,COLOURS.concrete,PATTERN.plain,460);};
  face(at(reach,out,-.3),at(-reach,out,-.3),at(-reach,out,rise),at(reach,out,rise),reach*2,.3+rise);
  face(at(-reach,inn,-.3),at(reach,inn,-.3),at(reach,inn,rise),at(-reach,inn,rise),reach*2,.3+rise);
  face(at(reach,out,rise),at(-reach,out,rise),at(-reach,inn,rise),at(reach,inn,rise),reach*2,half*2);
}
function dress(tile,plan,build,collide,{x,z,dx,dz,nx,nz,len,level,top,tp,tq}) {
  const inX=x+nx*1.6,inZ=z+nz*1.6,behind=tile.surfaceAt(inX,inZ),code=plan.kindAt(x-nx*3,z-nz*3),name=SHORE[plan.shore.at(x,z)]==='quay' || behind==='parking' || behind==='hard'?'quay':'wall';
  const ring=(hu,v0,v1)=>[[-hu,v0],[hu,v0],[hu,v1],[-hu,v1]].map(([u,v])=>[x+dx*u+nx*v,z+dz*u+nz*v]);
  collide({type:'prism',kind:'wall',y0:level-2.4,y1:top+.1,ring:ring(len/2,-.1,.3)});
  if (Math.abs(tp-tq)>.5) return;
  const make=MAKES[makeOf(name,code,x,z,tile.origin)],cap=name==='quay'?.55:.28,seed=hashPoint(...fixedOf(x,z,tile.origin),9);
  // Coping stands a hand proud of the ground and a little out over the face.
  const street=behind==='road' && tile.clearance(x,z)<.9;
  if (!street) coping(build,{x,z,dx,dz,nx,nz,len,tp,tq},cap,name==='quay'?.16:.1);
  if (make!==MAKES.concrete) build.box(x-nx*.05,z-nz*.05,dx,dz,len/2+.02,.05,level-1.6,top-.05,make.colour,make.pattern,{fade:460});
  if (make.post && seed%2===0) build.box(x-nx*.2,z-nz*.2,dx,dz,.11,.11,level-1.8,top+.12,make.colour,PATTERN.timber,{fade:360});
  if (name!=='quay' || top-level<.9) return;
  // Boats lie here: timber fenders down the face, a bollard now and then.
  if (seed%3===0) build.box(x-nx*.16,z-nz*.16,dx,dz,.13,.14,level-.9,top-.1,COLOURS.timber,PATTERN.timber,{fade:420});
  if (seed%7===0 && plan.fetch(x-nx*12,z-nz*12)>70) {
    const bx=x+nx*.7,bz=z+nz*.7;
    build.box(bx,bz,dx,dz,.17,.17,top,top+.42,COLOURS.black,PATTERN.metal,{fade:260});
    build.box(bx,bz,dx,dz,.3,.2,top+.42,top+.52,COLOURS.black,PATTERN.metal,{fade:260});
  }
}
