// How the cover says whose lawn a piece of ground is (render/lawn-shade.js): read by the page, written by the tile workers.
export const LOT=209,KINDS=5,TURNS=9;
export const lotCode=(kind,turn)=>LOT+kind*TURNS+turn;
