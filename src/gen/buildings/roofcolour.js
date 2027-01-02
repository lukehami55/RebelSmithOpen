// Strong colour in a roof as seen from above. Evidence only: it picks palette entries.
import {edgeDistance,inside} from './poly.js';
import {linear,nearest,ROOFS,rgb} from './palette.js';
import {roofGain,leafLine} from './style.js';
import {readEvidence} from '../ground/evidence.js';
import {kth} from '../ground/kth.js';

const COOL={2:['#3f5a4c','#2f6b4a','#6f8f7a','#3f8f86','#4f978d'],3:['#3f5a4c','#2f7a68','#5f8a8c','#3f8f86','#4f978d','#55626b','#7c9bb8','#4d6477','#5b7a94'],4:['#34599c','#4a6f9c','#55626b','#7c9bb8','#6a8fb0']};
// Between green and blue the hue tells more than the light: the first five are teals, the rest blues.
const TEALS=COOL[3].slice(0,5);
/** The painted metal nearest to a seen tint; a washed-out blue is still a blue, a washed-out teal a teal. */
export function paintOf({cool,hue,colour}) {
  const list=!cool?null:hue===3 && colour[1]>=colour[2]*.95?TEALS:COOL[hue];
  return nearest(list?list.map(rgb):ROOFS.seam,colour);
}

/**
 * The paint of a roof from its tint, where more than `share` of it has one colour, or null. A cool tint alone is no paint: dark grey membranes, solar panels and
 * any roof in the shade look blue from above. On a flat roof only what is surely paint counts; on a slope a light one may be faded metal.
 */
export const paintSeen=(tint,share,flat=true)=>tint?.share>share && (!tint.cool || tint.sure || !flat && Math.max(...tint.colour)>=.24)?paintOf(tint):null;

// Roofs around are mostly grey: what they share is light, not paint. Gains per channel.
const shades=new WeakMap();
function castOf(tile,box) {
  const im=tile.imagery,list=tile.vectors?.nearBuildings ?? [],evidence=im.ndvi?readEvidence(tile):null;
  if (!shades.has(tile)) shades.set(tile,new Map());
  const memo=shades.get(tile),cx=Math.round((box[0]+box[2])/128),cz=Math.round((box[1]+box[3])/128),key=`${cx},${cz}`;
  if (memo.has(key)) return memo.get(key);
  const x0=cx*64,z0=cz*64,rows=[],c=[0,0,0];
  for (const b of list) {
    const x=(b.box[0]+b.box[2])/2,z=(b.box[1]+b.box[3])/2;
    if (b.part || b.area<55 || Math.hypot(x-x0,z-z0)>150) continue;
    for (const [u,v] of [[-.22,-.22],[.22,.22],[-.22,.22],[.22,-.22]]) {
      const px=x+(b.box[2]-b.box[0])*u,pz=z+(b.box[3]-b.box[1])*v,n=im.ndvi?.(px,pz);
      if (n!=null && n>leafLine(evidence.stats(px,pz),.16) || !im.color(px,pz,c)) continue;
      const l=(c[0]+c[1]+c[2])/3;
      if (l>35 && l<225) rows.push([c[0]/l,c[1]/l,c[2]/l]);
    }
  }
  let out=[1,1,1];
  if (rows.length>=40) {
    const s=new Array(rows.length);
    const gain=[0,1,2].map(k=>{
      for (let i=0;i<rows.length;i++) s[i]=rows[i][k];
      return 1/Math.max(.05,kth(s,s.length>>1));
    });
    // No town has that many roofs of one strong colour: the picture has lost a band, and says nothing of paint.
    out=Math.max(...gain)>1.3?null:gain.map(g=>Math.max(.86,Math.min(1.16,g)));
  }
  memo.set(key,out);
  return out;
}

// How light the picture of a tile and its surroundings is: {roofs, paved, cold}, linear. roofs: the middle roof, or null where too few
// are seen. cold: gains that take a cold cast out of the picture. The middle roof of a town is never blue; a town of brown ones is
// real, so a warm middle is left as it is. paved: ordinary pavement over all the blocks at hand. One figure for the tile, much the same as its neighbour's, so that
// two roofs alike in the picture stay alike. (tile.about(box): the tile a building will stand in, for who plans a square kilometre at once: stand-in.js.)
const levels=new WeakMap();
function levelOf(tile) {
  if (levels.has(tile)) return levels.get(tile);
  const im=tile.imagery,list=tile.vectors?.nearBuildings ?? [],lights=[],tones=[],c=[0,0,0],evidence=im.ndvi?readEvidence(tile):null;
  for (const b of list) {
    const x=(b.box[0]+b.box[2])/2,z=(b.box[1]+b.box[3])/2;
    if (b.part || b.area<55 || b.area>600) continue;
    for (const [u,v] of [[-.22,-.22],[.22,.22],[-.22,.22],[.22,-.22]]) {
      const px=x+(b.box[2]-b.box[0])*u,pz=z+(b.box[3]-b.box[1])*v,n=im.ndvi?.(px,pz);
      if (n!=null && n>leafLine(evidence.stats(px,pz))) continue;
      const q=im.color(px,pz,c);
      if (!q) continue;
      const l=(q[0]+q[1]+q[2])/3;
      lights.push(.3*linear(q[0]/255)+.59*linear(q[1]/255)+.11*linear(q[2]/255));
      if (l>35 && l<235) tones.push([q[0]/l,q[1]/l,q[2]/l]);
    }
  }
  const blocks=new Set(),[w,n,e,s]=tile.padded ?? tile.bounds ?? [0,0,0,0];
  if (evidence) for (const x of [w,e]) for (const z of [n,s]) blocks.add(evidence.stats(x,z));
  const known=[...blocks].filter(f=>f.known!==false && f.light);
  let cold=null;
  if (tones.length>=24) {
    const [r,g,b]=[0,1,2].map(k=>kth(tones.map(t=>t[k]),tones.length>>1));
    if (r-b<.03) cold=[1/r,1/g,1/b].map(v=>Math.max(.8,Math.min(1.25,v))**2.2);
  }
  const out={cold,roofs:lights.length>=24?Math.max(.03,kth(lights,lights.length>>1)):null,paved:known.length?known.reduce((a,f)=>a+linear(f.light/255),0)/known.length:null};
  levels.set(tile,out);
  return out;
}

/**
 * What a home's roof is like in daylight, from its sample `seen` (style.js roofSample): {tone (linear), pale}. Two things tell how
 * bright the picture is, the pavement and the roofs themselves: the middle roof of a neighbourhood is a weathered shingle, and
 * lighter ones are chosen the hotter the summers, south of about the 37th parallel. pale: far lighter than the roofs around it, as only metal, tile or a white coat is.
 */
export function homeTone(tile,box,seen,lat=40) {
  tile=tile.about?.(box) ?? tile;
  const evidence=tile.imagery.ndvi?readEvidence(tile):null,figures=evidence?.stats((box[0]+box[2])/2,(box[1]+box[3])/2);
  const gain=roofGain(figures),level=levelOf(tile),light=.3*seen[0]+.59*seen[1]+.11*seen[2];
  if (level.roofs===null) return {tone:seen,pale:light>.45};
  const paved=level.paved?Math.max(.28,Math.min(.82,.158/level.paved)):.62;
  // Where the pavement is known it says more: some neighbourhoods do have darker or lighter roofs than most.
  const trust=level.paved?.7:.5;
  const middle=Math.max(.2,Math.min(1.1,(.13+.08*Math.max(0,Math.min(1,(37-lat)/9)))/level.roofs)),pale=light>.45 && light/gain>level.roofs*1.7 && Math.max(...seen)<Math.min(...seen)*1.28;
  return {tone:pale?seen:lessBlue(seen.map((v,k)=>v*(level.cold?.[k] ?? 1)*paved**trust*middle**(1-trust)/gain)),pale};
}
// Haze and the sky's own light make a plain grey shingle look blue from above, the more so the darker it is. A little blue is
// therefore no colour at all; only what goes beyond it is kept.
function lessBlue(tone) {
  const [r,g,b]=tone.map(v=>Math.max(0,v)**(1/2.2)),l=(r+g+b)/3,blue=(b-r)/Math.max(.01,l);
  if (!(blue>0)) return tone;
  const keep=Math.max(0,blue-.16)/blue;
  return [r,g,b].map(v=>(l+(v-l)*keep)**2.2);
}

/**
 * -> {share, colour (linear, of the strongly coloured part), clear} or null without imagery.
 * clear: enough of the roof was seen to say that a colour is absent. sure: a cool colour that can only be paint. Dark slate and
 * light grey shingles look blue in many pictures: blue paint is both strong and as bright as the pavement near by.
 * on: the places that count, where not all of the roof does.
 */
export function roofTint(tile,ring,box,checkRim=false,on=null) {
  tile=tile.about?.(box) ?? tile;
  const im=tile.imagery;
  if (!im) return null;
  // A picture's own cast is on every roof in it: pavement near by says how much.
  const evidence=im.ndvi?readEvidence(tile):null,figures=evidence?.stats((box[0]+box[2])/2,(box[1]+box[3])/2),shade=castOf(tile,box);
  if (!shade) return null;
  const pixels=im.blockAt && evidence?.pixels,leaf=leafLine(figures,.16),shaded=figures?.known?figures.light*.5:0;
  const gain=shade.some(v=>v!==1) || !figures?.cast || figures.known===false?shade:figures.cast.map(Math.sqrt);
  const step=Math.max(.8,Math.sqrt((box[2]-box[0])*(box[3]-box[1])/420)),c=[0,0,0],strong=new Map();
  let seen=0,all=0,edge=0,redEdge=0,redCore=0;
  for (let z=box[1]+step/2;z<box[3];z+=step) for (let x=box[0]+step/2;x<box[2];x+=step) {
    if (!inside(x,z,ring) || on && !on(x,z)) continue;
    all++;
    if (pixels) {
      if (!pixels.at(x,z) || pixels.v>leaf) continue;
      c[0]=pixels.r;c[1]=pixels.g;c[2]=pixels.b;
    } else if (im.ndvi?.(x,z)>leaf || !im.color(x,z,c)) continue;
    seen++;
    const rim=checkRim && edgeDistance(x,z,ring)<2.8;
    if (rim) edge++;
    for (let k=0;k<3;k++) c[k]=Math.min(255,c[k]*gain[k]);
    const m=Math.max(c[0],c[1],c[2]),d=m-Math.min(c[0],c[1],c[2]);
    // A narrow painted eave can be the second colour after the
    // membrane or its shadow. Count even faded red, excluding ochre.
    if (checkRim && c[0]>85 && c[0]-c[1]>13 && c[0]-c[2]>9 && c[1]-c[2]<10) {
      if (rim) redEdge++;else redCore++;
    }
    // In the shade of a tree every grey roof turns blue-green: that dark, a tint is not paint.
    if (d<24 || d<m*.13 || m<shaded) continue;
    // Hue sextants, offset so that blue, red and green each fall inside one.
    const h=(((m===c[0]?(c[1]-c[2])/d:m===c[1]?2+(c[2]-c[0])/d:4+(c[0]-c[1])/d)*60+390)%360)/60|0,q=strong.get(h) ?? [0,0,0,0,0];
    // Weathered red and tan are ordinary; blue and green are paint even when the sun washes them out.
    if ((h<2 || h>4) && (d<34 || d<m*.2) || h>=2 && h<=4 && (d<27 || d<m*.19)) continue;
    q[0]+=c[0];q[1]+=c[1];q[2]+=c[2];q[3]++;
    if (rim) q[4]++;
    strong.set(h,q);
  }
  if (seen<12 || seen<all*.35) return null;
  const [hue,best]=[...strong].sort((a,b)=>b[1][3]-a[1][3])[0] ?? [];
  // No paint under the sun gives back so little red: there the picture has lost it.
  if (best && hue>=2 && best[0]<Math.max(best[1],best[2])*.32) return null;
  const rim=checkRim && edge>=12 && seen-edge>=12 && best && best[4]/edge>.19 &&
    best[4]/edge>(best[3]-best[4])/(seen-edge)+.14;
  const redSkirt=checkRim && edge>=28 && seen-edge>=12 && redEdge>=10 &&
    redEdge/edge>.05 && redEdge/edge>redCore/(seen-edge)+.045;
  const own=best?best.slice(0,3).map(v=>v/best[3]):null,top=own?Math.max(...own):0,level=own && levelOf(tile);
  const sure=Boolean(own) && hue>=2 && hue<=4 && (own[1]>=own[2]*.95 || top-Math.min(...own)>top*.37 && linear(top/255)>.72*(level.paved ?? .25) && top>(figures?.known?figures.light:140)*.85);
  return {...(redSkirt?{redSkirt:true}:{}),...(rim?{rim:true}:{}),share:best?best[3]/seen:0,hue,cool:hue>=2 && hue<=4,sure,colour:own?own.map(v=>linear(v/255)):null,clear:seen>all*.75};
}
