// Where a street's pavement ends on each side, from the lanes builder's cross-section when it is there.
import * as sections from '../roads/sections.js';

/** Metres from the centreline to the kerb at s along the edge: side 1 right, -1 left. */
export const kerbAt=(e,s,side)=>sections.sidesAt?sections.sidesAt(e,Math.max(0,Math.min(e.length,s)))[side>0?1:0]:e.half;
/** The street's own pavement as a region, or null where the cross-section is not published. */
export const ribbonOf=e=>sections.edgeRibbon?sections.edgeRibbon(e):null;
