// What a footprint is. Pure: takes a feature record built in plan.js, so it can be tested alone.
import {smallCommercial} from './commercial.js';
import {WORSHIP} from './worship.js';
import {floorHeight,floorsIn} from './floors.js';
const HOUSE=/^(house|detached|bungalow|cabin|farm|residential_house|villa|static_caravan|ger|stilt_house)$/;
const ROW=/^(semidetached_house|terrace|terraced|semi|duplex|townhouse)$/;
const APARTMENT=/^(apartments|dormitory|residential_apartments|condominium)$/;
const GARAGE=/^(garage|garages|carport)$/;
const SHED=/^(shed|hut|outbuilding|sty|stable|boathouse|allotment_house|kiosk|shelter|toilets|service|transformer_tower|guardhouse|bunker)$/;
const SCHOOL=/^(school|university|college|kindergarten|education|library)$/;
const CIVIC=/^(civic|government|public|fire_station|post_office|hospital|medical|museum|transportation|train_station|military|entertainment|sports_hall|sports_centre|stadium|grandstand|pavilion)$/;
const INDUSTRIAL=/^(industrial|warehouse|factory|manufacture|hangar|agricultural|barn|farm_auxiliary|silo|storage_tank|cowshed|slurry_tank)$/;
const RETAIL=/^(retail|shop|supermarket|mall|store)$/;
const COMMERCIAL=/^(commercial|hotel|motel|office)$/;

export const FAMILY={greenhouse:'outbuilding',house:'house',garage:'outbuilding',shed:'outbuilding',rowhouse:'row',tripledecker:'row',townhouse:'row',
  mobilehome:'house',apartment:'multi',midrise:'facade',tower:'facade',office:'facade',hotel:'facade',parking:'deck',
  strip:'retail',retail:'retail',bigbox:'retail',pad:'retail',canopy:'canopy',mainstreet:'retail',
  warehouse:'industrial',barn:'industrial',school:'civic',civic:'civic',church:'church',tank:'tank'};

/** Kinds of home and what stands beside them. */
const HOMELY=new Set(['house','tripledecker','rowhouse','townhouse','garage','shed']);
/**
 * What a footprint is, the same from every tile that sees it. Each tile reads its own share of the laser survey, so a home by a seam can be
 * measured from one side and not from the other: which kind of home it is, is told from what both have, the map's own height and floors.
 * The survey still gives the storeys and the roof of what is built.
 */
export function kindOf(f,mapped=0) {
  const kind=classify(f);
  if (!HOMELY.has(kind)) return kind;
  const plain=classify({...f,height:mapped,seen:undefined});
  return HOMELY.has(plain)?plain:kind;
}

/**
 * f: {area, len, wid, fill, verts, height (0 unknown), levels, kind, part, round,
 *  zone:{residential,commercial,retail,industrial,education,religious,medical},
 *  near:{count, medianArea, bigger (a building >=1.6x within 25 m), gap (m to nearest), touching, houses},
 *  lot:{parking (0..1 share of perimeter on a lot), aisles}, road:{cls, dist}, alley:boolean,
 *  dense:boolean, downtown:boolean, region:{biome,...}}
 */
export function classify(f) {
  const {area,len,wid,kind,zone,near,lot,road,region}=f,ratio=len/Math.max(1,wid);
  const floors=f.levels || (f.height?Math.max(1,Math.round(f.height/3.4)):0);
  const homely=zone.residential || (!zone.commercial && !zone.retail && !zone.industrial && !zone.education &&
    /residential|living_street|unclassified|tertiary|unknown|track|driveway|alley/.test(road.cls));
  // A true circle that stands alone and tall is a tank whatever the zone.
  if (f.round && f.verts>11 && area>45 && near.touching===0 && !kind && lot.parking===0 && f.height>5 && (!f.seen || f.seen.ridge-f.seen.eave<4) && !zone.retail && !zone.education) return 'tank';
  if (f.round && area>10 && (/tank|silo/.test(kind) || !kind && !zone.residential && !zone.commercial && !zone.retail && !zone.education && (zone.industrial || near.count<6 && lot.parking===0 && (f.height>5 || area>400)))) return 'tank';
  if (/^(roof|canopy|carport)$/.test(kind)) return 'canopy';
  if (kind==='parking') return 'parking';
  if (kind==='greenhouse' || kind==='glasshouse') return 'greenhouse';
  // A large mapped boathouse or storage shed has a service frontage.
  // Small outbuildings keep the simple shed kit.
  if (area>200 && (kind==='boathouse' || kind==='shed' && zone.industrial)) return 'warehouse';
  if (GARAGE.test(kind)) return area>140?'strip-garage':'garage';
  if (kind==='kiosk' && f.business && area>=24) return 'pad';
  if (SHED.test(kind)) return area>200?'retail':'shed';
  if (WORSHIP.test(kind)) return area<45?'shed':'church';
  if (SCHOOL.test(kind)) return floors>5?'office':'school';
  // Ward blocks and clinics of some size are built like offices, floor over floor. Told by the outline, which every tile has alike.
  if (CIVIC.test(kind)) return floors>5 && !/^(stadium|grandstand)$/.test(kind) || /^(hospital|medical)$/.test(kind) && area>1500?'office':'civic';
  if (INDUSTRIAL.test(kind)) return /barn|farm|cowshed|agri/.test(kind)?'barn':'warehouse';
  if (APARTMENT.test(kind)) return floors>=8?'tower':floors>=5?'midrise':f.area<170 && f.dense?'tripledecker':'apartment';
  if (kind==='hotel' || kind==='motel') return floors>=12?'tower':'hotel';
  if (kind==='clinic' || kind==='medical_office') return 'office';
  if (kind==='office') return floors>=12?'tower':'office';
  if (ROW.test(kind)) return len>26 && near.touching===0?'townhouse':'rowhouse';
  if (HOUSE.test(kind)) return f.mobile?'mobilehome':near.touching>=1 && wid<8.5 && area<190?'rowhouse':'house';
  if (f.part && (floors>=6 || f.tall)) return f.tall>=40 || floors>=12?'tower':'midrise';

  if (area<11) return 'shed';
  if (floors>=12 || f.height>=38) return 'tower';
  const shop=smallCommercial(f);
  if (shop) return shop;
  if (RETAIL.test(kind)) return retail(f,ratio);
  if (COMMERCIAL.test(kind)) return floors>=3?'office':retail(f,ratio);
  if (zone.education && area>420) return 'school';
  if (zone.medical && area>700) return 'office';
  if (f.downtown && !zone.residential && area>120) return floors>=5?(hashy(f)<.55?'office':'midrise'):'mainstreet';

  if (homely || kind==='residential') {
    if (area<64) {
      // Two storeys wall to wall is a small house of a row, whatever stands behind it.
      if (near.touching && f.height>=5.2 && area>26 && f.dense) return 'rowhouse';
      if (near.bigger) return area<24?'shed':'garage';
      return area<26?'shed':near.touching && wid<8?'rowhouse':'house';
    }
    if (f.mobile) return 'mobilehome';
    if (area<150 && len<14.5 && !(f.height>=6.2 && (!f.seen || f.seen.flat)) && near.bigger && near.touching<2 && near.medianArea>0 && area<near.medianArea*.42) return 'garage';
    if (f.dense && area<190 && near.medianArea<190) {
      // Three flats one above the other are New England's, of 1880 to 1930. A mapped height is mostly to the ridge, and a house of two
      // floors under a steep roof reaches nine metres.
      if (region.biome==='northeast' && f.newEngland!==false && (f.levels===3 || !f.levels && f.height>=(f.seen?.flat?8:9.4)) && !(f.seen?.good && !f.seen.flat) && area<150 && wid>6 && near.touching===0) return 'tripledecker';
      if (near.touching>=1 && wid<9) return 'rowhouse';
    }
    if (near.touching>=1 && area<130 && wid<8.2) return 'rowhouse';
    if (area>400) {
      if (floors>=5) return 'midrise';
      // Several big ones of a size about one another, low and without a lot of their own, are homes built wall to wall.
      if (area>560 && near.alike>=3 && area<1500 && lot.parking<=.12 && f.height<11) return 'townhouse';
      if (wid<18.5 && len>27 && ratio>1.75) return f.height>8.6 || lot.parking>.1 || len>75 || wid>15.5?'apartment':'townhouse';
      if (lot.parking>.12 || near.medianArea>430 && area>560) return area>3200 && ratio<2?'school':zone.residential?'apartment':retail(f,ratio);
      if (area>900) return zone.residential?(f.height>6?'apartment':'civic'):area>2600?'warehouse':f.height>7.6?'office':f.dense?'warehouse':'civic';
      if (area>640 && !zone.residential) return f.dense?'mainstreet':'civic';
    }
    return 'house';
  }
  // Walls of two floors are no shed's, however small the footprint: a home of the campus, a stair tower, a wing of the hall beside it.
  // A long narrow one, or one that fills the gap between two halls, is a link, and its height does not say whether it is a wall or a bridge: left as it was.
  const link=area/len<4.6 && len*len>area*3 || near.halls>1,low=area<110 && (link || !(f.seen?.good && f.seen.eave>4.6));
  if (zone.industrial) return low?'shed':area<320 && lot.parking>.1?'retail':'warehouse';
  if (zone.education) return low?'shed':'school';
  if (zone.commercial || zone.retail || lot.parking>.08 || lot.aisles) {
    if (area<55) return 'shed';
    return retail(f,ratio);
  }
  if (area<64) return near.bigger?'garage':'shed';
  if (area<430) return 'house';
  // Big sheds stand alone in the country; in town the same outline is a workshop or a shop.
  if (near.count>7) return f.dense || lot.parking>.05?retail(f,ratio):'warehouse';
  return area<1400 && f.lonely!==false?'barn':area<620?retail(f,ratio):'warehouse';
}

function retail(f,ratio) {
  const {area,wid,lot,zone,height,levels}=f;
  if ((height>=11 || levels>=3) && area>240) return 'office';
  if (area>3000 && wid>38) return lot.parking>.06 || lot.aisles || zone.retail?'bigbox':'warehouse';
  if (f.dense && area<700 && lot.parking<.05) return 'mainstreet';
  if (area<620 && ratio<2.3) return area<75?'shed':'pad';
  if (ratio>2 && wid<36 && area>420 && area<9000) return zone.industrial?'warehouse':'strip';
  if (area<=3000) return hashy(f)<.3 && height>6.5?'office':'retail';
  return 'bigbox';
}
const hashy=f=>((f.seed ?? 0)%997)/997;

const HOUSE_DEFAULT={florida:3.9,desert:3.8,california:4.3,hawaii:4,texas:4.4,southeast:4.6,south:4.8};
/** From this floor area on, one floor of a main street may be a hall up to 14 m high; of 218 shops seen well the others with one row of windows end at 7.1 m. */
const HALL=1200;
/** Plausible storeys and height. typical: {scale} corrects neighbourhoods whose mapped heights are unusable. */
export function massing(kind,f,random,lift=.2,storeysOf=null) {
  const {area,levels,region,seen}=f,mapped=f.height;
  // A measured eave settles the storeys of anything domestic.
  if (seen?.good && storeysOf && ['house','rowhouse','tripledecker','townhouse'].includes(kind)) {
    const e=seen.eave-lift+(seen.flat?-.3:.15);
    // The form is read from all of the roof; the eave alone tells how many floors a tall house has.
    if (kind==='house' && f.form && !seen.flat) return {storeys:f.form==='two'?Math.max(2,Math.min(3,storeysOf(e))):f.form==='split'?1.5:1,form:f.form,mapped:0,seen:true};
    return {storeys:kind==='house' && !seen.flat?Math.min(3,storeysOf(e)):Math.max(1,Math.min(5,Math.round(e/2.95))),mapped:0,seen:true};
  }
  const warm=HOUSE_DEFAULT[region.biome];
  if (kind==='house' && f.form) return {storeys:f.form==='two'?Math.max(2,Math.min(3,levels || 2)):f.form==='split'?1.5:1,form:f.form,mapped:0};
  if (kind==='house') {
    if (levels) return {storeys:Math.min(3,levels),mapped};
    let h=mapped;
    if (!h || h<2.4 || h>12.5) {
      h=area<120?(f.dense?6.6:4.2):warm?(random()<(region.biome==='florida' || region.arid?.16:.35)?6.4:warm):random()<.5?6.3:4.4;
    }
    let storeys=h<4.45?1:h<5.35?1.5:h<8.1?2:f.dense?2.5:2;
    if (warm && storeys===1.5) storeys=h>5.1 && area<190?2:1;
    if (storeys===1.5 && (area>255 || area<90)) storeys=area<90?2:1;
    else if (storeys===1.5 && random()<.42) storeys=h<4.85?1:2;
    return {storeys,mapped:h};
  }
  if (kind==='tripledecker') return {storeys:levels || (f.height>0 && f.height<7?2:3),mapped};
  if (kind==='rowhouse') return {storeys:Math.min(4,levels || (f.height>3?Math.max(1,Math.min(4,Math.round(f.height/3.2))):f.adjacentLevels ?? f.rowStoreys ?? 2)),mapped};
  if (kind==='townhouse') return {storeys:levels || (!mapped && f.adjacentLevels) || (f.height>8.4?3:f.height && f.height<4.2?1:2),mapped};
  if (kind==='apartment' && seen) {
    const e=seen.good && !seen.flat && seen.ridge-seen.eave<5?seen.eave-.2:seen.flat?f.height-.6:seen.ridge-1.6;
    return {storeys:Math.max(1,Math.min(7,Math.round(e/2.95))),mapped,seen:true};
  }
  if (kind==='apartment') return {storeys:Math.max(2,Math.min(7,levels || (f.height>4?Math.round((f.height-.6)/3):area>900?3:2))),mapped};
  if (kind==='mobilehome' || kind==='shed' || kind==='garage' || kind==='strip-garage') return {storeys:1,mapped:Math.min(mapped || 0,5)};
  if (kind==='tower' || kind==='midrise' || kind==='office' || kind==='hotel') {
    const per=kind==='office' || kind==='tower' && !f.residentialTower?3.8:3.15;
    let storeys=levels || (f.height?Math.max(1,Math.round(f.height/per)):0);
    if (!storeys) storeys=kind==='tower'?14:kind==='midrise'?6:f.typical?Math.max(1,Math.min(8,Math.round(f.typical/per))):area<500?2:f.downtown?2+Math.floor(random()*3):1+Math.floor(random()*2);
    const height=f.height>storeys*2.5 && f.height<storeys*5.5?f.height:storeys*per+1;
    return {storeys,mapped:height,height};
  }
  if (kind==='parking') return {storeys:levels || (f.height>3?Math.max(1,Math.round(f.height/3.2)):area>2500?4:2),mapped};
  if (kind==='mainstreet') {
    // How high a shop is that was clearly seen: its level deck, or the middle of a roof without one deck over most of it (plan.js), half a metre over it.
    const clear=seen?.good && (seen.flat && seen.deck || seen.mid);
    if (f.cornice && !clear) return {...f.cornice,mapped};
    const tall=f.height || (f.typical?Math.min(12,f.typical*(.85+random()*.25)):0),s=f.cornice?.storeys || levels || (!mapped && f.adjacentLevels) || (tall?Math.max(1,Math.min(5,Math.round((tall-.6)/3.9))):f.region.arid || f.region.warm?1+Math.floor(random()*1.4):1+Math.floor(random()*1.9));
    // One level deck over most of the footprint is how high it is: a hall on one tall floor, or more floors than the map counts.
    if (clear) {
      const h=clear,most=s===1 && h<14 && area>HALL || h<s*6.2+1.5?s:Math.min(12,Math.round((h-.6)/3.9));
      // Floors guessed from a height on the map far over the deck, or counted for a house that is no longer there or never was: the deck tells.
      const n=h>most*(levels?2.5:3)?most:Math.max(1,Math.round((h-.6)/3.9));
      // Rows of windows: what the map counted where that holds, else the count on photographs, which goes by h and up to 22 m.
      if (h>n*(levels?2.5:3)) return {storeys:n,floors:levels && n===levels || h>22?n:Math.min(n,floorsIn(h,floorHeight(kind))),mapped,height:h+.45,seen:true}; // the wall stands .95 over the roof, and h is .5 over it
    }
    // Older attached shops can have a high sales floor plus a parapet.
    // Keep their measured cornice instead of shortening an entire block
    // at the 5.5 m per floor cutoff.
    const limit=levels>=2 && f.near?.touching && seen && seen.ridge>=tall*.75?s*6.2+1.5:s===1 && seen?.good && seen.flat?6.5:s*5.5;
    // Under a pitched roof the walls end at the eave, whatever the ridge or a mapped height says.
    const high=f.height>=limit && seen?.good && !seen.flat?seen.eave+.5:f.height,height=high>3 && high<limit && high>s*3?high:s*3.8+.9;
    // floors: the rows of windows drawn behind a wall whose floors nobody counted, by the count on photographs; under a pitched roof the height is the
    // ridge and tells nothing new. All else (the height, the look, the signs, the glass round a corner) goes by storeys.
    const floors=f.height && !levels && !(seen?.good && !seen.flat)?Math.min(s,floorsIn(height,floorHeight(kind),{cap:5})):s;
    return {storeys:s,floors,mapped,height};
  }
  const base={strip:5.4,retail:5.4,bigbox:8.2,pad:4.9,warehouse:area>2500?9.5:6.2,barn:6,school:area>2500?6.2:4.8,civic:5.6,church:7,canopy:5.2}[kind] ?? 5;
  // A level count describes the occupied floors, not the height of the
  // roof. Keep good returns over a tall single-storey shop or hall.
  let h=seen?.good && mapped>2.4?mapped:levels?Math.max(base,levels*3.9+.8):mapped;
  const top={strip:8.5,retail:10.5,bigbox:13,pad:7.2,warehouse:16,barn:11,school:15,civic:22,church:20,canopy:7.5}[kind] ?? 12;
  const low={strip:4.4,retail:4.4,bigbox:6.8,pad:4.2,warehouse:4.6,barn:4.2,school:4.2,civic:4.2,church:5,canopy:4.6}[kind] ?? 3;
  if (seen && h>2.4) return {storeys:kind==='school' || kind==='civic'?Math.max(1,Math.round((seen.flat || seen.level || seen.eave<h*.55?h:seen.eave)/4.4)):1,mapped,height:Math.max(2.8,Math.min(40,h)),seen:true};
  if (!h || h>top*1.6) h=base;
  return {storeys:kind==='school' || kind==='civic'?Math.max(1,Math.round(h/4.4)):1,mapped,height:Math.max(low,Math.min(top,h))};
}
