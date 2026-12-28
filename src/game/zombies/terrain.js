import {discOverlap} from '../physics/shapes.js';
import {locateSites} from './operation.js';
import {evacuationBays} from './evacuation.js';
import {locateCheckpoints} from './checkpoints.js';

// Planted-foot travel in metres, sampled with measureStride on the twelve
// grown people-2.glb skeletons at the exact speeds used to bake their clips.
const shamble=[1.373,1.282,1.359,1.355,1.286,1.314,1.202,1.188,1.151,1.169,1.157,1.138],
  rush=[2.882,2.69,2.853,2.843,2.699,2.758,2.522,2.493,2.415,2.453,2.428,2.387];
export function infectedStride(e) {
  return (e.speed>3?rush:shamble)[e.id%12]*(e.brute?1.22*1.22:1);
}

export function zombieTerrain(world) {
  const hit={},detours=new WeakMap();
  function clear(x,y,z,walls) {
    return !walls.some(c=>!c.gone && !c.open && c.y1>y+.32 && c.y0<y+1.65 && discOverlap(c,x,z,.31,hit));
  }
  function visible(a,b) {
    const x=b.x-a.x,y=b.y-a.y,z=b.z-a.z,d=Math.hypot(x,y,z);
    return d<.05 || !world.raycast(a.x,a.y+1,a.z,x/d,y/d,z/d,d,{ground:false,posts:false});
  }
  function spawn(target,poses,random) {
    const start=random()*Math.PI*2;
    let fallback=null,hidden=null;
    for (let i=0;i<16;i++) {
      const a=start+i*2.4,r=14+random()*12,x=target.x+Math.sin(a)*r,z=target.z+Math.cos(a)*r;
      if (poses.some(p=>Math.hypot(x-p.x,z-p.z)<11)) continue;
      const g=world.groundAt(x,z,target.y+2);
      if (!g || g.provisional || g.surface==='water' || Math.abs(g.y-target.y)>6 || !clear(x,g.y,z,world.colliders(x,z,1))) continue;
      const point={x,y:g.y,z};
      const exposed=poses.some(p=>{
        const dx=x-p.x,dz=z-p.z;
        return dx*Math.sin(p.yaw)+dz*Math.cos(p.yaw)>.48*Math.hypot(dx,dz) && visible(point,p);
      });
      if (!exposed && visible(point,target)) return point;
      if (!exposed) hidden=point;
      else if (!fallback || r>22) fallback=point;
    }
    return hidden || fallback;
  }
  function move(e,others,dt,target) {
    let dx=Math.sin(e.yaw),dz=Math.cos(e.yaw);
    // Close from both shoulders instead of converging on the same point.
    // Release the offset near contact so the windup still faces the target.
    const distance=target?Math.hypot(target.x-e.x,target.z-e.z):0;
    const flank=((e.id%5)-2)*.17*Math.min(1,Math.max(0,(distance-2)/4));
    dx+=Math.cos(e.yaw)*flank;dz-=Math.sin(e.yaw)*flank;
    for (const other of others) {
      if (other===e) continue;
      const x=e.x-other.x,z=e.z-other.z,d=Math.hypot(x,z);
      const space=e.brute || other.brute?1.1:.85;
      if (d>0 && d<space) {dx+=x*(space-d)*2/d;dz+=z*(space-d)*2/d;}
    }
    const gait=1+(e.speed>3?.06:.16)*Math.sin(e.phase*2*Math.PI);
    const a=Math.atan2(dx,dz),step=e.speed*dt*gait,walls=world.colliders(e.x,e.z,1.8);
    // Look far enough ahead to turn before hitting a door or a bumper.
    // Commit to a side until past the corner. This stays off the wire.
    const side=detours.get(e) ?? (e.id%2?1:-1);
    const ahead=Math.max(step,Math.min(1.06,.42+e.speed*.14));
    for (const turn of [0,.58,1.09,1.63,2.09,-.58,-1.09,-1.63,-2.09,2.59,-2.59]) {
      const yaw=a+turn*side,x=e.x+Math.sin(yaw)*step,z=e.z+Math.cos(yaw)*step;
      if (!clear(x,e.y,z,walls)) continue;
      if (!clear(e.x+Math.sin(yaw)*ahead,e.y,e.z+Math.cos(yaw)*ahead,walls)) continue;
      const g=world.groundAt(x,z,e.y+.6);
      if (!g || g.provisional || g.surface==='water' || Math.abs(g.y-e.y)>.55) continue;
      e.x=x;e.y=g.y;e.z=z;e.yaw=yaw;e.phase+=step/infectedStride(e);
      if (turn) detours.set(e,Math.sign(turn)*side);
      else detours.delete(e);
      break;
    }
  }
  return {visible,spawn,move,sites:origin=>locateSites(world,origin),
    bays:(origin,sites)=>evacuationBays(world,origin,sites),
    posts:(origin,sites,bays)=>locateCheckpoints(world,origin,sites,bays)};
}
