// What shop fronts on a main street are made of, by region. A front is one facade of 5 to 12 m; a wide outline holds several.
import {pick,weighted} from '../../core/rng.js';
import {WALLS,rgb} from './palette.js';
import {WALL,mix,scale} from './style.js';

const ADOBE=['#c9a27a','#bd9468','#d0ad88','#b98a63','#c4a283','#a97f5c'].map(rgb),PAINTED=['#d9d3c4','#e3ded2','#b9b7ad','#8fa09a','#a7b3b5','#8f8375','#5f6a6c','#b48f6a'].map(rgb);
const WOOD=['#e2ddd0','#cfc6b2','#a9b2a8','#8c9aa2','#b98a5e','#7d5f4a','#8e4a3f','#5f7064'].map(rgb),TRIMS=['#e6e1d6','#d8cfbd','#4d4a45','#2f3b36','#3a3f52','#6a3b33','#7b6b55'].map(rgb);
// Commercial brick of the 1870s to 1920s ran wider than a house's: pressed deep red, orange-red, salmon, dark iron-spot brown, buff.
const HISTORIC=['#8c4536','#9c5a3f','#a8705a','#6a3a2f','#5a4034','#b89a72','#93503d'].map(rgb);
const SHOP=['#2d2f31','#3d4a3f','#2d3d52','#5a2f2b','#6a5a44','#e4dfd3','#7a7f80','#42342a'].map(rgb);
/** How common each kind of front is. */
const LOOKS={
  northeast:[['bracket',4],['pier',4],['plain',2],['modern',1]],midwest:[['bracket',4],['pier',4],['plain',1.6],['modern',1.5]],plains:[['bracket',3],['pier',4],['plain',2],['modern',1.6]],
  south:[['bracket',2.4],['pier',4],['plain',2.4],['modern',1.4]],southeast:[['bracket',2],['pier',4],['plain',2.4],['modern',1.4],['stucco',.8]],
  mountain:[['bracket',3],['pier',3],['plain',1.4],['modern',1],['front',2.6]],northwest:[['pier',3.4],['bracket',1.4],['plain',1.6],['modern',1.8],['front',1.6]],
  texas:[['pier',4],['bracket',2],['stonefront',2],['modern',1.2],['stucco',.8]],highdesert:[['adobe',9],['mission',1.4],['modern',.5]],desert:[['stucco',3],['mission',2],['pier',2],['modern',1.6],['adobe',1.2]],
  california:[['stucco',3],['mission',2],['pier',2.4],['deco',1.4],['modern',1.4],['plain',1]],florida:[['stucco',4],['deco',2.4],['modern',1],['pier',1]],hawaii:[['front',3],['stucco',2],['modern',1]],
};
const BRICKY=/^(bracket|pier|plain)$/;

// A measured gallery turning a corner belongs to one building. Use a
// single cornice and finish across the leases, preserving mapped finishes
// and the door offsets already used to lay out the walks.
export function galleryStyle(p) {
  const main=p.finish?.main;
  if (!main || p.massing.storeys<2 || p.massing.storeys>5 ||
      !p.gallery?.some(g=>g.joinA && g.depth>=2.2) || /glass|metal|steel/.test(p.b.facadeMaterial)) return;
  const first=main.fronts[0],stated=p.b.facadeMaterial || p.b.facadeColor;
  const code=stated?first.code:WALL.brick,colour=stated?first.colour:HISTORIC[p.seed%HISTORIC.length];
  const trim=mix(colour,TRIMS[1],.7),shop=SHOP[p.seed%5];
  for (const f of main.fronts) Object.assign(f,{code,colour,trim,shop,look:'bracket',lintel:'arch',
    wide:false,crest:false,rise:0,cover:'none',deep:scale(colour,.55)});
  main.side={code,colour};
  p.finish.pal.code=code;p.finish.pal.wall=colour;
}
const tone=c=>.3*c[0]+.59*c[1]+.11*c[2],warmth=c=>c[0]/(c[2]+.01);
const alike=(a,b)=>a.code===b.code && Math.abs(tone(a.colour)-tone(b.colour))<.12*tone(b.colour) && Math.abs(warmth(a.colour)-warmth(b.colour))<.12*warmth(b.colour);

function front(look,random,r,top) {
  // Cream and tan brick is the dry interior's (Hill Country, plains); the humid Gulf plain built in red brick and painted its fronts.
  const gulf=r.biome==='texas' && r.lon>-97.6 && r.lat<31.4,humid=gulf || /^(south|southeast|florida)$/.test(r.biome);
  const brick=BRICKY.test(look),tan=random()<(gulf?.2:{texas:.5,plains:.35,midwest:.25,california:.3}[r.biome] ?? .16),paint=brick && random()<(humid?.34:.2);
  const trim=pick(random,TRIMS.slice(0,random()<.6?2:7));
  let code=WALL.brick,colour=pick(random,tan?WALLS.brickTan:random()<.5?HISTORIC:WALLS.brick);
  if (paint) colour=pick(random,PAINTED);
  if (look==='stucco' || look==='deco' || look==='mission') {code=WALL.stucco;colour=pick(random,look==='deco' || r.biome==='florida'?WALLS.stuccoLight:WALLS.stucco);}
  else if (look==='adobe') {code=WALL.stucco;colour=pick(random,ADOBE);}
  else if (look==='stonefront') {code=WALL.stone;colour=pick(random,WALLS.stone);}
  else if (look==='modern') {const k=random();code=k<.45?WALL.eifs:k<.75?WALL.panel:WALL.block;colour=pick(random,code===WALL.panel?WALLS.panel:WALLS.commercial);}
  else if (look==='front') {code=random()<.65?WALL.lap:WALL.batten;colour=pick(random,WOOD);}
  const deep=mix(scale(colour,.7),[.05,.045,.04],.25);
  return {look,code,colour,trim:look==='adobe'?rgb('#5c4330'):brick && random()<.45?mix(colour,[.6,.56,.5],.5):trim,shop:look==='adobe'?rgb('#5c4330'):pick(random,SHOP),lintel:random()<.5?'stone':random()<.5?'arch':'flat',deep,
    cover:look==='adobe'?'none':weighted(random,[['none',3.4],['awning',3],['canopy',r.warm || /south|texas|plains/.test(r.biome)?3:1]]),awning:pick(random,['#6a2e2a','#2f4a3c','#2b3f5c','#8a6a3a','#3a3a3c','#7a3f2a','#d8d2c4'].map(rgb)),
    rise:random()<.5?0:random()*.8,crest:random()<(look==='front'?.9:look==='mission' || look==='deco'?.7:.3),paneled:random()<.6,door:Math.floor(random()*3),wide:random()<.4,top};
}

/** -> {fronts:[...], side:{code,colour}} for one outline whose street wall is `width` metres long. */
export function mainstreetFinish(p,random,width) {
  const r=p.f.region ?? {biome:'midwest'},looks=LOOKS[r.biome] ?? LOOKS.midwest,n=p.f.area>380 && width>14?Math.max(1,Math.min(9,Math.round(width/8.4))):1,fronts=[];
  for (let i=0;i<n;i++) {
    let look=weighted(random,looks);
    // False fronts and log beams are for one or two storeys; brackets for two and more.
    if (look==='front' && p.massing.storeys>2) look='bracket';
    if (look==='bracket' && p.massing.storeys<2 && random()<.5) look='pier';
    if (look==='adobe' && p.massing.storeys>3) look='stucco';
    if (i && random()<.35) {fronts.push({...fronts[i-1],awning:pick(random,['#6a2e2a','#2f4a3c','#2b3f5c','#3a3a3c'].map(rgb)),cover:random()<.5?'awning':fronts[i-1].cover});continue;}
    // A front built apart from its neighbour reads as apart: one more draw where it came out the same tone of the same material.
    let f=front(look,random,r,0);
    if (i && alike(f,fronts[i-1])) f=front(look,random,r,0);
    fronts.push(f);
  }
  // An old row is brick, some of it painted since, and here and there a front was covered or rebuilt.
  if (p.f.cornice) for (const [i,f] of fronts.entries()) {
    if (BRICKY.test(f.look) || f.look==='stonefront' || random()<.3) continue;
    fronts[i]=front(weighted(random,[['bracket',4],['pier',3],['plain',2]]),random,r,0);
  }
  // Eight of thirteen traditional shop fronts had a heavy cornice,
  // three had arched heads. Keep one draw per frontage, without
  // consuming another number from the stream that places the doors.
  const year=p.f.year || p.built?.year;
  if (p.massing.storeys>=2 && (year?year<1940:p.f.cornice)) {
    for (const [i,f] of fronts.entries()) {
      if (!BRICKY.test(f.look)) continue;
      const draw=((p.f.seed+i*5)>>>0)%13;
      if (draw<8) {
        f.look='bracket';
        f.lintel=draw<3?'arch':f.lintel==='stone'?'stone':'flat';
        f.corbelled=true;
      } else if (f.look==='bracket') f.look='pier';
    }
  }
  const f0=fronts[0],side=BRICKY.test(f0.look)?{code:WALL.brick,colour:random()<.6?pick(random,WALLS.brick):scale(f0.colour,.92)}:f0.look==='front'?{code:f0.code,colour:f0.colour}:f0.look==='stonefront'?{code:WALL.stone,colour:f0.colour}:
    f0.look==='modern'?{code:WALL.block,colour:pick(random,WALLS.commercial)}:{code:WALL.stucco,colour:f0.colour};
  return {fronts,side};
}
