// Regional finishes. A neighbourhood's builders share a small catalogue of models;
// each house is one of them. All colours are palette entries.
import {pick,weighted,hashPoint,rng} from '../../core/rng.js';
import {readEvidence} from '../ground/evidence.js';
import {WALLS,ROOFS,TRIM,TRIM_DARK,DOORS,SHUTTERS,ACCENT,rgb,linear,nearest} from './palette.js';
import {groupMaterials} from './tract.js';

export const WALL={lap:0,brick:1,stucco:2,batten:3,stone:4,shake:5,eifs:6,metal:7,tilt:8,block:9,concrete:10,panel:11,field:12,cast:13};
export const ROOF={shingle:0,tile:1,seam:2,membrane:3,gravel:4,seats:5};
export const ROOF_SET=[ROOFS.shingle,ROOFS.tile,ROOFS.seam,ROOFS.membrane,ROOFS.gravel];
export const FINISH={paint:0,metal:1,bare:2,concrete:3,wood:4,dark:5,glass:6,lamp:7,balusters:8,sign:9,brick:10,soldier:11,seat:12};   // brick laid flat; brick on end over a window
export {rgb,linear};
export const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
export const scale=(a,k)=>a.map(v=>v*k);
export const luminance=c=>c[0]*.2126+c[1]*.7152+c[2]*.0722;

export function biomeGroup(b) {
  if (b==='florida' || b==='hawaii') return 'florida';
  if (b==='desert' || b==='highdesert') return 'desert';
  if (b==='california') return 'california';
  if (b==='texas') return 'texas';
  if (b==='southeast' || b==='south') return 'south';
  if (b==='northeast') return 'northeast';
  if (b==='northwest' || b==='alaska') return 'northwest';
  return 'midwest';
}
// Metal roofs on detached homes (RECS 2020): in town, old houses in town, in the country, old houses in the country. Each owner's
// choice, not a builder's.
const METAL_ROOF={florida:[.05,.12,.22,.4],desert:[.014,.07,.22,.3],california:[.026,.036,.14,.31],northwest:[.026,.036,.14,.31],texas:[.03,.11,.21,.49],south:[.024,.14,.22,.45],
  northeast:[.038,.05,.11,.25],midwest:[.01,.025,.13,.25]};
// Porches of a neighbourhood's models. Most homes had one before the war and have one again since about 1990; most of the
// fifties and sixties went without. Shares after assessors' porch areas in three counties of Ohio and Iowa.
function porchesOf(g,year) {
  const warm=g==='florida' || g==='desert',mild=g==='california' || g==='texas';
  if (year<1946) return ['full','full','gable','full','hip','full','stoop'];
  if (year<1955) return ['full','stoop','gable','stoop','hip','full','stoop'];
  if (year<1970) return warm || mild?['stoop','shed','stoop','full','stoop','gable','stoop']:['stoop','stoop','shed','stoop','gable','stoop','stoop'];
  if (year<1990) return warm?['arch','stoop','shed','stoop','gable','stoop','hip']:mild?['shed','stoop','arch','gable','stoop','stoop','full']:['stoop','shed','gable','stoop','full','stoop','hip'];
  return warm?['arch','gable','shed','arch','gable','stoop','hip']:mild?['shed','gable','arch','gable','hip','stoop','full']:['gable','full','shed','gable','hip','stoop','full'];
}
// How common each siding colour is (same order as WALLS.siding) under a warm brown roof, and under a grey or black one.
const SIDING_WARM=[7,8,12,5,13,10,8,2,4,6,3,2,3,4,1,1],SIDING_COOL=[16,8,5,10,5,3,9,10,10,3,4,5,7,2,5,3];
/** -1 grey .. 1 brown, of a linear colour. */
export const warmth=c=>Math.max(-1,Math.min(1,((c[0]-c[2])/Math.max(.004,(c[0]+c[1]+c[2])/3)-.12)*3.2));
const sidingWeights=w=>SIDING_WARM.map((v,i)=>v*(w*.5+.5)+SIDING_COOL[i]*(.5-w*.5));
const CLADDING=(g,era)=>({
  florida:[['stucco',9],['lap',.8],['brick',.3]],
  desert:[['stucco',10],['block',.4]],
  california:[['stucco',7],['lap',2],['batten',.6]],
  texas:[['brick',6],['lap',1.6],['stucco',1]],
  south:[['brick',era==='old'?2:4.5],['lap',4],['stucco',.3]],
  northeast:[['lap',5],['brick',era==='old'?3.5:1.4],['shake',1]],
  northwest:[['lap',6],['batten',1],['shake',1]],
  midwest:[['lap',6],['brick',era==='old'?1.8:1.1],['stucco',era==='old'?.9:.25]],
})[g];
// Survey materials as the kit's claddings: block houses are painted like stucco; 'wood' is lap, shake or batten in wood's own colours.
const CLAD_OF={siding:'lap',wood:'wood',brick:'brick',stucco:'stucco',block:'stucco',stone:'stone'};
/** Cladding weights of a neighbourhood: its leading material with what the national survey says beside it, else the region's habit. */
export function claddingOf(g,era,built) {
  const shares=built && groupMaterials(built);
  if (!shares) return CLADDING(g,era);
  const w=new Map();
  for (const [m,v] of shares) w.set(CLAD_OF[m],(w.get(CLAD_OF[m]) ?? 0)+v);
  return [...w];
}
// What a house of each age wears now: [built before, weights over WALLS.siding, share in a deep colour, weights over WALLS.sidingDeep,
// share of lakeside lap homes in stained wood]. Before 1920 the period palettes are deep (Queen Anne and Craftsman greens, reds,
// blues, browns), 1920-45 Colonial Revival whites and creams beside them; 1946-64 pastels; 1965-89 earth tones and stained cedar;
// 1990-2004 beiges; since 2005 off-white, white, light brown, light grey and medium blue lead (Harris Poll for Alside, 2023 and 2025:
// 18, 16, 13, 11, 8 percent), with charcoal and navy for the rest. The guides show restored homes. What stands in ordinary old
// streets was counted by eye in open street photos, 230 drawn blind from mostly sided pre-1946 neighbourhoods of the whole country:
// of 197 painted homes 82 percent were pale, 13 middling and 6 strong (dark green, navy, brown, charcoal, one dark red). The deep
// shares follow that count; nothing from the photos enters the game. Sources: municipal historic-district paint guides (Long
// Beach, Newport KY, Exeter NH) and the survey above.
const ERA_SIDING=[
  [1920,[12,8,9,4,4,3,3,4,3,2,2,1.5,1,1,1,.5],.11,[1,1,1,.5,1,1,.5,3,2.5,1.5,2,.6,1.5,1.5,.6],.15],
  [1946,[12,8,9,5,5,4,3,4,3,3,2,1.5,1,1,1,.5],.1,[1,1,1,.5,1,1.5,.5,2.5,2,1,2,.6,1,1.5,.6],.2],
  [1965,[9,8,10,5,8,7,4,3,3,4,6,5,3,3,2,1],.08,[.5,.5,1,.5,.5,2,1,1,1.5,.5,.3,1,1.5,2,.5],.3],
  [1990,[5,5,8,5,9,10,6,3,4,9,5,3,4,7,2,2],.12,[.5,1.5,3,1.5,.5,1,2,1,.5,.5,.3,2.5,.5,.5,2.5],.55],
  [2005,[5,7,10,8,12,10,9,4,6,6,3,3,3,3,2,1],.06,[1.5,.5,1,2,1,1,1.5,.5,.5,.2,.5,.5,.2,1,.5],.3],
  [9999,[9,10,6,4,4,5,7,8,7,8,3,6,6,4,4,3],.14,[2,1,1,1,2,1,1,.5,1.5,.2,2.5,.5,.2,1.5,.5],.2]];
export const eraSiding=year=>ERA_SIDING.find(q=>(year ?? 1975)<q[0]);
const several=(random,n,from)=>{
  const left=from.map((_,i)=>i),out=[];
  while (out.length<n && left.length) out.push(left.splice(Math.floor(random()*left.length),1)[0]);
  return out;
};
export const MODELS=7;

/**
 * Shared look of a neighbourhood: one census block group (or, where the table knows none, a 240 m cell) and one class of
 * house size. `models` are its builders' elevations.
 */
export function districtStyle(x,z,region,era,size=0,built=null) {
  const home=built?.key!==undefined?salt=>hashPoint(built.key>>>16,built.key&65535,salt):salt=>hashPoint(Math.floor(x/240),Math.floor(z/240),salt);
  const random=rng(home(91)),g=biomeGroup(region.biome),fashion=eraSiding(built?.year);
  // Builders of one neighbourhood shared a few colours: the common ones more often than the rest, in the fashion of their years.
  const common=[],weights=sidingWeights(random()*1.2-.6).map((v,i)=>[i,v*(built?fashion[1][i]/6:1)]);
  while (common.length<7) {const i=weighted(random,weights.filter(q=>!common.includes(q[0])));common.push(i);}
  // The Arizona/New Mexico Plateau is the high-desert adobe belt.
  // Basin and Range and the Snake River Plain share its aridity only.
  const pueblo=region.epa===22 && region.biome==='highdesert';
  const d={group:g,era,year:built?.year ?? null,
    roofs:several(random,4,ROOFS.shingle.slice(0,15)),tiles:several(random,3,ROOFS.tile),
    adobe:pueblo,siding:common,stucco:several(random,5,g==='florida'?WALLS.stuccoLight:pueblo?WALLS.adobe:WALLS.stucco),brick:several(random,3,WALLS.brick),
    // Clay or concrete tile on detached homes, by the same survey as the walls (RECS 2020): the habit is of the years since 1980.
    tileRoof:g==='florida'?(era==='new'?.19:.07):g==='desert'?(era!=='new'?.05:region.biome==='desert'?.64:.12):g==='california'?(era==='new'?.53:.12):g==='texas'?.03:0,
    flat:pueblo?.5:region.biome==='desert'?.1:0,
    // Shares of measured roofs hipped at both ends, over sample tiles of most regions; the desert and Texas are judged from the rest.
    hip:{florida:.4,desert:.4,california:.3,texas:.5,south:.25,northeast:.13,northwest:.24,midwest:.15}[g],
    pitch:{florida:.4,desert:.36,california:.36,texas:.62,south:.55,northeast:era==='old'?.8:.62,northwest:.48,midwest:era==='old'?.75:era==='mid'?.42:.58}[g],
    over:{florida:.55,desert:.5,california:.6,texas:.42,south:.4,northeast:.3,northwest:.5,midwest:era==='mid'?.6:.4}[g]};
  // Elevations differ by size class: a block of similar footprints was one builder's work.
  const r=rng(home(37+size*977)),muntins={northeast:.75,south:.65,midwest:.5,northwest:.35,texas:.6,florida:.35,desert:.25,california:.3}[g];
  const porches=porchesOf(g,built?.year ?? {old:1930,mid:1962,new:1995}[era]);
  const claddings=claddingOf(g,era,built),turn=Math.floor(r()*porches.length),known=Boolean(built?.key!==undefined),lead=weighted(r,claddings);
  // Painted clapboard is the old wood of the east and the south; stained cedar, shakes and board-and-batten the wood of the north and west.
  const painted=g==='northeast' || g==='south' || era==='old';
  // A stone or brick base is a builder's habit: most neighbourhoods have none, and where one has, some of its models do, all
  // alike. Few before 1990.
  const base=home(53)/4294967296<{old:.03,mid:.1,new:.4}[era] && g!=='northwest' && g!=='florida'?{of:home(54)%3?'stone':'brick',high:home(55)%4===0}:null;
  d.claddings=claddings;d.painted=painted;
  d.models=Array.from({length:MODELS},(_,i)=>{
    // The group's weights hold its leading material already; the region's habit needs a builder to lean on.
    let clad=!known && r()<.6?lead:weighted(r,claddings),wood=false;
    // Even of the wood ones many are painted.
    if (clad==='wood') {wood=r()<fashion[4]+.15 && !painted;const k=r();clad=k<(g==='northwest' || g==='northeast'?.22:.1)?'shake':k>.86?'batten':'lap';}
    const wains=r()<.4 && base && (clad==='lap' || clad==='stucco')?clad==='stucco'?'stone':base.of:null;
    return {clad,wainscot:wains,high:wains!==null && base.high,porch:porches[(i+turn)%porches.length],
      post:era==='old'?(r()<.5?'craftsman':'turned'):['square','brick','square','craftsman'][(i+turn)%4],
      gableClad:clad==='brick'?(r()<.6?'lap':null):clad==='lap'?['batten','shake',null,null][(i+turn)%4]:null,
      upper:clad==='brick' && g!=='texas' && era!=='old' && r()<.45,
      garage:(i+turn)%5,lintel:r()<.3,brow:r()<.25,front:['gable','none','gable','double','none'][(i*2+turn)%5],
      shutters:clad!=='stucco' && r()<({northeast:.45,south:.4,midwest:era==='old'?.12:.3}[g] ?? .05),
      muntins:r()<muntins,upperWindow:['hung','slider','casement','hung'][i%4],living:i%2?'pair':'triple',
      wood,deep:r()<(built?fashion[2]:.07),tile:r()<d.tileRoof,
      darkTrim:(g==='midwest' && era==='mid' || g==='northwest' || g==='desert') && r()<.3,tone:i};
  });
  return d;
}

// Smooth metal gives back the sky as well as its own colour: to look as light as `tone` it has to be darker.
const underSky=tone=>{const l=luminance(tone),k=Math.max(.35,1.05-.06/Math.max(.02,l));return tone.map(v=>v*k);};

/**
 * A tile roof from the street, by what the picture shows from above: half of every tile lies in its own shade and the air greys the
 * rest, so its colour is about twice as strong as the picture has it, and the tiles a good deal lighter than the whole.
 */
export const tileTone=seen=>{
  const s=seen.map(v=>(v*1.3)**(1/2.2)),m=(s[0]+s[1]+s[2])/3,cast=Math.max(0,Math.min(1,((s[0]-s[2])/(3*m)-.012)/.03));
  return s.map((v,k)=>Math.max(.05,Math.min(.85,m+(v-m)*1.75+[.04,-.014,-.026][k]*cast))**2.2);
};

/** Finishes of one house. `random` must be its finish stream: nothing else may draw from it. */
export function houseStyle(district,model,random,{storeys=1,form=null,roofSeen=null,roofTone=null,mapped=null,painted=null,shore=false,country=false}={}) {
  const g=district.group,fashion=eraSiding(district.year),warm=roofSeen?warmth(roofSeen):0,own=random(),tint=random();
  // Lake homes were built one at a time, and old homes have been repainted one at a time: each decides for itself. Stained wood
  // is the lake country's habit (most of all 1965-89), under a brown roof more than under a grey one.
  const alone=shore || (district.year ?? 1975)<1946,woodOdds=fashion[4]*Math.max(.4,1+warm)*(g==='midwest' || g==='northwest'?1:.5);
  // ... and its own walls: the survey's shares for its state and years, not a builder's model.
  const clad=alone && district.claddings?weightedAt(district.claddings,(own*7.31+tint*3.17)%1):null;
  const base=!alone?model:clad && clad!==model.clad && !(clad==='wood' && model.wood)?{...model,deep:own<fashion[2],clad:clad==='wood'?'lap':clad,wood:clad==='wood' && !district.painted && (own*3.7+tint*5.3)%1<fashion[4]+.15,wainscot:clad==='wood' || clad==='lap'?model.wainscot:null,gableClad:null,upper:false}:{...model,deep:own<fashion[2]};
  const m=shore && base.clad==='lap' && !base.wood && tint<woodOdds?{...base,wood:true,deep:false}:base,main=mapped?.clad ?? m.clad,i=m.tone;
  // What is on the roof goes with what is on the walls.
  const w=sidingWeights(warm),lean=random(),order=district.siding.slice().sort((a,b)=>w[b]-w[a] || a-b);
  const siding=k=>k>=2?WALLS.siding[district.siding[(k+i)%district.siding.length]]:WALLS.siding[weightedAt(order.map(q=>[q,w[q]]),(lean+k*.37+i*.13)%1)];
  const brick=k=>g==='texas' && k%2?WALLS.brickTan[(k+i)%WALLS.brickTan.length]:WALLS.brick[district.brick[(k+i)%district.brick.length]];
  const stuccos=g==='florida'?WALLS.stuccoLight:district.adobe?WALLS.adobe:WALLS.stucco;
  const shift=Math.floor(random()*3);
  const plain=main==='brick'?brick(shift):main==='stucco' || main==='block'?stuccos[district.stucco[(shift+i)%district.stucco.length]]:
    m.wood && !mapped?.clad?stain(warm,lean,g==='northeast' || g==='northwest'):m.deep?WALLS.sidingDeep[weightedAt(fashion[3].map((v,k)=>[k,v*Math.max(.25,1+warmth(WALLS.sidingDeep[k])*warm)]),(lean+i*.29+shift*.17)%1)]:siding(shift);
  const wall=mapped?.colour?nearest(main==='brick'?[...WALLS.brick,...WALLS.brickTan]:main==='stucco' || main==='block'?[...WALLS.stucco,...WALLS.stuccoLight]:main==='stone'?WALLS.stone:[...WALLS.siding,...WALLS.sidingDeep],mapped.colour):plain;
  const stone=WALLS.stone[(i+shift)%WALLS.stone.length];
  const wainscot=m.wainscot?{code:WALL[m.wainscot],colour:m.wainscot==='brick'?brick(shift+1):stone,height:storeys===1.5?1.24:m.high?2.62:.95}:null;
  const gable=m.gableClad?{code:WALL[m.gableClad],colour:main==='brick'?siding(shift+2):wall}:null;
  // Brick below and siding above is how most brick split levels were finished.
  const accent=m.upper && storeys>=2 || form==='split' && main==='brick' && i%3?{code:WALL.lap,colour:siding(shift+3),from:1}:null;
  // In tile country the picture says which roofs are clay or concrete tile: red ones are, and pale ones of a warm cast; near-black
  // ones are not. A neutral grey may be anything there.
  const glow=roofSeen?luminance(roofSeen):0;
  const shown=roofSeen && district.tileRoof>.04?(glow>.075 && warm>.45 || glow>(district.tileRoof>.4?.17:.23) && warm>.1 && district.tileRoof>.15?true:glow<.05?false:null):null;
  // A roof nobody saw is metal only where metal is common: elsewhere it would be a guess that stands out. Of those seen, most
  // metal is bright from above (bare, galvanized or a light paint), and few of the grey, tan and brown ones are metal.
  const metal=METAL_ROOF[g][(country?2:0)+Number(district.era==='old')],tone=roofTone?.tone ?? roofSeen;
  const seam=(own*5.19+tint*9.43)%1<(tone?metal*(luminance(tone)>.21 && warmth(tone)<.6?2:.2):metal>.3?metal:0);
  // No shingle is as bright as bare or white-painted metal.
  const pale=(roofTone?roofTone.pale:glow>.38) && !shown;
  // Blue and green roofs are painted metal, whatever the model says.
  const roofCode=painted || pale?ROOF.seam:(shown ?? m.tile)?ROOF.tile:seam?ROOF.seam:ROOF.shingle;
  const allowed=roofCode===ROOF.shingle?district.roofs:roofCode===ROOF.tile?district.tiles:null,entries=ROOF_SET[roofCode];
  const roof=painted?painted:tone?roofCode===ROOF.seam?nearest(ROOFS.seamHome,pale?tone:underSky(tone)):nearest(entries,roofCode===ROOF.tile?tileTone(tone):tone):entries[allowed?allowed[(i+shift)%allowed.length]:(i+shift)%entries.length];
  const trim=m.darkTrim?TRIM_DARK[(i+shift)%TRIM_DARK.length]:TRIM[i%TRIM.length];
  const frame=m.darkTrim && i%2?trim:random()<.12?rgb('#3a3733'):g==='desert' && i%3===0?rgb('#8d7f6d'):TRIM[(i+1)%TRIM.length];
  // Replacements follow the panel design and the local trim palette. Timber
  // carriage doors and modern flush panels break up rows of white doors.
  const stock=luminance(wall)>.45 || random()<.7?TRIM[(i+2)%TRIM.length]:wall;
  const garage=m.garage===3 && tint<.68?stain(warm,lean,false):
    m.garage===4 && (m.darkTrim || tint<.56)?TRIM_DARK[(i+shift)%TRIM_DARK.length]:
    m.garage===2 && tint<.65?WALLS.siding[district.siding[(i+shift)%district.siding.length]]:stock;
  return {tileTone:tone && tileTone(tone),main,code:WALL[main],wall,accent,wainscot,gable,roofCode,roof,trim,frame,door:DOORS[Math.floor(random()*DOORS.length)],garage,
    shutters:m.shutters?SHUTTERS[(i+shift)%SHUTTERS.length]:null,foundation:WALLS.foundation[i%3],muntins:m.muntins,
    metalGutter:mix(trim,rgb('#d9d6cf'),.3),stone,model:m};
}

// Stained wood: stains are cedar, redwood and brown; a weathered grey is bare wood, seen more under a grey roof than a brown one.
// Chroma, not warmth: a weathered grey is only a little warm.
const chroma=c=>{const s=c.map(v=>v**(1/2.2));return (s[0]-s[2])/(s[0]+s[1]+s[2]);};
// On the northern coasts cedar shingles are often left to weather.
const stain=(warm,t,coast=false)=>WALLS.wood[weightedAt(WALLS.wood.map((c,k)=>[k,Math.max(.05,1+(chroma(c)-.1)*40*(.6+.4*warm)*(coast?.3:1))]),t)];
const weightedAt=(entries,t)=>{
  let r=t*entries.reduce((s,q)=>s+q[1],0);
  for (const [v,k] of entries) if ((r-=k)<=0) return v;
  return entries[0][0];
};
/** Cladding and colour the map states, or null. */
export function mappedWall(b) {
  const m=String(b.facadeMaterial ?? ''),clad=/brick/.test(m)?'brick':/stucco|plaster|adobe/.test(m)?'stucco':/stone|marble|limestone/.test(m)?'stone':/wood|timber|vinyl|siding|clapboard|shingle/.test(m)?'lap':/block|concrete|cement/.test(m)?'block':null;
  const colour=/^#[\da-f]{6}$/i.test(b.facadeColor ?? '')?rgb(b.facadeColor):null;
  return clad || colour?{clad,colour}:null;
}

/** Palette entry nearest to what imagery shows of a roof. */
export const fitRoof=(seen,code)=>nearest(ROOF_SET[code],seen);

/** What brings a picture's roofs to daylight, by the pavement of its block. */
export const roofGain=figures=>figures?.known===false || !figures?.light?.62:Math.max(.64,Math.min(.82,.158/Math.max(.05,linear(figures.light/255))));

/**
 * The green index from which a pixel over a roof is a tree above it. Some years of the photography read everything greener, its
 * pavement too, so the line moves up with the pavement of the block; it never falls under `least`.
 */
export const leafLine=(figures,least=.14)=>!figures || figures.known===false?least:Math.max(least,figures.paved+(figures.green-figures.paved)*.22);

/** The covering of one wing or block as the picture shows it: each was laid in its own year, white, grey or ballast. */
export const deckTone=(c,dark=.6)=>{if (!c) return null;const m=c[0]*.3+c[1]*.59+c[2]*.11,s=m>.3?.32:dark;return c.map(v=>Math.max(.05,Math.min(.7,m+(v-m)*s)));};

/**
 * Whether a pixel (0..255) lies in the shade, by the pavement of its block: under three tenths of its light, and blue, as only the sky lights it. On 262 pictures
 * the same ground gave back .33 of its red, .43 of its green and .52 of its blue in a shadow.
 */
const shaded=(r,b,light,sun)=>light<sun*.3 && linear(b/255)>1.5*Math.max(.002,linear(r/255));

/**
 * Robust roof tone (linear) from imagery, skipping overhanging trees and what lies in the shade: a roof seen only there says nothing, and its kit has a colour of
 * its own. (Brought to daylight by the figures above, half-shaded roofs were as far off their sunlit half as the usual colour of their kind.) Evidence only.
 */
export function roofSample(tile,ring,insideFn,box) {
  const im=tile.imagery;
  if (!im) return null;
  // The picture's own tint and exposure: pavement in this block stands for an ordinary grey.
  const evidence=im.ndvi?readEvidence(tile):null,figures=evidence?.stats((box[0]+box[2])/2,(box[1]+box[3])/2);
  const cast=figures?.known===false || !figures?.cast?[1,1,1]:figures.cast.map(Math.sqrt);
  // The block sampler reads both bands at once. Point samplers can return
  // their own colour array and may have no infrared at this point.
  const pixels=im.blockAt && evidence?.pixels;
  const gain=roofGain(figures),leaf=leafLine(figures),sun=figures?.known===false || !figures?.light?0:linear(figures.light/255);
  const step=Math.max(1.1,Math.sqrt((box[2]-box[0])*(box[3]-box[1])/160)),found=[];
  let seen=0,dim=0;
  for (let z=box[1]+step/2;z<box[3];z+=step) for (let x=box[0]+step/2;x<box[2];x+=step) {
    if (!insideFn(x,z)) continue;
    seen++;
    let r,g,b,n;
    if (pixels) {
      if (!pixels.at(x,z) || pixels.v>leaf) continue;
      ({r,g,b}=pixels);
      n=Number.isNaN(pixels.v)?null:pixels.v;
    } else {
      n=im.ndvi?.(x,z) ?? null;
      if (n>leaf) continue;
      const c=im.color(x,z);
      if (!c) continue;
      [r,g,b]=c;
    }
    if (n===null && g>r*1.06 && g>b*1.12) continue;
    if (sun && shaded(r,b,.3*linear(r/255)+.59*linear(g/255)+.11*linear(b/255),sun)) {dim++;continue;}
    found.push([r,g,b,r*.3+g*.59+b*.11]);
  }
  if (found.length<6 || found.length<seen*.12 || found.length<dim*.4) return null;
  found.sort((a,b)=>a[3]-b[3]);
  // A white roof is white against its yard; where the yard is as white, there is no picture.
  if (found[0][3]>=254 && [[-12,-12],[12,-12],[12,12],[-12,12]].every(([u,v])=>(im.color(u<0?box[0]+u:box[2]+u,v<0?box[1]+v:box[3]+v) ?? [255,255,255]).every(q=>q>=254))) return null;
  const band=found.slice(Math.floor(found.length*.4),Math.ceil(found.length*.8)),sum=[0,0,0];
  for (const c of band) for (let k=0;k<3;k++) sum[k]+=linear(Math.min(255,c[k]*cast[k])/255)/band.length;
  return sum.map(v=>Math.max(.006,(v-.012)*gain));
}

/** Whether the photo shows mostly leaves over an outline: what the survey met there may be the trees. False without a photo that tells. */
export function underTrees(tile,insideFn,box) {
  const im=tile.imagery;
  if (!im?.ndvi) return false;
  const leaf=leafLine(readEvidence(tile)?.stats((box[0]+box[2])/2,(box[1]+box[3])/2));
  let n=0,green=0;
  for (let z=box[1]+.5;z<box[3];z++) for (let x=box[0]+.5;x<box[2];x++) if (insideFn(x,z)) {const v=im.ndvi(x,z) ?? null;if (v!==null) {n++;if (v>leaf) green++;}}
  return green>n/2;
}

const from=(random,entries)=>pick(random,entries);
export const adobeColour=random=>from(random,WALLS.adobe);
export const commercialWall=random=>from(random,WALLS.commercial);
export const brickColour=random=>from(random,random()<.75?WALLS.brick:WALLS.brickTan);
export const stoneColour=random=>from(random,WALLS.stone);
export const stuccoColour=random=>from(random,WALLS.stucco);
export const sidingColour=random=>from(random,WALLS.siding);
export const accentColour=random=>from(random,ACCENT);
