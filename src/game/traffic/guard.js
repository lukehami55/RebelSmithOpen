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
    let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity;
    for (;k<n && k<13;k++) {
      if (!aheadAt(car,k*3,index,p)) break;
      const x=out[k*2]=p.x-p.dz*side,z=out[k*2+1]=p.z+p.dx*side;
      if (x<x0) x0=x;if (x>x1) x1=x;if (z<z0) z0=z;if (z>z1) z1=z;
    }
    car.routeN=k;
    const keep=car.routeOf ??={lane:null,next:null,s:0,n:0,side:0,at:-1,k:0,x0:0,x1:0,z0:0,z1:0};
    keep.x0=x0;keep.x1=x1;keep.z0=z0;keep.z1=z1;
    keep.lane=car.lane;keep.next=car.next;keep.s=car.s;keep.n=n;keep.side=side;keep.at=index.rebuilt;keep.k=k;
  }
  /** Metres along a's path to where it first meets b's body, or Infinity. ease: how much closer than usual they may pass (metres). */
  function meets(a,b,ease=0) {
    if (Math.abs(a.y-b.y)>2.4) return Infinity; // over or under, on another level
    // Most of the crowd is nowhere near the path: its body, however it stands, does not reach the box the points lie in.
    const box=a.routeOf,far=(b.spec.front-b.spec.end)/2+Math.abs(b.spec.front+b.spec.end)/2+(a.width+b.width)/2+1.1;
    if (box && (b.x<box.x0-far || b.x>box.x1+far || b.z<box.z0-far || b.z>box.z1+far)) return Infinity;
    // (Its own body: the trailer it draws is another in the crowd.)
    const s=Math.sin(b.yaw),c=Math.cos(b.yaw),hl=(b.spec.front-b.spec.end)/2+.7,hw=b.width/2+a.width/2+.35-ease,mz=(b.spec.front+b.spec.end)/2;
    const bx=b.x+s*mz,bz=b.z+c*mz;
    for (let k=0;k<a.routeN;k++) {
      const dx=a.route[k*2]-bx,dz=a.route[k*2+1]-bz,al=dx*s+dz*c,si=dx*c-dz*s;
      if (Math.abs(al)<hl && Math.abs(si)<hw) return k*3;
      // A two-wheeler can fit between two 3 m route samples. Check the
      // midpoint as well, keeping the correct lateral clearance beside it.
      if (k) {
        const x=(dx+a.route[k*2-2]-bx)*.5,z=(dz+a.route[k*2-1]-bz)*.5;
        if (Math.abs(x*s+z*c)<hl && Math.abs(x*c-z*s)<hw) return k*3-1.5;
      }
    }
    return Infinity;
  }
  const cells=new Map(),used=[],C=40,key=(i,j)=>i*7919+j;
  let widest=0; // how far the largest body in the crowd reaches from its place
  /** Who stands where, once a frame. Only the cells filled last time are emptied (every cell ever used stays in the map). */
  function sort(crowd) {
    for (const list of used) list.length=0;
    used.length=0;widest=0;
    for (const o of crowd) {
      const reach=(o.spec.front-o.spec.end)/2+Math.abs(o.spec.front+o.spec.end)/2+o.width/2;
      if (reach>widest) widest=reach;
      const k=key(Math.floor(o.x/C),Math.floor(o.z/C));
      let list=cells.get(k);
      if (!list) cells.set(k,list=[]);
      if (!list.length) used.push(list);
      list.push(o);
    }
  }
  function crowdFor(car,best) {
    if (!car.routeN) return best;
    // Of the squares about it only those its path comes near: whoever stands in another it cannot meet.
    const box=car.routeOf,far=widest+car.width/2+1.1,ci=Math.floor(car.x/C),cj=Math.floor(car.z/C);
    const i0=Math.max(ci-1,Math.floor((box.x0-far)/C)),i1=Math.min(ci+1,Math.floor((box.x1+far)/C)),j0=Math.max(cj-1,Math.floor((box.z0-far)/C)),j1=Math.min(cj+1,Math.floor((box.z1+far)/C));
    for (let j=j0;j<=j1;j++) for (let i=i0;i<=i1;i++) for (const o of cells.get(key(i,j)) ?? []) {
      if (o===car || o===car.trailer || Math.abs(o.x-car.x)>48 || Math.abs(o.z-car.z)>48 || !o.routeN && o.mode!=='towed') continue;
      // The car in front in the same lane, or just into the next, is followed (driver.js leaderOf), not guarded against.
      // So is the trailer it draws: its length counts with the tractor's.
      const lead=o.tractor ?? o;
      if (lead.mode==='drive' && !lead.latT && !car.latT && (lead.lane===car.lane && lead.s>car.s || lead.lane===car.next && car.next)) continue;
      let g=meets(car,o);
      if (g===Infinity) continue;
      // Beside one another in lanes drawn close together (two ways of a narrow street, a bay and the lane past it): they squeeze by, each
      // a hand's breadth over (traffic.js passing), and nobody stops for the other's mirror.
      if (Math.abs(Math.cos(o.yaw-car.yaw))>.95 && !o.latT && !car.latT && (g=meets(car,o,.55))===Infinity) {
        const s=Math.sin(car.yaw),c=Math.cos(car.yaw),side=-(o.x-car.x)*c+(o.z-car.z)*s; // right of this car: positive
        if (Math.abs(side)>1) car.yields=-Math.sign(side)*.3;
        continue;
      }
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
