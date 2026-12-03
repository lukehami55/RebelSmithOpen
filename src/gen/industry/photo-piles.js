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
    const h=p.w*.5*Math.tan(36*Math.PI/180),feet=outer.map((_,i)=>{
      const u=p.l*.52*Math.cos(i*Math.PI/4),v=p.w*.52*Math.sin(i*Math.PI/4);
      return tile.rawHeight(p.x+u*p.dx-v*p.dz,p.z+u*p.dz+v*p.dx);
    }).sort((a,b)=>a-b);
    if (feet[6]-feet[1]>h) continue;
    out.push({...p,key,h,y:feet[3],colour:p.type===2?light(c)<60?'coal':'soil':c[0]>c[2]*1.22?'sand':light(c)>212?'salt':'gravel',confidence:.78});
  }
  return out;
}

// On limestone pads the floor and sunlit faces can be almost white. The darker
// half of a detached heap is a compact, warm-grey patch ringed by pale ground.
export function palePadPiles(tile,site,box) {
  const im=tile.imagery;if (!im || site.kind!=='quarry') return [];
  let pale=0,total=0;
  for (let z=Math.ceil(box[1]/28)*28;z<=box[3];z+=28) for (let x=Math.ceil(box[0]/28)*28;x<=box[2];x+=28) {
    const c=im.color(x,z);if (!c) continue;
    total++;if (light(c)>218 && c[0]>=c[2]+3) pale++;
  }
  if (pale<5 || pale<total*.2) return [];
  const forms=blobs(im,box,2,2,c=>light(c)>136 && light(c)<215 && c[1]-c[0]<16 && c[2]-c[0]<14 && Math.max(...c)-Math.min(...c)<46?1:0,{min:44,max:3000});
  const out=[];
  for (const p of forms) {
    if (p.w<6.2 || p.w>60 || p.l>86 || p.l/p.w>2.8 || p.fill<.59 || p.fill>.9 || !insideShape(p.x,p.z,site)) continue;
    const centre=im.color(p.x,p.z);
    if (!centre || centre[1]-centre[0]>4 || centre[2]-centre[0]>4) continue;
    const cx=p.x,cz=p.z,inner=[],rim=[],feet=[];
    for (let i=0;i<12;i++) {
      const t=i*Math.PI/6,u=Math.cos(t)*p.l*.5,v=Math.sin(t)*p.w*.5,dx=p.dx*u-p.dz*v,dz=p.dz*u+p.dx*v;
      const a=im.color(cx+dx*.64,cz+dz*.64),b=im.color(cx+dx*1.35,cz+dz*1.35);
      if (a && b) {inner.push(light(a));rim.push(light(b));feet.push(tile.rawHeight(cx+dx*1.1,cz+dz*1.1));}
    }
    if (inner.length<12 || rim.filter(v=>v>217).length<9 ||
      inner.filter((v,i)=>rim[i]-v>13).length<8 || Math.max(...inner)-Math.min(...inner)<8) continue;
    const w=p.w*1.12,h=w*.5*Math.tan(36*Math.PI/180);
    feet.sort((a,b)=>a-b);
    if (feet[10]-feet[1]>h*.82) continue;
    out.push({...p,key:p.l/p.w>1.6?'windrow':'pile',w,l:Math.max(w,p.l),h,y:feet[5],colour:'gravel',confidence:.83});
  }
  return out;
}
