// Squares, malls and forecourts: paved ground for people. The reader of unmapped paving (hard.js) finds it but takes most of it for asphalt, with
// the mapped walks as pale strips through it. On the grounds of a campus, a hospital, a park or a public building, and on every mapped plaza,
// the ground itself says what it is: pale like the walks about it rather than dark like the streets, red like brick, and not where cars come.
// What is for people is poured with the walks, as one floor; brick and pavers are floors of their own. Walks tagged as laid stones are read
// the same way. All of it from what lies within 60 m, on a lattice fixed to the world, so tiles agree.
import {overlaps} from '../../data/geography.js';
import {lengthOf,pointAt,samples,slice} from '../../core/line.js';
import {groundToneOf} from '../../world/evidence-ground.js';
import * as clip from './clip.js';
import {isMinor} from '../roads/network.js';
import {groundsOf} from './tended.js';
import {contour,regionOfMask} from './contour.js';
import {boxSum} from './hard-read.js';
import {metres} from './pixels.js';
import {createGrid,distanceTo,fillPolygon,fillRegion} from './raster.js';

const STEP=2,CARS=22,HIDDEN=10,NEAR=60,STRETCH=40,WIDE=26,AROUND=26,SCRAP=30;
const PUBLIC=/^(university|college|hospital|townhall|town_hall|city_hall|courthouse|library|museum|theatre|theater|arts_centre|civic|government|public|capitol)$/;
const LAID=/brick|sett|paving_stones|pavers|cobble/,RED={red:.052,warm:.15},SURE={red:.075,warm:.17};

/** What the picture says of a metre of paving, against the paving and turf of its neighbourhood: false in shade and on green. */
export function reader(tile) {
  const px=metres(tile.imagery,tile.padded),tone=tile.groundTone ?? groundToneOf(tile.imagery),f={},q={light:0,warm:0,red:0};
  let fx=NaN,fz=NaN;
  return (x,z)=>{
    const o=Math.floor(z-px.n)*px.cols+Math.floor(x-px.w);
    if (x<px.w || z<px.n || x>=px.w+px.cols || z>=px.n+px.rows || !px.known[o]) return null;
    const r=px.r[o],g=px.g[o],b=px.b[o],top=Math.max(40,r,g,b),u=Math.floor(x/8)*8+4,v=Math.floor(z/8)*8+4;
    if (u!==fx || v!==fz) {tone(u,v,f);fx=u;fz=v;}
    q.light=(r*.3+g*.59+b*.11)/f.pave;q.warm=(r-b)/top;q.red=(r-g)/top+f.cast;
    return q.light<.62 || (px.v[o]-f.paved)/Math.max(.16,f.turf-f.paved)>.5?null:q;
  };
}
const mid=list=>list.sort((a,b)=>a-b)[list.length>>1];

/**
 * What stones the paving mapped as laid is of, by place: true for red brick. A campus or a downtown has one; the picture shows it here and there
 * between the trees, so everything seen within 50 m speaks together.
 */
function brickField(tile,read) {
  const lines=(tile.walkPlan?.lines ?? []).filter(l=>l.kind==='walk' && !l.crossing && LAID.test(l.path.surface ?? '') && overlaps(l.path.box,tile.padded)),plazas=(tile.vectors.paved ?? []).filter(p=>p.kind==='plaza' && LAID.test(p.surface ?? '') && overlaps(p.box,tile.padded));
  if (!lines.length && !plazas.length) return null;
  const g=createGrid(tile.padded,STEP,Uint8Array),{cols:C,rows:R,bounds:[w,n]}=g,red=new Float32Array(C*R),lit=new Float32Array(C*R);
  for (const l of lines) fillRegion(g,clip.corridor(l.points,Math.max(1,l.half)),1);
  for (const p of plazas) fillPolygon(g,[p.outer,...(p.holes ?? [])],1);
  for (let o=0;o<g.data.length;o++) if (g.data[o]) {const q=read(w+(o%C+.5)*STEP,n+(Math.floor(o/C)+.5)*STEP);if (q) {lit[o]=1;if (q.red>RED.red && q.warm>RED.warm) red[o]=1;}}
  const a=boxSum(red,C,R,25),b=boxSum(lit,C,R,25);
  // Where nothing is seen it is brick: most of what is mapped as paving stones in this country is.
  return (x,z)=>{const o=Math.max(0,Math.min(R-1,Math.floor((z-n)/STEP)))*C+Math.max(0,Math.min(C-1,Math.floor((x-w)/STEP)));return b[o]<6 || a[o]>b[o]*.36;};
}
/** 'brick', 'pavers' or null (poured) for a stretch of walk: surface as mapped; colours {red,warm} as seen or null; whether laid stones are brick here. */
export function walkMake(surface,seen,brick=true) {
  if (/concrete/.test(surface ?? '')) return null;
  if (/brick/.test(surface ?? '')) return 'brick';
  if (LAID.test(surface ?? '')) return brick?'brick':'pavers';
  return seen && seen.red>SURE.red && seen.warm>SURE.warm?'brick':null;
}
/** Regions of walk that are laid, not poured: {brick,pavers}. */
function laidWalks(tile,read,bricked) {
  const out={brick:[],pavers:[]};
  for (const l of tile.walkPlan?.lines ?? []) {
    if (l.kind!=='walk' || l.crossing || !overlaps(l.path.box,tile.padded)) continue;
    const length=lengthOf(l.points),n=Math.max(1,Math.round(length/STRETCH)),laid=LAID.test(l.path.surface ?? '');
    for (let i=0;i<n;i++) {
      const part=n>1?slice(l.points,length*i/n,length*(i+1)/n):l.points,m=pointAt(part,lengthOf(part)/2),red=[],warm=[];
      let asked=0;
      if (!laid) for (const p of samples(part,1)) for (const d of [-.4,0,.4]) {const q=read(p.x-p.dz*d,p.z+p.dx*d);asked++;if (q) {red.push(q.red);warm.push(q.warm);}}
      const make=walkMake(l.path.surface,red.length>=Math.max(14,asked*.25)?{red:mid(red),warm:mid(warm)}:null,bricked?.(m.x,m.z));
      if (make) out[make].push(clip.corridor(part,l.half+.95,{cap:'round'}));
    }
  }
  return out;
}

/**
 * hard: {asphalt,concrete,all} as read (hard.js), changed in place. walk: the walks' region. cars: regions a car drives on, kerbs aside
 * (lots, drives). streets: the streets. -> {walk, laid:[{finish,region}]}; laid lies within walk.
 */
export function footPaving(tile,{hard,walk,cars=[],streets=[]}) {
  const {vectors:v,padded,imagery}=tile;
  if (!imagery) return {walk,laid:[]};
  const read=reader(tile),bricked=brickField(tile,read),walks=laidWalks(tile,read,bricked),floors={brick:[],pavers:[]};
  let whole=walk;
  const open=hard && clip.joined(hard.asphalt ?? [],hard.concrete ?? []),place=open?.length?placesOf(v,padded):null;
  if (place) {
    const {cols:C,rows:R,bounds:[w,n]}=place,size=C*R,fill=list=>{const g=createGrid(padded,STEP,Uint8Array);for (const r of list) if (r?.length) fillRegion(g,r,1);return g;};
    const area=fill([open]),road=fill(streets),foot=fill([walk]),drive=fill(cars),sums=()=>new Float32Array(size),lit=sums(),L=sums(),W=sums(),D=sums(),rl=sums(),rn=sums(),wl=sums(),wn=sums();
    for (let r=0,o=0;r<R;r++) for (let c=0;c<C;c++,o++) {
      const kind=area.data[o]?1:road.data[o]?2:foot.data[o]?3:0;
      if (!kind) continue;
      for (const [a,b] of [[.5,.5],[1.5,1.5]]) {
        const q=read(w+c*STEP+a,n+r*STEP+b);
        if (!q) continue;
        if (kind===1) {lit[o]++;L[o]+=q.light;W[o]+=q.warm;D[o]+=q.red;}
        else if (kind===2) {rn[o]++;rl[o]+=q.light;} else {wn[o]++;wl[o]+=q.light;}
      }
    }
    const [n4,l4,w4,d4]=[lit,L,W,D].map(a=>boxSum(a,C,R,3)),[RN,RL,WN,WL]=[rn,rl,wn,wl].map(a=>boxSum(a,C,R,WIDE));
    // Where cars come from a lot or a drive, over open paving.
    const near=reach(area.data,drive.data,C,R,Math.round(CARS/STEP)),close=reach(area.data,drive.data,C,R,Math.round(HIDDEN/STEP)),make=new Uint8Array(size);
    for (let o=0;o<size;o++) {
      if (!area.data[o] || !place.data[o]) continue;
      const kind=place.data[o],here=bricked && (kind===3 || kind===1)?bricked(w+(o%C+.5)*STEP,n+(Math.floor(o/C)+.5)*STEP):false,seen=n4[o]>3,light=l4[o]/n4[o],red=seen && d4[o]/n4[o]>RED.red && w4[o]/n4[o]>RED.warm;
      const dark=RN[o]>30?RL[o]/RN[o]:.85,pale=WN[o]>30?WL[o]/WN[o]:dark*1.25,between=dark+Math.max(.05,pale-dark)*.42;
      if (kind===3) make[o]=here?1:2;
      else if (red) make[o]=1;
      else if (kind===2) make[o]=3;
      // Among brick walks the floor in the shade of the halls is brick as well.
      // Darker than the streets, and no car comes there: a lawn or a bed in the shade of the hall.
      else if (!near[o] && seen && light<dark*.96 && !here) make[o]=5;
      else if (seen?!near[o] && light>between:!close[o]) make[o]=here && !(seen && light>pale*.97)?1:3;
      else if (near[o] && seen && light>between+.02) make[o]=4;
    }
    const maskOf=k=>{const m=new Uint8Array(size);let any=false;for (let o=0;o<size;o++) if (make[o]===k) {m[o]=1;any=true;}return any?clip.offset(regionOfMask(contour(m,C,R,w,n,STEP)),1.1):[];};
    let left=open;
    const beds=maskOf(5);
    if (beds.length) left=clip.dropSmall(clip.open(clip.subtract(left,beds),.8),12);
    const take=k=>{const m=maskOf(k),got=m.length?clip.dropSmall(clip.intersect(left,m),1):[];if (got.length) left=clip.subtract(left,got);return got;};
    const brick=take(1),patch=clip.dropSmall(clip.open(brick,1.5),40),stray=clip.subtract(brick,patch);
    floors.brick.push(patch);floors.pavers.push(take(2));
    let floor=clip.union(take(3),stray);
    const slab=take(4);
    // What is left over in crumbs, and in strips along the edge of a walk drawn a little narrow, goes with the floor it lies in.
    const strips=clip.subtract(left,clip.open(left,1.4)),crumbs=clip.toPolygons(clip.subtract(left,strips)).filter(p=>Math.abs(clip.areaOf([p.outer]))<SCRAP).concat(clip.toPolygons(strips)).filter(p=> !p.outer.some(q=>driven(drive,q.X/clip.SCALE,q.Y/clip.SCALE)) && placed(place,p.outer));
    if (crumbs.length) {const c=clip.polygonRegion(crumbs.map(p=>({outer:clip.fromRing(p.outer),holes:p.holes.map(clip.fromRing)})));floor=clip.union(floor,c);left=clip.subtract(left,c);}
    const feet=clip.joined(floor,...floors.brick,...floors.pavers);
    if (feet.length || slab.length || beds.length) {
      // Walks and floor meet without a crack between them.
      if (feet.length) {const seam=clip.intersect(clip.offset(feet,.12),clip.offset(walk,.12));whole=clip.dropSmall(clip.clean(clip.union(walk,feet,clip.subtract(seam,...cars,...streets,left)),.01),.3);}
      hard.concrete=clip.union(clip.intersect(hard.concrete ?? [],left),slab);
      hard.asphalt=clip.subtract(clip.intersect(hard.asphalt ?? [],left),slab);
      hard.all=clip.joined(hard.asphalt,hard.concrete,hard.gravel ?? [],hard.dirt ?? []);
      // The seam and the cleaned outline reach a finger's breadth over what lies beside: two sheets, each with corners of its own.
      if (feet.length) whole=clip.subtract(whole,hard.all,...cars,...streets);
    }
  }
  const laid=[];
  let used=[];
  for (const finish of ['brick','pavers']) {
    const parts=[...walks[finish],...floors[finish]].filter(r=>r.length);
    if (!parts.length) continue;
    const region=clip.dropSmall(clip.subtract(clip.intersect(whole,clip.fillet(clip.union(...parts),2.7)),used),.4);
    if (region.length) {laid.push({finish:finish==='pavers'?'pavers-grey':finish,region});used=clip.union(used,region);}
  }
  return {walk:whole,laid};
}
const cellOf=(g,x,z)=>{const c=Math.floor((x-g.bounds[0])/g.step),r=Math.floor((z-g.bounds[1])/g.step);return c<0 || r<0 || c>=g.cols || r>=g.rows?-1:r*g.cols+c;};
const driven=(g,x,z)=>[[0,0],[STEP,0],[-STEP,0],[0,STEP],[0,-STEP]].some(([a,b])=>g.data[cellOf(g,x+a,z+b)]);
const placed=(g,ring)=>ring.some(q=>g.data[cellOf(g,q.X/clip.SCALE,q.Y/clip.SCALE)]);

/** Service ways on kept grounds that are poured like the walks about them, not rolled like the streets: regions. Stretch by stretch, as walks are. */
export function paleWays(tile) {
  const ways=(tile.network?.edges ?? []).filter(e=>isMinor(e) && !e.bridge && !/parking_aisle|driveway/.test(e.service ?? '') && overlaps(e.box,tile.bounds,8));
  if (!ways.length || !tile.imagery) return [];
  const on=groundsOf(tile.vectors),read=reader(tile),out=[],seen=new Map();
  const light=(points,half,key=points)=>{
    if (seen.has(key)) return seen.get(key);
    const v=[];let n=0;
    for (const p of samples(points,1.5)) for (const d of [-.5,0,.5]) {const q=read(p.x-p.dz*d*half,p.z+p.dx*d*half);n++;if (q) v.push(q.light);}
    const m=v.length>n*.35?mid(v):null;seen.set(key,m);return m;
  };
  const about=(list,x,z)=>{const v=[];for (const {part,half} of list) {const m=part[part.length>>1];if (Math.hypot(m[0]-x,m[1]-z)<NEAR) {const q=light(part,half);if (q!==null) v.push(q);}}return v.length?mid(v):null;};
  const parts=(points,half)=>{const l=lengthOf(points),n=Math.max(1,Math.round(l/STRETCH));return Array.from({length:n},(_,i)=>({part:n>1?slice(points,l*i/n,l*(i+1)/n):points,half}));};
  let walks,streets;
  for (const e of ways) for (const {part,half} of parts(e.points,e.half)) {
    const {x,z}=pointAt(part,lengthOf(part)/2);
    if (/asphalt/.test(e.surface ?? '') || !on(x,z)) continue;
    const own=light(part,half);
    if (own===null) continue;
    walks ??= (tile.walkPlan?.lines ?? []).filter(l=>l.whole).map(l=>({part:l.points,half:l.half}));
    streets ??= tile.network.edges.filter(s=>!isMinor(s) && !s.bridge).flatMap(s=>parts(s.points,s.half));
    const w=about(walks,x,z),s=about(streets,x,z);
    if (w!==null && own>w*.95 && own>(s ?? .95)+.12) out.push(clip.corridor(part,half+1.2,{cap:'round'}));
  }
  const lots=(tile.vectors.parking ?? []).filter(p=>overlaps(p.box,tile.padded));
  return out.length?[lots.length?clip.subtract(clip.union(...out),clip.polygonRegion(lots)):clip.union(...out)]:out;
}

/** 1 on ground whose paving may be for people, 2 on a mapped plaza, 3 on one of laid stones; null where there is none. */
function placesOf(v,padded) {
  const g=createGrid(padded,STEP,Uint8Array),fill=(list,value)=>{for (const p of list) if (p.outer && overlaps(p.box,padded)) fillPolygon(g,[p.outer,...(p.holes ?? [])],value);};
  const seeds=createGrid(padded,STEP,Uint8Array),mark=list=>{for (const p of list) if (p.outer && overlaps(p.box,padded)) fillPolygon(seeds,[p.outer],1);};
  mark((v.nearBuildings ?? []).filter(b=>PUBLIC.test(b.kind)));
  for (const p of v.paths ?? []) if (p.cls==='pedestrian' && p.points.length>1 && overlaps(p.box,padded)) fillRegion(seeds,clip.corridor(p.points,3),1);
  if (seeds.data.includes(1)) {const off=distanceTo(seeds,1).data;for (let o=0;o<off.length;o++) if (off[o]<AROUND) g.data[o]=1;}
  fill((v.zones ?? []).filter(p=>/^(education|medical|religious)$/.test(p.subtype)),1);
  fill((v.land ?? []).filter(p=>p.kind==='park'),1);
  for (const p of v.paved ?? []) if (p.kind==='plaza') fill([p],LAID.test(p.surface ?? '')?3:/asphalt|gravel|dirt|grass/.test(p.surface ?? '')?0:2);
  return g.data.some(Boolean)?g:null;
}
/** Cells of `area` a car reaches from `from` within `steps` cells, without leaving it. */
export function reach(area,from,C,R,steps) {
  const out=new Uint8Array(C*R);
  let edge=[];
  for (let r=1;r<R-1;r++) for (let c=1;c<C-1;c++) {const o=r*C+c;if (area[o] && (from[o-1] || from[o+1] || from[o-C] || from[o+C])) {out[o]=1;edge.push(o);}}
  for (let s=1;s<steps && edge.length;s++) {
    const next=[];
    for (const o of edge) {const c=o%C;if (c<1 || c>C-2 || o<C || o>=C*(R-1)) continue;for (const q of [o-1,o+1,o-C,o+C]) if (area[q] && !out[q]) {out[q]=1;next.push(q);}}
    edge=next;
  }
  return out;
}
