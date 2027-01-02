// How the helicopter hangs about the player's eye: which way its open door faces, how it leans as it gathers and loses speed, how it is
// thrown when something strikes it, and where in the cabin the player sits so that its frame frames the picture and never covers it. Pure.
import {ease,turnTo} from './flight.js';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,k)=>a+(b-a)*k;
/** The opening in its left side: from z to z, from y to y, and how far out it is; its upper and lower edge lie a little further in. */
export const DOOR={back:-.95,front:.75,low:.80,high:2.22,out:1.03,upper:.14,lower:.06};
/** Where the frame's four sides stand in the picture (0 its middle, 1 its edge): at rest, and the furthest in they ever come. */
export const FRAME={front:.82,back:.86,high:.85,low:.87},LEAST={front:.7,back:.72,high:.7,low:.72};

/** Follows a value to where it is wanted with no jump in its speed: `time` seconds or so, never past it. s {x,v}. */
export function follow(s,to,dt,time) {
  const w=2/time,x=w*dt,e=1/(1+x+.48*x*x+.235*x*x*x),d=s.x-to,t=(s.v+w*d)*dt;
  s.v=(s.v-w*t)*e;s.x=to+(d+t)*e;
  return s.x;
}

/**
 * The seat from which the door's frame stands in the picture as `frame` says. aside: how far the look is turned from straight out of the
 * door (more of it: toward the tail); rise: the look's pitch over the ship's own, bank included; w, h: tangents of half the picture's
 * width and height. Returns {d: metres from the opening, z, y}.
 */
export function seatFor({aside=0,rise=0,w,h},frame=FRAME,hint=null) {
  const angle=v=>Math.tan(clamp(v,.05,1.38)),A=angle(Math.atan(frame.front*w)-aside),B=angle(Math.atan(frame.back*w)+aside),C=angle(Math.atan(frame.high*h)+rise),S=angle(Math.atan(frame.low*h)-rise);
  const across=(DOOR.front-DOOR.back)/(A+B),up=(DOOR.high-DOOR.low+DOOR.upper*C+DOOR.lower*S)/(C+S),d=clamp(Math.min(across,up,1.14/C+DOOR.upper,1.3/S+DOOR.lower,hint?.d ?? 1.75),.16,1.75);
  // Where there is room to choose, the front post and the upper edge are what is seen; or as near to the hint as may be.
  const zs=[DOOR.back+d*B,DOOR.front-d*A],ys=[DOOR.low+Math.max(0,d-DOOR.lower)*S,DOOR.high-Math.max(0,d-DOOR.upper)*C];
  const within=(v,[a,b])=>a<=b?clamp(v,a,b):(a+b)/2;
  return {d,z:within(hint?.z ?? zs[1],zs),y:clamp(within(hint?.y ?? clamp(ys[1],1.28,1.84),ys),1.05,2.14)};
}

/** The three axes of what is turned by yaw, then pitch, then roll (three's YXZ), each [x,y,z] in the world. */
function axes(yaw,pitch,roll) {
  const c=Math.cos(yaw),s=Math.sin(yaw),p=Math.cos(pitch),q=Math.sin(pitch),r=Math.cos(roll),t=Math.sin(roll),turn=(x,y,z)=>[c*x+s*z,y,c*z-s*x];
  return [turn(r,p*t,q*t),turn(-t,p*r,q*r),turn(0,-q,p)];
}
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
// Places on the door's frame, {l out, u up, f ahead}, and which way in the picture each has to be from its middle.
const EDGES=[...[1.15,1.5,1.85].flatMap(u=>[['front',DOOR.out,u,DOOR.front,0,1],['back',DOOR.out,u,DOOR.back,0,-1]]),['high',DOOR.out-DOOR.upper-.01,DOOR.high,-.1,1,1],['low',DOOR.out-DOOR.lower,DOOR.low,-.1,1,-1]];
/**
 * How far each of those is out from `least` of the way to the picture's edge, with every turn and lean of ship and eye at once: above 0 is
 * well. It is a straight measure of the seat, so between two seats it changes evenly. pose {yaw,nose,bank,roll}, look {yaw,pitch}.
 */
export function margins({d,z,y},pose,look,{w,h},least=0) {
  const ship=axes(pose.yaw,pose.nose,-pose.bank),eye=axes(look.yaw+Math.PI,look.pitch,-pose.roll);
  return EDGES.map(([side,l,u,f,k,sign])=>{
    const a=l-DOOR.out+d,b=u-y,c=f-z,v=[0,1,2].map(i=>ship[0][i]*a+ship[1][i]*b+ship[2][i]*c),deep=-dot(eye[2],v);
    return {side,out:sign*dot(eye[k],v)/(k?h:w)-least*deep,deep};
  });
}
/** The seat, leaned toward the opening as far as it must be for none of the frame to stand further in than `least`, and no further. */
export function leanOut(seat,pose,look,open,least) {
  const near={d:.18,z:-.1,y:clamp(seat.y,1.3,1.75)},there=margins(near,pose,look,open,least);let k=0;
  margins(seat,pose,look,open,least).forEach(({out},i)=>{if (out<0) k=Math.max(k,there[i].out>0?out/(out-there[i].out):1);});
  return k?{d:lerp(seat.d,near.d,k),z:lerp(seat.z,near.z,k),y:lerp(seat.y,near.y,k)}:seat;
}

// --- thrown out of its way ------------------------------------------------------------------
/** Seconds from the blow until it hangs still again, and until aiming is as before. */
export const SPIN=3.2,STEADY=2.4;
/** Smooth from one of these to the next, at rest at each: [seconds, value]. */
const keyed=(keys,t)=>{for (let i=1;i<keys.length;i++) if (t<keys[i][0]) {const [a,p]=keys[i-1],[b,q]=keys[i];return lerp(p,q,ease((t-a)/(b-a)));}return keys.at(-1)[1];};
// It lurches over at once, swings back past level and is caught; the nose goes round slower, and comes home as the pilot has it again.
const TURN=[[0,0],[1,1],[2.25,-.1],[SPIN,0]],BODY=[[0,0],[.66,1],[1.8,-.25],[SPIN,0]],TILT=[[0,0],[.45,1],[1.25,-.58],[2.05,.22],[2.7,-.06],[SPIN,0]],DROP=[[0,0],[1.05,1],[2.5,-.07],[SPIN,0]],AWAY=[[0,0],[.75,1],[SPIN,0]];
/** Someone who is easily made sick is told by the leaning of the cabin, hardly by the turning of the world. */
const FULL={turn:.54,body:.36,tilt:.44,drop:7,away:3.6,jolt:1},CALM={turn:.05,body:.06,tilt:.012,drop:.7,away:.4,jolt:0};
/**
 * t seconds after a blow of strength k, 0…1: {turn: the look, radians, body: the ship's own turn besides, tilt, drop, away: metres down and
 * back, jolt 0…1: how hard it shakes}. side 1: its tail is struck and its nose comes round to the left. A gust is a third of it and turns
 * the look hardly at all.
 */
export function thrown(t,{k=1,side=1,gust=false,room=1},calm=false) {
  if (t<0 || t>=SPIN) return {turn:0,body:0,tilt:0,drop:0,away:0,jolt:0};
  const q=calm?CALM:FULL,g=gust?.36:1;
  return {turn:q.turn*k*side*(gust?.16:1)*keyed(TURN,t),body:q.body*k*side*g*keyed(BODY,t),tilt:q.tilt*k*side*g*keyed(TILT,t),drop:q.drop*k*room*g*keyed(DROP,t),away:q.away*k*room*(gust?1:.8)*keyed(AWAY,t),jolt:q.jolt*k*g*Math.min(1,t/.05)*Math.exp(-t*2.1)*ease(Math.min(1,(SPIN-t)*2))};
}

/** The ship about an eye. update() says how it lies and where in it the eye is; knock() strikes it. */
export function createShip({calm=false}={}) {
  const v={x:0,y:0,z:0},yaw={x:0,v:0},nose={x:0,v:0},bank={x:0,v:0},ax={x:0,v:0},az={x:0,v:0},slow={aside:{x:0,v:0},rise:{x:0,v:0},w:{x:.8,v:0},h:{x:.45,v:0}};
  const pose={yaw:0,nose:0,bank:0,roll:0,seat:{d:1,z:-.1,y:1.6},l:0,u:0,f:0,shakeX:0,shakeY:0};
  let blow=null,clock=0,fresh=true,last=-99,buzz=0;
  const now=()=>blow?thrown(blow.t,blow,calm):thrown(-1,{});
  return {
    pose,
    /** The next picture is a first one: nothing to follow from. */
    reset() {fresh=true;blow=null;last=-99;clock=0;},
    /** What the blow does to the look and the place now (stand.js puts the eye there). */
    get thrown() {return now();},
    /** 0…1: how far from still it is. */
    get spinning() {return blow && !blow.gust && blow.t<SPIN?1-ease((blow.t-1.2)/(SPIN-1.2)):0;},
    /** Seconds since the last blow that turned it, or Infinity. */
    get since() {return clock-last;},
    /**
     * Something strikes it or goes by close. k 0…1; side 1: at the tail, -1: at the nose; gust: only its wind; room 0…1: how much of the
     * way down and back is free of houses. While it is still thrown from the last, and for `rest` seconds after, it is a gust at most.
     * Returns what it did: 'spin', 'gust' or null when it is too soon for either.
     */
    knock({k=1,side=1,gust=false,room=1,rest=9}) {
      if (blow && blow.t<SPIN*.8) return null;
      if (clock-last<rest) gust=true;
      blow={t:0,k:clamp(k,.25,1),side,gust,room};
      if (!gust) last=clock;
      return gust?'gust':'spin';
    },
    /** Shaken for a moment without being moved: a step, a blow close by. */
    rattle(k) {if (!calm) buzz=Math.min(1,Math.max(buzz,k));},
    /**
     * Each frame. look {yaw,pitch}; speed {x,y,z} m/s of the eye's place; w, h: tangents of half the picture. loose: how far the door may
     * lag behind the look, radians.
     */
    update(dt,{look,speed,w,h,loose=.3}) {
      clock+=dt;if (blow && (blow.t+=dt)>=SPIN) blow=null;
      const hit=now(),out=look.yaw-Math.PI/2;
      if (fresh) {Object.assign(v,speed);yaw.x=out;yaw.v=nose.x=nose.v=bank.x=bank.v=ax.x=ax.v=az.x=az.v=0;slow.aside.x=slow.aside.v=0;slow.rise.x=look.pitch;slow.rise.v=0;slow.w.x=w;slow.h.x=h;slow.w.v=slow.h.v=0;}
      // It leans the way it is pulled, and is slow about it.
      const q=dt>0 && !fresh?1/dt:0;
      follow(ax,clamp((speed.x-v.x)*q,-60,60),dt,.5);follow(az,clamp((speed.z-v.z)*q,-60,60),dt,.5);Object.assign(v,speed);
      // Its own turning goes on without a jump where the compass does.
      const want=yaw.x+turnTo(yaw.x,out),lag=clamp(follow(yaw,want,dt,1.05)-want,-loose,loose);
      yaw.x=want+lag;
      const s=Math.sin(yaw.x),c=Math.cos(yaw.x),ahead=ax.x*s+az.x*c,left=ax.x*c-az.x*s,hang=calm?0:1;
      follow(nose,clamp(ahead*.045,-.15,.15),dt,.8);
      // To look down past its floor it is laid over toward its open door, as a pilot does it: the frame stays where it is in the picture.
      follow(bank,clamp(left*.05,-.15,.15)+clamp(-look.pitch-.5,0,.62),dt,.8);
      pose.yaw=yaw.x+hit.body+hang*(.014*Math.sin(clock*.43)+.008*Math.sin(clock*.97+2));
      pose.nose=nose.x+hang*(.008*Math.sin(clock*.61+1)+.004*Math.sin(clock*1.31))+hit.tilt*1.2;
      pose.bank=bank.x+hang*(.009*Math.sin(clock*.52)+.004*Math.sin(clock*1.13+2))-Math.abs(hit.tilt)*.16;
      // The world tips with it: in its own leaning by a part only, for the player's head keeps upright, but thrown over it goes all the way,
      // and the door's frame a little further than the eye.
      pose.roll=(nose.x*.3+hit.tilt)*hang+(calm?hit.tilt:0);
      // Where the player sits: settled over a second or so, and moved at once only when the frame would come in too far.
      const aside=turnTo(pose.yaw+Math.PI/2,look.yaw),rise=look.pitch+pose.bank;
      const t={aside:follow(slow.aside,clamp(aside,-.2,.2)*.5,dt,1.3),rise:follow(slow.rise,rise,dt,1.1),w:follow(slow.w,w,dt,.5),h:follow(slow.h,h,dt,.5)};
      // That takes turn and tilt one by one, and is right for one of them. Steeply down and turning at once, over the monster, they mix: then
      // the player leans out. Not while it is thrown: there the cabin is meant to swing past.
      const swung=Math.min(1,(Math.abs(hit.body)+Math.abs(hit.tilt))*4);
      const held=leanOut(seatFor({aside,rise,w,h},LEAST,seatFor(t)),pose,look,{w,h},lerp(.66,-.6,swung));
      pose.seat=held;
      buzz=Math.max(0,buzz-dt*1.7);
      // Its blades and its engine, felt in the frame: a millimetre or two. More of it when it is shaken.
      const shake=hang*(.0011+.009*buzz*buzz+.013*hit.jolt);
      pose.shakeX=Math.sin(clock*71)*shake*.6+Math.sin(clock*113+1)*shake*.4;pose.shakeY=Math.sin(clock*83+2)*shake*.7+Math.sin(clock*127)*shake*.3;
      pose.l=DOOR.out-held.d;pose.u=held.y+pose.shakeY;pose.f=held.z+pose.shakeX;
      fresh=false;
      return pose;
    },
  };
}
/** Where the frame's sides stand in the picture for a seat: the check of the above, and for the tools. */
export function frameOf({d,z,y},{aside=0,rise=0,w,h}) {
  return {front:Math.tan(Math.atan((DOOR.front-z)/d)+aside)/w,back:Math.tan(Math.atan((z-DOOR.back)/d)-aside)/w,high:Math.tan(Math.min(1.5,Math.atan((DOOR.high-y)/Math.max(.01,d-DOOR.upper))-rise))/h,low:Math.tan(Math.min(1.5,Math.atan((y-DOOR.low)/Math.max(.01,d-DOOR.lower))+rise))/h};
}
