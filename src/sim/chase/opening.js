// The robbery and the one long look at it: down out of the air to the door, along with the one who runs, and to the truck that waits for him. From
// there the same look goes on over the cab into the bed (visuals.js). Nothing is cut, and a throw makes all of it go by quickly.
import {clamp,lerp,smoothstep,wrap} from '../../game/core/math.js';
import {lengthOf} from './scene.js';

const FLY=3.7,STRIDE=5,BOARD=.8;
/** How much faster it goes once the player wants to play. */
const HURRY=3.6;
const ease=u=>u*u*u*(u*(6*u-15)+10);
const bend=(a,b,c,d,u)=>{const v=1-u;return v*v*v*a+3*v*v*u*b+3*v*u*u*c+u*u*u*d;};

/** Which way a look from a to b goes: {yaw,pitch} of a camera. */
export function toward(a,b) {
  const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z;
  return {yaw:Math.atan2(-dx,-dz),pitch:Math.atan2(dy,Math.hypot(dx,dz))};
}

/**
 * Where the look comes down to and the arc it comes along. see(a,b): is anything between two points; open(p): is there room for an eye.
 * Down at the front quarter of the truck, in sight of its door, the way he runs and where he comes from.
 */
export function planLook({plan,truck,ground,see,open,sightOnly=false}) {
  const s=Math.sin(truck.yaw),c=Math.cos(truck.yaw),{path}=plan,first=path[0],last=path.at(-1);
  const rel=(ahead,left,y)=>({x:truck.x+s*ahead+c*left,y,z:truck.z+c*ahead-s*left}),aims=[{x:last.x,y:truck.y+1.3,z:last.z,w:3}];
  const n=Math.max(2,Math.ceil(lengthOf(path)/4));
  for (let k=0;k<n;k++) {const p=along(path,k/n);aims.push({...p,y:ground(p.x,p.z,truck.y)+1.35,w:k?1:2.6});}
  const middle={x:lerp(first.x,truck.x,.5),y:truck.y+1.2,z:lerp(first.z,truck.z,.5)};
  let best=null;
  for (const far of [8.2,10,12,15]) for (let a=-1.3;a<1.31;a+=.2) for (const high of [2.9,4.2,6.4]) {
    const p=rel(Math.cos(a)*far,Math.sin(a)*far,0);
    p.y=Math.max(ground(p.x,p.z,truck.y),truck.y-1)+high;
    if (!open(p)) continue;
    let cost=Math.abs(high-3.3)*.3+Math.abs(far-10.5)*.12+Math.abs(a-.55)*.35;
    for (const q of aims) {
      if (see(p,q)) cost+=q.w;
      // All of it within one look.
      const u=toward(p,middle),v=toward(p,q);
      cost+=Math.max(0,Math.abs(wrap(v.yaw-u.yaw))-.62)*2.2;
    }
    // A wall right beside the lens fills half the picture and shows nothing.
    if (!best || cost<best.cost) {
      const u=toward(p,middle);
      for (const turn of [-.66,-.42,-.2,.2,.42,.66]) for (const [d,w] of [[4,1.3],[8.5,.7]]) {
        if (see(p,{x:p.x-Math.sin(u.yaw+turn)*d,y:p.y-.2,z:p.z-Math.cos(u.yaw+turn)*d})) cost+=w;
      }
    }
    if (!best || cost<best.cost) best={p,cost};
  }
  if (sightOnly) return {sight:best?.cost ?? null};
  const down=best?.p ?? rel(10,3,truck.y+4.5);
  // Up and away from there, wherever the air is free, best along the road or over open ground.
  const out=Math.atan2(down.x-middle.x,down.z-middle.z);
  let arc=null;
  for (const turn of [.5,-.5,.15,-.15,.95,-.95,1.6,-1.6]) for (const [far,high] of [[70,34],[52,40],[36,46]]) {
    const yaw=out+turn,from={x:middle.x+Math.sin(yaw)*far,y:truck.y+high,z:middle.z+Math.cos(yaw)*far};
    from.y=Math.max(from.y,ground(from.x,from.z,truck.y)+high*.8);
    // Falls fast at first, then runs in low toward the place it ends at.
    const way=out+turn*.35,b={x:lerp(from.x,down.x,.42),y:lerp(from.y,down.y,.5),z:lerp(from.z,down.z,.42)},e={x:down.x+Math.sin(way)*9,y:down.y+2.6,z:down.z+Math.cos(way)*9};
    let cost=Math.abs(turn-.3)*.5+(high-34)*.05,blocked=0;
    // The first view stands for a moment: no wall close by on either side of it.
    const first=toward(from,middle),flat=Math.cos(first.pitch);
    for (const aside of [-.55,-.3,.3,.55]) if (see(from,{x:from.x-Math.sin(first.yaw+aside)*flat*26,y:from.y+Math.sin(first.pitch)*26,z:from.z-Math.cos(first.yaw+aside)*flat*26})) cost+=.6;
    for (let k=0;k<=30;k++) {const p=at(from,b,e,down,k/30);if (!open(p)) {blocked+=.9;continue;}
      if (k%4===0 && see(p,middle)) blocked+=.45;
      // Room on every side too: past a roof, not along its edge.
      if (k<29) for (const [x,z] of [[1.9,0],[-1.9,0],[0,1.9],[0,-1.9]]) if (!open({x:p.x+x,y:p.y,z:p.z+z})) blocked+=.16;
    }
    cost+=blocked;
    if (!arc || cost<arc.cost) arc={from,b,e,cost,blocked};
  }
  return {down,middle,...arc,sight:best?.cost ?? null};
}
const at=(a,b,c,d,u)=>({x:bend(a.x,b.x,c.x,d.x,u),y:bend(a.y,b.y,c.y,d.y,u),z:bend(a.z,b.z,c.z,d.z,u)});
function along(path,k) {
  let left=lengthOf(path)*k;
  for (let i=1;i<path.length;i++) {
    const a=path[i-1],b=path[i],l=Math.hypot(b.x-a.x,b.z-a.z);
    if (left<=l) {const t=l?left/l:0;return {x:lerp(a.x,b.x,t),z:lerp(a.z,b.z,t)};}
    left-=l;
  }
  return path.at(-1);
}

/** cast: people.js. game: pursuit.js, held at the kerb. emit(name,at): what is heard. */
export function createOpening({plan,look,cast,game,camera,ground,emit=()=>{},still=false}) {
  const {truck}=game,length=lengthOf(plan.path),fov=camera.fov;
  // He runs so that he reaches the door a moment after the look has come down.
  const run=length/STRIDE+.35,there=Math.max(FLY+.7,1.1+run),runs=there-run;
  const {robber,victim}=cast.begin(plan);
  let time=0,hurry=1,boarding=null,called=false,done=false,door=0,opened=false,shut=false,yaw=null,pitch=0,wish=null;
  const focus={x:look.middle.x,y:look.middle.y,z:look.middle.z};
  const heard=(name,p=truck)=>emit(name,{x:p.x,y:(p.y ?? truck.y)+1,z:p.z});
  // Shops, offices and vans have an alarm. It rings on after they have left.
  let rings=/^(shop|office|yard|van)$/.test(plan.what)?.2:Infinity;
  const ring=()=>{if (time>=rings && time<40) {rings=time+4.05;heard('alarm',{...plan.door,y:truck.y+2});}};

  /** The look at `time`. */
  function aim(dt) {
    const u=clamp(time/FLY,0,1),k=ease(u),p=at(look.from,look.b,look.e,look.down,k);
    // Once down it keeps walking in on them, so it never stands still before it leaves with the truck.
    const late=Math.max(0,time-FLY*.8),creep=1.7*late*late/(1.6+late),dx=truck.x-look.down.x,dz=truck.z-look.down.z,l=Math.hypot(dx,dz) || 1,go=Math.min(creep,Math.max(0,l-7.2));
    camera.position.set(p.x+dx/l*go,p.y,p.z+dz/l*go);
    // From the whole place to the man, and with him to the truck.
    const m=smoothstep(.35,1,u)*.62,near=robber && !robber.held?{x:lerp(robber.x,truck.x,.38),y:robber.y+1.15,z:lerp(robber.z,truck.z,.38)}:{x:truck.x,y:truck.y+1.2,z:truck.z};
    wish={x:lerp(look.middle.x,near.x,m),y:lerp(look.middle.y,near.y,m),z:lerp(look.middle.z,near.z,m)};
    const f=1-Math.exp(-4.2*dt);
    focus.x+=(wish.x-focus.x)*f;focus.y+=(wish.y-focus.y)*f;focus.z+=(wish.z-focus.z)*f;
    const t=toward(camera.position,focus);
    yaw=t.yaw;pitch=t.pitch;
    camera.rotation.set(pitch,yaw,0,'YXZ');
    if (Math.abs(camera.fov-fov)>.01) {camera.fov=fov;camera.updateProjectionMatrix();}
    camera.updateMatrixWorld();
  }
  aim(1);
  return {
    robber,victim,plan,
    /** The first view, for the loading picture to come down to. */
    first:{x:camera.position.x,y:camera.position.y,z:camera.position.z,yaw:yaw+Math.PI,pitch,back:0,up:0},
    get time() {return time;},get done() {return done;},get door() {return door;},get hurried() {return hurry>1;},
    skip() {hurry=HURRY;},
    /** dt: the frame's own step. Gives the step the world takes. */
    step(dt) {
      dt*=hurry;time+=dt;ring();
      // The first cruiser is on its way before he has reached the door.
      if (!called && time>=there+BOARD-game.arrival-.4) {called=true;game.call();}
      const left=cast.play(dt,time,runs,truck,boarding);
      if (!opened && left<.45) {opened=true;heard('door_open');}
      if (boarding===null && left<.1 && door>.8) boarding=0;
      if (boarding!==null) {
        boarding+=dt/BOARD;
        if (!shut && boarding>1.02) {shut=true;heard('door');}
      }
      door=opened && !shut?Math.min(1.12,door+dt*3.9):Math.max(0,door-dt*7);
      if (still) {if (time>.6) boarding=2;opened=shut=true;door=0;}
      aim(dt);
      if (boarding!==null && boarding>1.3 && door===0) {cast.seat(truck);heard('ignition');done=true;}
      return dt;
    },
    /** The town after they have left: whoever was robbed stands there and calls; he sits behind dark glass until nobody sees the cab. */
    linger(dt,behind) {
      time+=dt;ring();
      if (behind) cast.away();
      if (time<runs+60) cast.play(dt,time,runs,truck,2);
    },
    /** The look as it stands, for the truck to carry on. */
    pose:()=>({x:camera.position.x,y:camera.position.y,z:camera.position.z,yaw,pitch}),
  };
}
