// How many vehicles there are, and where they come from: every lane the player could reach holds its share for the hour
// (demand.js), filled when it comes within reach, fed where the network begins, nudged back toward its share now and then,
// and only ever where nobody can see a car appear or go.
import {capacityOf,densityOf,flowOf,pickType,weekendNow,laneContext} from './demand.js';
import {binShare,onRound,roundShare,schoolShare} from './rounds.js';
import {SPECS} from '../vehicles/specs.js';
import {discOverlap} from '../physics/shapes.js';

const CHECK=1.2; // seconds between looks at a lane
// A frame looks at no more lanes than its share of a frame this long (seconds), and starts nothing new after WORK ms: were it to do more in
// a slow frame, one slow frame would make the next. A lane looked at late is told how late (at most LATE seconds), so its flow stays right.
const SHARE=1/15,WORK=1.5,LATE=5;

export function createPopulation({index,cars,camera,world,fleet,R,hour,cap,stats,rigOf,make,drop,visible,SIM,SEEN,riding=()=>true,here}) {
  let pool=[],poolAt=-99,turn=0,clock=0,half=null,demandKey='',weekend=weekendNow();
  function typeFor(lane) {
    if (lane.useAt!==index.rebuilt) {
      const {kind,stops}=laneContext(lane,world.source?.tiles?.values?.(),index);
      lane.localUse=kind;lane.busStops=stops;
      lane.useAt=index.rebuilt;
    }
    if (onRound(lane)) {
      const h=hour(),r=R(),school=lane.busStops?0:schoolShare(h,weekend);
      if (r<school) return 'schoolbus';
      if (r<school+roundShare(h,weekend)) return 'van';
      if (r>1-binShare(h,weekend)) return 'garbage';
    }
    return pickType(lane,hour(),R,weekend,riding(),here?.());
  }
  const p={x:0,y:0,z:0,dx:0,dz:0,i:0},gauss=()=>(R()+R()+R()-1.5)*1.15;
  /** Room on the lane at s for a car arriving at speed v. */
  function clearAt(lane,s,gap=13) {
    for (const o of lane.cars) if (o.s>s-gap-4 && o.s-o.len<s+gap) return false;
    return true;
  }
  const foot={depth:0,nx:0,nz:0,px:0,pz:0};
  /** Can a car be put here without anyone seeing it come, and without it standing in something? */
  function canStand(lane,s,free,L=5) {
    if (index.byId.get(lane.id)!==lane) return false; // a tile left since the pool was made
    if (lane.stopAt>0 && s>=lane.stopAt) return false;
    if (lane.railStops?.some(q=>s>q.stop-3 && s-L<q.clear)) return false;
    index.at(lane,s,p);
    const c=camera.position,d=Math.hypot(p.x-c.x,p.z-c.z);
    if (d>SIM || d<(free?14:40)) return false;
    if (!(world.ready?.(p.x,p.z) ?? true)) return false;
    // The whole body, nose to tail, clear of everyone.
    for (let f=0;f<=L;f+=Math.max(2.5,L/4)) {const x=p.x-p.dx*f,z=p.z-p.dz*f;for (const o of cars) if (Math.abs(o.x-x)<12 && Math.abs(o.z-z)<12 && Math.hypot(o.x-x,o.z-z)<Math.min(o.len,6)/2+3.2) return false;}
    // Test the whole vehicle, including a trailer well behind the nose.
    // A legal parallel space or a garage one floor up leaves the lane free.
    let hit=false;
    const half=L/2,x=p.x-p.dx*half,z=p.z-p.dz*half,width=L>6?1.35:1.06;
    fleet.parkedNear(x,z,half+7,f=>{
      if (hit || Math.abs(f.y-p.y)>2.3) return;
      const dx=f.x-x,dz=f.z-z,s=Math.sin(f.yaw),c=Math.cos(f.yaw);
      const along=Math.abs(s*p.dx+c*p.dz),across=Math.abs(c*p.dx-s*p.dz);
      const length=(f.spec.front-f.spec.end)/2,w=f.spec.width/2;
      hit=Math.abs(dx*p.dx+dz*p.dz)<half+length*along+w*across+.3 &&
        Math.abs(dz*p.dx-dx*p.dz)<width+w*along+length*across+.2;
    });
    if (hit) return false;
    for (const col of world.colliders(x,z,half+1.5) ?? []) {
      if (col.gone || col.y0>p.y+1.6 || col.y1<p.y+.3) continue;
      const n=Math.max(1,Math.ceil((L-1.6)/1.5));
      for (let j=0;j<=n;j++) {
        const k=.8+(L-1.6)*j/n;
        if (discOverlap(col,p.x-p.dx*k,p.z-p.dz*k,width,foot)) return false;
      }
    }
    if (world.waterAt?.(p.x,p.z)?.depth>.3) return false;
    // Unseen nose to tail (a rig's trailer is 15 m behind its cab). Last, for a sight line costs more than all the rest.
    if (!free && d<SEEN+L+10) for (let i=0;i<=3;i++) if (visible(p.x-p.dx*L*i/3,p.y,p.z-p.dz*L*i/3)) return false;
    return true;
  }
  /** How many a lane holds at this hour, kept on the lane. */
  function demand(lane,h) {
    if (lane.demandKey===demandKey) return lane.want;
    lane.deadEnd??=!lane.isLink && lane.nextLanes?.length>0 && lane.nextLanes.every(l=>l.turn==='u');
    // Never more than its line lets through: more would only stand in a queue that grows.
    const q=flowOf(lane,h,weekend),c=capacityOf(lane)*.8;
    lane.q0=q;lane.q=Math.min(q,c);
    lane.k=densityOf(lane,h,weekend)*Math.min(1,c/q);
    lane.want=Math.min(lane.k,1/16)*lane.length;
    lane.demandKey=demandKey;
    return lane.want;
  }
  const poisson=m=>{let n=0,t=Math.exp(-Math.min(m,30)),p=R();while (p>t && n<60) {n++;p*=R();}return m>30?Math.round(m+gauss()*Math.sqrt(m)):n;};
  /** The lanes the player could come to see, nearest first, and how much of its demand each carries (`share`): where the
   * hour wants more cars than there may be, the nearest streets keep theirs whole and the far ones go without. */
  function refreshPool(cx,cz,frame) {
    const before=new Set(pool);
    pool=[...index.nearby(cx,cz,SIM)].filter(l=>!l.isLink && l.length>8 && l.cls!=='driveway' && l.service!=='driveway');
    for (const l of pool) {const m=l.points[l.points.length>>1];l.far=Math.hypot(m[0]-cx,m[2]-cz);}
    // Lanes from which there is no way on (a stub at the edge of what is made, a street without an end): who drives in stands there in
    // plain sight, so few are sent in (driver.js chooseNext). It works its way back a lane at each look.
    for (const l of pool) l.shut=l.far<SEEN-60 && l.nextLanes.every(o=>o.isLink?!o.nextLanes?.length || o.nextLanes[0].shut:o.shut);
    pool.sort((a,b)=>a.far-b.far);
    let sum=0,reach=SIM;
    const h=hour(),budget=cap()*.8;
    for (const l of pool) if ((sum+=demand(l,h))>budget) {reach=Math.max(160,l.far);break;}
    for (const l of pool) {l.share=Math.max(0,Math.min(1,(reach+60-l.far)/120))*(l.shut?.4:1);l.qCap=l.q*l.share;}
    for (const l of pool) before.delete(l);
    for (const l of before) {l.seen=false;l.share=0;} // left behind: filled again if it comes back
    poolAt=frame;
  }
  /** Share of a lane's flow that comes from lanes before it that carry theirs. */
  const fed=lane=>{let m=0;for (const p of lane.prevLanes) for (const q of p.isLink?p.prevLanes:[p]) m=Math.max(m,q.share ?? 0);return m;};
  /** Fill a lane that has just come within reach, as it would be at this hour. Out of time, the rest of its cars wait for the next frame. */
  function seed(lane,free,until=Infinity,n=poisson(demand(lane,hour())*(lane.share ?? 1))) {
    lane.seen=true;
    half=null;
    for (let k=0;k<n && cars.length<cap();k++) {
      if (k && performance.now()>=until) {half={lane,n:n-k};return;}
      const type=typeFor(lane),L=rigOf(type),s=L+2+R()*(lane.length-L-6);
      if (s<lane.length-2 && clearAt(lane,s,Math.max(7,L)) && canStand(lane,s,free,L)) {make(lane,s,type);stats.seeded++;}
    }
  }
  /** One look at a lane: flow in where the network begins, and keep it near its share. */
  function tend(lane,dt,until) {
    const share=lane.share ?? 1,want=demand(lane,hour())*share,have=lane.cars.length;
    if (!lane.seen) {seed(lane,false,until);return;}
    if (share<.05 && have && R()<dt/5) {
      // Beyond the streets kept full: whoever drives out there goes, unseen.
      const o=lane.cars[lane.cars.length-1];
      if (o.mode==='drive' && !o.kept && !visible(o.x,o.y,o.z)) drop(o);
      return;
    }
    if (cars.length>=cap()) return;
    // Near the limit, what is far gives way to what is near.
    if (cars.length>cap()*.8 && lane.far>420) return;
    // Where the network (or the part of it kept full) begins, cars come in at the lane's flow.
    const inflow=lane.q*share*(1-fed(lane));
    if (inflow>0 && R()<inflow/3600*dt*1.15) {const type=typeFor(lane),L=rigOf(type),s=Math.min(lane.length-2,L+1+R()*4);if (clearAt(lane,s,Math.max(10,L)) && canStand(lane,s,false,L)) make(lane,s,type);return;}
    // Elsewhere only a slow correction: the flow does the rest.
    const short=want-have;
    if (short>0 && R()<Math.min(1,short*dt/(lane.freeway?18:22))) {
      const type=typeFor(lane),L=rigOf(type),s=L+2+R()*(lane.length-L-6);
      if (s<lane.length-2 && clearAt(lane,s,Math.max(lane.speed>20?18:9,L)) && canStand(lane,s,false,L)) make(lane,s,type);
    } else if (have>want*1.6+1.2 && R()<dt/20) {
      let worst=null;
      for (const o of lane.cars) if (o.mode==='drive' && !o.kept && (!worst || Math.hypot(o.x-camera.position.x,o.z-camera.position.z)>Math.hypot(worst.x-camera.position.x,worst.z-camera.position.z))) worst=o;
      if (worst && !visible(worst.x,worst.y,worst.z)) drop(worst);
    }
  }

  return {
    clearAt,canStand,demand,
    get pool() {return pool;},
    set weekend(v) {weekend=v;demandKey='';},
    /** True once when the hour (to a tenth) has changed. */
    hourChanged(h) {const key=`${Math.round(h*10)}|${weekend}`;if (key===demandKey) return false;demandKey=key;return true;},
    fill(cx,cz) {refreshPool(cx,cz,0);for (const lane of pool) seed(lane,true);},
    tick(dt,cx,cz,frame) {
      if (frame-poolAt>30) refreshPool(cx,cz,frame);
      if (!pool.length) return;
      clock+=dt;
      const n=Math.min(pool.length,Math.ceil(pool.length*Math.min(dt,SHARE)/CHECK)),until=performance.now()+WORK;
      if (half) {if (half.lane.seen && index.byId.get(half.lane.id)===half.lane) seed(half.lane,false,until,half.n);else half=null;}
      for (let k=0;k<n && !half && (!k || performance.now()<until);k++) {
        turn=(turn+1)%pool.length;
        const lane=pool[turn],since=Math.min(LATE,clock-(lane.lookAt ?? clock-CHECK));
        lane.lookAt=clock;
        tend(lane,since,until);
      }
    },
    reset() {for (const l of index.list) l.seen=false;pool=[];half=null;weekend=weekendNow();},
  };
}
