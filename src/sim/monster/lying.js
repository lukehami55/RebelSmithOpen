// How near a place is to the monster's body as it really is: what the strip it was foretold to fall on cannot say, for it turns as it goes
// over, slides, and its arms and its tail lie where they will. volumes: [{ax,ay,az,bx,by,bz,r}] (creature.volumes()). Pure.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

/** Metres a place must keep off it (its plates stand out over its volumes, and the blades need room), and a way past it: aside and above. */
export const OFF=18,PAST=12;

/** Metres from a place to the nearest of its body; less than nothing: inside it. */
export function roomTo(volumes,{x,y,z}) {
  let least=Infinity;
  for (const v of volumes) {
    const ux=v.bx-v.ax,uy=v.by-v.ay,uz=v.bz-v.az,k=clamp(((x-v.ax)*ux+(y-v.ay)*uy+(z-v.az)*uz)/(ux*ux+uy*uy+uz*uz || 1),0,1);
    least=Math.min(least,Math.hypot(x-v.ax-ux*k,y-v.ay-uy*k,z-v.az-uz*k)-v.r);
  }
  return least;
}
/** The least height to fly at over it: (x,z) => metres, -Infinity where it does not lie. */
export const overIt=(volumes,past=PAST)=>(x,z)=>{
  let high=-Infinity;
  for (const v of volumes) {
    const ux=v.bx-v.ax,uz=v.bz-v.az,k=clamp(((x-v.ax)*ux+(z-v.az)*uz)/(ux*ux+uz*uz || 1),0,1);
    if (Math.hypot(x-v.ax-ux*k,z-v.az-uz*k)<v.r+past) high=Math.max(high,Math.max(v.ay,v.by)+v.r+past);
  }
  return high;
};
