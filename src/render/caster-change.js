// Where a change of shadow casters can show, for sun.js. A change is a sphere [x,y,z,r] in world metres; a map is a
// cascade as createSun keeps it ({x,y,w,half,far,texel}: its box in light space, its depth). Pure.

// How far the ground may fall away under a change, along its shadow (metres: a 30% slope over a long shadow), and the share
// of a map's box and depth it answers for alone (cascadedShadow in chunks.js blends to the next map from .80 of the box and
// .955 of the depth).
const DROP=6,INSET=.79,DEEP=.95;

const dot=(a,x,y,z)=>a.x*x+a.y*y+a.z*z;

/** Two records of change (false, true for anywhere, or [x,y,z,r,...]) as one. */
export function joinChanges(a,b) {
  if (a===true || b===true) return true;
  if (!a?.length) return b?.length?b:false;
  return b?.length?a.concat(b):a;
}

/** Does a map hold casters of this sphere at all (its box across, its depth along the light)? */
export function within(c,[x,y,z,r],{right,top,direction}) {
  const u=dot(right,x,y,z),v=dot(top,x,y,z),w=dot(direction,x,y,z),q=c.half+r+c.texel*3,from=c.w+c.half+450;
  return Math.abs(u-c.x)<=q && Math.abs(v-c.y)<=q && w-r<=from && w+r>=from-c.far;
}

/**
 * Does a map answer alone for every pixel the sphere's casters can shadow? They shadow only what lies behind them along the
 * light, down to the ground (at most DROP below the sphere): all of it must lie inside the map's own part of its box and depth.
 * pad: the texel of the map asking, whose filter and normal offset reach a little past the shadow.
 */
export function servedBy(c,[x,y,z,r],{right,top,direction},pad=0) {
  const s=direction.y;
  if (c.owed || !(s>.05)) return false;
  const u=dot(right,x,y,z),v=dot(top,x,y,z),w=dot(direction,x,y,z),q=INSET*c.half-r-3*(pad+c.texel);
  if (Math.abs(u-c.x)>q || Math.abs(v-c.y)>q) return false;
  const deepest=w-(r+DROP)/s-r*Math.sqrt(1/(s*s)-1);
  return deepest>=c.w+c.half+450-DEEP*c.far;
}
