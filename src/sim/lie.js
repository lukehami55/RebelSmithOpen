import {distanceText} from './rules.js';

/** The grade from one pin to the other, not the tilt under the ball. */
export function grade(rise,run) {
  if (!Number.isFinite(rise) || run<1) return 'Grade unknown';
  const percent=Math.round(Math.abs(rise)*100/run);
  return percent?`${percent}% ${rise>0?'uphill':'downhill'}`:'Level';
}

/** A coarse check against visible map layers only. Never promise an open line before the world loads. */
export function mapLie(sample) {
  const surface=f=>({house:'Building',building:'Building',water:'Water',green:f.properties?.class==='wood'?'Woods':'Grass',
    park:'Park',grounds:'Recreation ground',path:'Path',minor:'Road',service:'Road',primary:'Road',secondary:'Road',tertiary:'Road',motorway:'Road'})[f.layer.id];
  const first=sample(0).map(surface),start=first.find(Boolean) ?? 'Unmarked ground';
  let woods=false;
  for (let i=0;i<=32;i++) {
    const here=i?sample(i/32).map(surface):first;
    if (here.includes('Building')) return {start,warning:'Building on line'};
    if (here.includes('Woods')) woods=true;
  }
  return {start,warning:woods?'Woods on line':''};
}

export function obstacleName(kind) {
  return ({tree:'Tree',building:'Building',fence:'Fence',car:'Car',wall:'Wall',ground:'Terrain',vegetation:'Vegetation',foliage:'Leaves'})[kind] ?? 'Obstacle';
}

/** Sight at standing height. Limit the probe to the near field on cross-country routes. */
export function readLie(arena,s,target,yaw,radius) {
  const run=Math.hypot(target.x-s.x,target.z-s.z),known=!arena.view.tileAt || arena.view.tileAt(target.x,target.z);
  const rise=known?target.y-(s.y-radius):NaN;
  const g=arena.view.groundAt(s.x,s.z,s.y);
  const surface=s.end==='water'?'Water':!g || g.provisional?'Unknown':s.y-radius>g.y+.5?'Elevated':arena.env.ground(s.x,s.z,s.y)?.kind.name ?? 'Unknown';
  const dy=known?rise:0,length=Math.hypot(run,dy),reach=Math.min(240,length);
  const hit=run>.1 && arena.view.raycast(s.x,s.y-radius+1.5,s.z,Math.sin(yaw)*run/length,dy/length,Math.cos(yaw)*run/length,reach,{sheer:false});
  const warning=hit?`${obstacleName(hit.kind)} at ${distanceText(hit.t*run/length)} · Aim with ← →`:'';
  return {surface,grade:grade(rise,run),warning};
}
