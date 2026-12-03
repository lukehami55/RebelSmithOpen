// How fire behaves: how strong a thing burns over its fuel, how much heat reaches what stands near it, when that
// lights, and what puts it out. Pure, seconds and metres.

/** Strength 0..1 of a fire t seconds old with `fuel` seconds in it. It takes, burns, and dies down. */
export function strength(t,fuel) {
  if (t<=0 || t>=fuel) return 0;
  const grow=Math.min(9,Math.max(1.6,fuel*.18)),fade=Math.max(3,fuel*.34),a=Math.min(1,t/grow),b=Math.min(1,(fuel-t)/fade);
  return a*a*(3-2*a)*Math.min(1,.12+.88*b);
}

/**
 * Heat a second from one fire to a place. fire {x,y,z,size,k}, to {x,y,z,r}, wind {x,z} in m/s.
 * Flames lean and heat rises: downwind and above is far hotter than upwind and below.
 */
export function heatOn(fire,to,wind={x:0,z:0}) {
  const dx=to.x-fire.x,dz=to.z-fire.z,dy=(to.y ?? 0)-fire.y,flat=Math.hypot(dx,dz),gap=Math.max(0,flat-fire.size*.5-(to.r ?? 0)),reach=1.1+fire.size*1.15;
  if (gap>reach) return 0;
  const w=Math.hypot(wind.x,wind.z),along=flat>.01?(dx*wind.x+dz*wind.z)/flat:0,lean=1+Math.max(-.65,along*.28)*Math.min(1,w),up=dy>0?Math.max(.15,1.15-dy/(3+fire.size*2)):Math.max(.12,1+dy/(2.5+fire.size));
  const f=1-gap/reach;
  return Math.max(0,fire.k*f*f*lean*up*Math.min(1.6,.45+fire.size*.28));
}

/** Seconds of heat a matter takes before it lights; Infinity for what never does. `wet` 0..1. */
export const kindling=(burn,wet=0)=>burn>0?(1.2+5.5*(1-burn))*(1+wet*6):Infinity;

/** Fuel (s) in a thing of this matter and size (m). Bounded: nothing burns for ever. */
export const fuelOf=(perMetre,size)=>Math.max(7,Math.min(150,perMetre*Math.pow(Math.max(.2,size),.75)));

/** Heat soaks in and leaks away: one step. */
export const soak=(heat,gain,dt)=>Math.max(0,heat+gain*dt-heat*.06*dt);
