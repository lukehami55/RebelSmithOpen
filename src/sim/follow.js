// The simulator's camera: at the ball looking down the line, then after the ball, then at the next lie.
// It goes where the ball goes and nowhere else, and never into leaves or a wall (eye-room.js).
import * as THREE from 'three';
import {createEyeRoom,newWay} from './eye-room.js';

const damp=(a,b,rate,dt)=>a+(b-a)*(1-Math.exp(-rate*dt));
const smooth=t=>t*t*(3-2*t);
const BACK=3.1,HIGH=1.62; // the stance behind the ball, metres
// Other places to stand at the same ball, the nearest to that stance first. No farther round than the ball stays well on the picture.
const STANCES=[3.1,2.2,1.5,4.2,5.5,7.5,10,13].flatMap(back=>[0,.15,-.15,.3,-.3,.45,-.45].flatMap(turn=>[1.62,1.1,2.4,3.6,5,7,10,14].map(high=>
  ({back,turn,high,cost:Math.abs(back-BACK)+Math.abs(turn)*back*1.2+Math.abs(high-HIGH)*.9})))).sort((a,b)=>a.cost-b.cost);

export function createFollow(camera,view) {
  const want=new THREE.Vector3(),look=new THREE.Vector3(),pos=new THREE.Vector3(),eye=new THREE.Vector3(),head=new THREE.Vector3(),from=new THREE.Vector3(),fromLook=new THREE.Vector3(),want2=new THREE.Vector3(),goal=new THREE.Vector3();
  let mode='aim',yaw=0,blend=1,air=0,dirX=0,dirZ=1;
  const base=s=>view.groundAt(s.x,s.z,s.y+.3)?.y ?? s.y;
  const room=createEyeRoom(view),{space,cover:leafy}=room,way=newWay(),stance=new THREE.Vector3(),stood=[];
  let held=null,stoodFor=0,length=1.3,hop=null,wait=0;
  const candidate=new THREE.Vector3(),ahead=new THREE.Vector3(),screen=new THREE.Vector3(),best=new THREE.Vector3(),previous=new THREE.Vector3();
  let shoulder=1,obscured=false;

  /** What a place to stand at is worth against the nearest: leaves about the lens never, then a hidden ball, then a hidden way ahead. */
  function worth(p,at,back,most) {
    const inside=room.leaves(p,.6);
    let cost=inside?60+inside*10:0;
    if (cost>=most) return cost;
    // Branches reach farther than the crown they are counted as: rather some air about the lens and over it.
    if (!inside) {cost+=Math.min(2.5,room.leaves(p,1.7)*2);ahead.set(p.x,p.y+1.1,p.z);if (room.leaves(ahead,.9)) cost+=1.2;}
    if (cost>=most) return cost;
    const hidden=leafy(head,p);
    if (hidden) cost+=8+12*hidden;
    if (cost>=most) return cost;
    for (const d of [1,2.2,back+2.5]) {ahead.set(p.x+Math.sin(at)*d,p.y-d*.05,p.z+Math.cos(at)*d);if (room.leaves(ahead,.2)) cost+=4-d*.3;}
    return cost;
  }
  /** Standing behind the ball, as the player does, or at the nearest clear place to there. */
  function findStance(s,at,radius) {
    const foot=s.y-radius;
    let best=Infinity,found=null;
    const put=(o,turn)=>{
      candidate.set(s.x-Math.sin(at+turn)*o.back,foot+o.high,s.z-Math.cos(at+turn)*o.back);
      const g=view.groundAt(candidate.x,candidate.z,candidate.y+.5);
      if (g) candidate.y=Math.max(candidate.y,g.y+.9);
    };
    // Straight behind, as near to the ball as a wall there allows.
    put(STANCES[0],0);
    const k=Math.max(.05,space(head,candidate));
    if (k<1) {
      candidate.lerpVectors(head,candidate,k);candidate.y=Math.max(candidate.y,foot+1.3);
      best=2+(1-k)*BACK*1.3;best+=worth(candidate,at,BACK*k,Infinity);stance.copy(candidate);
    }
    for (const o of STANCES) {
      // The place held so far is left only for a clearly better one.
      const cost=o===held?Math.max(0,o.cost-.8):o.cost;
      if (o.cost-.8>=best) break;
      if (cost>=best) continue;
      put(o,o.turn);
      const all=cost+worth(candidate,at,o.back,best-cost);
      if (all>=best || space(head,candidate)<1) continue;
      best=all;found=o;stance.copy(candidate);
    }
    held=found;
  }
  function aimPose(s,at,radius,dt=0) {
    head.set(s.x,s.y+.12,s.z);
    stoodFor+=dt;
    // What is solid and what is in leaf comes with the tiles: looked at anew now and then.
    if (stood[0]!==s.x || stood[1]!==s.y || stood[2]!==s.z || stood[3]!==at || stoodFor>.5) {
      if (Math.hypot(stood[0]-s.x,stood[2]-s.z)>.5) held=null;
      stood[0]=s.x;stood[1]=s.y;stood[2]=s.z;stood[3]=at;stoodFor=0;
      findStance(s,at,radius);
      obscured=leafy(head,stance)>0;
    }
    eye.copy(stance);
    // When crowded against a wall, tilt down far enough to keep the lie in frame.
    const run=Math.hypot(eye.x-s.x,eye.z-s.z),pitch=Math.max(.072,Math.atan2(eye.y-s.y,run)-camera.fov*Math.PI/540);
    look.set(s.x+Math.sin(at)*30,eye.y-(30+run)*Math.tan(pitch),s.z+Math.cos(at)*30);
  }
  /** Sets out for the stance found, on a way that is clear. */
  function setOut(seconds) {
    from.copy(pos);fromLook.copy(want);blend=0;
    room.way(from,eye,way);goal.copy(eye);
    length=Math.max(seconds,Math.min(2.8,way.long/13));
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
  /** Left behind among trees: over or round them to a clear place by the disc, or the ball, in one go. */
  function catchUp(s,radius,dt) {
    wait-=dt;
    const speed=Math.hypot(s.vx,s.vy,s.vz),d=pos.distanceTo(head);
    if (!hop) {
      if (d<13+speed*.5 || wait>0) return false;
      wait=.25;
      const soon=Math.min(.9,d/40),there={x:s.x+s.vx*soon,y:Math.max(s.y+s.vy*soon*.5,base(s)+radius),z:s.z+s.vz*soon};
      head.set(there.x,there.y+.12,there.z);held=null;
      findStance(there,Math.atan2(dirX,dirZ),radius);held=null;
      if (room.leaves(stance,.3) || room.way(previous,stance,way,1)) return false;
      hop={from:previous.clone(),to:stance.clone(),at:0,for:Math.max(.6,way.long/26)};
    }
    hop.at=Math.min(1,hop.at+dt/hop.for);
    room.along(hop.from,way,hop.to,smooth(hop.at),pos);
    pos.y=Math.max(pos.y,base(pos)+.7);
    obscured=leafy(head.set(s.x,s.y+radius*.5,s.z),pos)>0;
    if (hop.at===1) hop=null;
    return true;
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
    // Only a wall brings the eye to this side of it at once. A trunk that passes before the disc is steered round.
    const clear=room.space(head,pos,.3,false);
    if (clear<1) {
      pos.lerpVectors(head,pos,clear);
      pos.y=Math.max(pos.y,base(pos)+.75,head.y+.45);
      want.copy(head);
    } else hold(s,dt);
  }
  /** No farther from the last picture than the ball's own speed explains. */
  function hold(s,dt) {
    const step=pos.distanceTo(previous),most=dt*(22+1.35*Math.hypot(s.vx,s.vy,s.vz));
    if (step>most) pos.lerpVectors(previous,pos,most/step);
  }
  function settle() {camera.position.copy(pos);camera.up.set(0,1,0);camera.lookAt(want);camera.updateMatrixWorld();}
  return {
    get blending() {return blend<1;},
    get obscured() {return obscured;},
    /** Bring the model down behind the tee, staying on this side of any wall. */
    arrival(s,at,radius) {
      // It comes down on the line of the throw: from over the ball back along that line, as far as it is free.
      const over=from.set(s.x,s.y-radius+1.3,s.z),end=want2;
      let least=Infinity,far=18,high=10;
      for (const [back,up] of [[18,10],[15,8],[20,13],[12,7],[22,17],[9,5],[24,23],[14,20],[6,3.5]]) {
        candidate.set(s.x-Math.sin(at)*back,s.y-radius+up,s.z-Math.cos(at)*back);
        const k=space(over,candidate,.4),cost=(k<1?4:0)+(room.leaves(candidate,.8)?8:0)+leafy(over,candidate);
        if (cost<least) {least=cost;far=back;high=up;}
        if (!cost) break;
      }
      end.set(s.x-Math.sin(at)*far,s.y-radius+high,s.z-Math.cos(at)*far);
      end.lerpVectors(over,end,space(over,end,.4));
      return {x:s.x,y:s.y-radius,z:s.z,yaw:at,back:Math.hypot(end.x-s.x,end.z-s.z),up:end.y-s.y+radius};
    },
    from(p) {
      pos.set(p.x,p.y,p.z);
      want.set(p.x+Math.sin(p.yaw)*32,p.y+Math.tan(p.pitch)*32,p.z+Math.cos(p.yaw)*32);
      settle();
    },
    /** Take a stance at once or glide to it. */
    aim(s,at,radius,glide=true) {
      mode='aim';yaw=at;blend=1;obscured=false;shoulder=1;held=null;stoodFor=1;
      dirX=Math.sin(at);dirZ=Math.cos(at);
      aimPose(s,yaw,radius);
      if (glide) setOut(1.3);
      else {pos.copy(eye);goal.copy(eye);want.copy(look);settle();}
    },
    turn(at) {yaw=at;dirX=Math.sin(at);dirZ=Math.cos(at);},
    chase() {mode='chase';air=0;blend=1;hop=null;wait=0;},
    update(dt,s,radius) {
      if (mode==='aim') {
        aimPose(s,yaw,radius,dt);
        // Another place to stand, because something came into view or the aim was turned: there on a clear way too.
        if (goal.distanceTo(eye)>.6) setOut(Math.max(.7,(1-blend)*length));
        else goal.copy(eye);
        blend=Math.min(1,blend+dt/length);
        if (blend<1) {
          const k=smooth(blend);
          room.along(from,way,eye,k,pos);want.lerpVectors(fromLook,look,k);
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
        // Held up among trees and then free again, it makes up the distance at a pace, not in a leap.
        hold(s,dt);
        want.lerp(look,1-Math.exp(-(6+air*4)*dt));
        if (!catchUp(s,radius,dt)) {
          dodge(s,dt);
          room.keepOut(pos,previous);
        }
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
