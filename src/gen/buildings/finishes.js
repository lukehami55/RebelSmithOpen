// Wall and roof finishes of every class, from the palettes. Draws only from the
// building's own finish stream.
import {hashPoint,hashString,rng,pick,weighted} from '../../core/rng.js';
import {isSchool} from './classrooms.js';
import {townFinish} from './town-walls.js';
import {paintOf,paintSeen} from './roofcolour.js';
import {mainstreetFinish} from './mainstreet-style.js';
import {wallOdds as stockOdds} from './wall-stock.js';
import {wallOdds,wallShares} from './tract.js';
import {flatLook} from './flats.js';
import {rowOf,paintedRow} from './types.js';
import {SLAB,STONEWORK,glassColour,glassOdds,skinOfColour,solidSkin,wordOf} from './tower-skin.js';
import {WALLS,FRONTS,ROOFS,ACCENT,rgb,nearest} from './palette.js';
import {WALL,ROOF,fitRoof,mappedWall,mix,luminance,brickColour,stoneColour,stuccoColour,sidingColour,adobeColour,commercialWall,accentColour,houseStyle} from './style.js';

const BROWNSTONE=rgb('#6f5040');
export const finishStream=p=>rng((p.f.seed^0xF1A5)>>>0);
// How sure each choice is, for whoever needs to know: a stated colour, a seen roof, or the shares of the neighbourhood. The odds of
// a house's form by what it was read from, as counted against the records of homes in many counties.
const FORM_ODDS={count:.8,roof:.8};
const FLAT=[...ROOFS.membrane,...ROOFS.gravel];

// Keep the established school mix and mapped chapel surfaces. Inferred
// public and commercial finishes share the independent draw in town-walls.
function civicWall(p,finish,stated) {
  const g=p.district.group,north=g==='northeast',mid=g==='midwest';
  const west=['california','northwest','desert'].includes(g);
  const random=rng((p.f.seed^0x94d1)>>>0);
  if (isSchool(p)) {
    // Replacing existing brick with another random shade adds no information.
    if (stated || finish.code===WALL.brick || p.district.adobe || random()>(west?.64:mid?.86:.92)) return;
    const buff=random()<(north?.5:west || mid?.4:.24);
    finish.code=WALL.brick;
    finish.colour=pick(random,buff?WALLS.brickTan:WALLS.brick);
    return;
  }
  if (p.worship?.top!=='cross') return;
  if (stated?.clad) {
    const entries={stone:WALLS.ashlar,brick:WALLS.brick,lap:WALLS.siding,stucco:WALLS.stucco,block:WALLS.concrete}[stated.clad];
    finish.church={code:WALL[stated.clad],colour:stated.colour?nearest(entries,stated.colour):pick(random,entries)};
    return;
  }
}

function flatRoof(p,random) {
  // A flat roof with a strong colour all over it is painted metal.
  const painted=paintSeen(p.tint,.5);
  if (painted) return {colour:painted,code:ROOF.seam};
  const colour=p.seen?nearest(FLAT,p.seen):pick(random,FLAT);
  return {colour,code:luminance(colour)>.3?ROOF.membrane:ROOF.gravel};
}

export function retailPalette(group,random,adobe=false,{lat=41,lon=-90}={}) {
  if (adobe && random()<.8) {
    const wall=adobeColour(random);
    return {code:WALL.stucco,wall,base:null,accent:mix(wall,[.2,.12,.07],.3),coping:mix(wall,rgb('#5d4a38'),.5),frame:rgb('#4a3626'),upper:mix(wall,[1,1,1],.1)};
  }
  const odds=stockOdds(lat,lon),brick=random()<(['florida','desert','california'].includes(group)?.08:.2+.36*(odds[0]+odds[1]));
  const code=brick?WALL.brick:random()<.72?WALL.eifs:WALL.block;
  const wall=brick?pick(random,FRONTS[weighted(random,[[0,odds[0]+.1],[1,.08],[2,.25+odds[1]+odds[2]*.5],[3,.1]])]):random()<.09?pick(random,FRONTS[random()<.4?5:6]):code===WALL.eifs?(group==='desert' || group==='florida'?stuccoColour(random):commercialWall(random)):commercialWall(random);
  const kind=random(),base=group==='desert' && kind<.6?
    {code:WALL.block,colour:nearest(WALLS.adobe,mix(wall,[.27,.135,.085],.54))}:kind<.6?{code:kind<.3?WALL.stone:WALL.brick,colour:kind<.3?stoneColour(random):brickColour(random)}:null;
  return {code,wall,base,accent:accentColour(random),coping:random()<.5?rgb('#4a4742'):mix(wall,rgb('#5d574e'),.6),
    frame:random()<.6?[.05,.048,.045]:[.5,.5,.49],upper:nearest(WALLS.commercial,mix(wall,[1,1,1],.22))};
}
const STONES=['#d9d4c8','#b9b4aa','#5a5d60','#3b3d40'].map(rgb),TIMBERS=['#8a6a4f','#9a7b5c','#7a5c45'].map(rgb),SPARK=['#8d4a3c','#b0803c','#4f6a72','#5f7358','#46556a'].map(rgb);
/** The walls of a complex: one builder's choice for all its buildings, by its kind and years and by what homes there are made of. */
function apartmentFinish(p) {
  const g=p.district.group,look=p.flats ?? flatLook(p),random=rng((look.seed^0x3e19)>>>0),dry=['florida','desert','california'].includes(g),shares=wallShares(p.built)??{brick:.4,stucco:dry?.6:.05},r=random(),s=random();
  const brick={code:WALL.brick,colour:look.type==='walkup' || random()<.7?brickColour(random):WALLS.brickTan[Math.floor(random()*WALLS.brickTan.length)]},plaster=()=>({code:WALL.stucco,colour:p.district.adobe?adobeColour(random):stuccoColour(random)});
  const boards=()=>({code:WALL.lap,colour:sidingColour(random)});
  if (look.type==='walkup') {const all=dry && r<.75 || shares.stucco>.35 && r<.6?plaster():brick;return {lower:all,upper:all};}
  if (look.type==='block' || look.type==='gallery') {
    // Masonry through and through; of stucco or painted block where homes are.
    const all=r<(dry?.8:look.type==='gallery'?.25:.05)?plaster():brick,second=s<.3?{code:all.code===WALL.stucco?WALL.stucco:WALL.lap,colour:mix(all.colour,[.7,.68,.62],.5)}:all;
    return {lower:all,upper:second};
  }
  if (look.type==='garden') {
    // Brown stained boards and shingles over brick were the taste of the seventies.
    const wood={code:s<.6?WALL.batten:WALL.shake,colour:TIMBERS[Math.floor(random()*TIMBERS.length)]},low=dry && r<.8?plaster():brick;
    return {lower:low,upper:look.head==='mansard' || r>.62?low:s<.55?wood:boards()};
  }
  if (look.type==='breezeway' || look.type==='corridor') {
    if (dry || shares.stucco>.4) {const a=plaster(),b=plaster();return {lower:a,upper:s<.5?a:b};}
    const low=r<.62?brick:r<.75?{code:WALL.stone,colour:stoneColour(random)}:null,up=look.type==='corridor' && s<.4?{code:WALL.eifs,colour:stuccoColour(random)}:boards();
    if (r>.9 || shares.brick>.55 && s<.5) return {lower:brick,upper:brick};
    return {lower:low ?? up,upper:up};
  }
  // New fronts change their skin at every step: boards of fibre cement light and dark, one of wood grain or colour, brick at the foot.
  const pale={code:WALL.panel,colour:STONES[r<.6?0:1]},dark={code:s<.5?WALL.panel:WALL.lap,colour:STONES[s<.4?3:2]},spark=random()<.55?{code:WALL.lap,colour:TIMBERS[Math.floor(random()*3)]}:{code:WALL.panel,colour:SPARK[Math.floor(random()*SPARK.length)]};
  const foot=random()<.65?(random()<.7?brick:{code:WALL.brick,colour:STONES[2]}):dark;
  return {lower:foot,upper:pale,accents:random()<.5?[dark,spark]:random()<.6?[foot.code===WALL.brick?foot:dark,dark]:[spark,dark,foot]};
}
// Height can route a hotel, hospital or school through the tower generator.
// Preserve the use separately so that wings and podiums agree with the main block.
export function towerUse(p) {
  const b=p.b ?? {},zone=p.f?.zone,anchor=p.biz?.anchor;
  if (/^(hospital|medical|clinic|medical_office)$/.test(b.kind) || p.kind==='office' && (p.clinic || p.f.business==='medical')) return 'medical';
  if (p.kind==='hotel' || /^(hotel|motel)$/.test(b.kind) ||
      /^(hotel|motel|resort|lodging|inn)(_|$)/.test(anchor?.place?.category)) return 'hotel';
  // A restaurant can be the highest-ranked business at a hotel address.
  // Require a lodging record agreeing with the building name, since a
  // booking agent or a short-term rental alone says little about a tower.
  if (b.name && p.biz?.tenants?.some(t=>{
    if (!(t.place?.confidence>=.8) || !/^(hotel|motel|resort|lodging|inn)(_|$)/.test(t.place.category)) return false;
    const words=new Set(b.name.toLowerCase().match(/[\p{L}\d]+/gu));
    const name=new Set((t.place.name || t.text || '').toLowerCase().match(/[\p{L}\d]+/gu));
    let hits=0;
    for (const w of name) if (w.length>2 && !/^(the|hotel|inn|resort|motel)$/.test(w) && words.has(w)) hits++;
    return hits>=2;
  })) return 'hotel';
  if (/^(apartments?|residential|dormitory|condo)/.test(b.kind) || p.kind==='apartment') return 'residential';
  if (/^(school|university|college|library|civic|public|government)$/.test(b.kind)) return 'public';
  if (zone?.medical && p.f.area>700 && !/^(retail|commercial|parking)$/.test(b.kind)) return 'medical';
  if (zone?.education && p.f.area>420 && !b.kind) return 'public';
  return 'office';
}

// Coarse era estimates treat any large floor plate as new. For an
// undated office, distinguish a street-wall block with no forecourt or
// a corner among small lots from an isolated, car-oriented office.
function masonryBlock(p,height) {
  const {b,f}=p;
  // f.year is a date on this building. built.year can be the median
  // age of nearby housing, or a guessed replacement date for a large lot.
  if (b.facadeMaterial || f.year || height>50 || f.area>2200) return false;
  if (f.downtown && p.apron?.length && !f.lot?.parking && !f.lot?.aisles) return true;
  const near=f.near;
  return height<=24 && near?.count>=4 && near.medianArea>0 && near.medianArea<200 &&
    p.corner?.length>0 && f.lot?.parking<.3 && (f.lot.apron ?? 0)<5;
}

// Styles 0, 2, 3 and 4 use the existing punched, ribbon, curtain and
// recessed glazing grids. Concrete fins are solid geometry on style 4.
export function officeForm(p,height) {
  const {f,b}=p,mat=b.facadeMaterial ?? '';
  if (height>=SLAB) return tallForm(p,height,wordOf(b));
  const year=f.year || (!p.built?.replaced && p.built?.year);
  const broad=f.area>=750 && f.wid>=19;
  if (/glass/.test(mat)) return 'curtain';
  if (/brick|stone|marble/.test(mat) || masonryBlock(p,height) || (year?year<1946:p.era==='old')) return 'punched';
  if (height>=15 && broad && (year?year>=1955 && year<=1982:p.era==='mid') &&
      (!mat || /concrete/.test(mat))) return 'brutalist';
  if (height<=21 && !f.downtown && (f.lot?.parking>.06 || f.lot?.aisles || f.lot?.apron>=10)) return 'suburban';
  if (/concrete/.test(mat)) return 'punched';
  return 'punched';
}

const idOf=b=>hashString(String(b.parentId ?? b.family ?? b.id));
/** The draws of a tall building's wall: of their own, so that nothing else of it is drawn anew. */
const skinStream=p=>rng((idOf(p.b)^0x5e31)>>>0);
const carLot=f=>!f.downtown && Boolean(f.lot?.parking>.06 || f.lot?.aisles || f.lot?.apron>=10);
// The map's word on the material, then on the colour, then the odds (tower-skin.js).
function tallForm(p,height,mat) {
  const {f,b}=p,said=mat?null:skinOfColour(b.facadeColor);
  if (/glass/.test(mat) || said==='glass') return 'curtain';
  if (!mat && !said && !masonryBlock(p,height) && skinStream(p)()<glassOdds({year:f.year,height,area:f.area,lot:carLot(f)})) return 'curtain';
  return (!mat || /concrete/.test(mat)) && f.year>=1955 && f.year<=1982 && f.area>=750 && f.wid>=19 && skinStream(p)()>.55?'brutalist':'punched';
}

/**
 * A tower people live in, by the years it went up: punched brick over a stone foot and under a cornice before the war, plain brick
 * after it, stacked balconies on concrete and tan brick from 1960, precast and brick from the eighties, wide glass and panels since.
 * clad: 0 plaster, 1 brick, 2 panel, 3 stone or concrete. every: a balcony on each n-th bay.
 */
export function homeTower(p,height,random) {
  // Where a large plate among small homes made the census's year a guess, a tower may be of any age.
  const guess=!p.f.year && height>=40 && (p.built?.replaced || !p.built && !p.era),known=p.f.year || (guess?weighted(random,p.f.area<800?[[1926,5],[1952,1],[1970,2],[2012,2]]:[[1926,2],[1952,1.2],[1970,3],[1990,1.5],[2012,2.3]]):0) || p.built?.year || {old:1926,mid:1968,new:2010}[p.era] || 1975;
  // The tallest among old houses are seldom of their age.
  const year=!p.f.year && known<1955 && height>45 && random()<.45?2009:known;
  if (year<1942) return {year,age:'old',style:0,clad:random()<.8?1:3,every:3};
  if (year<1960) return {year,age:'plain',style:random()<.85?0:8,clad:1,every:4};
  if (year<1984) return {year,age:'slab',style:weighted(random,[[8,5],[0,2],[1,2]]),clad:weighted(random,[[1,4],[3,3.4],[2,1.2],[0,.8]]),every:2};
  if (year<2004) return {year,age:'late',style:weighted(random,[[8,4],[0,3],[1,2]]),clad:weighted(random,[[1,3.4],[3,3.4],[0,2]]),every:3};
  const pane=glassOdds({year:p.f.year,height,home:true});
  return {year,age:'new',style:random()<pane?3:weighted(random,[[8,5],[1,2],[4,1]]),clad:weighted(random,[[2,4.5],[1,2.4],[3,1.8]]),every:3};
}

// The pressed and common brick of the old city rows: redder and darker than what is laid now.
const ROW_BRICK=['#8a4636','#7d3f33','#93503c','#74403a','#8f5a48','#6b3a33'].map(rgb);
/** Towers and offices; all parts of one building share it. */
export function towerFinish(p) {
  const b=p.b,random=rng(idOf(b)^0x77);
  const use=towerUse(p),ward=use==='medical';
  const residential=use==='residential' || use==='office' && p.f.zone?.residential && (p.kind==='midrise' || p.kind==='tower'),height=p.massing.height ?? 20;
  const mat=height>=SLAB?wordOf(b):b.facadeMaterial ?? '',pickSkin=skinStream(p);pickSkin();
  let clad,style,skin=null;
  if (/glass/.test(mat)) style=3;
  if (/brick/.test(mat)) clad=1;else if (/metal/.test(mat)) clad=2;else if (/stone|concrete|marble/.test(mat)) clad=3;else if (/plaster|stucco|adobe/.test(mat)) clad=0;
  const form=ward?'medical':use==='office' && !residential?officeForm(p,height):null;
  if (form==='brutalist') {style=4;clad=3;}
  if (form==='suburban') {style=2;clad??=height<12?1:2;}
  if (form==='punched' && height>=SLAB && !masonryBlock(p,height)) {
    const said=mat?null:skinOfColour(b.facadeColor);
    skin=solidSkin({year:p.f.year,area:p.f.area,lot:carLot(p.f),broad:mat!==(b.facadeMaterial ?? ''),pick:pickSkin});
    style=skin.style;clad??=said?said==='brick'?1:3:skin.clad;
    if (style===4 && /brick|stone|marble/.test(mat)) style=1;
  }
  if (form==='punched' && !skin) {style=0;clad??=p.era==='old' || masonryBlock(p,height)?1:3;}
  if (form==='curtain') style=3;
  // Wards: single windows in brick before the war's end, bands of glass between courses of brick or precast since the sixties.
  const wardYear=p.f.year || p.built?.year || (p.era==='old'?1935:p.era==='mid'?1968:1995);
  const home=residential?homeTower(p,height,random):null;
  style??=ward?(wardYear<1958?0:height<9 && wardYear<1985?0:2):home?home.style:use==='hotel'?7:
    height>55?weighted(random,[[3,.8],[4,1.5],[0,2],[1,2.6],[2,1.5]]):height>24?weighted(random,[[1,3],[2,2],[3,.5],[4,1],[5,.8]]):weighted(random,[[2,3],[1,3],[5,.5],[3,.6]]);
  if (ward && !mat && !b.facadeColor && !p.district?.adobe) clad=height<32 && p.era!=='new'?1:3;
  clad??=home?home.clad:weighted(random,[[1,2.6],[2,2.2],[3,3],[0,.8]]);
  const adobe=(/adobe/.test(mat) || p.district?.adobe && !mat && !b.facadeColor) && height<24 && style!==3;
  if (adobe) clad=0;
  const sunny=['florida','desert','california'].includes(p.district?.group);
  if (sunny && !mat && !b.facadeColor && height<32 && clad===1 && style!==3 && !adobe) clad=0;
  // A glass curtain drawn over an explicitly mapped masonry finish hides
  // the mapped material entirely. Retain broad windows between solid piers.
  if (style===3 && mat && !/glass/.test(mat) && mappedWall(b)?.clad) style=4;
  // A block of the town's own height: red and buff brick as the place has them, buff and white cast stone, panels dark and white rather than grey.
  const odds=stockOdds(p.f?.region?.lat ?? 41,p.f?.region?.lon ?? -90),blend=height<32 && !ward && !adobe && style!==3 && home?.age!=='old' &&
    [null,[[0,odds[0]+.15],[1,.1],[2,.3+odds[1]+odds[2]*.6],[3,.07]],[[5,3],[3,3],[4,1.5],[6,1]],[[2,4],[3,2],[4,1]]][clad];
  const entries=blend?FRONTS[weighted(random,blend)]:adobe?WALLS.adobe:style===3?WALLS.glass:clad===1?home?.age==='old'?WALLS.brick:[...WALLS.brick,...WALLS.brickTan]:clad===2?WALLS.panel:clad===3?[...WALLS.stone,...WALLS.concrete]:sunny && !b.facadeColor?WALLS.stuccoLight:WALLS.commercial;
  const mapped=/^#[\da-f]{6}$/i.test(b.facadeColor ?? '')?rgb(b.facadeColor):null;
  const tall=height>=SLAB && clad===3 && style!==3 && !ward,stock=pick(random,ward && clad===1?WALLS.brick:entries);
  const colour=mapped?nearest(tall?STONEWORK:entries,mapped):style===3?glassColour(pickSkin):skin?.colours && clad===3?pick(pickSkin,skin.colours):stock;
  return {use,form,residential,age:home?.age ?? null,every:home?.every ?? 3,style,clad,colour,bay:form==='brutalist'?3.1:style===3?1.5:style===4?3+random()*1.5:style===2?3+random()*.8:style===5?4.4:style===7?3.9:ward?3.3:residential?3.3+random()*.5:2.8+random()*.9,
    floorH:residential || use==='hotel'?3.1:3.75+random()*.25,frame:(home?.age==='old'?random()*0+.9:random())<.6?[.05,.05,.05]:[.4,.4,.4]};
}

// Resolve explicit materials after the ordinary finish draws. Changing
// one mapped colour must not reroll the canopy, windows or adjacent shops.
function mappedFinishes(p,style,finish,wall) {
  const b=p.b;
  if (b.roofMaterial || b.roofColor) {
    // Of slopes round a level middle a word for a flat roof tells the middle.
    const m=String(b.roofMaterial ?? '').toLowerCase().replace(p.deckTone?/gravel|membrane|rubber|bitumen|concrete/g:/$^/,'');
    const code=/metal|copper|steel|zinc|\btin\b|alumini?um/.test(m)?ROOF.seam:
      /shingle|slate/.test(m)?ROOF.shingle:/tile|terracotta/.test(m)?ROOF.tile:
      /gravel/.test(m)?ROOF.gravel:/membrane|rubber|bitumen|concrete/.test(m)?ROOF.membrane:null;
    const colour=/^#[\da-f]{6}$/i.test(b.roofColor)?rgb(b.roofColor):null;
    if (code!=null || colour) {
      const roof=finish.roof;
      style.roofCode=code ?? style.roofCode;
      style.roof=fitRoof(colour ?? p.tone?.tone ?? p.seen ?? style.roof,style.roofCode);
      if (roof) {
        roof.code=code ?? roof.code;
        roof.colour=fitRoof(colour ?? p.seen ?? roof.colour,roof.code);
      }
      if (finish.seam) finish.seam=fitRoof(colour ?? p.seen ?? finish.seam,ROOF.seam);
    }
  }
  if (!(wall || b.facadeMaterial) || p.wharf==='tickets') return;
  if (!/^(pad|mainstreet|strip|retail|bigbox|school|civic|warehouse|barn|apartment)$/.test(p.kind)) return;
  const mat=b.facadeMaterial ?? '';
  const code=/metal|steel|alumini?um/.test(mat)?WALL.metal:/concrete/.test(mat)?WALL.concrete:WALL[wall?.clad];
  if (code==null && !wall?.colour) return;
  // The map's 'beige' is a name for buff walls, not the pale yellow it is drawn in.
  const target=/^#f5f5dc$/i.test(b.facadeColor)?FRONTS[2][2]:wall?.colour ?? finish.pal?.wall ?? finish.colour ?? finish.pal?.lower?.colour;
  const shops=/^(pad|mainstreet|strip|retail|bigbox|apartment)$/.test(p.kind) && FRONTS.flat();
  const entries=code===WALL.metal?WALLS.metal:code===WALL.concrete?WALLS.concrete:
    code===WALL.stone?WALLS.stone:shops && (code==null || code===WALL.brick)?[...WALLS.brick,...shops]:code===WALL.brick?[...WALLS.brick,...WALLS.brickTan]:
    code===WALL.stucco?WALLS.stucco:[...WALLS.commercial,...WALLS.sidingDeep];
  const colour=nearest(entries,target);
  const apply=f=>{f.code=code ?? f.code;f.colour=colour;};
  if (finish.colour) apply(finish);
  if (finish.metal!=null) finish.metal=finish.code===WALL.metal;
  const {pal,main}=finish;
  if (pal?.wall) {pal.code=code ?? pal.code;pal.wall=colour;}
  if (pal?.lower) {apply(pal.lower);apply(pal.upper);}
  if (main) {
    apply(main.side);
    for (const front of main.fronts) apply(front);
  }
}

/** -> {style (house finishes, all classes), finish (class specific), certain} */
export function finishOf(p) {
  const random=finishStream(p),g=p.district.group,kind=p.kind;
  const stated=mappedWall(p.b);
  // On commercial walls the shop palette below owns the cladding. A
  // house's garage trim draw depends on its wall tone and would otherwise
  // shift the stream before the first shopfront.
  const mapped=/^(pad|mainstreet|strip|retail|bigbox)$/.test(kind)?null:stated;
  const style=houseStyle(p.district,p.model,random,{storeys:p.massing.storeys,form:p.massing.form,roofSeen:p.seen,roofTone:p.tone ?? null,mapped,shore:p.shore,country:p.f.near?.count<4,painted:p.tint?.share>.45 && p.tint.sure?paintOf(p.tint):null});
  let finish={};
  switch (kind) {
    case 'strip': case 'retail': case 'bigbox': case 'pad': case 'mainstreet': {
      const pal=retailPalette(g,random,p.district.adobe,p.f.region);
      finish={pal,roof:flatRoof(p,random),tall:random()<.5};
      if (p.wharf==='tickets') {
        pal.code=stated?.clad?WALL[stated.clad] ?? pal.code:WALL.lap;
        pal.wall=stated?.colour ?? (stated?.clad?pal.wall:mix(pal.wall,rgb('#fbfaf1'),.84));
        pal.coping=pal.frame=pick(random,['#264961','#355a54','#663831'].map(c=>rgb(c)));
        pal.base=null;
      }
      if (kind==='mainstreet') {
        const box=p.reg.box;
        finish.main=mainstreetFinish(p,random,p.front%2?box[2]-box[0]:box[3]-box[1]);
        pal.code=finish.main.side.code;pal.wall=finish.main.side.colour;
      }
      break;
    }
    case 'apartment': finish={pal:apartmentFinish(p),roof:flatRoof(p,random),flatChance:random(),hip:random()<p.district.hip+.15};break;
    case 'warehouse': case 'barn': {
      const metal=p.f.area<2600?random()<.65:random()<.25,barnMetal=random()<.6;
      const code=kind==='barn'?(barnMetal?WALL.metal:WALL.batten):metal?WALL.metal:random()<.6?WALL.tilt:WALL.block;
      const colour=code===WALL.metal?pick(random,WALLS.metal):code===WALL.batten?pick(random,WALLS.barn):commercialWall(random);
      finish={code,colour,metal:code===WALL.metal,pal:{...retailPalette(g,random,false,p.f.region),code,wall:colour,base:null},roof:flatRoof(p,random),
        seam:paintSeen(p.tint,.35,false) ?? (p.seen?nearest(ROOFS.seam,p.seen):pick(random,ROOFS.seam)),band:random()<.4};
      break;
    }
    case 'school': case 'civic': case 'church': {
      const south=['florida','desert','california'].includes(g),code=p.district.adobe && random()<.85 || south && random()<.6?WALL.stucco:random()<.82?WALL.brick:WALL.block;
      const white=random();
      // A strongly coloured roof over the whole block is sloped metal unless the survey says it is flat.
      const painted=paintSeen(p.tint,p.tint?.cool?.22:.4,false);
      finish={painted,code,colour:code===WALL.brick?brickColour(random):p.district.adobe?adobeColour(random):south && code===WALL.stucco?stuccoColour(random):commercialWall(random),trim:mix(stoneColour(random),[.6,.58,.53],.5),roof:flatRoof(p,random),
        church:/cathedral|basilica/.test(`${p.b.kind} ${p.b.name ?? ''}`.toLowerCase())?{code:WALL.stone,colour:pick(random,WALLS.ashlar)}:p.district.adobe?{code:WALL.stucco,colour:adobeColour(random)}:south && white<.7?{code:WALL.stucco,colour:stuccoColour(random)}:white<(p.f.area>650?.72:.45)?{code:WALL.brick,colour:brickColour(random)}:white<.86 && p.f.area<700?{code:WALL.lap,colour:WALLS.siding[0]}:{code:WALL.stone,colour:pick(random,WALLS.ashlar)}};
      civicWall(p,finish,stated);
      // A wall colour the map states: the nearest of its material's entries, for the church as for the hall.
      if (stated?.colour && kind==='church' && !(p.worship?.top==='cross' && stated.clad)) {
        const code=stated.clad==='stone'?WALL.stone:stated.clad==='lap'?WALL.lap:stated.clad==='brick'?WALL.brick:null;
        const entries=code===WALL.stone?WALLS.ashlar:code===WALL.lap?WALLS.siding:code===WALL.brick?[...WALLS.brick,...WALLS.brickTan]:[...WALLS.brick,...WALLS.brickTan,...WALLS.ashlar,WALLS.siding[0]];
        const colour=nearest(entries,stated.colour);
        finish.church={code:code ?? (WALLS.ashlar.includes(colour)?WALL.stone:colour===WALLS.siding[0]?WALL.lap:WALL.brick),colour};
      }
      break;
    }
    case 'parking': finish={colour:random()<.25?brickColour(random):pick(random,WALLS.concrete),roof:{colour:ROOFS.gravel[0],code:ROOF.membrane}};break;
    case 'tower': case 'midrise': case 'office': case 'hotel': {
      const t=towerFinish(p),code=[WALL.eifs,WALL.brick,WALL.panel,WALL.concrete][t.clad],same=random()<.5 && t.age!=='old' || t.use==='medical' && t.clad===1;
      finish={...t,code,baseCode:same?code:WALL.concrete,baseColour:same?t.colour:stoneColour(random),roof:flatRoof(p,random)};
      break;
    }
    case 'canopy': finish={roof:{colour:p.fuel?ROOFS.membrane[1]:ROOFS.gravel[1],code:p.fuel?ROOF.membrane:ROOF.seam},band:pick(random,ACCENT)};break;
    default: {
      // Rows are built together: one brick, one cornice.
      const row=kind==='rowhouse',together=rng(hashPoint(Math.floor(p.f.fix[0]/60),Math.floor(p.f.fix[1]/60),17)),rowMade=brickColour(together),rowTrim=together()<.5,rowChance=together(),rowBrick=row && !(p.built?.year>=1946) && !['california','desert','florida'].includes(g) && together()<.72?pick(together,ROW_BRICK):rowMade;
      // Of 28 fronts of old rows in street photographs of the northeast and the south 26 were brick, bare or painted.
      // Since the sixties a row is walled like the houses of its place and years, with rather more brick.
      const late=row && p.built?.year>=1965,own=late?wallShares(p.built)?.brick ?? .3:0;
      const flatHouse=p.flat && !row && kind!=='tripledecker',flats=flatHouse && p.built?.year<1946 && ['midwest','northeast'].includes(g),brick=flats?random()<.86:late?rowChance<Math.min(.8,own*1.5+.06):row && rowChance<(p.f.region?.lat>37.5 && p.f.region.lat<41 && p.f.region.biome==='northeast'?.95:['florida','desert','california','northwest'].includes(g)?.15:.9);
      const shared=row && !late?rowOf(p):null;
      const sunny=['desert','california','florida'].includes(g),code=(flatHouse || row && p.district.adobe) && sunny?WALL.stucco:brick?WALL.brick:style.code;
      if (brick && shared?.brownstone) {finish={code:WALL.eifs,colour:BROWNSTONE,rowTrim:true,smooth:true,roof:flatRoof(p,random)};break;}
      const paint=brick && shared?paintedRow(p.f.seed):null;
      const colour=paint ?? (flatHouse && sunny && style.code!==WALL.stucco?stuccoColour(random):brick?(random()<.8?rowBrick:style.code===WALL.brick?style.wall:brickColour(random)):style.wall);
      finish={code,colour,rowTrim,roof:flatRoof(p,random)};
    }
  }
  if (kind==='civic' || kind==='church' || kind==='office' || kind==='hotel') townFinish(p,finish,stated);
  mappedFinishes(p,style,finish,stated);
  const fallback=p.b.facadeColorSource==='OpenFreeMap' || p.b.source==='OpenFreeMap';
  const odds=kind==='house' && !stated?.colour?wallOdds(p.built,style.main):null;
  const certain={wall:stated?.colour?.length?(fallback?.55:.9):stated?.clad?.6:odds ?? (p.seen?.35:.25),roof:p.b.roofColor?.85:p.seen?.75:.2,form:kind==='house'?FORM_ODDS[p.f.formFrom] ?? .75:null};
  return {style,finish,certain};
}
