// How blue, green or brown the water is, and how pale with silt, read from the
// pictures and snapped to a few steps. The colours themselves are the kit's own.

/** One reading: [tone 0 blue .. 1 green .. 2 brown, pale 0..1] or null where the picture shows glare or land. Pure. */
export function classifyWater(samples) {
  const use=samples.filter(([r,g,b])=>{const l=r*.3+g*.59+b*.11,c=(Math.max(r,g,b)-Math.min(r,g,b))/Math.max(30,Math.max(r,g,b));return l<150 && (l<80 || c>.2);});
  if (use.length<samples.length*.35 || use.length<5) return null;
  // Haze lends every dark pixel a little blue.
  use.sort((a,b)=>a[0]+a[1]*2+a[2]-b[0]-b[1]*2-b[2]);
  // The darker half: weeds, glare and the bed all read brighter than the water itself.
  const clear=use.slice(0,Math.max(5,Math.ceil(use.length*.55))),mid=k=>clear.map(s=>s[k]).sort((a,b)=>a-b)[clear.length>>1],r=mid(0),g=mid(1),b=mid(2)-8,l=r*.3+g*.59+b*.11;
  const green=(g-b)/Math.max(24,g),brown=(r-b)/Math.max(24,r);
  const tone=brown>.04?1+Math.min(1,brown*3.2):Math.max(0,Math.min(1,.5+green*2.6));
  return [Math.round(tone*4)/4,Math.round(Math.max(0,Math.min(1,(l-42)/85))*4)/4];
}

export const FALLBACK={ocean:[.35,.25],bay:[.45,.15],lake:[.25,.1],pond:[1,.1],river:[1.45,.25],stream:[1.25,.2],canal:[1.1,.2],basin:[.8,.3]};
