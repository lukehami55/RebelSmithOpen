// How the cover says whose lawn a piece of ground is (render/lawn-shade.js): read by the page, written by the tile workers.
export const LOT=209,KINDS=5,TURNS=9;
/** Nobody's, and never cut: the strip at the foot of a thicket, where grass stands from the knee to the waist. */
export const FOOT=LOT+KINDS*TURNS;
export const lotCode=(kind,turn)=>LOT+kind*TURNS+turn;
