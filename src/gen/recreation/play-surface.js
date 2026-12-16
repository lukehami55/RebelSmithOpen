// The CIR red and infrared bands are co-registered. Use their normalized
// difference (NDVI), not raw NIR against a separately exposed RGB export.
import {components} from './evidence.js';
import {makeFrame,meet} from './geometry.js';

export const looseCell=f=>f==='loose' || f==='pale';

// RMS half-metre differences, clipped so that the edge of a swing shadow
// can't dominate thousands of small differences in the exposed fill.
function roughness({lum,cols},fam) {
  let sum=0,n=0;
  for (let o=0;o<fam.length;o++) {
    if (!looseCell(fam[o])) continue;
    if (o%cols && looseCell(fam[o-1])) {sum+=Math.min(144,(lum[o]-lum[o-1])**2);n++;}
    if (o>=cols && looseCell(fam[o-cols])) {sum+=Math.min(144,(lum[o]-lum[o-cols])**2);n++;}
  }
  return Math.sqrt(sum/Math.max(1,n));
}

export function woodFinish({l,ndvi,rgb:[r,,b]}) {
  // A strong warm cast and infrared rise can survive a bright exposure.
  if (ndvi>.06 && r-b>l*.25) return 'woodchips';
  if (l>203) return 'woodchips-bleached';
  if (l<=158) return 'woodchips';
  // At similar brightness, weathered fibre loses the warm cast of blond chips.
  return r-b>l*.16?'woodchips-blond':'woodchips-pale';
}

// Faded poured rubber can break up into pale patches and either green
// or tan panels. Look for two substantial colour populations with little
// vegetation response and opposing colour casts. Brightness alone is weak.
export function rubberPanels(count,total,toneOf) {
  if (!(count.pale>total*.2)) return null;
  const pale=toneOf('pale');
  if (pale.ndvi>.03 || pale.rgb[1]<=pale.rgb[0]) return null;
  if (count.green>total*.2 && toneOf('green').ndvi<=.07) return 'rubber-tan';
  if (count.loose>total*.2) {
    const tan=toneOf('loose');
    if (tan.ndvi<=.03 && tan.rgb[0]-tan.rgb[1]+pale.rgb[1]-pale.rgb[0]>10) return 'rubber-sand';
  }
  return null;
}

export function looseFinish(look,fam,tone,region) {
  const [r,g,b]=tone.rgb,warmth=r-b,rough=roughness(look,fam);
  // Most exposed aggregate is neutral and mottled. Sand can be quite
  // ochre. The arid prior lowers the brightness needed for mineral fill,
  // but never overrides a strong infrared rise or a rough organic bed.
  const mineral=tone.ndvi<.025,neutral=warmth<24,ochre=warmth>36;
  if (rough>=5 && (mineral && neutral || tone.ndvi<.05 && Math.abs(r-g)<4 && warmth<30)) return 'peagravel';
  const smooth=rough<4.8;
  const sand=mineral && (smooth && tone.l>165 && (neutral || tone.l>220) ||
    ochre && tone.l>155 && rough<6);
  if (sand || region.arid && tone.ndvi<.1 && tone.l>115 && rough<5.8) return tone.l<140?'playsand-ochre':'playsand';
  return woodFinish(tone);
}

// A pale pad can have a small poured insert underneath each set. Blue
// rubber often reads almost grey through haze. Require a coherent shift
// from the fill towards blue, and reject foliage and deep, cool shadows.
export function blueMats(look,inside,ground,shape) {
  const {frame,cols,rows,step,rgb,lum,ndvi,n}=look,mask=new Uint8Array(n);
  const shift=ground.rgb[0]-ground.rgb[2];
  let votes=0;
  for (let o=0;o<n;o++) {
    if (!inside[o] || ndvi[o]>.18 || ndvi[o]<-.1) continue;
    const r=rgb[3*o],g=rgb[3*o+1],b=rgb[3*o+2];
    const blue=b-r;
    if (blue>0 && blue+shift>20 && b>g-8 && g>r && (lum[o]>ground.l*.55 || blue>50)) {mask[o]=1;votes++;}
  }
  if (votes*step*step<20) return [];
  const mats=[],faint=[];
  for (const c of components(mask,cols,rows,step,{min:Math.ceil(10/(step*step)),origin:[-frame.hu,-frame.hv]})) {
    if (c.short<2.2 || c.fill<.45) continue;
    let blue=0,light=0;
    for (const o of c.cells) {
      blue+=rgb[3*o+2]-rgb[3*o];
      light+=lum[o];
    }
    blue/=c.cells.length;
    light/=c.cells.length;
    // Reject isolated roof-sized spots. A narrower washed-out strip is
    // plausible only alongside a broad blue insert on the same pad.
    if (c.area>=20 && c.short>=3 && blue>16) mats.push(c);
    else if (blue>7 && c.fill>.55 && c.long>1.5*c.short && light>ground.l*.83) faint.push(c);
  }
  if (!mats.length) return [];
  const zones=[];
  for (const c of [...mats,...faint]) {
    const [x,z]=frame.at(c.u,c.v);
    const f=makeFrame(x,z,frame.ux*c.ux-frame.uz*c.uz,frame.uz*c.ux+frame.ux*c.uz);
    // Keep the principal axes, shrink sparse corners to the supported
    // area and clip the rectangular kit to the mapped rim and holes.
    const scale=Math.sqrt(c.fill)*.5,hu=c.long*scale,hv=c.short*scale;
    for (const q of meet({outer:f.rect(-hu,-hv,hu,hv),holes:[]},shape))
      zones.push({shape:q,finish:'rubber-blue',name:'blue'});
  }
  return zones;
}
