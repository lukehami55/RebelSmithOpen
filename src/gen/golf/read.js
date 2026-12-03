// Read: golf courses. Mapped greens, tees, fairways, bunkers and ranges first; where the map is silent the picture is asked
// for bright sand, for the smooth pale turf of greens and fairways, and for thin paved tracks.
import {overlaps} from '../../data/geography.js';
import {areaOf,boundsOf,centroid,insideShape,lineDistance,ringDistance,shapes} from '../recreation/geometry.js';
import {components} from '../recreation/evidence.js';
import * as clip from '../ground/clip.js';
import {cellShapes} from './outline.js';
import {thinSeams} from './tracks.js';

const STEP=1,HALO=48,LATTICE=256,SPREAD=110;
const lightness=c=>c[0]*.21+c[1]*.72+c[2]*.07;
const quantile=(list,q)=>list.length?list[Math.floor((list.length-1)*q)]:NaN;

/** Turf statistics round one corner of the tile lattice, so thresholds run on smoothly from tile to tile. */
function cornerTone(tile,course,x,z) {
  const lum=[],veg=[],c=[0,0,0];
  for (let b=-SPREAD;b<=SPREAD;b+=5) for (let a=-SPREAD;a<=SPREAD;a+=5) {
    if (!course.some(p=>inBox(p.box,x+a,z+b) && insideShape(x+a,z+b,p))) continue;
    const v=tile.imagery.ndvi(x+a,z+b);
    if (v==null || !tile.imagery.color(x+a,z+b,c)) continue;
    lum.push(lightness(c));veg.push(v);
  }
  if (lum.length<60) return null;
  lum.sort((p,q)=>p-q);veg.sort((p,q)=>p-q);
  return {turf:quantile(lum,.5),high:quantile(lum,.8),veg:quantile(veg,.6),bare:quantile(veg,.06)};
}
const inBox=(b,x,z,m=0)=>x>b[0]-m && x<b[2]+m && z>b[1]-m && z<b[3]+m;

function tones(tile,course) {
  const [w,n,e,s]=tile.bounds,list=[cornerTone(tile,course,w,n),cornerTone(tile,course,e,n),cornerTone(tile,course,w,s),cornerTone(tile,course,e,s)],any=list.find(Boolean);
  if (!any) return null;
  const q=list.map(t=>t ?? any),keys=Object.keys(any);
  return (x,z)=>{
    const u=Math.max(0,Math.min(1,(x-w)/LATTICE)),v=Math.max(0,Math.min(1,(z-n)/LATTICE)),out={};
    for (const k of keys) out[k]=(q[0][k]*(1-u)+q[1][k]*u)*(1-v)+(q[2][k]*(1-u)+q[3][k]*u)*v;
    return out;
  };
}

/** -> {courses, greens, tees, fairways, bunkers, ranges, paths, water} shapes with {outer,holes,box,id,seen}. */
export function readGolf(tile,join) {
  const all=join(tile.vectors.golf),pick=kind=>all.filter(p=>p.kind===kind && areaOf(p)>8),near=p=>overlaps(p.box,tile.padded);
  const out={courses:pick('golf_course'),greens:pick('green'),tees:pick('tee'),fairways:pick('fairway'),bunkers:pick('bunker').filter(p=>areaOf(p)<6000),ranges:pick('driving_range'),roughs:pick('rough'),
    water:all.filter(p=>/water_hazard/.test(p.kind)),tracks:[]};
  if (!out.courses.length && !out.greens.length && !out.ranges.length && !out.fairways.length) return null;
  const here=out.courses.filter(near);
  if (tile.imagery && here.length) look(tile,here,out);
  return out;
}

function look(tile,course,out) {
  const at=tones(tile,course);
  if (!at) return;
  const v=tile.vectors,[w,n,e,s]=tile.bounds.map((q,i)=>i<2?q-HALO:q+HALO),cols=Math.round((e-w)/STEP),rows=Math.round((s-n)/STEP),c=[0,0,0];
  const solid=[...v.nearBuildings,...v.parking,...v.water,...v.pitches,...v.pools,...v.playgrounds,...out.water].filter(p=>overlaps(p.box,[w,n,e,s]));
  const ways=[...v.roads,...v.paths].filter(p=>overlaps(p.box,[w,n,e,s],4)),mappedTrack=ways.filter(p=>!p.bridge);
  const lum=new Float32Array(cols*rows).fill(NaN),veg=new Float32Array(cols*rows),grey=new Float32Array(cols*rows),open=new Uint8Array(cols*rows),warm=new Float32Array(cols*rows);
  for (let j=0;j<rows;j++) for (let i=0;i<cols;i++) {
    const x=w+(i+.5)*STEP,z=n+(j+.5)*STEP,o=j*cols+i;
    if (!course.some(p=>inBox(p.box,x,z) && insideShape(x,z,p))) continue;
    const a=tile.imagery.ndvi(x,z);
    if (a==null || !tile.imagery.color(x,z,c)) continue;
    const max=Math.max(...c),min=Math.min(...c);
    lum[o]=lightness(c);veg[o]=a;grey[o]=(max-min)/(max+1);warm[o]=c[0]-c[2];
    open[o]=solid.some(p=>inBox(p.box,x,z,1) && insideShape(x,z,p))?0:1;
  }
  const origin=[w,n],field={cols,rows,step:STEP,origin};
  const shape=(cells,r)=>cellShapes(cells,field,r);
  findSand();
  findTurf();
  findTracks();

  // Sand: much brighter than the turf round it, no leaf, warm, with a crisp edge.
  function findSand() {
    const mask=new Uint8Array(cols*rows);
    for (let o=0;o<mask.length;o++) {
      if (!open[o]) continue;
      const x=w+(o%cols+.5)*STEP,z=n+(Math.floor(o/cols)+.5)*STEP,t=at(x,z);
      if (lum[o]>Math.max(128,t.turf+29) && veg[o]<t.bare+(t.veg-t.bare)*.55 && warm[o]>2) mask[o]=1;
    }
    for (const k of components(mask,cols,rows,STEP,{min:12,diagonal:false,origin})) {
      if (k.area<14 || k.area>2600 || k.fill<.3 || k.short<2.6) continue;
      const x=k.u,z=k.v;
      if (out.bunkers.some(p=>inBox(p.box,x,z,6) && ringDistance(x,z,p.outer)<8+Math.sqrt(k.area)*.4)) continue;
      // A crisp rim: two metres out it is already grass.
      const set=new Set(k.cells);
      let rim=0,crisp=0,leaf=0,own=0,around=0,drab=0;
      for (const o of k.cells) for (const [a,b] of [[2,0],[-2,0],[0,2],[0,-2]]) {
        const i=o%cols+a,j=Math.floor(o/cols)+b,q=j*cols+i;
        if (i<0 || j<0 || i>=cols || j>=rows || set.has(q) || Number.isNaN(lum[q])) continue;
        rim++;own+=lum[o];around+=lum[q];
        if (lum[o]-lum[q]>15) crisp++;
        if (veg[q]>veg[o]+.06) leaf++;
      }
      for (const o of k.cells) drab+=grey[o];
      // Parched turf is tan and fades out; sand is pale and stops.
      const gain=(own-around)/Math.max(1,rim),sharp=crisp/Math.max(1,rim),pale=k.cells.reduce((q,o)=>q+lum[o],0)/k.cells.length>195;
      if (rim<8 || leaf<rim*.55 || drab/k.cells.length>.32 || !(sharp>.78 && gain>33 || pale && sharp>.72 && gain>24)) continue;
      // A beach is not a bunker.
      if ([...v.water,...out.water].some(p=>inBox(p.box,x,z,12) && (insideShape(x,z,p) || ringDistance(x,z,p.outer)<Math.sqrt(k.area)*.5+3))) continue;
      // Path and road crossings are bright too.
      if (mappedTrack.some(p=>inBox(p.box,x,z,6) && lineDistance(x,z,p.points)<4)) continue;
      const g=shape(k.cells,.9)[0];
      if (!g || areaOf(g)<12) continue;
      const girth=g.outer.reduce((l,p,i)=>{const r=g.outer[(i+1)%g.outer.length];return l+Math.hypot(r[0]-p[0],r[1]-p[1]);},0);
      if (areaOf(g)/girth<.75) continue;
      out.bunkers.push({id:`sand ${Math.round(x)},${Math.round(z)}`,kind:'bunker',outer:g.outer,holes:[],box:boundsOf(g.outer),seen:true});
    }
  }

  // Close-mown turf is smooth and paler than the rough. Greens are the smoothest and palest of it.
  function findTurf() {
    // Only where the map has nothing near: decided by distance, so neighbouring tiles decide alike.
    const greens=out.greens.slice(),fairways=out.fairways.slice(),around=(list,x,z,m)=>list.some(p=>inBox(p.box,x,z,m) && ringDistance(x,z,p.outer)<m);
    const coarse=new Map(),mapped=(x,z)=>{const k=`${Math.floor(x/16)},${Math.floor(z/16)}`;if (!coarse.has(k)) {const a=Math.floor(x/16)*16+8,b=Math.floor(z/16)*16+8;coarse.set(k,around(fairways,a,b,80) || greens.length && around(greens,a,b,55));}return coarse.get(k);};
    const rough=new Float32Array(cols*rows).fill(9),R=2;
    for (let j=R;j<rows-R;j++) for (let i=R;i<cols-R;i++) {
      const o=j*cols+i;
      if (!open[o]) continue;
      let m=0,q=0,t=0;
      for (let b=-R;b<=R;b++) for (let a=-R;a<=R;a++) {const l=lum[o+b*cols+a];if (l===l) {m+=l;q+=l*l;t++;}}
      if (t>12) rough[o]=Math.sqrt(Math.max(0,q/t-(m/t)**2))/Math.max(40,m/t);
    }
    const fair=new Uint8Array(cols*rows),green=new Uint8Array(cols*rows);
    for (let o=0;o<fair.length;o++) {
      if (!open[o] || rough[o]>.07) continue;
      const t=at(w+(o%cols+.5)*STEP,n+(Math.floor(o/cols)+.5)*STEP);
      if (veg[o]<t.bare+(t.veg-t.bare)*.55) continue;
      if (lum[o]>t.turf+3 && !mapped(w+(o%cols+.5)*STEP,n+(Math.floor(o/cols)+.5)*STEP)) fair[o]=1;
      if (lum[o]>t.high+7 && rough[o]<.042 && veg[o]>t.veg*.8) green[o]=1;
    }
    for (const k of components(close(green,1),cols,rows,STEP,{min:150,diagonal:false,origin})) {
      if (k.area<190 || k.area>1300 || k.fill<.6 || k.long>k.short*2.1) continue;
      // Sand beside it is what separates a green from a pale patch of fairway.
      const r=Math.max(k.long,k.short)/2+14,guard=out.bunkers.some(p=>{const [a,b]=centroid(p.outer);return Math.hypot(a-k.u,b-k.v)<r+8;});
      if (!guard || around(greens,k.u,k.v,110) || around(fairways,k.u,k.v,50)) continue;
      const g=shape(k.cells,2.4)[0];
      if (g) out.greens.push({id:`turf ${Math.round(k.u)},${Math.round(k.v)}`,kind:'green',outer:g.outer,holes:[],box:boundsOf(g.outer),seen:true});
    }
    for (const k of components(open2(fair,2),cols,rows,STEP,{min:900,diagonal:false,origin})) {
      if (k.area<2400 || k.short<18) continue;
      for (const g of shape(k.cells,4.5)) if (areaOf(g)>900) out.fairways.push({id:`mown ${Math.round(k.u)},${Math.round(k.v)}`,kind:'fairway',outer:g.outer,holes:g.holes.filter(h=>areaOf({outer:h,holes:[]})>60),box:boundsOf(g.outer),seen:true});
    }
  }
  function findTracks() {
    const low=new Uint8Array(cols*rows);
    for (let o=0;o<low.length;o++) {
      if (!open[o]) continue;
      const t=at(w+(o%cols+.5)*STEP,n+(Math.floor(o/cols)+.5)*STEP);
      if (veg[o]<t.bare+(t.veg-t.bare)*.62 && grey[o]<.26 && lum[o]>t.turf-18) low[o]=1;
    }
    const sand=out.bunkers.map(p=>({...p,outer:p.outer}));
    for (const line of thinSeams({cols,rows,veg,lum,low:o=>low[o]===1,least:34})) {
      const points=line.map(([i,j])=>[w+i*STEP,n+j*STEP]);
      let known=0,total=0;
      for (let k=0;k<points.length;k++) {
        const [x,z]=points[k];
        total++;
        if (ways.some(p=>inBox(p.box,x,z,5) && lineDistance(x,z,p.points)<4.5) || sand.some(p=>inBox(p.box,x,z,4) && ringDistance(x,z,p.outer)<3.5)) known++;
      }
      if (known>total*.34) continue;
      const ribbon=shapes(clip.corridor(points,1.2,{cap:'round'}))[0];
      if (ribbon) out.tracks.push({id:`track ${Math.round(points[0][0])},${Math.round(points[0][1])}`,kind:'track',outer:ribbon.outer,holes:ribbon.holes.filter(h=>areaOf({outer:h,holes:[]})>20),points,box:boundsOf(ribbon.outer),seen:true});
    }
  }
  function spread(mask,r,value) {
    const out=mask.slice();
    for (let j=0;j<rows;j++) for (let i=0;i<cols;i++) if (mask[j*cols+i]===value) for (let b=-r;b<=r;b++) for (let a=-r;a<=r;a++) {
      const x=i+a,y=j+b;
      if (x>=0 && y>=0 && x<cols && y<rows) out[y*cols+x]=value;
    }
    return out;
  }
  function close(mask,r) {return spread(spread(mask,r,1),r,0);}
  function open2(mask,r) {return spread(spread(mask,r,0),r,1);}
}
