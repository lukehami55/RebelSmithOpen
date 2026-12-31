import {loadWorld,skyOver,worldLook,worldClock,warmWorld} from '../render/world-look.js';
import {createLocalSky} from '../render/local-sky.js';
import {stageSignals} from './stage-signals.js';
// The same world the game draws (renderer, sky, kits, streaming), without its player, traffic or combat.
import * as THREE from 'three';
import {computeWorldOrigin} from '../data/geography.js';
import {regionAt} from '../core/region.js';
import {DEFAULT_HOUR} from '../render/sky.js';
import {createSun} from '../render/sun.js';
import {createGroundMaterials} from '../render/ground-materials.js';
import {createWaterMirror} from '../render/water-mirror.js';
import {createView} from '../render/view.js';
import {Instancer} from '../render/instancer.js';
import {VegetationLod} from '../gen/vegetation/lod.js';
import {createGrass} from '../gen/vegetation/grass.js';
import {env} from '../render/environment.js';
import {createLamps} from '../render/lamps.js';
import {createFleet} from '../game/vehicles/fleet.js';
import {parkedPackets} from '../game/vehicles/parked.js';
import {BROKEN,TILE} from '../world/world.js';
import {prepare,prepared,prepareTick,prepareWith} from '../render/prepare.js';
import {Horizon} from '../world/horizon.js';
import {placeSeason,setSeason,SUMMER} from '../render/season.js';

/** Is a tile about the start, the target or the way between them? */
function onLine(key,{x,z}) {
  const [tx,tz]=key.split(',').map(Number);
  for (let i=0;i<=24;i++) {
    const px=x*i/24,pz=z*i/24;
    if (Math.hypot(Math.max(tx*TILE-px,0,px-(tx+1)*TILE),Math.max(tz*TILE-pz,0,pz-(tz+1)*TILE))<90) return true;
  }
  return false;
}

/** facades: the far town has its houses' own outlines, windows and roofs by day (world/horizon.js), for a place that is looked at from on high.
 *  reflects: false leaves the water to mirror the sky and the far shore only, as the lower tiers do: the town is not drawn a second time for it.
 *  restShadows: none are drawn while the sun and moon are too faint to cast one (sun.js).
 *  rest(): while true the grass rests, unseen and unread (the sandbox's long flights, whose eye crosses its blades faster than they can be followed);
 *  while a number, it is unseen and read for that many ms a frame (a picture that has cut far away).
 *  grass: the grass's own tier, when a game wants less of it than of the rest (by default the settings'). */
export async function createStage({canvas,settings,tier,base,radius=0,rest=null,initialRadius=Infinity,restShadows=false,reflects=true,grass:grassQuality=settings.quality,facades=false}) {
  const view=createView(canvas,settings,tier),{renderer,scene,camera}=view,time={value:0};
  const {world,sky,textures,prototypes}=await loadWorld({scene,renderer,base,quality:settings.quality,radius:radius || tier.radius});
  const sun=createSun(scene,sky.light.direction,tier.shadows,undefined,undefined,{rests:restShadows});
  const ground=createGroundMaterials(textures);
  reflects&&=settings.quality==='high';
  const {materials,props,kinds}=worldLook(time,reflects);
  const plants=new VegetationLod({scene,prototypes});
  plants.setHorizon(tier.radius-150,tier.radius-10);
  plants.setFarLimit(2300,2900);
  let origin=null,vx=0,vz=0,px=0,pz=0;
  const lightWorld=worldClock({scene,sky,sun,view,plants});
  lightWorld(settings.hour ?? DEFAULT_HOUR,origin);

  const fleet=createFleet(scene);
  const instancer=new Instancer(scene,kinds,{
    'car.parked':parkedPackets(()=>fleet),
    'veg:':plants.external(),
  });
  Object.assign(world,{ground,materials,instancer});
  const localSky=createLocalSky(world,settings.quality!=='low');
  const signals=stageSignals(world);
  const fullRadius=world.radius;
  const horizon=new Horizon({scene,world,ground,water:materials.water,trees:plants,facades});
  world.facades=facades;
  const lamps=createLamps({scene,instancer,world,renderer,sky:reflects?sky:null});
  const grass=createGrass({quality:grassQuality,world:{
    heightAt:(x,z)=>world.groundAt(x,z)?.y ?? 0,
    tintAt:(x,z)=>{const c=world.coverAt(x,z);return c?[...c.tint,c.class,c.crown]:[.1,.14,.05,0];},
    grassClass:(x,z)=>world.grassClass(x,z),
    clearanceAt:(x,z)=>world.grassGround(x,z)?1:0,
  }});
  scene.add(grass.object);
  world.onTile((kind,tile)=>grass.invalidate(tile.bounds));
  // As the game does (main.js): every look a tile or a far patch can carry is linked while the place is made, and what a tile or a
  // patch brings is linked as it is installed (render/prepare.js), never at its first draw in flight.
  warmWorld(scene,materials,ground);
  scene.add(horizon.standIns());
  fleet.loading.then(()=>fleet.prime());
  let revision=0,compiled=-1;
  world.onTile((kind,tile)=>{if (kind==='add') {revision++;prepare(tile.group.children);}});
  world.fitted=tile=>{const own=prepared(tile.group.children),things=instancer.ready(tile.instances,renderer);return own && things;};
  world.onNear(()=>revision++);
  world.prepares=true; // world/reveal.js leaves the linking to prepare.js
  horizon.onInstall=group=>{revision++;prepare([group]);};
  const mirror=reflects?createWaterMirror({renderer,scene,camera,world,skip:()=>[grass.object]}):null;
  world.plants=plants;

  // Shaders compile in the background while the place is built, then once more when all of it stands.
  let warming=null,warmedAt=0,warmed=null,startedAt=0;
  const forward=new THREE.Vector3(),focus=new THREE.Vector3();
  return {
    view,renderer,scene,camera,world,horizon,time,sky,fleet,grass,localSky,signals,
    get origin() {return origin;},
    open(place) {
      origin=computeWorldOrigin(place.lat,place.lon,place.name);
      view.air?.(regionAt(origin.centerLat,origin.centerLon));
      // Always summer here. The season reaches the materials through light colours that start white, which read as snow lying and
      // water frozen: the game sets them when a place opens, and so must the simulator.
      setSeason(SUMMER);placeSeason(origin.centerLat,origin.centerLon,0);
      sky.choose(skyOver(origin));
      lightWorld(sky.hour,origin);
      warmed=null;compiled=-1;warmedAt=0;startedAt=performance.now();
      vx=vz=px=pz=0;
      plants.resetFelled?.();
      signals.reset();
      world.open(origin);
      // Getaway reserves the entire road separately. Let workers start it
      // before filling in the outer corners of the starting neighbourhood.
      world.radius=Math.min(fullRadius,initialRadius);
      horizon.open();
    },
    /** {fraction, note, ready}: how much of the place around the origin stands. Slow services may leave gaps, but never along the line to the target. */
    loading(now,target) {
      const need=world.needed(0,0),done=[...need].filter(k=>world.tiles.has(k)).length,stuck=[...need].filter(k=>(world.failed.get(k)?.count ?? 0)>3).length;
      // Cover the skyline around the start and keep the old reach for long
      // shots. Horizon continues streaming beyond this during the fade.
      const reach=facades?3000:Math.min(2400,Math.max(1250,Math.hypot(target.x,target.z)+256));
      const far=horizon.needed(0,0,reach),farDone=[...far].filter(k=>horizon.patches.has(k) || (horizon.failed.get(k) ?? 0)>2).length;
      const elapsed=(now-startedAt)/1000,dead=world.broken || stuck>need.size*.6;
      const complete=done+stuck>=need.size && farDone>=far.size,enough=elapsed>70 && done>=need.size*.6 && [...need].every(k=>world.tiles.has(k) || (world.failed.get(k)?.count ?? 0)>3 || !onLine(k,target));
      let ready=false;
      if (sky.ready && world.tiles.size && (complete || enough) && !dead && !world.queue.length && !world.fresh && !world.near?.wanted && !instancer.dirty.size) {
        if (!warmed) {
          const mine=warmed={at:now,done:false};
          Promise.resolve(warming).then(()=>{if (warmed===mine) return view.warm();}).catch(()=>{}).then(()=>{mine.done=true;});
        }
        // A driver that never reports must not keep the player waiting.
        ready=warmed.done || now-warmed.at>25000;
      } else if (!warmed && !warming && revision!==compiled && now-warmedAt>=2500 && world.tiles.size>=3) {
        // A slow survey can leave the same scene standing for several seconds.
        // Save repeated full scene walks, but always compile the final scene above.
        compiled=revision;warmedAt=now;
        warming=view.warm().catch(error=>{compiled=-1;console.warn('compile',error);}).finally(()=>{warming=null;});
      }
      return {fraction:done/need.size*.8+(far.size?farDone/far.size:1)*.2,ready,dead,
        note:world.broken?BROKEN:dead?'The survey services are not answering for this place. Try again shortly or choose another.':`${done} of ${need.size} tiles`};
    },
    /** Streams around a point that may be moving fast (a ball in the air). heading: its way over the ground, m/s, when the caller knows it better. */
    update(at,dt,quick=false,heading=null) {
      if (!quick && world.radius!==fullRadius) {
        world.radius=fullRadius;
        world.planned=0;
      }
      vx+=((at.x-px)/dt-vx)*Math.min(1,dt*2);vz+=((at.z-pz)/dt-vz)*Math.min(1,dt*2);
      px=at.x;pz=at.z;
      if (Math.hypot(vx,vz)>200) vx=vz=0;
      if (heading) {vx=heading.x;vz=heading.z;}
      world.eye=camera.position;world.view=camera;world.quick=quick;
      world.update(at.x,at.z,vx,vz,heading?.road);
      horizon.update(at.x,at.z,vx,vz);
      instancer.update(camera);
    },
    tick(now) {view.turn();time.value=now/1000;env.uTime.value=time.value;props.clock.value=time.value;},
    draw(dt) {
      camera.getWorldDirection(forward);
      forward.y=0;forward.normalize();
      focus.copy(camera.position);
      const g=world.groundAt(focus.x,focus.z);
      if (g) focus.y=g.y+Math.min(30,Math.max(0,camera.position.y-g.y));
      sky.stand(g?camera.position.y-g.y:Infinity);
      signals.update(time.value);
      localSky?.update(focus);
      sun.update(focus,forward,world.castersDirty,instancer.changed);
      world.castersDirty=instancer.changed=false;
      sky.dome.position.copy(camera.position);
      fleet.update(camera,dt,time.value);
      lamps.update(camera,dt);
      plants.update(camera,time.value);
      // Blades stand only tens of metres about the eye: one crossing them in a fraction of a second sees none of them, and the
      // ground under it read again every frame would stop the picture. They rest until it slows, and are read once then.
      const resting=rest?.();
      if (resting===true) grass.object.visible=false;
      else if (resting) grass.update(camera,time.value,false,resting);
      else grass.update(camera,time.value);
      if (sun.cascades.every(c=>c.light.shadow.map)) mirror?.update();
      prepareWith(view,scene,camera);prepareTick();
      view.render();
    },
  };
}
