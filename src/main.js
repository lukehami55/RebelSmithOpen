import {loadWorld,skyUnder,worldLook,worldClock,warmWorld} from './render/world-look.js';
// Boot: renderer, sky, kits, world, game and menus.
import * as THREE from 'three';
import {toGeo,toWorld,withinUsCoverage} from './data/geography.js';
import {frameOf} from './data/frame.js';
import {DEFAULT_HOUR,sunAt} from './render/sky.js';
import {phaseOf,placeSeason,season,seasonReady,setSeason,SUMMER} from './render/season.js';
import {flipForTools,goFull,isLean} from './render/season-variants.js';
import {createSun} from './render/sun.js';
import {createGroundMaterials} from './render/ground-materials.js';
import {setAnchor} from './render/anchor.js';
import {createWaterMirror} from './render/water-mirror.js';
import {createLocalSky} from './render/local-sky.js';
import {createView} from './render/view.js';
import {createWeights,drawOnce,lettersOf} from './render/warm.js';
import {otherwise} from './render/add-light.js';
import {nextFrame} from './render/send-layers.js';
import {createFirstPicture} from './render/first-picture.js';
import {prepare,prepared,prepareLoading,prepareState,prepareTick,prepareWith,framed,linkedOf,withoutUnlinked,mayDraw} from './render/prepare.js';
import {Instancer} from './render/instancer.js';
import {VegetationLod} from './gen/vegetation/lod.js';
import {createGrass} from './gen/vegetation/grass.js';
import {roadStart} from './game/core/road-start.js';
import {createWeather} from './render/weather.js';
import {weatherOf,weatherWords} from './render/weather-kinds.js';
import {env} from './render/environment.js';
import {createLamps} from './render/lamps.js';
import {createWaterLife} from './game/water/life.js';
import {createWildlife} from './game/wildlife/index.js';
import {BROKEN} from './world/world.js';
import {Horizon} from './world/horizon.js';
import {createGame} from './game/index.js';
import {parkedPackets} from './game/vehicles/parked.js';
import {createShell} from './ui/shell.js';
import {getPresets,getSeasons,setPresets} from './ui/time-control.js';
import {bearing} from './game/hud.js';
import {createGlide} from './ui/glide.js';
import {poseOf} from './ui/model.js';
import {reduced} from './ui/dom.js';
import {gapTo} from './world/scheduler.js';
import {regionAt} from './core/region.js';
import {loadSettings,saveSetting,SETTINGS,TIERS} from './settings.js';
import {crewParam,radiusParam} from './core/query.js';
import {createEarly} from './world/early.js';
import {MapWatch,mapless} from './world/map-outage.js';
import {besideStart,cameraAt,entryTiles,guessStart,lookOf,STANDIN,waitedFor} from './world/entry.js';
import {UNSEEN} from './world/sight.js';

const base=import.meta.env.BASE_URL,params=new URLSearchParams(location.search),qa=params.has('qa');
const settings=loadSettings(params),tier=TIERS[settings.quality];
const canvas=document.getElementById('scene');
const view=createView(canvas,settings,tier);
const {renderer,scene,camera}=view,time={value:0};

let origin=null,home={x:0,z:0},place=null,state='start',startedAt=0,last=0,game=null,opened=0,match=null;
const geoOf=(x,z)=>{const [lat,lon]=toGeo(x,z,origin);return {lat,lon};};
// A place picked on the launch screen is begun there (world/early.js); Launch goes on with it. Its shaders wait for Launch: linking
// them holds the page for seconds.
const early=createEarly({lay,drop:halt,frameOf});
const shell=createShell({
  settings:SETTINGS.map(s=>({...s,get:()=>settings[s.key]})),
  controls:()=>match?[
    ['Zombies','Open or close supply shop','supply','supply'],
    ['Zombies','Buy or equip in shop','purchase','purchase'],
    ['Zombies','Hold to activate a site or revive','enter','enter'],
    ['Zombies','Restart after match (host)','enter','enter'],
    ...game.controls.filter(([group,,key])=>['Everywhere','On foot'].includes(group) && !['cycle','enter','attack'].includes(key)),
  ]:game.controls,
  onOpen:go,
  onPick:next=>{if (withinUsCoverage(next.lat,next.lon)) early.pick(next);},
  onUnpick:()=>early.clear(),
  // Pointed at in the list and not picked yet: begun as well, and dropped at the next key.
  onLikely:next=>{if (!next) early.clear();else if (withinUsCoverage(next.lat,next.lon)) early.pick(next);},
  onAnyway() {anyway=true;},
  outage:()=>!match && barren(),
  onReload:reload,
  onCancel:cancel,
  inMatch:()=>!!match,
  onLeave(message) {cancel();shell.start();if (message) shell.toast(message);},
  onResume:resume,
  onTravel:travel,
  here() {
    const f=game.focus,n=game.traffic.index.nearest(f.x,f.z,38);
    return {...geoOf(f.x,f.z),heading:bearing(game.state().yaw),street:n?.lane.name ?? ''};
  },
  hour:{get:()=>hourWant ?? sky.hour,onDrag(h) {hourTo=null;hourWant=h;},onDone(h) {saveSetting('hour',h);},sun:h=>sunAt(h,origin?.centerLat ?? 40).elevation},
  weather:{get:()=>settings.weather || weatherOf(sky.name),words:()=>weatherWords(settings.weather || weatherOf(sky.name),env.season.tempC,settings.units),onPick:pickWeather},
  season:{get:()=>season(),onPick:pickSeason,pending:()=>seasonLoad!==null},
  waypoint:{get mark() {return game.waypoint.mark;},toggle:()=>game.waypoint.toggle(),clear:()=>game.waypoint.clear()},
  onSetting(key,value) {
    if (key==='kidsMode' && (match || value===settings.kidsMode)) return;
    settings[key]=value;
    saveSetting(key,value);
    if (key==='kidsMode') {
      const enabled=value==='on';
      game?.setKidsMode(enabled);
      // A fresh visit also restores damaged tiles and clears fires, wrecks and debris.
      if (enabled && state==='pause') reload();
      return;
    }
    view.apply(key,value);
    if (key==='markets' && params.has(key)) {
      // A shared link sets the initial choice. Let a later menu selection
      // survive reloading that link without changing its destination.
      const url=new URL(location.href);
      url.searchParams.delete(key);params.delete(key);
      history.replaceState(null,'',url);
    }
    if (key==='hands' && game) game.showHands(value!=='off');
    if (key==='fov' && game) game.rig.fov=value;
    game?.prefer(settings);
    if (key==='sound' && game) {if (game.audio.muted!==(value==='off')) game.audio.toggleMute();}
    if (key==='compass' && game) game.hud.northUp=value==='north';
    if (key==='units' && game) game.hud.units=value;
  },
});
/** The place opened afresh where the player is. */
function reload() {
  const {x,z}=game.focus,at=geoOf(x,z);
  const name=game.traffic.index.nearest(x,z,38)?.lane.name || `${at.lat.toFixed(4)}, ${at.lon.toFixed(4)}`;
  open(withinUsCoverage(at.lat,at.lon)?{...at,name}:place);
}
// A place asked for before the kits have loaded waits for them behind the same screen.
let ready=false,wanted=null;
function cancel() {
  wanted=null;
  if (state==='loading' && origin) halt();
  state='start';
  game?.setPaused(true);
  match?.room?.close();
  if (match) {
    game?.endZombies();
    if (previousHour!==null) {
      hourTo=hourWant=null;
      setHour(previousHour);
      previousHour=null;
    }
    match=null;
    if (document.pointerLockElement) document.exitPointerLock();
    document.title='RebelSmith OpenWorld';
  }
}
function covered(next) {
  if (withinUsCoverage(next.lat,next.lon)) return true;
  shell.toast('Outside the lower 48. Choose a place in the contiguous U.S.');
  return false;
}
/** Has this version been played here, at this quality? The browser keeps its shaders from then on; the first time they take a third of the wait. */
function madeBefore(now=false) {
  const key='rebelsmith-made',version=`${import.meta.url.split('/').pop()} ${settings.quality}`;
  try {
    if (now) localStorage.setItem(key,version);
    return localStorage.getItem(key)===version;
  } catch {return false;/* private window */}
}
function go(next,session=match) {
  if (session && settings.kidsMode==='on') return;
  if (!covered(next)) return;
  match=session;
  if (ready) {open(next);return;}
  wanted=next;
  early.clear();
  shell.loading(next,{night:0,fov:settings.fov,flow:true,cold:!madeBefore()});
}
const linked=params.get('at')?.split(',',3).map(Number);
if (linked?.length===2 && withinUsCoverage(...linked)) go({name:params.get('name') || `${linked[0].toFixed(4)}, ${linked[1].toFixed(4)}`,lat:linked[0],lon:linked[1]});
else {
  shell.start();
  if (linked) shell.toast('This link is outside the lower 48. Pick another location.');
}

// A linked place is begun while the page still reads its textures and makes its materials: its workers need neither.
let begun=null;
const {world,sky,textures,prototypes}=await loadWorld({scene,renderer,base,quality:settings.quality,
  radius:radiusParam(params,tier.radius),crew:crewParam(params,navigator.deviceMemory),begun(world) {
    if (!wanted || match) return false;
    const frame=frameOf(wanted.lat,wanted.lon);
    begun={place:wanted,origin:frame.origin,home:frame.home,markets:settings.markets==='on'};
    world.begin(frame.origin,begun);
    return true;
  }}).catch(error=>{
  // The page that offers to try again (index.html) loads this one anew: it comes back to the place that was asked for.
  if (wanted && !match) rememberDestination(wanted);
  throw error;
});
const sun=createSun(scene,sky.light.direction,tier.shadows);
const ground=createGroundMaterials(textures);
const reflects=settings.quality==='high';
const {materials,props,kinds}=worldLook(time,reflects);
// ?impearly=1: impostors leave empty pixels before reading their frames; ?farshadow=0: far trees (520 m on) lit without the shadow maps.
const plants=new VegetationLod({scene,early:params.get('impearly')==='1',farShadow:params.get('farshadow')!=='0',prototypes});
plants.setHorizon(tier.radius-150,tier.radius-10);
plants.setFarLimit(2300,2900);
const lightWorld=worldClock({scene,sky,sun,view,plants});
let hourAt=0,hourTo=null,hourWant=null,seasonLoad=null,previousHour=null,weather=null;
function setHour(hour,mirrored=true) {
  lightWorld(hour,origin,mirrored);
  weather?.relit();
  settings.hour=sky.hour;
}
/** The time of year; the sun's way and everything lit by it follow. */
function setYear(phase) {
  setSeason(phase);
  setPresets(h=>sunAt(h,origin?.centerLat ?? 40).elevation);
  if (sky.hour!==undefined) setHour(sky.hour);
  weather?.stir(); // another day is warmer or colder: what falls goes over into the other
}
/** A weather picked in the menu: it comes over the place in some seconds. */
function pickWeather(mode) {
  settings.weather=mode;
  saveSetting('weather',mode);
  weather.set(mode);
  if (origin) sky.turn(skyUnder(origin,mode)).catch(error=>console.warn('sky',error.message));
}
setSeason(phaseOf(params.get('season')) ?? SUMMER);
setPresets(h=>sunAt(h,40).elevation);
setHour(settings.hour ?? DEFAULT_HOUR);
/** The next named time of day, reached over a couple of seconds. */
function nextHour() {
  const at=hourTo ?? sky.hour,list=getPresets(),next=list.find(([,h])=>h>at+.05) ?? list[0];
  hourTo=next[1];
  shell.toast(next[0]);
}
function nextSeason() {
  const at=seasonLoad?.phase ?? season(),list=getSeasons(),next=list.find(([,p])=>p>at+.02) ?? list[0];
  pickSeason(next[1]);
  shell.toast(next[0]);
}
/** A season picked (the menu, the Y key). One summer's lean shaders cannot draw (render/season-variants.js) makes every material full and
 *  links the whole scene behind a short pause, the picture held and the game stopped; then the season changes in one step. Nothing is
 *  linked for a season nobody picks. */
function pickSeason(phase) {
  if (seasonLoad) {seasonLoad.phase=phase;return;}
  // Another day has another sky: its picture is here first, so that light, leaves and clouds change in one step.
  const turn=async next=>{const over=origin && skyUnder(origin,settings.weather,phaseOf(next) ?? season());if (over) {await sky.fetch(over);sky.choose(over);}setYear(next);};
  if (seasonReady(phase)) {
    const load=seasonLoad={phase};
    turn(phase).then(()=>{seasonLoad=null;if (load.phase!==phase) pickSeason(load.phase);});
    return;
  }
  shell.toast('Loading season…');
  const stop=state==='play';
  if (stop) game.setPaused(true);
  goFull();
  plants.season();
  const load=seasonLoad={phase};
  view.warm().catch(()=>{}).then(async()=>{
    drawOnce(scene,()=>view.render());
    await turn(load.phase);
    seasonLoad=null;
    if (stop && state==='play') game.setPaused(false);
  });
}
function turnHour(dt,now) {
  if (hourWant!==null) { // the slider: the sky is remade a few times a second, not for every pixel
    if ((hourAt+=dt)<.045) return;
    hourAt=0;setHour(hourWant);hourWant=null;
    return;
  }
  if (hourTo===null) return;
  let d=hourTo-sky.hour;
  if (d<-.01) d+=24;
  if (d<.02) {setHour(hourTo);saveSetting('hour',hourTo);hourTo=null;return;}
  hourAt+=dt;
  if (hourAt<.05) return;
  setHour(sky.hour+Math.min(d,Math.max(.03,d*hourAt*2.2)));
  hourAt=0;
}
addEventListener('keydown',event=>{if (event.code==='KeyT' && state==='play' && !event.repeat && !game.hud.mapOpen && !event.ctrlKey && !event.altKey && !event.metaKey && !/INPUT|SELECT/.test(event.target.tagName)) nextHour();});
addEventListener('keydown',event=>{if (event.code==='KeyY' && state==='play' && !event.repeat && !game.hud.mapOpen && !event.ctrlKey && !event.altKey && !event.metaKey && !/INPUT|SELECT/.test(event.target.tagName)) nextSeason();});
const glide=createGlide({colliders:(x,z,r)=>world.colliders(x,z,r),ground:(x,z)=>world.groundAt(x,z)?.y});
const instancer=new Instancer(scene,kinds,{
  'car.parked':parkedPackets(()=>game.fleet),
  'veg:':plants.external(),
});
Object.assign(world,{ground,materials,instancer});
const localSky=createLocalSky(world,settings.quality!=='low');
// What no tile has brought yet is not waited for: a tile that brings it is linked with its own meshes, and shown when it is.
prepare(warmWorld(scene,materials,ground).children,true,true);
const horizon=new Horizon({scene,world,ground,water:materials.water,trees:plants});
// The far country's own looks are linked before play too (hidden stand-ins), and a patch's meshes as it is installed.
scene.add(horizon.standIns());
horizon.onInstall=group=>prepare([group]);
const lamps=createLamps({scene,instancer,world,renderer,sky:reflects?sky:null});
const grass=createGrass({quality:settings.quality,world:{
  heightAt:(x,z)=>world.groundAt(x,z)?.y ?? 0,
  tintAt:(x,z)=>{const c=world.coverAt(x,z);return c?[...c.tint,c.class,c.crown]:[.1,.14,.05,0];},
  grassClass:(x,z)=>world.grassClass(x,z),
  clearanceAt:(x,z)=>world.grassGround(x,z)?1:0,
}});
scene.add(grass.object);
// What a tile brings is linked as it arrives, out of sight, not at its first draw (render/prepare.js).
world.onTile((kind,tile)=>{if (kind==='add') {prepare(tile.group.children);tileReady(tile);}});
// And it is shown when all of that is ready (world/reveal.js): its programs, and the pictures its things fetch for themselves.
const tileReady=tile=>{const own=prepared(tile.group.children),things=instancer.ready(tile.instances,renderer);return own && things;};
world.fitted=tile=>state!=='play' || tileReady(tile);
world.prepares=true; // world/reveal.js leaves the linking to prepare.js
// The grass reads again what it holds of a tile that came or went (it keeps only its own field, wherever its eye stands).
world.onTile((kind,tile)=>grass.invalidate(tile.bounds));
// The materials above and the game with its cars are a long frame each: not one of both. (Who picks a place meanwhile waits as before: go.)
await nextFrame();
game=createGame({scene,camera,renderer,world,dom:canvas,options:{quality:settings.quality,hour:()=>sky.hour,lanes:qa?params.get('lanes'):null,container:document.getElementById('hud'),cull:()=>free.on || state==='play' && !glide.on ? (reflects?'mirror':true) : false,assetBase:`${base}assets/game/`,fov:settings.fov,
  units:settings.units,onPause:pause,onMapPoint(p) {travel({...geoOf(p.x,p.z),name:p.title,title:p.title},p.action);}}});
game.setKidsMode(settings.kidsMode==='on');
game.showHands(settings.hands!=='off');
game.prefer(settings);
game.hud.northUp=settings.compass==='north';
if (settings.sound==='off' && !game.audio.muted) game.audio.toggleMute();
const mirror=reflects?createWaterMirror({renderer,scene,camera,world,like:view.format,skip:()=>[grass.object]}):null;
const life=createWaterLife({scene,world,camera,assets:game.assets,fx:game.waterFx,time});
game.linkLife(life);
if (game.haze) game.haze.pass=view.addEffect(game.haze.effect);
// Whatever throws up spray: the cars about, and the player's own.
const movers=[],moverAt=(i,x,y,z,yaw,v,rear,half)=>Object.assign(movers[i] ??={},{x,y,z,yaw,v,rear,half});
function moving() {
  let n=0;
  for (const c of game.traffic.cars) if (Math.abs(c.v)>5) moverAt(n++,c.x,c.y,c.z,c.yaw,c.v,-c.spec.axles.at(-1),(c.spec.track ?? .8)/2);
  const own=game.vehicle,s=own.state;
  if (Math.abs(s.forward ?? 0)>5 && s.grounded) moverAt(n++,s.x,s.y-own.spec.cg,s.z,own.heading(),s.forward,own.spec.wheelbase/2,.8);
  movers.length=n;
  return movers;
}
// Cars about the eye that rain can be seen to strike.
const struck=[];
function under() {
  const e=camera.position,own=game.vehicle,s=own.state;
  struck.length=0;
  const add=(x,y,z,yaw,{height,length,width})=>{if (struck.length<3 && height && (x-e.x)**2+(z-e.z)**2<196) struck.push({x,y,z,yaw,high:height,long:length,wide:width});};
  if (own.spec && s) add(s.x,s.y-own.spec.cg,s.z,own.heading(),{height:own.spec.height ?? 1.24,length:own.spec.length ?? 4.6,width:own.spec.width ?? 1.9});
  for (const c of game.traffic.cars) add(c.x,c.y,c.z,c.yaw,c.spec);
  return struck;
}
weather=createWeather({scene,camera,world,sky,plants,movers:moving,cars:under,calm:reduced(),relight:mirrored=>setHour(sky.hour,mirrored),onThunder:strike=>game.audio.thunder?.(strike)});
weather.set(settings.weather,true);
const wildlife=createWildlife({scene,world,env,quality:settings.quality});
world.plants=plants;
game.events.on('dark',()=>lamps.refresh());
// Where the player may come back to at a key press: the car they left, or themselves on foot while the drone is out.
game.events.on('leap',at=>world.summon(at.x,at.z));
world.lanesNear=(x,z,r,f)=>game.traffic.index.nearest(x,z,r,f);
function leftBehind() {
  const f=game.focus,out=[],far=p=>Math.hypot(p.x-f.x,p.z-f.z)>150;
  if (game.person==='foot' && game.mode==='fly' && far(game.walker.state)) out.push(game.walker.state);
  if (game.mode!=='drive' && far(game.vehicle.state)) out.push(game.vehicle.state);
  return out;
}
let modelsReady=false;
game.ready.then(()=>{modelsReady=true;},error=>{console.error(error);modelsReady=true;});

let events=false;
/** The ground of a place: its frame, and an empty world that will be filled about its address. */
function lay(next) {
  // The frame is fixed on the Earth (data/frame.js): the address is home, not (0,0).
  ({origin,home}=frameOf(next.lat,next.lon));
  px=home.x;pz=home.z;vx=vz=0;
  setAnchor(origin);
  game.hud.openMap(origin,home);
  life.reset();
  plants.resetFelled();
  // Optional event colliders must never differ between peers.
  events=!match && settings.markets==='on';
  if (!(begun?.place===next && begun.markets===events)) world.open(origin,{markets:events,home});
  begun=guessed=null;
  horizon.open();
}
/** Whatever is under way for a place is given up. */
function halt() {
  world.open(origin,{markets:events,home});
  horizon.open();
}
let arrivalMode='drive';
function open(next,mode='drive') {
  if (!covered(next)) return;
  arrivalMode=mode;
  place=next;
  opened++;
  if (early.take(next) && !match && events===(settings.markets==='on')) ({home}=frameOf(next.lat,next.lon));
  else lay(next);
  free.x=home.x;free.z=home.z;
  px=home.x;pz=home.z;vx=vz=0;
  view.air(regionAt(origin.centerLat,origin.centerLon));
  placeSeason(origin.centerLat,origin.centerLon,0);
  sky.choose(skyUnder(origin,settings.weather));
  setYear(season());
  weather.set(settings.weather,true);
  if (match && !params.has('hour')) {
    previousHour ??= sky.hour;
    hourTo=hourWant=null;
    const [,gold]=getPresets().find(([name])=>name==='Golden hour');
    const [,dusk]=getPresets().find(([name])=>name==='Dusk');
    setHour(gold+(dusk-gold)*.76);
  }
  state='loading';
  if (mode==='fly') world.look=null;
  if (match) game.prepareZombies();
  warmed=null;arriveAt=null;aheadAt=0;entry=null;guessed=null;shortened=false;must=null;besideFrom=0;anyway=false;first.reset();toLink=0;streets.reset();glide.stop();
  startedAt=performance.now();
  game.setPaused(true);
  shell.loading(next,{night:sky.night,fov:settings.fov,flow:true,cold:!madeBefore()});
  game.waypoint.open(origin,next);
  document.title=`${next.name} | RebelSmith OpenWorld`;
  if (!match) rememberDestination(next);
}

function rememberDestination(next) {
  const url=new URL(location.href);
  url.searchParams.set('at',`${next.lat.toFixed(5)},${next.lon.toFixed(5)}`);
  if (next.name) url.searchParams.set('name',next.name);
  else url.searchParams.delete('name');
  history.replaceState(null,'',url);
}

/** keys: of these tiles only, so that it does not depend on which others happen to stand already. */
function startPoint(keys=null) {
  const tiles=[...world.tiles.values()].filter(t=>!keys || keys.has(t.key));
  return roadStart(keys?world.network.lanes.filter(l=>keys.has(l.tile)):world.network.lanes,home,(x,z)=>world.groundAt(x,z),
    tiles.flatMap(t=>t.meta?.railOps?.crossings ?? []),tiles.flatMap(t=>t.meta?.crossingAxes ?? []));
}

/** Where the player will stand, as soon as the ground about the address is certain. */
let arriveAt=null;
function findArrival() {
  const {x,z}=home;
  if (arriveAt || !world.tileAt(x,z)) return arriveAt;
  const near=new Set(world.about(x,z));
  for (const key of near) if (!world.tiles.has(key) && !((world.failed.get(key)?.count ?? 0)>1)) return null;
  const p=[startPoint(near),startPoint()].find(p=>p.y!==undefined);
  if (p) arriveAt={...p,...glide.vantage(p)};
  return arriveAt;
}
/** The first view, and that of the driver after it. */
const firstViews=p=>[cameraAt(poseOf(p),settings.fov,camera.aspect),cameraAt({x:p.x-Math.sin(p.yaw)*7,y:p.y+2.6,z:p.z-Math.cos(p.yaw)*7,yaw:p.yaw},settings.fov+4,camera.aspect)];
/**
 * What must stand before the player comes in: {tiles, patches}, keys, settled once from the start and the far country's shapes; null
 * until those are here, and wherever all of the place is waited for (a shared game, a flight). Before that the work is ordered by
 * where they will probably start.
 */
let entry=null,guessed=null;
const WHOLE=params.get('entry')==='whole'; // for A/B
// A slow evening for a service, or a slow machine: after LONG seconds, or NONE without a single tile, only the tiles within NEAR_BY metres
// are waited for. The others come as late ones do (reveal.js).
const LONG=20,NONE=12,NEAR_BY=300;
const TURNS=[-.1,0,.1]; // a little to either side of a guess: a tile too many costs less than one too few
/**
 * The tiles the first views show from a start, once the far country about it stands (null before): its heights say how large a tile is in
 * the picture, and its hills and blocks what lies hidden. guess: by a sketch of that country, and a little to either side.
 */
function tilesFrom(start,guess=false) {
  const turns=guess?TURNS:[0],least=guess?UNSEEN/2:UNSEEN,heightAt=(x,z)=>horizon.heightAt(x,z) ?? (guess?horizon.sketchAt(x,z):null) ?? NaN;
  if (![...horizon.needed(start.x,start.z,STANDIN)].every(k=>horizon.patches.has(k) || (guess?horizon.sketches.get(k):(horizon.failed.get(k) ?? 0)>2))) return null;
  if (guess) start={...start,y:heightAt(start.x,start.z)};
  const views=turns.flatMap(turn=>firstViews({...start,yaw:start.yaw+turn})),sights=[];
  // On the way down from the one view to the other as well.
  for (let i=0;i<views.length;i+=2) {
    const half=views[i].clone();
    half.position.lerp(views[i+1].position,.5);
    half.updateMatrixWorld();
    sights.push(...[views[i],views[i+1],half].map(v=>horizon.sight(v,undefined,guess)));
  }
  return entryTiles(world.needed(home.x,home.z),start,views,heightAt,
    (tx,tz)=>horizon.tallest(tx,tz,guess),
    (tx,tz)=>sights.every(s=>!(s.get(`${tx},${tz}`)>least)));
}
/** Before anything is known of the ground: as if it were flat, with houses on it. */
const tilesOnFlat=p=>entryTiles(world.needed(home.x,home.z),p,TURNS.flatMap(turn=>firstViews({...p,y:0,yaw:p.yaw+turn})),()=>0,()=>25);
function guess() {
  if (WHOLE) return;
  if (guessed) {
    const p=guessed.start;
    if (!p || guessed.sure) return;
    if (!guessed.seen && (guessed.seen=tilesFrom(p,true))) waitFor(guessed.seen,p);
    shorten(p);
    return;
  }
  const pass=guessed={},{source}=game.hud.map;
  const take=p=>{
    pass.start=p;pass.seen=null;
    world.look=lookOf(poseOf({...p,y:0}),settings.fov,camera.aspect);
    waitFor(tilesOnFlat(p),p);
  };
  // The street lines are here first, by a second or two; the lanes of the same map say it as the finished ground will.
  if (source.works) source.streets(home.x,home.z,400).then(lines=>{
    const p=guessed===pass && !arriveAt && !pass.start && guessStart(lines,home);
    if (p) take(p);
  });
  world.firstLanes(world.about(home.x,home.z)).then(({lanes,walks})=>{
    const p=guessed===pass && !arriveAt && roadStart(lanes,home,()=>({y:0,surface:'road'}),[],walks);
    if (p?.y!==undefined && !sameStart(p,pass.start)) take(p);
    if (p?.y!==undefined) pass.lanes={...p,at:Math.round(performance.now())};
  });
}
const sameStart=(a,b)=>Boolean(a && b) && Math.hypot(a.x-b.x,a.z-b.z)<15 && Math.cos(a.yaw-b.yaw)>.995;
const slow=()=>{const s=(performance.now()-startedAt)/1000;return shortened || s>LONG || s>NONE && !world.tiles.size;};
/** The tiles the player waits for, seen from p: on a slow evening those close by, before the start is certain as after; and those that will tell it. */
const waitFor=(keys,p)=>{
  shortened=slow();
  must=new Set([...(shortened?closeBy(keys,p):keys),...(arriveAt?[]:world.about(home.x,home.z))]);
  // What lies close by but out of the first view is made in the same go, last in line: the car may be there in a quarter of a minute.
  world.beside=besideStart(world.needed(home.x,home.z),p,must,NEAR_BY);
  world.awaited=new Set([...must,...world.beside]);
};
const shorten=p=>{if (!shortened && slow() && world.awaited) waitFor(must,p);};
// must: the tiles play does not begin without. BESIDE: ms that those beside the start are waited for once all else stands.
let shortened=false,must=null,besideFrom=0;
const BESIDE=2000;
const closeBy=(keys,{x,z})=>new Set([...keys].filter(k=>gapTo(x,z,...k.split(',').map(Number))<NEAR_BY));
function enter() {
  if (match || WHOLE || arrivalMode==='fly') return null;
  if (!arriveAt) {
    guess();
    return null;
  }
  if (entry) {
    shorten(arriveAt);
    if (world.awaited) entry.tiles=must;
    return entry;
  }
  if (!guessed?.sure) {
    // Known before it was guessed (a place seen before), or guessed wrong: the order of work follows it at once.
    const start=guessed?.start ?? null,same=sameStart(arriveAt,start);
    guessed={start,lanes:guessed?.lanes ?? null,sure:true,same,seen:same?guessed.seen:null};
    world.look=lookOf(poseOf(arriveAt),settings.fov,camera.aspect);
    if (!same || !world.awaited) waitFor(tilesOnFlat(arriveAt),arriveAt);
  }
  const tiles=tilesFrom(arriveAt);
  if (!tiles) {
    if (!guessed.seen && (guessed.seen=tilesFrom(arriveAt,true))) waitFor(guessed.seen,arriveAt);
    shorten(arriveAt);
    return null;
  }
  // Once the wait has been cut short it does not grow again: a tile more that the true start shows comes in as late ones do.
  const known=shortened && guessed.same?must:null;
  waitFor(known?new Set([...tiles].filter(k=>known.has(k))):tiles,arriveAt);
  return entry={patches:horizon.shown(home.x,home.z,world.look),tiles:must};
}
/** The world is whole: draw it out of sight until it runs evenly, then let it show. */
function play() {
  const room=match?.room;
  const p=room?.spawn ?? arriveAt ?? startPoint();
  if (room?.host) {
    room.spawn={x:p.x,y:p.y ?? world.groundAt(p.x,p.z)?.y ?? 0,z:p.z,yaw:p.yaw};
    room.send({type:'spawn',...room.spawn});
  }
  // How high the place lies is known now: so is its winter.
  placeSeason(origin.centerLat,origin.centerLon,world.groundAt(p.x,p.z)?.y ?? 0);
  setYear(season());
  weather.set(settings.weather,true);
  // They may turn round and set off at once: from here on all that lies close by comes by distance, seen or not.
  if (world.look) world.look={...world.look,near:NEAR_BY};
  world.late=new Set([...world.needed(home.x,home.z),...world.needed(p.x,p.z)].filter(k=>!world.tiles.has(k)));
  game.spawn(p.x,p.z,p.yaw,match,arrivalMode);
  game.setPaused(false);
  state='settle';
  settling={frames:0,asked:0,even:0,took:[],at:performance.now(),programs:0};
}
let settling=null;
function settle(dt) {
  const gl=renderer.getContext(),late=performance.now()-settling.at>9000;
  if (!settling.frames) {
    // What the first step made (a tram, someone's bicycle) has its programs before it is drawn, not in that drawing.
    if (!settling.asked) prepare([scene]);
    if (settling.asked++<90 && performance.now()-settling.at<3000 && prepareLoading(LINKS*4,12)+prepareState().waiting) return;
    settling.frames=1;
    return;
  }
  settling.frames++;
  // The first frame is long: shadows, and whatever the driver had put off. The picture before it stays up until the card has truly caught up.
  if (!settling.fence) {settling.fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush();return;}
  if (!settling.drawn) {
    const r=gl.clientWaitSync(settling.fence,0,0);
    if (r===gl.TIMEOUT_EXPIRED && !late) return;
    gl.deleteSync(settling.fence);
    settling.drawn=true;
  }
  // Even: at a frame's own pace, with nothing new to link and nothing of the grass about the first view still to be read.
  const {programs}=renderer.info,calm=dt<.06 && programs.length===settling.programs && !prepareState().waiting && !grass.stats.fresh;
  settling.programs=programs.length;
  settling.even=calm?settling.even+1:0;
  // A slow machine never draws evenly while the rest is being made. Once it draws no faster than the second before, waiting gains nothing.
  settling.took.push(dt);
  const mean=(a,b)=>settling.took.slice(a,b).reduce((s,v)=>s+v,0),steady=performance.now()-settling.at>2500 && settling.took.length>24 && mean(-10)>mean(-20,-10)*.9;
  if ((settling.even>5 || steady || settling.go) && (settling.go=true) && shell.arrival.ready || late) {
    if (match) shell.arrival.cut();
    else glide.begin(shell.arrival.pose,settings.fov,shell.arrival.live);
    resume();
  }
}
const HUSH=4000; // ms from the first picture: the way down, and the first second at the wheel
let playedAt=-Infinity;
function resume() {
  if (state==='settle') {playedAt=performance.now();madeBefore(true);}
  state='play';
  shell.play();
  if (free.on) shell.arrival.cut();
  game.setPaused(false);
  game.zombies?.ready();
  canvas.focus({preventScroll:true});
  game.grab();
  world.markPlayable(startedAt);
}
let pausedAt=0;
function pause(why='') {
  if (state!=='play') return;
  state='pause';
  pausedAt=performance.now();
  glide.stop();
  game.setPaused(true);
  if (document.pointerLockElement) document.exitPointerLock();
  shell.pause(place,why);
}
/** To a place by foot of the player ('mark') or at once ('teleport'). Ground already standing needs no loading. */
function travel(next,how) {
  if (!covered(next)) return;
  if (match && how!=='mark') {shell.toast('Leave Zombies to change locations');return;}
  if (how==='mark') {
    game.waypoint.set(next);
    if (state==='pause') resume();
    return;
  }
  next={...next,name:next.name || next.title || [next.lat,next.lon].map(v=>v.toFixed(4)).join(', ')};
  const [x,z]=toWorld(next.lat,next.lon,origin);
  if (world.tileAt(x,z) && Math.hypot(x-game.focus.x,z-game.focus.z)<1400) {
    if (state==='pause') resume();
    if (game.travel(x,z)) {rememberDestination(next);place=next;return;}
  }
  // Reuse the renderer, game and workers. World.open drops old tiles and
  // advances the epoch so replies from the previous origin cannot install.
  open(next,game.mode);
}
const typing=t=>/^(INPUT|TEXTAREA|SELECT)$/.test(t?.tagName) && t.type!=='range';
addEventListener('keydown',event=>{
  if (state!=='pause' || event.repeat) return;
  if (event.code==='Escape' && performance.now()-pausedAt>250) {event.preventDefault();event.stopPropagation();shell.back();}
  else if (event.code==='KeyP' && !typing(event.target)) {event.preventDefault();event.stopPropagation();resume();}
},true);
addEventListener('blur',()=>{if (!qa) pause();});
// The driver dropped everything the card held, some of which is kept nowhere else: the place is opened again where the player is.
canvas.addEventListener('webglcontextrestored',()=>{
  const url=new URL(location.href),f=game?.spawned?game.focus:null;
  if (f) {const g=geoOf(f.x,f.z);url.searchParams.set('at',`${g.lat.toFixed(5)},${g.lon.toFixed(5)}`);}
  location.replace(url);
});

// --- loading -----------------------------------------------------------------
// Shaders are linked in the background while the place is built, a few at a time, then all that is left when all of it stands.
let sentAt=0,warmed=null,linking=0;
const LINKS=Math.max(3,Math.min(4,Math.floor((navigator.hardwareConcurrency || 4)/4)));
function warm(now) {
  if (warmed) return;
  // The vehicle tiers are made first (not at boot, which holds up the place's opening): their programs are linked while the place is made.
  game.fleet.prime?.();
  prepareWith(view,scene,camera,calm);
  // A third of the frame, however long the machine takes over one: with a fixed few milliseconds a slow one linked a program a frame, and
  // hundreds were left when the last tile stood.
  // (The few that take the driver long are not waited for: what draws with them comes last.)
  if (prepareLoading(LINKS,Math.max(5,frameTime*300),now,true)<=prepareState().lone && !prepareState().waiting) rehearse(now);else ahead(now,false);
  if (now-sentAt>2500 && view.send(6)) sentAt=now;
}
// The first picture took one to three seconds, in one frame: each program's first use, the buffers and pictures of all that stands, its vertex
// arrays, the shadow maps. So it is made in pieces, out of sight, from where it will first be seen (render/first-picture.js): now and then
// while the place is being made, and in every frame once it stands.
const first=createFirstPicture(world.together,renderer.getContext());
const KINDS=300; // of things to be drawn a first time; about the same everywhere (290 to 301)
let piecedAt=0,oncedAt=0,toLink=0,heldBack=0;
const way={link:0,send:0,card:0,piece:0,grass:0,programs:0}; // for tools: frames each part took once the place stood, and the programs there were then
function rehearse(now) {
  // (Asked in every frame: how long the card took says how much it gets next.)
  if (first.busy || !arriveAt || now-piecedAt<120) return;
  const once=now-oncedAt>3000;
  if (!once && !world.together.unsent) return;
  piecedAt=now;
  piece(once);
}
/** While programs are still being linked: some of the kinds whose own are, so that few are left when the place stands. The driver finishes a
 *  program as it first draws, one after the other, and half of loading that part of it had nothing to do. */
let aheadAt=0;
function ahead(now,stands) {
  if (prepareState().hard>4) first.hold();
  if (!arriveAt || now<aheadAt || first.busy || !framed()) return;
  aim();
  const kinds=()=>first.kinds((met,most)=>kindsOf(met,most,linkedOf));
  aheadAt=now+first.pause(kinds() && otherwise(kinds),stands);
  world.castersDirty=true;
}
const programOf=m=>renderer.properties.get(m).currentProgram;
const weigh=createWeights(programOf,lettersOf(renderer));
const PASSES=2; // of the frame's own passes, new ones in one picture nobody sees
/** Draws kinds that are not in `met` yet, up to a weight of `most`: how many it drew. */
const kindsOf=(met,most,ready=mayDraw)=>drawOnce(scene,()=>withoutUnlinked(()=>view.render(most<Infinity?PASSES:Infinity)),met,most,programOf,world.together,ready,weigh);
/** All stands where the first picture will find it. */
function aim() {
  const {x,y,z,yaw}=arriveAt,s=Math.sin(yaw),k=Math.cos(yaw);
  glide.update(0,camera,shell.arrival.pose ?? poseOf(arriveAt),settings.fov);
  game.fleet.update(camera,.016,time.value,true);
  sun.update(focus.set(x,y,z),forward.set(s,0,k),true);
  localSky?.update(focus);
  sky.dome.position.copy(camera.position);
  lamps.update(camera,frameTime);
  plants.update(camera,time.value);
}
/** One piece of it. once: a few of the kinds of things the scene holds, seen or not, that have not been drawn yet (render/warm.js); true when
 *  there are none. False too where something new (the far trees' cards) has just been set up, whose programs come first. */
function piece(once) {
  aim();
  // (Not for ever: something whose look changes in every frame would always be new.)
  if (once) {prepare([scene]);if (prepareState().waiting && heldBack++<5) return false;heldBack=0;}
  let all=true;
  if (once) {
    const kinds=()=>first.kinds(kindsOf);
    // Then leaves and wires as the first rain sets them (add-light.js), or the first dry hour.
    all=kinds() && otherwise(kinds);
    if (all) oncedAt=performance.now();
  }
  else first.piece(()=>withoutUnlinked(()=>view.render(PASSES)));
  world.castersDirty=true;
  return all;
}
/**
 * The place stands: what is left before the world itself can be drawn is done a little in each frame, so that neither the loading picture nor
 * its bar ever stops. Programs, then their pictures, then the first picture's pieces and the grass about the first view. True when all is done.
 */
function finish(now) {
  if (!warmed) {
    game.fleet.prime?.();prepareWith(view,scene,camera,calm);
    warmed={at:now,spent:0,all:0,made:'',sent:false,again:false,once:false,lone:0,done:false};
    for (const k in way) way[k]=0;
  }
  // A driver that never reports must not keep the player waiting; one that is slow, but gets on, may take its time: all at once it would
  // take as long and stop the picture. (Time in which the page was out of sight does not count.)
  const gone=Math.min(1000,now-warmed.at),made=[linking,first.stats.slices,first.stats.pieces,grass.stats.fresh].join();
  if (made!==warmed.made) {warmed.made=made;warmed.spent=0;}
  const late=(warmed.spent+=gone)>15000 || (warmed.all+=gone)>90000;
  warmed.at=now;
  linking=prepareLoading(LINKS*4,12);
  const {waiting,lone}=prepareState(),left=linking+waiting;
  toLink=Math.max(toLink,left);
  if (left>lone && !late) {way.link++;ahead(now,true);return false;}
  // One of the long ones is through: what draws with it is looked for again.
  if (lone<warmed.lone) warmed.once=false;
  warmed.lone=lone;
  if (!warmed.again) {warmed.again=true;view.again();}
  if (!warmed.sent && !(warmed.sent=view.send(14))) {way.send++;return false;}
  if (!arriveAt) return true;
  way.programs=renderer.info.programs.length;
  // While the card is at it the ground about the first view is read for its grass: that is the page's own work.
  if (first.busy && !late) {way.card++;grass.update(camera,time.value,false,6);return false;}
  if ((!warmed.once || !first.over || view.left) && !late) {way.piece++;warmed.once=piece(!warmed.once) || warmed.once;return false;}
  if (lone && !late) {way.link++;return false;}
  lamps.update(camera,frameTime);
  grass.update(camera,time.value,false,6);
  way.grass++;
  return warmed.done=!grass.stats.fresh || late;
}
// Ground near the player that its heights or its map will not come for: said plainly, while the stand-in holds and the tile is asked again.
let outageAt=-Infinity;
function tellOutage(now,x,z) {
  if (now-outageAt<15000) return;
  for (const [key,f] of world.failed) {
    const [tx,tz]=key.split(',').map(Number);
    if (f.count<2 || Math.hypot((tx+.5)*256-x,(tz+.5)*256-z)>900) continue;
    outageAt=now;
    shell.toast(/elevation|3DEP|terrain|ground/i.test(f.message)?'Elevation data is not answering. Still trying.':'Map data is not answering. Still trying.');
    return;
  }
  // Entered all the same, or driven to: the ground stands without its streets, and what stands is not changed under the player.
  if (!match && now-bareAt>90000 && barren()) {bareAt=outageAt=now;shell.toast('The street map is not answering here. Pause to load this place again.');}
}
let bareAt=-Infinity;
/** Is the ground about the player bare for want of the street map? */
function barren() {
  const {x,z}=game.focus,own=world.tileAt(x,z);
  return Boolean(own && mapless(own));
}
const streets=new MapWatch();
let soundAt=0;
let anyway=false; // the player goes in without the street map
function updateLoading(now) {
  // The sound, a step at a time and silent: made at the first key it stopped the picture for a sixth of a second.
  if (now>soundAt) soundAt=game.audio.prepare()?Infinity:now+120;
  findArrival();
  const known=enter(),need=known?.tiles ?? world.needed(home.x,home.z),bare=anyway?{lost:[],short:false}:streets.update(world,need,`${Math.floor(home.x/256)},${Math.floor(home.z/256)}`,now),{short}=bare;
  const done=[...need].filter(k=>world.tiles.has(k)).length-(short?bare.lost.length:0);
  const far=known?.patches ?? horizon.needed(home.x,home.z,2400),farDone=[...far].filter(k=>horizon.patches.has(k) || (horizon.failed.get(k) ?? 0)>2).length;
  const elapsed=(now-startedAt)/1000;
  const stuck=[...need].filter(k=>(world.failed.get(k)?.count ?? 0)>3).length;
  const work=world.progress(home.x,home.z,known?.tiles);
  const waiting=match?.room && !match.room.host && !match.room.spawn && warmed?.done && stuck<need.size*.6;
  // On a slow line or a busy machine play may begin before the far tiles stand, never without the street at the player's feet.
  const about=[...need].every(k=>world.tiles.has(k) || (world.failed.get(k)?.count ?? 0)>3 || gapTo(home.x,home.z,...k.split(',').map(Number))>260);
  const complete=done+stuck>=need.size && farDone>=far.size,enough=elapsed>70 && done>=need.size*.6 && (about || elapsed>180);
  // What comes in besides (behind the player, out of sight) goes on doing so: nobody waits for it.
  const stands=modelsReady && sky.ready && world.tiles.size && !short && (complete || enough && !world.queue.length && !horizon.queue.length) && stuck<need.size*.6 && !world.near.wanted && !instancer.dirty.size;
  // The model's way down takes its time (ui/model-scene.js): begun a little before all stands, it holds nobody up, and it does not end in a halt.
  const soon=work.share*.75+(far.size?farDone/far.size:0)*.2+(modelsReady?.05:0)>.94;
  const linked=!stands || !warmed?0:toLink?1-(linking+prepareState().waiting)/toLink:1;
  shell.progress({parts:{ground:work.share,distance:far.size?farDone/far.size:0,models:modelsReady?1:0,shaders:linked,send:(oncedAt>startedAt?.7:Math.min(.95,first.stats.kinds/KINDS)*.7)+(stands && linked===1?first.done*.3:0)},nearly:stands || soon,
    ground:{text:`${done} of ${need.size} tiles`,done:done>=need.size,busy:done<need.size},distance:{text:`${farDone} of ${far.size}`,done:farDone>=far.size,busy:farDone>0},
    models:{text:modelsReady?'Ready':'Loading',done:modelsReady,busy:!modelsReady},
    waiting,anyway:short && world.tiles.size>need.size*.6,
    note:waiting?'Waiting for the host’s starting point…':short?'The street map is not answering. Still trying.':stuck>need.size*.6?'The survey services are not answering for this place. Try again shortly or choose another.':''});
  const fails=k=>world.failed.get(k)?.count ?? 0,beside=waitedFor(need,known && world.beside || [],k=>world.tiles.has(k) || fails(k)>(need.has(k)?3:0),besideFrom,now,BESIDE);
  besideFrom=beside.since;
  if (!stands) {warm(now);return;}
  if (finish(now) && (beside.over || enough) && (!match?.room || match.room.host || match.room.spawn)) {warmed=null;play();}
}

// --- frame -------------------------------------------------------------------
let frames=0;
const forward=new THREE.Vector3(),focus=new THREE.Vector3(),free={on:false,x:0,y:120,z:0,yaw:0,pitch:-.3};
let vx=0,vz=0,px=0,pz=0,frameTime=0;
// Background linking (render/prepare.js slow lane: what broken things look like, kinds of ground not met yet) goes one program at a time: on a
// laptop a drive or a flight needs every core for the ground ahead. How long it rests after each, as a share of what that took: least where the
// player stands and no tile is wanted, long while some are, which on a drive is always; 0, not now, before play and on the way down into the car.
// ?calm=0: always the least (perf audit).
const CALM=params.get('calm')!=='0',calm=()=>state==='settle'?0:!CALM?.5:world.hushed?0:world.queue.length || world.pending.size?4:Math.hypot(vx,vz)<6?.5:2;
function step(now) {
  const dt=Math.min(.1,Math.max(.001,(now-last)/1000));
  last=now;
  frameTime=dt;
  time.value=window.freezeTime ?? now/1000;
  env.uTime.value=time.value;
  turnHour(dt,now);
  props.clock.value=time.value;
  if (state==='loading') updateLoading(now);
  shell.update(now);
  if (state==='play' || state==='pause' || state==='settle') game.update(dt,time.value);
  if (state==='play' || state==='pause' || state==='settle') {prepareWith(view,scene,camera,calm);if (state!=='settle' || settling.frames) prepareTick();}
  if (!match && (state==='play' || state==='settle') && !free.on) {
    glide.update(dt,camera,state==='settle'?shell.arrival.pose:null,settings.fov);
    // The model fades over the world: until it is gone it is seen from the same place.
    if (glide.on && state==='play' && shell.arrival.on) shell.arrival.track(camera);
  }
  if (free.on) {
    camera.position.set(free.x,free.y,free.z);
    camera.rotation.set(free.pitch,free.yaw,0,'YXZ');
    camera.updateMatrixWorld();
    game.fleet.update(camera,frameTime,time.value,true);
  }
  const begun=state==='loading' || state==='start' && early.place!==null;
  const at=free.on?free:begun?{x:home.x,y:0,z:home.z}:game.focus;
  if (state!=='start' || begun) {
    // A leap is not a speed.
    if (Math.hypot(at.x-px,at.z-pz)>60) vx=vz=0;
    else {vx+=((at.x-px)/dt-vx)*Math.min(1,dt*2);vz+=((at.z-pz)/dt-vz)*Math.min(1,dt*2);}
    px=at.x;pz=at.z;
    if (Math.hypot(vx,vz)>200) vx=vz=0;
    world.eye=camera.position;
    world.view=camera;
    world.light=sun.direction;
    world.quick=begun;
    if (begun && state==='start') guess(); // the same order of work as after Launch
    world.setAnchors(begun || free.on?[]:leftBehind());
    world.stream.active=state==='play';
    world.hushed=state==='play' && now-playedAt<HUSH && !free.on;
    world.update(at.x,at.z,vx,vz);
    weather.update(dt);
    horizon.update(at.x,at.z,vx,vz);
    if (state==='play') tellOutage(now,at.x,at.z);
    instancer.update(camera);
  }
  if (shell.arrival.on && (state==='loading' || state==='settle') && !free.on) shell.arrival.draw(now,dt,{world,horizon,home,start:arriveAt,source:game.hud.map.source,settling:state==='settle',even:settling?Math.min(1,settling.even/6):0});
  // A menu's own map needs the machine more than a still picture behind it does.
  frames++;view.turn();
  if (state==='settle') view.cut(); // out of sight, and it hangs as programs are made: what then shows is metered as it is
  // While a picked season's shaders are linked the picture holds (pickSeason).
  // The player's first step in the place and its first picture are two frames' work.
  if (!seasonLoad && (state==='play' || state==='settle' && settling.frames>0 || state==='pause' && (!shell.busy || frames%4===0 || hourTo!==null || weather.awake) || free.on)) draw();
  if (state==='settle') settle(dt);
}
function draw() {
  camera.getWorldDirection(forward);
  forward.y=0;
  forward.normalize();
  focus.copy(camera.position);
  const g=world.groundAt(focus.x,focus.z);
  if (g) focus.y=g.y+Math.min(30,Math.max(0,camera.position.y-g.y));
  sky.stand(g?camera.position.y-g.y:Infinity);
  localSky?.update(focus);
  sun.update(focus,forward,world.castersDirty,instancer.changed);
  world.castersDirty=instancer.changed=false;
  sky.dome.position.copy(camera.position);
  life.update(frameTime);
  game.overlay(frameTime,time.value);
  lamps.update(camera,frameTime);
  plants.update(camera,time.value);
  grass.update(camera,time.value);
  wildlife.update(frameTime,time.value,camera,game.events);
  // Shadow maps exist once the first frame has drawn them.
  if (sun.cascades.every(c=>c.light.shadow.map)) mirror?.update();
  // Weather and the sky own the base density. Limit visibility for the
  // survival pass only, without feeding the haze back into the weather model.
  const density=scene.fog.density;
  if (game.zombies) scene.fog.density=Math.max(density,.014);
  try {
    // Only where the first picture was not made in pieces (nowhere to stand was known, a driver that took too long): one of everything that has not been drawn yet now.
    if (settling && !settling.all) {
      settling.all=true;
      if (oncedAt<startedAt || prepareState().lone) {const kinds=()=>kindsOf(first.met,Infinity);kinds();otherwise(kinds);}
    }
    view.render();
  } finally {scene.fog.density=density;}
}
function frame(now) {
  requestAnimationFrame(frame);
  step(now);
}
requestAnimationFrame(frame);

ready=true;
if (wanted) open(wanted);
if (begun) {world.open(begun.origin,begun);begun=null;} // the player turned back meanwhile: what was begun is dropped
early.ready();

if (qa) window.rebel={shell,open,travel,pause,resume,wildlife,life,world,horizon,plants,grass,scene,camera,renderer,sun,sky,THREE,game,instancer,free,view,localSky,
  draw,setHour,env,weather,setWeather(mode,now=true) {settings.weather=mode;if (now) {sky.choose(skyUnder(origin,mode));weather.set(mode,true);setHour(sky.hour);} else pickWeather(mode);},seasonShaders:{lean:isLean,full:goFull,flip:flipForTools},way,firstPicture:first,prepared:prepareState,pickSeason,get seasonPending() {return seasonLoad!==null;},setSeason(p) {setYear(phaseOf(p) ?? season());return {...env.season,snow:env.uSnow.value,autumn:env.uAutumn.value,leaf:env.uLeaf.value};},
  begin() {free.on=true;free.y=(world.groundAt(free.x,free.z)?.y ?? 0)+200;document.getElementById('hud').hidden=true;},
  release() {free.on=false;document.getElementById('hud').hidden=false;},
  look(from,to,h,th) {
    const [x,z]=toWorld(from[0],from[1],origin),[u,v]=toWorld(to[0],to[1],origin);
    const a=world.groundAt(x,z)?.y ?? 0,b=world.groundAt(u,v)?.y ?? a;
    Object.assign(free,{on:true,x,z,y:a+h,yaw:Math.atan2(x-u,z-v),pitch:Math.atan2(b+th-a-h,Math.hypot(u-x,v-z))});
  },
  // Hooks for tools take metres from the address (home), as they did when the address was (0,0).
  get home() {return {...home};},
  go(x,z,agl,headingDeg,pitchDeg) {x+=home.x;z+=home.z;Object.assign(free,{on:true,x,z,y:(world.groundAt(x,z)?.y ?? 0)+agl,yaw:-headingDeg*Math.PI/180,pitch:pitchDeg*Math.PI/180});},
  poses() {
    const lanes=world.network.lanes.filter(l=>!l.minor && !l.from && l.points.length>1).map(l=>{
      const i=Math.floor((l.points.length-1)/2),a=l.points[i],b=l.points[i+1];
      return {l,x:(a[0]+b[0])/2-home.x,z:(a[2]+b[2])/2-home.z,h:Math.atan2(b[0]-a[0],-(b[2]-a[2]))*180/Math.PI,d:Math.hypot(a[0]-home.x,a[2]-home.z)};
    }).sort((a,b)=>a.d-b.d);
    const near=lanes.find(l=>/residential|living|unclassified/.test(l.l.cls)) ?? lanes[0],big=lanes.find(l=>/secondary|primary|tertiary|trunk/.test(l.l.cls));
    const pose=(p,agl=1.7)=>p && [p.x,p.z,agl,p.h,-3];
    return Object.fromEntries([['street',pose(near)],['avenue',pose(big,2.2)],['above',near && [near.x,near.z,60,near.h,-60]]].filter(([,v])=>v));
  },
  geo:(x,z)=>toGeo(x+home.x,z+home.z,origin),
  get state() {return state;},
  settled:()=>state==='play',
  get entry() {return entry && {...entry,start:arriveAt,guess:guessed?.start ?? null,lanes:guessed?.lanes ?? null,guessed:guessed?.seen ?? null};},
  stats:()=>({...world.stats(),latency:world.latency,props:instancer.stats(),patches:horizon.patches.size,patchFails:horizon.failed.size,patchError:horizon.lastError,
    calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,ms:Math.round(performance.now()-startedAt),opened}),
};
