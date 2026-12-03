// Chooses the builder for everything that is not a designed detached house.
import {buildRetail} from './retail.js';
import {buildMainstreet} from './mainstreet.js';
import {buildHighrise,buildParking} from './highrise.js';
import {buildApartment} from './apartment.js';
import {buildRingHouse} from './residential.js';
import {buildHouse} from './house.js';
import {hydrate} from './plan.js';
import {buildParts} from './parts.js';
import {buildSlips,carport} from './special.js';
import {buildWarehouse,buildCivic,buildChurch,buildBarn,buildCanopy,buildTank,buildOutbuilding} from './civic.js';

export function buildBlock(sink,recipe,tile,ctx,plan) {
  const p=hydrate(recipe);
  if (p.parts) return buildParts(sink,p,tile,ctx);
  switch (p.kind) {
    case 'mobilehome': if (p.design) buildHouse(sink,p,tile,ctx);else buildRingHouse(sink,p,tile,ctx,'poly');return carport(sink,p,tile,ctx);
    case 'house': return p.design?buildHouse(sink,p,tile,ctx):buildRingHouse(sink,p,tile,ctx,p.flat?'flat':'poly');
    case 'rowhouse': case 'townhouse': return p.design?buildHouse(sink,p,tile,ctx):buildRingHouse(sink,p,tile,ctx,'flat');
    case 'tripledecker': return p.design?buildHouse(sink,p,tile,ctx):buildRingHouse(sink,p,tile,ctx,'flat');
    case 'apartment': return buildApartment(sink,p,tile,ctx);
    case 'tower': case 'midrise': case 'office': case 'hotel': return buildHighrise(sink,p,tile,plan,ctx);
    case 'parking': return buildParking(sink,p,tile);
    case 'mainstreet': return buildMainstreet(sink,p,tile,ctx);
    case 'strip': case 'retail': case 'bigbox': case 'pad': return buildRetail(sink,p,tile,ctx);
    case 'warehouse': return buildWarehouse(sink,p,tile);
    case 'school': case 'civic': return buildCivic(sink,p,tile,ctx);
    case 'church': return buildChurch(sink,p,tile,ctx);
    case 'barn': return buildBarn(sink,p,tile);
    case 'canopy': return p.slips?buildSlips(sink,p,tile):buildCanopy(sink,p,tile);
    case 'tank': return buildTank(sink,p,tile);
    case 'garage': case 'shed': case 'strip-garage': return buildOutbuilding(sink,p,tile)===false?buildRingHouse(sink,p,tile,ctx,'poly'):undefined;
    default: return buildRetail(sink,p,tile,ctx);
  }
}
