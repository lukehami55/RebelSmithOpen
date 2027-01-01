// How many floors stand behind a height. One place for it: every kind of building has its own height to a floor, and something on top or below that
// is no floor (a parapet, a shop floor higher than the others). Counted on photographs: rows of windows from the ground to the eave, a high shop floor
// is one, no half basement, no attic.

const OPEN=/^(rec|arts|plant)$/;
/** Old halls whose storeys grow with the wall. Halls of residence keep theirs, and so do towers: nothing over 26 m was counted. */
export const rises=(use,age,height)=>age==='old' && use!=='hall' && height<26;
/** per: metres to a floor; extra: what is left over. */
const FLOORS={
  // 92 buildings of main streets in 40 towns, 4.4 to 22 m: 67 right, 13 too many, 12 too few; 3.9 and .6 had 58, 27 and 7.
  mainstreet:{per:4.4,extra:1},
  // Halls and public buildings, by use (campus.js). Old ones are not built of more floors as they get higher but of higher ones: 3.8 m in low ones,
  // 5 at 15 m, 5.8 from 18 m. 82 old halls, each with its own photo: 54 right so, 46 with 4.3 m for all; fitted on one half, nearer on the other too.
  // New ones rise as well: 4.1 m in low ones, 4.8 at 22 m, 5.1 from 26 m (143 with height and floors on the map).
  campus(age,height,use) {
    if (age==='old') return {per:use==='hall'?3.5:Math.max(height && OPEN.test(use)?5.2:0,height && rises(use,age,height)?Math.min(5.8,3.8+.25*Math.max(0,height-9.9)):4.3),extra:.9};
    return {per:use==='hall'?3.05:age==='new'?Math.max(use==='lab'?4.5:0,4.05+Math.max(0,Math.min(1.05,(height-13)*.08))):4.05,extra:.9};
  },
};
/** {per, extra} for a kind of building, its age ('old', 'mid', 'new' or nothing) and its height; `mainstreet` has one row for all, `campus` goes by use. */
export function floorHeight(kind,age='',height=0,use='') {
  const q=FLOORS[kind] ?? FLOORS.mainstreet;
  return typeof q==='function'?q(age,height,use):q;
}
/** Floors in a height. */
export const floorsIn=(height,{per,extra=0},{least=1,cap=Infinity}={})=>Math.max(least,Math.min(cap,Math.round((height-extra)/per)));
/** The greatest height that still has n floors. */
export const tallest=(n,{per,extra=0})=>(n+.5)*per+extra;
/** No storey is lower than this, m. */
export const LOWEST=2.7;
/** Whether a count of floors from the map fits a hall's wall: no more than one off the usual, in rooms up to 7 m. A map counts attics and cellars too. */
export const mapHolds=(levels,height,{per,extra=0},least=LOWEST)=>levels>1 && Math.abs(levels-(height-extra)/per)<=1 && (height-extra)/levels>=least && (height-extra)/levels<=7;
