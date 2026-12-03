// Carbine state: draw, fire, recoil, and a staged reload with a real magazine and chamber. Pure.
import {damp} from '../core/math.js';

export const CARBINE={interval:.088,magazine:30,reserve:210,power:27,range:300,hip:.016,aimed:.0016,kick:.0125,raise:.2};
// Seconds into a reload. Tactical keeps the chambered round; empty must run the bolt.
export const RELOAD={grab:.2,out:.34,fetch:.62,in:1.08,tap:1.2,bolt:1.52,tactical:1.72,empty:2.12};
export const ROCKET={cooldown:.7,speed:84,gravity:1.2,life:6,radius:8.5,power:225};
export const STRIKE={cooldown:7,speed:105,radius:23,power:535,rounds:3};

export function createCarbine(spec=CARBINE) {
  const s={drawn:false,aiming:false,reloading:false,reload:0,rt:0,empty:false,stage:'',magazineIn:true,mag:spec.magazine,chamber:1,ammo:spec.magazine+1,reserve:spec.reserve,shots:0,hot:0,recoil:0,spread:spec.hip,cool:0,dry:false,kickImpulse:0,time:0,drawTime:0,lowered:0,bolt:0,ready:false,events:[],want:0};
  const sync=()=>{s.ammo=s.mag+s.chamber;};
  const say=e=>s.events.push(e);
  function cancel() {
    if (!s.reloading) return;
    s.reloading=false;s.reload=0;s.rt=0;s.stage='';
    say('cancel');
  }
  function start() {
    if (s.reloading || s.reserve<=0 && s.magazineIn || s.mag>=spec.magazine && s.magazineIn) return false;
    if (s.reserve<=0) return false;
    s.reloading=true;s.empty=s.chamber===0;
    // A magazine already dropped in an interrupted reload is not dropped twice.
    s.rt=s.magazineIn?0:RELOAD.fetch-.06;s.reload=0;s.stage=s.magazineIn?'start':'fetch';
    say('reload');
    return true;
  }
  function advance(dt,speed) {
    const before=s.rt,past=t=>before<t && s.rt>=t;
    s.rt+=dt*speed;
    if (past(RELOAD.out) && s.magazineIn) {s.reserve+=s.mag;s.mag=0;s.magazineIn=false;s.stage='out';say('magOut');sync();}
    if (past(RELOAD.fetch)) {s.stage='fetch';say('fetch');}
    if (past(RELOAD.in)) {const n=Math.min(spec.magazine,s.reserve);s.mag=n;s.reserve-=n;s.magazineIn=true;s.stage='in';say('magIn');sync();}
    if (past(RELOAD.tap)) say('tap');
    if (s.empty && past(RELOAD.bolt)) {if (s.mag>0) {s.mag--;s.chamber=1;}s.stage='bolt';say('bolt');sync();}
    const end=s.empty?RELOAD.empty:RELOAD.tactical;
    s.reload=Math.min(1,s.rt/end);
    if (s.rt>=end) {s.reloading=false;s.reload=0;s.rt=0;s.stage='';say('ready');}
  }
  return {
    state:s,spec,cancel,
    toggle() {s.drawn=!s.drawn;s.drawTime=0;say(s.drawn?'draw':'holster');if (!s.drawn) {cancel();s.aiming=false;}},
    holster() {if (s.drawn) say('holster');s.drawn=false;cancel();s.aiming=false;s.hot=0;},
    resupply() {const had=s.reserve;s.reserve=spec.reserve;return had<spec.reserve;},
    /** Returns the number of rounds fired this step (0 or 1). input: {fire, firePressed, aim, reload, sprint} */
    update(dt,input,{blocked=false,moving=0,sprinting=false}={}) {
      s.events.length=0;
      s.time+=dt;s.drawTime+=dt;
      s.cool=Math.max(0,s.cool-dt);s.hot=Math.max(0,s.hot-dt);
      s.recoil=damp(s.recoil,0,11,dt);
      s.bolt=damp(s.bolt,s.chamber===0 && s.magazineIn && !s.reloading?1:0,s.chamber===0?40:26,dt);
      s.dry=false;s.kickImpulse=0;
      // Sprinting lowers the rifle; it takes a moment to come back up.
      s.lowered=sprinting?Math.min(1,s.lowered+dt*7):Math.max(0,s.lowered-dt/spec.raise);
      s.aiming=s.drawn && !!input.aim && !s.reloading && s.lowered<.6;
      const base=s.aiming?spec.aimed:spec.hip;
      s.spread=damp(s.spread,base*(1+moving*(s.aiming?1:.9)),9,dt);
      s.ready=s.drawn && s.drawTime>.28 && s.lowered<.25;
      if (!s.drawn) return 0;
      if (input.reload) start();
      if (s.reloading) {
        // Break off: to shoot what is chambered, or to run before the magazine is out.
        if (input.firePressed && s.chamber>0 && s.stage!=='out' && s.rt<RELOAD.in || sprinting && s.rt<RELOAD.out) cancel();
        else {advance(dt,sprinting?.8:1);return 0;}
      }
      if (s.want>0) {s.want-=dt;if (s.want<=0) start();}
      if (input.fire && s.cool===0 && !blocked && s.ready) {
        if (s.chamber===0) {
          if (input.firePressed) {s.dry=true;if (s.reserve>0) s.want=.28;}
          return 0;
        }
        s.chamber=0;
        if (s.magazineIn && s.mag>0) {s.mag--;s.chamber=1;}
        sync();
        s.shots++;s.cool=spec.interval;s.hot=1.1;
        s.recoil=Math.min(1,s.recoil+.42);
        s.spread=Math.min(spec.hip*2.2,s.spread+(s.aiming?.0011:.0035));
        s.kickImpulse=s.aiming?.95:1.35;
        if (s.chamber===0) {say('lock');s.want=.45;}
        return 1;
      }
      return 0;
    },
  };
}

/** Damage fraction at a distance from a blast centre: full in the core, zero at the edge. */
export const blastFalloff=(d,radius)=>d>=radius?0:Math.min(1,1.25*(1-d/radius));
