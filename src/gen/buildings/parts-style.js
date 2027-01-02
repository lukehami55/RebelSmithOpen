// Finishes of a building drawn as parts: one family for all of it. Stated colours and materials first, then what the
// picture shows of its roofs, then what such buildings are made of.
import {hashString,rng,pick} from '../../core/rng.js';
import {rgb,nearest,WALLS} from './palette.js';
import {ROOF,WALL,luminance,mix,scale} from './style.js';

const STONES=['#d8d2c4','#cdc6b7','#c6c1b6','#bdb5a5','#d6ccb9','#b7b1a6'].map(rgb);
const DOMES={white:rgb('#d9d6cc'),stone:rgb('#bcb3a2'),gold:rgb('#c79d34'),copper:rgb('#7aa08c'),slate:rgb('#555a5f'),bronze:rgb('#5d5244'),silver:rgb('#a7acae')};
const SLATES=['#46494d','#55585a','#4f4b47','#5d605f'].map(rgb);
const CLAY=['#9a5f46','#8a5844','#a36e52'].map(rgb);
const spread=c=>{const m=Math.max(...c);return m>.01?(m-Math.min(...c))/m:0;};
/** A wall colour somebody picked on a screen, as masonry takes it. */
export function masonry(colour) {
  const l=luminance(colour),grey=[l,l,l];
  return mix(grey,colour,spread(colour)>.6?.5:.6).map(v=>Math.max(.03,Math.min(.72,v)));
}
export const stated=hex=>hex?rgb(hex):null;

/** Kind of building the kit dresses: 'classical' | 'church' | 'stadium' | 'tower' | 'plain' */
export function partStyle(p,read,form) {
  const b=p.b,k=`${b.kind}`,old=/stone|marble|granite|limestone|sandstone|brick|masonry/.test(b.facadeMaterial ?? '') || read.solids.some(s=>/stone|marble|granite|limestone|brick/.test(s.wallMat)),glass=/glass/.test(b.facadeMaterial ?? '');
  if (/stadium|grandstand|arena/.test(k) || b.area>6000 && /stadium|coliseum|\bfield$|ballpark|\barena$/i.test(b.name ?? '')) return 'stadium';
  if (p.kind==='church') return 'church';
  const state=/^(government|capitol|courthouse|townhall|town_hall|public|civic|museum|library|university|college|school)$/.test(k) || p.kind==='civic' || p.kind==='school' || !k && /capitol|court ?house|city hall|museum|library|memorial/i.test(b.name ?? '');
  if (glass) return 'tower';
  if (form.crown && read.body<40 && read.solids.some(s=>s.shape==='dome' && s.area>30) && (state || old || !k)) return 'classical';
  if (state && read.body>7 && read.body<34) return old || /capitol|court ?house|city hall|state house|library|museum|hall$/i.test(b.name ?? '') || /courthouse|townhall|capitol/.test(k) || (hashString(String(b.id))&3)<2?'classical':'tower';
  if (read.body>14 || ['tower','midrise','office','hotel','apartment'].includes(p.kind)) return 'tower';
  return 'plain';
}

/** -> {style, wall:{colour,code}, trim, base, roof (flat), pitched:{colour,code}, glass:boolean, seed} */
export function partFinish(p,read,style,seen=null) {
  const b=p.b,random=rng(hashString(String(b.family ?? b.id))^0x3a7),mat=`${b.facadeMaterial ?? ''} ${read.solids.map(s=>s.wallMat).join(' ')}`;
  // The mapped colour that covers most of it.
  const tally=new Map();
  for (const s of read.solids) if (s.wall) tally.set(s.wall,(tally.get(s.wall) ?? 0)+s.area);
  // A statue's bronze says nothing about the walls.
  const whole=read.solids.reduce((t,s)=>t+s.area,0),top=[...tally].sort((m,n)=>n[1]-m[1])[0];
  const most=(top && top[1]>whole*.12?top[0]:'') || (/^#[\da-f]{6}$/i.test(b.facadeColor ?? '')?b.facadeColor:'');
  const brick=/brick/.test(mat) || !/stone|marble|granite|concrete|glass|metal/.test(mat) && !most && (style==='church'?random()<.5:style==='plain'?random()<.5:/university|college|school/.test(b.kind)?random()<.6:false);
  const base=most?masonry(rgb(most)):brick?pick(random,random()<.7?WALLS.brick:WALLS.brickTan):style==='stadium'?pick(random,WALLS.concrete):style==='classical' || style==='church'?pick(random,STONES):pick(random,WALLS.commercial);
  const trim=brick?pick(random,STONES):mix(base,[.72,.7,.65],.35);
  const metalRoof=/copper/.test(`${b.roofMaterial ?? ''} ${read.solids.map(s=>s.roofMat).join(' ')}`);
  // A light roof without colour is painted metal or weathered grey, not old copper.
  const pale=seen && !metalRoof && style!=='church' && Math.min(...seen)>.17 && spread(seen)<.25 && !/tile|clay/.test(read.solids.map(s=>s.roofMat).join(' '))?nearest([PALE,DOMES.silver,GREY],seen):null;
  return {style,brick,wall:{colour:base,code:brick?WALL.brick:style==='plain'?WALL.stucco:WALL.concrete},trim,
    flat:seen?nearest([...FLATS],seen):FLATS[Math.floor(random()*FLATS.length)],
    pitched:pale?{colour:pale,code:pale===GREY?ROOF.shingle:ROOF.seam}:{colour:metalRoof && style!=='church'?DOMES.copper:/tile|clay/.test(read.solids.map(s=>s.roofMat).join(' '))?pick(random,CLAY):seen && style!=='church'?nearest([...SLATES,...CLAY,...seen[1]>seen[0]*1.12 && seen[1]>seen[2]?[DOMES.copper]:[]],seen):pick(random,SLATES),code:ROOF.shingle},
    door:random()<.5?rgb('#4a3426'):rgb('#3a3d3c'),frame:random()<.6?[.05,.048,.045]:[.2,.17,.13]};
}
const PALE=rgb('#cfcfca'),GREY=rgb('#7f8283');
const FLATS=['#b3aea4','#9d978d','#878279','#c6c2b9'].map(rgb);

/** Covering of one solid's shaped roof. sample: linear colour the picture shows of it, or null. */
export function roofFinish(s,finish,sample=null) {
  const said=stated(s.roof),dome=/dome|onion|cone/.test(s.shape) || s.cap?.k>0 || s.shape==='pyramidal' && s.round;
  // Gold or copper is coloured in a picture too: a dome without any colour there is not the strong one the map says.
  const grey=dome && said && sample && s.area>60 && spread(said)>.6 && spread(sample)<.08;
  if (said && !grey) {
    // Pure screen colours are somebody's shorthand for tile or copper.
    const pure=spread(said)>.97 && Math.max(...said)>.9;
    const c=pure?said[0]>.5?CLAY[0]:said[1]>.5?DOMES.copper:SLATES[0]:said;
    const metal=dome && spread(c)>.3;
    return {colour:metal?scale(c,.85):masonry(c),code:dome?ROOF.seam:spread(c)>.4 && c[0]>c[2]?ROOF.tile:ROOF.shingle,metal:dome && (spread(c)>.3 || /copper|metal|gold/.test(s.roofMat))};
  }
  if (dome) {
    const only=/copper/.test(s.roofMat)?[DOMES.copper,DOMES.bronze,DOMES.white]:/gold/.test(s.roofMat)?[DOMES.gold]:/slate/.test(s.roofMat)?[DOMES.slate,DOMES.white]:Object.values(DOMES);
    const c=sample?nearest(grey?[DOMES.white,DOMES.stone,DOMES.slate,DOMES.silver]:only,sample):/copper|gold|slate/.test(s.roofMat)?only[0]:finish.style==='classical'?mix(finish.trim,DOMES.white,.5):DOMES.copper;
    return {colour:c,code:ROOF.seam,metal:c===DOMES.gold || c===DOMES.copper || c===DOMES.bronze || c===DOMES.silver};
  }
  if (/copper/.test(s.roofMat)) return {colour:sample?nearest([DOMES.copper,mix(DOMES.copper,DOMES.white,.35),mix(DOMES.copper,DOMES.slate,.5),DOMES.bronze],sample):DOMES.copper,code:ROOF.seam,metal:true};
  if (/tile|clay/.test(s.roofMat)) return {colour:CLAY[1],code:ROOF.tile,metal:false};
  if (/slate/.test(s.roofMat)) return {colour:SLATES[1],code:ROOF.shingle,metal:false};
  if (/metal/.test(s.roofMat)) return {colour:DOMES.silver,code:ROOF.seam,metal:true};
  return {...finish.pitched,metal:false};
}
/** Covering of a round hall under a cone, by what the picture shows of it. */
export const coneFinish=sample=>{const colour=nearest([...SLATES,...CLAY,GREY,PALE],sample);return {colour,code:colour===PALE?ROOF.seam:ROOF.shingle,metal:false};};
/** Wall of one solid: its own stated colour within the family, else the family's. */
export function wallFinish(s,finish) {
  const said=stated(s.wall),glass=/glass/.test(s.wallMat),metal=/metal|steel|aluminium|aluminum/.test(s.wallMat);
  const colour=said?masonry(said):glass?WALLS.glass[1]:metal?DOMES.silver:finish.wall.colour;
  return {colour,code:/brick/.test(s.wallMat)?WALL.brick:metal?WALL.panel:finish.wall.code,glass,metal};
}
