// A playground outline often encloses the entire recess yard. Separate the
// warm safety beds from the surrounding pavement before placing equipment.
import {components} from './evidence.js';
import {areaOf,insideShape,meet,rectFrame} from './geometry.js';

export function schoolSite(tile,x,z) {
  return tile.vectors.grounds?.some(g=>/^(school|schoolyard)$/.test(g.kind) && insideShape(x,z,g));
}

// The colour cast varies between flights. Use the cooler quarter of exposed
// ground as the local reference, and require a coherent edge around each bed.
export function playBeds(p,inside,shape) {
  const {cols,rows,rgb,ndvi,lum}=p,tones=new Uint32Array(256);
  let seen=0,neutral=0,warm=0;
  for (let k=0;k<inside.length;k++) {
    if (!inside[k] || !Number.isFinite(lum[k]) || lum[k]<60 || ndvi[k]>.2) continue;
    const d=rgb[3*k]-rgb[3*k+2];
    tones[Math.max(0,Math.round(d))]++;
    seen++;
    if (d<=29 && d>=-16) neutral++;
    if (d>=32) warm++;
  }
  if (seen<400 || neutral<seen*.32 || warm>seen*.58) return null;
  let ref=0,left=seen*.25;
  while (ref<255 && (left-=tones[ref])>0) ref++;
  const threshold=Math.max(21,ref+14),signal=new Uint8Array(inside.length),mask=new Uint8Array(inside.length);
  for (let k=0;k<inside.length;k++) {
    if (inside[k] && ndvi[k]<.2 && lum[k]>55 && rgb[3*k]-rgb[3*k+2]>=threshold && rgb[3*k]>rgb[3*k+1]) signal[k]=1;
  }
  // A three by three majority removes single-cell joints and joins
  // fragments separated by a shadow or play equipment.
  for (let j=1;j<rows-1;j++) for (let i=1,k=j*cols+1;i<cols-1;i++,k++) {
    if (!inside[k]) continue;
    let sum=0;
    for (let a=k-cols;a<=k+cols;a+=cols) sum+=signal[a-1]+signal[a]+signal[a+1];
    if (sum>=5) mask[k]=1;
  }
  const pads=[];
  for (const c of components(mask,cols,rows,.5,{min:200,max:1800})) {
    const points=c.cells.map(k=>p.frame.at(p.u(k%cols),p.v(Math.floor(k/cols))));
    const f=rectFrame(points),u=f.hu+.25,v=f.hv+.25;
    if (v<3.5 || u>v*2.7 || 4*u*v>460 || c.area<4*u*v*.48) continue;
    for (const pad of meet({outer:f.rect(-u,-v,u,v),holes:[]},shape)) if (areaOf(pad)>=75) pads.push(pad);
  }
  return {pads,paved:neutral/seen};
}
