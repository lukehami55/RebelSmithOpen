// Worker side: everything the water kit adds after the ground exists.
import {STRIDE} from '../../core/packets.js';
import {Build} from '../recreation/builder.js';
import {assembleDock,docksOf} from './docks.js';
import {planMoorings} from './moorings.js';
import {buildWalls} from './walls.js';
import {buildWorks} from './works.js';
import {SHORE} from './shore.js';
import {clearOf} from './brink.js';
import {fallsOf} from './falls.js';

export function generateWater(tile) {
  const plan=tile.water;
  if (!plan) return {meshes:[],instances:[],colliders:[],meta:{}};
  const rows=new Map(),colliders=[],decks=new Build(620),stone=new Build(520),parts=[];
  const put=({kind,x,y,z,yaw=0,sx=1,sy=1,sz=1,variant=0,tint=[1,1,1],extra=0})=>{
    if (!rows.has(kind)) rows.set(kind,[]);
    rows.get(kind).push(x,y,z,yaw,sx,sy,sz,variant,tint[0],tint[1],tint[2],extra);
  };
  const collide=c=>colliders.push(c),docks=docksOf(tile);
  for (const d of docks) {
    const start=decks.i.length;
    assembleDock(d,{tile,plan,build:decks,put,collide});
    if (decks.i.length>start) parts.push({id:d.id,start,count:decks.i.length-start});
  }
  const meta=planMoorings(tile,plan,docks,{put,collide});
  const walls=buildWalls(tile,plan,stone,collide);
  buildWorks(tile,plan,stone,put,collide);
  const deck=decks.packet('waterDock');
  if (deck) deck.parts=parts;
  return {meshes:[deck,walls,stone.packet('recBuild')].filter(Boolean),
    instances:[...rows].map(([kind,d])=>({kind,count:d.length/STRIDE,data:new Float32Array(d)})),colliders,
    meta:{...meta,spots:lifeSpots(tile,plan,docks),brinks:brinksIn(tile,plan)}};
}

// Each tile tells of the steps that are its own.
const brinksIn=(tile,plan)=>{const [w,n,e,s]=tile.bounds;return fallsOf(tile,plan).brinks.filter(b=>b.x>=w && b.x<e && b.z>=n && b.z<s);};
/** Where life may happen: open water for boats, dock ends for anglers, beaches for swimmers. */
function lifeSpots(tile,plan,docks) {
  const [w,n,e,s]=tile.bounds,own=(x,z)=>x>=w && x<e && z>=n && z<s,{brinks}=fallsOf(tile,plan),out=[];
  for (let z=n+32;z<s;z+=64) for (let x=w+32;x<e;x+=64) {
    const d=plan.distance(x,z);
    if (d<-9 && clearOf(brinks,x,z)>0) out.push({type:'open',x,z,y:plan.level(x,z),room:Math.min(55,-d),fetch:Math.round(plan.fetch(x,z)),kind:plan.kindAt(x,z)});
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
    if (own(x,z) && Math.abs(d)<5 && clearOf(brinks,x,z)>0) {const g=plan.distance(x+4,z)-plan.distance(x-4,z),q=plan.distance(x,z+4)-plan.distance(x,z-4),l=Math.hypot(g,q) || 1;out.push({type:'beach',x:x-g/l*d,z:z-q/l*d,y:plan.level(x,z),nx:-g/l,nz:-q/l});}
  }
  return out;
}
