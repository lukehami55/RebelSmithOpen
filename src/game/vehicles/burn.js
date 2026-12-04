// How a hurt vehicle goes: thin smoke, thick smoke, engine fire that spreads, the fuel going up,
// a burning wreck, and a column that stays. Shared by the player's vehicle and traffic.
import {clamp,smoothstep} from '../core/math.js';
import {rng} from '../../core/rng.js';
import {PARTS,packWear} from './wear.js';

const BURN=34,COLUMN=110;

export function createBurner({effects,events}) {
  const R=rng(3131),r=(a,b)=>a+R()*(b-a);
  return {
    state:()=>({lit:0,fuse:0,after:0,soot:0,wisp:0,key:Symbol('fire'),heard:0}),
    reset(f) {f.lit=0;f.fuse=0;f.after=0;f.soot=0;},
    /** Set alight: the fuel follows in t seconds. */
    ignite(f,t=r(5,9)) {if (!f.lit) {f.lit=.001;f.fuse=t;}},
    get burning() {return BURN;},
    /** One frame. b: pose, hp, engine point, size. True when the fuel goes. */
    tick(f,dt,b) {
      if (f.after>0) { // a wreck: it chars from where it burns longest, slowly, to bare rusting steel
        f.after+=dt;
        f.soot=packWear(.5+.5*smoothstep(0,BURN*1.1,f.after),f.parts ?? 0);
        const k=1-smoothstep(BURN*.35,BURN,f.after),column=1-smoothstep(BURN*.8,COLUMN,f.after);
        if (k>.02) {
          effects.blaze(f.key,{x:b.x,y:b.y-.1,z:b.z,fx:b.fx,fz:b.fz,length:b.length*.72,width:b.width*.7,height:b.height*.5,k,vx:b.vx,vz:b.vz},dt);
          f.heard-=dt;
          if (f.heard<0) {f.heard=1.1;events.emit('crackle',{x:b.x,y:b.y,z:b.z,k});}
        }
        if (column>.02) effects.column(f.key,{x:b.x,y:b.y+.7,z:b.z,size:1.5+1.1*k,k:column},dt);
        return false;
      }
      if (b.wrecked) return false;
      if (b.hp<=0) this.ignite(f,r(1.6,5));
      else if (b.hp<16 && !f.lit) {f.slow=(f.slow ?? 0)+dt;if (f.slow>4) {f.slow=0;if (R()<.5) this.ignite(f,r(7,11));}}
      if (b.hp<58) { // smoke from the bonnet: grey steam first, then black
        const d=clamp(1-b.hp/58,0,1);
        f.wisp+=dt;
        const every=.16-.09*d;
        while (f.wisp>every) {
          f.wisp-=every;
          const g=.34-.28*d;
          effects.smoke({x:b.ex+r(-.2,.2),y:b.ey,z:b.ez+r(-.2,.2),vx:b.vx*.5+r(-.2,.2),vy:r(.8,1.5),vz:b.vz*.5+r(-.2,.2),size:.25+.2*d,sizeEnd:1.1+1.5*d,r:g,g:g,b:g+.01,alpha:.14+.36*d,life:1.1+1.4*d,drag:1.1,lift:.45,spin:r(-.7,.7)});
        }
      }
      if (f.lit) {
        f.lit=Math.min(1,f.lit+dt/Math.max(1,f.fuse));
        f.soot=smoothstep(.1,1,f.lit)*.45;
        const k=f.lit;
        effects.blaze(f.key,{x:b.ex+(b.x-b.ex)*k*.35,y:b.ey-.15,z:b.ez+(b.z-b.ez)*k*.35,fx:b.fx,fz:b.fz,length:.7+b.length*.45*k,width:b.width*(.35+.35*k),height:.25,k:.35+.65*k,vx:b.vx,vz:b.vz},dt);
        f.heard-=dt;
        if (f.heard<0) {f.heard=.9;events.emit('crackle',{x:b.ex,y:b.ey,z:b.ez,k:.4+.5*k});}
        if (f.lit>=1) return true;
      }
      return false;
    },
    /** The fuel: fireball, panels, wheels, glass. */
    blow(f,b) {
      let parts=0;
      for (const [part,p] of [['bonnet',.75],['boot',.35],['leftFront',.3],['rightFront',.3],['leftRear',.2],['rightRear',.2],['screen',.65]]) if (R()<p) parts|=PARTS[part];
      f.parts=parts;b.parts=parts;
      f.lit=0;f.after=.001;f.soot=packWear(.5,parts);f.heard=.3;
      effects.explosion(b.x,b.y+.4,b.z,clamp(b.length,4,7),{kind:'fuel',vx:b.vx ?? 0,vz:b.vz ?? 0});
      effects.wreckage(b.x,b.y+.5,b.z,b);
    },
  };
}
