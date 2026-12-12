import {discOverlap} from '../physics/shapes.js';

export function zombieTerrain(world) {
  const hit={};
  function clear(x,y,z,walls) {
    return !walls.some(c=>!c.gone && !c.open && c.y1>y+.32 && c.y0<y+1.65 && discOverlap(c,x,z,.31,hit));
  }
  function visible(a,b) {
    const x=b.x-a.x,y=b.y-a.y,z=b.z-a.z,d=Math.hypot(x,y,z);
    return d<.05 || !world.raycast(a.x,a.y+1,a.z,x/d,y/d,z/d,d,{ground:false,posts:false});
  }
  function spawn(target,poses,random) {
    const start=random()*Math.PI*2;
    let fallback=null;
    for (let i=0;i<16;i++) {
      const a=start+i*2.4,r=14+random()*12,x=target.x+Math.sin(a)*r,z=target.z+Math.cos(a)*r;
      if (poses.some(p=>Math.hypot(x-p.x,z-p.z)<11)) continue;
      const g=world.groundAt(x,z,target.y+2);
      if (!g || g.provisional || g.surface==='water' || Math.abs(g.y-target.y)>6 || !clear(x,g.y,z,world.colliders(x,z,1))) continue;
      const point={x,y:g.y,z};
      if (visible(point,target)) return point;
      fallback=point;
    }
    return fallback;
  }
  function move(e,others,dt) {
    let dx=Math.sin(e.yaw),dz=Math.cos(e.yaw);
    for (const other of others) {
      if (other===e) continue;
      const x=e.x-other.x,z=e.z-other.z,d=Math.hypot(x,z);
      if (d>0 && d<.86) {dx+=x*(.86-d)*2/d;dz+=z*(.86-d)*2/d;}
    }
    const a=Math.atan2(dx,dz),step=e.speed*dt,walls=world.colliders(e.x,e.z,1.3);
    const side=e.id%2?1:-1;
    for (const turn of [0,.72,-.72,1.48,-1.48]) {
      const yaw=a+turn*side,x=e.x+Math.sin(yaw)*step,z=e.z+Math.cos(yaw)*step;
      if (!clear(x,e.y,z,walls)) continue;
      const g=world.groundAt(x,z,e.y+.6);
      if (!g || g.provisional || g.surface==='water' || Math.abs(g.y-e.y)>.55) continue;
      e.x=x;e.y=g.y;e.z=z;e.yaw=yaw;e.phase+=step/1.65;
      break;
    }
  }
  return {visible,spawn,move};
}
