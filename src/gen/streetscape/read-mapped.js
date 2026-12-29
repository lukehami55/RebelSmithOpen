import {areaOf,insideShape,rectFrame} from '../recreation/geometry.js';
import {colourClass} from '../recreation/palette.js';
import {schemeSlot} from '../recreation/read-play-pieces.js';
import {overlaps} from '../../data/geography.js';
import {venueClaims} from '../venues/find.js';

const colour=(tile,b,x,z,slot,fallback)=>{
  const hex=b.roofColor,c=/^#[0-9a-f]{6}$/i.test(hex)?hex.slice(1).match(/../g).map(v=>parseInt(v,16)):tile.imagery?.color(x,z);
  return c?schemeSlot(colourClass(c),slot,fallback):fallback;
};

// A type-specific mapped building can be rendered with the corresponding open frame.
// Buildings with parts keep their existing building assembly.
export function mappedFrames(tile) {
  const shade=[],stands=[],venue=venueClaims(tile);
  const parks=[...(tile.vectors.grounds ?? []),...(tile.vectors.land ?? [])].filter(p=>/park|school|recreation|stadium/.test(p.kind));
  for (const b of tile.vectors.nearBuildings ?? []) {
    const name=b.kind ?? b.class;
    if (b.part || b.hasParts || !/^(roof|canopy|shelter|umbrella|pavilion|gazebo|pergola|bandshell|grandstand|bleachers)$/.test(name) || !overlaps(b.box,tile.bounds,42) || venue.has(b.id)) continue;
    const f=rectFrame(b.outer),w=f.hu*2,d=f.hv*2;
    if (d<2 || w<3 || b.holes?.length) continue;
    const common={x:f.x,z:f.z,width:w,depth:d,ux:f.ux,uz:f.uz,buildingId:b.id,confidence:1};
    if (/grandstand|bleachers/.test(name)) {
      if (w<5 || w>180 || d>26) continue;
      const fields=(tile.vectors.pitches ?? []).filter(p=>areaOf(p)>350).map(p=>rectFrame(p.outer)).sort((a,b)=>Math.hypot(a.x-f.x,a.z-f.z)-Math.hypot(b.x-f.x,b.z-f.z));
      const g=fields[0];
      if (!g || Math.hypot(g.x-f.x,g.z-f.z)>140) continue;
      const facing=(g.x-f.x)*-f.uz+(g.z-f.z)*f.ux<0?-1:1;
      stands.push({...common,ux:f.ux*facing,uz:f.uz*facing,rows:[3,5,10,15].reduce((a,b)=>Math.abs(b*.76-d)<Math.abs(a*.76-d)?b:a),
        ramp:w>20,variant:colour(tile,b,f.x,f.z,2,11)});
    } else if (w<=27 && d<=19 && parks.some(p=>insideShape(f.x,f.z,p))) {
      const form=/^(gazebo|pergola|bandshell|umbrella|pavilion)$/.test(name)?name:b.outer.length>=7 && d/w>.8?'gazebo':'pavilion';
      shade.push({...common,height:Math.min(5.6,Math.max(2.45,(b.height || 3.6)*.83)),variant:colour(tile,b,f.x,f.z,3,9),posts:form==='umbrella'?'steel':'timber',form});
    }
  }
  return {stands,shade};
}
