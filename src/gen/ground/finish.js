// Chooses pavement finishes from what the imagery shows of them: asphalt, concrete or compacted stone for each drive.
import {SCALE,corridor,intersect,subtract,toPolygons,union} from './clip.js';
import {inside,overlaps} from '../../data/geography.js';
import {samples} from '../../core/line.js';
import {hashPoint} from '../../core/rng.js';
import {fixedOf} from '../../core/fixed.js';
import {readEvidence} from './evidence.js';
import {mineral} from './mineral.js';
import {isLoose} from '../roads/surface.js';

const CONCRETE=new Set(['desert','highdesert','california','florida','texas','southeast','south','mountain','plains']);

/** Brightness of points over this picture's usual grey, the bright half's middle; null when too few show. */
function brightness(points,evidence) {
  const list=[];
  for (const [x,z] of points) {
    const v=evidence.veg(x,z),l=evidence.light(x,z);
    if (v!=null && l!=null && v<.5 && l>.4) list.push(l);
  }
  if (list.length<5) return null;
  list.sort((a,b)=>a-b);
  return list[Math.floor(list.length*.55)];
}

// How far over the usual grey concrete begins. Where that grey is itself very pale the street is concrete too, or the picture is so
// bright that little shows over it: drives of concrete are then no paler than the street.
// Where drives are poured as a rule (the west, the south, the plains) only one far darker than its street is taken for asphalt.
export const paleFrom=(usual,grey)=>usual?.86:1.14-.18*Math.max(0,Math.min(1,(grey-165)/12));

/** One finish per planned drive, with unclassified tracks checked separately. */
export function chooseDrives(region,imagery,area,tile=null,edges=[]) {
  const evidence=imagery?readEvidence({imagery}):null,usual=CONCRETE.has(area.biome),concrete=[],drives=tile?.drivePlan?.drives ?? [];
  // Compacted stone: a drive off a gravel road, and a mapped one whose surface says so (or that opens on to a gravel road only).
  const stone=[];
  let claimed=[];
  const seen=drives.map(d=>{
    const points=[];
    if (evidence) for (const p of samples(d.points,1)) for (const o of [-.7,0,.7]) points.push([p.x-p.dz*o,p.z+p.dx*o]);
    return evidence?brightness(points,evidence):null;
  });
  for (const [i,d] of drives.entries()) {
    if (d.kind==='fire') {d.finish='concrete';concrete.push(d.region);claimed.push(d.region);continue;}
    if (d.edge && isLoose(d.edge)) {d.finish='gravel';stone.push(d.region);claimed.push(d.region);continue;}
    // One paver did most of a block: a drive is judged with those about it, and one that does not show goes with them.
    const about=drives.flatMap((o,k)=>k!==i && seen[k]!=null && Math.hypot(o.x-d.x,o.z-d.z)<45?[seen[k]]:[]).sort((a,b)=>a-b),block=about.length>2?about[about.length>>1]:null;
    const l=seen[i]!=null && block!=null?(seen[i]+block)/2:seen[i] ?? block,odd=hashPoint(...fixedOf(d.x,d.z,tile?.origin),17)%100<(usual?6:22);
    d.finish=(l==null?usual!==odd:l>paleFrom(usual,evidence.stats(d.x,d.z).light))?'concrete':'asphalt';
    if (d.finish==='concrete') concrete.push(d.region);
    else if (d.apron && d.street>=4.4 && d.edge?.curbed) concrete.push(d.apron);
    claimed.push(d.region);
  }
  const pale=concrete.length?intersect(union(...concrete),region):[];
  claimed=claimed.length?union(...claimed):[];
  const rest=claimed.length?subtract(region,claimed):region,more=[];
  for (const polygon of toPolygons(rest)) {
    const ring=polygon.outer.map(p=>[p.X/SCALE,p.Y/SCALE]),points=[];
    let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;
    for (const [x,z] of ring) {x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z);}
    const step=Math.max(.8,Math.sqrt((x1-x0)*(z1-z0))/14);
    if (evidence) for (let z=z0+step/2;z<z1;z+=step) for (let x=x0+step/2;x<x1;x+=step) if (inside(x,z,ring)) points.push([x,z]);
    const l=evidence?brightness(points,evidence):null;
    if (l==null?usual:l>1.14) more.push(polygon.outer,...polygon.holes);
  }
  // Some unclassified map lines end out on vacant land. Keep the access,
  // but use compacted stone when its centre and both sides read as earth.
  // Only judge lines short enough for the 64 m halo to show both ends.
  for (const e of edges) if ((e.service==='driveway' || e.cls==='unknown') && !e.bridge && isLoose(e) && overlaps(e.box,tile?.padded ?? e.box,4)) stone.push(corridor(e.points,e.half+.1));
  const loose=[];
  if (area.arid && imagery && rest.length) for (const e of edges) {
    if (e.cls!=='unknown' || e.bridge || e.surface || e.length>54 || !overlaps(e.box,tile.padded,4)) continue;
    const c=[0,0,0],line=samples(e.points,3);
    let bare=0;
    for (const p of line) {
      let across=0;
      for (const d of [-e.half-1,0,e.half+1]) {
        const x=p.x-p.dz*d,z=p.z+p.dx*d;
        if (imagery.color(x,z,c) && mineral(...c) && (imagery.ndvi(x,z) ?? 1)<.14) across++;
      }
      if (across===3) bare++;
    }
    if (bare>=4 && bare>line.length*.6) loose.push(corridor(e.points,e.half));
  }
  const lane=loose.length?intersect(rest,union(...loose)):[],all=union(pale,more);
  const gravel=stone.length?union(lane,intersect(region,union(...stone))):lane;
  return {asphalt:all.length || gravel.length?subtract(region,all,gravel):region,concrete:gravel.length?subtract(all,gravel):all,gravel};
}

export {chooseLots} from './lots/finish.js';
