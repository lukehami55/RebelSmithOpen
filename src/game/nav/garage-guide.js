// The apron packet carries a ramped garage's frame and aisle centres.
// Read the surface under the car, never the roof returned by a 2D pick.
import {frame} from '../../gen/buildings/poly.js';
import {planGarage,rampY,groundReach} from '../../gen/garages/plan.js';
import {compass} from './geo.js';

export function garageGuide(world,{x,y,z}) {
  const tile=world.tileAt?.(x,z);
  if (!tile?.packets) return null;
  const ground=world.groundAt(x,z,y);
  if (ground?.surface!=='parking' || ground.provisional || Math.abs(ground.y-y)>1.8) return null;
  for (const {garage:g} of tile.packets) {
    if (!g || g.v.length<2) continue;
    const f=frame(g.cx,g.cz,g.angle),[u,v]=f.local(x,z),pitch=g.v[1]-g.v[0];
    const v0=g.v[0]-pitch/2,v1=g.v.at(-1)+pitch/2;
    if (u<g.u0 || u>g.u1 || v<v0 || v>v1) continue;
    // Reuse the generator's entrance placement and slope, including the
    // short, flat ground aisle underneath the first downhill run.
    const plan=planGarage([[g.u0,v0],[g.u1,v1]],{levels:g.levels,floor:g.fh});
    if (!plan || plan.swap) continue;
    const bay=Math.min(g.v.length-1,Math.floor((v-v0)/pitch)),h=ground.y-g.floor;
    const atNear=u<=g.u0+g.end,atFar=u>=g.u1-g.end;
    const bottom=Math.abs(h)<.1 && (atNear || bay%2 && u<=groundReach(plan));
    const roof=atNear && Math.abs(h-g.levels*g.fh)<.1;
    const lap=Math.round((h-rampY(plan,bay,0,u))/g.fh);
    if (!bottom && !roof && (lap<0 || lap>=g.levels || Math.abs(h-rampY(plan,bay,lap,u))>.12)) continue;
    const near=g.u0+g.end/2,far=g.u1-g.end/2;
    const path=[],via=(a,b)=>path.push(f.world(a,b));
    if (bottom) {
      via(Math.max(u,near),g.v[bay]);
      via(near,g.v[bay]);via(near,plan.entrance.v);via(g.u0,plan.entrance.v);
    } else {
      // Draw only the run to the next landing. On a landing show the
      // turn onto the descending aisle, never a line through the slab.
      const down=atNear?(bay|1):atFar?(bay&~1):bay;
      if (atNear || atFar) via(atNear?near:far,v);
      via(atNear?near:atFar?far:u,g.v[down]);
      via(down%2?far:near,g.v[down]);
    }
    const [tx,tz]=path.at(-1),direction=compass(Math.atan2(tx-x,z-tz)*180/Math.PI);
    return {path,label:'Garage P'+(1+Math.floor(Math.max(0,h)/g.fh+.01)),action:(bottom?'Exit ':'Down ')+direction};
  }
  return null;
}
