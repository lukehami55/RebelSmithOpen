// What shop fronts on a main street are made of, by region. A front is one facade of 5 to 12 m; a wide outline holds several.
import {pick,weighted} from '../../core/rng.js';
import {WALLS,FRONTS,rgb} from './palette.js';
import {wallOdds} from './wall-stock.js';
import {WALL,mix,scale} from './style.js';

const ADOBE=['#c9a27a','#bd9468','#d0ad88','#b98a63','#c4a283','#a97f5c'].map(rgb),TRIMS=['#e6e1d6','#d8cfbd','#4d4a45','#2f3b36','#3a3f52','#6a3b33','#7b6b55'].map(rgb);
// What the fronts of a place are coloured where its large buildings are of red brick, tan brick, stone, or plaster and concrete (wall-stock.js): by
// eye on open street photos of 188 fronts in 21 towns. Families: red, brown, buff, white, grey, dark, painted.
const MIX=[[54,13,10,20,2,1,1],[12,32,27,11,8,9,5],[8,7,48,11,5,5,13],[6,4,42,22,14,3,6]];
const AWNINGS=['#6a2e2a','#2f4a3c','#2b3f5c','#8a6a3a','#3a3a3c','#7a3f2a','#d8d2c4'].map(rgb),SHOP=['#2d2f31','#3d4a3f','#2d3d52','#5a2f2b','#6a5a44','#e4dfd3','#7a7f80','#42342a'].map(rgb);
/** How common each kind of front is. */
const LOOKS={
  northeast:[['bracket',4],['pier',4],['plain',2],['modern',1]],midwest:[['bracket',4],['pier',4],['plain',1.6],['modern',1.5]],plains:[['bracket',3],['pier',4],['plain',2],['modern',1.6]],
  south:[['bracket',2.4],['pier',4],['plain',2.4],['modern',1.4]],southeast:[['bracket',2],['pier',4],['plain',2.4],['modern',1.4],['stucco',.8]],
  mountain:[['bracket',3],['pier',3],['plain',1.4],['modern',1],['front',2.6]],northwest:[['pier',3.4],['bracket',1.4],['plain',1.6],['modern',1.8],['front',1.6]],
  texas:[['pier',4],['bracket',2],['stonefront',2],['modern',1.2],['stucco',.8]],highdesert:[['adobe',9],['mission',1.4],['modern',.5]],desert:[['stucco',3],['mission',2],['pier',2],['modern',1.6],['adobe',1.2]],
  california:[['stucco',3],['mission',2],['pier',2.4],['deco',1.4],['modern',1.4],['plain',1]],florida:[['stucco',4],['deco',2.4],['modern',1],['pier',1]],hawaii:[['front',3],['stucco',2],['modern',1]],
};
const BRICKY=/^(bracket|pier|plain)$/;

/** A block that no neighbour touches is of one make all round: the plain brick of a party wall is for those that stood in a row. */
export function freeBlock(p) {
  const main=p.finish?.main,f=main?.fronts[0];
  if (!f || !BRICKY.test(f.look) || Object.values(p.contacts ?? {}).some(c=>c?.length)) return;
  main.free=true;main.side={code:f.code,colour:f.colour};
  p.finish.pal.code=f.code;p.finish.pal.wall=f.colour;
}

// A measured gallery turning a corner belongs to one building. Use a
// single cornice and finish across the leases, preserving mapped finishes
// and the door offsets already used to lay out the walks.
export function galleryStyle(p) {
  const main=p.finish?.main;
  if (!main || p.massing.storeys<2 || p.massing.storeys>5 ||
      !p.gallery?.some(g=>g.joinA && g.depth>=2.2) || /glass|metal|steel/.test(p.b.facadeMaterial)) return;
  const first=main.fronts[0],stated=p.b.facadeMaterial || p.b.facadeColor;
  const code=stated?first.code:WALL.brick,colour=stated?first.colour:FRONTS[0][p.seed%FRONTS[0].length];
  const trim=mix(colour,TRIMS[1],.7),shop=SHOP[p.seed%5];
  for (const f of main.fronts) Object.assign(f,{code,colour,trim,shop,look:'bracket',lintel:'arch',
    wide:false,crest:false,rise:0,cover:'none',deep:scale(colour,.55)});
  main.side={code,colour};
  p.finish.pal.code=code;p.finish.pal.wall=colour;
}
/** The family a front is of, 0 to 6. Tall blocks are red more often, low ones dark or brown. */
export function frontFamily(random,{lat=41,lon=-90},storeys) {
  const odds=wallOdds(lat,lon),lean=storeys>2?[1.5,.5,1,.8,.7,.4,.4]:storeys<2?[.8,1.4,.95,1.05,1.2,1.8,.8]:[1,1,1,1,1,1,1];
  return weighted(random,lean.map((l,f)=>[f,l*MIX.reduce((t,m,k)=>t+m[f]*odds[k],0)]));
}
function front(look,random,r,storeys) {
  const brick=BRICKY.test(look),timber=look==='front',plaster=/^(stucco|deco|mission|adobe)$/.test(look),f=look==='adobe'?2:frontFamily(random,r,storeys),k=random();
  let code=brick?WALL.brick:timber?k<.65?WALL.lap:WALL.batten:plaster?WALL.stucco:look==='stonefront'?WALL.stone:f<2?WALL.brick:f>3?WALL.panel:k<.6?WALL.eifs:WALL.block,colour=pick(random,look==='adobe'?ADOBE:FRONTS[f]);
  // Buff is limestone or sandstone where the ground is of it; plaster is never as red as brick.
  if (f===2 && brick && k<wallOdds(r.lat ?? 41,r.lon ?? -90)[2]*1.3 || code===WALL.stone) {code=WALL.stone;colour=pick(random,f===3 || f===4?WALLS.stone:WALLS.ashlar);}
  if (plaster && f<2) colour=mix(colour,[.72,.5,.36],.45);
  const trim=pick(random,TRIMS.slice(0,random()<.6?2:7)),deep=mix(scale(colour,.7),[.05,.045,.04],.25);
  return {look,code,colour,trim:look==='adobe'?rgb('#5c4330'):brick && random()<.45?mix(colour,[.6,.56,.5],.5):trim,lintel:random()<.5?'stone':random()<.5?'arch':'flat',deep,
    rise:random()<.5?0:random()*.8,crest:random()<(timber?.9:look==='mission' || look==='deco'?.7:.3),paneled:random()<.6,wide:random()<.4,top:0};
}
/** What each shop does with its own piece of the wall. */
const lease=(look,random,r)=>({shop:look==='adobe'?rgb('#5c4330'):pick(random,SHOP),door:Math.floor(random()*3),awning:pick(random,AWNINGS),
  cover:look==='adobe'?'none':weighted(random,[['none',3.4],['awning',3],['canopy',r.warm || /south|texas|plains/.test(r.biome)?3:1]])});

/** -> {fronts:[...], side:{code,colour}} for one outline whose street wall is `width` metres long. */
export function mainstreetFinish(p,random,width) {
  const r=p.f.region ?? {biome:'midwest'},looks=LOOKS[r.biome] ?? LOOKS.midwest,n=p.f.area>380 && width>14?Math.max(1,Math.min(9,Math.round(width/8.4))):1,fronts=[];
  for (let i=0;i<n;i++) {
    // One outline is one building: of 46 pairs of fronts in the same one, 41 had walls of one colour. Its shops differ, not its walls.
    if (i && random()<.9) {fronts.push({...fronts[i-1],...lease(fronts[i-1].look,random,r),same:true});continue;}
    let look=weighted(random,looks);
    // False fronts and log beams are for one or two storeys; brackets for two and more.
    if (look==='front' && p.massing.storeys>2) look='bracket';
    if (look==='bracket' && p.massing.storeys<2 && random()<.5) look='pier';
    if (look==='adobe' && p.massing.storeys>3) look='stucco';
    // An old row is brick, some of it painted since, and here and there a front was covered or rebuilt.
    if (p.f.cornice && !BRICKY.test(look) && look!=='stonefront' && random()>=.3) look=weighted(random,[['bracket',4],['pier',3],['plain',2]]);
    fronts.push({...front(look,random,r,p.massing.storeys),...lease(look,random,r)});
  }
  // Eight of thirteen traditional shop fronts had a heavy cornice,
  // three had arched heads. Keep one draw per building, without
  // consuming another number from the stream that places the doors.
  const year=p.f.year || p.built?.year;
  if (p.massing.storeys>=2 && (year?year<1940:p.f.cornice)) {
    for (const [i,f] of fronts.entries()) {
      if (f.same) {const {look,lintel,corbelled}=fronts[i-1];Object.assign(f,{look,lintel,corbelled});continue;}
      if (!BRICKY.test(f.look)) continue;
      const draw=((p.f.seed+i*5)>>>0)%13;
      if (draw<8) {
        f.look='bracket';
        f.lintel=draw<3?'arch':f.lintel==='stone'?'stone':'flat';
        f.corbelled=true;
      } else if (f.look==='bracket') f.look='pier';
    }
  }
  const f0=fronts[0],side=BRICKY.test(f0.look)?{code:f0.code===WALL.stone?WALL.brick:f0.code,colour:random()<.6?pick(random,FRONTS[random()<wallOdds(r.lat ?? 41,r.lon ?? -90)[0]?0:1]):scale(f0.colour,.92)}:f0.look==='front'?{code:f0.code,colour:f0.colour}:f0.look==='stonefront'?{code:WALL.stone,colour:f0.colour}:
    f0.look==='modern'?{code:WALL.block,colour:pick(random,WALLS.commercial)}:{code:WALL.stucco,colour:f0.colour};
  return {fronts,side};
}
