// Nobody drives through anybody: each driver near the player looks along its own path for other vehicles off its lane
// (crossing, merging, turning) and for rubble, and gives way by who reaches whom first. Pure; no three.
import {lateral} from './driver.js';
import {aheadAt} from './path.js';

export function createGuard(index,world) {
  const p={x:0,y:0,z:0,dx:0,dz:0,i:0};
  /** Points of the path ahead of the bumper, every 3 m. */
  function routeOf(car) {
    const reach=Math.min(36,car.v*2.4+9),n=Math.ceil(reach/3),out=car.route ??=new Float32Array(26);
    let lane=car.lane,next=car.next,q=car.s,k=0;
    const side=lateral(car)+(car.pass ?? 0);
    // Standing still (at a light, in a queue), nothing it is worked out from has changed: the points are those of last time.
    // The lanes ahead are linked anew only when the index is (rebuilt counts it; heal runs then too).
    const was=car.routeOf;
    if (was && was.lane===lane && was.next===next && was.s===q && was.n===n && was.side===side && was.at===index.rebuilt) {car.routeN=was.k;return;}
    for (;k<n && k<13;k++) {
      if (!aheadAt(car,k*3,index,p)) break;
      out[k*2]=p.x-p.dz*side;out[k*2+1]=p.z+p.dx*side;
    }
    car.routeN=k;
    const keep=car.routeOf ??={lane:null,next:null,s:0,n:0,side:0,at:-1,k:0};
    keep.lane=car.lane;keep.next=car.next;keep.s=car.s;keep.n=n;keep.side=side;keep.at=index.rebuilt;keep.k=k;
  }
  /** Metres along a's path to where it first meets b's body, or Infinity. */
  function meets(a,b) {
    if (Math.abs(a.y-b.y)>2.4) return Infinity; // over or under, on another level
    const s=Math.sin(b.yaw),c=Math.cos(b.yaw),hl=b.len/2+.4,hw=b.width/2+a.width/2+.15,mz=(b.spec.front+b.spec.end)/2;
    const bx=b.x+s*mz,bz=b.z+c*mz;
    for (let k=0;k<a.routeN;k++) {
      const dx=a.route[k*2]-bx,dz=a.route[k*2+1]-bz,al=dx*s+dz*c,si=dx*c-dz*s;
      if (Math.abs(al)<hl && Math.abs(si)<hw) return k*3;
      // A two-wheeler can fit between two 3 m route samples. Check the
      // midpoint as well, keeping the correct lateral clearance beside it.
      if (k && b.spec.motorcycle) {
        const x=(dx+a.route[k*2-2]-bx)*.5,z=(dz+a.route[k*2-1]-bz)*.5;
        if (Math.abs(x*s+z*c)<hl && Math.abs(x*c-z*s)<hw) return k*3-1.5;
      }
    }
    return Infinity;
  }
  const cells=new Map(),used=[],C=40,key=(i,j)=>i*7919+j;
  /** Who stands where, once a frame. Only the cells filled last time are emptied (every cell ever used stays in the map). */
  function sort(crowd) {
    for (const list of used) list.length=0;
    used.length=0;
    for (const o of crowd) {
      const k=key(Math.floor(o.x/C),Math.floor(o.z/C));
      let list=cells.get(k);
      if (!list) cells.set(k,list=[]);
      if (!list.length) used.push(list);
      list.push(o);
    }
  }
  function crowdFor(car,best) {
    const ci=Math.floor(car.x/C),cj=Math.floor(car.z/C);
    for (let j=cj-1;j<=cj+1;j++) for (let i=ci-1;i<=ci+1;i++) for (const o of cells.get(key(i,j)) ?? []) {
      if (o===car || o===car.trailer || Math.abs(o.x-car.x)>48 || Math.abs(o.z-car.z)>48 || !o.routeN && o.mode!=='towed') continue;
      // The car in front in the same lane, or just into the next, is followed (driver.js leaderOf), not guarded against.
      if (o.mode==='drive' && !o.latT && !car.latT && (o.lane===car.lane && o.s>car.s || o.lane===car.next && car.next)) continue;
      const g=meets(car,o);
      if (g===Infinity) continue;
      // Whoever reaches the other's body later gives way; a tie goes to the one that came first.
      const h=meets(o,car);
      // ...unless the other is standing still: nobody drives into what does not move.
      if ((h<g-1.5 || Math.abs(h-g)<=1.5 && o.id>car.id && h!==Infinity) && !(o.v<1 && g<10)) continue;
      const gap=Math.max(.05,g-1.2),v=Math.max(0,o.v*Math.cos(o.yaw-car.yaw));
      if (!best || gap<best.gap) best={gap,v,what:o};
    }
    return best;
  }
  const rubbleIn=car=>{
    if (!world.rubble?.at) return null;
    for (let k=1;k<car.routeN;k++) if (world.rubble.at(car.route[k*2],car.route[k*2+1],car.y+1)>.3) return {gap:Math.max(.05,k*3-2),v:0,what:null};
    return null;
  };
  return {routeOf,meets,crowdFor,rubbleIn,sort};
}
