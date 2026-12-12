// The world's frame is fixed on the Earth. Its origin is a corner of a lattice laid in longitude and latitude, CELL metres a side,
// and its scales are those of the whole-degree band of latitude (as core/anchor.js). Grids laid from world 0 divide CELL: tiles
// 256 m, photograph and elevation blocks 512 m, crop blocks 2048 m, far patches 1024/4096 m, and the evidence lattices of
// .6/.75/.8/1.5/3/3.2/6/12/24/96 m. So from any start in one band they fall on the same ground, and what is read off them no
// longer moves with where the game was opened. The address is `home`, its offset from the origin (at most CELL/2 each way:
// float32 keeps a millimetre there).
import {computeWorldOrigin,toWorld} from './geography.js';

export const CELL=12288;

// Address the survey, not a mesh. Two origins on the same Earth lattice can
// ask for exactly the same block under different local indices. Simulator
// pins have their own scale and sampling phase. Never snap those requests.
export function surveyKey(origin,bx,bz,metres) {
  if (origin.tile0 && origin.band!=null) {
    const [x,z]=origin.tile0;
    return `earth,${origin.band},${metres},${x*256/metres+bx},${z*256/metres+bz}`;
  }
  return `${origin.centerLat.toFixed(6)},${origin.centerLon.toFixed(6)},${bx},${bz}`;
}

export function frameOf(lat,lon) {
  const band=Math.floor(lat)+.5,{mPerDegLat,mPerDegLon}=computeWorldOrigin(band,0);
  const i=Math.round(lon*mPerDegLon/CELL),j=Math.round(-lat*mPerDegLat/CELL);
  const origin={centerLat:-j*CELL/mPerDegLat,centerLon:i*CELL/mPerDegLon,mPerDegLat,mPerDegLon,name:'',street:'',band,tile0:[i*CELL/256,j*CELL/256]};
  const [x,z]=toWorld(lat,lon,origin);
  return {origin,home:{x,z}};
}
