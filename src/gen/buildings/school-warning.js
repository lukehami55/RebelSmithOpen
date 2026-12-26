import {pointAt,project} from '../../core/line.js';
import {spaceOf} from '../../world/clearance.js';
import {polygon,post} from './mesh.js';
import {rgb,FINISH} from './style.js';

const lime=rgb('#e3eb63'),ink=rgb('#252827'),back=rgb('#95989a'),metal=[FINISH.metal,0];
// Existing road markings and crossing geometry belong to the street
// planner. Only supply the warning board at a mapped school zone.
export function schoolWarning(sink,tile,door) {
  if (!door || !tile.network?.edges || !tile.surfaceAt || !tile.padded) return;
  let e,near;
  for (const road of tile.network.edges) {
    if (road.streetTags?.school_zone!=='yes' || road.length<35 || road.bridge || road.freeway) continue;
    const q=project(road.points,door.x,door.z);
    if (!q || q.distance>65 || q.distance<road.half+2 || q.distance>=(near?.distance ?? Infinity)) continue;
    if (q.side*(q.dz*door.dirX-q.dx*door.dirZ)<.55 || road.oneway && q.side<0) continue;
    near=q;e=road;
  }
  if (!near) return;
  const run=near.s-13*near.side;
  if (run<5 || run>e.length-5) return;
  const a=pointAt(e.points,run),dx=a.dx*near.side,dz=a.dz*near.side;
  const x=a.x-dz*(e.half+1.15),z=a.z+dx*(e.half+1.15),space=spaceOf(tile),foot={x,z,r:.3};
  if (!space.known(x,z) || !/^(ground|hard)$/.test(tile.surfaceAt(x,z)) ||
      space.blocker('sign',foot,{road:.55,y1:3.2})) return;
  space.claim('sign',foot,{y1:3.2});
  const g=tile.height(x,z),T=sink.buf('bldgTrim');
  post(T,x,z,g-.2,g+2.65,.042,.042,6,back,metal,false);
  const F=([s,y],o)=>[x-dz*s-dx*o,g+2.52+y,z+dx*s-dz*o];
  const outline=[[-.42,-.4],[.42,-.4],[.42,.12],[0,.49],[-.42,.12]];
  const fill=(pts,c,d)=>polygon(T,pts.map(p=>F(p,d)),c,null,metal);
  fill(outline.slice().reverse(),back,.04);
  fill(outline,ink,.05);
  fill(outline.map(([u,v])=>[u*.93,v*.93]),lime,.06);
  // Two walking figures. No inferred speed, times or other legal text.
  for (const [s,k] of [[-.13,1],[.13,.77]]) {
    const shape=pts=>fill(pts.map(([a,b])=>[s+a*k,b*k-.04]),ink,.07);
    shape([[-.068,.17],[.042,.17],[.042,.28],[-.068,.28]]);
    shape([[-.08,-.07],[.05,-.07],[.08,.13],[-.045,.13]]);
    shape([[-.17,-.26],[-.10,-.26],[.04,-.04],[-.06,-.04]]);
    shape([[.06,-.26],[.13,-.26],[.05,-.04],[-.04,-.04]]);
    shape([[-.16,0],[-.14,-.05],[.04,.07],[.01,.13]]);
  }
  sink.colliders.push({type:'cylinder',x,z,r:.07,y0:g-.2,y1:g+3,kind:'pole'});
  return true;
}
