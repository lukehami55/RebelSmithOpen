import {terminals,readGantries,containerRows,terminalSlots} from './terminal.js';
import {readRows} from './read-rows.js';
import {rowBays} from './rows.js';
import {readSites} from './read-sites.js';
import {planSlots,sitePlan,reserve} from './plan.js';
import {readPlatforms,platformParts} from '../rails/platforms.js';
import {stopSigns} from '../rails/stops.js';
import {freightRecipe} from '../rails/stock.js';
import {assembleIndustry} from './assemble.js';

export function planIndustry(tile) {
  if (tile.industryPlan) return tile.industryPlan;
  const pads=terminals(tile),plan=sitePlan(tile,[...readSites(tile),...(pads.length?readGantries(tile,pads):[])]);
  tile.industryTerminals=pads;
  const slots=pads.length?terminalSlots(tile,pads):readRows(tile);
  if (pads.length) containerRows(tile.imagery,slots,tile.origin);
  plan.rows=pads.length?[]:rowBays(slots);
  plan.parts.push(...planSlots(slots,tile.rawHeight,tile.origin),...readPlatforms(tile).flatMap(platformParts));
  reserve(tile,plan);
  return tile.industryPlan=plan;
}
export function generateIndustry(tile) {
  const plan=tile.industryPlan ?? planIndustry(tile);
  const stock=tile.industryTracks?freightRecipe(tile,tile.industryTracks):[];
  return assembleIndustry(tile,[...plan.parts,...stock,...stopSigns(tile,plan)],plan.fences);
}
