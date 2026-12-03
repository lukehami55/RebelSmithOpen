import {insideShape} from '../recreation/geometry.js';
import {blobs} from './blobs.js';
const light=c=>c[0]*.24+c[1]*.62+c[2]*.14;
export function photographedPiles(tile,site,box) {
  const im=tile.imagery;if (!im) return [];
  const objects=blobs(im,box,2,3,c=>{
    if (Math.max(...c)-Math.min(...c)>79) return 0;
    if (light(c)>167) return 1;
    if (light(c)<78 && c[0]>=c[2]*1.07) return 2;
    return 0;
  },{min:53,max:1450}),out=[];
  for (const p of objects) {
    if (p.w<6 || p.w>30 || p.l>55 || p.l/p.w>3.2 || p.fill<.55 || p.fill>.88 || !insideShape(p.x,p.z,site)) continue;
    if ((im.ndvi?.(p.x,p.z) ?? 0)>.17 || (tile.vectors.nearBuildings ?? []).some(b=>insideShape(p.x,p.z,b))) continue;
    // Adjacent facets of a stockpile face and shade differently. Its loose toe blends
    // into the working floor on every side, unlike a white slab, painted arrow or pit wall.
    const inner=[],outer=[];
    for (let k=0;k<8;k++) {
      const u=Math.cos(k*Math.PI/4)*p.l*.5,v=Math.sin(k*Math.PI/4)*p.w*.5;
      const read=t=>im.color(p.x+t*(u*p.dx-v*p.dz),p.z+t*(u*p.dz+v*p.dx));
      const a=read(.72),b=read(1.33);
      if (a && b) {inner.push(light(a));outer.push(light(b));}
    }
    if (inner.length!==8 || Math.max(...inner)-Math.min(...inner)<24 || Math.max(...outer)-Math.min(...outer)>81) continue;
    const rises=inner.map((v,i)=>v-outer[i]),contrast=rises.filter(v=>p.type===1?v>12:v< -16).length;
    if (contrast<6) continue;
    const c=im.color(p.x,p.z),key=p.l/p.w>1.6?'windrow':'pile';
    const h=p.w*(key==='windrow'?.20:.25),feet=outer.map((_,i)=>{
      const u=p.l*.52*Math.cos(i*Math.PI/4),v=p.w*.52*Math.sin(i*Math.PI/4);
      return tile.rawHeight(p.x+u*p.dx-v*p.dz,p.z+u*p.dz+v*p.dx);
    }).sort((a,b)=>a-b);
    if (feet[6]-feet[1]>h) continue;
    out.push({...p,key,h,y:feet[3],colour:p.type===2?light(c)<60?'coal':'soil':c[0]>c[2]*1.22?'sand':light(c)>212?'salt':'gravel',confidence:.78});
  }
  return out;
}
