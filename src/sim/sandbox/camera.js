// The sandbox's camera: behind the disc where it lies, then after it, as far back as its size asks for. It goes with the
// throw and is never steered.
import {Vector3} from 'three';
import {clearFraction} from '../../game/camera.js';
import {boxOf,segmentHit} from '../../game/physics/shapes.js';
import {LITTLE,highOf,sizeOf,standOff} from './eye.js';

const damp=(a,b,rate,dt)=>a+(b-a)*(1-Math.exp(-rate*dt)),smooth=t=>t*t*(3-2*t);

/** leaves(x,y,z): is a point among leaves, of a tree or a shrub? heightOf(s): how high the disc is over the ground. */
export function createCamera(camera,view,leaves,disc,heightOf=()=>0) {
  const look=new Vector3(),pos=new Vector3(),eye=new Vector3(),head=new Vector3(),from=new Vector3(),fromLook=new Vector3(),want=new Vector3(),spare=new Vector3(),fov=camera.fov;
  let mode='aim',yaw=0,blend=1,air=0,dx=0,dz=1,shake=0,kick=0,clock=0,size=1,pace=1,fast=0,h=0,hv=0;
  const K=()=>size**.72,high=()=>highOf(size);
  const floor=(p,least)=>{const g=view.groundAt(p.x,p.z,p.y+2);if (g) p.y=Math.max(p.y,g.y+least);};
  const edge={nx:0,ny:0,nz:0},bulky=c=>{const b=boxOf(c);return Math.max(b[2]-b[0],b[3]-b[1])>.9;};
  /** Share of the way from a to b that is clear, of walls and of fences alike. */
  function clear(a,b,r) {
    let k=clearFraction(view,a,b,r);
    const l=Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z) || 1,h=view.raycast(a.x,a.y,a.z,(b.x-a.x)/l,(b.y-a.y)/l,(b.z-a.z)/l,l+r,{sheer:false,ground:false});
    if (h && (h.kind==='fence' || h.kind==='tree' || h.collider && bulky(h.collider))) k=Math.min(k,Math.max(.06,(h.t-r)/l));
    // A yard wall drawn as close detail has only its body to be met by.
    for (const c of view.colliders((a.x+b.x)/2,(a.z+b.z)/2,l/2+.5)) {
      if (c.gone || c.kind!=='fence' || c.type!=='prism') continue;
      const t=segmentHit(c,a.x,a.y,a.z,b.x,b.y,b.z,k,edge);
      if (t>=0) k=Math.max(.06,Math.min(k,t-r/l));
    }
    return k;
  }
  function outOfLeaves(a,b) {
    for (const k of [1,.8,.62,.46,.32]) if (!leaves(a.x+(b.x-a.x)*k,a.y+(b.y-a.y)*k,a.z+(b.z-a.z)*k)) return k;
    return .25;
  }
  // Where to stand behind a small one: as a player would if that is open, or the nearest to it that is.
  const STANDS=[];
  for (const b of [1,.8,.6,.42,.28]) for (const h of [1,.75,1.35,.55,1.8]) STANDS.push([b,h,Math.abs(1-b)*1.2+Math.abs(1-h)]);
  STANDS.sort((p,q)=>p[2]-q[2]);
  const stand={x:NaN,z:NaN,yaw:NaN,back:1,high:1};
  function chooseStand(s,foot,h,back) {
    if (Math.hypot(s.x-stand.x,s.z-stand.z)<.05 && Math.abs(yaw-stand.yaw)<.04) return;
    Object.assign(stand,{x:s.x,z:s.z,yaw});
    let least=Infinity;
    for (const [b,k,far] of STANDS) {
      const y=foot+h*k;
      head.set(s.x,y,s.z);
      eye.set(s.x-Math.sin(yaw)*back*b,y,s.z-Math.cos(yaw)*back*b);
      floor(eye,.6);
      let bad=far;
      if (leaves(eye.x,eye.y,eye.z)) bad+=4;
      if (leaves((eye.x+head.x)/2,(eye.y+head.y)/2,(eye.z+head.z)/2)) bad+=1.5;
      if (leaves(head.x,head.y,head.z)) bad+=1;
      // The ball itself must be in sight, not only the air above it.
      spare.set(s.x,s.y+Math.max(.15,disc.radius*.8),s.z);
      bad+=(1-clear(spare,eye,.2))*5+(1-clear(head,eye,.35))*1.5;
      // What stands just before the eye hides the line as well.
      if (leaves(s.x+Math.sin(yaw)*1.2,y,s.z+Math.cos(yaw)*1.2)) bad+=.5;
      if (bad<least) {least=bad;stand.back=b;stand.high=k;}
      if (bad<=far+1e-6) break;
    }
  }
  /** Between the disc and where the eye would be: closer when it is small, higher when it is large. */
  function unblock(reach) {
    if (size<LITTLE) {
      const k=clear(head,eye,.3);
      if (k<1) {eye.lerpVectors(head,eye,Math.max(.14,k));eye.y+=(1-k)*.55;}
      eye.lerpVectors(head,eye,outOfLeaves(head,eye));
      return;
    }
    const high=eye.y;
    for (let i=0;i<5;i++) {
      eye.y=high+reach*.28*i;
      if (clearFraction(view,head,eye,.4)>.97) return;
    }
  }
  function aimPose(s) {
    const foot=s.y-disc.radius;
    let h=1.62*size**.64*high(),back=3.1*K();
    if (size<LITTLE) {chooseStand(s,foot,h,back);h*=stand.high;back*=stand.back;}
    head.set(s.x,foot+h,s.z);
    eye.set(s.x-Math.sin(yaw)*back,foot+h,s.z-Math.cos(yaw)*back);
    floor(eye,size<LITTLE?.6:.9);
    if (size<LITTLE) {const k=clear(head,eye,.3);if (k<1) eye.lerpVectors(head,eye,Math.max(.1,k));}
    else unblock(back);
    look.set(s.x+Math.sin(yaw)*30*K(),foot+h-2.4*K()*high()**1.6,s.z+Math.cos(yaw)*30*K());
    const run=Math.hypot(s.x-eye.x,s.z-eye.z);
    if (disc.hover) {
      // A thrown one, held up at hand height: the eye stands where a player stands and looks out through the screen, as level as
      // lets it see both what it holds and the ring on the ground under it (about ten degrees down from the hand, more for a giant).
      const held=Math.atan2(foot+disc.hover+disc.radius-eye.y,Math.max(.05,run)),ring=Math.atan2(foot-eye.y,Math.max(.05,run));
      const pitch=Math.max(-.38,Math.min(-.07,(held+ring)/2)),ahead=30*K();
      look.set(eye.x+Math.sin(yaw)*ahead,eye.y+Math.tan(pitch)*ahead,eye.z+Math.cos(yaw)*ahead);
      return;
    }
    // Standing close, look down far enough that the ball stays in the lower part of the picture.
    const drop=Math.atan2(eye.y-s.y,Math.max(.05,run)),ahead=Math.hypot(look.x-eye.x,look.z-eye.z),now=Math.atan2(eye.y-look.y,ahead),want=drop-camera.fov*Math.PI/180*.3;
    if (want>now) look.y=eye.y-Math.tan(Math.min(1.3,want))*ahead;
  }
  function chasePose(s) {
    const v=Math.hypot(s.vx,s.vz),p=fast=v/pace;
    if (v>1.5*pace) {const k=Math.min(1,p/20)*.2;dx=dx*(1-k)+s.vx/v*k;dz=dz*(1-k)+s.vz/v*k;const l=Math.hypot(dx,dz) || 1;dx/=l;dz/=l;}
    const {back,rise}=size<LITTLE?{back:(3.3+Math.min(5.5,p*.14))*K(),rise:(1.3+Math.min(1.8,p*.04))*size**.7*high()}:standOff(disc,h,size);
    eye.set(s.x-dx*back,s.y+rise,s.z-dz*back);
    head.set(s.x,s.y+Math.max(.35,disc.radius*2),s.z);
    floor(eye,.9);
    unblock(back);
    look.set(s.x+dx*2*K(),s.y+.15*K(),s.z+dz*2*K());
  }
  /** Brings a point that trails its goal to within most of it. */
  function lag(p,goal,most) {
    const d=p.distanceTo(goal);
    if (d>most) p.lerpVectors(goal,p,most/d);
  }
  function settle(dt) {
    clock+=dt;
    camera.position.copy(pos);
    camera.up.set(0,1,0);
    camera.lookAt(want);
    if (shake>.002) {
      const a=shake*shake*.05;
      camera.rotateZ(Math.sin(clock*47)*a);camera.rotateX(Math.sin(clock*61+2)*a*.8);camera.rotateY(Math.sin(clock*53+4)*a*.8);
    }
    shake*=Math.exp(-5*dt);kick*=Math.exp(-5.5*dt);
    const f=fov+kick*9+(mode==='chase'?Math.min(5,Math.max(0,fast-12)*.35):0);
    if (Math.abs(camera.fov-f)>.02) {camera.fov+=(f-camera.fov)*Math.min(1,dt*14);camera.updateProjectionMatrix();}
    camera.updateMatrixWorld();
  }
  return {
    get blending() {return blend<1;},
    /** How far through its glide to a new stance it is, 0..1. */
    get glide() {return blend;},
    get stand() {return {...stand};},
    get lift() {return h;},
    clear,
    shake(k) {shake=Math.min(1,Math.max(shake,k));},
    kick(k) {kick=Math.min(1,kick+k);},
    /** Take a stance at once or glide to it. */
    aim(s,at,glide=true) {
      from.copy(pos);fromLook.copy(want);
      mode='aim';yaw=at;blend=glide?0:1;fast=0;
      dx=Math.sin(at);dz=Math.cos(at);
      if (glide) return;
      size=sizeOf(disc);pace=disc.pace;shake=kick=0;
      aimPose(s);pos.copy(eye);want.copy(look);settle(0);
    },
    turn(at) {yaw=at;dx=Math.sin(at);dz=Math.cos(at);},
    /** Stand at a pose {x,y,z,yaw,pitch} (where the arrival's model came down to), to glide from it to the stance. */
    from(p) {size=sizeOf(disc);pace=disc.pace;shake=kick=0;pos.set(p.x,p.y,p.z);want.set(p.x+Math.sin(p.yaw)*Math.cos(p.pitch)*100,p.y+Math.sin(p.pitch)*100,p.z+Math.cos(p.yaw)*Math.cos(p.pitch)*100);settle(0);},
    chase() {mode='chase';air=0;blend=1;h=hv=0;},
    update(dt,s) {
      // Room for what it has grown to, without a jump.
      size=Math.exp(damp(Math.log(size),Math.log(sizeOf(disc)),2.6,dt));
      pace=disc.pace;
      if (mode==='aim') {
        aimPose(s);
        blend=Math.min(1,blend+dt/1.3);
        if (blend<1) {
          const k=smooth(blend);
          pos.lerpVectors(from,eye,k);want.lerpVectors(fromLook,look,k);
          floor(pos,.7);
        } else {
          pos.x=damp(pos.x,eye.x,9,dt);pos.y=damp(pos.y,eye.y,9,dt);pos.z=damp(pos.z,eye.z,9,dt);
          want.lerp(look,1-Math.exp(-9*dt));
        }
      } else {
        // The disc leaves the eye behind, then the eye catches up.
        air+=dt;
        // Its height over the ground, sprung: the eye eases out as it climbs and in as it comes down, never by a jerk.
        const goal=heightOf(s);
        for (let left=dt;left>1e-6;left-=.05) {const k=Math.min(.05,left);hv+=((goal-h)*5.3-4.6*hv)*k;h=Math.max(0,h+hv*k);}
        chasePose(s);
        // Close behind it from the first instant: an eye left standing at the hand made the throw look fast, then slow as it caught up.
        const rate=2.6+2.9*smooth(Math.min(1,air/1.2));
        pos.x=damp(pos.x,eye.x,rate,dt);pos.y=damp(pos.y,eye.y,rate,dt);pos.z=damp(pos.z,eye.z,rate,dt);
        floor(pos,.7);
        if (size<LITTLE) {
          head.set(s.x,s.y+.4,s.z);
          if (pos.distanceTo(head)<26) {const k=Math.min(clear(head,pos,.3),outOfLeaves(head,pos));if (k<1) pos.lerp(spare.lerpVectors(head,pos,Math.max(.14,k)),1-Math.exp(-14*dt));}
        }
        want.lerp(look,1-Math.exp(-(6+air*4)*dt));
        // However fast a large one goes, it is never left further behind than an ordinary one would be at its scale.
        const room=Math.hypot(eye.x-s.x,eye.y-s.y,eye.z-s.z);
        lag(pos,eye,room*4);lag(want,look,room);
        floor(pos,.7);
      }
      settle(dt);
    },
  };
}
