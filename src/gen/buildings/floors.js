// How many floors stand behind a height. One place for it: every kind of building has its own height to a floor, and something on top or below that
// is no floor (a parapet, a shop floor higher than the others). Counted on photographs: rows of windows from the ground to the eave, a high shop floor
// is one, no half basement, no attic.

/** per: metres to a floor; extra: what is left over. */
const FLOORS={
  // 92 buildings of main streets in 40 towns, 4.4 to 22 m: 67 right, 13 too many, 12 too few; 3.9 and .6 had 58, 27 and 7.
  mainstreet:{per:4.4,extra:1},
};
/** {per, extra} for a kind of building, its age ('old', 'mid', 'new' or nothing) and its height; `mainstreet` has one row for all. */
export function floorHeight(kind,age='',height=0) {
  const q=FLOORS[kind] ?? FLOORS.mainstreet;
  return typeof q==='function'?q(age,height):q;
}
/** Floors in a height. */
export const floorsIn=(height,{per,extra=0},{least=1,cap=Infinity}={})=>Math.max(least,Math.min(cap,Math.round((height-extra)/per)));
/** The greatest height that still has n floors. */
export const tallest=(n,{per,extra=0})=>(n+.5)*per+extra;
