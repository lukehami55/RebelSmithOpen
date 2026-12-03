// Private ways: drives from houses and garages to the street, and front walks. Read and planned in drives/.
import {planDrives,planWalks} from './drives/plan.js';

/** One region per drive; the plan stays on tile.drivePlan. */
export const garageDrives=(tile,edges)=>planDrives(tile,edges).drives.map(d=>d.region);
/** Front walks: door to the drive, else to the street. Call after garageDrives. */
export const doorWalks=(tile,edges)=>planWalks(tile,edges);
