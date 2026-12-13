// Level-deck garages (plan.js planFlat): decks one over another on columns, open between precast spandrels at every deck
// edge along the real outline, a stair core, lamps, stalls and parked cars as the ramped kit. Their inner speed ramps are not built.
import earcut from 'earcut';
import {FINISH} from '../buildings/style.js';
import {rng,hashPoint} from '../../core/rng.js';
import {deckParking} from './occupancy.js';
import {fixedOf} from '../../core/fixed.js';
import {DEPTH,PITCH,SLAB,SPANDREL,flatStalls} from './plan.js';
import {NEAR,Surface,box,column,core,entrance,face,parkCar,parkOf,rail,stallPaint} from './build.js';

const inside=(ring,x,z)=>{
  let c=false;
  for (let i=0,j=ring.length-1;i<ring.length;j=i++) {const [ax,az]=ring[j],[bx,bz]=ring[i];if ((az>z)!==(bz>z) && x<(bx-ax)*(z-az)/(bz-az)+ax) c=!c;}
  return c;
};
/** The outline's edges, each with its own frame: u along it, v inward, y over the garage floor. */
function edgesOf(ring,floor) {
  const out=[];
  for (let i=0;i<ring.length;i++) {
    const a=ring[i],b=ring[(i+1)%ring.length],len=Math.hypot(b[0]-a[0],b[1]-a[1]);
    if (len<.5) continue;
    const tx=(b[0]-a[0])/len,tz=(b[1]-a[1])/len,mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2,k=inside(ring,mx-tz*.3,mz+tx*.3)?1:-1,nx=-tz*k,nz=tx*k;
    const W=(u,v,y)=>[a[0]+tx*u+nx*v,floor+y,a[1]+tz*u+nz*v];
    out.push({a,len,tx,tz,nx,nz,W,out:(du,dv)=>[tx*du+nx*dv,0,tz*du+nz*dv],f:{world:(u,v)=>[a[0]+tx*u+nx*v,a[1]+tz*u+nz*v]}});
  }
  return out;
}
const trianglesOf=ring=>{const t=earcut(ring.flat());return Array.from({length:t.length/3},(_,i)=>[ring[t[i*3]],ring[t[i*3+1]],ring[t[i*3+2]]]);};

/** The standing part, into the buildings sink: spandrels at every deck edge, undersides, columns, core, door, lamps. */
export function flatShell(sink,lay,tile,colour) {
  const {g,f,W,floor,ring}=lay,top=g.levels*g.fh,fh=g.fh;
  const random=rng(hashPoint(...fixedOf(f.cx,f.cz,tile.origin),191)),cable=random()<.3;
  const shell=sink.buf('bldgTrim'),inner=sink.near('bldgTrim',NEAR),concrete=[FINISH.concrete,0],dim=[FINISH.concrete,NEAR],lamp=[FINISH.lamp,NEAR];
  const brick=colour[0]>colour[2]*1.5,tone=brick?colour:[.42,.41,.385],bare=[.3,.3,.29],under=[.087,.092,.098];
  const out=(du,dv)=>{const [x,z]=f.dir(du,dv);return [x,0,z];};
  for (const [a,b,c] of trianglesOf(ring)) for (let k=1;k<=g.levels;k++) face(shell,[a,b,c].map(q=>[q[0],floor+k*fh-SLAB,q[1]]),under,concrete,[0,-1,0],true);
  const [dx,dz]=f.world(g.entrance.u,g.entrance.v),half=g.entrance.width/2;
  for (const e of edgesOf(ring,floor)) {
    // The street door breaks the ground-floor wall where it meets this edge.
    const s=(dx-e.a[0])*e.tx+(dz-e.a[1])*e.tz,off=Math.abs((dx-e.a[0])*e.nx+(dz-e.a[1])*e.nz),gap=off<1.5 && s>half && s<e.len-half?[s-half,s+half]:null;
    for (let k=0;k<=g.levels;k++) for (const [ua,ub] of k===0 && gap?[[0,gap[0]],[gap[1],e.len]]:[[0,e.len]])
      if (ub-ua>.3) rail(sink,shell,e.W,e.out,{ua,ub,v:0,o:-1,ya:k*fh,yb:k*fh},tone,concrete,cable && k>0);
    // Where the ground falls away below the street door, a plinth down to it.
    const ground=tile.height ?? tile.rawHeight,ga=ground(...e.a)-floor,gb=ground(...e.f.world(e.len,0))-floor;
    if (Math.min(ga,gb)<-.5) face(shell,[e.W(0,0,Math.min(ga,-.55)-.3),e.W(e.len,0,Math.min(gb,-.55)-.3),e.W(e.len,0,-.55),e.W(0,0,-.55)],tone,concrete,e.out(0,-1));
    const n=Math.max(1,Math.round(e.len/8.4));
    for (let i=0;i<n;i++) {
      const at=e.len*i/n,inDoor=gap && at>gap[0]-.35 && at<gap[1]+.35;
      column(sink,shell,e.W,e.f,at,.5,inDoor?fh-SLAB:-.4,top+SPANDREL-.05,bare,concrete);
    }
  }
  const [c0,d0,c1,d1]=g.core;
  core(sink,shell,W,f,out,c0,d0,c1,d1,top+3.2,bare,concrete);
  entrance(sink,inner,W,f,{...g.entrance,end:0},g,lamp,dim);
  // Lamps on the roof deck down the middle, and under each deck over the aisles.
  const vc=(g.v0+g.v1)/2,[ax,az]=f.dir(1,0);
  for (let u=g.u0+g.turn;u<g.u1-4;u+=24) {
    const [x,,z]=W(u,vc,top);
    sink.instance('lamp.lot',x,floor+top,z,Math.atan2(ax,az));
    sink.colliders.push({type:'cylinder',kind:'post',x,z,r:.18,y0:floor+top,y1:floor+top+7.8});
  }
  const aisles=[...new Set(g.rows.map(r=>Math.round((r.v-r.fv*(DEPTH/2+3.1))*10)/10))];
  for (let k=0;k<g.levels;k++) for (const v of aisles) for (let u=g.u0+6;u<g.u1-4;u+=16.8) {
    const over=(k+1)*fh-SLAB;
    box(inner,(s,yy,o)=>W(u+s,v+o,yy),-.6,.6,over-.12,over-.04,-.15,.15,[1,.96,.86],lamp,'u');
  }
  return true;
}

/** Decks, paint and parked cars of a level-deck garage inside bounds, as floorsOf. */
export function flatFloors(lay,p,tile,bounds,id) {
  const {g,f,W,floor,ring}=lay,fh=g.fh,within=(x,z)=>x>=bounds[0] && x<bounds[2] && z>=bounds[1] && z<bounds[3];
  const decks=new Surface('apron'),paint=new Surface('paint'),occupant=deckParking(tile,g);
  const tris=trianglesOf(ring);
  for (let k=0;k<=g.levels;k++) for (const t of tris) decks.clipped(t.map(q=>[q[0],floor+k*fh,q[1]]),bounds);
  const instances=[],colliders=[],park=parkOf(p),sink={instance:(...q)=>instances.push(q),colliders};
  const garage=2+hashPoint(...fixedOf(f.cx,f.cz,tile.origin),197)%8388608;
  // A stall stands only where all of it is on the deck, inside the spandrels.
  const room=s=>[[-1,-1],[1,-1],[1,1],[-1,1]].every(([a,b])=>{const [x,z]=f.world(s.u+a*(PITCH/2-.1),s.v+b*(DEPTH/2-.1));return inside(ring,x,z) && inside(ring,...f.world(s.u+a*(PITCH/2+.3),s.v+b*(DEPTH/2+.3)));});
  for (let k=0;k<=g.levels;k++) for (const s of flatStalls(g,k)) {
    const [x,,z]=W(s.u,s.v,0);
    if (!within(x,z) || !room(s)) continue;
    stallPaint(paint,W,s,k*fh,0);
    const random=occupant(x,z,k,k===g.levels,s);
    if (random) parkCar(sink,W,f,{...s,y:k*fh,lean:0,garage,under:k<g.levels},park,random);
  }
  const floors=decks.packet(id),out={meshes:[floors,paint.packet(id)].filter(Boolean),colliders,instances:[]};
  if (instances.length) out.instances.push({kind:'car.parked',count:instances.length,data:Float32Array.from(instances.flatMap(([,x,y,z,yaw,sx,sy,sz,v,c,e])=>[x,y,z,yaw,sx,sy,sz,v,...c,e]))});
  return out;
}
