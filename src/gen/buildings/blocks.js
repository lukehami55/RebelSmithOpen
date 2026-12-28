// Chooses the builder for everything that is not a designed detached house.
import {buildRetail} from './retail.js';
import {buildMainstreet} from './mainstreet.js';
import {buildHighrise,buildParking} from './highrise.js';
import {buildApartment} from './apartment.js';
import {buildRingHouse} from './residential.js';
import {buildHouse} from './house.js';
import {exposedTables} from '../rooftop/flush.js';
import {buildGarden} from '../rooftop/gardens.js';
import {arrival} from './arrival.js';
import {decksOf} from '../rooftop/decks.js';
import {roofPieces} from '../rooftop/plan-roof.js';
import {coveredByRoofPiece} from './flat.js';
import {hydrate} from './plan.js';
import {buildParts} from './parts.js';
import {buildTrade} from './trades.js';
import {buildSlips,carport} from './special.js';
import {buildWarehouse,buildCivic,buildChurch,buildBarn,buildCanopy,buildOutbuilding} from './civic.js';
import {buildTank} from './tanks.js';
import {buildBellTower,buildGlasshouse,buildPitchedCampus} from './campus-build.js';

export function buildBlock(sink,recipe,tile,ctx,plan) {
  const p=hydrate(recipe);
  p.roofPhoto=tile.imagery;
  if (p.panelBays || p.glassBays?.length) {
    // Give the destructible structure its real overhead surface. The supports
    // and every fitting also carry the same building id in their resident tile.
    if (p.panelBays) sink.colliders.push({type:'prism',ring:p.reg.ring,y0:p.panelTop-.32,y1:p.panelTop,kind:'building'});
    else {
      const q=p.glassBays[0],y=tile.height(q.x,q.z);
      sink.colliders.push({type:'prism',ring:p.reg.ring,y0:y+q.height-.15,y1:y+q.height,kind:'building'});
    }
    return;
  }
  if (p.campus?.use==='bell' && !p.parts) return buildBellTower(sink,p,tile);
  if (p.kind==='greenhouse') {
    if (p.f.area>45 && buildGlasshouse(sink,p,tile)) return;
    const shed={...p,kind:'shed'};
    return buildOutbuilding(sink,shed,tile)===false?buildRingHouse(sink,shed,tile,ctx,'poly'):undefined;
  }
  arrival(sink,p,tile);
  if (p.parts && p.roofObjects) {
    // The parts builder has already settled each solid and cut the exposed
    // deck polygons. Keep those exact caps until the fittings are assembled.
    const roof=sink.buf('bldgRoof');
    p.deferredUnits=[];p.exposedDecks=roof.readDecks=[];
    try {buildParts(sink,p,tile,ctx);} finally {delete roof.readDecks;}
    recipe.roofPieces=p.roofPieces=roofPieces(tile,p);
    buildGarden(sink,p,tile);
    for (const {kind,x,y,z,args,ring} of p.deferredUnits) {
      if (!coveredByRoofPiece(p.roofPieces,ring,y,x,z)) sink.instance(kind,x,y,z,...args);
    }
    return;
  }
  if (p.roofObjects) {
    const decks=decksOf(p,tile);
    recipe.roofPieces=p.roofPieces=roofPieces(tile,p,decks);
    buildGarden(sink,p,tile,decks);
  }
  if (p.design && !p.parts && p.roofPieces?.some(q=>q.flush)) {
    const roof=sink.buf('bldgRoof'),start=roof.indices;
    buildHouse(sink,p,tile,ctx);
    recipe.roofPieces=exposedTables(p.roofPieces,roof,start);
    return;
  }
  if (p.parts) return buildParts(sink,p,tile,ctx);
  if (p.trade && buildTrade(sink,p,tile,ctx)!==false) return;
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
    case 'school': case 'civic': if (p.campus && buildPitchedCampus(sink,p,tile)) return;
      return buildCivic(sink,p,tile,ctx);
    case 'church': return buildChurch(sink,p,tile,ctx);
    case 'barn': return buildBarn(sink,p,tile);
    case 'canopy': return p.slips?buildSlips(sink,p,tile):buildCanopy(sink,p,tile,plan);
    case 'tank': return buildTank(sink,p,tile);
    case 'garage': case 'shed': case 'strip-garage': return buildOutbuilding(sink,p,tile)===false?buildRingHouse(sink,p,tile,ctx,'poly'):undefined;
    default: return buildRetail(sink,p,tile,ctx);
  }
}
