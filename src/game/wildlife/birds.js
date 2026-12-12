// Birds on lawns, wires, lots and water. They peck, perch, swim, flush and fly off.
import {treeNear,wireNear} from './habitat.js';
import {turnTo} from './ground.js';
import {iceAt} from '../../render/season.js';

function swimmable(w) {
  return w && !w.pool && w.kind!=='pool' && w.depth>.15 && (w.ice ?? iceAt(w.kind,20,w.depth))<.02;
}

export const BIRDS={
  songbird:{see:75,keep:100,alarm:8.5,size:.5,tints:[[.2,.15,.1],[.12,.12,.13],[.42,.17,.09],[.15,.19,.3]],cruise:9,beat:17},
  pigeon:{see:85,keep:110,alarm:4.6,size:.82,tints:[[.3,.32,.36],[.24,.25,.28],[.42,.4,.38]],cruise:11,beat:13},
  gull:{see:170,keep:200,alarm:7,size:1.3,tints:[[.95,.95,.95]],cruise:9,beat:7},
  duck:{see:120,keep:150,alarm:7,size:.85,tints:[[.34,.25,.16],[.42,.42,.42]],cruise:13,beat:15},
  goose:{see:150,keep:180,alarm:6,size:1.55,tints:[[.3,.25,.2]],cruise:13,beat:9},
};

export function makeBird(kind,x,y,z,state,R,flock) {
  const s=BIRDS[kind];
  return {kind,x,y,z,yaw:R()*6.28,pitch:0,roll:0,state,timer:.5+R()*3,speed:0,phase:R()*6.28,beat:R()*6.28,open:0,wing:0,gait:0,flock,home:[x,z],
    tint:s.tints[Math.floor(R()*s.tints.length)],size:s.size*(.9+.2*R()),vy:0,target:null};
}

export function stepBird(b,dt,ctx) {
  const {world,R,threatNear,time}=ctx,spec=BIRDS[b.kind];
  b.timer-=dt;
  if (b.state==='fly' || b.state==='circle') return fly(b,dt,ctx,spec);
  const danger=threatNear(b.x,b.y,b.z,spec.alarm*(b.state==='perch'?.8:1));
  if (danger || ctx.flushed.has(b.flock)) {
    if (danger && b.kind!=='goose' || ctx.flushed.has(b.flock) || danger?.loud) {flush(b,danger ?? ctx.flushed.get(b.flock),ctx);return;}
    // Geese walk off first; they fly only from something fast or loud.
    if (danger) {
      if (danger.speed>6) {flush(b,danger,ctx);return;}
      if (b.state==='swim') {
        b.want=Math.atan2(b.x-danger.x,b.z-danger.z);b.timer=2;b.speed=.88;
      } else {
        b.tx=b.x+(b.x-danger.x)*1.5;b.tz=b.z+(b.z-danger.z)*1.5;b.state='walk';b.timer=2;
      }
    }
  }
  b.open+=(0-b.open)*Math.min(1,dt*9);
  b.wing*=.9;b.pitch*=.9;b.roll*=.9;
  if (b.state==='perch') {
    b.speed=0;b.gait=0;
    if (b.timer<=0) {b.timer=1+R()*5;if (R()<.4) b.yaw+=(R()-.5)*1.2;if (R()<.05) flush(b,{x:b.x+R()-.5,z:b.z+R()-.5},ctx);}
    return;
  }
  if (b.state==='swim') {
    const w=world.waterAt?.(b.x,b.z);
    if (!swimmable(w)) {flush(b,{x:b.x-1,z:b.z},ctx);return;}
    if (b.timer<=0) {b.timer=3+R()*6;b.want=b.yaw+(R()-.5)*1.8;b.speed=R()<.4?0:.25+.3*R();}
    const ahead=world.waterAt?.(b.x+Math.sin(b.yaw)*3,b.z+Math.cos(b.yaw)*3);
    if (!swimmable(ahead)) b.want=b.yaw+2.2;
    b.yaw=turnTo(b.yaw,b.want ?? b.yaw,dt*.9);
    const x=b.x+Math.sin(b.yaw)*b.speed*dt,z=b.z+Math.cos(b.yaw)*b.speed*dt;
    if (swimmable(world.waterAt?.(x,z))) {b.x=x;b.z=z;}
    else {b.speed=0;b.timer=.4;}
    b.y=w.y+.035*b.size+Math.sin(time*1.3+b.phase)*.012;
    b.gait=0;
    return;
  }
  // On the ground: hop or walk a little, peck, look about.
  if (b.timer<=0) {
    b.timer=.6+R()*2.6;
    const h=R()*6.28,d=b.kind==='songbird'?.5+R()*1.6:1+R()*3,x=b.x+Math.sin(h)*d,z=b.z+Math.cos(h)*d,g=world.groundAt(x,z,b.y+1);
    if (R()<.65 && g && Math.abs(g.y-b.y)<.5 && Math.hypot(x-b.home[0],z-b.home[1])<9 && (b.kind==='pigeon'?g.surface!=='road':g.surface==='ground' || g.surface==='path')) {b.tx=x;b.tz=z;b.state='walk';} else b.state='stand';
  }
  let want=0;
  if (b.state==='walk') {
    const dx=b.tx-b.x,dz=b.tz-b.z;
    if (Math.hypot(dx,dz)<.15) b.state='stand';
    else {b.yaw=turnTo(b.yaw,Math.atan2(dx,dz),dt*7);want=b.kind==='goose'?.6:b.kind==='pigeon'?.7:.9;}
  }
  b.speed+=(want-b.speed)*Math.min(1,dt*8);
  const x=b.x+Math.sin(b.yaw)*b.speed*dt,z=b.z+Math.cos(b.yaw)*b.speed*dt;
  const g=world.groundAt(x,z,b.y+.8);
  if (!g || g.provisional || g.surface==='road' || g.surface==='building' || Math.abs(g.y-b.y)>.65 || world.waterAt?.(x,z)) {
    if (danger) flush(b,danger,ctx);
    else {b.state='stand';b.speed=b.gait=0;b.timer=.65;}
    return;
  }
  b.x=x;b.z=z;
  b.phase+=b.speed*(b.kind==='songbird'?24:15/b.size)*dt;
  b.gait=Math.min(.7,b.speed);
  const hop=b.kind==='songbird'?.03*Math.abs(Math.sin(b.phase*.5))*Math.min(1,b.speed*2):0;
  b.y=g.y+(b.kind==='goose' || b.kind==='duck'?.13:.1)*b.size+hop;
  // Pecking dips the whole bird.
  b.pitch=b.state==='stand'?Math.max(0,Math.sin(time*1.7+b.beat))**6*.75:0;
}

function flush(b,threat,ctx) {
  const {R,world}=ctx,away=Math.atan2(b.x-threat.x,b.z-threat.z)+(R()-.5)*.9;
  if (!ctx.flushed.has(b.flock)) ctx.flushed.set(b.flock,{x:threat.x,z:threat.z,t:ctx.time});
  b.state='fly';b.yaw=turnTo(b.yaw,away,1.6);b.vy=2.6+R()*1.6;b.timer=3.5+R()*3;b.speed=Math.max(b.speed,2);
  b.want=away;b.target=null;
  if (b.kind==='songbird' && R()<.6) {
    const t=treeNear(world,b.x+Math.sin(away)*22,b.z+Math.cos(away)*22,20) ?? null;
    if (t) {const g=world.groundAt(t.x,t.z);b.target={x:t.x,y:(g?.y ?? b.y)+t.h*(.6+.25*R()),z:t.z,perch:true};}
  } else if (b.kind==='duck' || b.kind==='goose') b.target=null;
}

function fly(b,dt,ctx,spec) {
  const {world,R,time}=ctx;
  b.open+=(1-b.open)*Math.min(1,dt*10);
  if (b.state==='circle') {
    // Gulls wheel on held wings.
    const [cx,cz]=b.home,a=Math.atan2(b.x-cx,b.z-cz)+dt*spec.cruise/24;
    b.want=a+Math.PI/2;
    b.x+=(cx+Math.sin(a)*24-b.x)*Math.min(1,dt*.8)+Math.sin(b.want)*spec.cruise*dt*.6;
    b.z+=(cz+Math.cos(a)*24-b.z)*Math.min(1,dt*.8)+Math.cos(b.want)*spec.cruise*dt*.6;
    b.yaw=turnTo(b.yaw,b.want,dt*2);b.roll=-.35;
    const g=world.groundAt(b.x,b.z);
    if (g) b.y+=(g.y+22+4*Math.sin(time*.3+b.phase)-b.y)*Math.min(1,dt*.5);
    const glide=Math.sin(time*.6+b.phase)>0;
    b.beat+=spec.beat*dt*(glide?.15:1);
    b.wing=glide?.12:Math.sin(b.beat)*.6;
    return;
  }
  const g=world.groundAt(b.x,b.z);
  if (b.target) {
    const dx=b.target.x-b.x,dy=b.target.y-b.y,dz=b.target.z-b.z,d=Math.hypot(dx,dz);
    b.want=Math.atan2(dx,dz);
    b.vy+=((dy/Math.max(.5,d)*spec.cruise)-b.vy)*Math.min(1,dt*3);
    if (d<.7 && Math.abs(dy)<1.2) {b.hidden=true;b.gone=true;return;} // in among the leaves
  } else {
    b.want+=Math.sin(time*.7+b.phase)*dt*.5;
    const floor=(g?.y ?? b.y)+9;
    b.vy+=((b.y<floor?2.2:b.timer<0?.4:0)-b.vy)*Math.min(1,dt*1.5);
  }
  b.speed+=(spec.cruise-b.speed)*Math.min(1,dt*2.2);
  const before=b.yaw;
  b.yaw=turnTo(b.yaw,b.want,dt*2.6);
  b.roll+=(-(b.yaw-before)/Math.max(.001,dt)*.35-b.roll)*Math.min(1,dt*5);
  b.x+=Math.sin(b.yaw)*b.speed*dt;b.z+=Math.cos(b.yaw)*b.speed*dt;b.y+=b.vy*dt;
  if (g && b.y<g.y+.4) {b.y=g.y+.4;b.vy=Math.max(b.vy,1.5);}
  b.pitch=-Math.max(-.5,Math.min(.6,b.vy*.09));
  b.beat+=spec.beat*dt*(b.vy>.5?1.15:.85);
  // Small birds bound: a burst of beats, then shut wings.
  const shut=b.kind==='songbird' && Math.sin(b.beat*.21)>.72;
  b.wing=shut?-.2:Math.sin(b.beat)*(.75+Math.max(0,b.vy)*.06);
  b.gait=0;
}

/** Where a new bird may settle: on a wire, on grass, on paving or on water. null if this spot will not do. */
export function roost(kind,world,x,z,R) {
  if (kind==='songbird' && R()<.5) {
    const w=wireNear(world,x,z,26,R(),R());
    if (w) return {...w,state:'perch'};
  }
  const g=world.groundAt(x,z);
  if (!g || g.provisional) return null;
  const w=world.waterAt?.(x,z);
  if (kind==='duck') return swimmable(w)?{x,y:w.y,z,state:'swim'}:null;
  if (kind==='gull') return swimmable(w) || g.surface==='parking'?{x,y:g.y+22,z,state:'circle'}:null;
  if (kind==='goose') {
    if (w) return swimmable(w) && w.depth>.3?{x,y:w.y,z,state:'swim'}:null;
    return g.surface==='ground' && world.coverAt?.(x,z)?.class===1?{x,y:g.y+.2,z,state:'stand'}:null;
  }
  if (w) return null;
  if (kind==='pigeon') return g.surface==='parking' || g.surface==='sidewalk' || g.surface==='path'?{x,y:g.y+.1,z,state:'stand'}:null;
  return g.surface==='ground' && [1,6,2].includes(world.coverAt?.(x,z)?.class)?{x,y:g.y+.05,z,state:'stand'}:null;
}
