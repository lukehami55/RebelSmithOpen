// Shops that stand taller than one storey, and shops only the building's own name speaks for. Pure: records in, kinds and tenants out.
import {recipeById} from '../brands/catalogue.js';
import {tenant,isCentre} from '../brands/match.js';
import {plain} from '../brands/names.js';
import {faceFront} from './blockface.js';

const ONE=/^(kiosk|shed|mall|supermarket|warehouse|industrial|garage|roof|canopy)$/;
/**
 * A shop box is one storey high. Where the walls are measured, or the floors mapped, higher than that, it is something else: wall to wall with
 * its neighbours or among old shop fronts a building of the main street with rooms over the shop, by itself under a steep roof an old house with a
 * business in it, else a block of offices or flats. Asked last, when every record has settled what is sold there.
 */
export function tallShops(records) {
  const old=records.filter(r=>r.kind==='mainstreet' && !r.b.part),found=[];
  for (const r of records) {
    const {f,face:F}=r;
    if (!/^(pad|retail|strip)$/.test(r.kind) || r.b.part || r.wharf || r.biz?.fuel || r.salesOffice || f.levels===1 || f.area<60 || f.area>1300 || f.zone.industrial || ONE.test(f.kind)) continue;
    const brand=r.biz?.anchor?.brand?recipeById(r.biz.anchor.brand):null;
    if (brand && (brand.drive || brand.bays || brand.fuel || brand.fit)) continue;
    const seen=f.seen?.good?f.seen:null,pitched=seen && !seen.flat,wall=pitched?seen.eave:f.height,attached=F?.run>1 && F.sides.some(s=>s.party>Math.max(3,s.len*.3));
    if (attached) {
      // Behind a car park of its own the front of a shopping row stands high too.
      const lotted=f.lot.parking>.08 || f.lot.aisles || F.sides.some(s=>s.lot && s.party<s.len*.5);
      if (!pitched && (wall>=(lotted?8.4:7.2) || f.levels>1 && wall>=6)) found.push([r,'mainstreet']);
      continue;
    }
    if (pitched) {
      if (f.area<330 && f.wid<17 && f.height>=7.4 && f.levels<4 && !(f.year>1975) && !brand) found.push([r,'house']);
      continue;
    }
    // A parapet or a tower at the door lifts a modern shop to eight metres; nothing but a second floor lifts all of it higher.
    if (!(wall>=8.4 || f.levels>1 && wall>=6.4) || f.area>900) continue;
    // Nobody sells anything there, and no shopping district is near: people live in it.
    if (!r.biz && !r.b.name && !f.business && f.area>=250 && !/^(retail|commercial|shop|store)$/.test(f.kind) && !(f.zone.commercial || f.zone.retail)) {found.push([r,'apartment']);continue;}
    found.push([r,old.filter(q=>Math.hypot(q.f.x-f.x,q.f.z-f.z)<90).length>=3 && f.lot.parking<.6?'mainstreet':'office']);
  }
  for (const [r,kind] of found) {
    r.kind=kind;r.parts=kind==='mainstreet'?null:r.parts;
    const i=kind==='mainstreet' && r.face?faceFront(r):-1;
    if (i>=0) {r.front=i;r.zero=true;}
  }
}

/** The tenant a building's own mapped name speaks for where no record lies in it: "First Bank" on a bank, "Mill Plaza" over a row of shops. */
export function namedOnly(r) {
  const name=plain(r.b.name);
  if (r.biz || r.b.part || !/^(pad|retail|bigbox)$/.test(r.kind) || !name || name.length>33 || isCentre(name)) return null;
  const t=tenant({id:`name-${r.b.id}`,name,brand:'',category:'',kinds:[],confidence:.9,x:r.f.x,z:r.f.z});
  return t.text || t.brand?{anchor:t,tenants:[t],centre:'',fuel:false}:null;
}
