// Find a short line on the built course. The map pins stay where the player
// put them. An unindexed tile is never evidence that nothing stands there.
import {TARGET} from './rules.js';
import {discOverlap} from '../game/physics/shapes.js';

export function practiceTarget(arena,start,pin) {
  const {view}=arena,trees=[];
  const nearby=view.colliders(start.x,start.z,40),overlap={};
  const bearing=Math.atan2(pin.x-start.x,pin.z-start.z);
  const limit=Math.min(36,Math.max(8,Math.hypot(pin.x-start.x,pin.z-start.z)));
  const dry=(x,z)=>{
    if (!view.solids.indexed(x,z)) return null;
    const g=view.groundAt(x,z);
    if (!g || g.provisional || !Number.isFinite(g.y) || g.surface==='water') return null;
    const w=view.waterAt(x,z);
    return w && w.y>=g.y-.01?null:g.y;
  };
  if (dry(start.x,start.z)===null) return null;
  view.solids.crowns(start.x,start.z,limit+2,trees);
  for (const p of view.source?.plants?.shrubs(start.x,start.z,limit+10) ?? []) {
    if (p.height>.3) trees.push({x:p.x,z:p.z,r:p.radius});
  }
  function check(yaw,run) {
    const dx=Math.sin(yaw),dz=Math.cos(yaw);
    const x=start.x+run*dx,z=start.z+run*dz,y=dry(x,z);
    if (y===null || Math.abs(y-start.y)>.065*run) return;
    // Reject even overhanging canopies. A standing-height ray alone can pass
    // beneath the leaves and still send the first shot straight into them.
    for (const t of trees) {
      const u=t.x-start.x,v=t.z-start.z,d=Math.max(-3.1,Math.min(run,u*dx+v*dz));
      if (Math.hypot(u-d*dx,v-d*dz)<t.r+TARGET.r) return;
    }
    const top=arena.topAt(x,z);
    if (!top?.known || top.provisional || top.roof || top.water || Math.abs(top.y-y)>.1) return;
    const grade=(y-start.y)/run,k=1/Math.hypot(1,grade);
    if (view.raycast(start.x,start.y+1.5,start.z,dx*k,grade*k,dz*k,run/k,{sheer:false})) return;
    for (const c of nearby) {
      if (c.gone || c.y1<Math.min(y,start.y)+.1 || c.y0>Math.max(y,start.y)+3.2) continue;
      for (let i=-3;i<=Math.ceil(run);i++) {
        const d=Math.min(run,i),floor=start.y+grade*d;
        if (c.y1>floor+.1 && c.y0<floor+3.2 && discOverlap(c,start.x+d*dx,start.z+d*dz,TARGET.r+.15,overlap)) return;
      }
    }
    // From behind the tee through both shoulders of the board. Check for
    // low barriers, cars and elevated structures as well as eye-level hits.
    for (const side of [0,-TARGET.r,TARGET.r]) {
      const ax=start.x+dz*side,az=start.z-dx*side;
      for (let i=-3;i<=Math.ceil(run);i++) {
        const d=Math.min(run,i),gy=dry(ax+dx*d,az+dz*d);
        if (gy===null || Math.abs(gy-start.y-grade*d)>.45) return;
      }
      for (const h of [.52,1.5,2.9]) {
        const ray=[ax-dx*3.1,start.y+h-grade*3.1,az-dz*3.1,dx*k,grade*k,dz*k,(run+3.1)/k];
        if (arena.env.solid(...ray)) return;
      }
    }
    return {x,y,z};
  }
  // Try the original bearing first, then alternate left and right.
  for (const run of new Set([limit,24,14,8])) {
    if (run>limit) continue;
    for (let i=0;i<16;i++) {
      const result=check(bearing+Math.ceil(i/2)*(i%2?1:-1)*Math.PI/8,run);
      if (result) return result;
    }
  }
  return null;
}
