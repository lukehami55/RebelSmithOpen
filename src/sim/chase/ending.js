// The last seconds in the same unbroken picture: the look lifts off the bed, falls back and turns round after the truck, which drives away down
// the road or rolls to a stop among the cruisers. Whatever is still in the air behind it is watched to the ground first.
import {clamp,damp,lerp,smoothstep,wrap} from '../../game/core/math.js';
import {toward} from './opening.js';

const ease=u=>{u=clamp(u,0,1);return u*u*u*(u*(6*u-15)+10);};
/** How fast the look may turn, radians a second. */
const TURN=2.3;

/** ceiling(x,y,z): metres free above a point, up to a few; leaves(x,y,z): in a crown? */
export function createEnding({camera,game,route,fov,ceiling=()=>Infinity,leaves=()=>false}) {
  const {truck}=game,won=game.result==='won',eye=camera.position,p=route.at(truck.s);
  const rx=eye.x-truck.x,rz=eye.z-truck.z,back=-(rx*p.dx+rz*p.dz),lens=camera.fov;
  const on=(s,side)=>{const q=route.at(s);return {x:q.x-q.dz*side,z:q.z+q.dx*side};};
  // Its place beside the middle of the road, and what the bend of the road leaves over.
  const side=(eye.z-p.z)*p.dx-(eye.x-p.x)*p.dz,at=on(truck.s-back,side),rest={x:eye.x-at.x,z:eye.z-at.z},high=eye.y-truck.y;
  let time=0,yaw=camera.rotation.y,pitch=camera.rotation.x,bank=camera.rotation.z,spin=0,nod=0,lag=0,top=null,ground=truck.y,way=0,along=truck.s,pace=truck.speed;
  const wreck=game.airborne;
  return {
    get time() {return time;},
    /** Has everything that is worth seeing been seen? */
    get over() {return time>(won?2.7:3.5) && (!game.airborne || time>4.2);},
    step(dt) {
      if (dt<=0) return;
      time+=dt;
      // Falling back behind the truck; away from it for good once it is well ahead.
      const k=ease(time/3.3);
      // The truck may brake as hard as it likes; the look does not.
      pace=damp(pace,truck.speed+(truck.s-along)*1.6,3.2,dt);along+=pace*dt;
      if (won) lag+=Math.min(truck.speed*.8,2.6*Math.max(0,time-1.5))*dt;
      const far=lerp(back,won?12.5:9.5,k)+lag,q=on(Math.max(0,along-far),lerp(side,won?0:side*.4,k)),left=1-ease(time/1.6);
      const x=q.x+rest.x*left,z=q.z+rest.z*left;
      ground=damp(ground,truck.y,5,dt);
      // Up, but under whatever spans the road.
      let most=won?5.4:4.7;
      // (Looked for ahead as well: at this pace a bridge is there within a second.)
      for (const ahead of [0,3,7,12,18]) {
        const a=ahead?on(Math.min(route.length,along-far+ahead),lerp(side,won?0:side*.4,k)):{x,z};
        most=Math.min(most,high+ceiling(a.x,ground+high,a.z)-1.1);
      }
      if (most>3.3 && leaves(x,ground+most,z)) most=Math.min(most,3.3);
      most=Math.max(high*.85,most);top=top===null?most:damp(top,most,most<top?7:1.6,dt);
      eye.set(x,ground+lerp(high,top,ease(time/2.4)),z);
      // What flies is followed until it is down, then the truck.
      const watch=wreck && !wreck.landed && time<2.4,to=watch?{x:wreck.x,y:wreck.y+(wreck.lift ?? 0)+.8,z:wreck.z}:{x:truck.x,y:truck.y+1.1,z:truck.z},t=toward(eye,to);
      let turn=wrap(t.yaw-yaw);
      // Half a turn could go either way: it keeps to the one it began.
      if (!watch && Math.abs(turn)>2) {way ||= Math.sign(side || turn) || 1;if (Math.sign(turn)!==way) turn+=way*2*Math.PI;}
      const slow=smoothstep(.1,.8,time);
      // Right over the truck there is no way to look: the turn waits until it is ahead.
      const near=smoothstep(1.2,3,Math.hypot(to.x-x,to.z-z)),pull=watch?1:near;
      spin+=(clamp(turn*2.6,-TURN,TURN)*slow*pull-spin)*(1-Math.exp(-8*dt));
      nod+=(clamp((clamp(t.pitch,-.62,.3)-pitch)*2.8,-.8,.8)*slow*pull-nod)*(1-Math.exp(-8*dt));
      yaw+=spin*dt;pitch+=nod*dt;bank=damp(bank,0,3,dt);
      camera.rotation.set(pitch,yaw,bank,'YXZ');
      camera.fov=lerp(lens,fov,k);
      camera.updateProjectionMatrix();camera.updateMatrixWorld();
    },
  };
}
