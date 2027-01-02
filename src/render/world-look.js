// The same world materials, prototypes and lighting in every mode.
import * as THREE from 'three';
import {env} from './environment.js';
import {addSpecks} from './warm.js';
import {Together} from './together.js';
import {createSky} from './sky.js';
import {skyAt,SKIES} from './sky-kinds.js';
import {skyIn} from './weather-kinds.js';
import {season} from './season.js';
import {loadGroundTextures} from './textures.js';
import {createVegetationPrototypes} from '../gen/vegetation/prototypes.js';
import {GROUND_KINDS,World} from '../world/world.js';
import {createWaterMaterial} from './water.js';
import {createWaterMaterials,createWaterPrototypes} from '../gen/water/prototypes.js';
import {createProps} from './props.js';
import {createBuildingMaterials} from '../gen/buildings/materials.js';
import {createBuildingKinds} from '../gen/buildings/prototypes.js';
import {createRecreationMaterials} from '../gen/recreation/materials.js';
import {createRecreationPrototypes,pieceFactories} from '../gen/recreation/pieces.js';
import {createYardPrototypes} from '../gen/yards/pieces.js';
import {createRooftopPrototypes} from '../gen/rooftop/pieces.js';
import {createIndustryPrototypes} from '../gen/industry/pieces.js';
import {createRuralPrototypes} from '../gen/rural/pieces.js';
import {createStreetscapePrototypes} from '../gen/streetscape/pieces.js';
import {createRailKinds,createRailMaterials} from '../gen/rails/materials.js';
import {createRock,createStones} from '../gen/rock/materials.js';

// Worker modules parse while the three independent texture sets load. No
// survey requests or tile installation until the caller opens the world; begun(world): the place is known already, and may be opened now.
export async function loadWorld({scene,renderer,base,quality,radius,crew,begun=null}) {
  const world=new World({scene,renderer,radius,crew});
  if (begun?.(world)) await world.awake();
  world.together=new Together({renderer,scene});
  // What the ground keeps of the tiles about the eye is right before anything of a picture is drawn, wherever that is seen from.
  const before=scene.onBeforeRender;
  scene.onBeforeRender=(...a)=>{before.apply(scene,a);const at=a[2].matrixWorld.elements;world.ground?.follow?.(at[12],at[14]);};
  try {
    const [sky,textures,prototypes]=await Promise.all([
      createSky(renderer,scene,{base:base+'assets/sky/'}),
      loadGroundTextures(renderer,base+'assets/ground/'),
      createVegetationPrototypes({renderer,quality,base:base+'assets/vegetation/'}),
    ]);
    return {world,sky,textures,prototypes};
  } catch (error) {
    world.writer?.terminate();
    for (const worker of [...world.workers,...world.distance,...world.scouts,world.net]) worker.terminate();
    throw error;
  }
}

export function worldLook(time,reflects) {
  const rock=createRock(`${import.meta.env?.BASE_URL ?? '/'}assets/rock/`);
  const materials={...createRailMaterials(),rock:rock.face,water:createWaterMaterial(time,{mirror:reflects}),...createWaterMaterials(time,{mirror:reflects}),...createBuildingMaterials({uniforms:{uNight:env.uNight}}),...createRecreationMaterials({uniforms:{uTime:time,uNight:env.uNight}})};
  const props=createProps(),pieces=pieceFactories();
  const kinds={...props.kinds,...createBuildingKinds(materials),...createRecreationPrototypes(pieces),...createYardPrototypes(pieces),...createRooftopPrototypes(pieces),...createIndustryPrototypes(pieces),...createRuralPrototypes(pieces),...createStreetscapePrototypes(pieces),...createRailKinds(),...createStones(rock.stone,rock.laid),...createWaterPrototypes(time)};
  return {materials,props,kinds};
}

export function warmWorld(scene,materials,ground) {
  return addSpecks(scene,[...new Set([...Object.entries(materials).filter(([name])=>!/^bldgProp/.test(name)).map(([,m])=>m),...GROUND_KINDS.map(k=>ground.get(k,null)),ground.paint,ground.wear])].filter(m=>m?.isMaterial).map(material=>({material,rgba:material===ground.wear})));
}

const ASKED=(typeof location==='undefined'?null:new URLSearchParams(location.search).get('sky'))?.match(/^([a-z]+)(\d?)$/);
/** The sky a place has at a time of year. ?sky=grey (sky-kinds.js) asks for one by name, ?sky=grey3 for the third of its days, for comparing with a photograph. */
export const skyOver=(origin,phase=season())=>{const sky=skyAt(origin.centerLat,origin.centerLon,phase);return SKIES[ASKED?.[1]]?{...sky,name:ASKED[1],other:Math.max(0,Math.min((SKIES[ASKED[1]].days?.length ?? 1)-1,(ASKED[2] || 1)-1))}:sky;};

/** The same under a weather the player has picked ('': none). */
export const skyUnder=(origin,mode,phase=season())=>skyIn(mode,skyOver(origin,phase),origin.centerLat,origin.centerLon);

export function worldClock({scene,sky,sun,view,plants}) {
  plants.measureSky=function() {
    this.environment=scene.environment;this.intensity=scene.environmentIntensity;
    [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]].forEach((n,i)=>sky.probe.sh.getIrradianceAt(new THREE.Vector3(...n),this.prototypes.uniforms.uSky.value[i]).multiplyScalar(sky.probe.intensity));
  };
  const minAmbient=plants.prototypes.uniforms.uMinAmbient.value.clone();
  return (hour,origin,mirrored=true)=>{
    sky.setHour(hour,origin?.centerLat ?? 40,mirrored);
    sun.set(sky.light.direction,sky.light.colour,sky.light.intensity);
    view.light(sky);
    plants.setSun(sky.light.direction);
    plants.prototypes.uniforms.uMinAmbient.value.copy(minAmbient).multiplyScalar(1-sky.night*.82);
    plants.measureSky();
  };
}
