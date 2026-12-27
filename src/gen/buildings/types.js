// House types: what a passer-by knows a street by. A foursquare, a bungalow, a Tudor, a ranch, a garrison colonial, the many gables
// of 2005: each is a whole (how the porch sits, where the brick stops, how the windows are spaced, what stands on the roof), and a
// builder put up a few of them side by side. The type is chosen by the years, the region, the outline, the floors and the roof the
// survey measured; it never asks for a form the measured roof rules out. All weights are general habits of American building
// (field guides to house styles, the RECS shares of cladding by region and years), never a list of places.
import {rng,hashPoint,hashString} from '../../core/rng.js';
import {WALL,ROOF,stuccoColour,mix,scale,rgb,luminance} from './style.js';
import {WALLS,ROOFS,TRIM,TRIM_BRONZE,TRIM_SAND,TRIM_PAINTED,SHUTTERS,DOORS,nearest} from './palette.js';
import {wallShares} from './tract.js';

/** 0..1: how much a year belongs to a type that came in from a to b and went out from c to d. */
const years=(y,a,b,c,d)=>y<=a || y>=d?0:y<b?(y-a)/(b-a):y>c?(d-y)/(d-c):1;
const by=(g,o,rest=1)=>o[g] ?? rest;
const low=h=>h.form?h.form==='ranch' || h.form==='cape':h.storeys<=1.5;
const one=h=>h.form?h.form==='ranch':h.storeys<=1;
const two=h=>h.form?h.form==='two':h.storeys>=2;
// How far the roof allows a type with its gable to the street, along the street, or hipped. Unknown roofs allow all.
const gabled=h=>(h.hip===null?.8:h.hip<.3?1:h.hip<.6?.25:0);
const facing=h=>h.across===null?.6:h.across?1.3:0;
const along=h=>h.across===null?.7:h.across?0:1.2;
const hipped=h=>h.hip===null?.6:h.hip>.55?1.5:h.hip>.3?.5:0;
const steep=(h,s)=>h.slope===null?.7:h.slope>=s?1.2:h.slope>=s*.8?.35:0;
const SOUTH={south:1,texas:.8,florida:.8},STUCCO={california:1,desert:1,florida:.9,south:.7,texas:.25};

/**
 * h: {year, group (style.js biomeGroup), form, storeys, wide, deep (m, seen from the street), area, across (the ridge runs at the street:
 *  true, false or null), hip (0..1 or null), slope (or null), clad (main wall), gable (a steep gable on the front was measured)} -> weight
 */
export const ODDS={
  // Before the war, two floors.
  foursquare:h=>two(h)*years(h.year,1896,1906,1928,1938)*Math.max(hipped(h),h.across===null?.4:0)*(h.wide>6.6 && h.wide<13)*4*by(h.group,{midwest:1.2,california:.5,desert:.4,florida:.4}),
  queenanne:h=>two(h)*years(h.year,1866,1884,1906,1939)*steep(h,.55)*(h.wide>6.4)*1.5,
  gablefront:h=>two(h)*years(h.year,1855,1880,1928,1946)*facing(h)*gabled(h)*(h.wide<10)*2.4,
  double:h=>two(h)*years(h.year,1898,1908,1930,1942)*facing(h)*gabled(h)*(h.wide>7 && h.wide<11.5 && h.deep>11.5)*by(h.group,{midwest:2,northeast:1.5},.15),
  homestead:h=>two(h)*years(h.year,1800,1840,1915,1942)*along(h)*gabled(h)*1.3,
  colonial:h=>two(h)*years(h.year,1912,1924,1956,1972)*along(h)*(h.wide>8)*2.4*by(h.group,{northeast:1.4,south:1.2,california:.3,desert:.2,florida:.3}),
  tudor:h=>(two(h) || h.form==='cape')*years(h.year,1916,1926,1941,1950)*steep(h,.7)*(/brick|stucco|stone/.test(h.clad)?1.5:.14)*(h.gable?2.2:h.across===null?.8:.45)*1.4*by(h.group,{midwest:1.3,florida:.2,desert:.3}),
  // Before the war, one floor or one and a half.
  bungalow:h=>low(h)*years(h.year,1900,1910,1932,1946)*3.2*by(h.group,{california:1.3,northwest:1.3}),
  brickbungalow:h=>low(h)*years(h.year,1906,1914,1932,1946)*hipped(h)*(h.wide<11 && h.deep>11)*(h.clad==='brick')*by(h.group,{midwest:9,northeast:1},.4),
  shotgun:h=>one(h)*years(h.year,1840,1870,1928,1946)*by(h.group,SOUTH,0)*(h.wide<6.8 && h.deep>h.wide*1.7)*9,
  raisedcottage:h=>low(h)*years(h.year,1800,1850,1915,1942)*by(h.group,SOUTH,0)*(h.wide>7)*1.8,
  worker:h=>low(h)*years(h.year,1840,1875,1922,1944)*facing(h)*gabled(h)*(h.wide<9.5)*2.2,
  cottage:h=>low(h)*years(h.year,1800,1850,1930,1948)*.7,
  spanish:h=>years(h.year,1910,1920,1939,1950)*by(h.group,STUCCO,0)*(h.clad==='stucco')*6,
  // The middle of the century.
  cape:h=>(h.form==='cape')*years(h.year,1922,1934,1960,1972)*along(h)*gabled(h)*3.4*by(h.group,{northeast:1.5}),
  minimal:h=>low(h)*years(h.year,1932,1939,1954,1962)*(h.area<150)*2.2,
  ranch:h=>low(h)*years(h.year,1943,1952,1982,1994)*3,
  blockranch:h=>low(h)*years(h.year,1938,1950,1980,1992)*by(h.group,STUCCO,0)*(h.clad==='stucco')*8,
  split:h=>(h.form==='split')*14*(h.year>1940),
  garrison:h=>two(h)*years(h.year,1950,1960,1979,1990)*along(h)*3*by(h.group,{midwest:1.4,california:.3,desert:.2,florida:.2}),
  plainbox:h=>two(h)*years(h.year,1946,1965,1985,1998)*.7,
  // Since about 1980.
  garagefront:h=>two(h)*years(h.year,1976,1984,2001,2010)*3,
  // The long box with its row of narrow windows, sold as a colonial from the bicentennial until the crash of 2008 and since.
  newcolonial:h=>two(h)*years(h.year,1974,1982,2010,2024)*(along(h)+.25*(h.hip>.4))*(h.wide>9.6 && h.wide<19 && h.wide>h.deep*.95)*4.5*by(h.group,{northeast:1.6,midwest:1.2,south:1.2,northwest:.4},.1),
  multigable:h=>two(h)*years(h.year,1995,2003,2200,2201)*3.4,
  modernfarm:h=>(two(h) || h.form==='cape')*years(h.year,2011,2017,2200,2201)*1.4,
  newranch:h=>low(h)*years(h.year,1978,1988,2200,2201)*3,
  brickhouse:h=>!low(h)*years(h.year,1968,1980,2016,2030)*(h.clad==='brick')*by(h.group,{texas:9,south:5,midwest:1},.6),
  mediterranean:h=>years(h.year,1968,1980,2200,2201)*by(h.group,STUCCO,0)*(h.clad==='stucco')*(low(h)?2.6:9),
  // What nothing else fits.
  plain:h=>.02,
};
export const TYPE_NAMES=Object.keys(ODDS);

// A few types to a street: the noise a street shares is as large as a house's own, so the likelier types repeat along it.
const gumbel=u=>-Math.log(-Math.log(Math.max(1e-6,Math.min(1-1e-6,u))));
/** The type of a house. o: {seed (the house's), key (its neighbourhood's), fix [x,z] nationwide metres} */
export function typeOf(h,{seed,key=0,fix=[0,0]}) {
  const own=rng((seed^0x7a11)>>>0),street=rng(hashPoint(Math.floor(fix[0]/140),Math.floor(fix[1]/140),0x51)),group=rng((key^0x6e21)>>>0);
  let best='plain',most=-Infinity;
  for (const name of TYPE_NAMES) {
    const n=.55*gumbel(own())+.6*gumbel(street())+.35*gumbel(group()),w=Number(ODDS[name](h));
    if (!(w>.001)) continue;
    const score=Math.log(w)+n;
    if (score>most) {most=score;best=name;}
  }
  return best;
}

// Share of new sided homes with a second wall of brick, and of stone and the like, in the nineties, the 2000s, the 2010s and since (Census
// Bureau, Characteristics of New Housing, secondary exterior wall of homes in vinyl).
const SECOND={northeast:[[22,6],[16,12],[11,18],[9,20]],midwest:[[38,4],[42,10],[32,27],[26,37]],south:[[25,2],[29,5],[27,19],[27,18]],west:[[29,4],[22,16],[16,36],[9,38]]};
const REGION={northeast:'northeast',midwest:'midwest',south:'south',texas:'south',florida:'south'};
/** The second wall of a sided house built since about 1980: 'brick', 'stone' or null. t: 0..1, its street's draw. */
export function secondWall(year,group,t) {
  const [brick,stone]=SECOND[REGION[group] ?? 'west'][Math.max(0,Math.min(3,Math.floor((year-1990)/10)))];
  return t*100<brick?'brick':t*100<brick+stone?'stone':null;
}
const faced=(h,t,to)=>{const of=h.clad==='lap'?secondWall(h.year,h.group,t):null;return of && {of,to};};

// Masonry under or before the boards of a sided house from before 1980 goes by its form. In street photographs of 18 states none of 32 such
// homes in neighbourhoods of 1946 to 1979 and none of 15 in older ones had any, so it is rare on a bungalow, a cape or a plain box; but of
// 16 split levels and raised ranches in the Northeast 14 stood on brick or stone (8 on stone), and at least five of nine homes of two
// floors looked at in the Midwest had brick below. West of the plains it is seldom seen. MASON: how much of the usual share a part of the country has.
const MASON={midwest:1,northeast:.95,south:.9,texas:.9},mason=h=>MASON[h.group] ?? .35;
const pick=(r,list)=>list[Math.min(list.length-1,Math.floor(r()*list.length))];
/**
 * How a house of a type is put together. r: its own random stream, s: its street's. -> {
 *  porch:{kind:'stoop'|'portico'|'full'|'gable'|'hip'|'shed'|'arch', post, depth, inset (under the main roof), balcony, double, rail},
 *  over (eaves, m), dormer {n,w,kind}, gables ('steep'|'small'|'several'|'double'|'none'), chimney {at,w,clad},
 *  bay {storeys,at:'end'|'middle',w}, turret, jetty (m), face {of:'brick'|'stone',to:'sill'|'floor'|'eave'}, below (brick under siding all round),
 *  gableClad, timber, brackets, win {spacing,w,tall,upper,living,side}, casing, shutters, muntins, dark (window frames), arch:'window'|'door'}
 */
const LOOKS={
  foursquare:(h,r,s)=>({porch:{kind:'full',hip:true,post:pick(s,['craftsman','pier','box','brick','round']),depth:2.4,rail:r()<.6},over:.62,dormer:{n:r()<.82?1:0,w:2.3,kind:r()<.75?'hip':'gable'},chimney:{at:r()<.65?'ridge':'none',w:.34},
    win:{spacing:3,w:.98,tall:1.5,upper:'hung',living:r()<.5?'pair':'triple'},casing:.125,belt:r()<.4,muntins:r()<.25,shutters:r()<.12}),
  queenanne:(h,r,s)=>({porch:{kind:'full',hip:true,post:s()<.7?'turned':'round',depth:2.1,rail:true},over:.4,gables:'steep',bay:{storeys:2,at:'end',w:2.7},turret:r()<.35,chimney:{at:'ridge',w:.36},gableClad:'shake',
    win:{spacing:2.3,w:.84,tall:1.72,upper:'hung',living:'hung'},casing:.135,belt:true,colourful:.45}),
  gablefront:(h,r,s)=>({porch:{kind:'full',hip:s()<.5,post:pick(s,h.year<1908?['turned','box','turned']:['craftsman','box','pier','brick']),depth:2.1,rail:r()<.75},over:.36,chimney:{at:r()<.6?'ridge':'none',w:.3},gableClad:r()<.45?'shake':null,
    win:{spacing:2.35,w:.86,tall:1.55,upper:'hung',living:r()<.35?'pair':'hung'},casing:.12,attic:r()<.6?'pair':'hung',returns:s()<.4}),
  double:(h,r,s)=>({porch:{kind:'full',post:s()<.6?'pier':'box',depth:2.4,rail:true,double:r()<.62,balcony:true},over:.45,chimney:{at:'ridge',w:.4},gableClad:r()<.6?'shake':null,
    win:{spacing:2.7,w:.95,tall:1.5,upper:'pair',living:'triple'},casing:.125,attic:'triple',belt:true}),
  homestead:(h,r,s)=>({porch:{kind:'full',hip:s()<.4,post:s()<.5?'turned':'box',depth:2,rail:r()<.6},over:.34,chimney:{at:r()<.7?'ridge':'end',w:.32},win:{spacing:2.6,w:.86,tall:1.55,upper:'hung',living:'hung'},casing:.12,returns:s()<.5,shutters:r()<.3}),
  colonial:(h,r,s)=>({porch:{kind:r()<.55?'portico':'stoop',post:'round',depth:1.4,gable:r()<.6},over:.26,dormer:{n:h.year<1946 && r()<.3?3:0,w:1.62,kind:'gable'},chimney:{at:r()<.75?'end':'none',w:.46},
    win:{spacing:2.35,w:.94,tall:1.45,upper:'hung',living:'hung'},casing:.1,shutters:r()<.8,muntins:r()<.85,centre:true}),
  tudor:(h,r)=>({porch:{kind:'stoop'},over:.16,gables:'steep',chimney:{at:r()<.62?'front':'end',w:.46},timber:r()<.6,arch:'door',face:/brick|stone/.test(h.clad)?null:{of:'brick',to:r()<.6?'floor':'eave'},
    win:{spacing:3.1,w:1.15,tall:1.4,upper:'casement',living:'triple'},casing:.07,muntins:true}),
  bungalow:(h,r,s)=>({porch:r()<.72?{kind:'full',inset:true,post:pick(s,['craftsman','craftsman','pier','brick']),depth:2.4,rail:r()<.45}:{kind:'gable',wide:.62,post:pick(s,['craftsman','pier']),depth:2.3,rail:r()<.4},over:.78,
    dormer:{n:r()<.7?1:0,w:3,kind:r()<.55?'gable':'shed'},chimney:{at:r()<.6?'end':'none',w:.42},gableClad:r()<.65?(r()<.6?'shake':'batten'):null,brackets:true,win:{spacing:3.2,w:1,tall:1.4,upper:'pair',living:r()<.5?'triple':'pair'},casing:.14,attic:'pair',
    face:r()<.05 && h.clad==='lap'?{of:r()<.6?'brick':'stone',to:'sill'}:null}),
  brickbungalow:(h,r)=>({porch:{kind:'stoop'},over:.6,bay:{storeys:1,at:'middle',w:3.7},dormer:{n:r()<.75?1:0,w:2.2,kind:'hip'},chimney:{at:'end',w:.4},win:{spacing:3.2,w:1,tall:1.45,upper:'hung',living:'triple'},casing:.09,side:true}),
  shotgun:(h,r,s)=>({porch:{kind:'full',inset:r()<.5,hip:true,post:pick(s,['turned','box','turned']),depth:1.9,rail:r()<.4},over:.42,win:{spacing:1.9,w:.86,tall:1.85,upper:'hung',living:'hung'},casing:.12,shutters:r()<.45,chimney:{at:'none'},colourful:.3,brackets:s()<.4,attic:'louver'}),
  raisedcottage:(h,r,s)=>({porch:{kind:'full',inset:r()<.7,post:pick(s,['box','round','turned']),depth:2.3,rail:r()<.6},over:.36,dormer:{n:r()<.55?2:0,w:1.62,kind:'gable'},chimney:{at:r()<.5?'end':'none',w:.42},
    win:{spacing:2.5,w:.92,tall:1.75,upper:'hung',living:'hung'},casing:.12,shutters:r()<.6,centre:true}),
  worker:(h,r,s)=>({porch:{kind:r()<.7?'full':'shed',post:pick(s,['turned','box','craftsman']),depth:1.9,rail:r()<.6,hip:s()<.4},over:.36,chimney:{at:r()<.6?'ridge':'none',w:.28},win:{spacing:2.4,w:.86,tall:1.5,upper:'hung',living:r()<.3?'pair':'hung'},casing:.115,gableClad:r()<.35?'shake':null,attic:r()<.5?'pair':'hung'}),
  cottage:(h,r,s)=>({porch:{kind:r()<.55?'full':'shed',post:pick(s,['turned','box','craftsman']),depth:1.9,rail:r()<.5},over:.36,chimney:{at:r()<.6?'ridge':'none',w:.3},win:{spacing:2.6,w:.9,tall:1.45,upper:'hung',living:'hung'},casing:.115}),
  spanish:(h,r)=>({porch:{kind:'arch',depth:1.5},over:.14,chimney:{at:r()<.4?'front':'none',w:.44},arch:'window',tile:true,win:{spacing:3.1,w:1.05,tall:1.35,upper:'casement',living:'triple'},casing:0,muntins:r()<.6}),
  cape:(h,r)=>({porch:{kind:r()<.35?'portico':'stoop',post:'round',depth:1.3,gable:true},over:.2,dormer:{n:r()<.72?2:0,w:1.62,kind:'gable'},chimney:{at:r()<.45?'end':'ridge',w:.4},win:{spacing:2.7,w:.98,tall:1.35,upper:'hung',living:r()<.3?'pair':'hung'},casing:.1,shutters:r()<.7,muntins:r()<.8,centre:true,
    face:r()<.05 && h.clad==='lap'?{of:'brick',to:'eave'}:null}),
  minimal:(h,r)=>({porch:{kind:r()<.6?'stoop':'shed',post:'iron',depth:1.3},over:.24,gables:'small',chimney:{at:r()<.35?'end':'ridge',w:.3},win:{spacing:3,w:1,tall:1.3,upper:'hung',living:r()<.55?'triple':'pair'},casing:.09,shutters:r()<.42,muntins:r()<.45}),
  ranch:(h,r,s)=>({porch:{kind:r()<.62?'stoop':'shed',post:s()<.55?'iron':'box',depth:1.5},over:.66,chimney:{at:r()<.5?'ridge':'none',w:.62},face:h.clad==='lap' && r()<.3*mason(h)?{of:s()<.8?'brick':'stone',to:r()<.6?'sill':'eave'}:null,gableClad:h.clad==='brick'?'lap':null,
    win:{spacing:3.4,w:1.1,tall:1.15,upper:'slider',living:'picture',bed:'slider'},casing:.08,shutters:r()<.3}),
  blockranch:(h,r)=>({porch:{kind:r()<.7?'stoop':'shed',post:'iron',depth:1.5},over:.62,chimney:{at:'none'},face:r()<.07?{of:'stone',to:'sill'}:null,win:{spacing:3.4,w:1.2,tall:1.15,upper:'slider',living:'picture',bed:'slider'},casing:0,shutters:r()<.16}),
  split:(h,r,s)=>({porch:{kind:'stoop'},over:.5,jetty:.32,below:h.clad==='brick',face:h.clad!=='brick' && r()<.8*mason(h)?{of:s()<.6?'brick':'stone',to:'half'}:null,chimney:{at:r()<.4?'end':'none',w:.5},win:{spacing:3.2,w:1.1,tall:1.2,upper:'slider',living:'picture',bed:'slider'},casing:.08,shutters:r()<.4}),
  garrison:(h,r,s)=>({porch:r()<.55?{kind:'stoop'}:r()<.6?{kind:'portico',post:'box',depth:1.4,gable:true}:{kind:'full',post:s()<.5?'iron':'box',depth:1.7},over:.42,jetty:.34,below:h.clad==='brick' && r()<.7,face:h.clad!=='brick' && r()<.6*mason(h)?{of:s()<.85?'brick':'stone',to:'floor'}:null,
    chimney:{at:r()<.55?'end':'none',w:.5},win:{spacing:2.8,w:1,tall:1.35,upper:'hung',living:r()<.5?'picture':'triple'},casing:.09,shutters:r()<.8,muntins:r()<.55,centre:true}),
  plainbox:(h,r)=>({porch:{kind:r()<.6?'stoop':'shed',post:'box',depth:1.4},over:.36,chimney:{at:r()<.35?'end':'none',w:.46},face:h.clad==='lap' && r()<.1?{of:'brick',to:'floor'}:null,win:{spacing:3,w:1,tall:1.35,upper:'hung',living:'triple'},casing:.09,shutters:r()<.45}),
  // Since about 1980 the front is a composition (newfront.js). front: how far its pieces stand out, how often a gable is set into another and
  // how often the door has a tall piece of its own. grids: panes are divided on the street side only, as the vinyl windows were sold.
  // In stucco its entry is a plastered arch.
  garagefront:(h,r,s)=>({porch:h.clad==='stucco' && /desert|california|florida/.test(h.group)?{kind:pick(r,['arch','arch','stoop','arch']),depth:1.5,lofty:true}:{kind:pick(r,['gable','portico','stoop','gable']),post:'box',depth:1.5,gable:true},over:.32,gables:'double',front:{out:.5,nest:.25,entry:.55},chimney:{at:r()<.35?'end':'none',w:.62,clad:'wall'},
    face:faced(h,s(),pick(r,['eave','eave','mass','floor'])),brickfront:s()<.62,arch:'window',foyer:true,peak:pick(s,['louver','fan','louver']),grids:true,win:{spacing:2.5,w:1,tall:1.45,upper:'hung',living:'pair'},casing:.09,shutters:s()<.6,muntins:s()<.62,garageDoor:0}),
  newcolonial:(h,r,s)=>({porch:{kind:pick(r,['stoop','portico','stoop','full']),post:'box',depth:1.4,gable:r()<.6},over:.28,gables:r()<.68?'centre':'none',chimney:{at:r()<.4?'end':'none',w:.62,clad:'wall'},
    face:faced(h,s(),pick(r,['eave','eave','floor'])),brickfront:s()<.62,foyer:true,centre:true,peak:pick(s,['none','fan','louver']),grids:true,win:{spacing:1.98,w:.9,tall:1.5,upper:'hung',living:'hung'},casing:.09,shutters:s()<.75,muntins:s()<.75,garageDoor:0}),
  multigable:(h,r,s)=>({porch:{kind:pick(r,['full','gable','gable','shed']),post:'boxstone',depth:1.8,wide:.5},over:.36,gables:'several',front:{out:.6,nest:.5,entry:.3},chimney:{at:'none'},gableClad:pick(r,['batten','shake','batten','shake']),
    face:faced(h,s(),pick(r,['sill','mass','sill','floor'])),brickfront:s()<.55,foyer:true,grids:true,win:{spacing:2.9,w:.98,tall:1.6,upper:'pair',living:'triple'},casing:.115,shutters:s()<.3,muntins:s()<.6,dark:h.year>2012 && r()<.45,garageDoor:2,brackets:r()<.35}),
  modernfarm:(h,r)=>({porch:{kind:r()<.6?'full':'gable',post:'box',depth:1.9,seam:true},over:.36,gables:'several',front:{out:.6,nest:.35,entry:.15},chimney:{at:'none'},gableClad:'batten',batten:r()<.75,white:true,grids:true,win:{spacing:2.9,w:1,tall:1.7,upper:'pair',living:'triple'},casing:.05,muntins:r()<.6,dark:true,garageDoor:2}),
  newranch:(h,r,s)=>({porch:{kind:pick(r,['gable','gable','shed','full']),post:'boxstone',depth:1.7},over:.4,gables:'several',front:{out:.6,nest:.4,entry:0},chimney:{at:'none'},gableClad:pick(r,['shake','batten','shake',null]),face:faced(h,s(),pick(r,['sill','mass','sill','eave'])),
    brickfront:s()<.5,peak:pick(s,['louver','fan','louver']),grids:true,win:{spacing:2.9,w:1,tall:1.55,upper:'hung',living:'triple'},casing:.1,shutters:s()<.35,muntins:s()<.55,garageDoor:2}),
  brickhouse:(h,r,s)=>({porch:{kind:pick(r,['arch','stoop','gable','arch']),post:'pier',depth:1.5,lofty:true},over:.32,gables:'double',front:{out:.55,nest:.3,entry:.6},chimney:{at:r()<.35?'end':'none',w:.6},arch:'window',foyer:true,brickfront:s()<.5,grids:true,
    win:{spacing:3,w:1.05,tall:1.7,upper:'hung',living:'pair'},casing:0,shutters:s()<.35,muntins:s()<.65}),
  mediterranean:(h,r,s)=>({porch:{kind:r()<.78?'arch':'stoop',depth:1.7,lofty:true},over:.4,chimney:{at:'none'},gables:'double',front:{out:.6,nest:.2,entry:0},arch:'window',tile:true,peak:pick(s,['fan','vent','none']),belt:s()<.4,face:s()<.3 && h.year>1998?{of:'stone',to:r()<.6?'sill':'mass'}:null,
    grids:true,win:{spacing:3.1,w:1.25,tall:1.45,upper:'slider',living:'pair'},casing:.15,surround:true,shutters:h.year>1998 && s()<.4,muntins:s()<.45}),
  plain:()=>({over:null,win:null}),
};
// The roof a type has where no survey saw it: [how often hipped, how often its ridge runs at the street (null: as the outline says), slope].
const ROOF_OF={foursquare:[.85,null,.6],queenanne:[.35,null,.9],gablefront:[0,1,.85],double:[.1,1,.7],homestead:[.05,0,.75],colonial:[.15,0,.68],tudor:[.1,0,.95],bungalow:[.12,.5,.48],brickbungalow:[.9,1,.5],shotgun:[.25,1,.6],raisedcottage:[.4,0,.65],
  worker:[0,1,.8],cottage:[.25,null,.68],spanish:[.1,null,.36],cape:[0,0,.86],minimal:[.12,0,.6],ranch:[.25,0,.36],blockranch:[.5,0,.33],split:[.12,0,.36],garrison:[.08,0,.5],plainbox:[.15,0,.5],garagefront:[.2,0,.6],newcolonial:[.12,0,.62],multigable:[.25,0,.7],modernfarm:[0,0,.78],
  newranch:[.3,0,.55],brickhouse:[.55,0,.72],mediterranean:[.7,null,.36]};
// How far the eaves of each type stand out, m: [the least, the usual, the most, how much of it the rakes of a gable have]. Read off open
// photographs of American houses against their doors. No type has one depth: a cape of 1948 is all but flush, one ranch in five as well
// while the next shades its windows by 85 cm. The builder of a street settled it, each house strays a little.
const EAVES={foursquare:[.5,.74,.9,1],queenanne:[.3,.43,.6,.85],gablefront:[.3,.42,.6,.95],double:[.4,.55,.75,.8],homestead:[.22,.35,.65,.85],colonial:[.18,.32,.6,.6],tudor:[.06,.18,.4,.7],bungalow:[.5,.64,.85,.9],brickbungalow:[.45,.6,.75,1],
  shotgun:[.25,.4,.6,.8],raisedcottage:[.25,.38,.6,.7],worker:[.22,.36,.6,.9],cottage:[.25,.42,.65,.8],spanish:[.06,.15,.35,.5],cape:[.08,.17,.35,.5],minimal:[.1,.26,.5,.6],ranch:[.1,.5,.88,.8],blockranch:[.35,.6,.85,.8],split:[.2,.45,.65,.95],
  garrison:[.2,.4,.6,.8],plainbox:[.15,.35,.55,.8]};
// How often a front has: a moulded head over its windows (houses up to 1915), a surround of pilasters and shelf or gable at a door
// without a porch, that door set back into the wall, a bow window in the living room, an arched portico (under a gable, or round on top as well), a canted
// bay of one floor beside the porch (small houses up to 1915 have it as often as the grand ones have two floors of it).
const CARPENTRY={queenanne:{hood:.12},gablefront:{hood:.3,canted:.15},homestead:{hood:.3},double:{hood:.1},cottage:{hood:.12,canted:.35},worker:{hood:.15,canted:.2},shotgun:{hood:.3},raisedcottage:{hood:.3},
  colonial:{portal:.6,recess:.25,bow:.1,vault:.4},cape:{portal:.3,recess:.12,bow:.3,vault:.3},tudor:{recess:.5},minimal:{recess:.12,bow:.2},ranch:{recess:.34,bow:.28},split:{recess:.18,bow:.2},
  garrison:{portal:.4,recess:.25,bow:.25,vault:.25},newcolonial:{portal:.4,recess:.12,vault:.25}};
/** Eaves and the small carpentry of a front, each from its own stream so that nothing else of the house changes. */
function carpentry(type,look,h,seed,fix) {
  const own=rng((seed^0x6ea5)>>>0),street=rng(hashPoint(Math.floor(fix[0]/140),Math.floor(fix[1]/140),0x6e)),E=EAVES[type];
  const t=.6*street()+.4*own();
  if (E) {look.over=t<.5?E[0]+(E[1]-E[0])*t*2:E[1]+(E[2]-E[1])*(t*2-1);look.rake=look.over*E[3];}
  const C=CARPENTRY[type];
  if (!C) return;
  const has=k=>own()<(C[k] ?? 0),[hood,portal,recess,bow,vault,canted]=['hood','portal','recess','bow','vault','canted'].map(has),grand=own()<.45;
  // The census counts everything before 1940 as one and such a street reads 1938. What is of these types there is as old as they are.
  const early=h.year<1916 || h.year>1935 && h.year<1940;
  if (hood && early) look.hood=grand?'pediment':'shelf';
  if (canted && early && !look.bay) look.bay={storeys:1,at:'end',w:2.3};
  if (portal) look.portal=grand?'pediment':'shelf';
  if (recess) look.recess=.55+own()*.35;
  if (vault) look.vault=grand?'round':'gable';
  if (bow) {look.bow=true;if (/^(hung|pair)$/.test(look.win.living)) look.win.living='pair';}
}
export function lookOf(type,h,{seed,fix=[0,0]}) {
  const look=LOOKS[type](h,rng((seed^0x10c4)>>>0),rng(hashPoint(Math.floor(fix[0]/140),Math.floor(fix[1]/140),0x9d)));
  if (look.win) {look.win.attic=look.attic;look.win.rooms=look.grids;}
  const odds=ROOF_OF[type],r=rng((seed^0x5e07)>>>0);
  if (odds) {
    const across=odds[1]===null?null:r()<odds[1];
    look.roof={hip:r()<odds[0],slope:odds[2],across:across===null || (across?h.wide>h.deep*1.3:h.deep>h.wide*1.45)?null:across};
  }
  carpentry(type,look,h,seed,fix);
  return {type,...look};
}

/**
 * What the measured roof says of a type: whether its ridge runs at the street, how hipped it is, how steep, and whether a steep gable
 * stands on the front. planes: read.js, over the building's frame; front: the side to the street.
 */
export function roofFacts(obs,front) {
  if (!obs?.good || obs.flat || !obs.planes?.length) return {across:null,hip:null,slope:null,gable:false};
  const out=front<2?1:-1;
  let u=0,v=0,all=0,pitch=0,gable=0,front2=0;
  for (const p of obs.planes) {
    if (p.pitch<9 || p.pitch>60) continue;
    const g=Math.hypot(p.a,p.b),k=front%2?p.b:p.a,side=front%2?p.a:p.b;
    u+=p.area*(Math.abs(p.a)>Math.abs(p.b));v+=p.area*(Math.abs(p.b)>=Math.abs(p.a));all+=p.area;pitch+=p.area*g;
    if (k*out<-.5*g) front2+=p.area;
    // Slopes to the side, steep and to the fore, are a gable on the front.
    if (Math.abs(side)>.75 && Math.abs(side)>Math.abs(k)*2) gable+=p.area;
  }
  if (all<12) return {across:null,hip:null,slope:null,gable:false};
  const least=Math.min(u,v)/all,toSide=front%2?u:v;
  // Slopes that fall to the sides belong to a ridge that runs at the street.
  return {across:toSide>all*.5,hip:Math.min(1,least/.36),slope:pitch/all,gable:gable>all*.12 && gable<all*.9 && front2>all*.12};
}

const YEAR={old:1928,mid:1962,new:1996},WALL_OF={brick:'brick',stone:'stone',stucco:'stucco',block:'stucco',eifs:'stucco'};
/** Gives a planned house its type, its look and the finishes that go with it. */
export function giveType(p) {
  const {f,reg,front,massing,obs,district,built,era}=p,[u0,v0,u1,v1]=reg.box,along=front%2,facts=roofFacts(obs,front),year=built?.year ?? YEAR[era] ?? 1975,older=steepOld(facts,year,built?.spread ?? 20,district.group,massing.form);
  if (older) inBrick(p);
  const h={year:older?Math.min(year,1932):year,group:district.group,form:massing.form,storeys:massing.storeys,wide:along?u1-u0:v1-v0,deep:along?v1-v0:u1-u0,area:f.area,clad:WALL_OF[p.style.main] ?? 'lap',key:hashString(String(built?.key ?? '')),...facts};
  p.type=typeOf(h,{seed:f.seed,key:hashString(String(built?.key ?? '')),fix:f.fix});
  const look=lookOf(p.type,h,{seed:f.seed,fix:f.fix}),gap=f.near?.gap;
  // Houses close together keep their eaves to themselves.
  if (look.over && gap<2.4) look.over=Math.min(look.over,Math.max(.2,gap/2-.12));
  p.look=look;
  p.style=wear(p.style,look,h,district,f.seed);
  return p;
}
/**
 * How far the ground floor of an old house stands above the usual one: cellars had windows, and a street was built to one height.
 * eave: the measured eave over the ground, or null; need: what the storeys take of it.
 */
export function raisedFloor(kind,year,group,fix,need,eave=null) {
  // A manufactured home stands on its chassis and blocks, three steps up.
  if (kind==='mobilehome') return Math.round(20*Math.max(.15,Math.min(.55,eave===null?.55:eave-.34-2.3)))/20;
  if (!(year<1941) || !['house','rowhouse','tripledecker'].includes(kind)) return 0;
  const r=rng(hashPoint(Math.floor(fix[0]/140),Math.floor(fix[1]/140),0x77))(),most={northeast:.62,midwest:.55,south:.5,northwest:.5,texas:.4}[group] ?? .28;
  let raise=most*(.45+.55*r)*(year<1920?1:.75);
  if (eave!==null) raise=Math.min(raise,eave-.34-need);
  return raise>.12?Math.round(raise*20)/20:0;
}

/**
 * What the houses of one row share, as the builder put them up side by side: the porch, the bay, the stone over the windows.
 * fix: nationwide metres; the row's own cell of 60 m decides.
 */
export function rowLook(year,group,fix,{storeys=2,width=5,seen=null}={}) {
  const r=rng(hashPoint(Math.floor(fix[0]/60),Math.floor(fix[1]/60),0x2f)),old=year<1946,porch=r(),bay=r(),stone=r(),post=r(),head=r(),kind=r(),crest=r(),walls=r(),tall=storeys>=2.6;
  // Porches came to rows after about 1905, with wider lots and two floors; three floors on a narrow lot open on a stoop. Bays belong to
  // the decades before, and to the tall ones after: flat fronts under a cornice are the oldest.
  // Where the survey shows what stands before the row (porchSeen), that decides.
  const porched=old && (seen ?? porch<(tall || width<4.4?.05:year>1922?.42:year>1905?.32:.08));
  const bays=old && !porched && width>=4.3 && year>1868 && bay<(year<1882?.2:year<1926?({northeast:.62,midwest:.55,california:.85}[group] ?? .4)*(tall?1.15:.9):.3);
  return {porch:porched,post:post<.5?'pier':post<.75?'box':'round',bay:bays,oriel:kind<.24,stone:old && stone<.75,steps:year<1925,
    // Brick rows of 1905 to 1935 end in a parapet that steps up over the middle of each house.
    crest:old && year>1904 && crest<.55,walls:walls<.65,
    // What closes the top: a bracketed cornice, or after 1905 a parapet behind a strip of slate or tile.
    head:!old?'plain':year>1905 && head<(porched?.6:.3)?'pent':year<1926 && head<.93?'cornice':'plain',
    // One in four of the tall rows of the sixties to the nineties had fronts of brown sandstone.
    brownstone:year>1858 && year<1902 && tall && group==='northeast' && stone<.24};
}
// States of the old cities where a row was the common house: New England to Virginia, Ohio, Illinois, Missouri (FIPS).
const ROWS=new Set([9,10,11,17,23,24,25,29,33,34,36,39,42,44,50,51]);
/**
 * When a row went up. The census counts everything before 1940 as one, so an old street reads 1938, and one with as many later flats
 * among its rows 1950; yet hardly a row was begun in the north-east between 1931 and 1945. Such rows get the years they were built in,
 * from the seventies to 1930 and most of them after 1895, by the cell of 120 m that one builder filled; three floors sooner than two.
 */
export function rowYear(built,fix,storeys=2) {
  if (!built || !ROWS.has(built.state) || built.year<1931 || built.year>1962) return built;
  const r=rng(hashPoint(Math.floor(fix[0]/120),Math.floor(fix[1]/120),0x3b7)),late=built.year>1945,t=r();
  if (late && r()>.35+.02*Math.min(20,built.spread ?? 0)) return built;
  return {...built,year:Math.round(1874+56*t**.7-(storeys>=2.6?9*(1-t):0))};
}
/** The same of a planned building: its floors and the width of its lot from the street. */
export const rowOf=p=>{const [u0,v0,u1,v1]=p.reg.box;return rowLook(p.built?.year ?? 1920,p.district.group,p.f.fix,{storeys:p.massing.storeys,width:p.front%2?u1-u0:v1-v0,seen:p.porchSeen});};
const REACH=20;
/**
 * Whether porch roofs stand before a row: returns of the survey at 2.8 to 4.6 m above the ground (tile.lidar.vehicles, by the metre) within
 * two metres of the front line, which a row has in common, so it is followed past the neighbours on both sides. true, false, or null where
 * too little was seen or the two are mixed.
 */
export function porchSeen(grid,reg,side) {
  if (!grid) return null;
  const [u0,v0,u1,v1]=reg.box,f=reg.frame,along=side%2===1,line=[u1,v1,u0,v0][side],out=side<2?1:-1,mid=along?(u0+u1)/2:(v0+v1)/2,half=(along?u1-u0:v1-v0)/2;
  let roof=0,open=0;
  for (let s=-half-REACH;s<=half+REACH;s+=.9) {
    let tall=false,bare=false;
    for (const d of [.6,1.3,2]) {
      const [x,z]=along?f.world(mid+s,line+out*d):f.world(line+out*d,mid+s),c=Math.floor(x-grid.bounds[0]),r=Math.floor(z-grid.bounds[1]);
      if (c<0 || r<0 || c>=grid.cols || r>=grid.rows) continue;
      tall||=grid.tall[r*grid.cols+c]>0;bare||=grid.bare[r*grid.cols+c]>0;
    }
    // The house's own front counts double.
    const w=Math.abs(s)<half?2:1;
    if (tall) roof+=w;else if (bare) open+=w;
  }
  const share=roof/(roof+open);
  return roof+open<12?null:share>.46?true:share<.27?false:null;
}

const PAINTED=['#d9d4c8','#c9c6bd','#e2ddd0','#8fa0a6','#b9a98c','#a9b3a4','#8a3b33','#a8452f','#5d6b78','#7f97ad','#d8c79a'].map(rgb);
/** One old brick front in five has been painted over, each by its own owner: the colour, or null. */
export function paintedRow(seed) {
  const r=rng((seed^0x2ab7)>>>0);
  return r()<.22?PAINTED[Math.floor(r()*PAINTED.length)]:null;
}
/** A row house under a pitched roof, in the terms of a type: what its row shares, and since about 1965 what builders' town houses have. */
export function rowTypeLook(year,group,fix,seed,{storeys,width,clad,seen}) {
  const q=rowLook(year,group,fix,{storeys,width,seen}),r=rng((seed^0x10c4)>>>0),s=rng(hashPoint(Math.floor(fix[0]/60),Math.floor(fix[1]/60),0x9d)),a=s(),b=s(),c=s(),d=s();
  if (year<1946) return {type:'oldrow',porch:q.porch?{kind:'full',hip:true,post:q.post,depth:2,rail:true}:{kind:'stoop'},over:.22,bay:q.bay && width>5?{storeys:storeys>=2?2:1,at:'end',w:2.3}:null,chimney:{at:'ridge',w:.4},
    win:{spacing:1.95,w:.9,tall:1.6,upper:'hung',living:'hung'},casing:.1,gables:'none'};
  return {type:'newrow',porch:{kind:a<.55?'gable':'stoop',post:'box',depth:1.3,gable:true},over:.28,gables:b<.6?'small':'none',chimney:{at:'none'},face:faced({clad,year,group},c,r()<.5?'floor':'eave'),gableClad:year>1995 && d<.5?'shake':null,
    win:{spacing:2.5,w:.98,tall:1.45,upper:a<.5?'pair':'hung',living:'pair'},casing:.09,shutters:b>.55,muntins:c<.6,garageDoor:year>1995?2:0};
}

/**
 * The roof tells the years and the wall. Between the late forties and the eighties hardly anybody built houses under steep front gables:
 * where the survey measured one among homes of those years, it was there before them, a house of the twenties or thirties. Of such
 * houses brick is the commonest wall (field guides), so the odds the table gives for brick at the place (tract.js) count sixfold.
 */
export const steepOld=(facts,year,spread,group,form)=>facts.slope>=.78 && (facts.gable || facts.slope>=1) && year>1915 && year<1972 && (year<1950 || spread>=10) && form!=='ranch' && !/florida|desert/.test(group);
function inBrick(p) {
  const shares=wallShares(p.built),{style,district,f}=p;
  if (!shares || p.b?.facadeMaterial || p.b?.facadeColor || style.main==='brick' || style.main==='stone') return;
  // Half the draw is the street's: such houses came in groups. The mean of two draws falls under `most` as often as the odds say.
  const own=rng((f.seed^0x7b1c)>>>0),street=rng(hashPoint(Math.floor(f.fix[0]/140),Math.floor(f.fix[1]/140),0x7b)),odds=shares.brick*6/(shares.brick*5+1),most=odds<.5?Math.sqrt(odds/2):1-Math.sqrt((1-odds)/2);
  if ((own()+street())/2>most) return;
  Object.assign(style,{main:'brick',code:WALL.brick,wall:WALLS.brick[district.brick[Math.floor(own()*district.brick.length)]],accent:null,wainscot:null});
}

const BLACK=rgb('#2c2d2e'),WHITE=TRIM[0];
/** The colour of eaves, corners, casings and gutters where it is not white: a street where every edge is white is a drawing of one. */
export function edges(year,{siding,timber,wall},r) {
  const k=r(),pick=l=>l[Math.floor(r()*l.length)];
  if (timber) return k<.6?pick(TRIM_BRONZE):null;
  if (year<1932) return siding && k<.26?pick(TRIM_PAINTED):!siding && k<.2?pick(TRIM_BRONZE):null;
  if (year<1960) return k<.1?pick(TRIM_SAND):k<.15?pick(TRIM_PAINTED):null;
  if (year<1992) return k<.3?pick(TRIM_BRONZE):k<.42?pick(TRIM_SAND):k<.5 && siding?mix(wall,WHITE,.35):null;
  return k<.24?pick(TRIM_SAND):k<.3?pick(TRIM_BRONZE):null;
}

/**
 * Dresses the finishes of a house in what its type wears. The leading wall stays what the evidence gave; the type says where a second
 * material goes, and its trim, shutters and frames.
 */
export function wear(style,look,h,district,seed) {
  if (!look.win) return style;
  const r=rng((seed^0x3c0a)>>>0),out={...style,type:look.type},brick=()=>WALLS.brick[district.brick[Math.floor(r()*district.brick.length)%district.brick.length]],other=()=>WALLS.siding[district.siding[Math.floor(r()*district.siding.length)%district.siding.length]];
  // Brick on a house of these years is a front as often as a wall: it turns the corner and stops, and the sides are boarded, or stucco where houses are.
  // In Texas the brick goes round the house.
  if (look.brickfront && h.group!=='texas' && style.code===WALL.brick) {const dry=/desert|california|florida/.test(h.group);style={...style,code:dry?WALL.stucco:WALL.lap,wall:dry?stuccoColour(r):other()};look.face={of:'brick',to:'eave',colour:out.wall};Object.assign(out,{code:style.code,wall:style.wall});}
  const siding=[WALL.lap,WALL.shake,WALL.batten].includes(style.code),masonry=style.code===WALL.brick || style.code===WALL.stone;
  if (look.white && siding) {out.wall=WALLS.siding[0];if (look.batten) out.code=WALL.batten;}
  // The stone skirt of a new stucco house stays as its finishes gave it.
  if (style.code!==WALL.stucco || h.year<1985 || look.face) out.wainscot=null;
  out.accent=null;
  if (look.face && (siding || look.surround || look.face.colour)) {
    const of=look.face.of,to={sill:.95,half:1.24,floor:2.62,eave:99,mass:99}[look.face.to];
    // On the pieces that stand out alone the masonry goes round their corners.
    out.wainscot={code:WALL[of],colour:look.face.colour ?? (of==='brick'?brick():style.stone),height:to,mass:look.face.to==='mass'};
  }
  if (look.below && masonry && h.storeys>=1.5) out.accent={code:WALL.lap,colour:other(),from:1};
  // The gable of a brick house was finished in siding as often as not; of a boarded one in shingles or battens of its own colour.
  const clad=look.gableClad;
  out.gable=look.timber?{code:WALL.stucco,colour:rgb('#d8cdb8')}:masonry?(r()<.5 || clad==='lap'?{code:clad && clad!=='lap'?WALL[clad]:WALL.lap,colour:other()}:null):clad && siding?{code:WALL[clad],colour:r()<.55?out.wall:other()}:null;
  out.shutters=look.shutters && !masonry?SHUTTERS[Math.floor(r()*SHUTTERS.length)]:look.shutters && masonry?(r()<.5?WHITE:SHUTTERS[Math.floor(r()*SHUTTERS.length)]):null;
  // Barred sashes are given as homes were built, but most old windows have been changed since, and seldom for barred ones. Of sixteen homes whose
  // windows can be told in street photographs four had bars: the colonial ones, and two of eleven others from before the war.
  out.muntins=(look.muntins ?? style.muntins) && rng((seed^0x51b7)>>>0)()<(look.centre?.75:h.year<1980?.4:.6);out.grids=look.grids;
  if (look.dark) out.frame=BLACK;
  else if (h.year<1946 && luminance(style.frame)<.2 && r()<.7) out.frame=WHITE;
  out.casing=look.casing;out.belt=look.belt;
  // Whole subdivisions of the hot dry west, and many in California, have concrete tile in greys and browns that a picture cannot tell from shingles.
  const tract=h.year>=1986 && look.surround?rng((h.key^0x3d1)>>>0)()<({desert:district.tileRoof>.4?.94:.2,california:.85,florida:.35}[h.group] ?? 0):false;
  if (look.tile && style.roofCode===ROOF.shingle && (tract || (style.roof[0]-style.roof[2])/(style.roof[0]+style.roof[1]+style.roof[2])>.12)) {out.roofCode=ROOF.tile;out.roof=nearest(ROOFS.tile,style.tileTone ?? style.roof);}
  // Moulded heads and the surround of a door are painted light, whatever the street does with its edges.
  if (!look.white && !look.hood && !look.portal && luminance(style.trim)>.5) {
    // Under tile the boards and the plaster bands about the windows are painted with the walls, or a shade lighter.
    const plain=(out.roofCode ?? style.roofCode)===ROOF.tile && h.year>1970 && h.clad==='stucco';
    const edge=plain?mix(out.wall,style.trim,(seed%4)*.12):edges(h.year,{siding,timber:look.timber,wall:out.wall},rng((seed^0x7a11)>>>0));
    if (edge) {
      out.trim=edge;out.metalGutter=mix(edge,rgb('#d9d6cf'),.08);
      if (!look.dark && luminance(edge)<.2 && r()<.3) out.frame=edge;
    }
  }
  if (look.garageDoor && siding && r()<.55) out.garage=mix(out.trim,out.wall,.15);
  if (h.year<1946) out.foundation=h.year<1915 && r()<.5?scale(WALLS.stone[Math.floor(r()*WALLS.stone.length)],.9):WALLS.foundation[Math.floor(r()*3)];
  if (h.year<1965 && r()<.35) out.door=pick(r,DOORS);
  // What it stands on: rubble or brick under the oldest, block until poured walls took over, brick down to the ground in the south.
  const south=/south|texas|florida/.test(district.group),k=r();
  if (style.code===WALL.brick && h.year>=1946) {out.skirt=WALL.brick;out.foundation=style.wall;}
  else if (south && h.year<1995 && k<.6) {out.skirt=WALL.brick;out.foundation=brick();}
  else if (h.year<1946 && k<.42) out.skirt=WALL.stone;
  else if (h.year<1982 && k<.85) {out.skirt=WALL.block;if (r()<.45) out.foundation=mix(out.foundation,out.wall,.55);}
  return out;
}

const DARK=['#3b3f43','#4d565c','#5a5048','#4a5a63'].map(rgb),LIGHT=['#e3e0d8','#d9d4c7','#cfcabd','#d6cdb8','#b9b4a6','#c8bfa9'].map(rgb);
/**
 * Rows of town houses since about 1965, one builder's for the whole development: the skins its fronts take in turn, how many have a
 * garage beside the door, the little roof over the door. null before that. skins: what of the style each front changes.
 */
export function townLook(p) {
  const year=p.built?.year ?? 1985,[X,Z]=p.f.fix,r=rng((hashPoint(Math.floor(X/260),Math.floor(Z/260),0x7e5)^hashString(String(p.built?.key ?? '')))>>>0),shares=wallShares(p.built) ?? {brick:.25,stucco:.05},group=p.district.group;
  if (year<1962) return null;
  const a=r(),b=r(),c=r(),d=r(),pick1=l=>l[Math.floor(r()*l.length)],brick={code:WALL.brick,wall:WALLS.brick[p.district.brick[Math.floor(b*p.district.brick.length)]]},skin=(code,wall,foot=null)=>({main:code===WALL.brick?'brick':'lap',code,wall,wainscot:foot && {code:foot.code,colour:foot.wall,height:2.6},accent:null});
  const dry=/florida|desert|california/.test(group) || shares.stucco>.4,masonry=a<Math.max(.25,Math.min(.8,shares.brick*1.6));
  let skins;
  if (dry && a<.85) {const w=pick1(WALLS.stucco),v=pick1(WALLS.stuccoLight);skins=[skin(WALL.stucco,w),skin(WALL.stucco,b<.5?v:w)];}
  // Colonial rows of the sixties to the eighties: a brick front, a boarded one, a brick one.
  else if (year<1990) skins=c<.3?[skin(WALL.batten,pick1(WALLS.wood)),skin(WALL.batten,pick1(WALLS.wood))]:masonry?[skin(brick.code,brick.wall),skin(WALL.lap,pick1(LIGHT)),skin(brick.code,scale(brick.wall,1.18))]:[skin(WALL.lap,pick1(LIGHT)),skin(WALL.lap,pick1(WALLS.siding),b<.5?brick:null)];
  else if (year<2010) {const w=pick1(LIGHT);skins=[skin(WALL.lap,w,masonry || c<.5?brick:null),skin(WALL.lap,c<.6?pick1(WALLS.siding):w,masonry?brick:null)];if (masonry && d<.5) skins.push(skin(brick.code,brick.wall));}
  else {const dark=pick1(DARK);skins=[skin(WALL.batten,LIGHT[Math.floor(b*2)],c<.5?brick:null),skin(WALL.lap,dark,c<.5?brick:null)];if (d<.45) skins.push(skin(brick.code,brick.wall));}
  // A wall the map states is the wall of the whole row.
  if (p.b?.facadeMaterial || p.b?.facadeColor) skins=null;
  return {skins,garage:year<1975?.25:year<1988?.6:.92,wide:year>1992 && d<.5,win:year<1990?{spacing:2.7,w:1,tall:1.4,upper:'hung',living:'pair'}:{spacing:2.5,w:1,tall:1.5,upper:b<.5?'pair':'hung',living:'triple'},hood:c<.38?'gable':c<.72?'shed':null,style:!skins?{}:{...skins[0],skins,gable:year>1992 && d>.4?{code:WALL.shake,colour:pick1(LIGHT)}:null,shutters:year<2005 && a>.4?SHUTTERS[Math.floor(d*SHUTTERS.length)]:null}};
}
/** Where on a front face each unit of a row begins and ends, and what it wears: [{s0,s1,skin}] in order. */
export function unitCuts(d,style,face) {
  if (!d.units || !style.skins || face.side!==d.front) return [];
  const l=face.line,at=q=>(q.u-l.u)*l.ru+(q.v-l.v)*l.rv,off=q=>Math.abs((q.u-l.u)*l.nu+(q.v-l.v)*l.nv);
  return d.units.filter(u=>off(u.a)<.12 && off(u.b)<.12).map(u=>{const m=at(u.a),n=at(u.b);return {s0:Math.min(m,n),s1:Math.max(m,n),skin:style.skins[u.k%style.skins.length]};}).sort((m,n)=>m.s0-n.s0);
}
