// The last seconds in the same unbroken picture. The look went back along the road, over the tailgate; it still does. The eye rises out of the bed,
// passes over the cab and leads the truck, so that truck, driver and whoever is behind them come into the one picture and stay in it: it never
// turns past a house to find them. It keeps to the road, the one way that is clear of walls and trees.
import {clamp,damp,lerp,smoothstep,wrap} from '../../game/core/math.js';
import {toward} from './opening.js';

const ease=u=>{u=clamp(u,0,1);return u*u*u*(u*(6*u-15)+10);};
/** How fast the look may turn, radians a second, and how high the eye passes over the cab. */
const TURN=2.3,CAB=2.5;

/** ceiling(x,y,z): metres free above a point, up to a few; leaves(x,y,z): in a crown? ground(x,z,y): the road there; see(a,b): anything between? */
export function createEnding({camera,game,route,fov,ceiling=()=>Infinity,leaves=()=>false,ground=(x,z,y)=>y,see=()=>false}) {
  const {truck}=game,won=game.result==='won',eye=camera.position,p=route.at(truck.s);
  const rx=eye.x-truck.x,rz=eye.z-truck.z,s0=Math.sin(truck.yaw),c0=Math.cos(truck.yaw),lens=camera.fov;
  // Where it stands in the bed, and that far along the road.
  const local={ahead:rx*s0+rz*c0,right:rx*c0-rz*s0},start=local.ahead;
  // Along the road and, if there is no more of it, straight on.
  const on=(s,side)=>{const q=route.at(s),over=Math.max(0,s-route.length);return {x:q.x+q.dx*over-q.dz*side,z:q.z+q.dz*over+q.dx*side};};
  const side=(eye.z-p.z)*p.dx-(eye.x-p.x)*p.dz,high=eye.y-truck.y;
  let time=0,yaw=camera.rotation.y,pitch=camera.rotation.x,bank=camera.rotation.z,spin=0,nod=0,top=null,floor=truck.y,along=truck.s,pace=truck.speed,reach=1,heading=truck.yaw,lane=side;
  const wreck=game.airborne;
  return {
    get time() {return time;},
    /** Has everything that is worth seeing been seen? */
    get over() {return time>(won?2.7:3.5) && (!game.airborne || time>4.2);},
    step(dt) {
      if (dt<=0) return;
      time+=dt;
      const k=ease(time/3.4);
      // The truck may brake as hard as it likes; the look does not.
      pace=damp(pace,truck.speed+(truck.s-along)*1.6,3.2,dt);along+=pace*dt;
      // With the truck when it changes lanes; and toward the middle of the road: past the driver's window, not down the kerb.
      const r=route.at(truck.s);
      lane=damp(lane,(truck.z-r.z)*r.dx-(truck.x-r.x)*r.dz,5,dt);
      const lead=won?10.5:8.6,ahead=lerp(start,lead*reach,k),across=lane-clamp(lane,-1.9,1.9)*k,q=on(Math.max(0,along+ahead),across);
      // Still in the bed, it goes where the bed goes, round with it in a skid as well; then it has the road.
      const held=1-ease(time/1.5),s=Math.sin(truck.yaw),c=Math.cos(truck.yaw),out=lerp(start,ahead,.8);
      const x=lerp(q.x,truck.x+out*s+local.right*c,held),z=lerp(q.z,truck.z+out*c-local.right*s,held);
      // Round a tight corner the house on it would stand between them: then it stays closer.
      const hidden=time>1 && see({x,y:eye.y,z},{x:truck.x,y:truck.y+1.5,z:truck.z});
      // Nor does it go into a crown that hangs over the road, or stands where the road ends: only as far as there is clear air, now and in a moment.
      let clear=1;
      const crown=f=>[0,.5].some(t=>{const a=on(Math.max(0,along+pace*t+lead*f),across);return [2.6,3.3].some(h=>leaves(a.x,floor+h,a.z));});
      while (clear>.45 && crown(clear)) clear-=.11;
      const room=Math.max(.45,Math.min(clear,hidden?.45:1));
      reach=damp(reach,room,room<reach?3:.5,dt);
      floor=damp(floor,Math.max(truck.y,lerp(truck.y,ground(x,z,truck.y),smoothstep(3,7,ahead))),5,dt);
      // Up, but under whatever spans the road. (Looked for ahead as well: at this pace a bridge is there within a second.)
      let most=won?4.9:4.6;
      for (const next of [0,3,7,12,18]) {
        const a=next?on(along+ahead+next,across):{x,z};
        most=Math.min(most,high+ceiling(a.x,floor+high,a.z)-1.1);
        if (most>3.3 && leaves(a.x,floor+most,a.z)) most=3.3;
      }
      most=Math.max(high*.85,most);top=top===null?most:damp(top,most,most<top?7:1.6,dt);
      // Never through the cab, however low the ceiling.
      const cab=smoothstep(-1.5,-.7,ahead)*(1-smoothstep(3,4.2,ahead));
      eye.set(x,Math.max(floor+lerp(high,top,ease(time/1.9)),truck.y+lerp(1.4,CAB,cab)),z);
      // It looks at the bed behind it while it is over the truck, at the driver once it is ahead.
      const aim=on(truck.s+Math.min(.4,ahead-4.6),lane),mid=smoothstep(3,6.5,ahead);
      const t=toward(eye,{x:lerp(aim.x,truck.x,mid),y:truck.y+1.25,z:lerp(aim.z,truck.z,mid)});
      let up=t.pitch,turn=wrap(t.yaw-yaw);
      // What still flies is watched until it is down, as far as the truck stays in the picture.
      if (wreck && !wreck.landed && time<2.4) {
        const w=toward(eye,{x:wreck.x,y:wreck.y+(wreck.lift ?? 0)+.8,z:wreck.z});
        turn=wrap(t.yaw+clamp(wrap(w.yaw-t.yaw),-.45,.45)-yaw);up+=clamp(w.pitch-up,0,.16);
      }
      // Whoever looked at an officer beside him when it ended has no truck in the picture: he turns back at once, and down to the bed.
      const aside=smoothstep(.6,1.1,Math.abs(turn))*(1-smoothstep(.8,1.4,time)),slow=smoothstep(0,lerp(.6,.16,aside),time),fast=TURN*(1+.6*aside);
      up=lerp(up,Math.min(up,-.5),aside);
      spin+=(clamp(turn*lerp(2.6,4,aside),-fast,fast)*slow-spin)*(1-Math.exp(-lerp(8,16,aside)*dt));
      nod+=(clamp((clamp(up,-.75,.3)-pitch)*2.8,-.8,.8)*slow-nod)*(1-Math.exp(-8*dt));
      yaw+=clamp(spin+wrap(truck.yaw-heading)/dt*held,-fast,fast)*dt;heading=truck.yaw;pitch+=nod*dt;bank=damp(bank,0,3,dt);
      camera.rotation.set(pitch,yaw,bank,'YXZ');
      camera.fov=lerp(lens,fov,k);
      camera.updateProjectionMatrix();camera.updateMatrixWorld();
    },
  };
}
