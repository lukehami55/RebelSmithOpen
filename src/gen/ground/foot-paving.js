// Squares, malls and forecourts: paved ground for people. The reader of unmapped paving (hard.js) finds it but takes most of it for asphalt, with
// the mapped walks as pale strips through it. On the grounds of a campus, a hospital, a park or a public building, and on every mapped plaza,
// the ground itself says what it is: pale like the walks about it rather than dark like the streets, red like brick, and not where cars come.
// What is for people is poured with the walks, as one floor; brick and pavers are floors of their own. Walks tagged as laid stones are read
// the same way. All of it from what lies within 60 m, on a lattice fixed to the world, so tiles agree.
import {overlaps} from '../../data/geography.js';
import {lengthOf,pointAt,project,samples,slice} from '../../core/line.js';
import {groundToneOf} from '../../world/evidence-ground.js';
import * as clip from './clip.js';
import {isMinor} from '../roads/network.js';
import {roadFinish} from '../roads/surface.js';
import {groundsOf} from './tended.js';
import {contour,regionOfMask} from './contour.js';
import {boxSum} from './hard-read.js';
import {metres} from './pixels.js';
import {createGrid,distanceTo,fillPolygon,fillRegion} from './raster.js';

const STEP=2,CARS=22,HIDDEN=10,NEAR=60,STRETCH=40,WIDE=26,AROUND=26,SCRAP=30,EDGE=6,LOOK=34,ABOUT=50,AWAY=20,LEAD=90,TAGGED=30,WALKS=4;
const PUBLIC=/^(university|college|hospital|townhall|town_hall|city_hall|courthouse|library|museum|theatre|theater|arts_centre|civic|government|public|capitol)$/;
const LAID=/brick|sett|paving_stones|pavers|cobble/,RED={red:.052,warm:.15},SURE={red:.075,warm:.17},TAN=2.7;

/** What the picture says of a metre of paving, against the paving and turf of its neighbourhood: false in shade and on green. */
export function reader(tile) {
  const px=metres(tile.imagery,tile.padded),tone=tile.groundTone ?? groundToneOf(tile.imagery),q={light:0,warm:0,red:0},far=Math.ceil(px.cols/8)+2,tones=new Array(far*(Math.ceil(px.rows/8)+2)),u0=Math.floor(px.w/8),v0=Math.floor(px.n/8);
  return (x,z)=>{
    const o=Math.floor(z-px.n)*px.cols+Math.floor(x-px.w);
    if (x<px.w || z<px.n || x>=px.w+px.cols || z>=px.n+px.rows || !px.known[o]) return null;
    const r=px.r[o],g=px.g[o],b=px.b[o],top=Math.max(40,r,g,b),u=Math.floor(x/8),v=Math.floor(z/8),f=tones[(v-v0)*far+u-u0]??=tone(u*8+4,v*8+4,{});
    q.light=(r*.3+g*.59+b*.11)/f.pave;q.warm=(r-b)/top;q.red=(r-g)/top+f.cast;
    return q.light<.62 || (px.v[o]-f.paved)/Math.max(.16,f.turf-f.paved)>.5?null:q;
  };
}
const mid=list=>list.sort((a,b)=>a-b)[list.length>>1];

/**
 * What stones the paving mapped as laid is of, by place: true for red brick. A campus or a downtown has one; the picture shows it here and there
 * between the trees, so everything seen within 50 m speaks together. by: how many cells (4 square metres) of it must lie that near for the answer to count.
 */
function brickField(tile,read) {
  const lines=(tile.walkPlan?.lines ?? []).filter(l=>l.kind==='walk' && !l.crossing && LAID.test(l.path.surface ?? '') && overlaps(l.path.box,tile.padded)),plazas=(tile.vectors.paved ?? []).filter(p=>p.kind==='plaza' && LAID.test(p.surface ?? '') && overlaps(p.box,tile.padded));
  if (!lines.length && !plazas.length) return null;
  const g=createGrid(tile.padded,STEP,Uint8Array),{cols:C,rows:R,bounds:[w,n]}=g,red=new Float32Array(C*R),lit=new Float32Array(C*R);
  // A lattice point nearest the line, and one either side: enough to ask the picture.
  const mark=(x,z)=>{const o=cellOf(g,x,z);if (o>=0) g.data[o]=1;};
  for (const l of lines) for (const p of samples(l.points,STEP)) for (const d of [-1,0,1]) mark(p.x-p.dz*d*l.half*.8,p.z+p.dx*d*l.half*.8);
  for (const p of plazas) fillPolygon(g,[p.outer,...(p.holes ?? [])],1);
  for (let o=0;o<g.data.length;o++) if (g.data[o]) {const q=read(w+(o%C+.5)*STEP,n+(Math.floor(o/C)+.5)*STEP);if (q) {lit[o]=1;if (q.red>RED.red && q.warm>RED.warm) red[o]=1;}}
  const a=boxSum(red,C,R,25),b=boxSum(lit,C,R,25),t=boxSum(Float32Array.from(g.data),C,R,25);
  // Where nothing is seen it is brick: most of what is mapped as paving stones in this country is.
  return (x,z,by=0)=>{const o=Math.max(0,Math.min(R-1,Math.floor((z-n)/STEP)))*C+Math.max(0,Math.min(C-1,Math.floor((x-w)/STEP)));return t[o]>=by && (b[o]<6 || a[o]>b[o]*.36);};
}
/** A walk in stretches that are read one by one. */
function stretchesOf(l) {
  const length=lengthOf(l.points),n=Math.max(1,Math.round(length/STRETCH));
  return Array.from({length:n},(_,i)=>{const part=n>1?slice(l.points,length*i/n,length*(i+1)/n):l.points;return {part,at:pointAt(part,lengthOf(part)/2),long:length/n,box:boxOf(part)};});
}
/** The colours of a stretch, {red,warm}, or null where too little of it is seen. */
function coloursOf(s,read) {
  if (s.seen!==undefined) return s.seen;
  const red=[],warm=[];let asked=0;
  for (const p of samples(s.part,2)) for (const d of [-.4,.4]) {const q=read(p.x-p.dz*d,p.z+p.dx*d);asked++;if (q) {red.push(q.red);warm.push(q.warm);}}
  return s.seen=red.length>=Math.max(10,asked*.25)?{red:mid(red),warm:mid(warm)}:null;
}
const told=s=>LAID.test(s ?? '') || /concrete|asphalt/.test(s ?? '');
/**
 * Whether red ground is brick, by place. Fallen leaves, a bed or sand are as red in one picture: it takes the map's word on laid paving within 50 m,
 * or many separate walks that are red together. walks: [{l,parts}]
 */
function brickSure(read,bricked,walks) {
  const known=new Map();let all;
  return (x,z)=>{
    if (bricked?.(x,z,TAGGED)) return true;
    const u=Math.floor(x/8),v=Math.floor(z/8),k=u*1e6+v;
    if (known.has(k)) return known.get(k);
    all ??= walks.filter(w=>!told(w.l.path.surface)).flatMap(w=>w.parts.map(s=>({s,id:w.l.path.id})));
    let seen=0,red=0;const ids=new Set();
    for (const {s,id} of all) {
      if (Math.abs(s.at.x-u*8-4)>ABOUT || Math.abs(s.at.z-v*8-4)>ABOUT) continue;
      const c=coloursOf(s,read);
      if (!c) continue;
      seen+=s.long;
      if (walkMake('',c)) {red+=s.long;ids.add(id);}
    }
    const yes=ids.size>=WALKS && red>LEAD && red>seen*.6;
    known.set(k,yes);return yes;
  };
}
/** 'brick', 'pavers' or null (poured) for a stretch of walk: surface as mapped; colours {red,warm} as seen or null; whether laid stones are brick here. */
export function walkMake(surface,seen,brick=true) {
  if (/concrete/.test(surface ?? '')) return null;
  if (/brick/.test(surface ?? '')) return 'brick';
  if (LAID.test(surface ?? '')) return brick?'brick':'pavers';
  return seen && seen.red>SURE.red && seen.warm>SURE.warm?'brick':null;
}
const mostly=(list,k)=>{let all=0,own=0;for (const s of list) {all+=s.long;if (s.make===k) own+=s.long;}return all>=LEAD && own>all*.6;};
/** Regions of walk that are laid, not poured: {brick,pavers}. walks: [{l,parts}], every walk about in stretches. sure: is red ground brick here? */
function laidWalks(tile,read,bricked,sure,walks,webs) {
  const out={brick:[],pavers:[]},lines={brick:[],pavers:[]},all=[],known=[],grounds=groundsOf(tile.vectors),here=walks.some(({l})=>LAID.test(l.path.surface ?? '')),wide=here?EDGE+ABOUT:EDGE;
  for (const {l,parts:whole} of walks) {
    if (!overlaps(l.path.box,tile.bounds,wide)) continue;
    const surface=l.path.surface ?? '',tag=told(surface),parts=whole.map(p=>{
      const mine=overlaps(p.box,tile.bounds,EDGE);
      // Only what the map says of a walk speaks for others: that is the same for the tile next door.
      if (!mine && !(tag && overlaps(p.box,tile.bounds,wide))) return null;
      const m=p.at,seen=tag?null:coloursOf(p,read);
      let make=walkMake(surface,seen,LAID.test(surface)?bricked?.(m.x,m.z):true);
      if (make && !tag && !sure(m.x,m.z)) make=null;
      // A walk whose make neither the map nor the picture tells is left open. A town's sidewalk is not: it is poured whatever lies round the corner,
      // unless its own picture is as clearly red as brick (make, above).
      const town=(l.path.sidewalk || l.beside) && !/college|medical/.test(grounds(m.x,m.z)?.kind);
      const s={part:p.part,at:m,long:p.long,make,open:!make && !tag && !town && !(seen && seen.red<RED.red*.75),mine};
      if (tag) known.push(s);
      return s;
    });
    all.push({l,length:lengthOf(l.points),n:parts.length,parts});
  }
  for (const {l,length,n,parts} of all) {
    // Stretches of one make are one strip; what lies out in the halo is not laid.
    let from=0,last=null;
    const lay=to=>{
      if (!last || to<=from) return;
      const strip=n>1?slice(l.points,length*from/n,length*to/n):l.points;
      out[last].push(clip.corridor(strip,l.half+.95,{cap:'round'}));lines[last].push({part:strip,half:l.half,box:l.path.box});
    };
    for (let i=0;i<n;i++) {
      const s=parts[i];
      let make=s?.mine?s.make:null;
      // The grounds of one place are laid alike: it goes with the walks about it, where one make clearly leads.
      if (here && s?.mine && s.open) {const about=known.filter(q=>Math.abs(q.at.x-s.at.x)<ABOUT && Math.abs(q.at.z-s.at.z)<ABOUT);make=mostly(about,'brick')?'brick':mostly(about,'pavers')?'pavers':null;}
      if (make!==last) {lay(i);from=i;last=make;}
    }
    lay(n);
  }
  // A corner between two walks laid alike is laid with them.
  for (const make of ['brick','pavers']) for (const web of lines[make].length>1?webs:[]) {
    const [x,z]=middle(web),by=lines[make].filter(l=>x>l.box[0]-6 && x<l.box[2]+6 && z>l.box[1]-6 && z<l.box[3]+6 && (project(l.part,x,z)?.distance ?? Infinity)<l.half+2);
    if (by.length>1) out[make].push(web);
  }
  return out;
}

/**
 * hard: {asphalt,concrete,all} as read (hard.js), changed in place. walk: the walks' region. webs: what their rounded corners add (foot-flares.js). cars: regions a car drives on, kerbs aside
 * (lots, drives). streets: the streets. -> {walk, laid:[{finish,region}]}; laid lies within walk.
 */
export function footPaving(tile,{hard,walk,cars=[],streets=[],webs=[]}) {
  const {vectors:v,padded,imagery}=tile;
  tile.courts=null;
  if (!imagery) return {walk,laid:[]};
  const read=reader(tile),bricked=brickField(tile,read),about=(tile.walkPlan?.lines ?? []).filter(l=>l.kind==='walk' && !l.crossing && overlaps(l.path.box,tile.bounds,EDGE+ABOUT)).map(l=>({l,parts:stretchesOf(l)})),sure=brickSure(read,bricked,about),walks=laidWalks(tile,read,bricked,sure,about,webs),floors={brick:[],pavers:[]};
  let whole=walk;
  const open=hard?clip.joined(hard.asphalt ?? [],hard.concrete ?? []):[],place=open.length || cars[0]?.length?placesOf(v,padded):null;
  if (place) {
    const {cols:C,rows:R,bounds:[w,n]}=place,size=C*R,fill=list=>{const g=createGrid(padded,STEP,Uint8Array);for (const r of list) if (r?.length) fillRegion(g,r,1);return g;};
    const area=fill([open]),road=fill(streets),foot=fill([walk]),drive=fill(cars),lot=fill([cars[0]]),sums=()=>new Float32Array(size),lit=sums(),L=sums(),W=sums(),D=sums(),yn=sums(),yl=sums(),rl=sums(),rn=sums(),wl=sums(),wn=sums();
    // What the tile itself lays asks no further than the widest look about.
    const [bw,bn,be,bs]=tile.bounds,c0=Math.max(0,Math.floor((bw-LOOK-w)/STEP)),c1=Math.min(C,Math.ceil((be+LOOK-w)/STEP)),r0=Math.max(0,Math.floor((bn-LOOK-n)/STEP)),r1=Math.min(R,Math.ceil((bs+LOOK-n)/STEP));
    let any=false;
    for (let r=r0;r<r1;r++) for (let c=c0;c<c1;c++) {
      const o=r*C+c;
      const kind=area.data[o]?1:road.data[o]?2:foot.data[o]?3:lot.data[o] && place.data[o]?4:0;
      if (!kind) continue;
      for (const [a,b] of [[.5,.5],[1.5,1.5]]) {
        const q=read(w+c*STEP+a,n+r*STEP+b);
        if (!q) continue;
        if (kind===1) {lit[o]++;L[o]+=q.light;W[o]+=q.warm;D[o]+=q.red;}
        else if (kind===2) {rn[o]++;rl[o]+=q.light;} else if (kind===4) {yn[o]++;yl[o]+=q.light;any=true;} else {wn[o]++;wl[o]+=q.light;}
      }
    }
    const [n4,l4,w4,d4]=[lit,L,W,D].map(a=>boxSum(a,C,R,3)),[RN,RL,WN,WL]=[rn,rl,wn,wl].map(a=>boxSum(a,C,R,WIDE));
    // Where cars come from a lot or a drive, over open paving.
    const near=reach(area.data,drive.data,C,R,Math.round(CARS/STEP)),close=reach(area.data,drive.data,C,R,Math.round(HIDDEN/STEP)),make=new Uint8Array(size);
    if (any) {
      // Which of the lots' ground is as pale as the walks: whoever finishes the lots asks (lots/finish.js).
      const n5=boxSum(yn,C,R,2),l5=boxSum(yl,C,R,2),pale=new Uint8Array(size);
      for (let o=0;o<size;o++) if (yn[o] && n5[o]>3) {
        const dark=RN[o]>30?RL[o]/RN[o]:.85,walks=WN[o]>30?WL[o]/WN[o]:dark*1.25;
        if (l5[o]/n5[o]>dark+Math.max(.05,walks-dark)*.42+.02) pale[o]=1;
      }
      tile.courts={grid:place,yard:lot.data,seen:yn,pale};
    }
    // What the tile lays itself, and a little over; in the halo beyond it the paving stays as read.
    const [i0,i1]=[bw-w-AWAY,be-w+AWAY].map(v=>v/STEP),[j0,j1]=[bn-n-AWAY,bs-n+AWAY].map(v=>v/STEP);
    for (let o=0;o<size;o++) {
      if (!area.data[o] || !place.data[o] || o%C<i0 || o%C>=i1 || o<j0*C || o>=j1*C) continue;
      const kind=place.data[o],x=w+(o%C+.5)*STEP,z=n+(Math.floor(o/C)+.5)*STEP,here=bricked && (kind===3 || kind===1)?bricked(x,z,kind===1?TAGGED:0):false,seen=n4[o]>3,light=l4[o]/n4[o],rose=d4[o]/n4[o],red=seen && rose>RED.red && w4[o]/n4[o]>RED.warm && w4[o]/n4[o]<rose*TAN && sure(x,z);
      // (Tan stone and sand are as warm, but yellow: far warmer than they are red.)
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
    const maskOf=k=>{const c0=Math.max(0,Math.floor(i0)-3),r0=Math.max(0,Math.floor(j0)-3),K=Math.min(C,Math.ceil(i1)+3)-c0,H=Math.min(R,Math.ceil(j1)+3)-r0,m=new Uint8Array(K*H);let any=false;
      for (let r=0;r<H;r++) for (let c=0;c<K;c++) if (make[(r+r0)*C+c+c0]===k) {m[r*K+c]=1;any=true;}
      return any?clip.offset(regionOfMask(contour(m,K,H,w+c0*STEP,n+r0*STEP,STEP)),1.1):[];};
    // Paving out in the halo is left as it was read, and not cut at all.
    const all=clip.rectRegion([bw-AWAY-1,bn-AWAY-1,be+AWAY+1,bs+AWAY+1]),rest=clip.subtract(open,all);
    let left=clip.intersect(open,all);
    const beds=maskOf(5);
    if (beds.length) left=clip.dropSmall(clip.open(clip.subtract(left,beds),.8),12);
    const take=k=>{const m=maskOf(k),got=m.length?clip.dropSmall(clip.intersect(left,m),1):[];if (got.length) left=clip.subtract(left,got);return got;};
    // A small red patch is fallen leaves, a bed or sand in the picture, on a brick campus as well.
    const brick=take(1),patch=clip.dropSmall(clip.open(brick,1.5),40),stray=clip.subtract(brick,patch);
    floors.brick.push(patch);floors.pavers.push(take(2));
    let floor=clip.union(take(3),stray);
    const slab=take(4);
    // What is left over in crumbs, and in strips along the edge of a walk drawn a little narrow, goes with the floor it lies in.
    const broad=clip.open(left,1.4),strips=clip.subtract(left,broad),crumbs=clip.toPolygons(broad).filter(p=>Math.abs(clip.areaOf([p.outer]))<SCRAP).concat(clip.toPolygons(strips)).filter(p=> !p.outer.some(q=>driven(drive,q.X/clip.SCALE,q.Y/clip.SCALE)) && placed(place,p.outer));
    if (crumbs.length) {const c=clip.polygonRegion(crumbs.map(p=>({outer:clip.fromRing(p.outer),holes:p.holes.map(clip.fromRing)})));floor=clip.union(floor,c);left=clip.subtract(left,c);}
    const feet=clip.joined(floor,...floors.brick,...floors.pavers);
    if (feet.length || slab.length || beds.length) {
      // Walks and floor meet without a crack between them.
      if (feet.length) {const skirt=clip.subtract(clip.offset(feet,.12),...cars,...streets,left,slab);whole=cutLawns(clip.dropSmall(clip.clean(clip.union(walk,feet,skirt),.01),.3),(x,z)=>soft(make,place,x,z),tile.bounds);}
      hard.concrete=clip.union(clip.intersect(hard.concrete ?? [],[...left,...rest]),slab);
      hard.asphalt=clip.subtract(clip.intersect(hard.asphalt ?? [],[...left,...rest]),slab);
      hard.all=clip.joined(hard.asphalt,hard.concrete,hard.gravel ?? [],hard.dirt ?? []);
      // The seam and the cleaned outline reach a finger's breadth over what lies beside: two sheets, each with corners of its own.
      if (feet.length) whole=clip.subtract(whole,hard.all,...cars,...streets);
    }
  }
  // Floors and strips of one make run a hand's breadth into one another, so that no line of concrete is left between them.
  const laid=[],inner=floors.brick.length || walks.brick.length || floors.pavers.length || walks.pavers.length?clip.intersect(whole,clip.rectRegion([tile.bounds[0]-2,tile.bounds[1]-2,tile.bounds[2]+2,tile.bounds[3]+2])):[];
  let used=[];
  for (const finish of ['brick','pavers']) {
    const parts=[...walks[finish],...floors[finish]].filter(r=>r.length);
    if (!parts.length) continue;
    const region=clip.dropSmall(clip.subtract(clip.intersect(inner,clip.offset(clip.union(...parts),.12)),used),.4);
    if (region.length) {laid.push({finish:finish==='pavers'?'pavers-grey':finish,region});used=region;}
  }
  return {walk:whole,laid};
}
const cellOf=(g,x,z)=>{const c=Math.floor((x-g.bounds[0])/g.step),r=Math.floor((z-g.bounds[1])/g.step);return c<0 || r<0 || c>=g.cols || r>=g.rows?-1:r*g.cols+c;};
const driven=(g,x,z)=>g.data[cellOf(g,x,z)] || g.data[cellOf(g,x+STEP,z)] || g.data[cellOf(g,x-STEP,z)] || g.data[cellOf(g,x,z+STEP)] || g.data[cellOf(g,x,z-STEP)];
const boxOf=line=>{const b=[Infinity,Infinity,-Infinity,-Infinity];for (const [x,z] of line) {b[0]=Math.min(b[0],x);b[1]=Math.min(b[1],z);b[2]=Math.max(b[2],x);b[3]=Math.max(b[3],z);}return b;};
/** Read paving, rather than a walk or a wall, lies beside the spot. */
const soft=(make,g,x,z)=>{for (const a of [-STEP,0,STEP]) for (const b of [-STEP,0,STEP]) {const k=make[cellOf(g,x+a,z+b)];if (k>0 && k<4) return true;}return false;};
/** The corners that matter of a line from its first point to its last: what lies nearer than `tol` to the line between its neighbours goes. */
export function straightened(line,tol) {
  const keep=new Uint8Array(line.length),cut=(a,b)=>{
    const [ax,az]=line[a],dx=line[b][0]-ax,dz=line[b][1]-az,l=Math.hypot(dx,dz);let k=-1,most=tol;
    for (let i=a+1;i<b;i++) {const x=line[i][0]-ax,z=line[i][1]-az,d=l<.01?Math.hypot(x,z):Math.abs(x*dz-z*dx)/l;if (d>most) {most=d;k=i;}}
    if (k>0) {keep[k]=1;cut(a,k);cut(k,b);}
  };
  keep[0]=keep[line.length-1]=1;cut(0,line.length-1);
  return line.filter((_,i)=>keep[i]);
}
/**
 * A lawn left open in a square was cut out along a line: where its outline is wavy, as the picture is read, it is made of a few straight sides.
 * Where a walk or a wall bounds it, it stays. beside: is the spot at read paving?
 */
export function cutLawns(whole,beside,bounds) {
  const out=[],[w,n,e,s]=bounds;
  for (const path of whole) {
    const size=-clip.areaOf([path]);
    if (size<5 || size>900) {out.push(path);continue;}
    const ring=clip.fromRing(path),box=boxOf(ring);
    if (box[0]>e || box[2]<w || box[1]>s || box[3]<n) {out.push(path);continue;}
    const soft=ring.map(([x,z])=>beside(x,z)),share=soft.filter(Boolean).length/ring.length;
    if (share<.4) {out.push(path);continue;}
    // Too small to mow round: paved over.
    if (size<9 && share>.9) continue;
    const tol=Math.min(.9,.35+size*.01),first=Math.max(0,soft.indexOf(false)),line=[...ring.slice(first),...ring.slice(0,first+1)],is=[...soft.slice(first),...soft.slice(0,first+1)],plain=[];
    for (let i=0;i<line.length;) {
      let k=i;
      while (k+1<line.length && is[k+1]) k++;
      if (k>i) plain.push(...straightened(line.slice(i,Math.min(line.length,k+2)),tol).slice(0,k+1<line.length?-1:undefined));else plain.push(line[i]);
      i=k+1;
    }
    plain.pop();
    out.push(plain.length>2?plain.map(([x,z])=>({X:Math.round(x*clip.SCALE),Y:Math.round(z*clip.SCALE)})):path);
  }
  return out;
}
const middle=region=>{let x=0,z=0;const r=region[0];for (const q of r) {x+=q.X;z+=q.Y;}return [x/r.length/clip.SCALE,z/r.length/clip.SCALE];};
const placed=(g,ring)=>ring.some(q=>g.data[cellOf(g,q.X/clip.SCALE,q.Y/clip.SCALE)]);

/**
 * Lots and yards on the grounds of a campus, a hospital or a public building that are poured, not rolled: {lots, courts}. A mapped lot is of
 * one make, told by what the sun shows of it; the yards behind the halls, which no map outlines, go piece by piece.
 */
export function paleCourts(tile,lots) {
  const c=tile.courts;
  if (!c) return {lots:[],courts:[]};
  const {cols:C,rows:R,bounds:[w,n]}=c.grid,mapped=[],left=new Uint8Array(C*R);
  // A yard is poured in one: what most of the ground ten metres about shows goes for the shaded and the stained part of it too.
  const seen=boxSum(Float32Array.from(c.seen,v=>v?1:0),C,R,5),pale=boxSum(Float32Array.from(c.pale),C,R,5);
  for (let o=0;o<left.length;o++) if (c.yard[o] && seen[o]>4 && pale[o]>seen[o]*.5) left[o]=1;
  for (const lot of lots) {
    if (!lot.outer) continue;
    const g=createGrid(c.grid.bounds,STEP,Uint8Array);
    fillPolygon(g,[lot.outer,...(lot.holes ?? [])],1);
    let all=0,seen=0,pale=0;
    for (let r=Math.max(0,Math.floor((lot.box[1]-n)/STEP));r<=Math.min(R-1,Math.floor((lot.box[3]-n)/STEP));r++) for (let k=Math.max(0,Math.floor((lot.box[0]-w)/STEP));k<=Math.min(C-1,Math.floor((lot.box[2]-w)/STEP));k++) {
      const o=r*C+k;
      if (g.data[o]) {all++;left[o]=0;if (c.seen[o]) {seen++;pale+=c.pale[o];}}
    }
    if (seen>Math.max(12,all*.25) && pale>seen*.7) mapped.push(lot);
  }
  const m=left.some(Boolean)?regionOfMask(contour(left,C,R,w,n,STEP)):[];
  return {lots:mapped,courts:m.length?clip.dropSmall(clip.open(clip.offset(m,.6),2),40):[]};
}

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
    streets ??= tile.network.edges.filter(s=>!isMinor(s) && !s.bridge).flatMap(s=>parts(s.points,s.half).map(p=>({...p,poured:roadFinish(s)===3})));
    const w=about(walks,x,z),s=about(streets,x,z),by=streets.filter(({part})=>{const m=part[part.length>>1];return Math.hypot(m[0]-x,m[1]-z)<NEAR*2;});
    // Where the streets are concrete as well, being paler than they are says nothing.
    if (w!==null && own>w*.95 && (own>(s ?? .95)+.12 || by.filter(p=>p.poured).length*2>by.length)) out.push(clip.corridor(part,half+1.2,{cap:'round'}));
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
