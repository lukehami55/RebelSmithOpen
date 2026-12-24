// The spans that hang between two poles, one list for whoever draws them, flies into them or cuts them down: each conductor as
// [across, up, radius] in metres from where the instance is set, and how far it sags at mid-span.
const BARE=.014;
export const SPANS={
  // Three phases on the insulators of a crossarm (distribution.js conductors).
  wire:{at:[[-1.1,0,BARE],[-.45,0,BARE],[1.1,0,BARE]],sag:.75},
  // One phase on the pole's own top.
  'wire.one':{at:[[0,0,BARE]],sag:.75},
  // Below on every pole: the twisted house supply, then cable television and telephone, thicker and slacker.
  'wire.low':{at:[[0,0,.017],[.05,-1.02,.021],[-.04,-1.36,.031]],sag:.6},
};
/** Point t (0..1) of conductor `c` of a span at x,y,z that runs `length` along yaw and rises `rise`. */
export function onSpan([across,up],sag,x,y,z,yaw,rise,length,t) {
  const ux=Math.sin(yaw),uz=Math.cos(yaw);
  return [x+uz*across+ux*length*t,y+up+rise*t-sag*4*t*(1-t),z-ux*across+uz*length*t];
}
