// Worker side: everything the water kit adds after the ground exists.
import {STRIDE} from '../../core/packets.js';
import {Build,COLOURS,PATTERN} from '../recreation/builder.js';
import * as clip from '../ground/clip.js';
import {assembleDock,planDocks} from './docks.js';
import {planMoorings} from './moorings.js';
import {SHORE} from './shore.js';

export function generateWater(tile) {
  const plan=tile.water;
  if (!plan) return {meshes:[],instances:[],colliders:[],meta:{}};
  const rows=new Map(),colliders=[],decks=new Build(620),stone=new Build(520),parts=[];
  const put=({kind,x,y,z,yaw=0,sx=1,sy=1,sz=1,variant=0,tint=[1,1,1],extra=0})=>{
    if (!rows.has(kind)) rows.set(kind,[]);
    rows.get(kind).push(x,y,z,yaw,sx,sy,sz,variant,tint[0],tint[1],tint[2],extra);
  };
  const collide=c=>colliders.push(c),docks=planDocks(tile,plan);
  for (const d of docks) {
    const start=decks.i.length;
    assembleDock(d,{tile,plan,build:decks,put,collide});
    if (decks.i.length>start) parts.push({id:d.id,start,count:decks.i.length-start});
  }
  const meta=planMoorings(tile,plan,docks,{put,collide});
  seawalls(tile,plan,stone,collide);
  const deck=decks.packet('waterDock');
  if (deck) deck.parts=parts;
  return {meshes:[deck,stone.packet('recBuild')].filter(Boolean),
    instances:[...rows].map(([kind,d])=>({kind,count:d.length/STRIDE,data:new Float32Array(d)})),colliders,
    meta:{...meta,spots:lifeSpots(tile,plan,docks)}};
}

// A face and a cap along every stretch of shore that is walled.
function seawalls(tile,plan,build,collide) {
  const [w,n,e,s]=tile.bounds,own=(x,z)=>x>=w && x<e && z>=n && z<s;
  for (const ring of plan.regions.all) {
    const points=clip.fromRing(ring);
    for (let i=0;i<points.length;i++) {
      const a=points[i],b=points[(i+1)%points.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]),k=Math.max(1,Math.ceil(l/3));
      if (l<.05) continue;
      for (let j=0;j<k;j++) {
        const p=[a[0]+(b[0]-a[0])*j/k,a[1]+(b[1]-a[1])*j/k],q=[a[0]+(b[0]-a[0])*(j+1)/k,a[1]+(b[1]-a[1])*(j+1)/k],mx=(p[0]+q[0])/2,mz=(p[1]+q[1])/2;
        if (!own(mx,mz) || SHORE[plan.shore.at(mx,mz)]!=='wall') continue;
        const level=plan.level(mx,mz),dx=(b[0]-a[0])/l,dz=(b[1]-a[1])/l;
        if (Number.isNaN(level)) continue;
        let nx=dz,nz=-dx; // toward land
        if (plan.distance(mx+nx*.6,mz+nz*.6)<plan.distance(mx-nx*.6,mz-nz*.6)) {nx=-nx;nz=-nz;}
        const behind=Math.max(tile.height(mx+nx*1.5,mz+nz*1.5),level+.35);
        // A street on its bank needs no wall of its own.
        if (tile.clearance(mx,mz)<.9 && tile.surfaceAt(mx+nx*2,mz+nz*2)==='road') continue;
        const top=Math.min(behind+.1,level+1.6),x=mx+nx*.12,z=mz+nz*.12;
        build.box(x,z,dx,dz,l/k/2+.02,.2,level-1.5,top,COLOURS.concrete,PATTERN.block,{fade:520});
        collide({type:'prism',kind:'wall',y0:level-1.5,y1:top,ring:[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[x+dx*u*l/k/2-dz*v*.2,z+dz*u*l/k/2+dx*v*.2])});
      }
    }
  }
}

/** Where life may happen: open water for boats, dock ends for anglers, beaches for swimmers. */
function lifeSpots(tile,plan,docks) {
  const [w,n,e,s]=tile.bounds,own=(x,z)=>x>=w && x<e && z>=n && z<s,out=[];
  for (let z=n+32;z<s;z+=64) for (let x=w+32;x<e;x+=64) {
    const d=plan.distance(x,z);
    if (d<-9) out.push({type:'open',x,z,y:plan.level(x,z),room:Math.min(55,-d),fetch:Math.round(plan.fetch(x,z)),kind:plan.kindAt(x,z)});
  }
  for (const d of docks) {
    if (d.home) {const x=d.home.base.x+d.home.dx*(d.home.reach-.7),z=d.home.base.z+d.home.dz*(d.home.reach-.7);if (own(x,z)) out.push({type:'dock',x,z,yaw:Math.atan2(d.home.dx,d.home.dz),y:plan.level(x,z)+d.rise});}
    else if (d.points) {
      const a=d.points[0],b=d.points.at(-1),end=plan.distance(...a)<plan.distance(...b)?a:b,other=end===a?d.points[1]:d.points.at(-2),l=Math.hypot(end[0]-other[0],end[1]-other[1]) || 1,x=end[0]-(end[0]-other[0])/l*.8,z=end[1]-(end[1]-other[1])/l*.8;
      if (own(x,z) && plan.distance(...end)<-3) out.push({type:'dock',x,z,yaw:Math.atan2(end[0]-other[0],end[1]-other[1]),y:plan.level(x,z)+d.rise});
    }
  }
  const {shore}=plan;
  for (let k=0;k<shore.data.length;k++) if (SHORE[shore.data[k]]==='beach') {
    const x=shore.origin[0]+(k%shore.cols)*shore.cell,z=shore.origin[1]+Math.floor(k/shore.cols)*shore.cell,d=plan.distance(x,z);
    if (own(x,z) && Math.abs(d)<5) {const g=plan.distance(x+4,z)-plan.distance(x-4,z),q=plan.distance(x,z+4)-plan.distance(x,z-4),l=Math.hypot(g,q) || 1;out.push({type:'beach',x:x-g/l*d,z:z-q/l*d,y:plan.level(x,z),nx:-g/l,nz:-q/l});}
  }
  return out;
}
