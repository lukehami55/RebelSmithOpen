// The same world the game draws (renderer, sky, kits, streaming), without its player, traffic or combat.
import * as THREE from 'three';
import {computeWorldOrigin} from '../data/geography.js';
import {regionAt} from '../core/region.js';
import {createSky,DEFAULT_HOUR} from '../render/sky.js';
import {createSun} from '../render/sun.js';
import {loadGroundTextures} from '../render/textures.js';
import {createGroundMaterials} from '../render/ground-materials.js';
import {createWaterMaterial} from '../render/water.js';
import {createWaterMirror} from '../render/water-mirror.js';
import {createWaterMaterials,createWaterPrototypes} from '../gen/water/prototypes.js';
import {createView} from '../render/view.js';
import {Instancer} from '../render/instancer.js';
import {createProps} from '../render/props.js';
import {createBuildingMaterials} from '../gen/buildings/materials.js';
import {createBuildingKinds} from '../gen/buildings/prototypes.js';
import {createRecreationMaterials} from '../gen/recreation/materials.js';
import {pieceFactories} from '../gen/recreation/pieces.js';
import {createRailKinds,createRailMaterials} from '../gen/rails/materials.js';
import {createVegetationPrototypes} from '../gen/vegetation/prototypes.js';
import {VegetationLod} from '../gen/vegetation/lod.js';
import {createGrass} from '../gen/vegetation/grass.js';
import {env} from '../render/environment.js';
import {createLamps} from '../render/lamps.js';
import {createFleet} from '../game/vehicles/fleet.js';
import {GROUND_KINDS,TILE,World} from '../world/world.js';
import {addSpecks} from '../render/warm.js';
import {prepare,prepareTick,prepareWith} from '../render/prepare.js';
import {Horizon} from '../world/horizon.js';
import {placeSeason,setSeason,SUMMER} from '../render/season.js';

// Every kit of pieces there is: one added to src/gen appears here without being named.
const KITS=import.meta.glob('../gen/*/pieces.js',{eager:true});
const piecesOf=factories=>Object.assign({},...Object.values(KITS).flatMap(kit=>Object.entries(kit).filter(([name,f])=>/^create\w+Prototypes$/.test(name) && typeof f==='function').map(([,f])=>f(factories))));

/** Is a tile about the start, the target or the way between them? */
function onLine(key,{x,z}) {
  const [tx,tz]=key.split(',').map(Number);
  for (let i=0;i<=24;i++) {
    const px=x*i/24,pz=z*i/24;
    if (Math.hypot(Math.max(tx*TILE-px,0,px-(tx+1)*TILE),Math.max(tz*TILE-pz,0,pz-(tz+1)*TILE))<90) return true;
  }
  return false;
}

/** rest(): while true the grass rests, unseen and unread (the sandbox's long flights, whose eye crosses its blades faster than they can be followed). */
export async function createStage({canvas,settings,tier,base,radius=0,rest=null,initialRadius=Infinity}) {
  const view=createView(canvas,settings,tier),{renderer,scene,camera}=view,time={value:0};
  // Fetch independent texture sets together. The renderer is shared, but
  // none of these loaders needs the result of either of the others.
  const [sky,textures,prototypes]=await Promise.all([
    createSky(renderer,scene,{url:`${base}assets/sky/daylight.hdr`}),
    loadGroundTextures(renderer,`${base}assets/ground/`),
    createVegetationPrototypes({renderer,quality:settings.quality,base:`${base}assets/vegetation/`}),
  ]);
  const sun=createSun(scene,sky.light.direction,tier.shadows);
  const ground=createGroundMaterials(textures);
  const reflects=settings.quality==='high';
  const materials={...createRailMaterials(),water:createWaterMaterial(time,{mirror:reflects}),...createWaterMaterials(time,{mirror:reflects}),
    ...createBuildingMaterials({uniforms:{uNight:env.uNight}}),...createRecreationMaterials({uniforms:{uTime:time,uNight:env.uNight}})};
  const props=createProps(),factories=pieceFactories();
  const plants=new VegetationLod({scene,prototypes});
  plants.setHorizon(tier.radius-150,tier.radius-10);
  plants.setFarLimit(2300,2900);
  plants.measureSky=function() {
    this.environment=scene.environment;this.intensity=scene.environmentIntensity;
    [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]].forEach((n,i)=>sky.probe.sh.getIrradianceAt(new THREE.Vector3(...n),this.prototypes.uniforms.uSky.value[i]).multiplyScalar(sky.probe.intensity));
  };
  const minAmbient=plants.prototypes.uniforms.uMinAmbient.value.clone();
  let origin=null,vx=0,vz=0,px=0,pz=0;
  function setHour(hour) {
    sky.setHour(hour,origin?.centerLat ?? 40);
    sun.set(sky.light.direction,sky.light.colour,sky.light.intensity);
    view.light(sky);
    plants.setSun(sky.light.direction);
    plants.prototypes.uniforms.uMinAmbient.value.copy(minAmbient).multiplyScalar(1-sky.night*.9);
    plants.measureSky();
  }
  setHour(settings.hour || DEFAULT_HOUR);

  const fleet=createFleet(scene),parked=new Map();
  const instancer=new Instancer(scene,{...props.kinds,...createBuildingKinds(materials),...piecesOf(factories),...createRailKinds(),...createWaterPrototypes(time)},{
    'car.parked':{
      add(key,packet) {if (!parked.has(key)) parked.set(key,[]);parked.get(key).push(fleet.addPacket(packet));},
      remove(key) {for (const group of parked.get(key) ?? []) fleet.removePacket(group);parked.delete(key);},
    },
    'veg:':plants.external(),
  });
  const world=new World({scene,renderer,ground,materials,instancer,radius:radius || tier.radius});
  const fullRadius=world.radius;
  const horizon=new Horizon({scene,world,ground,water:materials.water,trees:plants});
  const lamps=createLamps({scene,instancer,world,renderer});
  const grass=createGrass({quality:settings.quality,world:{
    heightAt:(x,z)=>world.groundAt(x,z)?.y ?? 0,
    tintAt:(x,z)=>{const c=world.coverAt(x,z);return c?[...c.tint,c.class]:[.1,.14,.05,0];},
    clearanceAt:(x,z)=>world.groundAt(x,z)?.surface==='ground'?1:0,
  }});
  scene.add(grass.object);
  world.onTile((kind,tile)=>grass.invalidate(tile.bounds));
  // As the game does (main.js): every look a tile or a far patch can carry is linked while the place is made, and what a tile or a
  // patch brings is linked as it is installed (render/prepare.js), never at its first draw in flight.
  addSpecks(scene,[...new Set([...Object.entries(materials).filter(([name])=>!/^bldgProp/.test(name)).map(([,m])=>m),...GROUND_KINDS.map(k=>ground.get(k,null)),ground.paint])].filter(m=>m?.isMaterial).map(material=>({material})));
  scene.add(horizon.standIns());
  fleet.prime?.();
  let revision=0,compiled=-1;
  world.onTile((kind,tile)=>{if (kind==='add') {revision++;prepare(tile.group.children);}});
  world.onNear(()=>revision++);
  world.prepares=true; // world/reveal.js leaves the linking to prepare.js
  horizon.onInstall=group=>{revision++;prepare([group]);};
  const mirror=reflects?createWaterMirror({renderer,scene,camera,world,skip:()=>[grass.object]}):null;
  world.plants=plants;

  // Shaders compile in the background while the place is built, then once more when all of it stands.
  let warming=null,warmedAt=0,warmed=null,startedAt=0;
  const forward=new THREE.Vector3(),focus=new THREE.Vector3();
  return {
    view,renderer,scene,camera,world,horizon,time,sky,fleet,grass,
    get origin() {return origin;},
    open(place) {
      origin=computeWorldOrigin(place.lat,place.lon,place.name);
      view.air?.(regionAt(origin.centerLat,origin.centerLon));
      // Always summer here. The season reaches the materials through light colours that start white, which read as snow lying and
      // water frozen: the game sets them when a place opens, and so must the simulator.
      setSeason(SUMMER);placeSeason(origin.centerLat,origin.centerLon,0);
      setHour(sky.hour);
      warmed=null;compiled=-1;warmedAt=0;startedAt=performance.now();
      vx=vz=px=pz=0;
      plants.resetFelled?.();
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
      const reach=Math.min(2400,Math.max(1250,Math.hypot(target.x,target.z)+256));
      const far=horizon.needed(0,0,reach),farDone=[...far].filter(k=>horizon.patches.has(k) || (horizon.failed.get(k) ?? 0)>2).length;
      const elapsed=(now-startedAt)/1000,dead=stuck>need.size*.6;
      const complete=done+stuck>=need.size && farDone>=far.size,enough=elapsed>70 && done>=need.size*.6 && [...need].every(k=>world.tiles.has(k) || (world.failed.get(k)?.count ?? 0)>3 || !onLine(k,target));
      let ready=false;
      if (world.tiles.size && (complete || enough) && !dead && !world.queue.length && !world.fresh && !world.near?.wanted && !instancer.dirty.size) {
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
        note:dead?'The survey services are not answering for this place. Try again shortly or choose another.':`${done} of ${need.size} tiles`};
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
    tick(now) {time.value=now/1000;env.uTime.value=time.value;props.clock.value=time.value;},
    draw(dt) {
      camera.getWorldDirection(forward);
      forward.y=0;forward.normalize();
      focus.copy(camera.position);
      const g=world.groundAt(focus.x,focus.z);
      if (g) focus.y=g.y+Math.min(30,Math.max(0,camera.position.y-g.y));
      sun.update(focus,forward,world.castersDirty,instancer.changed);
      world.castersDirty=instancer.changed=false;
      sky.dome.position.copy(camera.position);
      fleet.update(camera,dt,time.value);
      lamps.update(camera,dt);
      plants.update(camera,time.value);
      // Blades stand only tens of metres about the eye: one crossing them in a fraction of a second sees none of them, and the
      // ground under it read again every frame would stop the picture. They rest until it slows, and are read once then.
      if (rest?.()) grass.object.visible=false;
      else grass.update(camera,time.value);
      if (sun.cascades.every(c=>c.light.shadow.map)) mirror?.update();
      prepareWith(view,scene,camera);prepareTick();
      view.render();
    },
  };
}
