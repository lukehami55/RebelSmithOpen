// Trades that need a building of their own. A car wash, a drive-through counter or a corner pharmacy fills the whole of its building, so a
// sure record of one inside a detached outline says more about it than the outline does. Pure: map data only, the same from every tile.
import {recipeFor} from '../brands/match.js';
import {fold,sameBusiness,unfit} from '../brands/names.js';
import {edgeDistance,inside} from './poly.js';

// [trade, categories, least and most square metres, the kind of building it is, most storeys]
const TRADES=[
  ['carwash',/^(car_wash|automatic_car_wash|self_service_car_wash)$/,90,1400,()=>'pad',1],
  ['fuel',/^(gas_station|fueling_station|truck_stop)$/,45,950,a=>a>620?'retail':'pad',1],
  ['food',/^(fast_food|fast_food_restaurant|burger_restaurant|hamburger_restaurant|chicken_restaurant|drive_in_restaurant|taco_restaurant)$/,70,700,()=>'pad',2],
  ['pharmacy',/^(pharmacy|drugstore|drug_store|chemist)$/,500,2600,()=>'retail',1],
  ['bank',/^(bank|bank_or_credit_union|bank_credit_union|credit_union)$/,120,1200,a=>a>650?'retail':'pad',2],
  ['tyres',/^(tire_shop|tire_dealer|tire_store|tire_dealer_and_repair|oil_change_station|oil_change_service|auto_glass_service|automotive_repair|auto_body_shop|brake_service_and_repair|transmission_repair)$/,120,2200,a=>a>650?'retail':'pad',2],
  ['dealer',/^(car_dealer|used_car_dealer|motorcycle_dealer|truck_dealer|automotive_dealer|rv_dealer)$/,300,9000,()=>'retail',2],
  ['discount',/^(discount_store|dollar_store|variety_store|auto_parts_store|automotive_parts_store|auto_parts)$/,450,1900,()=>'retail',1],
  ['motel',/^motel$/,250,5000,()=>'hotel',3],
  ['storage',/^(self_storage|self_storage_facility|storage_facility|mini_storage)$/,900,14000,()=>'warehouse',5],
];
const MAPPED=/^(|yes|building|unknown|commercial|retail|shop|store|medical|industrial|warehouse|service)$/,HOME=/^(house|garage|shed|townhouse|apartment|mobilehome|barn)$/,OPEN=/^(pad|retail|strip|warehouse|civic|office|mainstreet|bigbox)$/;
const BUSY=/^(trunk|primary|secondary|tertiary)$/,CALLS=/\b(mobile|detail(ing|ers?)?|on demand|towing|consult\w*|corporate|office)\b/;

/** The trade a record belongs to, or null: {type, least, most, kind, storeys}. */
export function premisesTrade(place) {
  if (unfit(place) || !(place.confidence>=.75)) return null;
  const q=TRADES.find(t=>t[1].test(place.category ?? ''));
  return q && !(CALLS.test(fold(place.name)) && !recipeFor(place)?.match)?{type:q[0],least:q[2],most:q[3],kind:q[4],storeys:q[5]}:null;
}
/** What speaks for customers driving up: parking, a paved apron, a main road before it. */
const served=f=>(f.lot?.parking ?? 0)>.08 || Boolean(f.lot?.aisles) || (f.lot?.apron ?? 0)>=10 || BUSY.test(f.road?.cls ?? '') && f.road.dist<42;

/** Whether one building can be the premises of a trade by itself. */
export function takes(r,trade,chain) {
  const {f,b,kind}=r,home=HOME.test(kind);
  if (b.part || r.parts?.solids?.some(s=>s.y0>2.2) || !MAPPED.test(b.kind ?? '') || !home && !OPEN.test(kind) || f.mobile || f.near.touching || f.downtown) return false;
  if (f.area<trade.least || f.area>trade.most || f.levels>trade.storeys || !f.levels && f.height>trade.storeys*4.2+5) return false;
  if (!home) return kind!=='mainstreet' || served(f);
  // Many a business is run from its owner's house: there the map, a chain or the lot has to agree.
  return /^(commercial|retail|shop|store|industrial|warehouse|service)$/.test(b.kind ?? '') || served(f) && (chain || !f.zone.residential && f.area>=110);
}
const NEAR=16;
/** records -> Map record -> {place, type, kind}: every detached building that a sure record fills. */
export function premisesOf(records,places) {
  const out=new Map(),sure=places.map(place=>({place,trade:premisesTrade(place),chain:Boolean(recipeFor(place)?.match)})).filter(q=>q.trade),hold=new Map();
  // Each record goes to the building it lies in. A pin dropped on the lot goes to the one building beside it, if it is sure and nothing else is about as near.
  for (const q of sure) {
    const {x,z,confidence}=q.place;
    let best=null,least=NEAR,next=Infinity;
    for (const r of records) {
      const [w,n,e,s]=r.b.box;
      if (r.b.part || r.f.area<40 || r.kind==='canopy' || x<w-NEAR-8 || x>e+NEAR+8 || z<n-NEAR-8 || z>s+NEAR+8) continue;
      const d=inside(x,z,r.reg.ring)?0:edgeDistance(x,z,r.reg.ring);
      if (d<least) {next=best?least:Infinity;least=d;best=r;} else next=Math.min(next,d);
    }
    if (!best || least>0 && (confidence<.9 || next<least+7) || !takes(best,q.trade,q.chain)) continue;
    if (!hold.has(best)) hold.set(best,[]);
    hold.get(best).push({...q,d:least});
  }
  const rank=q=>q.place.confidence+(q.chain?1:0)-q.d*.03;
  for (const [r,found] of hold) {
    found.sort((a,b)=>rank(b)-rank(a) || (a.place.id<b.place.id?-1:1));
    const {place,trade,chain}=found[0];
    // Another chain of such a trade at the same address, or a row of shops: neither has the building to itself.
    if (sure.some(q=>q.chain && q.place!==place && inside(q.place.x,q.place.z,r.reg.ring) && !sameBusiness(q.place,place) && recipeFor(q.place)!==recipeFor(place))) continue;
    if (!chain && r.kind==='strip' && r.f.len>34 && !/^(carwash|storage|motel)$/.test(trade.type)) continue;
    out.set(r,{place,type:trade.type,kind:trade.kind(r.f.area)});
  }
  return out;
}
