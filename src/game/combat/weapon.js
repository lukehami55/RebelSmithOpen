// Carbine state: draw, fire, recoil, reload. Pure.
import {damp} from '../core/math.js';

export const CARBINE={interval:.105,magazine:30,reload:2,power:27,range:300,hip:.016,aimed:.0016,kick:.0125};
export const ROCKET={cooldown:.7,speed:84,gravity:1.2,life:6,radius:8.5,power:225};
export const STRIKE={cooldown:7,speed:105,radius:23,power:535,rounds:3};

export function createCarbine(spec=CARBINE) {
  const s={drawn:false,aiming:false,reloading:false,reload:0,ammo:spec.magazine,shots:0,hot:0,recoil:0,spread:spec.hip,cool:0,dry:false,kickImpulse:0,time:0,drawTime:0};
  return {
    state:s,spec,
    toggle() {s.drawn=!s.drawn;s.drawTime=0;if (!s.drawn) {s.reloading=false;s.aiming=false;}},
    holster() {s.drawn=false;s.reloading=false;s.aiming=false;s.hot=0;},
    /** Returns the number of rounds fired this step (0 or 1). */
    update(dt,input,{blocked=false,moving=0}={}) {
      s.time+=dt;s.drawTime+=dt;
      s.cool=Math.max(0,s.cool-dt);s.hot=Math.max(0,s.hot-dt);
      s.recoil=damp(s.recoil,0,11,dt);
      s.dry=false;s.kickImpulse=0;
      s.aiming=s.drawn && !!input.aim;
      const base=s.aiming?spec.aimed:spec.hip;
      s.spread=damp(s.spread,base*(1+moving*(s.aiming?1:.9)),9,dt);
      if (!s.drawn) return 0;
      if (input.reload && !s.reloading && s.ammo<spec.magazine) {s.reloading=true;s.reload=0;}
      if (s.reloading) {
        s.reload+=dt/spec.reload;
        if (s.reload>=1) {s.reloading=false;s.reload=0;s.ammo=spec.magazine;}
        return 0;
      }
      if (input.fire && s.cool===0 && !blocked && s.drawTime>.28) {
        if (s.ammo<=0) {
          if (input.firePressed) s.dry=true;
          s.reloading=true;s.reload=0;
          return 0;
        }
        s.ammo--;s.shots++;s.cool=spec.interval;s.hot=1.1;
        s.recoil=Math.min(1,s.recoil+.42);
        s.spread=Math.min(spec.hip*2.2,s.spread+(s.aiming?.0011:.0035));
        s.kickImpulse=s.aiming?.95:1.35;
        return 1;
      }
      return 0;
    },
  };
}

/** Damage fraction at a distance from a blast centre: full in the core, zero at the edge. */
export const blastFalloff=(d,radius)=>d>=radius?0:Math.min(1,1.25*(1-d/radius));
