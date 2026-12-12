// Squirrels, rabbits and deer. Each animal is plain data; step() moves it one frame.
import {treeNear} from './habitat.js';

export const GROUND={
  squirrel:{see:78,keep:95,alarm:7.5,walk:1.6,run:4.6,size:1.15,range:9},
  rabbit:{see:80,keep:100,alarm:8,walk:1.1,run:6.2,size:1.1,range:7},
  deer:{see:210,keep:240,alarm:26,walk:.9,run:9.5,size:1,range:16},
};
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
export const turnTo=(yaw,want,rate)=>{const d=wrap(want-yaw);return yaw+Math.sign(d)*Math.min(Math.abs(d),rate);};
const soft=s=>s==='ground' || s==='path' || s==='sidewalk';

/** Away from a threat, bent toward open ground. Pure given `ok`. */
export function fleeHeading(x,z,threat,ok,reach=6,side=1) {
  const base=Math.atan2(x-threat.x,z-threat.z);
  for (const d of [0,.5,-.5,1,-1,1.5,-1.5]) {
    const heading=base+side*d,dx=Math.sin(heading),dz=Math.cos(heading);
    let clear=true;
    for (let t=1;t<=reach;t++) if (!ok(x+dx*t,z+dz*t)) {clear=false;break;}
    if (clear) return heading;
  }
  return base;
}

export function makeGround(kind,x,y,z,R) {
  return {kind,x,y,z,yaw:R()*6.28,state:'idle',timer:.5+R()*3,tx:x,tz:z,phase:R()*6.28,gait:0,speed:0,up:0,angle:0,tree:null,pitch:0,size:GROUND[kind].size*(.9+.2*R()),tint:.85+.3*R()};
}

export function stepGround(a,dt,ctx) {
  const {world,R,threatNear}=ctx,spec=GROUND[a.kind],open=(x,z)=>{const g=world.groundAt(x,z,a.y+1);return Boolean(g && !g.provisional && soft(g.surface) && !world.waterAt?.(x,z) && Math.abs(g.y-a.y)<1.6);};
  const danger=threatNear(a.x,a.y,a.z,spec.alarm);
  a.timer-=dt;
  if (a.state==='climb' || a.state==='cling' || a.state==='descend') return onTrunk(a,dt,ctx,danger);
  if (danger && a.state!=='flee') {
    a.state='flee';a.timer=2.5+R()*2;a.avoiding=false;
    const tree=a.kind==='squirrel'?treeNear(world,a.x,a.z,16):null;
    if (tree && reachable(a,tree,danger,open)) {a.tree=tree;a.tx=tree.x;a.tz=tree.z;} else {
      a.tree=null;
      const h=fleeHeading(a.x,a.z,danger,open,a.kind==='deer'?12:6,R()<.5?1:-1),far=a.kind==='deer'?46:14;
      a.tx=a.x+Math.sin(h)*far;a.tz=a.z+Math.cos(h)*far;
    }
  }
  if (a.state==='idle' && a.timer<=0) {
    const h=R()*6.28,d=spec.range*(.25+.75*R()),x=a.x+Math.sin(h)*d,z=a.z+Math.cos(h)*d;
    if (open(x,z) && open((x+a.x)/2,(z+a.z)/2)) {a.state='move';a.tx=x;a.tz=z;a.timer=8;a.quick=R()<(a.kind==='squirrel'?.75:.25);}
    else a.timer=.6+R();
  }
  let want=0;
  if (a.state==='move' || a.state==='flee') {
    const dx=a.tx-a.x,dz=a.tz-a.z,d=Math.hypot(dx,dz),stop=a.tree && a.state==='flee'?a.tree.r+.1:.3;
    want=a.state==='flee'?spec.run:a.quick?spec.walk*2.1:spec.walk;
    if (d<stop || a.timer<=0) {
      if (a.state==='flee' && a.tree && d<stop+.4) {a.state='climb';a.up=.1;a.angle=Math.atan2(a.x-a.tree.x,a.z-a.tree.z);a.timer=6;return;}
      a.state='idle';a.timer=1+R()*4;want=0;
    } else {
      a.yaw=turnTo(a.yaw,Math.atan2(dx,dz),dt*(a.state==='flee'?9:5));
      if (!open(a.x+Math.sin(a.yaw)*.8,a.z+Math.cos(a.yaw)*.8)) {
        // Stopped by a wall or a road: think again.
        if (a.state==='flee') {
          // A tree across a road is not a refuge. Hold a single escape
          // direction while turning instead of rolling a new one each frame.
          if (!a.avoiding) {
            const h=a.yaw+(R()<.5?1.65:-1.65);
            a.tree=null;a.tx=a.x+Math.sin(h)*9;a.tz=a.z+Math.cos(h)*9;a.timer=Math.min(a.timer,2);
          }
          a.avoiding=true;want=0;
        }
        else {a.state='idle';a.timer=.6+R();want=0;}
      } else a.avoiding=false;
    }
  }
  a.speed+=(want-a.speed)*Math.min(1,dt*(want>a.speed?7:5));
  const nx=a.x+Math.sin(a.yaw)*a.speed*dt,nz=a.z+Math.cos(a.yaw)*a.speed*dt;
  const g=world.groundAt(nx,nz,a.y+1.2);
  // Check the actual landing point too. A fast deer can coast past the
  // lookahead while braking, and a narrow stream can lie between samples.
  if (!g || g.provisional || !soft(g.surface) || Math.abs(g.y-a.y)>1.6 || a.speed>.01 && world.waterAt?.(nx,nz)) {
    a.speed=a.lift=a.gait=0;
    return;
  }
  a.x=nx;a.z=nz;
  a.y+=(g.y-a.y)*Math.min(1,dt*12);
  const stride=a.kind==='deer'?(a.speed>4?2.6:1.2):a.kind==='rabbit'?.75:.5;
  a.phase+=a.speed/stride*6.283*dt;
  a.gait=Math.min(a.kind==='deer'?(a.speed>4?.75:.4):.9,a.speed*.5);
  // Hops: the whole body arcs; a deer bounds only at a run.
  const bound=a.kind==='deer'?(a.speed>4?.28:0):a.speed>.3?a.kind==='rabbit'?.11:.055:0;
  a.lift=bound*Math.abs(Math.sin(a.phase*.5));
  a.pitch=bound?Math.cos(a.phase*.5)*Math.sign(Math.sin(a.phase*.5))*(a.kind==='deer'?.16:.3):a.state==='idle' && a.kind==='deer'?.34*Math.max(0,Math.sin(ctx.time*.35+a.size*40)):0;
}

function reachable(a,tree,danger,open) {
  const dx=tree.x-a.x,dz=tree.z-a.z,n=Math.ceil(Math.hypot(dx,dz));
  if (dx*(danger.x-a.x)+dz*(danger.z-a.z)>0) return false;
  for (let i=1;i<n;i++) if (!open(a.x+dx*i/n,a.z+dz*i/n)) return false;
  return true;
}

// Spiral up the far side of the trunk, wait, come down when it is quiet.
function onTrunk(a,dt,ctx,danger) {
  const t=a.tree,high=Math.min(t.h*.42,5.5);
  if (danger) {
    const away=Math.atan2(a.x-danger.x,a.z-danger.z);
    a.angle=turnTo(a.angle,away,dt*2.4);
    if (a.state!=='climb' && a.up<high-.2) a.state='climb';
    a.timer=Math.max(a.timer,5+ctx.R()*5);
  }
  a.speed=0;
  if (a.state==='climb') {a.speed=2.1;a.up+=dt*2.1;a.angle+=dt*.5;if (a.up>=high) {a.state='cling';a.timer=5+ctx.R()*6;}}
  else if (a.state==='cling') {if (a.timer<=0) a.state='descend';}
  else {a.speed=1.2;a.up-=dt*1.2;if (a.up<=.05) {a.state='idle';a.timer=.5;a.up=0;a.x=t.x+Math.sin(a.angle)*(t.r+.25);a.z=t.z+Math.cos(a.angle)*(t.r+.25);a.yaw=a.angle;return;}}
  const r=t.r*(1-.5*a.up/Math.max(4,t.h))+.02,g=ctx.world.groundAt(t.x,t.z);
  a.x=t.x+Math.sin(a.angle)*r;a.z=t.z+Math.cos(a.angle)*r;
  a.y=(g?.y ?? a.y)+a.up;
  a.phase+=a.speed*22*dt;a.gait=a.speed?.7:0;a.lift=0;
}
