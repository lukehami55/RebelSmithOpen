import {Color} from '../vendor/three.module.js';

const palettes={
  roof:{warm:new Color('#80695d'),blue:new Color('#526b7b')},
  court:{blue:new Color('#526892'),red:new Color('#a26955')},
};

export function buildSurfaceFinishes(kind,mesh,spans,observations) {
  if (!mesh || !observations?.length) return null;
  const palette=palettes[kind];
  const colors=mesh.geometry.getAttribute('color');
  const base=colors.array.slice(), refined=base.slice();
  const tone=new Color();
  let rendered=0;
  for (const {index,finish,confidence} of observations) {
    const span=spans.get(index), target=palette[finish];
    if (!span || !target || !Number.isFinite(confidence)) continue;
    for (let i=span[0];i<span[1];i+=3) {
      tone.fromArray(base,i).lerp(target,.42+.36*Math.min(1,Math.max(0,confidence)));
      tone.toArray(refined,i);
    }
    rendered++;
  }
  return rendered?{colors,base,refined,rendered}:null;
}

export function showSurfaceFinishes(record,refined) {
  if (!record || record.visible===refined) return;
  record.visible=refined;
  record.colors.array.set(refined?record.refined:record.base);
  record.colors.needsUpdate=true;
}
