// Worker-side kits in build order. A kit may gather evidence (async), plan
// before the ground exists, and generate packets after it.
import {thinReady} from '../gen/rock/thin.js';
import {surveyAssets} from '../data/survey-index.js';
import {patient} from '../data/patience.js';
import {LidarSource} from '../data/lidar/index.js';
import {worshipSites} from '../gen/buildings/worship.js';
import {loadLidar} from '../data/lidar/remote.js';
import {coarseHeights} from '../data/terrarium.js';
import {dateAbsences} from '../data/building-dates.js';
import {planBuildings,generateBuildings} from '../gen/buildings/index.js';
import {foundPumpRoofs,pumpAsks} from '../gen/buildings/stations.js';
import {housingAssets} from '../data/housing.js';
import {roadFactsAssets} from '../data/road-facts.js';
import {generateGarages,planGarages} from '../gen/garages/index.js';
import {venueAsks} from '../gen/venues/find.js';
import {uprights,landmarkEarly,landmarkEvidence} from '../gen/landmarks/index.js';
import {parkedEvidence} from '../gen/ground/lots/car-reader.js';
import {driveHints} from '../gen/ground/drives/hints.js';
import {generateProps} from '../gen/props/index.js';
import {generateRecreation,playAsks} from '../gen/recreation/index.js';
import {generateYards} from '../gen/yards/index.js';
import {generateVegetation} from '../gen/vegetation/index.js';
import {generateWater} from '../gen/water/generate.js';
import {spaceOf} from './clearance.js';
import {planRooftop,generateRooftop} from '../gen/rooftop/index.js';
import {planIndustry,generateIndustry} from '../gen/industry/index.js';
import {planRural,generateRural} from '../gen/rural/index.js';
import {planStreetscape,generateStreetscape} from '../gen/streetscape/index.js';
import {streetsMode,streetsReady} from '../gen/streets2/block.js';

let lidar=null;
/** The scout reads the survey for the tile workers (data/lidar/remote.js). */
export const lidarSource=()=>lidar;
const list=[
  // The street engine (gen/streets2, `?streets=tags`): loaded before any tile plans its streets.
  {name:'streets',reset:streetsMode,evidence:()=>streetsReady()},
  // What thins the faces of rock (gen/rock) is there before a tile is made.
  {name:'rock',evidence:()=>thinReady()},
  {name:'lidar',optional:true,
    reset(assetBase) {lidar=new LidarSource({assetBase});housingAssets(assetBase);roadFactsAssets(assetBase);surveyAssets(assetBase);},
    // Asked for with the first of its sources: the ground's exact heights can take seconds, and so do the points.
    ahead(bounds,origin,signal) {
      const wait=patient(signal,45000);
      return lidar.ahead(bounds,origin,{signal:wait.signal,limit:15000,coarse:()=>coarseHeights(bounds,origin,wait.signal)}).finally(()=>wait.done());
    },
    // A tile made again for want of the survey (world/mend.js) keeps nobody waiting: a slow line is given its time.
    async early(tile,signal,mend) {
      const wait=patient(signal,mend?180000:45000);
      try {
        return await loadLidar(lidar,tile.bounds,tile.origin,{signal:wait.signal,limit:mend?60000:15000,
          buildings:tile.vectors.nearBuildings,
          worship:[...worshipSites(tile.vectors.nearBuildings ?? [],tile.vectors.places,null,true,tile.vectors.zones)]
            .filter(([,style])=>['cross','spire','onion'].includes(style.top)).map(([b])=>b.id),
          upright:uprights(tile.vectors.landmarks),play:playAsks(tile),pumps:pumpAsks(tile),venues:venueAsks(tile),groundHeight:tile.rawHeight,lattice:tile.lattice});
      } finally {wait.done();}
    },
    async evidence(tile,signal,started,mend) {
      tile.lidar=await (started ?? this.early(tile,signal,mend));
      foundPumpRoofs(tile);
      // A stadium's own survey that did not come leaves its kit to the map.
      if (tile.lidar?.stats?.venues) tile.degraded.push('stadium survey');
      if (!await dateAbsences(tile,signal,mend)) tile.degraded.push('photo dates');
    }},
  parkedEvidence,
  // Where drives arrive, read from the picture before any garage is planned.
  {name:'drives',plan(tile) {tile.driveHints=driveHints(tile);}},
  {name:'buildings',early:landmarkEarly,evidence:landmarkEvidence,plan(tile) {tile.buildingPlan=planBuildings(tile);},generate:generateBuildings},
  // Each tile's own part of the decks of the parking structures it covers (the shell is the buildings kit's).
  {name:'garages',plan:planGarages,generate:generateGarages},
  // plan() runs before the ground stage, so a kit can ask it for flats (tile.flats), pads and blocked land.
  {name:'rooftop',plan:planRooftop,generate:generateRooftop},
  {name:'industry',plan:planIndustry,generate:generateIndustry},
  {name:'rural',optional:true,early:(tile,signal,mend)=>tile.crops.evidence(tile,signal,mend),async evidence(tile,signal,started,mend) {
    const {cdl,land,evergreen,scrub,boundaries,whole,coarse,lost}=await (started ?? this.early(tile,signal,mend));
    if (lost) tile.degraded.push('crop labels');
    Object.assign(tile,{cdl,land,evergreen,scrub,cropBoundaries:boundaries,wholeFields:whole});
    tile.evidence.hold(coarse);
  },plan:planRural,generate:generateRural},
  {name:'streetscape',plan:planStreetscape,generate:generateStreetscape},
  // Grounds and lot lines before what lines the street, plants last: see RANK in clearance.js.
  {name:'recreation',generate:generateRecreation},
  {name:'yards',generate:generateYards},
  {name:'water',generate:generateWater},
  {name:'props',generate:generateProps},
  {name:'vegetation',generate:generateVegetation},
];
// Whatever a kit makes solid is on record for the kits after it, whether or not it asked first.
export const kits=list.map(kit=>kit.generate?{...kit,generate(tile) {
  const out=kit.generate(tile);
  spaceOf(tile).solids(out.colliders);
  return out;
}}:kit);
