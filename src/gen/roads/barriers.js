// Builds what roads/medians.js planned: one continuous concrete barrier or raised median per road pair, following
// the ground and the decks, sloped into the pavement at its ends; or a steel one in a grass median (double-faced W-beam on posts 1.9 m apart,
// or three high-tension cables on posts 3.2 m apart), turned down into the ground at its ends.
import {roadLook} from '../../core/roadlook.js';
import {wallEdge,BARE_TOP} from './retaining.js';
import {MeshBuilder} from '../../core/packets.js';
import {rise,TAPER} from './medians.js';
import {TOP,guardPost,wBeam} from './guard-rail.js';

const TALL=.82,CURB=.16,STEEL=[.3,.31,.31],POST=[.25,.258,.26];
// Post spacing, post height, and the rails: [height of the middle, height, depth] each.
const STEELS={guard:{every:1.905,post:.72,rails:[[TOP-.156,.312,.083]],face:.275},cable:{every:3.2,post:.86,rails:[[.53,.025,.025],[.65,.025,.025],[.77,.025,.025]],face:0}};
// [half width, height] from the foot of the near face to the middle of the top.
const BARRIER=[[.31,-.22],[.31,.08],[.19,.33],[.11,TALL],[-.02,TALL]];

/** half profile of one sample: [[offset from the middle toward the carriageway, height]] */
function section(kind,p) {
  if (kind==='barrier') {const k=rise(p.in);return BARRIER.map(([o,h])=>[o,h<0?h:h*k]);}
  // A raised median keeps a gutter's width clear of the lanes; its nose comes to a point.
  const w=Math.max(.3,p.gap/2-.32)*Math.min(1,.12+p.in/2.6);
  return [[w,-.2],[w,CURB-.03],[w-.05,CURB],[-.03,CURB+.01]];
}

export function medianBarriers(medians,tile,field,structures) {
  const [w,n,e,s]=tile.bounds,mesh=new MeshBuilder('bridge',{castShadow:true}),colliders=[],edges=[];
  // A barrier says how high above the road and how far under its top each corner is (gen/rails/materials.js): rain runs down it, dirt is thrown up.
  const quad=(wall,...pts)=>{mesh.quad(...pts);for (const p of pts) edges.push(wall?p[3]:0,wall?p[4]:0);};
  // Both halves take the higher of the two surfaces that meet under them, so they never part where one abutment stands before the other.
  const deck=(e,x,z)=>e?.bridge && structures?.has(e)?structures.height(e,x,z)+.01:null;
  const level=(p,x,z)=>{
    const a=deck(p.edge,x,z) ?? field.base(x,z),b=deck(p.near,x,z) ?? field.base(x,z);
    return Math.abs(a-b)<1.6?Math.max(a,b):a;
  };
  const steel=new MeshBuilder('bridgeSteel',{color:true,castShadow:true});
  for (const {kind,list} of medians?.runs ?? []) {
    if (STEELS[kind]) {steelRun(STEELS[kind],list,tile.bounds,field,steel,colliders);continue;}
    const put=list.map(p=>{
      const x=p.x+p.dz*p.o,z=p.z-p.dx*p.o;
      return {p,x,z,section:section(kind,p),y:NaN};
    });
    const height=q=>Number.isNaN(q.y)?q.y=level(q.p,q.x,q.z):q.y;
    // Toward the carriageway is to the right of travel from the middle.
    const at=(q,[o,h])=>[q.x-q.p.dz*o,q.y+h,q.z+q.p.dx*o,Math.max(0,h)+.4,q.section.at(-1)[1]-h+BARE_TOP];
    for (let i=1;i<put.length;i++) {
      const a=put[i-1],b=put[i],mx=(a.x+b.x)/2,mz=(a.z+b.z)/2,l=Math.hypot(b.x-a.x,b.z-a.z);
      if (mx<w || mx>=e || mz<n || mz>=s || l<.05) continue;
      height(a);height(b);
      for (let k=1;k<a.section.length;k++) quad(kind==='barrier',at(a,a.section[k]),at(a,a.section[k-1]),at(b,b.section[k-1]),at(b,b.section[k]));
      if (i===1 || i===put.length-1) {
        // The sloped end is closed.
        const q=i===1?a:b,face=[...q.section.map(v=>at(q,v)),at(q,[-.02,-.22])];
        for (let k=1;k+1<face.length;k++) {const t=i===1?[face[0],face[k+1],face[k]]:[face[0],face[k],face[k+1]];quad(kind==='barrier',t[0],t[1],t[2],t[2]);}
      }
      if (kind!=='barrier') continue;
      const tall=TALL*Math.min(rise(a.p.in),rise(b.p.in));
      if (tall>.22) colliders.push({type:'prism',kind:'wall',material:'concrete',y0:Math.min(a.y,b.y)-.25,y1:Math.max(a.y,b.y)+tall,
        ring:[[a.x,a.z],[b.x,b.z],[b.x-b.p.dz*.28,b.z+b.p.dx*.28],[a.x-a.p.dz*.28,a.z+a.p.dx*.28]]});
    }
  }
  const cast=mesh.packet();
  if (cast && roadLook('worn')) cast.extra={aWallEdge:wallEdge(edges)};
  return {meshes:[cast,steel.packet()].filter(Boolean),colliders};
}

/** A box from a to b (world points at its bottom middle), w across and h tall, its sides square to the run. */
function bar(mesh,a,b,w,h,color) {
  const dx=b[0]-a[0],dz=b[2]-a[2],l=Math.hypot(dx,dz) || 1,sx=-dz/l*w/2,sz=dx/l*w/2;
  const c=(p,i,y)=>[p[0]+sx*i,p[1]+y,p[2]+sz*i],P=[c(a,-1,0),c(a,1,0),c(a,1,h),c(a,-1,h)],Q=[c(b,-1,0),c(b,1,0),c(b,1,h),c(b,-1,h)];
  for (let k=0;k<4;k++) {const n=(k+1)%4;mesh.quad(P[k],P[n],Q[n],Q[k],null,color);}
  mesh.quad(P[3],P[2],P[1],P[0],null,color);mesh.quad(Q[0],Q[1],Q[2],Q[3],null,color);
}
function steelRun(spec,list,[w,n,e,s],field,mesh,colliders) {
  const pts=list.map(p=>{const x=p.x+p.dz*p.o,z=p.z-p.dx*p.o;return {p,x,z,y:field.base(x,z),sunk:spec.face>0 && field.base(p.x+p.dz*p.half,p.z-p.dx*p.half)-field.base(x,z)>1.6};});
  const own=(x,z)=>x>=w && x<e && z>=n && z<s;
  let along=0,next=spec.every/2;
  for (let i=1;i<pts.length;i++) {
    const a=pts[i-1],b=pts[i],l=Math.hypot(b.x-a.x,b.z-a.z);
    if (l<.05) continue;
    // Rails turn down into the ground over the last few metres.
    const ka=Math.min(1,a.p.in/TAPER),kb=Math.min(1,b.p.in/TAPER);
    // At the bottom of a deep median nobody is stopped by a rail: it stands at the top of the bank (roadside.js).
    if (own((a.x+b.x)/2,(a.z+b.z)/2) && !a.sunk && !b.sunk) {
      const ox=-(b.z-a.z)/l,oz=(b.x-a.x)/l;
      if (spec.face) for (const side of [-1,1]) {
        const f=[ox*side,oz*side];
        wBeam(mesh,[a.x,a.y,a.z],[b.x,b.y,b.z],f,f,{ta:.05+(TOP-.05)*ka,tb:.05+(TOP-.05)*kb,sa:.3+.7*ka,sb:.3+.7*kb,o:spec.face});
      } else for (const [mid,h,d] of spec.rails) {
        bar(mesh,[a.x,a.y+mid*ka-h/2*ka,a.z],[b.x,b.y+mid*kb-h/2*kb,b.z],d,Math.max(.02,h*Math.min(ka,kb)),STEEL);
      }
      const top=Math.max(...spec.rails.map(([m,h])=>m+h/2));
      if (Math.min(ka,kb)>.3) colliders.push({type:'prism',kind:'wall',material:'metal',y0:Math.min(a.y,b.y)-.2,y1:Math.max(a.y,b.y)+top,
        ring:[[a.x+ox*.34,a.z+oz*.34],[b.x+ox*.34,b.z+oz*.34],[b.x-ox*.34,b.z-oz*.34],[a.x-ox*.34,a.z-oz*.34]]});
    }
    for (;next<=along+l;next+=spec.every) {
      const t=(next-along)/l,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t,y=a.y+(b.y-a.y)*t,k=Math.min(1,(a.p.in+(b.p.in-a.p.in)*t)/TAPER);
      if (!own(x,z) || k<.15 || a.sunk || b.sunk) continue;
      if (spec.face) {
        // Steel posts with a block to either side carry the two beams back to back.
        const f=[-(b.z-a.z)/l,(b.x-a.x)/l];
        for (const side of [-1,1]) {const g=f.map(v=>v*side);guardPost(mesh,[x+g[0]*spec.face,y,z+g[1]*spec.face],g,side>0?{rail:'w',post:'steel'}:{rail:'w',post:'none'},.05+(TOP-.05)*k);}
        continue;
      }
      const ux=(b.x-a.x)/l*.04,uz=(b.z-a.z)/l*.04;
      bar(mesh,[x-ux,y-.1,z-uz],[x+ux,y-.1,z+uz],.08,.1+spec.post*k,POST);
    }
    along+=l;
  }
}
