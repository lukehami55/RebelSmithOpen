// Where nobody keeps a boat: the last stretch above a step in the water, and the white of it below. Read by the tile builder for
// docks and moorings, and in play by the boats that go about.
const ABOVE=60,APART=12;

/** falls: pieces (falls.js), of which one in a dozen metres is enough. -> [{x,z,nx,nz: towards the lower water, below: metres}] */
export function brinksOf(falls) {
  const out=[];
  for (const f of falls) if (!out.some(b=>Math.abs(b.x-f.x)<APART && Math.abs(b.z-f.z)<APART))
    out.push({x:Math.round(f.x*10)/10,z:Math.round(f.z*10)/10,nx:-f.dz*f.o,nz:f.dx*f.o,below:Math.round(f.half+f.run+6+Math.min(24,(f.high-f.low)*1.7))});
  return out;
}
/** Metres to spare at a point, negative where it is too near a step. */
export function clearOf(brinks,x,z) {
  let least=Infinity;
  for (const b of brinks) {const px=x-b.x,pz=z-b.z,d=Math.hypot(px,pz)-(px*b.nx+pz*b.nz>0?b.below:ABOVE);if (d<least) least=d;}
  return least;
}
