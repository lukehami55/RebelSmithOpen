// Strong colour in a roof as seen from above. Evidence only: it picks palette entries.
import {edgeDistance,inside} from './poly.js';
import {linear,nearest,ROOFS,rgb} from './palette.js';
import {readEvidence} from '../ground/evidence.js';
import {kth} from '../ground/kth.js';

const COOL={2:['#3f5a4c','#2f6b4a','#6f8f7a'],3:['#3f5a4c','#2f7a68','#5f8a8c','#55626b','#7c9bb8','#4d6477','#5b7a94'],4:['#34599c','#4a6f9c','#55626b','#7c9bb8','#6a8fb0']};
/** The painted metal nearest to a seen tint; a washed-out blue is still a blue. */
export const paintOf=tint=>nearest(tint.cool?COOL[tint.hue].map(rgb):ROOFS.seam,tint.colour);

// Roofs around are mostly grey: what they share is light, not paint. Gains per channel.
const shades=new WeakMap();
function castOf(tile,box) {
  const im=tile.imagery,list=tile.vectors?.nearBuildings ?? [];
  if (!shades.has(tile)) shades.set(tile,new Map());
  const memo=shades.get(tile),cx=Math.round((box[0]+box[2])/128),cz=Math.round((box[1]+box[3])/128),key=`${cx},${cz}`;
  if (memo.has(key)) return memo.get(key);
  const x0=cx*64,z0=cz*64,rows=[],c=[0,0,0];
  for (const b of list) {
    const x=(b.box[0]+b.box[2])/2,z=(b.box[1]+b.box[3])/2;
    if (b.part || b.area<55 || Math.hypot(x-x0,z-z0)>150) continue;
    for (const [u,v] of [[-.22,-.22],[.22,.22],[-.22,.22],[.22,-.22]]) {
      const px=x+(b.box[2]-b.box[0])*u,pz=z+(b.box[3]-b.box[1])*v,n=im.ndvi?.(px,pz);
      if (n!=null && n>.16 || !im.color(px,pz,c)) continue;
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

/**
 * -> {share, colour (linear, of the strongly coloured part), clear} or null without imagery.
 * clear: enough of the roof was seen to say that a colour is absent.
 */
export function roofTint(tile,ring,box,checkRim=false) {
  const im=tile.imagery;
  if (!im) return null;
  // A picture's own cast is on every roof in it: pavement near by says how much.
  const evidence=im.ndvi?readEvidence(tile):null,figures=evidence?.stats((box[0]+box[2])/2,(box[1]+box[3])/2),shade=castOf(tile,box);
  if (!shade) return null;
  const pixels=im.blockAt && evidence?.pixels;
  const gain=shade.some(v=>v!==1) || !figures?.cast || figures.known===false?shade:figures.cast.map(Math.sqrt);
  const step=Math.max(.8,Math.sqrt((box[2]-box[0])*(box[3]-box[1])/420)),c=[0,0,0],strong=new Map();
  let seen=0,all=0,edge=0,redEdge=0,redCore=0;
  for (let z=box[1]+step/2;z<box[3];z+=step) for (let x=box[0]+step/2;x<box[2];x+=step) {
    if (!inside(x,z,ring)) continue;
    all++;
    if (pixels) {
      if (!pixels.at(x,z) || pixels.v>.16) continue;
      c[0]=pixels.r;c[1]=pixels.g;c[2]=pixels.b;
    } else if (im.ndvi?.(x,z)>.16 || !im.color(x,z,c)) continue;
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
    if (d<24 || d<m*.13) continue;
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
  return {...(redSkirt?{redSkirt:true}:{}),...(rim?{rim:true}:{}),share:best?best[3]/seen:0,hue,cool:hue>=2 && hue<=4,colour:best?best.slice(0,3).map(v=>linear(v/best[3]/255)):null,clear:seen>all*.75};
}
