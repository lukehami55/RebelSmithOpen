// Short excursions beside a walk, including places with no adjoining street.
// The furniture and frontage records supply both the destination and its facing.
import {STRIDE} from '../../core/packets.js';
import {clamp,damp,dampAngle,hypot2,smoothstep,wrap} from '../core/math.js';
import {discOverlap} from '../physics/shapes.js';
import {pull,useOf} from '../traffic/footfall.js';

const uses={
  'sign.bus':'stop',bench:'bench','site.bench':'bench','site.table':'table','site.picnicTable':'picnic',
  'site.shelter':'shelter','site.canopy':'shelter','sport.hoop':'field','sport.soccerGoal':'field',
  'play.deck':'play','play.swingBay':'play','play.swingToddler':'play',
};
const hit={};
function destinations(tile) {
  const out=[];
  for (const {kind,data,count} of tile.instances ?? []) {
    const use=uses[kind];
    if (!use) continue;
    for (let i=0;i<count*STRIDE;i+=STRIDE) {
      const yaw=data[i+3];
      out.push({use,x:data[i],y:data[i+1],z:data[i+2],dx:Math.sin(yaw),dz:Math.cos(yaw),data,i});
    }
  }
  for (const f of tile.meta?.buildings?.frontage ?? []) {
    const use=useOf(f.kind),d=f.door ?? f.doors?.[0];
    if (d && (use==='shop' || use==='school' || use==='work') && Number.isFinite(d.dirX+d.dirZ))
      out.push({use,x:d.x,z:d.z,dx:d.dirX,dz:d.dirZ,width:d.width ?? d.walk?.width ?? 1.8});
  }
  for (const s of tile.meta?.water?.spots ?? []) if (s.type==='beach' && Number.isFinite(s.nx+s.nz))
    out.push({use:'beach',x:s.x,y:s.y,z:s.z,dx:s.nx,dz:s.nz});
  // Only real meetings of mapped paths, not arbitrary ends at a tile seam.
  const ends=new Map();
  for (const line of tile.meta?.walks ?? []) if (line.length>1) {
    for (const [a,b] of [[line[0],line[1]],[line.at(-1),line.at(-2)]]) {
      const [x,z]=a,key=Math.round(x)+','+Math.round(z),dx=b[0]-x,dz=b[1]-z,d=hypot2(dx,dz);
      if (d<.1) continue;
      const n=(ends.get(key) ?? 0)+1;ends.set(key,n);
      if (n===3) out.push({use:'junction',x,z,dx:dx/d,dz:dz/d});
    }
  }
  return out;
}

export function visitors(use,h,weekend,temp,wet,snow) {
  if (use==='stop') return h>=5.5 && h<22.5?pull('stop',h,weekend):0;
  if (use==='school') return !weekend && pull(use,h,weekend)>1?3:0;
  if (use==='shop' || use==='work') return pull(use,h,weekend)*.22;
  const fair=(1-.75*wet)*(1-.85*snow)*clamp((temp+6)/23,.08,1);
  const day=pull('park',h,weekend);
  if (use==='beach') return day*fair*clamp((temp-9)/13,0,1)*.85;
  return day*(use==='shelter'?.45+.35*wet:fair*(use==='field' || use==='table'?1.2:.64));
}
const removed=a=>a.data && !a.data[a.i+5];
const offset=(a,side,front)=>({x:a.x+a.dz*side+a.dx*front,z:a.z-a.dx*side+a.dz*front});

// Distinct seats, room beside a door instead of in front of it, a line back
// along the curb, or two abreast looking out over the water.
function route(a,index,side,length,inset=.52) {
  const {use}=a,k=index,at=(u,v)=>offset(a,u,v);
  let from,to,seat=null,yaw=Math.atan2(a.dx,a.dz);
  if (use==='bench' || use==='table' || use==='picnic') {
    if (use==='bench') seat=at(k?.36:-.36,0);
    else if (use==='picnic') {seat=at(.18,k?-.72:.72);if (!k) yaw+=Math.PI;}
    else {
      const angle=.4+k*Math.PI;
      seat=at(.85*Math.cos(angle),.85*Math.sin(angle));
      yaw=Math.atan2(a.x-seat.x,a.z-seat.z);
    }
    const step=d=>({x:seat.x+Math.sin(yaw)*d,z:seat.z+Math.cos(yaw)*d});
    const dir=use==='bench'?1:-1;
    to=step(dir*(use==='bench'?1:.9));from=step(dir*length);
  } else if (a.width) {
    const u=side*(a.width/2+.86+k*1.05);
    to=at(u,1.4);from=at(u+side*length,1.4);
    yaw+=Math.PI;
  } else if (use==='stop') {
    to=at(side*(.88+k*.94),-inset);from=at(side*(.88+k*.94+length),-inset);
  } else if (use==='beach') {
    from=at(-length*side,-4-k*1.06);to=at(length*side,-4-k*1.06);
  } else if (use==='junction') {
    from=at(side*1.55,length+k);to=at(side*1.55,1+k*1.1);yaw+=k?Math.PI:0;
  } else {
    const v=use==='field'?3:use==='play'?3.6:1.6;
    to=at(k?.58:-.58,v);from=at(k?.58:-.58,v+length);yaw+=Math.PI;
  }
  return {from,to,seat,yaw};
}

// A trip must fit as a whole. Sample the feet on both ends and between,
// rejecting walls, gates, deep water, parking lanes, drops and other doors.
export function clearTrip(world,from,to,y,doors=[],boarding=false) {
  const dx=to.x-from.x,dz=to.z-from.z,len=hypot2(dx,dz),n=Math.max(1,Math.ceil(len/.55));
  const walls=world.colliders((to.x+from.x)/2,(to.z+from.z)/2,len/2+.65) ?? [];
  for (let i=0;i<=n;i++) {
    const x=from.x+dx*i/n,z=from.z+dz*i/n,g=world.groundAt(x,z,y==null?undefined:y+.65);
    // The first hint can be a play deck or the waterline several metres
    // from the first step. Compare consecutive footsteps, not the fixture.
    if (!g || !Number.isFinite(g.y) || g.provisional || g.ny<.78 || i>0 && Math.abs(g.y-y)>.38 ||
        /^(building|water|ice|poolShell)$/.test(g.surface) || !boarding && /^(road|parking|driveway)$/.test(g.surface)) return false;
    y=g.y;
    if (world.waterAt?.(x,z)?.y>y+.06) return false;
    for (const c of walls) if (!c.gone && !c.open && c.y1>y+.3 && c.y0<y+1.75 && discOverlap(c,x,z,.38,hit)) return false;
    for (const d of doors) {
      const u=x-d.x,v=z-d.z;
      if (u*u+v*v<1.55**2 || Math.abs(u*d.dz-v*d.dx)<d.width/2+.42 && Math.abs(u*d.dx+v*d.dz)<2.2) return false;
    }
  }
  return true;
}

// If the outing began on a mapped walk, continue along it after the return.
function rejoin(paths,from,y) {
  let best=null,gap=.7;
  for (const [path] of paths) {
    const {points,cum}=path;
    for (let i=1;i<points.length;i++) {
      const a=points[i-1],b=points[i],dx=b[0]-a[0],dz=b[2]-a[2],l=cum[i]-cum[i-1];
      if (l<.01) continue;
      const t=clamp(((from.x-a[0])*dx+(from.z-a[2])*dz)/(l*l),0,1);
      if (Math.abs(y-a[1]-t*(b[1]-a[1]))>1.2) continue;
      const d=hypot2(from.x-a[0]-dx*t,from.z-a[2]-dz*t);
      if (d<gap) {gap=d;best={path,s:cum[i-1]+l*t};}
    }
  }
  return best;
}

export function createVisits({world,traffic,people,make,measure,R}) {
  const cache=new WeakMap();
  let sites=[],doors=[],cursor=0,paths=[];
  function survey(cx,cz,h,weekend,env,walks) {
    sites=[];doors=[];cursor=0;paths=walks;
    let demand=0;
    for (const tile of world.source?.tiles?.values() ?? []) {
      const b=tile.bounds;
      if (b && (cx<b[0]-190 || cx>b[2]+190 || cz<b[1]-190 || cz>b[3]+190)) continue;
      if (!cache.has(tile)) cache.set(tile,destinations(tile));
      for (const a of cache.get(tile)) {
        const d=hypot2(a.x-cx,a.z-cz);
        if (a.width && d<190) doors.push(a);
        if (d<10 || d>158 || removed(a)) continue;
        const w=visitors(a.use,h,weekend,env.season.tempC,env.uWet.value,env.uSnow.value);
        if (w<=0) continue;
        // Thin dense runs of samples on a single beach or play structure.
        const space=a.use==='beach'?17:a.use==='play' || a.width?9:3;
        if (sites.some(s=>s.a.use===a.use && (s.a.x-a.x)**2+(s.a.z-a.z)**2<space*space)) continue;
        demand+=w;
        sites.push({a,w,rank:(d+25)*(.65+R())/w});
      }
    }
    sites.sort((a,b)=>a.rank-b.rank);
    return Math.min(32,demand);
  }

  // A passing walker can take a short, checked excursion and return to
  // exactly the same walk, heading and offset. Never divert a crossing.
  function detour(p) {
    if (p.onRoad || p.curb || p.joint || p.waiting || p.pace>2 || p.path.brief || p.t<p.nextVisit) return false;
    p.nextVisit=p.t+6;
    for (const {a,w} of sites) {
      const x=p.x-a.x,z=p.z-a.z;
      if (x*x+z*z>36 || w<.22 || !['bench','shop','shelter'].includes(a.use) ||
          Math.abs(a.y-p.y)>1 || removed(a) || world.ready?.(a.x,a.z)===false) continue;
      if (people.some(o=>o.visit?.site===a) || R()>.35*Math.min(1,w)) continue;
      const trip=route(a,0,x*a.dz-z*a.dx<0?-1:1,4);
      const {to}=trip,from={x:p.x,z:p.z};
      if ((to.x-p.x)**2+(to.z-p.z)**2<.8**2 || traffic.cars?.some(c=>Math.abs(c.y-p.y)<2 && (c.x-to.x)**2+(c.z-to.z)**2<9)) continue;
      const near=doors.filter(d=>Math.abs(d.x-a.x)<12 && Math.abs(d.z-a.z)<12);
      if (!clearTrip(world,from,to,p.y,near)) return false;
      const exit={path:p.path,s:p.s,dir:p.dir,side:p.side};
      p.path=measure([[from.x,p.y,from.z],[to.x,p.y,to.z]]);
      p.state='visit';p.s=0;p.pause=0;p.nextVisit=p.t+55;
      p.visit={...trip,from,exit,site:a,group:[p.id],slot:0,rest:6+R()*12,wait:0,stage:'out',sat:0};
      return true;
    }
    return false;
  }

  function populate(count,room,free) {
    for (const p of people) if (p.state==='visit') count--;
    count=Math.min(count,room);
    // Bounded attempts also when every destination is visible or obstructed.
    let attempts=free?64:1;
    while (count>0 && cursor<sites.length && attempts-->0) {
      const {a}=sites[cursor++],{use}=a;
      if (people.some(p=>p.visit?.site===a) || removed(a) || world.ready?.(a.x,a.z)===false) continue;
      const group=[],side=use==='stop' || R()<.5?1:-1,pace=use==='field'?2.7+R()*.5:1.05+R()*.38;
      const size=Math.min(count,use==='stop'?1+Math.floor(R()*3):R()<.78?2:1);
      const length=use==='stop'?3.5:4.5+R()*5,progress=use==='stop' || R()<.36?1:R();
      const rest=use==='stop'?80+R()*120:use==='field'?1+R()*2:6+R()*15;
      const nearby=doors.filter(d=>Math.abs(d.x-a.x)<18 && Math.abs(d.z-a.z)<18);
      let column=null;
      for (let k=0;k<size;k++) {
        let trip;
        // Pads can be set back from the mapped pole. Try the landward
        // side only, keeping a full line on the same strip of pavement.
        const offsets=column?[column.inset]:use==='stop'?[.52,1.25,2,2.8,3.6]:[0];
        for (const inset of offsets) {
          for (const sign of column?[column.sign]:[side,-side]) {
            const q=route(a,k,sign,length,inset);
            if (clearTrip(world,q.to,q.from,a.y,nearby)) {trip=q;column={sign,inset};break;}
          }
          if (trip) break;
        }
        if (!trip) break;
        const {from,to,yaw,seat}=trip,x=from.x+(to.x-from.x)*progress,z=from.z+(to.z-from.z)*progress;
        const y=world.groundAt(x,z,a.y==null?undefined:a.y+.8)?.y;
        if (y==null || !free && traffic.visible(x,y,z) || people.some(p=>(p.x-x)**2+(p.z-z)**2<.68**2) ||
          traffic.cars?.some(c=>(c.x-x)**2+(c.z-z)**2<9)) break;
        const path=measure([[from.x,y,from.z],[to.x,y,to.z]]),p=make(path,path.length*progress,{use,child:k===1 && (use==='play' || use==='school'),with:k?people.find(o=>o.id===group[0]):null});
        const paused=progress===1;
        const packChance=use==='school'?1:use==='stop' || use==='work'?.65:.2;
        Object.assign(p,{state:'visit',x,y,z,side:0,dir:1,pace:use==='field'?pace:Math.min(pace,p.pace),speed:paused?0:pace,yaw:paused?yaw:Math.atan2(to.x-from.x,to.z-from.z),
          visit:{...trip,site:a,group,slot:k,rest,wait:paused?rest:0,stage:paused?'pause':'out',sat:paused && seat?1:0},pack:!seat && R()<packChance});
        if (paused && seat) {p.x=seat.x;p.z=seat.z;p.y=a.y;p.seated=true;p.clip='sit';}
        p.visit.exit=rejoin(paths,from,y);
        group.push(p.id);
        count--;
      }
    }
  }

  function busBoard({sign,x,y,z,max}) {
    if (!sign || sign.gone || !(max>0)) return 0;
    const queue=people.filter(p=>{
      const v=p.visit,a=v?.site;
      return p.state==='visit' && v.stage==='pause' && a.use==='stop' && !removed(a) &&
        (a.x-sign.x)**2+(a.z-sign.z)**2<.16 && Math.abs(p.y-y)<1.2 && hypot2(p.x-x,p.z-z)<5.8;
    }).sort((a,b)=>a.visit.slot-b.visit.slot);
    let accepted=0;
    for (const p of queue) {
      if (accepted>=max) break;
      if (!clearTrip(world,p,{x,z},p.y,[],true)) continue;
      Object.assign(p,{state:'bus',tx:x,tz:z,delay:1.4*accepted,pace:Math.max(1.35,hypot2(x-p.x,z-p.z)/3.45),visit:null});
      accepted++;
    }
    return accepted;
  }
  return {survey,populate,busBoard,detour};
}

// Approach, linger, turn, retrace. A companion keeps the same pace and pause,
// with a few words exchanged when they meet. Queue positions clear in order.
export function visitStep(p,dt,walker,people) {
  const v=p.visit,{site,from,to,seat}=v;
  if (removed(site)) {
    p.seated=false;
    if (v.exit) v.stage='back';
    else {p.state='walk';p.visit=null;p.dir=-1;return;}
  }
  if (v.stage==='pause') {
    v.wait-=dt;
    p.speed=0;
    if (seat) {
      // Turn before lowering onto the seat. Ease the last step both ways
      // so the blend and the body's translation reach the chair together.
      const lower=v.wait>.68 && Math.abs(wrap(p.yaw-v.yaw))<.4;
      v.sat=clamp(v.sat+(lower?1:-1)*dt/.6,0,1);
      const k=smoothstep(0,1,v.sat);
      p.seated=lower && v.sat>.35;
      p.x=to.x+(seat.x-to.x)*k;p.z=to.z+(seat.z-to.z)*k;
    }
    let other=null;
    if (!seat && site.use!=='stop' && site.use!=='field' && v.group.length>1) {
      const id=v.group[1-v.slot];
      for (const o of people) if (o.id===id) {other=o;break;}
    }
    const chat=other?.visit?.stage==='pause' && hypot2(other.x-p.x,other.z-p.z)<2;
    p.talking=chat && Math.floor(v.wait/3)%2===v.slot;
    const turn=chat?clamp(wrap(Math.atan2(other.x-p.x,other.z-p.z)-v.yaw),-1.15,1.15):0;
    p.yaw=dampAngle(p.yaw,v.yaw+turn,6,dt);
    if (v.wait<=0) {v.stage='back';p.talking=false;}
    return;
  }
  const back=v.stage==='back',target=back?from:to,dx=target.x-p.x,dz=target.z-p.z,d=hypot2(dx,dz);
  if (d<.09) {
    if (back && v.exit) {
      const {path,s}=v.exit;
      Object.assign(p,{state:'walk',path,s,dir:v.exit.dir ?? (s<path.length*.5?1:-1),side:v.exit.side ?? (v.slot?.38:-.38),visit:null});
      return;
    }
    p.speed=0;v.stage=back?'out':'pause';v.wait=v.rest;
    return;
  }
  const yaw=Math.atan2(dx,dz),x=p.x+dx/d*.68,z=p.z+dz/d*.68;
  let blocked=walker && Math.abs(walker.y-p.y)<1.7 && (x-walker.x)**2+(z-walker.z)**2<.65**2;
  for (const o of people) {
    if (o===p || Math.abs(o.y-p.y)>1.7 || (x-o.x)**2+(z-o.z)**2>.58**2) continue;
    if (o.speed<.25 || o.id<p.id) {blocked=true;break;}
  }
  v.blocked=blocked?(v.blocked ?? 0)+dt:0;
  if (v.blocked>1.5) {v.stage=back?'out':'back';v.blocked=0;return;}
  p.yaw=dampAngle(p.yaw,yaw,7,dt);
  p.speed=damp(p.speed,blocked || Math.abs(wrap(yaw-p.yaw))>1?0:Math.min(p.pace,d*4),10,dt);
  const step=Math.min(d,p.speed*dt);
  p.x+=dx/d*step;p.z+=dz/d*step;
  p.s=clamp(p.s+(back?-step:step),0,p.path.length);
}
