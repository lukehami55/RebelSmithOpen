// Dust that a blast leaves on the cars about it: raised out of the ground and the walls, carried a few radii out, and down on
// roofs and bonnets within seconds. It stays until the car is mended or its place is made anew; the player's car loses it to
// the wind and to rain.
import {dustOf,withDust} from './wear.js';
const STEP=.55,TIME=3.2; // a parked cell is staged anew at each step, so there are only a few

/** How thick it lies `d` metres from a blast of `radius`; wet and snow-covered ground gives little. */
export const dustAt=(d,radius,{wet=0,snow=0}={})=>{const u=d/(radius*2.4);return u>=1?0:.95*(1-u)**1.15*(1-.85*Math.min(1,wet))*(1-.7*Math.min(1,snow));};

/** cars(x,z,r,visit): every fleet entry about a place. fleet.dusted(entry): its cell is drawn anew. */
export function createCarDust({cars,own=()=>[],fleet,weather=()=>({}),water=()=>null}) {
  const falling=new Map();
  let next=0;
  return {
    get falling() {return falling.size;},
    blast(x,y,z,radius) {
      if (water(x,z)) return;
      const now=weather(),reach=radius*2.4,add=(key,car,get,set)=>{
        const k=dustAt(Math.hypot(car.x-x,(car.y ?? y)-y,car.z-z),radius,now);
        if (k<.04) return;
        const from=get(),old=falling.get(key),to=Math.max(old?.to ?? 0,from)+k*(1-Math.max(old?.to ?? 0,from));
        falling.set(key,{from,to,t:0,set});
      };
      cars(x,z,reach,car=>add(car,car,()=>dustOf(car.wear[3]),k=>{car.wear[3]=withDust(car.wear[3],k);fleet.dusted(car);}));
      for (const v of own()) add(v,v.state ?? v,()=>v.dust,k=>{v.dust=k;});
    },
    update(dt) {
      if (!falling.size || (next-=dt)>0) return;
      next=STEP;
      for (const [key,f] of falling) {
        f.t+=STEP;
        const u=Math.min(1,f.t/TIME);
        f.set(f.from+(f.to-f.from)*u*(2-u));
        if (u===1) falling.delete(key);
      }
    },
    clear() {falling.clear();},
  };
}
