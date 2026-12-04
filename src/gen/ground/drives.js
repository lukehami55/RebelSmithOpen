// Private ways: drives from houses and garages to the street, and front walks. Read and planned in drives/.
import {planDrives,planWalks} from './drives/plan.js';
import {Outline} from './drives/apron.js';

/** One region per drive, its apron cut to the pavement's outline; the plan stays on tile.drivePlan. */
export const garageDrives=(tile,edges,paved)=>planDrives(tile,edges,paved?new Outline(paved):null).drives.map(d=>d.region);
/** Front walks: door to the drive, else to the street. Call after garageDrives. */
export const doorWalks=(tile,edges)=>planWalks(tile,edges);
