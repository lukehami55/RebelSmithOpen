import {colourClass,lightness,SCHEMES} from './palette.js';
import {components} from './evidence.js';

export function schemeSlot(hue,slot,fallback) {
  if (!hue) return fallback;
  const same=(_,i)=>colourClass(SCHEMES[i][slot].slice(1).match(/../g).map(v=>parseInt(v,16)))===hue;
  const matched=SCHEMES.findIndex(same);
  return same(null,fallback) || matched<0?fallback:matched;
}

// Separate contiguous plastic colours from the large continuous safety surface.
export function readExposed(look,mask,frame) {
  const coloured=new Uint8Array(mask.length),classes=[];
  for (let i=0;i<mask.length;i++) {
    if (!mask[i]) continue;
    const c=look.rgb.subarray(i*3,i*3+3),h=colourClass(c);
    if (!/^(red|blue|purple|yellow|teal|orange)$/.test(h) || lightness(c)<56 || Math.max(...c)-Math.min(...c)<47) continue;
    classes[i]=h;coloured[i]=1;
  }
  const out=[];
  for (const hue of new Set(classes.filter(Boolean))) {
    const same=coloured.map((v,i)=>v && classes[i]===hue?1:0);
    for (const b of components(same,look.cols,look.rows,look.step,{origin:[-frame.hu,-frame.hv],min:5})) {
      if (b.long<2.4 || b.long>10 || b.short<.55 || b.short>2.15 || b.long/b.short<2.55 || b.fill<.48) continue;
      const [x,z]=frame.at(b.u,b.v);
      out.push({x,z,ux:b.ux*frame.ux-b.uz*frame.uz,uz:b.ux*frame.uz+b.uz*frame.ux,length:b.long,width:b.short,hue,confidence:b.fill});
    }
  }
  return out.sort((a,b)=>b.length-a.length).slice(0,6);
}

export function blobHue(look,cells) {
  const hues={};
  for (const i of cells) {
    const c=look.rgb.subarray(i*3,i*3+3),h=colourClass(c);
    if (lightness(c)>52 && Math.max(...c)-Math.min(...c)>38 && /red|orange|blue|purple|yellow|teal/.test(h)) hues[h]=(hues[h] ?? 0)+1;
  }
  return Object.entries(hues).sort((a,b)=>b[1]-a[1]).find(([,n])=>n>=4)?.[0];
}

