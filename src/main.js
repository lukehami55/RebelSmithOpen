// Boot: renderer, sky, kits, world, game and menus.
import * as THREE from 'three';
import {computeWorldOrigin,toGeo,toWorld,withinUsCoverage} from './data/geography.js';
import {createSky,DEFAULT_HOUR} from './render/sky.js';
import {createSun} from './render/sun.js';
import {loadGroundTextures} from './render/textures.js';
import {createGroundMaterials} from './render/ground-materials.js';
import {createWaterMaterial} from './render/water.js';
import {createWaterMirror} from './render/water-mirror.js';
import {createWaterMaterials,createWaterPrototypes} from './gen/water/prototypes.js';
import {createView} from './render/view.js';
import {Instancer} from './render/instancer.js';
import {createProps} from './render/props.js';
import {createBuildingMaterials} from './gen/buildings/materials.js';
import {createBuildingKinds} from './gen/buildings/prototypes.js';
import {createRecreationMaterials} from './gen/recreation/materials.js';
import {createRecreationPrototypes,pieceFactories} from './gen/recreation/pieces.js';
import {createYardPrototypes} from './gen/yards/pieces.js';
import {createRooftopPrototypes} from './gen/rooftop/pieces.js';
import {createIndustryPrototypes} from './gen/industry/pieces.js';
import {createRuralPrototypes} from './gen/rural/pieces.js';
import {createStreetscapePrototypes} from './gen/streetscape/pieces.js';
import {createRailKinds,createRailMaterials} from './gen/rails/materials.js';
import {createVegetationPrototypes} from './gen/vegetation/prototypes.js';
import {VegetationLod} from './gen/vegetation/lod.js';
import {createGrass} from './gen/vegetation/grass.js';
import {env} from './render/environment.js';
import {createLamps} from './render/lamps.js';
import {createWaterLife} from './game/water/life.js';
import {createWildlife} from './game/wildlife/index.js';
import {World} from './world/world.js';
import {Horizon} from './world/horizon.js';
import {createGame} from './game/index.js';
import {createShell} from './ui/shell.js';
import {createBuildScene} from './ui/build-scene.js';
import {loadSettings,saveSetting,SETTINGS,TIERS} from './settings.js';

const base=import.meta.env.BASE_URL,params=new URLSearchParams(location.search),qa=params.has('qa');
const settings=loadSettings(params),tier=TIERS[settings.quality];
const canvas=document.getElementById('scene');
const view=createView(canvas,settings,tier);
const {renderer,scene,camera}=view,time={value:0};

const model=createBuildScene();
let origin=null,place=null,state='start',startedAt=0,last=0,game=null,opened=0;
const shell=createShell({
  settings:SETTINGS.map(s=>({...s,get:()=>settings[s.key]})),
  controls:[],
  onOpen:open,
  onResume:resume,
  onSetting(key,value) {
    settings[key]=value;
    saveSetting(key,value);
    view.apply(key,value);
    if (key==='hour') {hourTo=null;setHour(value);}
    if (key==='sound' && game) {if (game.audio.muted!==(value==='off')) game.audio.toggleMute();}
  },
});
shell.start();

const sky=await createSky(renderer,scene,{url:`${base}assets/sky/daylight.hdr`});
const sun=createSun(scene,sky.light.direction,tier.shadows);
const ground=createGroundMaterials(await loadGroundTextures(renderer,`${base}assets/ground/`));
const reflects=settings.quality==='high';
const materials={...createRailMaterials(),water:createWaterMaterial(time,{mirror:reflects}),...createWaterMaterials(time,{mirror:reflects}),...createBuildingMaterials({uniforms:{uNight:env.uNight}}),...createRecreationMaterials({uniforms:{uTime:time,uNight:env.uNight}})};
const props=createProps(),pieces=pieceFactories();
const plants=new VegetationLod({scene,prototypes:await createVegetationPrototypes({renderer,quality:settings.quality,base:`${base}assets/vegetation/`})});
plants.setHorizon(tier.radius-150,tier.radius-10);
plants.setFarLimit(2300,2900);
// Foliage is lit by the same sky probe as everything else.
plants.measureSky=function() {
  this.environment=scene.environment;this.intensity=scene.environmentIntensity;
  [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]].forEach((n,i)=>sky.probe.sh.getIrradianceAt(new THREE.Vector3(...n),this.prototypes.uniforms.uSky.value[i]).multiplyScalar(sky.probe.intensity));
};
// --- the hour ----------------------------------------------------------------
const minAmbient=plants.prototypes.uniforms.uMinAmbient.value.clone();
let hourAt=0,hourTo=null;
function setHour(hour) {
  sky.setHour(hour,origin?.centerLat ?? 40);
  sun.set(sky.light.direction,sky.light.colour,sky.light.intensity);
  view.light(sky);
  plants.setSun(sky.light.direction);
  plants.prototypes.uniforms.uMinAmbient.value.copy(minAmbient).multiplyScalar(1-sky.night*.9);
  plants.measureSky();
  settings.hour=sky.hour;
}
setHour(Number(params.get('hour')) || settings.hour || DEFAULT_HOUR);
const HOURS=[['Morning',DEFAULT_HOUR],['Midday',13],['Golden hour',19],['Dusk',20.15],['Night',22.5]];
/** The next named time of day, reached over a couple of seconds. */
function nextHour() {
  const at=hourTo ?? sky.hour,next=HOURS.find(([,h])=>h>at+.05) ?? HOURS[0];
  hourTo=next[1];
  shell.toast(next[0]);
}
function turnHour(dt,now) {
  if (hourTo===null) return;
  let d=hourTo-sky.hour;
  if (d<-.01) d+=24;
  if (d<.02) {setHour(hourTo);saveSetting('hour',hourTo);hourTo=null;return;}
  hourAt+=dt;
  if (hourAt<.05) return;
  setHour(sky.hour+Math.min(d,Math.max(.03,d*hourAt*2.2)));
  hourAt=0;
}
addEventListener('keydown',event=>{if (event.code==='KeyT' && state==='play' && !event.repeat && !/INPUT|SELECT/.test(event.target.tagName)) nextHour();});
const parked=new Map();
const instancer=new Instancer(scene,{...props.kinds,...createBuildingKinds(materials),...createRecreationPrototypes(pieces),...createYardPrototypes(pieces),...createRooftopPrototypes(pieces),...createIndustryPrototypes(pieces),...createRuralPrototypes(pieces),...createStreetscapePrototypes(pieces),...createRailKinds(),...createWaterPrototypes(time)},{
  'car.parked':{
    add(key,packet) {if (!parked.has(key)) parked.set(key,[]);parked.get(key).push(game.fleet.addPacket(packet));},
    remove(key) {for (const group of parked.get(key) ?? []) game.fleet.removePacket(group);parked.delete(key);},
  },
  'veg:':plants.external(),
});
const world=new World({scene,renderer,ground,materials,instancer,radius:Number(params.get('radius')) || tier.radius});
const horizon=new Horizon({scene,world,ground,water:materials.water,trees:plants});
const lamps=createLamps({scene,instancer,world});
const grass=createGrass({quality:settings.quality,world:{
  heightAt:(x,z)=>world.groundAt(x,z)?.y ?? 0,
  tintAt:(x,z)=>{const c=world.coverAt(x,z);return c?[...c.tint,c.class]:[.1,.14,.05,0];},
  clearanceAt:(x,z)=>world.groundAt(x,z)?.surface==='ground'?1:0,
}});
scene.add(grass.object);
world.onTile((kind,tile)=>{if (camera.position.x>tile.bounds[0]-80 && camera.position.x<tile.bounds[2]+80 && camera.position.z>tile.bounds[1]-80 && camera.position.z<tile.bounds[3]+80) grass.invalidate();});
game=createGame({scene,camera,renderer,world,dom:canvas,options:{quality:settings.quality,container:document.getElementById('hud'),assetBase:`${base}assets/game/`,fov:settings.fov,
  units:'imperial',onPause:pause}});
shell.setControls([...game.controls.map(([action,controller,keyboard])=>({action,controller,keyboard})),{action:'Time of day',controller:'',keyboard:'T'}]);
if (settings.sound==='off' && !game.audio.muted) game.audio.toggleMute();
const mirror=reflects?createWaterMirror({renderer,scene,camera,world,skip:()=>[grass.object]}):null;
const life=createWaterLife({scene,world,camera,assets:game.assets,fx:game.waterFx,time});
if (game.haze) game.haze.pass=view.addEffect(game.haze.effect);
const wildlife=createWildlife({scene,world,env,quality:settings.quality});
world.plants=plants;
let modelsReady=false;
game.ready.then(()=>{modelsReady=true;},error=>{console.error(error);modelsReady=true;});

function open(next) {
  place=next;
  opened++;
  origin=computeWorldOrigin(next.lat,next.lon,next.name);
  setHour(sky.hour);
  state='loading';
  warmed=null;
  startedAt=performance.now();
  game.setPaused(true);
  shell.loading(next);
  model.clear();
  life.reset();
  plants.resetFelled();
  document.title=`${next.name} | RebelSmith OpenWorld`;
  world.open(origin);
  horizon.open();
  const url=new URL(location.href);
  url.searchParams.set('at',`${next.lat.toFixed(5)},${next.lon.toFixed(5)}`);
  if (next.name) url.searchParams.set('name',next.name);
  history.replaceState(null,'',url);
}

function startPoint() {
  let best=null;
  for (const lane of world.network.lanes) {
    if (lane.from || lane.minor || lane.points.length<2) continue;
    const i=Math.floor((lane.points.length-1)/2),a=lane.points[i],b=lane.points[i+1],d=Math.hypot(a[0],a[2])+(lane.rank>=8?120:0);
    if (Number.isFinite(a[1]) && (!best || d<best.d)) best={d,x:(a[0]+b[0])/2,z:(a[2]+b[2])/2,yaw:Math.atan2(b[0]-a[0],b[2]-a[2])};
  }
  return best ?? {x:0,z:0,yaw:0};
}

function play() {
  model.clear();
  const p=startPoint();
  game.spawn(p.x,p.z,p.yaw);
  resume();
}
function resume() {
  state='play';
  shell.hide();
  game.setPaused(false);
  canvas.focus({preventScroll:true});
}
function pause() {
  if (state!=='play') return;
  state='pause';
  game.setPaused(true);
  if (document.pointerLockElement) document.exitPointerLock();
  shell.pause(place);
}
addEventListener('keydown',event=>{
  if (event.code==='Escape' && state==='pause' && !event.repeat) {event.preventDefault();event.stopPropagation();resume();}
},true);
addEventListener('blur',()=>{if (!qa) pause();});

// --- loading -----------------------------------------------------------------
// Shaders compile in the background while the place is built, then once more when all of it stands.
let warming=null,warmedAt=0,warmed=null;
function warm(now) {
  if (warming || now-warmedAt<2500 || world.tiles.size<3) return;
  warmedAt=now;
  warming=view.warm().catch(error=>console.warn('compile',error)).finally(()=>{warming=null;});
}
function updateLoading(now) {
  warm(now);
  const need=world.needed(0,0),done=[...need].filter(k=>world.tiles.has(k)).length;
  const far=horizon.needed(0,0,2400),farDone=[...far].filter(k=>horizon.patches.has(k) || (horizon.failed.get(k) ?? 0)>2).length;
  const elapsed=(now-startedAt)/1000;
  const stuck=[...need].filter(k=>(world.failed.get(k)?.count ?? 0)>3).length;
  shell.progress({fraction:(done/need.size)*.75+(far.size?farDone/far.size:0)*.2+(modelsReady?.05:0),
    ground:{text:`${done} of ${need.size} tiles`,done:done>=need.size,busy:done<need.size},distance:{text:`${farDone} of ${far.size}`,done:farDone>=far.size,busy:farDone>0},
    models:{text:modelsReady?'Ready':'Loading',done:modelsReady,busy:!modelsReady},
    note:stuck>need.size*.6?'The survey services are not answering for this place. Try again shortly or choose another.':elapsed>25?'Survey services are slow right now. Still building.':''});
  const complete=done+stuck>=need.size && farDone>=far.size,enough=elapsed>70 && done>=need.size*.6;
  if (modelsReady && world.tiles.size && (complete || enough) && stuck<need.size*.6 && !world.queue.length && !horizon.queue.length && !instancer.dirty.size) {
    if (!warmed) warmed={at:now,done:false,key:opened,job:Promise.resolve(warming).then(()=>view.warm()).catch(()=>{}).then(()=>{if (warmed) warmed.done=true;})};
    // A driver that never reports must not keep the player waiting.
    if (warmed.done || now-warmed.at>25000) {warmed=null;play();}
  }
}

// --- frame -------------------------------------------------------------------
const forward=new THREE.Vector3(),focus=new THREE.Vector3(),free={on:false,x:0,y:120,z:0,yaw:0,pitch:-.3};
let vx=0,vz=0,px=0,pz=0,frameTime=0;
function step(now) {
  const dt=Math.min(.1,Math.max(.001,(now-last)/1000));
  last=now;
  frameTime=dt;
  time.value=window.freezeTime ?? now/1000;
  env.uTime.value=time.value;
  turnHour(dt,now);
  props.clock.value=time.value;
  if (state==='loading') updateLoading(now);
  if (state==='play' || state==='pause') game.update(dt,time.value);
  if (free.on) {
    camera.position.set(free.x,free.y,free.z);
    camera.rotation.set(free.pitch,free.yaw,0,'YXZ');
    camera.updateMatrixWorld();
    game.fleet.update(camera,0,time.value);
  }
  const at=free.on?free:state==='loading'?{x:0,y:0,z:0}:game.focus;
  if (state!=='start') {
    vx+=((at.x-px)/dt-vx)*Math.min(1,dt*2);vz+=((at.z-pz)/dt-vz)*Math.min(1,dt*2);
    px=at.x;pz=at.z;
    if (Math.hypot(vx,vz)>200) vx=vz=0;
    world.eye=camera.position;
    world.update(at.x,at.z,vx,vz);
    horizon.update(at.x,at.z,vx,vz);
    instancer.update(camera);
  }
  if (state==='loading' && !free.on) model.draw(renderer,world,dt,shell.inset);
  if (state==='play' || state==='pause' || free.on) draw();
}
function draw() {
  camera.getWorldDirection(forward);
  forward.y=0;
  forward.normalize();
  focus.copy(camera.position);
  const g=world.groundAt(focus.x,focus.z);
  if (g) focus.y=g.y+Math.min(30,Math.max(0,camera.position.y-g.y));
  sun.update(focus,forward,world.castersDirty || instancer.changed);
  world.castersDirty=instancer.changed=false;
  sky.dome.position.copy(camera.position);
  life.update(frameTime);
  lamps.update(camera,frameTime);
  plants.update(camera,time.value);
  grass.update(camera,time.value);
  wildlife.update(frameTime,time.value,camera,game.events);
  // Shadow maps exist once the first frame has drawn them.
  if (sun.cascades.every(c=>c.light.shadow.map)) mirror?.update();
  view.render();
}
function frame(now) {
  requestAnimationFrame(frame);
  step(now);
}
requestAnimationFrame(frame);

const at=params.get('at')?.split(',').map(Number);
if (at?.length===2 && withinUsCoverage(...at)) open({name:params.get('name') || `${at[0].toFixed(4)}, ${at[1].toFixed(4)}`,lat:at[0],lon:at[1]});

if (qa) window.rebel={wildlife,life,world,horizon,plants,grass,scene,camera,renderer,sun,sky,THREE,game,instancer,free,view,
  draw,setHour,
  begin() {free.on=true;free.y=200;document.getElementById('hud').hidden=true;},
  release() {free.on=false;document.getElementById('hud').hidden=false;},
  look(from,to,h,th) {
    const [x,z]=toWorld(from[0],from[1],origin),[u,v]=toWorld(to[0],to[1],origin);
    const a=world.groundAt(x,z)?.y ?? 0,b=world.groundAt(u,v)?.y ?? a;
    Object.assign(free,{on:true,x,z,y:a+h,yaw:Math.atan2(x-u,z-v),pitch:Math.atan2(b+th-a-h,Math.hypot(u-x,v-z))});
  },
  go(x,z,agl,headingDeg,pitchDeg) {Object.assign(free,{on:true,x,z,y:(world.groundAt(x,z)?.y ?? 0)+agl,yaw:-headingDeg*Math.PI/180,pitch:pitchDeg*Math.PI/180});},
  poses() {
    const lanes=world.network.lanes.filter(l=>!l.minor && !l.from && l.points.length>1).map(l=>{
      const i=Math.floor((l.points.length-1)/2),a=l.points[i],b=l.points[i+1];
      return {l,x:(a[0]+b[0])/2,z:(a[2]+b[2])/2,h:Math.atan2(b[0]-a[0],-(b[2]-a[2]))*180/Math.PI,d:Math.hypot(a[0],a[2])};
    }).sort((a,b)=>a.d-b.d);
    const near=lanes.find(l=>/residential|living|unclassified/.test(l.l.cls)) ?? lanes[0],big=lanes.find(l=>/secondary|primary|tertiary|trunk/.test(l.l.cls));
    const pose=(p,agl=1.7)=>p && [p.x,p.z,agl,p.h,-3];
    return Object.fromEntries([['street',pose(near)],['avenue',pose(big,2.2)],['above',near && [near.x,near.z,60,near.h,-60]]].filter(([,v])=>v));
  },
  geo:(x,z)=>toGeo(x,z,origin),
  get state() {return state;},
  settled:()=>state==='play',
  stats:()=>({...world.stats(),latency:world.latency,props:instancer.stats(),patches:horizon.patches.size,patchFails:horizon.failed.size,patchError:horizon.lastError,
    calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,ms:Math.round(performance.now()-startedAt),opened}),
};
