// How many floors stand behind a height. One place for it: every kind of building has its own height to a floor, and something on top or below that
// is no floor (a parapet, a shop floor higher than the others). Counted on photographs: rows of windows from the ground to the eave, a high shop floor
// is one, no half basement, no attic.

/** per: metres to a floor; extra: what is left over. */
const FLOORS={
  // 92 buildings of main streets in 40 towns, 4.4 to 22 m: 67 right, 13 too many, 12 too few; 3.9 and .6 had 58, 27 and 7.
  // one: the height up to which one row of windows may stand over the shop. Of 59 old fronts with one row, 19 of 20 have at most 3.9 m of bare wall in
  // that storey, below and above its windows together; a higher wall has a second row (61 of 91 counted buildings right with it, 62 without).
  mainstreet:{per:4.4,extra:1,one:10.7},
};
/** {per, extra, one} for a kind of building. */
export const floorHeight=kind=>FLOORS[kind] ?? FLOORS.mainstreet;
/** Floors in a height. */
export const floorsIn=(height,{per,extra=0,one=Infinity},{least=1,cap=Infinity}={})=>{
  const n=Math.round((height-extra)/per);
  return Math.max(least,Math.min(cap,n===2 && height>one?3:n));
};
/** The greatest height that still has n floors. */
export const tallest=(n,{per,extra=0,one=Infinity})=>Math.min((n+.5)*per+extra,n===2?one:Infinity);
