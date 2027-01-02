import {raisedEntry} from './town-fronts.js';
import {chapters,homeSized,lettersOf,campusAge,campusStoreys,campusUse,towerOver,unseenHeight,unseenRoof,openSides,streetDoor,vaultOf,walkDoors,walkEnd,walkSide} from './campus.js';
import {campusLook,campusRoofing} from './campus-kit.js';
import {kindNear,kindSaid} from './wall-stock.js';
// Plan: observations -> recipes. planBuildings(tile) needs no ground heights: it gives
// every building its regular footprint, class, massing, finishes, pieces and frontage.
// Recipes are plain data; hydrate() adds the frame and random stream for assembly.
import {hashString,hashPoint,rng} from '../../core/rng.js';
import {area as ringArea,cleanRing,inside,centroid,edgeDistance,segmentDistance,orientedBox,frame as makeFrame} from './poly.js';
import {regularize,extentOf} from './regularize.js';
import {decomposeSkew} from './skew.js';
import {worshipSites,worshipStyle} from './worship.js';
import {kindOf,massing,FAMILY} from './classify.js';
import {createContext,lotSides} from './context.js';
import {blocksOf,mallPlan} from './mall.js';
import {roofWings} from './roof-wings.js';
import {biomeGroup,deckTone,districtStyle,roofSample,underTrees,MODELS,ROOF} from './style.js';
import {finishOf} from './finishes.js';
import {giveType,porchSeen,raisedFloor,rowTypeLook,rowYear,townLook,wear} from './types.js';
import {flatLook} from './flats.js';
import {designHouse,designTownhouse,entryOf,floorLift,storeysFor} from './houseplan.js';
import {readRoof,roofSamples} from './read.js';
import {roofUnder} from './roofmasses.js';
import {decompose} from './wings.js';
import {mappedForm,SIDE} from './roof.js';
import {planLandmarks} from '../landmarks/index.js';
import {commercialEvidence,roadPads,historicRows,streetBlock} from './commercial.js';
import {assignPlaces,isFuel,recipeFor,tenant} from '../brands/match.js';
import {rowShell,provesRow,keepAnchor,withoutCounters} from './row-evidence.js';
import {confirmShops} from './confirmed-shops.js';
import {premisesOf,fullOfDesks,schoolHouse} from './premises.js';
import {publicUse} from './public-house.js';
import {namedOnly,tallShops} from './tall-shop.js';
import {fold,sameBusiness,signText,unfit} from '../brands/names.js';
import {stationRoofs} from './stations.js';
import {wharves} from './waterfront.js';
import {recipeById} from '../brands/catalogue.js';
import {brandFinish} from '../brands/finish.js';
import {roofTint,homeTone} from './roofcolour.js';
import {coversOf} from './covers.js';
import {partsOf,planParts,wantsParts,stationOnParts} from './parts.js';
import {settleFootprints} from './giveway.js';
import {planServiceCourts} from './service-courts.js';
import {joinStreet,keepUpperFloors,readFaces,settleFaces,typicalHeights} from './blockface.js';
import {roundOf} from './parts-read.js';
import {apronOf} from './frontwalk.js';
import {capOf,heightOf,seatOf,setCap,twinOf,withoutCap} from './capparts.js';
import {capTones} from './dome.js';
import {blocksNearer,blocksSeen,levelOf,massesOf,massParts,nearer,roofLattice,slopesNearer,STOREY,oneMass} from './masses.js';
import {raise} from './parts-walls.js';
import {towerUse} from './finishes.js';
import {stepShop} from './shop-steps.js';
import {NAMED} from '../../data/lidar/cells.js';
import {blockPitch,deckHall,hallRoof,measuredPitch,notArched,roofLevels} from './massroof.js';
import {deckSeen,deckShown,deckZones} from './deckroof.js';
import {longFront,markStorage,mobileStyle,overWater} from './special.js';
import {measureForm,formOf,settleForms,usualForm,roofNote,likeRoof} from './forms.js';
import {planSkyways} from './skyways.js';
import {planStation,stationName,tradeOf,TRADE_KINDS,plainParts} from './trades.js';
import {project} from '../../core/line.js';
import {fixedOf} from '../../core/fixed.js';
import {approach,bayCentre,driveFront,shopDoor,singleLane,lobbyDoor,apartmentDoor,warehouseOffice,mainFront,pickupWindow} from './frontage.js';
import {ringEdges} from './flat.js';
import {churchEnd,naveEnd} from './sanctuary.js';
import {mainstreetDoor} from './mainstreet.js';
import {freeBlock} from './mainstreet-style.js';
import {goesRound} from './corner-shop.js';
import {shopSide} from './street-wall.js';
import {readPublicWalls} from './public-wall.js';
import {stripDoor} from './shopfront.js';
import {confirmedGone} from './absence.js';
import {venueClaims} from '../venues/find.js';
import {beside} from './claims.js';

const HOMELY=new Set(['house','mobilehome','townhouse','rowhouse','tripledecker','apartment','garage','shed','strip-garage','barn']);
export const RESIDENTIAL=new Set(['house','mobilehome','rowhouse','tripledecker','townhouse','apartment']);
const SLAB=new Set(['florida','desert','california','texas','hawaii','highdesert']);
export const isSlab=region=>SLAB.has(region.biome);
const FLATS=/^(apartments|residential_apartments|condominium|dormitory)$/,REACH_ROAD=44;
const NEW_ENGLAND=new Set([9,23,25,33,44,50]); // state codes of the census
const median=list=>{if (!list.length) return 0;const s=list.slice().sort((a,b)=>a-b);return s[s.length>>1];};
const boxGap=(a,b)=>Math.max(0,Math.max(a[0]-b[2],b[0]-a[2]),Math.max(a[1]-b[3],b[1]-a[3]));
const key=b=>`${b.part?'p':''}${b.id}:${Math.round(b.box[0]*2)},${Math.round(b.box[1]*2)},${b.minHeight}`;
// A circle by its radius: the share of its box a turned rectangle fills can be the same.
const round=b=>{
  if (b.outer.length<8) return false;
  const w=b.box[2]-b.box[0],d=b.box[3]-b.box[1];
  return Math.abs(w-d)<.2*Math.max(w,d) && Math.abs(b.area/(w*d)-.785)<.06 && (roundOf(cleanRing(b.outer,.05))!==null || /tank|silo/.test(b.kind));
};
const measure=b=>{
  const o=orientedBox(b.outer);
  return {len:o.w,wid:o.d,fill:b.area/Math.max(1,o.w*o.d)};
};

function features(b,ctx,shape,tile) {
  const x=(b.box[0]+b.box[2])/2,z=(b.box[1]+b.box[3])/2,m=shape.get(b);
  let touching=0,halls=0,bigger=false,gap=40,count=0;
  const areas=[];
  for (const n of ctx.nearBuildings(x,z,40)) {
    if (n===b || n.id===b.id) continue;
    const nx=(n.box[0]+n.box[2])/2,nz=(n.box[1]+n.box[3])/2;
    if (Math.hypot(nx-x,nz-z)>46) continue;
    count++;
    if (n.area>48) areas.push(n.area);
    const g=boxGap(b.box,n.box);
    if (n.area>=b.area*1.5 && g<13 && n.area>55) bigger=true;
    if (g<3 && n.area>30) {
      let close=Infinity;
      for (const p of n.outer) close=Math.min(close,edgeDistance(p[0],p[1],b.outer));
      for (const p of b.outer) close=Math.min(close,edgeDistance(p[0],p[1],n.outer));
      gap=Math.min(gap,close);
      if (close<.7) touching++;
      if (close<1.5 && n.area>400) halls++;
    }
  }
  const roads=ctx.roadsNear(x,z,REACH_ROAD+Math.max(m.len,10)/2);
  const main=roads.filter(r=>r.weight>=.35).sort((a,b2)=>a.d/a.weight-b2.d/b2.weight)[0];
  let alike=0;
  if (b.area>560 && b.area<1500) for (const q of ctx.nearBuildings(x,z,90)) if (q!==b && Math.hypot((q.box[0]+q.box[2])/2-x,(q.box[1]+q.box[3])/2-z)<90 && q.id!==b.id && !q.name && Math.abs(q.area-b.area)<b.area*.3) alike++;
  const aisles=ctx.aislesNear(b.box,20),zone=ctx.zoneAt(x,z),medianArea=median(areas);
  const f={id:b.id,area:b.area,...m,verts:b.outer.length,height:b.height,levels:Math.round(b.levels || 0),kind:b.kind,part:b.part,
    round:round(b),zone,near:{count,medianArea,bigger,gap,touching,halls,alike},lonely:ctx.nearBuildings(x,z,60).size<9 && !(tile.vectors.places ?? []).some(q=>Math.hypot(q.x-x,q.z-z)<80),
    lot:{parking:0,aisles:aisles.length},road:{cls:main?.road.cls==='service'?main.road.service || 'service':main?.road.cls ?? '',dist:main?.d ?? 99},
    alley:roads.some(r=>r.road.service==='alley' && r.d<30),dense:count>=7 && medianArea<165,region:tile.region,x,z,fix:fixedOf(x,z,tile.origin),seed:hashString(String(b.family ?? b.id))};
  let perimeter=0;
  for (let i=0;i<24;i++) {
    const a=i/24*Math.PI*2,rx=x+Math.cos(a)*((b.box[2]-b.box[0])/2+9),rz=z+Math.sin(a)*((b.box[3]-b.box[1])/2+9);
    perimeter+=Number(ctx.inParking(rx,rz));
  }
  f.lot.parking=perimeter/24;
  return {f,roads,aisles};
}

/** Which of the four sides faces the street (or lot). */
function streetSide(kind,reg,box,roads,lots) {
  const f=reg.frame,[u0,v0,u1,v1]=box,[cx,cz]=f.world((u0+u1)/2,(v0+v1)/2),score=[0,0,0,0];
  for (const r of roads) {
    if (!r.weight) continue;
    const dx=r.x-cx,dz=r.z-cz,l=Math.hypot(dx,dz) || 1,[du,dv]=f.localDir(dx/l,dz/l);
    const half=[(u1-u0)/2,(v1-v0)/2,(u1-u0)/2,(v1-v0)/2];
    SIDE.forEach(([nu,nv],i)=>{
      const dot=du*nu+dv*nv;
      if (dot>.35) score[i]+=r.weight*dot*dot*Math.exp(-Math.max(0,l-half[i])/(RESIDENTIAL.has(kind)?13:22));
    });
  }
  if (lots) lots.forEach((s,i)=>{score[i]+=s*(RESIDENTIAL.has(kind)?.12:1.15);});
  // A row of shops opens along its length, never at an end.
  if (kind==='strip' || kind==='bigbox' || kind==='pad' || kind==='retail') {
    const len=[v1-v0,u1-u0,v1-v0,u1-u0],most=Math.max(...len);
    len.forEach((l,i)=>{score[i]*=(l/most)**(kind==='strip'?1.6:kind==='bigbox'?.8:.6);});
  }
  let best=0;
  for (let i=1;i<4;i++) if (score[i]>score[best]) best=i;
  return {side:best,score};
}

/** An unnamed ring of building round a full-size field is a stadium. */
function bowl(b,tile) {
  if (b.kind || b.area<5000) return false;
  const found=(tile.vectors.pitches ?? []).some(p=>p.box[0]>b.box[0] && p.box[2]<b.box[2] && p.box[1]>b.box[1] && p.box[3]<b.box[3] && Math.abs(ringArea(p.outer))>3800 && inside((p.box[0]+p.box[2])/2,(p.box[1]+p.box[3])/2,b.outer));
  if (found) b.kind='stadium';
  return found;
}
/** A big hall that a place record, or its own name, calls an arena. */
function arena(b,tile) {
  if (b.area<3500 || b.parts || !/^(|undefined|null|school|university|college|civic|public|sports_centre|sports_hall|entertainment|event_venue|arena)$/.test(`${b.kind ?? ''}`)) return false;
  const found=/\b(arena|coliseum|field ?house)\b/i.test(b.name ?? '') && !/garage|parking|hotel|inn\b/i.test(b.name) || (tile.vectors.places ?? []).some(p=>/^(stadium_arena|arena|basketball_stadium|hockey_arena)$/.test(p.category) && p.confidence>.75 && inside(p.x,p.z,b.outer) && !(b.holes ?? []).some(h=>inside(p.x,p.z,h)));
  if (!found) return false;
  // Halls with lower wings about them read better as the masses the survey saw than under one great roof.
  const o=orientedBox(b.outer);
  if (b.area<o.w*o.d*.74) return false;
  b.kind='stadium';
  return true;
}
/** A line round a whole ground whose stands are mapped too is the ground, not a building. */
const grounds=(b,list)=>b.kind==='stadium' && b.area>5000 && list.reduce((t,o)=>o!==b && /^(stadium|grandstand)$/.test(o.kind) && o.area<b.area && inside(...o.outer.reduce((m,q)=>[m[0]+q[0]/o.outer.length,m[1]+q[1]/o.outer.length],[0,0]),b.outer)?t+o.area:t,0)>b.area*.25;
const cache=new WeakMap();

/** -> {buildings:[recipe], frontage:[...], byId:Map} */
export function planBuildings(tile) {
  if (tile.buildingPlan) return tile.buildingPlan;
  if (cache.has(tile)) return cache.get(tile);
  planSkyways(tile);
  const absent=new Set(tile.lidar?.stats?.absentBuildings ?? []),removed=new Set();
  // Read the mapped outline before street clearance can trim it.
  if (absent.size) for (const b of tile.vectors.nearBuildings ?? tile.vectors.buildings)
    if (absent.has(b.id) && !b.parts && confirmedGone(b,tile)) removed.add(b);
  const gone=settleFootprints(tile),ctx=createContext(tile),owned=new Set(tile.vectors.buildings.map(key));
  planLandmarks(tile);
  // Stands, and buildings that start above the ground, are drawn by the parts kit whether or not anyone drew them as parts.
  for (const list of [tile.vectors.buildings,tile.vectors.nearBuildings ?? []]) for (const b of list) if (b.minHeight>2.2 && !/^(roof|canopy|carport)$/.test(b.kind) && b.height>b.minHeight+1 && !b.parts) b.parts=[{...b,part:true,parentId:b.id}];
    else if ((/^(stadium|grandstand)$/.test(b.kind) || bowl(b,tile) || arena(b,tile)) && !b.parts && b.area>700) b.parts=[{...b,part:true,parentId:b.id,height:b.height || (b.levels?b.levels*3.8:13)}];
  const list=[...(tile.vectors.nearBuildings ?? tile.vectors.buildings)],have=new Set(list.map(key));
  for (const b of tile.vectors.buildings) if (!have.has(key(b))) list.push(b);
  const sites=worshipSites(list,tile.vectors.places,tile.lidar?.roofs,false,tile.vectors.zones);
  const shape=new Map(list.map(b=>[b,measure(b)]));
  const downtown=list.filter(b=>b.height>26 || b.levels>=8 || b.parts?.some(q=>q.height>26)).length>=4;
  // Stands about a field are the venue kit's, whichever tile they lie in.
  const records=[],venue=venueClaims(tile);
  for (const b of list) {
    // Gone since it was mapped.
    if (gone.has(b) || b.towerReplacement || b.area<5.5 || b.outer.length<3 || removed.has(b) && !b.parts || tile.uprightBuildings?.has(b.id) || venue.has(b.id) || grounds(b,list)) continue;
    const r=features(b,ctx,shape,tile);
    // Overture heights can themselves be derived from the old USGS cloud.
    const stale=absent.has(b.id) && !b.parts;
    if (stale) r.f.height=0;
    r.b=b;r.f.downtown=downtown;r.unseen=stale;
    r.reg=regularize(b.outer);
    if (r.reg.ring.length<3 || Math.abs(ringArea(r.reg.ring))<4) continue;
    if (!r.reg.orthogonal && b.area>70 && b.area<1400) skewed(r);
    r.reg.box=extentOf(r.reg.local);
    r.obs=stale?null:readRoof(tile.lidar?.roofs?.[b.id],r.reg.frame,b.area);
    if (r.obs?.loose && b.area>60 && !b.parts) r.obs=roofUnder(r.obs,r.reg.orthogonal?decompose(r.reg.local)?.wings.map(w=>w.rect):null) ?? {...r.obs,loose:null};
    // A mast says nothing about the stands: the survey does.
    if (/^(stadium|grandstand)$/.test(b.kind) && b.parts?.length===1 && r.obs?.cells) {
      const ys=[...r.obs.cells.y].filter(v=>v===v).sort((m,n)=>m-n),top=ys[Math.floor(ys.length*.95)]-r.obs.ground;
      if (ys.length>40 && top>5) {b.parts=[{...b.parts[0],height:top+1}];b.height=Math.min(b.height || Infinity,top+1);}
    }
    r.parts=partsOf(b,r.reg.frame,r.obs);
    if (r.obs) {
      // A flat roof is as high as its main deck; what stands on it is added as pieces.
      const deck=r.obs.levels?.find(l=>l.area>b.area*.18);
      r.f.height=mappedOr(b,r.obs.ridge,deck?deck.y+.5:r.obs.flat?r.obs.good && b.area<110?r.obs.eave+.5:r.obs.ridge:r.obs.eave+Math.min(r.obs.ridge-r.obs.eave,b.area<480?9:4.5));r.f.seen={eave:r.obs.eave,ridge:r.obs.ridge,flat:r.obs.flat,good:r.obs.good,deck:deck?.area>b.area*.5?deck.y+.5:0};
      // Storeys counted on a mast or a spire are worthless (far more than any roof here could hold); a mapped count the roof only
      // undershoots (an older or lower survey part, a parapet missed) is kept: num_floors outranks a LiDAR guess at storeys.
      if (r.f.levels && r.f.levels*3.3>r.obs.ridge*2.5+3) r.f.levels=0;
      if (!r.parts) r.f.height=attachedHeight(r.f,b);
      // Crowns alone were seen where it stands: the map knows better how tall it is, and what was read there is no roof.
      if (!r.parts && !r.obs.good && r.obs.confidence<.25 && b.height>0 && b.height<r.f.height*.7 && b.area<900) {r.f.height=b.height;r.f.seen=undefined;r.obs=null;r.crowns=true;}
    }
    if (r.parts) {
      // The largest masses say how tall it is, not its spire.
      r.f.height=Math.max(r.parts.body,...r.parts.solids.filter(s=>s.area>b.area*.22).map(s=>s.y1));
      r.f.levels=0;
    }
    r.f.tall=r.f.height || b.levels*3.6;
    records.push(r);
  }
  markMobileHomes(records);
  // Crowns over a home among homes the survey never saw were the wood that made way for it.
  for (const r of records) if (r.crowns) {
    const by=records.filter(q=>q!==r && q.b.area>85 && Math.hypot(q.f.x-r.f.x,q.f.z-r.f.z)<90);
    if (by.length>2 && by.filter(q=>q.unseen || q.crowns).length>by.length*.6) r.unseen=true;
  }
  // Some sources report heights far above any house. Trust the pattern, not the number.
  // Only house-sized buildings off the main streets are judged, and only they are corrected: a downtown block or a courthouse keeps its height.
  const homely=r=>!r.obs && r.f.height>0 && !r.f.levels && r.f.area>85 && r.f.area<480 && !r.f.downtown && !r.f.near.touching && !r.f.zone.commercial && !r.f.zone.industrial;
  const small=records.filter(r=>homely(r) && r.f.near.count>3).map(r=>r.f.height);
  const dense=records.some(r=>r.f.dense),typical=median(small);
  const expect=({florida:4.6,desert:4.6,california:5,hawaii:4.6,texas:5.2})[tile.region.biome] ?? 5.6;
  const scale=small.length>5 && typical>(dense?10.4:7.6)?expect/typical:1;
  if (scale<1) for (const r of records) if (homely(r) && r.f.height<30) r.f.height*=scale;
  readFaces(records,ctx,tile);
  // What the survey says of the roofs of a campus: whether each slopes.
  const slopes=records.filter(r=>r.obs?.good && r.f.area>160 && (r.f.zone?.campus || /^(university|college|dormitory)$/.test(r.b.kind))).map(r=>({x:r.f.x,z:r.f.z,up:!r.obs.flat && r.obs.pitch>=12}));
  const letters=chapters(records,tile.vectors.places,(r,x,z)=>inside(x,z,r.reg.ring)?0:edgeDistance(x,z,r.reg.ring));
  typicalHeights(records);
  for (const r of records) {
    r.f.rowStoreys=rng(hashPoint(Math.floor(r.f.fix[0]/60),Math.floor(r.f.fix[1]/60),5))()<.3?3:2;
    commercialEvidence(r,ctx,tile);
    const group=tile.housing?.at(r.f.x,r.f.z);
    if (group) r.f.newEngland=NEW_ENGLAND.has(group.state) && group.year<1955;
    r.kind=sites.has(r.b)?'church':kindOf(r.f,r.b.height || 0);
    if (r.kind==='church') r.worship=sites.get(r.b) ?? worshipStyle(r.b);
    else {
      const lower=!r.parts && !HOMELY.has(r.kind);
      if (letters.has(r)) r.b={...r.b,name:letters.get(r)};
      // What is no larger than a home stays one, with the letters on it.
      r.letters=r.kind==='house' && homeSized(r)?lettersOf(r.b.name):null;
      if (!r.letters) readCampus(r,tile,owned.has(key(r.b)),slopes);
      if (lower && !r.campus && r.obs?.good) lowerTo(r,surveyed(r.b,r.obs,r.f.height,r.f.year>tile.lidar?.year));
    }
    if (r.parts && !wantsParts(r.parts,r.b,r.kind)) {
      // One mass: its height is the building's, unless the survey saw it.
      if (r.obs) r.f.height=mappedOr(r.b,r.obs.ridge,r.obs.flat?r.obs.ridge:r.obs.eave+Math.min(r.obs.ridge-r.obs.eave,4.5));
      if (r.obs?.good && !HOMELY.has(r.kind) && !r.campus) lowerTo(r,surveyed(r.b,r.obs,r.f.height,r.f.year>tile.lidar?.year));
      r.parts=null;
    } else if (r.parts && ['house','mobilehome','townhouse','rowhouse','tripledecker','garage','shed','strip-garage','barn'].includes(r.kind)) r.kind='civic';
    r.raw=hashString('m'+(r.b.family ?? r.b.id))%MODELS;
  }
  // Of a row nothing was measured in, the rows about it tell the floors.
  const rows=records.filter(r=>/^(rowhouse|townhouse)$/.test(r.kind)),known=rows.filter(r=>r.obs?.good);
  for (const r of rows) if (!r.obs) {
    const by=known.filter(q=>Math.hypot(q.f.x-r.f.x,q.f.z-r.f.z)<110);
    if (by.length<3) continue;
    r.f.rowPitched=by.filter(q=>!q.obs.flat).length>by.length*.7;
    if (r.f.levels || r.f.height>0) continue;
    const e=median(by.map(q=>q.obs.eave));
    r.f.rowStoreys=e<4.4?1:e<7.4?2:3;
  }
  planServiceCourts(records,tile,ctx);
  settleFaces(records);
  // What halls are of that the map says nothing about, by those next to them that it does.
  const told=records.filter(r=>r.campus?.on).map(r=>({x:r.f.x,z:r.f.z,kind:kindSaid(r.b)})).filter(t=>t.kind!==null);
  for (const r of records) if (r.campus?.age && owned.has(key(r.b))) {
    r.campus.told=r.campus.on?kindNear(told,r.f.x,r.f.z):null;
    streetDoor(r);
    walkDoors(r,tile.vectors.paths,records.filter(q=>q!==r && Math.hypot(q.f.x-r.f.x,q.f.z-r.f.z)<r.f.len/2+q.f.len/2+8).map(q=>q.reg.ring));
    r.campus.open=openSides(r);
  }
  markStorage(records,tile.vectors.places ?? []);
  for (const r of records) if (!r.b.part && !r.parts && r.f.area>60 && overWater(r.b,tile.vectors.water)>.6 && !overWater(r.b,(tile.vectors.decks ?? []).filter(d=>d.outer && d.kind==='pier').map(d=>({...d,holes:d.holes ?? []})))) {r.kind='canopy';r.slips=true;}
  for (const r of records) if (r.campus?.age && r.obs?.cells && owned.has(key(r.b)) && deckSeen(r) && !deckShown(r,tile)) r.obs={...r.obs,noDeck:true};
  // A dome, a shell or a round hall is one piece of its own (capparts.js); the rest of the building is read from the survey without it.
  for (const r of records) if (!r.parts && MASSED.has(r.kind) && !r.b.part && !r.campus?.vault && r.f.area>150 && owned.has(key(r.b)) && r.obs?.cells) r.cap=capOf(r.obs,r.b.outer,r.b.holes ?? []);
  // A dome the map draws gets its top from the survey where that met one.
  for (const r of records) if (r.b.parts?.length && owned.has(key(r.b)) && r.obs?.cells && r.parts?.solids.some(s=>s.shape==='dome' || s.shape==='onion')) {
    for (const s of r.parts.solids) if (s.shape==='dome' || s.shape==='onion') s.y1=domeTop(s,topSeen(r.obs,s),r.parts.solids,()=>toldRight(r.obs,s));
    r.parts.top=Math.max(...r.parts.solids.map(s=>s.y1));
  }
  // Only what this tile draws is cut into masses.
  for (const r of records) if (owned.has(key(r.b))) r.parts=r.cap?capped(r,tile):cutOf(r,tile);
  wharves(records,tile.vectors);
  for (const r of records) if (pumpRoof(r,tile.vectors)) r.kind='canopy';
  stationRoofs(records,tile.vectors.places ?? [],tile.vectors.roads);
  // A congregation's own place record must not turn its hall into a shop.
  const rowsOfShops=trade(records.filter(r=>!r.worship && (!r.campus || r.campus.town)),tile.vectors.places ?? []);
  for (const r of records) if (!r.worship && (!r.campus || r.campus.town)) {const biz=namedOnly(r);if (biz) r.biz=biz;}
  // Shops have headroom: what the survey finds lower than a door is a trellis or a sun roof over tables.
  for (const r of records) if (/^(pad|retail)$/.test(r.kind) && !r.biz && !r.b.name && r.obs?.flat && r.f.height>=2 && r.f.height<2.8 && r.f.area<400) r.kind='canopy';
  // Where no survey was flown the height is a guess from the photo, and shade makes it tall: a shop on its own lot has one storey.
  for (const r of records) if (r.kind==='pad' && r.biz && !r.obs && !(r.f.levels>1) && r.f.height>7 && r.f.area<700) r.f.height=5.6;
  for (const r of records) {
    const brand=r.biz?.anchor?.brand;
    if (!brand || !recipeById(brand)?.bays) keepUpperFloors(r);
  }
  joinStreet(records);
  roadPads(records);
  tallShops(records.filter(r=>!r.worship && !r.campus));
  for (const r of records) if (publicHall(r)) r.f.height=r.mapHeight ?? r.f.height;else keepFront(r);
  for (const r of records) streetBlock(r);
  historicRows(records,tile.housing);
  // A row must not change the use of its neighbour. Resolve it after
  // block-wide decisions, before designing doors or house forms.
  for (const [r,biz] of rowsOfShops) {
    if (!rowShell(r) || r.biz?.fuel || r.biz?.storefront) continue;
    if (keepAnchor(r,biz.tenants,tile.vectors.shopPoints)) {
      r.biz=withoutCounters(r.biz);
      continue;
    }
    r.kind='strip';
    r.biz=biz;
  }
  // Small flat roofs at two heights, once every use is settled: a house of the kit of masses, or a shop of a main street with its fronts. A chain keeps its own form, a small store its windows.
  for (const r of records) if (!r.parts && r.f.area>=NAMED && owned.has(key(r.b)) && r.obs?.good && r.obs.flat && !r.b.part && !r.wharf) {
    if (r.kind==='mainstreet') stepShop(r);
    else if (r.f.area<=700 && MASSED.has(r.kind) && !/^(retail|strip|bigbox)$/.test(r.kind) && !publicHall(r) && !recipeById(r.biz?.anchor?.brand)) {
      // Its own kit draws raised decks already: only what stands clearly nearer to the survey is worth the change.
      const cells=r.obs.cells ?? r.obs.low,m=massParts(r.b,r.reg,{...r.obs,cells},inside,STOREY),up=m && (roofLevels(r)?.raised ?? []);
      if (m && nearer(m,r.obs,cells,r.reg.frame,(u,v)=>up.find(q=>Math.abs(u-q.u)<q.w/2 && Math.abs(v-q.v)<q.d/2)?.y ?? r.f.height-.5,inside)) r.parts=m;
    }
  }
  houseForms(records,tile);
  // Houses with a measured roof come first: the rest are roofed like them.
  const notes=[],rowDoors=[],made=new Map(),seenRoof=r=>r.kind==='house' && Boolean(r.obs?.good);
  for (const r of records) if (seenRoof(r)) {
    const p=planOne(r,tile,ctx,records,owned,rowDoors),note=roofNote(p);
    made.set(r,p);
    if (note) notes.push(note);
  }
  const plans=records.map(r=>made.get(r) ?? planOne(r,tile,ctx,records,owned,rowDoors,notes)).filter(Boolean);
  confirmShops(plans,tile.vectors.places,tile.vectors.shopPoints);
  // Resolve party walls once both sets of tenant positions are available.
  for (const p of rowDoors) p.door=stripDoor(p,tile.vectors.paths ?? []) ?? p.door;
  const covers=coversOf(plans,tile);
  const result={buildings:plans,frontage:plans.map(frontage),byId:new Map(plans.map(p=>[p.id,p])),covers};
  for (const p of plans) strip(p);
  cache.set(tile,result);
  return result;
}

// Parts at different angles: take the main part's direction as the building's own.
function skewed(r) {
  const first=decomposeSkew(r.reg.local);
  if (!first || first.coverage<.88) return;
  const turn=first.wings[0].rot,f=makeFrame(r.reg.frame.cx,r.reg.frame.cz,r.reg.frame.angle+turn);
  r.reg={...r.reg,frame:f,local:r.reg.ring.map(q=>f.local(...q))};
  r.skew={...first,wings:first.wings.map(w=>({...w,rot:w.rot-turn}))};
}

/** The form of every house of the tile (forms.js): a mapped count of floors first, then the survey, then the houses like it. */
function houseForms(records,tile) {
  const homes=records.filter(r=>r.kind==='house' && !r.parts).map(r=>{
    const {f}=r,year=f.year || tile.housing?.at(f.x,f.z).year;
    r.seenSide=streetSide('house',r.reg,r.reg.box,r.roads,null);
    const side=r.front ?? driveFront(r.reg,r.seenSide.side,tile.driveHints?.get(r.b.id));
    const m=r.obs?.own?.length?measureForm(r.obs.own,{area:f.area,wid:f.wid,grade:frontRise(r.obs,r.reg,side,tile)}):null;
    return {r,x:f.x,z:f.z,area:f.area,wid:f.wid,form:m && formOf(m,year)};
  });
  settleForms(homes).forEach((form,i)=>{
    const {r}=homes[i],n=r.f.levels;
    r.f.formFrom=n?'count':homes[i].form?'roof':form?'neighbours':'';
    // A count of floors says nothing of half floors.
    r.f.form=n>=2 && (form==='ranch' || !form)?'two':n===1 && (form==='two' || !form)?'ranch':form;
    if (r.f.form || n || r.obs || r.f.height>=2.4 && r.f.height<=12.5) return;
    // Nothing stood there when the survey flew, so a height as tall as a house of two floors comes from a newer source than the survey.
    if (r.unseen && r.b.height>=7.6 && r.b.height<13) {r.f.form='two';return;}
    const group=tile.housing?.at(r.f.x,r.f.z);
    if (group?.low!==undefined) r.f.form=usualForm(group,r.f.area,rng((r.f.seed^0x2b5f)>>>0)());
    // Of the small low houses of 1932 to 1958 where winters are cold, a good part had rooms under a steep roof.
    if (r.f.form==='ranch' && group.year>=1932 && group.year<1958 && r.f.area<125 && ['northeast','midwest'].includes(biomeGroup(tile.region.biome)) && rng((r.f.seed^0x4ca9)>>>0)()<.4) r.f.form='cape';
  });
  for (const r of records) if (r.obs) delete r.obs.own;
}

const vivid=c=>{const m=Math.max(...c);return m>.02 && (m-Math.min(...c))/m>.3;};
const townHall=p=>/^(townhall|courthouse)$/.test(p.b.kind) || /^(city_hall|town_hall|courthouse|library)$/.test(p.biz?.anchor?.place?.category);
const PUBLIC=/^(public|government|civic|capitol|courthouse|townhall|museum|library|church|cathedral|university|college|school|stadium)$/;
const MASSED=new Set(['office','hotel','midrise','tower','school','civic','bigbox','retail','strip','warehouse','apartment']);
const SHOPS=new Set(['strip','retail','bigbox','pad']);
const COUNTER=/restaurant|eatery|fuel|gas_station|convenience|bank|coffee|grocery|pharmacy|auto_parts/;
const CLINIC=/^(health_care|doctors_office|medical_clinic|dentist|dental_clinic|outpatient_care_facility|specialized_medical_facility|hospital|surgery|urgent_care)$/;
// A pharmacy in a strip centre is retail. Several independent practice
// listings in a detached low block support a shared clinical entrance.
export function clinicalBlock(r,tenants) {
  if (!SHOPS.has(r.kind) || r.b.kind && !/^(commercial|building|yes)$/.test(r.b.kind) ||
      r.f.area<300 || r.f.area>4500 || r.f.height>13 || r.f.levels>3 || r.parts || tenants.length<2) return false;
  let count=0;
  for (const t of tenants) {
    const p=t.place;
    if (t.food || t.brand || COUNTER.test(p.category) || /store|market|shop|retail/.test(p.category)) return false;
    if (p.confidence>=.75 && (CLINIC.test(p.category) || p.kinds?.some(k=>CLINIC.test(k))) &&
        inside(p.x,p.z,r.reg.ring)) count++;
  }
  return count>=2 && count*3>=tenants.length*2;
}
// A freestanding branch can be read as a house. Require the independent
// footprint label and a staffed bank inside it, never just an ATM pin.
export function namedBranch(r,places) {
  if (r.kind!=='house' || r.b.part || !r.b.name || !/^(|building|commercial|yes)$/.test(r.b.kind ?? '') ||
      r.f.area<80 || r.f.area>1500 || r.f.levels>3 || r.f.height>13) return false;
  const key=fold(r.b.name);
  return key.length>=4 && places.some(q=>/^(bank|bank_or_credit_union|credit_union)$/.test(q.category) &&
    q.confidence>=.8 && !unfit(q) && fold(q.name)===key && inside(q.x,q.z,r.reg.ring));
}
// A pharmacy can also list its clinic, and a superstore its optician.
// Require both a matching building label and an interior store listing.
// Preserve the individual listings for the other frontage and site rules.
function namedStore(r,biz) {
  if (!r.b.name || !/^(retail|commercial|medical)$/.test(r.b.kind) ||
      !/^(office|civic|bigbox|retail|pad|warehouse)$/.test(r.kind) ||
      r.f.height>12 || r.b.levels>1 || r.zero) return;
  const name=fold(r.b.name);
  for (const t of biz.tenants) {
    const p=t.place,recipe=recipeById(t.brand);
    if (!recipe?.match?.test(name) || p.confidence<.85 || !inside(p.x,p.z,r.reg.ring) ||
        r.f.area<recipe.fit?.[0] || r.f.area>recipe.fit?.[1]) continue;
    if (recipe.drive && /pharmacy|drugstore/.test(p.category)) r.kind='retail';
    else if (r.b.kind==='retail' && r.f.area>3500 && recipe.fit?.[0]>=1500) r.kind='bigbox';
    else continue;
    biz.anchor=t;
    biz.storefront=true;
    return;
  }
}
// A second named building at a fuel station can be an untagged pump
// roof. Require the *same* operator, a separate station pin, an elongated
// unpartitioned roof and a service way across both ends of its pump row.
export function pumpRoof({b,kind,parts,reg},{places,roads}) {
  if (kind!=='warehouse' || parts || !b.name || b.height || b.levels || b.part ||
      b.holes?.length || b.area<160 || b.area>1000 || !/^(commercial|)$/.test(b.kind)) return false;
  const name=fold(b.name);
  if (!places?.some(q=>q.category==='gas_station' && q.confidence>=.8 &&
      fold(q.name)===name && recipeFor(q)?.fuel && !inside(q.x,q.z,reg.ring) &&
      edgeDistance(q.x,q.z,reg.ring)<40)) return false;
  const o=orientedBox(reg.ring);
  if (o.w<23 || o.d<8 || o.d>18 || o.w/o.d<1.85 || b.area<o.area*.88) return false;
  const f=makeFrame(o.cx,o.cz,o.angle);
  return [-1,1].every(k=>roads?.some(r=>r.cls==='service' && !r.tunnel && !r.bridge &&
    !r.service && r.points?.length>1 && project(r.points,...f.world(k*(o.w/2+4),0))?.distance<4));
}

/** A department store or a warehouse club in a hall of its own, which its outline alone takes for offices. */
function bigStore(r,biz) {
  const t=biz.anchor,brand=recipeById(t?.brand);
  if (!t || r.f.area<2300 || r.f.height>22 || r.f.levels>4 || PUBLIC.test(r.b.kind) || /^(office|industrial|warehouse|hotel|apartments|residential)$/.test(r.b.kind) || !(t.place?.confidence>=.8)) return false;
  return brand?.fit?.[0]>=1500 && r.f.area>=brand.fit[0]*.7 || /^(department_store|superstore|warehouse_store|home_improvement_store)$/.test(t.place.category);
}
/** Whether a listing of rooms speaks for the whole of a building in which others are listed too. */
export function innkeeps(t,r,tenants) {
  if (recipeById(t.brand)?.hotel || r.b.name && sameBusiness({name:r.b.name},t.place)) return true;
  const firms=tenants.filter(o=>o!==t && !o.food && FIRM.test(o.place?.category ?? '')).length;
  return firms<2 || firms<4 && t.place?.confidence>=.9 && INN.test(fold(t.place.name ?? ''));
}
const INN=/\b(inn|hotel|motel|lodge|suites|resort|hostel)\b/;
const FIRM=/attorney|lawyer|legal|law|account|tax|insurance|financ|mortgage|consult|staffing|employment|software|information_technology|marketing|advertis|real_estate|property_management|counsel|psycho|therap|doctor|physician|dent|clinic|health|professional_service|business|corporate|engineer|architect|bank|invest|non_profit|organization|government/;
/** Business records settle what a building is where its outline cannot: one restaurant is no row of shops. */
function trade(records,places) {
  const rows=new Map();
  if (!places.length) return rows;
  for (const r of records) if (namedBranch(r,places)) r.kind='pad';
  const own=premisesOf(records,places);
  for (const [r,q] of own) if (q.kind!==r.kind) {r.kind=q.kind;r.parts=null;}
  for (const r of records) {
    const use=own.has(r)?null:publicUse(r,places);
    if (use) {r.kind=use.kind;r.parts=null;r.publicUse=use.use;}
  }
  const desks=new Set(records.filter(r=>!own.has(r) && fullOfDesks(r,places)));
  for (const r of desks) {r.kind='office';r.parts=null;}
  for (const r of records) if (!own.has(r) && r.kind!=='school' && schoolHouse(r,places)) {r.kind='school';r.parts=null;}
  const given=assignPlaces(records.filter(r=>!r.b.part).map(r=>{
    const b={id:r.b.id,ring:r.reg.ring,box:r.b.box,area:r.f.area,kind:r.kind,name:r.b.name ?? '',height:r.b.height};
    if (!own.has(r) && !desks.has(r) && rowShell(r)) b.readTenants=(tenants,centre)=>{
      if (provesRow(r,tenants)) rows.set(r,{tenants,centre,anchor:null,fuel:false});
    };
    return b;
  }),places);
  for (const r of records) {
    const biz=r.b.part?null:given.get(r.b.id),sole=own.get(r);
    if (sole) {
      const t=tenant(sole.place);
      r.biz={anchor:t,tenants:[t],centre:'',fuel:Boolean(biz?.fuel) || sole.type==='fuel'};
      r.premises=sole.type;
      // A pin on the lot can establish who occupies the showroom. It
      // cannot establish a stock yard, a sign tower or rows of cars.
      if (sole.type==='dealer' && sole.inferred) {
        const tenant=biz?.anchor ?? (biz?.tenants.length===1?biz.tenants[0]:null);
        r.salesOffice=r.f.area<300 || tenant?.place.id!==sole.place.id;
      }
      if (sole.type==='clinic') r.clinic=true;
      continue;
    }
    if (!biz) continue;
    r.biz=biz;
    // One firm of many on the floors does not dress the house as its own.
    if (desks.has(r)) {biz.anchor=null;continue;}
    // An inn with a restaurant and an agency in it is still an inn.
    // What the map calls public is no hotel, whoever lists rooms at its address.
    // Rooms let over a row of shops do not make the row a hotel.
    const row=r.zero && r.face.run>1 && biz.tenants.length>3;
    // Nor does one listing of rooms among firms make a house full of desks one: a chain, the map's name for it or the lack of others does.
    const rooms=!row && r.f.area>350 && !PUBLIC.test(r.b.kind) && ['retail','office','apartment','strip','bigbox','civic','midrise','tower','warehouse','barn','townhouse'].includes(r.kind)?biz.tenants.find(t=>recipeById(t.brand)?.hotel || /^(hotel|motel|resort|lodging|bed_and_breakfast|inn)/.test(t.place.category ?? '')):null,inn=rooms && innkeeps(rooms,r,biz.tenants)?rooms:null;
    if (inn) {
      biz.anchor=inn;
      // A hotel can share its podium with independently mapped shops.
      // The street-wall projection still has to resolve each bay.
      biz.tenants=[inn,...biz.tenants.filter(t=>t!==inn && t.place?.confidence>=.8 &&
        (t.food || /(?:^|_)(?:store|pharmacy|shop|boutique|market|grocery|retail|cafe)(?:_|$)/.test(t.place.category)))];
      if (r.kind!=='tower') r.kind='hotel';
    }
    if (inn) continue;
    namedStore(r,biz);
    const brand=biz.anchor?.brand?recipeById(biz.anchor.brand):null;
    if (clinicalBlock(r,biz.tenants)) {
      r.kind='office';r.clinic=true;
      // A practitioner with a suite here need not own the entire block.
      if (!biz.anchor?.place?.brand) biz.anchor=null;
      continue;
    }
    if (/^(office|warehouse|civic)$/.test(r.kind) && bigStore(r,biz)) {r.kind='bigbox';r.parts=null;continue;}
    // The shop of a filling station stands by itself, whatever its outline looked like.
    if (biz.fuel && biz.anchor && r.f.area<700 && /^(mainstreet|office|midrise|strip|civic|warehouse)$/.test(r.kind)) {r.kind='pad';r.parts=null;continue;}
    if (r.kind==='pad' && !biz.anchor && biz.tenants.length>1) r.kind='strip';
    else if (r.kind==='strip' && biz.anchor && biz.tenants.length<2 && r.f.area<950) r.kind='pad';
    else if (brand?.fit && r.kind==='warehouse' && r.f.area>=brand.fit[0] && r.f.area<=brand.fit[1]) r.kind=r.f.area>2400?'bigbox':'retail';
    else if (r.kind==='warehouse' && biz.tenants.length>2 && biz.tenants.filter(t=>COUNTER.test([t.place.category,...(t.place.kinds ?? [])].join(' '))).length>1) r.kind='strip';
    else if (r.kind==='civic' && biz.anchor && isFuel(biz.anchor.place)) r.kind='pad';
  }
  return rows;
}
/** Street number mapped on the building, or ''. */
function addressOf(p,tile) {
  if (!p.owned || p.b.part) return '';
  let best=null,least=p.f.area<500?11:5;
  for (const a of tile.vectors.addresses ?? []) {
    if (!a.number || a.x<p.b.box[0]-12 || a.x>p.b.box[2]+12 || a.z<p.b.box[1]-12 || a.z>p.b.box[3]+12) continue;
    const d=inside(a.x,a.z,p.reg.ring)?0:edgeDistance(a.x,a.z,p.reg.ring)+.5;
    if (d<least || d===least && best && a.number<best.number) {least=d;best=a;}
  }
  return best && /^\d{1,6}[A-Z]?$/i.test(best.number)?best.number:'';
}
/**
 * The returns never make a building lower than the map's own height where the two roughly agree (the highest returns, `ridge`, within 25%):
 * on a slope, behind a parapet or under a roof read as pitched, the eave reads a storey or more short. Where they disagree by more the map is wrong (a mast, a typo) and the survey stands. Mapped floors are kept by massing().
 */
export function mappedOr(b,ridge,seen) {
  const mapped=b.height>0?b.height:0;
  // The eave may read a storey short; the highest returns do not: a ridge more than a quarter under the map's height means the map is high.
  return mapped && Math.max(seen,ridge)>=mapped*.75 && seen<mapped?mapped:seen;
}

/**
 * How tall a building other than a home is whose roof the survey saw well, where `height` came from the map: 133 of 46 places stood 3.9 m off by the map, 2.7 by this.
 * No higher than its highest returns, and where low and high edge of a flat roof are one storey or less apart, as high as its deck. What was built or raised after
 * the flight keeps the map's word: where the map gives a later year (`later`), or where its floors bear out a height more than twice what was seen.
 */
export function surveyed(b,obs,height,later=false) {
  const {ridge,eave,flat}=obs,per=b.levels>1?b.height/b.levels:0;
  if (!(b.height>0)) return height;
  if (later || ridge<b.height*.5 && per>2.6 && per<5.6) return Math.max(height,b.height);
  if (height!==b.height) return height;
  const deck=obs.levels?.find(l=>l.area>b.area*.18);
  return Math.min(height,flat && ridge-eave<3 && deck?deck.y+.5:ridge);
}

/** The middle height of a roof without one deck over most of it, as the height of a flat one: half a metre over it; 0 where too little was seen. */
function middle(obs,ring) {
  const ys=roofSamples(obs,(u,v)=>inside(u,v,ring)).map(q=>q[2]).sort((a,b)=>a-b);
  return ys.length<14?0:ys[ys.length>>1]+.5;
}
/**
 * The height of a hall, an office or a shop on its own lot whose roof the survey saw well, where no one deck covers most of it and no sloped roof fits: it is
 * built level, at its highest returns (a turret, a stair head, a tree), over nearly all of its own roof. Where three quarters of that roof lie more than a metre lower, and within
 * a storey of each other, it gets the middle. Not where the map knows a height like the highest returns, more than three times the middle: a tower of glass gives few.
 */
function levelMiddle({b,f,reg,obs,kind,parts},height) {
  if (!/^(school|civic|office|midrise|tower|hotel|pad|retail|strip|bigbox|warehouse)$/.test(kind) || !obs?.good || obs.flat && f.seen?.deck || parts || b.part || b.parts?.length) return height;
  const ys=roofSamples(obs,(u,v)=>inside(u,v,reg.local)).map(q=>q[2]).sort((a,b)=>a-b),at=k=>ys[Math.floor((ys.length-1)*k)],mid=at(.5)+.75;
  if (ys.length<14 || height<at(.75)+1.75 || at(.75)-at(.25)>4 || b.height>obs.ridge*.85 && b.height<obs.ridge*1.15 && obs.ridge>at(.5)*3) return height;
  const p={b,f,reg,obs,kind,lift:.1,massing:{storeys:f.levels || 1},finish:{},district:{pitch:.4}},floor=obs.ground+.1;
  return (/^(office|midrise|tower|hotel)$/.test(kind)?blockPitch:measuredPitch)(p,floor)?height:mid;
}
/**
 * A hall in one block under a level roof stands as high as the survey saw it where two thirds of the roof and more lie at one height (half, where some of it slopes), else at the middle
 * of what lies under its turrets (levelMiddle), and its floors are counted anew for that. Not where it was built or raised after the flight, as the map's year or its floors say
 * (see surveyed), nor for less than a parapet.
 */
export function levelHall(r,tile) {
  const {b,f,obs,campus:c}=r,clear=obs?.good && !c.vault && !b.parts?.length,l=clear && !(obs.tree>.25) && levelOf(obs,r.reg.frame,b),held=l && l.share>=(obs.flat?.65:.5),per=b.levels>1?b.height/b.levels:0;
  const h=held?Math.max(3,l.y+.55):clear?levelMiddle({...r,parts:null},f.height):f.height;
  if (Math.abs(h-f.height)<1 || h<f.height && (f.year>tile.lidar?.year || h<f.height*.5 && per>2.6 && per<5.6)) return;
  f.height=h;
  delete c.fh;delete c.tall;
  Object.assign(c,campusStoreys(c.use,c.age,h,b.levels>1 && b.levels<40?Number(b.levels):f.levels,obs.ridge,c.greek?2.3:2.7));
}
const lowerTo=(r,height)=>{r.mapHeight=r.f.height;r.f.height=height;};
/** Halls, schools, club houses and offices keep the height the map gives them, and one roof where they are small. */
const publicHall=r=>Boolean(r.campus) || /^(school|civic)$/.test(r.kind) || /^(office|midrise|tower)$/.test(r.kind) && !/^(residential|hotel)$/.test(towerUse(r));
/**
 * The front of a shop of the main street, and of a chain's store with its sign on it, stands up before its roof: where the survey saw the roof less
 * than a storey under the map's height, the front keeps that.
 */
export function keepFront(r) {
  if ((r.kind==='mainstreet' || recipeById(r.biz?.anchor?.brand)?.match) && r.mapHeight>r.f.height && r.mapHeight-Math.max(r.f.height,r.obs?.ridge ?? 0)<3) r.f.height=r.mapHeight;
}

// Across a party wall the return from a tall neighbour can make a
// narrow shop read as a tower. Fall back to the explicit height or
// floor count only when both the low eave and weak survey contradict it.
export function attachedHeight(f,b) {
  const {height,levels,seen}=f;
  if (!seen.good && levels>=2 && levels<=5 && f.near.touching && f.wid<15 &&
      height>levels*7+4 && seen.eave<levels*4) return b.height>0?b.height:0;
  return height;
}

function markMobileHomes(records) {
  const slim=records.filter(r=>/static_caravan|trailer|mobile/.test(r.f.kind) || r.f.wid>3.2 && r.f.wid<8.8 && r.f.len/r.f.wid>1.9 && r.f.area>48 && r.f.area<190 && r.f.fill>.6 && r.f.near.touching===0 && r.f.near.gap>1.4 &&
    (r.f.height===0 && r.f.kind!=='house' || r.f.height>0 && r.f.height<5));
  for (const r of slim) {
    let n=0;
    for (const o of slim) if (o!==r && Math.hypot(o.f.x-r.f.x,o.f.z-r.f.z)<40) n++;
    r.f.mobile=/static_caravan|trailer|mobile/.test(r.f.kind) || n>=4 && n>=r.f.near.count*.4 && (/service|driveway|unknown|^$/.test(r.f.road.cls) || Boolean(r.obs?.ridge<4.9));
  }
}

/** A home on the shore of open water (not a pool or a ditch): within 70 m of a lake or river big enough to see across. */
function shoreOf(f,water=[]) {
  for (const w of water) {
    if (!w.outer || w.box[0]>f.x+70 || w.box[2]<f.x-70 || w.box[1]>f.z+70 || w.box[3]<f.z-70) continue;
    if ((w.box[2]-w.box[0])*(w.box[3]-w.box[1])<12000) continue;
    if (inside(f.x,f.z,w.outer) || edgeDistance(f.x,f.z,w.outer)<70) return true;
  }
  return false;
}
/** When it was built: the census says for its neighbourhood; a house far larger than the houses around it replaced one of theirs.
 * Lake lots were sold large and built large from the start: on a shore only twice the street's usual house says so. */
export function builtOf(f,housing,ctx=null,shore=false) {
  const g=housing?.at(f.x,f.z);
  if (!g) return null;
  // The street's usual house, over 90 m: two or three neighbours are too few, a second rebuild among them would hide the first.
  const around=ctx?[...ctx.nearBuildings(f.x,f.z,90)].filter(b=>b.area>60 && b.area<600 && Math.hypot((b.box[0]+b.box[2])/2-f.x,(b.box[1]+b.box[3])/2-f.z)<90).map(b=>b.area).sort((a,b)=>a-b):[];
  const usual=around.length>=6?around[around.length>>1]:f.near.medianArea;
  const replaced=f.area>300 && usual>60 && f.area>usual*(shore?2.1:1.55);
  return {...g,x:undefined,z:undefined,year:replaced?Math.max(g.year+25,2004):g.year,replaced};
}
/** With the map's own year for this house, where it has one: outside the years of its neighbourhood it is not of a piece with it. */
export function datedOf(f,built) {
  if (!f.year) return built;
  if (!built) return {year:f.year};
  return {...built,year:f.year,replaced:false,apart:Math.abs(f.year-built.year)>15};
}
/** What stands where the survey still saw a field or a wood was built after it, whatever the census says of the neighbours. */
export function sinceSurvey(r,tile,built) {
  const flown=tile.lidar?.year;
  return r.unseen && !r.f.year && built && flown && built.year<=flown?{...built,year:flown+2,spread:Math.min(built.spread ?? 6,6),replaced:false}:built;
}
function eraOf(f,built) {
  if (built) return built.year<1946?'old':built.year<1980?'mid':'new';
  const m=f.near.medianArea || f.area;
  if (f.dense && m<150) return 'old';
  if (m>210) return 'new';
  return m<165?'mid':hashString(Math.floor(f.fix[0]/240)+','+Math.floor(f.fix[1]/240))%2?'mid':'new';
}
const sizeClass=a=>a<130?0:a<180?1:a<240?2:3;

// Neighbours never repeat a model: of two alike within 34 m, the lesser hash moves on.
function modelIndex(r,records) {
  let k=r.raw,clash=0;
  for (const o of records) {
    if (o===r || o.raw!==r.raw || sizeClass(o.f.area)!==sizeClass(r.f.area) || Math.hypot(o.f.x-r.f.x,o.f.z-r.f.z)>34) continue;
    if (o.f.seed<r.f.seed) clash++;
  }
  if (clash) k=(k+1+(clash-1)*2+r.f.seed%2)%MODELS;
  return k;
}

// Keep the same half-metre exclusion at the eaves without finding the nearest
// edge of the whole building for every pixel. Most lie well clear of all edges.
function roofInterior(x,z,ring) {
  if (!inside(x,z,ring)) return false;
  for (let i=0;i<ring.length;i++) {
    const a=ring[i],b=ring[(i+1)%ring.length];
    if (x<Math.min(a[0],b[0])-.5 || x>Math.max(a[0],b[0])+.5 ||
        z<Math.min(a[1],b[1])-.5 || z>Math.max(a[1],b[1])+.5) continue;
    if (segmentDistance(x,z,a,b)<=.5) return false;
  }
  return true;
}

// A pressure tank needs both the age signal and a dense vertical district.
// Geography is by regional building stock, never a city or a coordinate.
export function eligibleWaterTank(p) {
  const {f,b,massing}=p;
  return /^(tower|office|midrise|hotel)$/.test(p.kind) && !b.part && !b.minHeight &&
    massing.storeys>=6 && massing.storeys<=20 && f.area>=260 && f.area<=3500 &&
    f.region.biome==='northeast' && f.downtown && (f.near.touching || f.near.count>=5) &&
    (f.year?f.year<=1955:p.built?.year<=1955 && !p.built.replaced || p.era==='old' && /brick|stone/.test(b.facadeMaterial)) &&
    !/glass|metal/.test(b.facadeMaterial) && (!p.obs?.good || p.obs.flat) && f.seed%5<2;
}

/**
 * Schools, clinics, offices and halls of a town that were built since about 1986 have walls put together like those of a campus (campus-kit.js todayOf).
 * The map gives the year of few; where half the homes round about are since 1995 more than half of the schools are of today too (511 of 911 dated
 * ones, one in five elsewhere), and what the survey did not find yet is younger than that.
 */
export function townToday({kind,f,b,obs,unseen},homes) {
  if (!/^(school|civic|office)$/.test(kind) || b.part || f.downtown || f.near?.touching || !(f.area>(kind==='school'?700:900)) || SERVICES.test(`${b.kind} ${b.name}`) ||
    obs?.good && !obs.flat || b.roofShape && b.roofShape!=='flat' || (f.height || 0)>19) return null;
  const late=f.year?f.year>1985:unseen || homes?.year>=1995;
  return late?{use:'class',on:false,town:true,age:'new',sure:.7}:null;
}
const SERVICES=/fire|police|post_office|worship|church|grange|glass|parking|residential|apartment|dormitory|hotel/i;
const sloped=f=>f.seed%7<4?'gabled':'hipped';
/**
 * Whether a hall under 1500 m2 that the survey never saw has a sloped roof: as half or more of those within 250 m have. Undefined where fewer than two are
 * known. Counted by hiding every surveyed hall of 37 campuses in turn: tools/housing/halls/README.md.
 */
function slopedRound({f},slopes) {
  const near=slopes.filter(q=>Math.hypot(q.x-f.x,q.z-f.z)<250);
  return near.length>1?f.area<1500 && near.filter(q=>q.up).length>=near.length/2:undefined;
}
/** What the name, the ground and the roof say of a university's or a large public building; its years and its floors with it. */
function readCampus(r,tile,mine,slopes) {
  if (/^(canopy|parking|tank|stadium)$/.test(r.kind) || /^(stadium|grandstand)$/.test(r.b.kind)) return;
  const c=campusUse(r.f,r.b,(tile.vectors.zones ?? []).some(z=>z.subtype==='education' && /^(university|college)$/.test(z.kind))) ?? townToday(r,tile.housing?.at(r.f.x,r.f.z));
  if (!c) {
    // Small ones that nothing is said of follow the halls about them.
    if (mine && !r.obs && !r.parts && !r.b.roofShape && r.f.zone?.campus && r.f.area<480 && r.reg.orthogonal && slopedRound(r,slopes)) r.b={...r.b,roofShape:sloped(r.f)};
    return;
  }
  if (c.use==='farm') {r.kind=/\b(barns?|livestock|dairy|sheep|beef|horses?|swine|equine)\b/i.test(r.b.name) && r.f.area<1800?'barn':'warehouse';return;}
  if (c.use==='glass') {r.kind='greenhouse';return;}
  if (!c.town) r.kind='school';
  r.campus=c;
  if (c.use==='bell' && r.parts) {
    // Blocks mapped one on the other tell how high it is, not that it has a belfry.
    const tall=Math.max(...r.parts.solids.map(s=>s.y1));
    if (tall>(r.b.height || 0)) r.b={...r.b,height:tall};
    r.parts=null;
  }
  // The next tile reads its own buildings; from here they are only neighbours.
  if (c.use==='bell' || !mine) return;
  // A slope the survey met stays one, also where too few returns or a count of floors take the word of the rest from it.
  const {f}=r,said=Number(r.b.levels) || 0,leans=r.obs && !r.obs.flat && r.obs.pitch>=(r.obs.good?18:12) && r.obs.pitch<56?r.obs.pitch:0;
  // Floors somebody counted win over a roof the survey saw too low to hold them: it flew before the building stood, or met glass.
  if (said>1 && said<40 && r.obs && !r.b.parts?.length && !/^(rec|arts|plant|museum)$/.test(c.use)) {
    const top=Math.max(f.height,r.obs.ridge),box=r.obs.good && !r.obs.flat && (r.obs.eave-.4)/said<2.3 && (r.obs.eave-.4)/Math.max(1,said-1)<2.6;
    // Nor do they sit under eaves that leave more than one of them in the roof: what looked like a slope there is a flat roof with things on it.
    if (said>2 && top<said*1.95 || box) {r.obs=null;f.seen=undefined;f.height=box && top/said>2.7 && top/said<6?Math.round(top*10)/10:0;f.levels=said;}
  }
  // One floor under a great roof is no chapter house: the laser met the trees over it.
  // The house is about two thirds as high as what they met, or as the map has it.
  if (c.greek && r.obs?.eave<5.2 && r.obs.ridge>8.5) {f.height=r.b.height>0?r.b.height:r.obs.ridge*.67+.01;r.obs=null;}
  const {obs}=r;
  if (obs && !r.b.parts?.length) c.vault=vaultOf(obs,r.reg,/\b(armou?ry|military|drill|field ?house|gymnasium|hangar|ice (arena|rink))\b/i.test(r.b.name ?? ''));
  if (c.vault && roundOver(r)) c.vault=null;
  const guess=obs && (obs.good || c.town)?0:unseenHeight(c.use,{height:f.height,levels:f.levels,area:f.area,greek:c.greek});
  if (guess) f.height=guess;
  // One pitched roof wider than any classroom block needs: a hall to play in.
  if (c.use==='class' && !r.b.name && obs?.good && !obs.flat && f.wid>30 && f.area>2600) c.use='rec';
  const {age,sure}=c.town?c:campusAge(f,r.b,c.use,{obs,local:r.reg.local,vault:c.vault,built:tile.housing?.at(f.x,f.z)?.year ?? 0,told:tile.housing?.hall?.(r.b.outer),roll:(f.seed%997)/997});
  // A house cut open for a drive has its walls already: its floors stand under those eaves.
  const walls=r.parts && !r.b.parts?.length && !obs?.good?Math.max(...r.parts.solids.map(s=>s.y1-s.rh)):0;
  const height=walls || (obs?.good?obs.flat?f.height:obs.eave:c.town && obs?f.height:guess);
  Object.assign(c,{age,sure},campusStoreys(c.use,age,height,said>1 && said<40?said:f.levels,obs?.flat?obs.ridge:0,c.greek?2.3:2.7));
  if (!obs?.good) {
    f.height=c.h;
    const round=!obs && c.on?slopedRound(r,slopes):undefined,form=!r.b.parts?.length && !r.b.roofShape && r.reg.orthogonal && (leans && f.wid<60 || round?sloped(f):!obs && round===undefined && unseenRoof(c.use,age,{wid:f.wid,courts:Boolean(r.b.holes?.length || f.courts),roll:f.seed>>>4},c.n));
    if (form) {r.b={...r.b,roofShape:form,height:0};c.slope=leans?Math.min(1,Math.tan(leans*Math.PI/180)):age==='old'?.62:.5;}
  }
  // A walk that ends at a wall marks the door, and with it the front.
  const way=walkEnd(r.reg.ring,tile.vectors.paths,c.on);
  if (way) {
    const [du,dv]=r.reg.frame.localDir(way.nx,way.nz);
    c.way=way;
    r.front=Math.abs(du)>Math.abs(dv)?(du>0?0:2):dv>0?1:3;
  } else if (c.on) r.front=walkSide(r.reg,tile.vectors.paths) ?? r.front;
  if (!obs || r.b.parts?.length) return;
  if (!obs.flat) c.tower=towerOver(obs,r.reg);
}
/** The parts a building is drawn in, each at its own height, or null where it is one house under one roof. A hall under one level roof gets its height here. */
function cutOf(r,tile) {
  const {campus:c,obs,b,reg}=r,hall=Boolean(c?.age),massed=MASSED.has(r.kind);
  if (r.parts) return r.parts;
  const blocks=massed && r.f.area>(c?420:700) && !c?.vault && obs && (obs.flat || !obs.good) && massParts(b,reg,obs,inside,0,Boolean(c));
  // Slopes round a level middle are no blocks, unless blocks are as near to what was met.
  if (blocks && !(deckHall(r) && slopesNearer(blocks,obs,reg.frame,hallRoof(r).at,inside))) return blocks;
  if (!hall && !(massed && r.f.area>700 && obs?.good && obs.cells && !obs.flat)) return null;
  let roof=!(hall && c.vault && obs.flat && !deckHall(r)) && hallRoof(r);
  // An arch is a gable or a hip where that is clearly nearer to what was met.
  if (hall && c.vault && roof) {if (roof.at && notArched(r,c.vault,roof)) c.vault=null;else roof=null;}
  const vault=hall && c.vault;
  if (roof && !roof.loose && !roof.poor) return null;
  // Blocks at several heights can read as one sloped roof. None of them is a tower at a wall: among slopes that is a tree over the edge.
  const m=!vault && obs?.good && !obs.flat && !(obs.tree>.25) && r.f.area>420 && massParts(b,reg,obs,inside,0);
  if (m && (roof && !roof.loose?blocksNearer:blocksSeen)(m,obs,reg.frame,roof?roof.at:()=>r.f.height-.55,inside)) return m;
  // Where not even one lid is farther from the heights than the slopes, it is the better roof, if it gets the height they show.
  const lid=roof && hall && roof.lid && levelOf(obs,reg.frame,b);
  if (roof && !(lid?.share>=.75) || !hall) return null;
  levelHall(r,tile);
  if (roof && Math.abs(r.f.height-.55-lid.y)>1.1) return null;
  return oneMass(b,reg,obs,Math.max(3,obs?.good?r.f.height:c.h),c.vault);
}
/**
 * The parts of a building with a cap among them: of two ways to read the rest, from the survey without the cap or out of the parts it would have had, the nearer to the survey.
 * A hall under slopes keeps its one roof, and the dome stands on that. Where neither is as near as the building without its cap, the cap is none.
 */
function capped(r,tile) {
  const {b,reg,cap,obs}=r,{frame}=reg,holes=b.holes ?? [],of=o=>{const q={...r,obs:o,f:{...r.f},campus:r.campus && {...r.campus}};q.parts=cutOf(q,tile);return q;},plain=of(obs),sloped=!plain.parts && !obs.flat && Boolean(hallRoof(plain)?.at);
  const full=!cap.whole && !(cap.span<5.5),twin=twinOf(obs,cap,b.outer,holes,frame),caps=twin?[cap,twin]:[cap],seat=sloped && full && !twin && seatOf(obs,cap,b.outer,frame),bare=withoutSeat(caps.reduce((o,c)=>withoutCap(o,c,frame),obs),seat,frame);
  // What stands under slopes with its cap has slopes without it, however little of them the planes about the cap tell.
  const rest=of(sloped && !cap.whole?{...bare,flat:false}:bare);
  const seen=(roofLattice(obs.cells,frame,b.outer,holes) ?? []).filter(p=>p.seen).map(p=>({u:p.u,v:p.v,at:frame.world(p.u,p.v),y:obs.cells.y[p.index]-obs.ground}));
  const off=h=>seen.reduce((t,q)=>t+Math.min(6,Math.abs(h(q)-q.y)),0)/(seen.length || 1),over=parts=>{const list=raise(parts.solids);return ({at})=>{const s=list.find(s=>inside(...at,s.ring) && !s.holes.some(h=>inside(...at,h)));return !s?0:s.top.kind==='flat'?s.y1-.55:s.top.at(...at);};};
  const own=q=>{const roof=q.parts?null:hallRoof(q);return q.parts?over(q.parts):roof?.at?({u,v})=>roof.at(u,v):()=>q.f.height-.55;};
  const keep=q=>{Object.assign(r.f,q.f);if (r.campus) {delete r.campus.fh;delete r.campus.tall;Object.assign(r.campus,q.campus);}return q.parts;},ways=[];
  const pitched=!rest.parts && (r.campus?.age || /^(school|civic)$/.test(r.kind)) && hallRoof(rest);
  const onSeat=(u,v)=>seat && u>seat.box[0] && u<seat.box[2] && v>seat.box[1] && v<seat.box[3];
  if (pitched && pitched.at && full) ways.push({q:rest,miss:off(({u,v,at})=>{const c=caps.find(c=>Math.hypot(at[0]-c.x,at[1]-c.z)<c.r),y=pitched.at(u,v);return c?Math.max(heightOf(c,...at),y):onSeat(u,v)?Math.max(seat.y,y):y;}),dome:true});
  // The rest is as high as the roof about the cap, in its own decks where the survey shows them.
  const beside=[...bare.cells.y].filter((h,n)=>h-obs.ground>2 && !caps.some(c=>c.whole) && inside(bare.cells.x0+(n%bare.cells.cols+.5)*bare.cells.step,bare.cells.z0+(Math.floor(n/bare.cells.cols)+.5)*bare.cells.step,b.outer)).sort((a,b)=>a-b),about=cap.base ?? (obs.good && beside.length>9?beside[beside.length>>1]-obs.ground:r.f.height-.55);
  const flat=rest.parts && !(rest.parts.solids.length===1 && rest.parts.solids[0].shape==='flat')?rest.parts.solids:!pitched && !cap.whole && massParts(b,reg,rest.obs,inside,STOREY)?.solids || oneMass(b,reg,rest.obs,Math.max(3,about+.55)).solids;
  for (const [q,solids] of [[rest,flat],[plain,plain.parts?.solids]]) for (const own of twin?[caps,[cap]]:[caps]) {const set=own.reduce((l,c)=>l && setCap(l,c,b.outer,holes),solids),parts=set && massesOf(set,frame.angle,obs.ground);if (parts) ways.push({q:{...q,parts},miss:off(over(parts))});}
  const best=ways.sort((a,b)=>a.miss-b.miss).find(w=>w.dome || !sloped || cap.whole || !pitched && full && Math.PI*cap.r**2>b.area*.5);
  if (!best || best.miss>off(own(plain))) {delete r.cap;return keep(plain);}
  keep(best.q);
  if (best.dome) {r.obs=rest.obs;r.dome={...cap,twin,seat:seat || null};}
  return best.q.parts;
}
/** Whether most of a building lies under one round roof, a dome or a cone, clearly nearer to the survey than the arch read from it: a strip through the middle of a round hall is arched too. */
export function roundOver(r) {
  const {b,reg,obs,campus:c}=r,cap=obs.cells && capOf(obs,b.outer,b.holes ?? []);
  if (!cap || cap.span<5.5 || !cap.whole && Math.PI*cap.r**2<r.f.area*.5) return false;
  return notArched(r,c.vault,{at:(u,v)=>{const [x,z]=reg.frame.world(u,v);return cap.whole || Math.hypot(x-cap.x,z-cap.z)<cap.r?heightOf(cap,x,z):cap.base ?? cap.eave;}});
}
/** The survey without the level block under a dome: the slopes about it are read from the rest. */
function withoutSeat(obs,seat,frame) {
  if (!seat) return obs;
  const {cells}=obs,[u0,v0,u1,v1]=seat.box,y=cells.y.map((h,n)=>{const [u,v]=frame.local(cells.x0+(n%cells.cols+.5)*cells.step,cells.z0+(Math.floor(n/cells.cols)+.5)*cells.step);return u>u0 && u<u1 && v>v0 && v<v1?NaN:h;});
  return {...obs,cells:{...cells,y}};
}
/** Height over the ground of the top of a dome the map draws, as the survey met it over its inner half; 0 where that met too little. */
function topSeen({cells,ground},{ring}) {
  const [x,z]=centroid(ring),out=ring.reduce((m,p)=>Math.max(m,Math.hypot(p[0]-x,p[1]-z)),0),near=Math.max(out*.5,cells.step*1.5),seen=[];
  for (let j=0;j<cells.rows;j++) for (let i=0;i<cells.cols;i++) {
    const v=cells.y[j*cells.cols+i]-ground,a=cells.x0+(i+.5)*cells.step,b=cells.z0+(j+.5)*cells.step;
    if (v===v && Math.hypot(a-x,b-z)<near && inside(a,b,ring)) seen.push(v);
  }
  seen.sort((a,b)=>b-a);
  // Of many cells the highest may be a mast or a cross.
  return seen.length>2?seen[Math.floor(seen.length*.1)]:0;
}
/** Whether the survey bears out the height the map gives a dome: map and survey may lie a few metres apart, and then the cells under a small one are its foot. */
export function toldRight({cells,ground},{ring,y1}) {
  const [x,z]=centroid(ring),far=ring.reduce((m,p)=>Math.max(m,Math.hypot(p[0]-x,p[1]-z)),0)+Math.max(4,cells.step*2);
  let n=0;
  for (let j=0;j<cells.rows;j++) for (let i=0;i<cells.cols;i++) if (Math.abs(cells.y[j*cells.cols+i]-ground-y1)<1.5 && Math.hypot(cells.x0+(i+.5)*cells.step-x,cells.z0+(j+.5)*cells.step-z)<far) n++;
  return n>1;
}
/**
 * Where a dome the map draws ends: at the top the survey met, unless that makes it a pole, as on a tower the map leaves out. It comes down only where nothing
 * near bears the map out, and never into the roof it stands on.
 */
export function domeTop(s,top,solids,told=()=>false) {
  if (!top || Math.abs(s.y1-top)<=1.5 || top-s.rh<=s.y0) return s.y1;
  const [x,z]=centroid(s.ring),under=Math.max(0,...solids.filter(o=>o!==s && !/dome|onion/.test(o.shape) && inside(x,z,o.ring)).map(o=>o.y1));
  if (top>s.y1) return under && top-s.rh-under>2.5*Math.sqrt(s.area/Math.PI)?s.y1:top;
  return told()?s.y1:Math.min(s.y1,Math.max(top,under+s.rh));
}
function planOne(r,tile,ctx,records,owned,rowDoors,notes=[]) {
  const {b,f,roads,aisles,reg,skew}=r,random=rng((f.seed^0x51ab)>>>0);
  // Homes of five to seven floors are built like the lower ones, not like offices.
  const kind=r.kind==='midrise' && !r.parts && !b.part && FLATS.test(b.kind) && f.wid<34 && (f.levels || Math.round(f.height/3.1))<=7?'apartment':r.kind;
  // A low clinic opens across its long side onto the patient lot.
  const frontageKind=(r.clinic || r.publicUse) && kind==='civic'?'pad':kind;
  const lots=RESIDENTIAL.has(kind) && kind!=='apartment'?null:lotSides(ctx,reg.frame,reg.box,aisles,['strip','retail','bigbox','pad'].includes(frontageKind));
  const seenSide=kind==='house' && r.seenSide || streetSide(frontageKind,reg,reg.box,roads,lots),score=seenSide.score,hint=tile.driveHints?.get(b.id);
  const side=r.front ?? (kind==='house'?driveFront(reg,seenSide.side,hint):kind==='mobilehome'?longFront(reg,f,seenSide.side):seenSide.side);
  const obs=mainEave(streetGrade(r.obs,reg,side,tile,kind),f,kind);
  if (obs!==r.obs) f.seen={...f.seen,eave:obs.eave,ridge:obs.ridge};
  const slab=isSlab(tile.region) && kind!=='rowhouse',shore=RESIDENTIAL.has(kind) && shoreOf(f,tile.vectors.water),dated=sinceSurvey(r,tile,datedOf(f,builtOf(f,tile.housing,ctx,shore))),built=kind==='rowhouse' && !f.year?rowYear(dated,f.fix,f.levels || (obs?.good && obs.eave>8.2?3:2)):dated,era=eraOf(f,built);
  const tallMeasured=obs?.good?obs.eave:null,need=obs?.flat?Math.max(1,Math.round((obs.eave-.4)/3.2))*2.8:(f.form?f.form==='two':tallMeasured>5)?5.2:2.6,raise=(slab?0:raisedBasement(obs,f)) || raisedFloor(kind,built?.year ?? (era==='old'?1925:1975),biomeGroup(tile.region.biome),f.fix,need,tallMeasured),lift=floorLift(slab)+raise;
  if (/^(mainstreet|canopy)$/.test(kind) && obs?.good && !(obs.flat && f.seen?.deck)) f.seen={...f.seen,mid:middle(obs,reg.local)};
  const level=obs?.good?levelMiddle({...r,f,obs,kind},f.height):f.height;
  // Built level at the middle: its floors go by that height, not by an eave read beside the turret.
  if (level!==f.height) {f.height=level;f.seen={...f.seen,level:true};}
  const mass=massing(kind,f,rng((f.seed^0x3d17)>>>0),lift,e=>storeysFor(e,isSlab(tile.region))),district=districtStyle(...f.fix,tile.region,era,sizeClass(f.area),built);
  const mine=owned.has(key(b));
  // Of a deck roof the slopes have the colour of the roof, and the level middle its own.
  const deck=mine && !r.parts && deckHall(r) && deckZones(r,tile);
  // The dome and the block under it are none of the slopes' colour.
  const beside=mine && r.dome && ((x,z)=>{const [u,v]=reg.frame.local(x,z),q=r.dome.seat?.box;return ![r.dome,r.dome.twin].some(c=>c && Math.hypot(x-c.x,z-c.z)<c.r+1) && !(q && u>q[0]-1 && u<q[2]+1 && v>q[1]-1 && v<q[3]+1);});
  const seen=!mine?null:deck?roofSample(tile,deck.ring,deck.slope,deck.box):roofSample(tile,reg.ring,(x,z)=>roofInterior(x,z,reg.ring) && (!beside || beside(x,z)),b.box);
  const p={id:b.id,b,kind,family:FAMILY[kind] ?? 'retail',f,reg,front:side,score,lots,massing:mass,district,model:district.models[modelIndex(r,records)],
    random,seen,obs,era,built,owned:mine,seed:f.seed&255,lift,skewed:Boolean(skew),center:centroid(reg.ring)};
  if (raise) p.raise=raise;
  if (kind==='garage' && obs?.good && underTrees(tile,(x,z)=>inside(x,z,reg.ring),b.box)) p.underTrees=true;
  if (r.steps && kind==='mainstreet') p.steps=r.steps;
  if (kind==='rowhouse' && built?.year<1946) p.porchSeen=porchSeen(tile.lidar?.vehicles,reg,side);
  if (eligibleWaterTank(p) && !r.parts) p.waterTank=true;
  if (kind==='church') p.worship=r.worship;
  const own=r.face?.sides[side];
  // In dry country a yard is bare too: only a row, or a wall close to the curb, is taken to stand on a walk.
  if (r.zero && own?.street && !['house','mobilehome','garage','shed','barn','tank','canopy'].includes(kind) && (!tile.region.arid || r.face.run>1 || own.street.d<13)) p.apron=[apronOf(p,side,own.street.d),...r.face.sides.flatMap((s,i)=>i!==side && s.street?.weight>.5 && (s.street.d<22 && s.green<.4 || shopSide(s)) && s.party<s.len*.4?[apronOf(p,i,s.street.d)]:[])];
  if (r.storage) p.storage=true;
  if (r.clinic) p.clinic=true;
  if (r.publicUse) p.publicUse=r.publicUse;
  if (r.letters) p.letters=r.letters;
  if (r.premises==='library') p.branch='library';
  if (r.premises==='storage' || r.salesOffice) p.premises=r.premises;
  if (r.slips) p.slips=true;
  if (r.wharf) p.wharf=r.wharf;
  p.corner=r.face?.sides.flatMap((s,i)=>s.street?.weight>.5 && s.street.d<24 && s.party<s.len*.4 && i!==side?[i]:[]) ?? [];
  p.through=p.corner.filter(i=>r.face.sides[i].street.weight>=1.1);
  p.biz=r.parts && PUBLIC.test(b.kind) && b.name?null:r.biz ?? null;
  // A mapped shop or amenity can supply the kit even without a named POI.
  const mapped=f.mappedTrade && recipeById(f.business);
  if (mapped && !p.biz && (SHOPS.has(kind) || kind==='canopy')) {
    const place={name:b.name,category:mapped.categories[0],confidence:1,x:f.x,z:f.z};
    const recipe=recipeFor(place);
    const t={text:recipe.text || signText(place) || recipe.label,brand:recipe.id,place,x:f.x,z:f.z,food:recipe.food};
    p.biz={anchor:t,tenants:[t],fuel:Boolean(recipe.fuel)};
  }
  // On some corners the shops go on round it.
  p.busy=kind==='mainstreet' && !r.wharf?p.corner.filter(i=>goesRound(p,{...r.face.sides[i],side:i},own)):[];
  const brand=recipeById(p.biz?.anchor?.brand);
  // A station's shop stands by its pumps; a counter with a drive-through is no long box.
  const shell=!brand || (brand.fuel?f.area<700 || records.some(o=>o.kind==='canopy' && Math.hypot(o.f.x-f.x,o.f.z-f.z)<75):!brand.drive || f.len<(brand.maxLength ?? 38));
  p.brand=shell && brand && SHOPS.has(kind) && b.area>=brand.fit?.[0] && b.area<=brand.fit?.[1] || brand?.fuel && kind==='canopy' || brand?.hotel && kind==='hotel'?brand.id:'';
  if (mine && (SHOPS.has(kind) || kind==='canopy' || b.area>260 && !RESIDENTIAL.has(kind) || seen && vivid(seen))) p.tint=deck?roofTint(tile,deck.ring,deck.box,false,deck.slope):roofTint(tile,reg.ring,b.box,/^(culvers|mcdonalds|pizzahut|burgerking|wendys|tacobell)$/.test(p.brand),beside || null);
  if (mine && r.dome) p.dome={...r.dome,...capTones(tile,r.dome,reg,r.dome.seat)};
  if (mine && r.parts) for (const s of r.parts.solids) if (s.round && /^(cap|dome|onion)$/.test(s.shape)) s.drumRed=capTones(tile,s.round,reg).red;
  if (deck) p.deckTone=deckTone(roofSample(tile,deck.ring,deck.middle,deck.box),1);
  if (seen && (RESIDENTIAL.has(kind) && kind!=='apartment' || kind==='garage' || kind==='shed')) p.tone=homeTone(tile,b.box,seen,tile.region.lat);
  p.flat=kind==='house' && (obs?.good?obs.flat && (district.group==='desert' || district.group==='california' || b.area>150 || f.dense):random()<district.flat || /adobe/.test(b.facadeMaterial));
  const form=!obs?.good && mappedForm(b);
  if (kind==='house' && form) p.flat=form==='flat';
  // A roof on posts is a fuel canopy where a station is recorded, or where nothing is recorded and it has the shape of one.
  p.fuel=kind==='canopy' && !r.slips && b.kind!=='carport' && (p.biz?.fuel || !(tile.vectors.places ?? []).some(q=>Math.hypot(q.x-f.x,q.z-f.z)<70) && b.area>110 && f.wid>8 && f.near.gap>2.5 && f.len/f.wid<4 && Boolean(f.zone.commercial || f.zone.retail || f.lot.parking>.1));
  p.shore=shore;
  if (kind==='apartment') p.flats=flatLook(p);
  Object.assign(p,finishOf(p));
  if (r.campus) {
    p.campus=r.campus.age?campusLook(p,r.campus):r.campus;
    if (p.campus.wall) Object.assign(p.finish,{painted:null,...p.campus.wall,trim:p.campus.stone});
    const roof=!r.parts && campusRoofing(p.tint);
    if (roof) p.style={...p.style,roofCode:roof.code,roof:roof.colour};
    p.massing.storeys=r.campus.n ?? p.massing.storeys;
    if (!p.massing.seen && r.campus.h) p.massing.height=r.campus.h;
  }
  if (p.brand) brandFinish(p);
  if (kind==='bigbox' && b.area>14000) p.mall=mallPlan(p,tile.vectors.places ?? [],ring=>{
    const r=ring ?? reg.ring,xs=r.map(q=>q[0]),zs=r.map(q=>q[1]);
    return roofSample(tile,r,(x,z)=>inside(x,z,r) && (ring || !blocksOf(reg.ring).some(q=>inside(x,z,q))),[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)]);
  });
  if (mine && !RESIDENTIAL.has(kind) && kind!=='parking' && (kind==='stadium' || (obs?.good?obs.flat:true) && (!r.parts || r.parts.masses))) p.wings=roofWings(p,tile);
  if (kind==='house' && !p.flat) giveType(p);
  if (['house','mobilehome','rowhouse','townhouse','tripledecker'].includes(kind)) {
    const hasDetached=records.some(o=>o.kind==='garage' && Math.hypot(o.f.x-f.x,o.f.z-f.z)<24);
    const drives=roads.filter(q=>q.road.service==='driveway' && q.d<26).map(q=>q.road);
    const o={b,reg,f:reg.frame,front:side,massing:mass,district,model:p.model,style:p.style,area:b.area,random,tile,old:era==='old',hasDetached,drives,hint,obs,lift,skew,slab:isSlab(tile.region),like:likeRoof(f,notes,district.hip),look:p.look,
      seed:f.seed,year:built?.year ?? 1975,tall:f.levels>=2 || b.height>=6.2 || !f.levels && !b.height && (built?.low ?? .6)<.5};
    // A row house opens at one end of its front, whichever builder it goes to.
    const atEnd=()=>{const [u0,v0,u1,v1]=reg.box,[nu,nv]=SIDE[side],run=nu?v1-v0:u1-u0,s=Math.max(0,run/2-(kind==='rowhouse'?1.05:1.2))*(p.seed&1?1:-1);return [(u0+u1)/2+nu*(u1-u0)/2-nv*s,(v0+v1)/2+nv*(v1-v0)/2+nu*s];};
    if (kind==='townhouse') {
      const town=townLook(p);
      if (town) Object.assign(p.style,town.style);
      p.design=designTownhouse({...o,town});
      if (town) p.look={type:'townrow',win:town.win,garageDoor:built?.year>1995?2:0};
    }
    else if (kind==='mobilehome') {
      Object.assign(p.style,mobileStyle(p,rng((f.seed^0x51d)>>>0)));
      p.design=designHouse({...o,noGarage:true,model:{...p.model,porch:'stoop',front:'none',brow:false},massing:{storeys:1,mapped:0},district:{...district,pitch:p.style.roofCode===ROOF.shingle?.27:.17,over:p.style.roofCode===ROOF.shingle?.28:.1,hip:0}});
    } else if (kind==='rowhouse') {
      const late=built?.year>=1965,[u0,v0,u1,v1]=reg.box,width=side%2?u1-u0:v1-v0;
      // Rows of touching houses share flat roofs and a cornice; free-standing narrow houses have gables.
      const flat=obs?.good?obs.flat:!f.rowPitched && f.near.touching && random()<(late?.12:district.group==='northeast'?.8:.5);
      if (form?form!=='flat':!flat) {
        const look=rowTypeLook(built?.year ?? 1920,district.group,f.fix,f.seed,{storeys:mass.storeys,width,clad:p.style.main==='brick'?'brick':'lap',seen:p.porchSeen});
        p.type=look.type;p.look=look;
        p.style=wear(p.style,look,{year:built?.year ?? 1920,storeys:mass.storeys,clad:p.style.main},district,f.seed);
        // Since the seventies the ground floor is a garage wherever the lot leaves room for a door beside it.
        p.design=late?designHouse({...o,look,row:true,noGarage:!(width>5.2 && width<14 && built.year>=1970 && f.seed%10<7),entry:width>5.2?undefined:atEnd()}):designHouse({...o,look,old:true,noGarage:true,entry:atEnd(),massing:{...mass,mapped:0}});
      }
    } else if (kind==='tripledecker') {
      if (form?form!=='flat':obs?.good && !obs.flat) p.design=designHouse({...o,old:true,noGarage:true,entry:atEnd(),massing:{...mass,mapped:0}});
    } else if (!p.flat) p.design=designHouse(o);
    if (kind==='house' && !p.design) {
      const e=p.flat && entryOf(o);
      if (e) {p.ringDoor=worldAnchor(p,e.door);if (e.garage) p.ringGarage={...worldAnchor(p,e.garage),width:Math.min(4.88,e.garage.w)};settleRing(p);}
      else ringEntry(p,rng((f.seed^0x3c6e)>>>0),hint);
    }
    else if ((kind==='rowhouse' || kind==='tripledecker') && !p.design) {
      // Door at one end of the street wall, as residential.js builds it.
      const a=sideAnchor(p,side),s=Math.max(0,a.run/2-(kind==='rowhouse'?1.05:1.2))*(p.seed&1?1:-1);
      p.ringDoor={x:a.x+a.dirZ*s,z:a.z-a.dirX*s,dirX:a.dirX,dirZ:a.dirZ};
    }
  }
  if (r.parts) p.parts=planParts(p,r.parts,tile,mine);
  // A large multi-wing sanctuary can have its back facing the nearest
  // street in the bounding rectangle. Keep its threshold on the actual edge.
  if (kind==='church' && !p.parts && (f.area>2200 || obs?.good && obs.flat || b.roofShape==='flat' || !reg.orthogonal)) {
    const e=churchEnd(p,ringEdges(reg.ring,p),r.face.sides);
    if (e) {
      const [x,z]=e.at(e.len/2);
      p.portalEdge=e.i;
      p.front=e.side;
      p.ringDoor={x,z,dirX:e.nx,dirZ:e.nz};
    }
  }
  if (kind==='church' && !p.parts && p.portalEdge==null && f.area<=2200)
    p.front=naveEnd(p,r.face.sides);
  p.door=doorOf(p);
  if (p.parts?.approach) p.door=p.parts.approach.door;
  if (p.campus?.way) {const {x,z,nx,nz}=p.campus.way;p.door={x,z,dirX:nx,dirZ:nz};}
  p.garage=garageOf(p);
  p.number=addressOf(p,tile);
  p.driveThrough=['pad','retail'].includes(kind) && f.area<=2300?pickupWindow(p,tile.vectors.roads,p.brand && brand?.drive):null;
  if (TRADE_KINDS.has(kind) && (!p.parts || plainParts(p))) {
    p.trade=tradeOf(p);
    if (p.trade==='fire') {
      // Preserve measured wings and mapped building parts. A row of bays
      // on a guessed flat box would erase them at both detail levels.
      const station=p.parts?stationOnParts(p,r.face.sides):planStation(p,r.face.sides);
      if (station) {p.station=station;p.front=station.side;p.door=station.door;}
      else p.trade='';
    } else if (p.trade && p.parts) p.parts=null;
  }
  // A short walk to the street, an older public hall or a volunteer
  // company, and a roof measured behind the front rather than a deck.
  if (!p.parts && p.obs?.good && !p.obs.flat && (p.station || kind==='civic')) {
    const street=r.face.sides[p.front]?.street;
    const old=(f.year || built?.year || 2000)<1948;
    const eligible=p.station?old || /\b(volunteer|vol|vfd)\b/i.test(stationName(p)):
      old && /\b(grange|town hall|village hall|community hall|lodge)\b/i.test(b.name);
    if (eligible && street && street.d<=22 && street.weight>.5) p.frontScreen=true;
  }
  if (p.obs?.good && !p.obs.flat && p.obs.dots && !p.clinic && !p.trade && !p.parts && !p.frontScreen &&
      (p.branch==='library' || b.kind==='library' || kind==='civic' && townHall(p))) {
    const e=mainFront(ringEdges(reg.ring,p)),tower=raisedEntry(p.obs,reg.frame,e);
    if (tower && tower.cap>p.obs.ground+4.6) p.entryTower=tower;
  }
  if (!p.parts && !p.trade && !brand?.bays) {
    const paths=tile.vectors.paths ?? [];
    if (kind==='bigbox' || kind==='pad' || kind==='retail' && p.biz?.anchor && p.biz.tenants.length<2) p.door=shopDoor(p,paths) ?? p.door;
    else if (kind==='strip' || kind==='retail') rowDoors.push(p);
    else if (kind==='mainstreet') {
      readPublicWalls(p,r.face,paths);
      freeBlock(p);
      if (!p.auditorium) p.door=mainstreetDoor(p,paths);
    }
    else if (kind==='apartment') p.door=apartmentDoor(p,paths) ?? p.door;
    else if (['office','tower','hotel','midrise'].includes(kind)) p.door=lobbyDoor(p,paths) ?? p.door;
    else if (kind==='warehouse' && !p.storage) {
      const e=mainFront(ringEdges(p.reg.ring,p));
      if (e?.len>6) p.door=warehouseOffice(p,e,paths).door;
    }
  }
  return p;
}

/**
 * A house on a slope is measured from the ground under its middle; it is lived in from the street. Where the street side stands
 * higher, the storeys and the floor count from there, and the lower storey shows only where the ground falls away (a walkout).
 */
export function streetGrade(obs,reg,side,tile,kind) {
  if (!obs?.good || obs.flat || !tile.rawHeight || !['house','townhouse','rowhouse','tripledecker'].includes(kind)) return obs;
  const d=Math.min(3.2,frontRise(obs,reg,side,tile));
  if (!(d>.6) || obs.eave-d<2.3) return obs;
  return {...obs,ground:obs.ground+d,eave:obs.eave-d,ridge:obs.ridge-d,p95:obs.p95-d,planes:obs.planes.map(q=>({...q,c:q.c-d})),dots:obs.dots?.map(([u,v,y])=>[u,v,y-d]),street:d};
}
/** How much higher the yard before the street side stands than the ground a roof was measured from. */
function frontRise(obs,reg,side,tile) {
  if (!tile.rawHeight) return 0;
  const [u0,v0,u1,v1]=reg.box,[nu,nv]=SIDE[side],cu=(u0+u1)/2+nu*((u1-u0)/2+1.6),cv=(v0+v1)/2+nv*((v1-v0)/2+1.6);
  const along=[nv*(u1-u0)/2,nu*(v1-v0)/2],g=[-.3,0,.3].map(k=>tile.rawHeight(...reg.frame.world(cu+along[0]*k,cv+along[1]*k))).sort((a,b)=>a-b)[1];
  return g-obs.ground;
}

/**
 * The lowest eave the survey finds is often a garage's or a porch's. The main roof is its largest planes: their lower edges are
 * its eave. Where that stands well above the lowest eave, the house is that tall.
 */
export function mainEave(obs,f,kind) {
  if (!obs?.good || obs.flat || !['house','townhouse'].includes(kind)) return obs;
  const big=obs.planes.filter(q=>q.pitch>9 && q.area>f.area*.18).sort((a,b)=>b.area-a.area).slice(0,2);
  if (!big.length) return obs;
  const edge=big.map(q=>Math.min(...q.poly.map(([u,v])=>q.a*u+q.b*v+q.c))).reduce((a,b)=>a+b,0)/big.length,eave=Math.min(obs.ridge-.8,edge);
  return eave>obs.eave+.7?{...obs,eave,low:obs.eave}:obs;
}

/** How far a basement lifts the floor of a one-storey house: what its measured wall has over a tall room and a plain foundation. */
export function raisedBasement(obs,f) {
  if (!obs?.good || obs.flat || f.form!=='ranch' && f.form!=='cape') return 0;
  const over=Math.min(1,obs.eave-floorLift(false)-3);
  return over>.25?Math.round(over*20)/20:0;
}

function worldAnchor(p,a) {
  const f=p.reg.frame,[x,z]=f.world(a.u,a.v),[dx,dz]=f.dir(a.nu,a.nv);
  return {x,z,dirX:dx,dirZ:dz};
}
function garageOf(p) {
  if (p.ringGarage) return p.ringGarage;
  if (p.design?.garage && p.kind!=='mobilehome') return {...worldAnchor(p,p.design.garage),width:p.design.garage.w};
  if (p.kind==='garage') {
    // Detached: doors on the side that faces the nearest drive or street.
    const a=sideAnchor(p,p.front),w=Math.min(4.9,(p.front%2?p.reg.box[2]-p.reg.box[0]:p.reg.box[3]-p.reg.box[1])-.9);
    return w>2.2?{...a,width:w>4.2?4.88:Math.min(w,2.74)}:null;
  }
  return null;
}
/** Middle of a side of the footprint, on the wall itself. */
export function sideAnchor(p,side) {
  const [u0,v0,u1,v1]=p.reg.box,f=p.reg.frame,[nu,nv]=SIDE[side],mu=(u0+u1)/2,mv=(v0+v1)/2,ring=p.reg.local;
  let best=null;
  for (let i=0;i<ring.length;i++) {
    const a=ring[i],c=ring[(i+1)%ring.length],l=Math.hypot(c[0]-a[0],c[1]-a[1]);
    if (l<1.4) continue;
    const dot=((c[1]-a[1])*nu-(c[0]-a[0])*nv)/l;
    if (dot<.85) continue;
    const m=[(a[0]+c[0])/2,(a[1]+c[1])/2],off=Math.abs((m[0]-mu)*nv)+Math.abs((m[1]-mv)*nu);
    const s=l*.5-off*.35+(m[0]*nu+m[1]*nv)*.25;
    if (!best || s>best.s) best={s,m,n:[(c[1]-a[1])/l,-(c[0]-a[0])/l],l};
  }
  if (!best) best={m:[mu+nu*(u1-u0)/2,mv+nv*(v1-v0)/2],n:[nu,nv],l:2};
  const [x,z]=f.world(...best.m),[dx,dz]=f.dir(...best.n);
  return {x,z,dirX:dx,dirZ:dz,run:best.l};
}
/** Door and garage chosen on the wings of a house that is built from its outline: each onto the stretch of outline it belongs to. */
function settleRing(p) {
  const edges=ringEdges(p.reg.ring,p),place=(o,w)=>{
    let best=null;
    for (const e of edges) {
      if (e.nx*o.dirX+e.nz*o.dirZ<.9 || e.len<w+.4) continue;
      const s=Math.max(w/2+.2,Math.min(e.len-w/2-.2,(o.x-e.b[0])*e.rx+(o.z-e.b[1])*e.rz)),[x,z]=e.at(s),d=Math.hypot(x-o.x,z-o.z);
      if (!best || d<best.d) best={e,s,d};
    }
    return best;
  },on=(e,s)=>{const [x,z]=e.at(s);return {x,z,dirX:e.nx,dirZ:e.nz};};
  let G=p.ringGarage,g=G && place(G,G.width),width=G?.width;
  if (G && (!g || g.d>2) && width>2.74) {const one=place(G,2.74);if (one && (!g || one.d<g.d-1)) {g=one;width=2.74;}}
  if (g?.d>5) g=null;
  const d=place(p.ringDoor,.96);
  if (d) {
    if (g && g.e===d.e) {const q=beside(0,d.e.len,{s:g.s,w:width},d.s);d.s=q.s;if (q.garage) {g.s=q.garage.s;width=q.garage.w;} else g=null;}
    p.ringDoor=on(d.e,d.s);
  }
  p.ringGarage=g?{...on(g.e,g.s),width}:undefined;
}
/** Door and garage of a house without wings: both on its main street wall. */
function ringEntry(p,random,hint) {
  const a=sideAnchor(p,p.front),rx=a.dirZ,rz=-a.dirX,flip=random()<.5?1:-1;
  const at=s=>({x:a.x+rx*s,z:a.z+rz*s,dirX:a.dirX,dirZ:a.dirZ});
  if (p.f.area>125 && a.run>8.6 && p.era!=='old') {
    const h=approach(hint,a.x,a.z,a.dirX,a.dirZ);
    if (h) {
      const width=singleLane(hint)?2.74:4.88;
      const s=bayCentre(a.run,width,h.s+a.run/2,true)-a.run/2;
      pair(s,width,s-Math.sign(s || 1)*Math.min(width/2+2,a.run/2+Math.abs(s)-1.2));
      return;
    }
    pair(flip*(a.run/2-3.15),4.88,-flip*Math.min(a.run*.14,2.2)+flip*(a.run<10?-.6:0));
  } else p.ringDoor=at(flip*a.run*.12);
  function pair(g,w,door) {
    const e=beside(-a.run/2,a.run/2,{s:g,w},door);
    p.ringDoor=at(e.s);
    if (e.garage) p.ringGarage={...at(e.garage.s),width:e.garage.w};
  }
}
function doorOf(p) {
  if (p.ringDoor) return p.ringDoor;
  if (p.design?.door) return worldAnchor(p,p.design.door);
  if (['shed','garage','canopy','tank','parking','strip-garage','greenhouse'].includes(p.kind)) return null;
  const {x,z,dirX,dirZ}=sideAnchor(p,p.front);
  return {x,z,dirX,dirZ};
}
const RISE=.175,TREAD=.29;
/**
 * Frontage for the ground stage: doors carry `lift` (nominal threshold over the grade in front), `stoop` (how far
 * the landing and steps reach from the wall) and `walk` {x,z,dirX,dirZ,width}: where a front walk should begin.
 */
function frontage(p) {
  const many=(list,f)=>list?.length>1?list.map(f):undefined;
  const withWalk=(d,porch)=>{
    if (!d) return null;
    const home=RESIDENTIAL.has(p.kind) && p.kind!=='apartment',lift=home?p.lift:p.kind==='apartment'?.16:.06;
    const landing=home?(porch?porch.depth:lift>.75?1.35:lift>.1?1.05:0):0,steps=home?Math.max(0,Math.ceil((lift-.04)/RISE)-1):0,reach=landing+steps*TREAD;
    return {...d,lift,stoop:{depth:landing,steps,reach},walk:{x:d.x+d.dirX*reach,z:d.z+d.dirZ*reach,dirX:d.dirX,dirZ:d.dirZ,width:home?1.1:1.8}};
  };
  const apron=g=>g && {...g,lift:.015};
  return {id:p.id,kind:p.kind,...(p.station && {engineApron:p.station.apron}),driveThrough:p.driveThrough ?? undefined,garage:apron(p.garage),door:withWalk(p.door,p.design?.porch),axis:p.reg.frame.angle,front:p.front,
    garages:many(p.design?.garages,g=>apron({...worldAnchor(p,g),width:g.w})),doors:many(p.design?.doors,d=>withWalk(worldAnchor(p,d),null))};
}

// Recipes travel as plain data.
function strip(p) {
  const {cx,cz,angle}=p.reg.frame;
  p.reg={ring:p.reg.ring,local:p.reg.local,box:p.reg.box,orthogonal:p.reg.orthogonal,moved:p.reg.moved,cx,cz,angle};
  delete p.random;
  if (p.obs?.dots || p.obs?.low) p.obs={...p.obs,dots:null,low:null};
}
/** A recipe ready for assembly. */
export function hydrate(p) {
  return {...p,reg:{...p.reg,frame:makeFrame(p.reg.cx,p.reg.cz,p.reg.angle)},random:rng((p.f.seed^0x9e3d)>>>0)};
}
