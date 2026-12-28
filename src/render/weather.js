// The weather over the place: one state for the sky, the air, the ground, the cars, the trees and the ear, moved toward what the player
// picked (weather-kinds.js) over some seconds. Its shaders are linked with the place; what it changes are numbers. In settled dry
// weather nothing here is done at all.
import * as THREE from 'three';
import {env} from './environment.js';
import {carried} from './light-field.js';
import {createFall} from './rain.js';
import {createLightning} from './lightning.js';
import {shelteredAt} from './season-shelter.js';
import {lie,updateWetness} from './season.js';
import {isLean} from './season-variants.js';
import {GOALS,snowShare,staysAt,thunders} from './weather-kinds.js';
import {MIST_HIGH} from './chunks.js';

const move=(x,target,d)=>x<target?Math.min(target,x+d):Math.max(target,x-d);
/** Fog a metre at its foot: one sees some two hundred metres. */
const MIST=.0165;
/** What rain and flakes take from the view, a metre: a shower little, a snowstorm all but the next houses. */
export const hazeOf=(rain,flakes)=>.0013*rain+.0048*flakes+.0075*Math.max(0,flakes-.6)/.4;
/** The sun, the sky's own light and the haze are laid on every frame while the weather turns; the picture surfaces mirror is dear and goes in steps, seconds apart. */
const MIRROR=.42;

/** relight(mirrored): the hour laid on again. sky: turned by the caller; its fog, its lightning. movers(): cars about, for their spray. onThunder({x,z,far}). calm: less motion asked for. */
export function createWeather({scene,world,camera,relight,sky=null,view=null,plants=null,movers=null,cars=null,onThunder=null,calm=false}) {
  const state=env.weather,fall=createFall(scene),lightning=createLightning(scene);
  const hitsAt=world.groundAt?(x,z)=>world.groundAt(x,z):null;
  let lastCloud=state.cloud,lastTown=env.town.value,since=9,owed=false,foot=null,base=null,awake=false,roll=0;
  const goalOf=()=>GOALS[state.mode] ?? GOALS.clear;
  const ambient=()=>scene.children.find(o=>o.isAmbientLight);
  /** What lightning does to the ground: all light but the sun's goes up together, for a few hundredths of a second. */
  function shine(flash) {
    const k=flash?.k ?? 0;
    if (!k && !base) return;
    if (!sky || !sky.probe) return;
    const light=ambient(),haze=[scene.fog?.color,light?.color,carried[0],carried[1]].filter(Boolean);
    base ??={probe:sky.probe.intensity,mirror:scene.environmentIntensity,haze:haze.map(c=>c.clone())};
    const night=sky.night ?? env.uNight.value,by=k*(.4+5.5*night),far=1+k*(.25+7*night);
    sky.probe.intensity=base.probe*(1+by);scene.environmentIntensity=base.mirror*(1+by);
    haze.forEach((c,i)=>c.copy(base.haze[i]).multiplyScalar(far));
    sky.flash?.(flash?.at ?? {x:0,y:1,z:0},k*(.16+.5*night));
    plants?.measureSky?.();
    state.flash=k;
    if (!k) base=null;
  }
  function mist(dt,instant) {
    const p=camera.position,air=env.air[0];
    if (!state.mist) {air.g=0;}
    else {
      // It lies in the hollow the player is in, and comes along over hills without a jump.
      const here=world.groundAt?.(p.x,p.z)?.y;
      if (here!==undefined) foot=foot===null || instant || Math.abs(here-foot)>90?here:foot+(here-foot)*Math.min(1,dt*.3);
      air.g=MIST*state.mist;air.b=foot ?? 0;
    }
    const deep=sky?.dome?.material.uniforms.mist?.value;
    if (deep) {roll+=dt*.011*state.wind*(state.cloud>0?1:0);deep.y=-roll;deep.z=-roll*.56;deep.x=air.g*MIST_HIGH*Math.exp(-Math.max(-.4,(p.y-air.b)/MIST_HIGH));}
    env.uMist.value=state.mist;
    // Drops and flakes ring a lamp as fog does, less so.
    env.uVeil.value.set(Math.min(1,state.mist+.2*env.uRain.value+.6*env.uFlakes.value),air.g*Math.exp(-Math.max(0,p.y-air.b)/MIST_HIGH)+state.haze);
  }
  function update(dt,instant=false) {
    const goal=goalOf(),{tempC}=env.season,night=env.uNight.value;
    // Into a town at night, or out of it: its glow on the cloud changes.
    if (night>.5 && Math.abs(env.town.value-lastTown)>.18) {lastTown=env.town.value;relight(true);}
    if (!instant && !awake && !sky?.turning) return;
    const step=instant?Infinity:dt;
    let turning=sky?.step?.(instant?1e9:dt) ?? false;
    const was=state.cloud+state.mist*3+state.haze*900+env.uSnow.value*.3;
    // Clouds build before the first drops. Water remains in hollows after the front clears.
    state.cloud=move(state.cloud,goal.cloud,step/(goal.cloud>state.cloud?4:7));
    const front=goal.fall?Math.max(0,Math.min(1,(state.cloud/goal.cloud-.25)/.75)):0;
    state.fall=move(state.fall,goal.fall*front,step/2);
    const share=snowShare(tempC),stays=staysAt(tempC);
    state.snow=state.fall>0 && !instant?move(state.snow,share,dt/5):share;
    const rain=env.uRain.value=state.fall*(1-state.snow),flakes=env.uFlakes.value=state.fall*state.snow;
    // Snow settles while it is cold enough to lie, and goes when that is over: at once in rain or a thaw, over minutes in the cold.
    const target=isLean()?0:Math.min(1,.5+state.fall*.6)*stays*(state.fall>0 && share>.4?1:0),thaw=1-stays,last=state.lying;
    if (instant) state.lying=target;
    else if (flakes>0 && target>=state.lying) state.lying=move(state.lying,target,dt*flakes*stays/26);
    else state.lying=move(state.lying,target,dt*(.004+.05*thaw+.07*rain));
    const melting=state.lying<last && thaw>.3?Math.min(1,last*2):0;
    if (state.lying!==last || instant) lie(state.lying);
    // On the roads too while it comes down; then the plows have them again.
    const fresh=flakes>0?state.lying*Math.min(1,.45+flakes*.6):0;
    env.air[1].b=instant?fresh:move(env.air[1].b,fresh,dt*(flakes>0?.05:.015+.08*thaw+.07*rain));
    const wet=Math.max(Math.min(1,rain*1.7),.75*Math.min(1,flakes*1.7)*thaw,melting);
    state.film=move(state.film,wet,step/(wet>state.film?6:35));
    // Hollows fill while it rains, in a minute or two, and stand long after.
    const stands=Math.min(1,.15+rain*.95)*(rain>0?1:0);
    state.pools=instant?.8*stands:move(state.pools,stands,dt*(stands>state.pools?rain/75:state.film>.5?.002:.012));
    updateWetness();
    state.haze=hazeOf(rain,flakes);
    state.mist=move(state.mist,goal.mist,step/8);
    state.wind=move(state.wind,goal.wind,step/5);
    env.uWind.value=state.wind;
    plants?.prototypes?.uniforms.uWind.value.set(.8,.45).multiplyScalar(state.wind);
    state.shade=move(state.shade,goal.shade,step/6);
    env.air[0].r=state.shade;
    if (state.shade || flakes>0) {env.air[1].r-=.0021*4.3*dt;env.air[1].g-=.0021*2.4*dt;}
    mist(dt,instant);
    const p=camera.position,submerged=state.fall>0 && world.waterAt?.(p.x,p.z)?.y>p.y;
    state.shelter=state.fall>0 && (submerged || shelteredAt(world,p))?1:0;
    state.localRain=rain*(1-state.shelter);state.localSnow=flakes*(1-state.shelter);
    fall.update(dt,camera,{dry:!!submerged,force:state.wind,movers,groundAt:hitsAt,cars});
    const flash=lightning.update(dt,{on:!instant && thunders(state.mode,tempC) && state.cloud>.9,camera,groundAt:world.groundAt?.bind(world),calm,air:scene.fog?.density ?? 0,onStrike:s=>onThunder?.(s)});
    // The light goes along every frame; the reflection probe is dear: its steps are bounded, and it always ends at the exact endpoint.
    const changed=turning || Math.abs(state.cloud+state.mist*3+state.haze*900+env.uSnow.value*.3-was)>1e-6;
    since+=dt;
    if (instant) {since=0;owed=false;relight(true);}
    else if (changed) {
      const mirrored=since>=MIRROR;
      if (mirrored) since=0;
      owed=!mirrored;
      if (turning || mirrored || state.cloud!==lastCloud || state.mist!==goal.mist || state.fall!==goal.fall*front) relight(mirrored);
    } else if (owed) {owed=false;since=0;relight(true);}
    lastCloud=state.cloud;
    if (flash || base) shine(flash);
    awake=changed || owed || !!sky?.turning || !!state.fall || !!state.mist || !!state.shade || !!state.lying || !!env.air[1].b || !!state.film || !!state.pools || state.cloud!==goal.cloud || state.wind!==goal.wind || thunders(state.mode,tempC) || !!base || goal.fall>0;
  }
  return {
    fall,lightning,
    /** Something of it moves: rain, a change on its way. */
    get awake() {return awake || !!sky?.turning;},
    /** '' the place's own day, or one of WEATHERS. */
    set(mode,instant=false) {state.mode=GOALS[mode]?mode:'';awake=true;if (instant) update(0,true);},
    /** The season or the place has changed under it: what falls and what lies follow. */
    stir() {awake=true;},
    /** The hour was laid on anew: what lightning had lifted is gone from the lights. */
    relit() {base=null;},
    update,
    dispose() {fall.dispose();lightning.dispose();},
  };
}
