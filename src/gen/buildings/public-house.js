// Small public buildings that an outline alone passes for homes: the office and clubhouse of an apartment complex, a lodge, a library, a shop by
// the road. A sure record within the walls says so. Pure: map data only, the same from every tile.
import {fold,unfit} from '../brands/names.js';
import {inside} from './poly.js';

const HOME=/^(house|garage|townhouse|rowhouse|apartment|mobilehome)$/,PLAIN=/^(|yes|building|unknown|commercial|retail|public)$/;
const COMPLEX=/^(apartment_agent|apartments?|apartment_complex|condominiums?|retirement_home|senior_living_facility|student_housing)$/;
const HALL=/^(community_center|senior_center|social_or_community_service|social_club|veterans_organization|fraternal_organization|library|public_library|museum|history_museum|art_museum|town_hall|city_hall|visitor_center|tourist_information|swimming_pool|community_services?|funeral_home|funeral_service|animal_hospital|veterinarian)$/;
const NAMED=/\b(library|museum|club ?house|community (center|hall|building)|(city|town|village|township|grange) hall|visitors? center|senior center|(elks|moose|eagles|masonic|odd fellows) (lodge|hall|temple)|american legion|vfw)\b/;
const DESKS=/attorney|lawyer|legal|account|tax_|insurance|financ|mortgage|real_estate|title_|architect|engineer|dent|clinic|doctor|physician|health|optometr|chiropract|therap|counsel|bank|credit_union|laborator|_lab$/;
const COUNTER=/(^|_)(restaurant|cafe|coffee|bakery|bar|pub|brewery|store|shop|salon|barber|market|grocery|supermarket|pharmacy|boutique|gym|laundry|laundromat|dry_cleaning|glass|hardware|tires?|repair|rental|supply|dealer|florist|flowers|antiques?|gallery|gifts?|deli|parlor|studio|printing)(_|$)/;
// Such firms are run from home, or have only their desk there, whatever trade the record gives.
const ROVING=/\b(mobile|on demand|consult\w*|contract(or|ing)|cleaning|landscap\w*|lawn|photograph\w*|llc|roofing|plumbing|handyman|catering|bounce)\b/;

const LAW=/\b(pllc|law|attorneys?)\b/;

/**
 * A long block two floors high and only two rooms deep, outside every shopping zone, with no shop on record in it, is no row of shops but one
 * of flats or of a resort: the cars that stand nose-in along it are those of the people who sleep there. Such a one has a lawn on some side;
 * a freight shed has none.
 */
function quietBlock({f,b,reg,biz,face},places) {
  return !b.part && !b.name && /^(|yes|building|unknown)$/.test(b.kind ?? '') && f.height>=6.4 && f.height<11 && f.wid<=13.5 && f.len>=27 && !f.near.touching && !(f.zone.commercial || f.zone.retail || f.zone.industrial) && face?.sides.some(s=>s.green>=.5) &&
    !biz?.tenants?.length && !places.some(p=>p.name && p.x>=b.box[0] && p.x<=b.box[2] && p.z>=b.box[1] && p.z<=b.box[3] && inside(p.x,p.z,reg.ring));
}
/**
 * What a building taken for a home is by the records within its walls, or null: {kind, use, place}. On a street of homes, by the map's own word,
 * nothing but the name of the building itself or an apartment office counts: many a business is registered where its owner lives.
 */
export function publicUse(r,places) {
  const {f,b,kind,face}=r;
  if (kind==='strip') return quietBlock(r,places)?{kind:'apartment',use:'flats',place:null}:null;
  if (b.part || !HOME.test(kind) || !PLAIN.test(b.kind ?? '') || f.mobile || f.near.touching || f.area<85 || f.area>1600 || f.height>13 || f.levels>3) return null;
  if (b.name && NAMED.test(fold(b.name)) && f.area>=110) return {kind:'civic',use:'hall',place:null};
  const found=places.filter(p=>p.confidence>=.9 && p.name && p.x>=b.box[0] && p.x<=b.box[2] && p.z>=b.box[1] && p.z<=b.box[3] && inside(p.x,p.z,r.reg.ring))
    .sort((p,q)=>q.confidence-p.confidence || (p.id<q.id?-1:1));
  if (!found.length) return null;
  const complex=found.find(p=>COMPLEX.test(p.category ?? '')),low=(f.seen?.good?f.seen.eave:f.height || 3)<4.7;
  // The office of a complex stands low among its blocks. A pin in one of the blocks makes that a block of flats.
  if (complex) return f.area<140?null:low && f.area<1000?{kind:'civic',use:'clubhouse',place:complex}:f.area>=280?{kind:'apartment',use:'flats',place:complex}:null;
  if (f.zone.residential) return null;
  // Level in the main, with a peak well over its eaves, is an old house with a flat wing.
  const flat=f.seen?.good && f.seen.flat && !(f.seen.ridge-f.seen.eave>3.5),paved=face?.sides.some(s=>s.street?.weight>=.5 && s.street.d<26 && s.green<.4),
    served=f.lot.parking>.08 || f.lot.aisles || f.lot.apron>=7 || f.zone.commercial || f.zone.retail,site=flat || served || paved || f.area>=420;
  // A shop, a society or an undertaker under the steep roof of an old house, or with a floor over it, leaves it looking like the house.
  const old=f.seen?.good && f.seen.eave>5.2 || !flat && (f.height>7.6 || f.seen?.good && f.seen.ridge-f.seen.eave>3 && f.area<420);
  const hall=f.area>=110 && (flat || !old) && found.find(p=>NAMED.test(fold(p.name)) || site && HALL.test(p.category ?? ''));
  if (hall) return {kind:'civic',use:'hall',place:hall};
  const shop=found.find(p=>!unfit(p) && !LAW.test(fold(p.name)) && !ROVING.test(fold(p.name)) && COUNTER.test(p.category ?? '')),desk=found.find(p=>!unfit(p) && !ROVING.test(fold(p.name)) && DESKS.test(p.category ?? ''));
  if (!shop && !desk) return null;
  // Under a pitched roof with a lawn before it a house may as well be a house with a shop in it.
  if (!site || old) return null;
  if (shop) return {kind:f.area>650?'retail':'pad',use:'shop',place:shop};
  return flat || served && f.area>=250?{kind:'office',use:'desks',place:desk}:null;
}
