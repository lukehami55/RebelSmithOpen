// Read: what the survey, the picture and the map show of one tall structure.
import {linear} from '../buildings/palette.js';

const centre=f=>f.point ?? [(f.box[0]+f.box[2])/2,(f.box[1]+f.box[3])/2];
const REACH={water_tower:30,storage_tank:26,silo:14,cooling_tower:60,chimney:9,wind_turbine:12,communication_tower:9,mobile_phone_tower:9,communication_mast:9,transmission_tower:9};
const size=f=>f.outer?Math.max(f.box[2]-f.box[0],f.box[3]-f.box[1])/2:0;

/** Structures whose returns the LiDAR reader should profile: [{id,x,z,reach}]. */
export function uprights(landmarks) {
  return (landmarks ?? []).filter(f=>f.profile==='upright' && REACH[f.kind]).map(f=>{
    const [x,z]=centre(f);
    return {id:f.id,x,z,reach:Math.max(REACH[f.kind],size(f)*1.25)};
  });
}

/** Pale round tank seen from above near (x,z): {x,z,r,colour (linear),contrast} or null. The top leans away from its foot. */
export function discNear(im,x,z,known=0,search=24) {
  if (!im) return null;
  const c=[0,0,0],cache=new Map(),lum=(a,b)=>{
    const k=Math.round(a)*4099+Math.round(b);
    if (cache.has(k)) return cache.get(k);
    const n=im.ndvi(a,b),v=im.color(a,b,c)?(n!==null && n>.14?0:(c[0]+c[1]+c[2])/3):null;
    cache.set(k,v);
    return v;
  };
  const radii=known?[known]:[4,5.5,7,9,11,13.5,16.5];
  let best=null;
  for (const r of radii) for (let j=-search;j<=search;j+=2) for (let i=-search;i<=search;i+=2) {
    const px=x+i,pz=z+j;
    let inside=0,least=255,outside=0,bad=false;
    for (let k=0;k<8 && !bad;k++) {
      const a=k*Math.PI/4;
      for (const t of [.4,.8]) {
        const v=lum(px+Math.cos(a)*r*t,pz+Math.sin(a)*r*t);
        if (v===null || v<95) {bad=true;break;}
        inside+=v/16;least=Math.min(least,v);
      }
      outside+=(lum(px+Math.cos(a)*(r*1.22+.8),pz+Math.sin(a)*(r*1.22+.8)) ?? 0)/8;
    }
    if (bad) continue;
    const score=inside-outside+Math.min(0,least-inside+40)*.5+r*1.2-Math.hypot(i,j)*.25;
    if (!best || score>best.score) best={score,x:px,z:pz,r,contrast:inside-outside};
  }
  if (!best || best.contrast<22) return null;
  const sum=[0,0,0];
  let n=0;
  for (let k=0;k<10;k++) for (const t of [.15,.45,.7]) {
    const a=k*.628;
    if (!im.color(best.x+Math.cos(a)*best.r*t,best.z+Math.sin(a)*best.r*t,c)) continue;
    for (let q=0;q<3;q++) sum[q]+=linear(c[q]/255);
    n++;
  }
  return {...best,colour:sum.map(v=>v/Math.max(1,n))};
}

/** Observations of one landmark: {x,z,top,radius,bow,core,legs,ring,stem,colour,confidence}. */
export function readUpright(tile,f) {
  const [x,z]=centre(f),lidar=tile.lidar?.towers?.[f.id] ?? null,o={x,z,top:f.height ?? null,radius:f.outer?size(f):f.width?f.width/2:null,confidence:f.height?.4:.15,from:[]};
  if (f.height) o.from.push('map height');
  // Trees round a mast are not the mast: ask for something that stands clear.
  if (lidar && (f.kind==='water_tower' || lidar.top>17)) {
    const own=['water_tower','storage_tank','silo'].includes(f.kind);
    if (own) Object.assign(o,{x:lidar.x,z:lidar.z});
    Object.assign(o,{top:lidar.top,bow:lidar.bow,core:lidar.core,legs:lidar.legs,ring:lidar.ring,stem:lidar.stem,measured:lidar.radius});
    if (own && (!f.outer || f.kind==='water_tower')) o.radius=lidar.radius;
    o.confidence=Math.min(1,.5+lidar.returns/400);
    o.from.push('survey');
  }
  if (f.kind==='water_tower') {
    const disc=discNear(tile.imagery,o.x,o.z,lidar?lidar.radius:0);
    if (disc) {
      o.colour=disc.colour;o.disc=disc;
      if (!o.radius) {o.radius=disc.r;o.from.push('picture');}
    }
  }
  return o;
}
export {centre};
