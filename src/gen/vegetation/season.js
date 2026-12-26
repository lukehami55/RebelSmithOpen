// The share of its leaves a plant still has, as the shaders work it out (glsl.js vegSeason, x): code is its class and its place in the
// turn (species.js seasonSeed). What has none is drawn of less (lod.js).
const step=(a,b,v)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t);};
export function leafOn(code,height,{autumn,leaf:left,bloom}) {
  const c=Math.floor(code);let r=code-c;
  if (c<1) return 1;
  r-=.35*(1-step(0,.1,r));
  const exposure=step(6,22,height)-.5,shed=Math.min(1,Math.max(0,r-exposure*.09+(c===4?.155:c===6?-.04:0)))*.66;
  let on=Math.max(1-step(shed,shed+.34,1-left),.2*step(.3,.7,left));
  if (c===4) on=Math.max(on,.42*step(.7,.8,r-.2*step(7,15,height))*step(.6,1,autumn));
  if (c===7) on=Math.max(on,.45);
  if (c===8) on=Math.max(on,.94-.3*r);
  if (c===5 || c===6) on=Math.max(on,bloom*.85);
  return on;
}
