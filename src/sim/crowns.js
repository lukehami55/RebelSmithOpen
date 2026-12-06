import {SPECIES} from '../gen/vegetation/species.js';

const CONES=new Set(['spruce','fir','cypress']);

export function crownOf(t,foot) {
  const cone=CONES.has(SPECIES[t.species]?.[0]);
  return {x:t.x,z:t.z,r:t.r,y0:foot+t.h*(cone?.04:.2),y1:foot+t.h,cone};
}

export function crownWidth(c,y) {
  const f=(y-c.y0)/(c.y1-c.y0);
  if (f<0 || f>=1) return 0;
  return c.r*(c.cone?1-f:2*Math.sqrt(f*(1-f)));
}

/** Foliage can reach the shoulder of a ball before its centre gets there. */
export function crownDensity(c,x,y,z,r,h) {
  if (y+h<c.y0 || y-h>c.y1) return 0;
  const wide=crownWidth(c,Math.max(c.y0,Math.min(y,c.y1)));
  return wide>0?Math.max(0,1-Math.max(0,Math.hypot(x-c.x,z-c.z)-r)/wide):0;
}
