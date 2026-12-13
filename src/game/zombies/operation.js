import {discOverlap} from '../physics/shapes.js';
import {validPosts} from './checkpoints.js';

export const SITES=[
  {code:'A',name:'Signal relay',action:'Start uplink',hold:1.2,duration:12,radius:9,reward:'Unlock radar'},
  {code:'B',name:'Field depot',action:'Open depot',hold:2.4,duration:0,radius:3.5,reward:'Armor and ammo'},
  {code:'X',name:'Extraction',action:'Call rescue',hold:1.5,duration:16,radius:8,reward:'Squad extracted'},
];
export const USE_RANGE=3.5;
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const inRange=(a,b,r)=>Math.abs(a.y-b.y)<2.5 && distance(a,b)<=r;

// Choose a chain of sites on finished ground. Favor the host's street but
// allow bends, footpaths and open terrain where there is no mapped road.
export function locateSites(world,origin) {
  const points=[],hit={};
  const ground=(x,z,y,r)=>{
    const g=world.groundAt(x,z,y+.65);
    if (!g || !Number.isFinite(g.y) || g.provisional || g.surface==='water' || g.surface==='ice' || g.ny<.87 || Math.abs(g.y-y)>.85) return null;
    const height=g.y;
    if (world.colliders(x,z,r+.3).some(c=>!c.gone && !c.open && c.y0<height+1.9 && c.y1>height+.32 && discOverlap(c,x,z,r,hit))) return null;
    return height;
  };
  for (const lane of world.network?.lanes ?? []) {
    if (lane.gone || lane.from || lane.level || lane.freeway) continue;
    for (let i=1;i<lane.points.length;i++) {
      const [x,y,z]=lane.points[i-1],[u,h,v]=lane.points[i],n=Math.ceil(Math.hypot(x-u,z-v)/8);
      if (Math.min(x,u)>origin.x+180 || Math.max(x,u)<origin.x-180 || Math.min(z,v)>origin.z+180 || Math.max(z,v)<origin.z-180) continue;
      for(let j=0;j<n;j++) {
        const t=(j+.5)/n,p={x:x+(u-x)*t,z:z+(v-z)*t,y:y+(h-y)*t,yaw:Math.atan2(u-x,v-z)};
        if (Number.isFinite(p.y) && distance(p,origin)<176) points.push(p);
      }
    }
  }
  const sites=[];
  let from=origin;
  for (const [index,range] of [40,58,52].entries()) {
    const choices=[];
    function offer(p,penalty) {
      const d=distance(from,p);
      if (d<14 || d>range+21 || distance(p,origin)<12 || sites.some(s=>distance(p,s)<17)) return;
      const forward=((p.x-from.x)*Math.sin(from.yaw)+(p.z-from.z)*Math.cos(from.yaw))/d;
      choices.push({p,score:Math.abs(d-range)-13*forward+penalty});
    }
    for (const p of points) offer(p,0);
    for (const r of [range,range*.63,19]) for (let j=0;j<16;j++) {
      const yaw=from.yaw+j*Math.PI/8;
      offer({x:from.x+Math.sin(yaw)*r,z:from.z+Math.cos(yaw)*r,yaw},26);
    }
    choices.sort((a,b)=>a.score-b.score);
    let site=null;
    for (const {p} of choices.slice(0,96)) {
      // Sample the walk in both axes, accounting for slopes and step height.
      const steps=Math.ceil(distance(from,p)/1.3);
      let y=from.y;
      for(let k=1;k<=steps;k++) {
        const x=from.x+(p.x-from.x)*k/steps,z=from.z+(p.z-from.z)*k/steps;
        y=ground(x,z,y,k===steps?(index===2?2:1.35):.38);
        if (y===null) break;
      }
      if (y===null || p.y!==undefined && Math.abs(p.y-y)>1) continue;
      if (index===2 && world.raycast(p.x,y+.5,p.z,0,1,0,30,{ground:false})) continue;
      site={x:p.x,y,z:p.z,yaw:p.yaw};
      break;
    }
    if (!site) return null;
    sites.push(site);
    from=site;
  }
  return sites;
}

export function createOperation(sites,bays=[null,null,null],posts=[]) {
  return {sites,bays,posts,hold:[0,0,0],relay:0,depot:false,flight:0,called:false,won:false};
}
export const linked=op=>op.relay>=SITES[0].duration;
export const unlocked=op=>linked(op) && op.depot;
export const available=(op,i)=>i===0?!linked(op):i===1?!op.depot:unlocked(op) && !op.won;
export function closestSite(op,pose) {
  let chosen=-1,d=Infinity;
  for (let i=0;i<3;i++) {
    if (!available(op,i)) continue;
    const n=distance(op.sites[i],pose);
    if (n<d) {d=n;chosen=i;}
  }
  return chosen;
}

export function advanceOperation(state,dt,poses,visible) {
  const {operation:op,players}=state;
  const living=(i,p,r)=>players[i].hp>0 && inRange(poses[i],p,r);
  for (let i=0;i<3;i++) {
    if (!available(op,i)) continue;
    const site=op.sites[i],spec=SITES[i];
    if (op.hold[i]<spec.hold) {
      const using=poses.some((p,j)=>p.help && !p.air && living(j,site,USE_RANGE) &&
        !players[1-j]?.revive && visible(p,site));
      op.hold[i]=using?Math.min(spec.hold,op.hold[i]+dt):0;
      if (op.hold[i]<spec.hold) continue;
      if (i===1) {
        op.depot=true;
        for (const player of players) {player.armor=75;player.points+=350;player.refills++;}
      }
      if (i===2) op.called=true;
    }
    if (i===0 && poses.some((p,j)=>living(j,site,spec.radius) && visible(p,site))) {
      op.relay=Math.min(spec.duration,op.relay+dt);
      if (linked(op)) for (const player of players) player.points+=500;
    }
    if (i===2 && op.called) {
      op.flight=Math.min(spec.duration,op.flight+dt);
      if (op.flight>=spec.duration && poses.every((p,j)=>living(j,site,spec.radius) && !p.air && visible(p,site))) {
        op.won=state.over=true;
        for(const player of players) player.points+=1000;
      }
    }
  }
}

export function validOperation(op) {
  return op===null || !!op && validPosts(op.posts) && Array.isArray(op.sites) && op.sites.length===3 &&
    op.sites.every(p=>p && [p.x,p.y,p.z,p.yaw].every(n=>Number.isFinite(n) && Math.abs(n)<1e6)) &&
    Array.isArray(op.hold) && op.hold.length===3 && op.hold.every((n,i)=>Number.isFinite(n) && n>=0 && n<=SITES[i].hold) &&
    [op.relay,op.flight].every((t,i)=>Number.isFinite(t) && t>=0 && t<=SITES[2*i].duration) &&
    [op.depot,op.called,op.won].every(v=>typeof v==='boolean');
}
