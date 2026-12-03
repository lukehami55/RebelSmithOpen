// Which town a spot lies in, from the map's own division outlines. Read only where something names a town.
import {MapSource} from './sources.js';
import {toGeo} from './geography.js';

let source=null;
const inRing=(ring,lat,lon)=>{
  let odd=false;
  for (let i=0,j=ring.length-1;i<ring.length;j=i++) {
    const [ay,ax]=ring[j],[by,bx]=ring[i];
    if ((ay>lat)!==(by>lat) && lon<(bx-ax)*(lat-ay)/(by-ay)+ax) odd=!odd;
  }
  return odd;
};
const LEVEL=['locality','localadmin'];
/**
 * Town from division features at a point: the locality, else the township that administers it; '' outside both.
 * Where a city has grown into a surveyed township and both hold the spot, the city's outline is the intricate one.
 */
export function townOf(features,lat,lon) {
  let best=null;
  for (const f of features) {
    const rank=LEVEL.indexOf(f.tags.subtype);
    if (f.type!==3 || rank<0 || !f.tags['@name'] || f.tags.class && f.tags.class!=='land') continue;
    if (!f.geom.some(p=>inRing(p.outer,lat,lon) && !p.holes.some(h=>inRing(h,lat,lon)))) continue;
    const detail=f.geom.reduce((n,p)=>n+p.outer.length+p.holes.reduce((m,h)=>m+h.length,0),0);
    if (!best || rank<best.rank || rank===best.rank && detail>best.detail) best={rank,detail,name:f.tags['@name']};
  }
  return best?.name ?? '';
}
/** Name of the town at a world point, or ''. */
export async function townAt(x,z,origin,signal) {
  source??=new MapSource(()=>{});
  const [lat,lon]=toGeo(x,z,origin),{tiles}=await source.theme('divisions',[lon,lat,lon+1e-6,lat+1e-6],{signal,count(){}});
  return townOf(tiles.flatMap(t=>t.division_area ?? []),lat,lon);
}
