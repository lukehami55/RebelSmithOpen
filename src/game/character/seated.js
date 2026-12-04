// Sitting at the controls of something: legs to the floor it has, hands on what steers it. Works in the
// seat's own space: the hips at the origin, +z the way the seat faces. Pure.
import {Quaternion,Vector3,Euler} from 'three';
import {clamp,lerp} from '../core/math.js';
import {gripOf,strokeOf} from '../water/oars.js';

const X=new Vector3(1,0,0),e=new Euler(0,0,0,'YXZ'),q=new Quaternion(),a=new Vector3(),b=new Vector3(),pole=new Vector3(),palm=new Vector3(),dir=new Vector3(),hand=new Quaternion();
/** A point of the hull in the seat's space. */
function local(seat,x,y,z,out) {
  const c=Math.cos(seat.yaw),s=Math.sin(seat.yaw),dx=x-seat.hip[0],dz=z-seat.hip[2];
  return out.set(dx*c-dz*s,y-seat.hip[1],dx*s+dz*c);
}
/** Thighs and shins for a floor `drop` below the hips; ahead leans the shins forward, apart opens the knees. */
function legs(p,drop,{apart=.12,ahead=.12}={}) {
  const L1=.42,L2=.41;
  for (const side of 'LR') {
    const s=side==='L'?1:-1,r=p.rest[side],sin=clamp((drop-.1-L2*Math.cos(ahead))/L1,-.55,.97),down=Math.asin(sin);
    e.set(-Math.PI/2+down+r.knee*.6,s*apart*.4,-s*(r.spread-.05-apart),'YXZ');
    p.get('thigh'+side).setFromEuler(e);
    p.get('shin'+side).setFromAxisAngle(X,Math.PI/2-down-ahead+(r.shin-r.knee)*.5);
    p.get('foot'+side).setFromAxisAngle(X,clamp(ahead-.1,-.5,.6));
  }
}
const hipOf=p=>p.offset[0];
/** Put a hand at a point of the seat's space. */
function grip(p,side,point,{out=.5,down=.8,facing=null}={}) {
  const s=side==='L'?1:-1;
  b.copy(point).add(hipOf(p));
  pole.set(s*out,-down,-.25);
  let h=null;
  // The wrist stops a palm short of what is held.
  if (!facing) {const u=p.wp[p.index.get('upperarm'+side)];dir.copy(u).sub(b);b.addScaledVector(dir.normalize(),.075);}
  if (facing) {dir.set(...facing);palm.set(-s*.35,-.8,.1);h=p.handFacing(side,dir,palm,hand);b.addScaledVector(dir.normalize(),-.06);}
  p.reach(side,b,pole,h);
  p.curl(side,1.15);
}
/**
 * Pose `p` in a seat of water/seats.js. phase: of the paddling stroke in turns; steer -1..1; lean forward in radians.
 * The root is left so the hips rest at their own rest height; hang the figure from there.
 */
export function seatPose(p,seat,{phase=0,steer=0,lean=0,time=0}={}) {
  p.reset();
  const drop=seat.hip[1]-(seat.feet ?? seat.hip[1]-.5),kind=seat.pose,breath=Math.sin(time*1.6)*.012;
  if (kind==='row') {
    const t=(phase%1+1)%1,u=t<.45?t/.45:1-(t-.45)/.55,k=u*u*(3-2*u);
    for (const side of 'LR') {
      const s=side==='L'?1:-1,r=p.rest[side];
      e.set(-1.62+.06*k+r.knee,s*.05,-s*(r.spread-.14),'YXZ');
      p.get('thigh'+side).setFromEuler(e);
      p.get('shin'+side).setFromAxisAngle(X,.72-.1*k);p.get('foot'+side).setFromAxisAngle(X,-.35);
    }
    p.get('spine').setFromAxisAngle(X,lerp(.5,-.22,k));p.get('chest').setFromAxisAngle(X,lerp(.22,-.08,k));p.get('head').setFromAxisAngle(X,lerp(-.4,.12,k));
    p.solve();
    // Facing aft the figure's left is the boat's -x.
    for (const side of 'LR') {gripOf(phase,side==='L'?-1:1,a);local(seat,a.x,a.y,a.z,a);grip(p,side,a,{out:.5,down:.75});}
    void strokeOf;
    p.solve();
    return;
  }
  if (kind==='kayak' || kind==='canoe') {
    const w=Math.sin(phase*Math.PI*2),kayak=kind==='kayak';
    for (const side of 'LR') {
      const s=side==='L'?1:-1,r=p.rest[side];
      e.set(kayak?-1.5:-1.35+r.knee,0,-s*(r.spread-(kayak?.06:.02)),'YXZ');
      p.get('thigh'+side).setFromEuler(e);
      p.get('shin'+side).setFromAxisAngle(X,kayak?.22:1.85);p.get('foot'+side).setFromAxisAngle(X,kayak?-.3:.5);
    }
    e.set(.1+lean,w*.3,0);p.get('spine').setFromEuler(e);
    e.set(.08,w*.3,0);p.get('chest').setFromEuler(e);
    e.set(-.12,-w*.45,0);p.get('head').setFromEuler(e);
    p.solve();
    // Hands on the shaft: what holds it is drawn to match (paddleOf).
    for (const side of 'LR') {paddleGrip(kind,phase,side==='L'?1:-1,a);grip(p,side,a,{out:.6,down:.7});}
    p.solve();
    return;
  }
  if (kind==='board') {
    const w=Math.sin(phase*Math.PI*2);
    for (const side of 'LR') {const s=side==='L'?1:-1,r=p.rest[side];e.set(-.24,0,-s*(r.spread-.14),'YXZ');p.get('thigh'+side).setFromEuler(e);p.get('shin'+side).setFromAxisAngle(X,.42);p.get('foot'+side).setFromAxisAngle(X,-.18);}
    e.set(.2+.12*w,.22,0);p.get('spine').setFromEuler(e);p.get('chest').setFromEuler(e.set(.1,.14,0));p.get('head').setFromEuler(e.set(-.22,-.3,0));
    p.solve();
    for (const side of 'LR') {paddleGrip(kind,phase,side==='L'?1:-1,a);grip(p,side,a,{out:.7,down:.5});}
    p.solve();
    return;
  }
  const astride=kind==='astride',tiller=kind==='tiller';
  const car=kind==='drive';
  legs(p,drop,astride?{apart:.4,ahead:.1}:tiller?{apart:.14,ahead:.25}:car?{apart:.17,ahead:1.0}:{apart:.13,ahead:.18});
  // A car seat leans back; at a boat's wheel one sits up.
  const forward=astride?.22+lean:kind==='helm'?.05+lean:car?-.24+lean*.5:-.04;
  e.set(forward+breath,steer*.06,0);p.get('spine').setFromEuler(e);
  e.set(forward*.4+breath,steer*.06,0);p.get('chest').setFromEuler(e);
  e.set(car?.12:-forward*.7,(tiller?-.6:0)-steer*.12,0);p.get('head').setFromEuler(e);
  p.solve();
  for (const side of 'LR') {
    const h=seat.hands?.[side==='L'?0:1];
    if (!h) { // a hand at rest on the thigh
      a.set(side==='L'?.17:-.17,.1,.3);
      grip(p,side,a,{out:.8,down:.6});p.curl(side,.5);
      continue;
    }
    local(seat,h[0],h[1],h[2],a);
    if (astride) {a.x=lerp(a.x,a.x*.97,1);a.z+=(side==='L'?1:-1)*steer*.06;}
    else if (tiller) a.x+=steer*.1;
    else { // hands follow the rim
      const sign=side==='L'?1:-1,r=Math.hypot(h[0]-seat.hands[1-(side==='L'?0:1)][0],0)/2,t=-steer*.9;
      a.x+=sign*r*(Math.cos(t)-1);a.y+=sign*r*Math.sin(t);
    }
    grip(p,side,a,{out:astride?.9:.55,down:.75,facing:astride?[-.35*(side==='L'?1:-1),.2,1]:[0,.35,1]});
  }
  p.solve();
}

// --- paddles ----------------------------------------------------------------
const LOOK={kayak:{y:.34,z:.46,half:.36},canoe:{y:.34,z:.42,half:.36},board:{y:.34,z:.42,half:.42}};
/** Centre and tilt of a paddle in the seat's space: {x,y,z,yaw,roll,pitch}. */
export function paddleOf(kind,phase,out={}) {
  const w=Math.sin(phase*Math.PI*2),c=Math.cos(phase*Math.PI*2);
  if (kind==='kayak') return Object.assign(out,{x:0,y:LOOK.kayak.y,z:LOOK.kayak.z-.04*Math.abs(w),yaw:w*.5*Math.sign(c || 1)*.4,roll:Math.PI/2-w*.55,pitch:0});
  // One blade, worked on the figure's right.
  return Object.assign(out,{x:-.30,y:kind==='board'?.12:.2,z:.34+.16*c,yaw:0,roll:-.26,pitch:-.45*c+.1});
}
const paddleE=new Euler(0,0,0,'YXZ'),state={};
/** Where a hand (+1 left, -1 right) holds it, in the seat's space. */
export function paddleGrip(kind,phase,sign,out) {
  const s=paddleOf(kind,phase,state),reach=LOOK[kind].half;
  paddleE.set(s.pitch,s.yaw,s.roll,'YXZ');
  // The shaft is +y before it is turned; on one blade the left hand has the top.
  out.set(0,kind==='kayak'?-sign*reach:sign*reach,0).applyQuaternion(q.setFromEuler(paddleE));
  return out.set(out.x+s.x,out.y+s.y,out.z+s.z);
}
