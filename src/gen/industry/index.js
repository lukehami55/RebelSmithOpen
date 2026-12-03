import {readRows} from './read-rows.js';
import {rowBays,rowAprons} from './rows.js';
import {readSites} from './read-sites.js';
import {planSlots,sitePlan,reserve} from './plan.js';
import {readPlatforms,platformParts} from '../rails/platforms.js';
import {freightRecipe} from '../rails/stock.js';
import {assembleIndustry} from './assemble.js';

export function planIndustry(tile) {
  if (tile.industryPlan) return tile.industryPlan;
  const plan=sitePlan(tile,readSites(tile));
  const slots=readRows(tile);
  plan.rows=rowBays(slots);plan.surfaces.push(...rowAprons(tile,plan.rows));
  plan.parts.push(...planSlots(slots,tile.rawHeight),...readPlatforms(tile).flatMap(platformParts));
  reserve(tile,plan);
  return tile.industryPlan=plan;
}
export function generateIndustry(tile) {
  const plan=tile.industryPlan ?? planIndustry(tile);
  const stock=tile.industryTracks?freightRecipe(tile,tile.industryTracks):[];
  return assembleIndustry(tile,[...plan.parts,...stock],plan.fences);
}
