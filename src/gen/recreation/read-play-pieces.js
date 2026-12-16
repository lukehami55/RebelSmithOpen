import {colourClass,lightness,playColour,playSlots,PLAY_SCHEMES} from './palette.js';
import {components} from './evidence.js';

export function schemeSlot(hue,slot,fallback) {
  if (!hue) return fallback;
  if (playSlots[fallback][slot]===hue) return fallback;
  return PLAY_SCHEMES.find(i=>playSlots[i][slot]===hue) ?? fallback;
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

// Count coherent equipment colours once per component. Strong paint can be
// seen in only a few cells. Dark materials need support against cast shadows.
export function blobHue(look,cells,votes) {
  const hues={};
  for (const i of cells) {
    const rgb=look.rgb.subarray(i*3,i*3+3),h=playColour(rgb);
    if (!h || look.ndvi[i]>.12 || look.lum[i]<23) continue;
    const muted=h==='black' || h==='brown';
    const spread=Math.max(...rgb)-Math.min(...rgb);
    if (!muted && spread<(h==='green' || h==='pink'?14:24)) continue;
    // Cool blue-grey shadow and sunlit bark are common on loose fill.
    if ((h==='blue' || h==='teal') && rgb[2]-rgb[0]<28 && look.lum[i]<105) continue;
    if ((h==='orange' || h==='yellow') && spread<66) continue;
    hues[h]=(hues[h] ?? 0)+1;
  }
  let best=0,hue;
  for (const [h,n] of Object.entries(hues)) {
    const neutral=h==='black' || h==='brown';
    if (n<(neutral?4:2)) continue;
    const weight=neutral?Math.min(6,n*.4):Math.min(24,n);
    if (votes) votes[h]=(votes[h] ?? 0)+weight;
    if (weight>best) {best=weight;hue=h;}
  }
  return hue;
}
