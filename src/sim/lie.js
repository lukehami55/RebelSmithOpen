import {crownOf,crownWidth} from './crowns.js';

export function obstacleName(kind) {
  return ({chains:'Chain-out',tray:'Rim',band:'Top band',pole:'Pole',tree:'Tree',building:'Building',fence:'Fence',car:'Car',wall:'Wall',ground:'Terrain',vegetation:'Bushes',foliage:'Leaves'})[kind] ?? 'Obstacle';
}

/** What stands first on the line from here to the target at standing height: {kind, at: metres}, kind null where it is clear. Limit the probe to the near field on cross-country routes. */
export function readLie(arena,s,target,yaw,radius) {
  const run=Math.hypot(target.x-s.x,target.z-s.z),known=!arena.view.tileAt || arena.view.tileAt(target.x,target.z);
  const dy=known?target.y-(s.y-radius):0,length=Math.hypot(run,dy),reach=Math.min(240,length);
  const dx=Math.sin(yaw),dz=Math.cos(yaw),eye=s.y-radius+1.5;
  const hit=run>.1 && arena.view.raycast(s.x,eye,s.z,dx*run/length,dy/length,dz*run/length,reach,{sheer:false});
  let kind=hit?.kind ?? null,at=(hit?.t ?? reach)*run/(length || 1);
  // The solid ray sees trunks. A low branch may hide the board before
  // the first solid hit, while a high canopy still leaves it in sight.
  if (at>.1 && arena.view.solids?.crowns) {
    const trees=[];
    arena.view.solids.crowns(s.x+dx*at/2,s.z+dz*at/2,at/2,trees);
    for (const t of trees) {
      const u=t.x-s.x,v=t.z-s.z,along=u*dx+v*dz,across=u*dz-v*dx;
      if (Math.abs(across)>t.r) continue;
      const c=crownOf(t,t.gy ?? arena.view.groundAt(t.x,t.z)?.y ?? 0);
      for (let d=Math.max(0,along-t.r);d<at && d<=along+t.r;d+=.5) {
        if ((along-d)**2+across**2<crownWidth(c,eye+dy*d/run)**2) {kind='foliage';at=d;break;}
      }
    }
  }
  return {kind,at};
}
