// The simulator's camera: at the ball looking down the line, then after the ball, then at the next lie.
// It goes where the ball goes and nowhere else.
import * as THREE from 'three';
import {clearFraction} from '../game/camera.js';

const damp=(a,b,rate,dt)=>a+(b-a)*(1-Math.exp(-rate*dt));
const smooth=t=>t*t*(3-2*t);

export function createFollow(camera,view,leaves) {
  const want=new THREE.Vector3(),look=new THREE.Vector3(),pos=new THREE.Vector3(),eye=new THREE.Vector3(),head=new THREE.Vector3(),from=new THREE.Vector3(),fromLook=new THREE.Vector3(),want2=new THREE.Vector3();
  let mode='aim',yaw=0,blend=1,air=0,dirX=0,dirZ=1;
  const base=s=>view.groundAt(s.x,s.z,s.y+.3)?.y ?? s.y;

  /** Standing behind the ball, as the player does. */
  function aimPose(s,at,radius) {
    const back=3.1,h=1.62,foot=s.y-radius;
    head.set(s.x,foot+h,s.z);
    eye.set(s.x-Math.sin(at)*back,foot+h,s.z-Math.cos(at)*back);
    const g=view.groundAt(eye.x,eye.z,eye.y+.5);
    if (g) eye.y=Math.max(eye.y,g.y+.9);
    const k=clearFraction(view,head,eye,.35);
    // A wall behind: look from over the ball instead of through the wall.
    if (k<1) {eye.lerpVectors(head,eye,k);eye.y+=(1-k)*.5;}
    eye.lerpVectors(head,eye,outOfLeaves(head,eye));
    look.set(s.x+Math.sin(at)*30,foot+h-2.4,s.z+Math.cos(at)*30);
  }
  /** How far along a -> b to stand so that no crown holds the eye. */
  function outOfLeaves(a,b) {
    for (const k of [1,.8,.62,.46,.32]) if (!leaves(a.x+(b.x-a.x)*k,a.y+(b.y-a.y)*k,a.z+(b.z-a.z)*k)) return k;
    return .25;
  }
  function chasePose(s,radius) {
    const v=Math.hypot(s.vx,s.vz);
    if (v>1.5) {const k=Math.min(1,v/20);dirX=dirX*(1-k*.2)+s.vx/v*k*.2;dirZ=dirZ*(1-k*.2)+s.vz/v*k*.2;const l=Math.hypot(dirX,dirZ) || 1;dirX/=l;dirZ/=l;}
    const back=3.4+Math.min(7,v*.14),rise=1.25+Math.min(2.2,v*.045);
    eye.set(s.x-dirX*back,s.y+rise,s.z-dirZ*back);
    head.set(s.x,s.y+Math.max(.35,radius*2),s.z);
    const g=view.groundAt(eye.x,eye.z,eye.y+2);
    if (g) eye.y=Math.max(eye.y,g.y+.9);
    const k=clearFraction(view,head,eye,.35);
    if (k<1) {eye.lerpVectors(head,eye,Math.max(.14,k));eye.y+=(1-k)*.6;}
    eye.lerpVectors(head,eye,outOfLeaves(head,eye));
    look.set(s.x+dirX*2,s.y+.15,s.z+dirZ*2);
  }
  function settle() {camera.position.copy(pos);camera.up.set(0,1,0);camera.lookAt(want);camera.updateMatrixWorld();}
  return {
    get blending() {return blend<1;},
    /** Bring the model down behind the tee, staying on this side of any wall. */
    arrival(s,at,radius) {
      aimPose(s,at,radius);
      const end=want2.set(s.x-Math.sin(at)*18,s.y-radius+10,s.z-Math.cos(at)*18);
      end.lerpVectors(eye,end,clearFraction(view,eye,end,.4));
      return {x:s.x,y:s.y-radius,z:s.z,yaw:at,back:Math.hypot(end.x-s.x,end.z-s.z),up:end.y-s.y+radius};
    },
    from(p) {
      pos.set(p.x,p.y,p.z);
      want.set(p.x+Math.sin(p.yaw)*32,p.y+Math.tan(p.pitch)*32,p.z+Math.cos(p.yaw)*32);
      settle();
    },
    /** Take a stance at once or glide to it. */
    aim(s,at,radius,glide=true) {
      from.copy(pos);fromLook.copy(want);
      mode='aim';yaw=at;blend=glide?0:1;
      dirX=Math.sin(at);dirZ=Math.cos(at);
      if (!glide) {aimPose(s,yaw,radius);pos.copy(eye);want.copy(look);settle();}
    },
    turn(at) {yaw=at;dirX=Math.sin(at);dirZ=Math.cos(at);},
    chase() {mode='chase';air=0;blend=1;},
    update(dt,s,radius) {
      if (mode==='aim') {
        aimPose(s,yaw,radius);
        blend=Math.min(1,blend+dt/1.3);
        if (blend<1) {
          const k=smooth(blend);
          pos.lerpVectors(from,eye,k);want.lerpVectors(fromLook,look,k);
          const low=base(pos);
          pos.y=Math.max(pos.y,low+.7);
        } else {
          pos.x=damp(pos.x,eye.x,9,dt);pos.y=damp(pos.y,eye.y,9,dt);pos.z=damp(pos.z,eye.z,9,dt);
          want.lerp(look,1-Math.exp(-9*dt));
        }
      } else {
        // The ball leaves the eye behind, then the eye catches up.
        air+=dt;
        chasePose(s,radius);
        const rate=.9+4.6*smooth(Math.min(1,air/1.6));
        pos.x=damp(pos.x,eye.x,rate,dt);pos.y=damp(pos.y,eye.y,rate,dt);pos.z=damp(pos.z,eye.z,rate,dt);
        const g=view.groundAt(pos.x,pos.z,pos.y+2);
        if (g) pos.y=Math.max(pos.y,g.y+.7);
        head.set(s.x,s.y+.4,s.z);
        const gap=pos.distanceTo(head);
        if (gap<26) {const k=Math.min(clearFraction(view,head,pos,.3),outOfLeaves(head,pos));if (k<1) pos.lerp(want2.lerpVectors(head,pos,Math.max(.14,k)),1-Math.exp(-14*dt));}
        want.lerp(look,1-Math.exp(-(6+air*4)*dt));
      }
      settle();
    },
  };
}
