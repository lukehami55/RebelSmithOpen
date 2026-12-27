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
  ['storage',/^(self_storage|self_storage_facility|storage_facility|mini_storage)$/,900,14000,()=>'warehouse',8],
];
const MAPPED=/^(|yes|building|unknown|commercial|retail|shop|store|medical|industrial|warehouse|service)$/,HOME=/^(house|garage|shed|townhouse|apartment|mobilehome|barn)$/,OPEN=/^(pad|retail|strip|warehouse|civic|office|mainstreet|bigbox)$/;
const BUSY=/^(trunk|primary|secondary|tertiary)$/,CALLS=/\b(mobile|detail(ing|ers?)?|on demand|towing|consult\w*|corporate|office)\b/;

/** The trade a record belongs to, or null: {type, least, most, kind, storeys}. */
export function premisesTrade(place) {
  if (!(place.confidence>=.75)) return null;
  const q=TRADES.find(t=>t[1].test(place.category ?? ''));
  return q && !unfit(place) && !(CALLS.test(fold(place.name)) && !recipeFor(place)?.match)?{type:q[0],least:q[2],most:q[3],kind:q[4],storeys:q[5]}:null;
}
/** What speaks for customers driving up: parking, a paved apron, a main road before it. */
const NAMED={carwash:/\b(car ?wash|auto ?wash|carwash)\b/,storage:/\bstorage\b/,motel:/\b(motel|motor (inn|lodge|court))\b/};
const served=f=>(f.lot?.parking ?? 0)>.08 || Boolean(f.lot?.aisles) || (f.lot?.apron ?? 0)>=10 || BUSY.test(f.road?.cls ?? '') && f.road.dist<42;

/** Whether one building can be the premises of a trade by itself. */
export function takes(r,trade,chain,surely=false) {
  const {f,b,kind}=r,home=HOME.test(kind);
  if (b.part || r.parts?.solids?.some(s=>s.y0>2.2) || !MAPPED.test(b.kind ?? '') || !home && !OPEN.test(kind) || f.mobile || f.near.touching || f.downtown) return false;
  if (f.area<trade.least || f.area>trade.most || f.levels>trade.storeys || !f.levels && f.height>trade.storeys*4.2+5) return false;
  if (!home) return kind!=='mainstreet' || served(f);
  // Many a business is run from its owner's house: there the map, a chain or the lot has to agree.
  return /^(commercial|retail|shop|store|industrial|warehouse|service)$/.test(b.kind ?? '') || surely || served(f) && (chain || !f.zone.residential && f.area>=110);
}
const DESKS=/attorney|lawyer|legal_|law_firm|account(ant|ing)|tax_service|bookkeep|insurance|financ|mortgage|consult|employment|staffing|software|information_technology|marketing|advertis|real_estate|notary|counsel|psycholog|therap|doctor|physician|dentist|dental|clinic|health|hospice|professional_service|title_company|architect|engineer|property_management|nonprofit|charity/;
const COUNTERS=/restaurant|cafe|coffee|bakery|(^|_)(bar|store|shop|salon|market|grocery|supermarket|pharmacy|boutique|gym|laundry|laundromat|cleaner|cleaning_shop)(_|$)/;
/** Whether a detached building is full of desks: many firms listed within its walls and hardly a counter among them. */
export function fullOfDesks(r,places) {
  const {f,b,kind}=r;
  if (b.part || !/^(retail|strip|bigbox|warehouse|mainstreet)$/.test(kind) || !/^(|yes|building|unknown|commercial|medical)$/.test(b.kind ?? '') || f.area<400 || f.near.touching || f.downtown) return false;
  let desks=0,counters=0;
  for (const p of places) {
    if (!(p.confidence>=.75) || p.x<b.box[0] || p.x>b.box[2] || p.z<b.box[1] || p.z>b.box[3] || !inside(p.x,p.z,r.reg.ring)) continue;
    const cat=p.category ?? '';
    if (COUNTERS.test(cat)) counters++; else if (DESKS.test(cat)) desks++;
  }
  return desks>=5 && desks>=counters*5;
}
const LESSONS=/^(public_|private_|charter_)?(elementary_|middle_|high_|junior_high_|primary_)?school$/;
/** Whether an untagged big detached building is a school: one is recorded within its walls, by name and by trade, and no row of counters. */
export function schoolHouse(r,places) {
  const {f,b,kind}=r;
  if (b.part || !/^(warehouse|bigbox|strip|retail|office|mainstreet|civic)$/.test(kind) || !/^(|yes|building|unknown)$/.test(b.kind ?? '') || f.area<1500 || f.area>40000 || f.near.touching || f.downtown || f.levels>4) return false;
  let found=false,counters=0;
  for (const p of places) {
    if (!(p.confidence>=.75) || p.x<b.box[0] || p.x>b.box[2] || p.z<b.box[1] || p.z>b.box[3] || !inside(p.x,p.z,r.reg.ring)) continue;
    const cat=p.category ?? '';
    if (COUNTERS.test(cat)) counters++;
    if (LESSONS.test(cat) && p.confidence>=.85 && /\b(school|academy|elementary)\b/.test(fold(p.name)) && !/\b(driving|dance|music|bus|beauty|district|martial|swim|sunday)\b/.test(fold(p.name))) found=true;
  }
  return found && counters<2;
}
const NEAR=16;
function address(records,{x,z}) {
  let best=null,least=NEAR,next=Infinity;
  for (const r of records) {
    const [w,n,e,s]=r.b.box;
    if (r.b.part || r.f.area<40 || r.kind==='canopy' || x<w-NEAR-8 || x>e+NEAR+8 || z<n-NEAR-8 || z>s+NEAR+8) continue;
    const d=inside(x,z,r.reg.ring)?0:edgeDistance(x,z,r.reg.ring);
    if (d<least) {next=best?least:Infinity;least=d;best=r;} else next=Math.min(next,d);
  }
  return {best,least,next};
}

/** records -> Map record -> {place, type, kind}: every detached building that a sure record fills. */
export function premisesOf(records,places) {
  const out=new Map(),sure=[],candidates=[],hold=new Map();
  for (const place of places) {
    const trade=premisesTrade(place),use=wholeUse(place);
    if (!trade && !use) continue;
    const near=address(records,place);
    if (trade) sure.push({place,trade,near,chain:Boolean(recipeFor(place)?.match)});
    if (use) candidates.push({place,use,near});
  }
  // Each record goes to the building it lies in. A pin dropped on the lot goes to the one building beside it, if it is sure and nothing else is about as near.
  for (const q of sure) {
    const {confidence}=q.place;
    const {best,least,next}=q.near;
    if (!best || least>0 && (confidence<.9 || next<least+7) || !takes(best,q.trade,q.chain,
      // A sure pin within the walls and the trade in the very name: nobody washes cars in a living room.
      // Nor does a chain with a drive-through or pumps keep house: its record inside an outline of a shop's size settles it.
      (least===0 || best.f.area>=180) && confidence>=.9 && (NAMED[q.trade.type]?.test(fold(q.place.name)) || least===0 && q.chain && best.f.area>=150 && Boolean(recipeFor(q.place)?.drive || recipeFor(q.place)?.fuel)))) continue;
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
  // A clinic in a strip centre or a wash at a filling station is a tenant.
  // Only a place that accounts for the whole building can replace its guessed use.
  for (const {place,use,near} of candidates) {
    const {best:r,least,next}=near;
    // Public entrances and car lots often have the pin on the apron.
    // A pin outside requires extra clearance from the runner-up.
    if (!r || next<least+3 || least>0 && (place.confidence<.9 || next<least+7 ||
        least>(use===LIBRARY || use===DEALER && r.f.area>=900?10:4))) continue;
    const other=out.get(r);
    if (other && !(other.type==='tyres' && use===DEALER && (sameBusiness(other.place,place) || showroom(r,place)))) continue;
    if (fits(r,use,place,places,least)) {
      const kind=use===CLINIC && (r.f.height>11 || r.f.levels>2)?'office':use.kind;
      out.set(r,{place,type:use.type,kind,inferred:true});
    }
  }
  return out;
}

// A library can sit on a campus and a clinic can look like a shop. Bound
// each use by the size and height its kit can represent, even on a named lot.
const LIBRARY={type:'library',kind:'civic',min:125,max:11000,top:22,name:/\blibrar(y|ies)\b/};
const CLINIC={type:'clinic',kind:'civic',min:160,max:5500,top:17,name:/\b(clinics?|health|medicine|medical|pediatrics?|dialysis|kidney|urgent care|family care)\b/};
const DEALER={type:'dealer',kind:'retail',min:150,max:9000,top:10,name:/\b(autos?|automotive|motors?|cars?|sales|dealership)\b/};
const STORE={type:'storage',kind:'warehouse',min:420,max:14000,top:27,name:/\b(storage|stor|mini warehouses?)\b/};
const WASH={type:'carwash',kind:'pad',min:85,max:1400,top:8,name:/\b(car ?wash|auto ?wash|wash and vac|laser wash)\b/};
const USES=new Map([
  ['library',LIBRARY],['public_library',LIBRARY],
  ['auto_dealer',DEALER],['used_auto_dealer',DEALER],['car_dealer',DEALER],['used_car_dealer',DEALER],
  ['car_wash',WASH],['self_storage',STORE],['self_storage_facility',STORE],
  ['medical_clinic',CLINIC],['public_health_clinic',CLINIC],['pediatric_clinic',CLINIC],
  ['dialysis_clinic',CLINIC],['urgent_care_clinic',CLINIC],['primary_care_or_general_clinic',CLINIC],
  ['emergency_or_urgent_care_facility',CLINIC],
]);

function wholeUse(p) {
  const use=USES.get(p.category);
  if (!use || !(p.confidence>=.85) || !p.name) return null;
  const name=fold(p.name);
  if (/\b(former|mobile|consulting|association|corporate|administration|headquarters|on demand|telemedicine|little free|bookmobile|detailing|supplies|equipment|parts|wholesale|rental)\b/.test(name)) return null;
  return use;
}

// A service department can be separately listed on the forecourt of a
// large retail showroom. A used-car listing alone never displaces a shop.
function showroom(r,place) {
  return place.category==='auto_dealer' && place.confidence>=.9 && r.f.area>=900 &&
    (r.b.kind==='retail' || served(r.f) && r.f.zone.commercial);
}

function fits(r,use,place,places,d) {
  const {b,f,kind}=r,tag=b.kind ?? '';
  if (r.parts || r.wharf || f.mobile || f.area<use.min || f.area>use.max ||
      f.height>use.top || f.levels*3>use.top || f.near.touching || f.downtown) return false;
  if (!MAPPED.test(tag) && tag!=='office' && !(use===LIBRARY && /^(education|public|civic)$/.test(tag)) &&
      !(use===CLINIC && /^(clinic|medical_office)$/.test(tag))) return false;
  if (!HOME.test(kind) && !OPEN.test(kind) && kind!=='school') return false;
  if (r.storage || use===CLINIC && kind==='office' && (f.business==='medical' || f.zone.medical || tag==='medical')) return false;
  const named=b.name && (sameBusiness(b,place) || use.name.test(fold(b.name)) && use!==DEALER);
  if (b.name && !named) return false;
  const explicit=use.name.test(fold(place.name)),lot=served(f) || /^(commercial|industrial|retail|public|civic)$/.test(tag) || f.zone.industrial || f.zone.commercial || f.zone.retail;
  if (!named && !explicit && !(use===DEALER && (showroom(r,place) || place.category==='auto_dealer' && f.area>=460 && lot && !d))) return false;
  if (!named && (HOME.test(kind) || d) && !lot && (f.zone.residential || place.confidence<.9 || !explicit)) return false;
  if ((use===DEALER || use===WASH) && (f.levels>2 || f.wid<5)) return false;
  if (use===DEALER && f.area<300 && !(lot || named || /\b(auto|car) sales\b/.test(fold(place.name)))) return false;
  // Doctors in the practice, service at the dealership and rental trucks
  // at a storage building are compatible. An unrelated counter is not.
  let unknown=0;
  for (const q of places) {
    if (q===place || !(q.confidence>=.7) || q.x<b.box[0] || q.z<b.box[1] || q.x>b.box[2] || q.z>b.box[3] || !inside(q.x,q.z,r.reg.ring)) continue;
    const c=q.category ?? '';
    if (sameBusiness(q,place) || /^(atm|vending_machine_supplier|parking|package_locker)$/.test(c)) continue;
    if (use===CLINIC && /health|medical|clinic|pediatric|physician|doctor|medicine|nephrolog|therapy|surgery|family_practice|psychiatr|outpatient|counseling/.test(c)) continue;
    if (use===DEALER && showroom(r,place) && /^(automotive_repair|tire_dealer_and_repair|oil_change_station)$/.test(c)) continue;
    if (use===STORE && /truck_rental|moving_company|storage_facility/.test(c)) continue;
    if (use===LIBRARY && /library|public_plaza|farmers_market/.test(c)) continue;
    if (COUNTERS.test(c) || USES.has(c) || /gas_station|repair|hotel|school|church|museum|government|bank|auto_parts/.test(c) || ++unknown>1) return false;
  }
  return true;
}
