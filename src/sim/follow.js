// The simulator's camera: at the ball looking down the line, then after the ball, then at the next lie.
// It goes where the ball goes and nowhere else.
import * as THREE from 'three';
import {crownOf,crownWidth} from './crowns.js';

const damp=(a,b,rate,dt)=>a+(b-a)*(1-Math.exp(-rate*dt));
const smooth=t=>t*t*(3-2*t);

export function createFollow(camera,view) {
  const want=new THREE.Vector3(),look=new THREE.Vector3(),pos=new THREE.Vector3(),eye=new THREE.Vector3(),head=new THREE.Vector3(),from=new THREE.Vector3(),fromLook=new THREE.Vector3(),want2=new THREE.Vector3();
  let mode='aim',yaw=0,blend=1,air=0,dirX=0,dirZ=1;
  const base=s=>view.groundAt(s.x,s.z,s.y+.3)?.y ?? s.y;
  const trees=[],candidate=new THREE.Vector3(),ahead=new THREE.Vector3(),screen=new THREE.Vector3(),best=new THREE.Vector3(),previous=new THREE.Vector3();
  let shoulder=1,obscured=false;

  // Check the whole sight line, including the space just in front of the lens. A ball can
  // itself be inside a crown, so prefer a clear foreground even when the last metre is hidden.
  function leafy(a,b) {
    const d=a.distanceTo(b),steps=Math.ceil(d/.75);
    view.solids.crowns((a.x+b.x)/2,(a.z+b.z)/2,d/2+.6,trees);
    let closest=0;
    for (const t of trees) {
      const c=crownOf(t,t.gy ?? view.groundAt(t.x,t.z)?.y ?? 0);
      for (let i=steps;i>steps*closest;i--) {
        const k=i/steps,w=crownWidth(c,a.y+(b.y-a.y)*k);
        if (w && (a.x+(b.x-a.x)*k-c.x)**2+(a.z+(b.z-a.z)*k-c.z)**2<(w+.5*k)**2) {closest=k;break;}
      }
      if (closest===1) break;
    }
    return closest;
  }
  // Unlike the driving camera, the shot view must also clear thin posts and trunks.
  function space(a,b,pad=.3) {
    const d=a.distanceTo(b) || 1;
    const hit=view.raycast(a.x,a.y,a.z,(b.x-a.x)/d,(b.y-a.y)/d,(b.z-a.z)/d,d+pad,{sheer:false});
    return hit?Math.min(1,Math.max(0,(hit.t-pad)/d)):1;
  }

  /** Standing behind the ball, as the player does. */
  function aimPose(s,at,radius) {
    const back=3.1,h=1.62,foot=s.y-radius;
    head.set(s.x,s.y+.12,s.z);
    eye.set(s.x-Math.sin(at)*back,foot+h,s.z-Math.cos(at)*back);
    const g=view.groundAt(eye.x,eye.z,eye.y+.5);
    if (g) eye.y=Math.max(eye.y,g.y+.9);
    const k=Math.max(.05,space(head,eye));
    if (k<1) {eye.lerpVectors(head,eye,k);eye.y=Math.max(eye.y,foot+1.3);}
    let cover=leafy(head,eye);
    if (cover) {
      for (const height of [.96,3.6,7]) {
        candidate.copy(eye);candidate.y=Math.max(foot+height,(g?.y ?? foot)+.75);
        const f=leafy(head,candidate);
        if (f<cover && space(head,candidate)===1) {eye.copy(candidate);cover=f;}
        if (!cover) break;
      }
    }
    obscured=cover>0;
    // When crowded against a wall, tilt down far enough to keep the lie in frame.
    const run=Math.hypot(eye.x-s.x,eye.z-s.z),pitch=Math.max(.072,Math.atan2(eye.y-s.y,run)-camera.fov*Math.PI/540);
    look.set(s.x+Math.sin(at)*30,eye.y-(30+run)*Math.tan(pitch),s.z+Math.cos(at)*30);
  }
  function chasePose(s,radius) {
    const v=Math.hypot(s.vx,s.vz);
    if (v>1.5) {const k=Math.min(1,v/20);dirX=dirX*(1-k*.2)+s.vx/v*k*.2;dirZ=dirZ*(1-k*.2)+s.vz/v*k*.2;const l=Math.hypot(dirX,dirZ) || 1;dirX/=l;dirZ/=l;}
    const back=3.4+Math.min(7,v*.14),rise=1.25+Math.min(2.2,v*.045);
    eye.set(s.x-dirX*back,s.y+rise,s.z-dirZ*back);
    head.set(s.x,s.y+radius*.5,s.z);
    const g=view.groundAt(eye.x,eye.z,eye.y+2);
    if (g) eye.y=Math.max(eye.y,g.y+.9);
    look.set(s.x+dirX*2,s.y+.15,s.z+dirZ*2);
  }
  function dodge(s,dt) {
    // Test the actual damped position, even when a fast shot has left the camera far behind.
    const k=space(head,pos),now=leafy(head,pos);
    const speed=Math.hypot(s.vx,s.vy,s.vz),lead=Math.min(.18,6/(speed || 1));
    ahead.set(head.x+s.vx*lead,head.y+s.vy*lead,head.z+s.vz*lead);
    obscured=k<1 || now>0;
    if (!obscured && (s.mode==='rest' || !leafy(ahead,pos))) return;
    const back=Math.max(3,Math.min(11,pos.distanceTo(head)*.8)),lift=eye.y-head.y;
    // Try either shoulder, over low obstructions, then under the canopy.
    let score=Infinity,chosen=0;
    for (const [side,h] of [[shoulder,lift],[-shoulder,lift],[0,lift+back*.95],[0,.95],[0,lift+14]]) {
      candidate.set(head.x-dirX*back-dirZ*side*back*.65,head.y+h,head.z-dirZ*back+dirX*side*back*.65);
      candidate.y=Math.max(candidate.y,base(candidate)+.75);
      const cover=leafy(head,candidate);
      if (cover>=(k<1 || !obscured?1:now) || !obscured && (cover || leafy(ahead,candidate))) continue;
      // Similar views favour the smaller move. This prevents alternating between
      // overhead and either shoulder while the ball drops through overlapping crowns.
      const cost=cover+candidate.distanceTo(previous)*.012;
      if (cost>=score || space(head,candidate)<1) continue;
      score=cost;chosen=side;best.copy(candidate);
    }
    if (score<Infinity) {
      if (chosen) shoulder=chosen;
      const step=dt*(28+speed);
      pos.lerpVectors(previous,best,Math.min(1-Math.exp(-12*dt),step/(previous.distanceTo(best) || 1)));
      pos.y=Math.max(pos.y,base(pos)+.75);
    }
    const clear=score<Infinity?space(head,pos):k;
    if (clear<1) {
      pos.lerpVectors(head,pos,clear);
      pos.y=Math.max(pos.y,base(pos)+.75,head.y+.45);
      want.copy(head);
    }
  }
  function settle() {camera.position.copy(pos);camera.up.set(0,1,0);camera.lookAt(want);camera.updateMatrixWorld();}
  return {
    get blending() {return blend<1;},
    get obscured() {return obscured;},
    /** Bring the model down behind the tee, staying on this side of any wall. */
    arrival(s,at,radius) {
      aimPose(s,at,radius);
      const end=want2.set(s.x-Math.sin(at)*18,s.y-radius+10,s.z-Math.cos(at)*18);
      end.lerpVectors(eye,end,space(eye,end,.4));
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
      mode='aim';yaw=at;blend=glide?0:1;obscured=false;shoulder=1;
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
        previous.copy(pos);
        pos.x=damp(pos.x,eye.x,rate,dt);pos.y=damp(pos.y,eye.y,rate,dt);pos.z=damp(pos.z,eye.z,rate,dt);
        const g=view.groundAt(pos.x,pos.z,pos.y+2);
        if (g) pos.y=Math.max(pos.y,g.y+.7);
        want.lerp(look,1-Math.exp(-(6+air*4)*dt));
        dodge(s,dt);
      }
      settle();
      // Abrupt rebounds or a short boom can put the ball behind the smoothed gaze.
      screen.set(s.x,s.y,s.z).project(camera);
      if (Math.abs(screen.x)>.84 || Math.abs(screen.y)>.84 || Math.abs(screen.z)>1) {
        want.set(s.x,s.y,s.z);settle();
      }
    },
  };
}
