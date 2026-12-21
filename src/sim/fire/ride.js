// Where the engine and its bucket are, and where the player's eye looks. The engine drives itself from stand to stand: the bucket comes
// down over the cab, it pulls away, stops, and the ladder goes up again, all in one slow movement. The eye turns by itself to what
// matters, gently, and never past the homes it is there for. Pure but for the road and stands it is given.
import {clamp,wrap} from '../../game/core/math.js';
import {STOWED} from './block.js';
import {AXLES} from './engine.js';

const FASTEST=7.5,ACCEL=1.5,LIFT=2.9;
const ease=t=>{t=clamp(t,0,1);return t*t*t*(t*(6*t-15)+10);};
const mix=(a,b,k)=>a+(b-a)*k;

/** A value that follows its goal without ever jumping: critically damped. */
export function follower(value,stiff) {
  let v=0;
  return {
    get value() {return value;},get speed() {return v;},
    set(x) {value=x;v=0;},
    step(goal,dt,most=Infinity) {
      for (let left=dt;left>1e-5;) {const h=Math.min(left,1/60);left-=h;v+=((goal-value)*stiff*stiff-2*stiff*v)*h;v=clamp(v,-most,most);value+=v*h;}
      return value;
    },
  };
}

/** How far from the middle of the picture something that matters may lie: across, up and down (radians, in a 54 degree picture). */
const SIDE=.4,TALL=.24,TURN=.85;
/** How far aside it looks while the engine rolls: along a narrow street a wall close by is all there is to see any further round. */
const ASIDE=.72;
/**
 * Which way to look from e, whose own side of the street is at `middle`: at the homes as they stand, turned only as far as it takes to
 * hold everything in `points` ({x,y,z,w}) in the picture, or at the weight of them when they are too far apart for that.
 */
export function frameOf(e,middle,rest,points,most=TURN) {
  const way=p=>wrap(Math.atan2(p.x-e.x,p.z-e.z)-middle),rise=p=>Math.atan2(p.y-e.y,Math.max(6,Math.hypot(p.x-e.x,p.z-e.z)));
  const hold=(value,list,room)=>{
    const lo=Math.min(...list.map(p=>p[0])),hi=Math.max(...list.map(p=>p[0]));
    if (hi-lo<room*2) return clamp(value,hi-room,lo+room);
    if (hi-lo<room*2.5) return (lo+hi)/2;
    return list.reduce((n,p)=>n+p[0]*p[1],0)/list.reduce((n,p)=>n+p[1],0);
  };
  let yaw=rest?clamp(way(rest),-.4,.4):0,pitch=rest?rise(rest)+.02:-.15;
  if (points.length) {yaw=hold(yaw,points.map(p=>[way(p),p.w]),SIDE);pitch=hold(pitch,points.map(p=>[rise(p),p.w]),TALL);}
  return {yaw:middle+clamp(yaw,-most,most),pitch:clamp(pitch,-.36,.2)};
}

/**
 * The best way to look from a bucket on the move. ways: [{yaw,free,fire}]: how far it is open (metres, the mean over the width of the
 * picture) and how much burns there in plain sight; was: the way chosen last, kept unless another is clearly better; along: down the
 * street; to: the homes it drives to. Pure.
 */
export function openWay(ways,{along,to,was=null}) {
  let best=null,top=-Infinity;
  for (const w of ways) {
    const k=Math.min(1,w.free/42)*1.5-(w.free<13?1.4:0)+Math.min(1.1,w.fire)*.9-Math.abs(wrap(w.yaw-along))*.16-Math.abs(wrap(w.yaw-to))*.12+(was!==null && Math.abs(wrap(w.yaw-was))<.08?.16:0);
    if (k>top) {top=k;best=w;}
  }
  return best;
}

export function createRide({road,stands,first=0,still=false}) {
  let s=stands[first].s,speed=0,at=first,to=first,mode='stand',lift=1,age=0,moved=0,steer=0,brake=0,swayT=0;
  const yaw=follower(Math.atan2(stands[first].rx,stands[first].rz),2.1),pitch=follower(-.16,2.1),eye={x:0,y:0,z:0},pose={x:0,y:0,z:0,yaw:0,pitch:0,roll:0};
  let jolt=0,raised=0,rising=false;
  const facing=i=>Math.atan2(stands[i].rx,stands[i].rz);
  /** The chassis: its axles on the road, so that it bends round a corner and tilts with a hill as a long vehicle does. */
  function chassis() {
    const a=road.at(s+AXLES[0]),b=road.at(s+(AXLES[1]+AXLES[2])/2),dx=a.x-b.x,dz=a.z-b.z,l=Math.hypot(dx,dz) || 1,k=-((AXLES[1]+AXLES[2])/2)/(AXLES[0]-(AXLES[1]+AXLES[2])/2);
    pose.x=mix(b.x,a.x,k);pose.z=mix(b.z,a.z,k);pose.y=mix(b.y,a.y,k);pose.yaw=Math.atan2(dx,dz);pose.pitch=-Math.atan2(a.y-b.y,l);
    const c=road.at(s+AXLES[0]+3);
    steer=clamp(wrap(Math.atan2(c.x-a.x,c.z-a.z)-pose.yaw)*1.4,-.6,.6);
  }
  function place() {
    chassis();
    // Over the turntable when it is down; where the stand says when it is up.
    const sx=pose.x+Math.sin(pose.yaw)*-.2,sz=pose.z+Math.cos(pose.yaw)*-.2,c=stands[mode==='drive' || mode==='down' && lift<.02?to:at].eye,k=ease(lift),side=ease(clamp(lift*1.25-.2,0,1));
    eye.x=mix(sx,c.x,side);eye.y=mix(pose.y+STOWED,c.y,k);eye.z=mix(sz,c.z,side);
    const far=stands[at].over;
    if (raised && far) {const u=ease(raised)*k;eye.x=mix(eye.x,far.x,u);eye.y=mix(eye.y,far.y,u);eye.z=mix(eye.z,far.z,u);}
    if (still) return;
    // A bucket on a long ladder is never quite still.
    eye.x+=Math.sin(swayT*.83)*.035*k+Math.sin(swayT*2.1)*.008;eye.y+=Math.sin(swayT*.61+1)*.025*k+jolt*Math.sin(swayT*21)*.09+Math.sin(swayT*9)*.006*Math.min(1,speed/4);eye.z+=Math.sin(swayT*.71+2)*.035*k;
  }
  place();
  return {
    pose,eye,
    /** Where the eye is while it drives: over the cab. */
    get cab() {return {x:pose.x,y:pose.y+STOWED,z:pose.z};},
    get yaw() {return yaw.value;},get pitch() {return pitch.value;},get lift() {return lift;},get speed() {return speed;},get steer() {return steer;},get moved() {return moved;},get brake() {return brake;},get mode() {return mode;},get at() {return at;},get to() {return to;},get s() {return s;},
    get jack() {return mode==='stand'?1:mode==='down'?ease(lift*2-1):mode==='up'?ease(lift*2):0;},
    go(i) {to=i;if (mode==='stand') {mode='down';age=0;}},
    kick(k) {jolt=Math.min(1,jolt+k);},
    /** The ladder goes on up from where it stands, over the roofs, while the player goes on throwing. False where there is no room to. */
    rise() {if (mode!=='stand' || rising || !stands[at].over) return false;rising=true;return true;},
    get raised() {return raised;},
    /** look: {rest,points} as frameOf takes them, or null; open: {yaw,pitch}, the way to look while it is on the move. Returns true in the moment it stands again. */
    update(dt,look=null,open=null) {
      age+=dt;swayT+=dt;jolt=Math.max(0,jolt-dt*1.7);moved=0;brake=0;
      let arrived=false;
      if (mode==='drive') {raised=0;rising=false;} else if (rising && raised<1) raised=Math.min(1,raised+dt/6.5);
      if (mode==='down') {
        // It looks round to the open street first: going down with a wall before its eyes is no ride.
        if (age>(open && Math.abs(wrap(open.yaw-yaw.value))>.5?3.2:.5)) lift=Math.max(0,lift-dt/LIFT);
        if (lift===0) mode='drive';
      } else if (mode==='drive') {
        const left=stands[to].s-s,dir=Math.sign(left) || 1,can=Math.sqrt(2*ACCEL*.8*Math.max(0,Math.abs(left)-.05)),want=Math.min(dir>0?FASTEST:5,can);
        brake=want<speed-.02?1:0;
        speed+=clamp(want-speed,-dt*ACCEL*2,dt*ACCEL);
        const step=Math.min(Math.abs(left),Math.max(speed,.12)*dt);
        s+=step*dir;moved=step*dir;
        if (Math.abs(stands[to].s-s)<.06) {s=stands[to].s;speed=0;at=to;mode='up';}
      } else if (mode==='up') {
        lift=Math.min(1,lift+dt/(LIFT*1.1));
        if (lift===1) {mode='stand';arrived=true;}
      }
      place();
      // On the way it looks ahead and to the side it will work on, with the fire it drives to in the picture; at a stand, at what matters.
      let goal=facing(mode==='drive' || mode==='up'?to:at),tilt=-.15;
      if (open && (mode==='drive' || mode==='down' || lift<.72)) {goal=open.yaw;tilt=clamp(open.pitch ?? -.06,-.16,.12);}
      else if (mode==='drive') {
        goal=pose.yaw+wrap(goal-pose.yaw)*.62;
        if (look?.points.length) {const f=frameOf(eye,goal,null,look.points,1.3);goal=f.yaw;tilt=clamp(f.pitch,-.15,.08);}
        const along=pose.yaw+(stands[to].s<s?Math.PI:0);
        goal=along+clamp(wrap(goal-along),-ASIDE,ASIDE);
      } else if (look) {const f=frameOf(eye,goal,look.rest,look.points);goal=f.yaw;tilt=f.pitch;}
      else if (mode==='stand') tilt=-Math.atan2(eye.y-pose.y-4,24);
      // Gently at a stand; quicker while it is on the move, and quickest past whatever lies between the street and the fire.
      const off=wrap(goal-yaw.value);
      yaw.step(yaw.value+off,dt,mode==='down'?1.1:mode==='up' || open && mode!=='stand'?1.05:Math.abs(off)>.7?.9:.5);pitch.step(tilt,dt,.28);
      return arrived;
    },
  };
}
