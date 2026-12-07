// Where the sandbox's eye stands against the disc in flight. Pure: the camera follows it, and the world is built ahead of it
// for what it will see.

/** Against an ordinary disc, as it is drawn. A small ball is watched from where a disc would be. */
export const sizeOf=disc=>Math.max(1,disc.width/.135);
const smooth=t=>t*t*(3-2*t);
/** From this size on, the eye is a grown one's. */
export const LITTLE=4;
export const highOf=size=>1+.75*smooth(Math.min(1,Math.max(0,Math.log2(size)-1)/3));
/** Where the eye stands behind a grown one that is h metres over the ground: close by when it is low, to watch what it breaks;
 *  further back and higher the higher it is, in proportion. back: metres behind it, rise: metres above it. */
export function standOff(disc,h,size=sizeOf(disc)) {
  return {back:3*size**.72+1.1*h,rise:1.3*size**.7*highOf(size)+.5*h};
}
