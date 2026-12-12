// Read: which buildings are houses, which way they face, how far their yards reach, and what
// the imagery shows in them. No parcels: a lot is the ground nearer to one house than to any other.
import {overlaps} from '../../data/geography.js';
import {hashPoint} from '../../core/rng.js';
import {fixedOf} from '../../core/fixed.js';
import {areaOf,insideRing,insideShape,lineDistance,rectFrame} from '../recreation/geometry.js';
import {components,patch} from '../recreation/evidence.js';
import {colourClass,lightness} from '../recreation/palette.js';
import {pixelReader} from '../ground/pixels.js';

const HOUSE=/^(house|mobilehome|rowhouse|townhouse)$/;
const ROAD_HALF={motorway:12,trunk:9,primary:8,secondary:7,tertiary:5.5,residential:4.3,unclassified:4,living_street:3.5,service:2.4,unknown:2};
export const REACH={side:8,rear:24};

/** Houses near the tile: {id, frame (u toward the street), front, area, building, door, garage} */
export function readHouses(tile) {
  const front=new Map((tile.buildingPlan?.frontage ?? []).map(f=>[f.id,f])),out=[],box=tile.bounds.map((v,i)=>i<2?v-44:v+44);
  for (const b of tile.vectors.nearBuildings) {
    if (!overlaps(b.box,box) || (b.minHeight ?? 0)>1 || b.part) continue;
    const area=b.area ?? areaOf({outer:b.outer,holes:[]}),f=front.get(b.id);
    if (area<55 || area>520) continue;
    // Flats and offices have grounds, not back yards.
    if ((b.levels ?? 1)>3 || /apartments|commercial|retail|office|school|church|industrial|hotel|dormitory/.test(b.class ?? b.kind ?? '')) continue;
    if (f?.kind && !HOUSE.test(f.kind)) continue;
    const r=rectFrame(b.outer),road=nearestRoad(tile,r.x,r.z);
    let dir=f?.door?[f.door.dirX,f.door.dirZ]:f?.garage?[f.garage.dirX,f.garage.dirZ]:null;
    if (!dir && road) {const l=Math.hypot(road.x-r.x,road.z-r.z) || 1;dir=[(road.x-r.x)/l,(road.z-r.z)/l];}
    if (!dir) continue;
    // Snap to the wall direction nearest to it.
    let best=null;
    for (let k=0;k<4;k++) {const q=r.turn(k),d=q.ux*dir[0]+q.uz*dir[1];if (!best || d>best.d) best={d,q};}
    const fix=fixedOf(r.x,r.z,tile.origin);
    out.push({id:String(b.id),key:`${b.id}:${Math.round(fix[0])}`,frame:best.q,area,building:b,door:f?.door ?? null,garage:f?.garage ?? null,multi:(f?.doors?.length ?? 0)>1,road,seed:hashPoint(...fix,91),fix,origin:tile.origin});
  }
  return out.sort((a,b)=>a.key<b.key?-1:1);
}
function nearestRoad(tile,x,z) {
  let best=null;
  for (const w of tile.vectors.roads) {
    if (w.bridge || w.cls==='motorway' || w.cls==='service' || x<w.box[0]-70 || x>w.box[2]+70 || z<w.box[1]-70 || z>w.box[3]+70) continue;
    for (let i=1;i<w.points.length;i++) {
      const [a,b]=[w.points[i-1],w.points[i]],dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz || 1))),px=a[0]+dx*t,pz=a[1]+dz*t,d=Math.hypot(x-px,z-pz);
      if (!best || d<best.d) best={d,x:px,z:pz,cls:w.cls};
    }
  }
  return best;
}

/** One lookup for everything a yard stops at. */
export function blockerIndex(tile,regions=[]) {
  // No yard is looked at further out than this: a lake or a railway goes on past it.
  const CELL=24,bins=new Map(),key=(i,j)=>(i+32768)*65536+j+32768,[W,N,E,S]=tile.bounds.map((v,i)=>Math.floor((i<2?v-384:v+384)/CELL)),add=(kind,box,data)=>{
    const e={kind,box,data};
    for (let j=Math.max(N,Math.floor(box[1]/CELL)),j1=Math.min(S,Math.floor(box[3]/CELL));j<=j1;j++) for (let i=Math.max(W,Math.floor(box[0]/CELL)),i1=Math.min(E,Math.floor(box[2]/CELL));i<=i1;i++) {
      const k=key(i,j),list=bins.get(k);
      if (list) list.push(e);else bins.set(k,[e]);
    }
  };
  const v=tile.vectors,near=p=>overlaps(p.box,tile.padded);
  for (const b of v.nearBuildings) if ((b.minHeight ?? 0)<2) add('building',b.box,b);
  for (const w of v.roads) if (!w.bridge && near(w)) {const h=(w.width?w.width/2:ROAD_HALF[w.cls] ?? 4)+(w.cls==='service'?.4:2.2);for (let i=1;i<w.points.length;i++) {const [a,b]=[w.points[i-1],w.points[i]];add('road',[Math.min(a[0],b[0])-h,Math.min(a[1],b[1])-h,Math.max(a[0],b[0])+h,Math.max(a[1],b[1])+h],{points:[a,b],h});}}
  for (const w of v.paths) if (!w.bridge && near(w)) for (let i=1;i<w.points.length;i++) {const [a,b]=[w.points[i-1],w.points[i]],h=1.6;add('path',[Math.min(a[0],b[0])-h,Math.min(a[1],b[1])-h,Math.max(a[0],b[0])+h,Math.max(a[1],b[1])+h],{points:[a,b],h});}
  for (const w of v.rails) if (near(w)) for (let i=1;i<w.points.length;i++) {const [a,b]=[w.points[i-1],w.points[i]],h=6;add('road',[Math.min(a[0],b[0])-h,Math.min(a[1],b[1])-h,Math.max(a[0],b[0])+h,Math.max(a[1],b[1])+h],{points:[a,b],h});}
  for (const list of [v.water,v.pitches,v.parking,v.playgrounds,v.golf.filter(g=>/^(green|bunker|fairway|tee)$/.test(g.kind))]) for (const p of list) if (near(p)) add('edge',p.box,p);
  for (const g of regions) {let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;for (const [x,z] of g.outer) {x0=Math.min(x0,x);z0=Math.min(z0,z);x1=Math.max(x1,x);z1=Math.max(z1,z);}add('edge',[x0,z0,x1,z1],g);}
  return (x,z,skip=null)=>{
    for (const e of bins.get(key(Math.floor(x/CELL),Math.floor(z/CELL))) ?? []) {
      if (x<e.box[0] || x>e.box[2] || z<e.box[1] || z>e.box[3]) continue;
      if (e.kind==='road' || e.kind==='path') {if (lineDistance(x,z,e.data.points)<e.data.h) return e;}
      else if (e.data!==skip && insideRing(x,z,e.data.outer)) return e;
    }
    return null;
  };
}

/** Adds lot lines to each house: {left,right,rear} reach, side neighbours, and whether each stop is firm. */
export function readLots(houses,blocked) {
  const byBuilding=new Map(houses.map(h=>[h.building,h]));
  const march=(h,u,v,du,dv,max)=>{
    for (let d=.6;d<=max;d+=.6) {
      const [x,z]=h.frame.at(u+du*d,v+dv*d),e=blocked(x,z,h.building);
      if (e && e.kind!=='path') return {d,e,house:e.kind==='building'?byBuilding.get(e.data) ?? null:null};
    }
    return {d:max,e:null,house:null};
  };
  for (const h of houses) {
    const {hu,hv}=h.frame,side=s=>{
      const hits=[-.7,0,.55].map(t=>march(h,t*hu,s*hv,0,s,REACH.side*2+6)),near=hits.reduce((a,b)=>b.d<a.d?b:a),n=near.house;
      if (n && Math.abs(n.frame.ux*h.frame.ux+n.frame.uz*h.frame.uz)>.86) return {reach:Math.min(REACH.side,near.d/2),house:n,kind:'house'};
      if (near.e?.kind==='road') return {reach:Math.max(1,Math.min(REACH.side*.8,near.d-1)),house:null,kind:'road'};
      if (near.e) return {reach:Math.min(REACH.side*.75,n?near.d/2:Math.max(1,near.d-1)),house:null,kind:'edge'};
      return {reach:REACH.side*.75,house:null,kind:'open'};
    };
    const rear=[-.8,0,.8].map(t=>march(h,-hu,t*hv,-1,0,REACH.rear*2)),near=rear.reduce((a,b)=>b.d<a.d?b:a),n=near.house ?? (near.e?.kind==='building'?true:null);
    h.sides={'-1':side(-1),'1':side(1)};
    h.rear=near.e?.kind==='building' && near.e.data.area<60?Math.min(REACH.rear,16):n?Math.min(REACH.rear,near.d/2):near.e?Math.min(REACH.rear,Math.max(2,near.d-1)):15;
    h.rearKind=n?'house':near.e?near.e.kind:'open';
  }
  return houses;
}

/** Blue water in yards: [{x,z,ux,uz,long,short,area,fill,l}] */
export function detectPools(tile) {
  if (!tile.imagery) return [];
  const [w,n,e,s]=tile.bounds.map((v,i)=>i<2?v-14:v+14),step=.7,cols=Math.round((e-w)/step),rows=Math.round((s-n)/step),mask=new Uint8Array(cols*rows),lum=new Float32Array(cols*rows),p=pixelReader(tile.imagery),c=[0,0,0];
  for (let j=0;j<rows;j++) for (let i=0;i<cols;i++) {
    const x=w+(i+.5)*step,z=n+(j+.5)*step;
    if (!p.colour(x,z)) continue;
    const {r,g,b}=p;
    if (b<84 || b-r<27 || g-r<13) continue;
    c[0]=r;c[1]=g;c[2]=b;
    // Water swallows infrared; blue roofs, tarps and cars do not.
    const v=tile.imagery.ndvi(x,z);
    // Infrared is stretched differently from survey to survey, so unmistakable pool colour asks less of it.
    if (v==null || v>(b-r>b*.38 && g-r>b*.2?.035:-.09)) continue;
    mask[j*cols+i]=1;lum[j*cols+i]=lightness(c);
  }
  const skip=[...tile.vectors.water,...tile.vectors.pitches,...tile.vectors.playgrounds,...tile.vectors.pools];
  const list=components(mask,cols,rows,step,{min:12,origin:[w,n]});
  return list.filter(b=>b.area>=6 && b.area<190 && b.fill>.42 && b.long<24 && b.short>1.6).map(b=>{
    let l=0;
    for (const o of b.cells) l+=lum[o];
    return {x:b.u,z:b.v,ux:b.ux,uz:b.uz,long:b.long,short:b.short,area:b.area,fill:b.fill,l:l/b.cells.length};
  }).filter(b=>!skip.some(p=>b.x>p.box[0]-4 && b.x<p.box[2]+4 && b.z>p.box[1]-4 && b.z<p.box[3]+4))
    .filter(b=>{
      // Most of it must lie outside roofs.
      const roofs=tile.vectors.nearBuildings.filter(q=>b.x>q.box[0]-1 && b.x<q.box[2]+1 && b.z>q.box[1]-1 && b.z<q.box[3]+1);
      return !roofs.some(q=>insideShape(b.x,b.z,{outer:q.outer,holes:[]}) && areaOf({outer:q.outer,holes:[]})>40);
    });
}

/** What shows in one back yard: paved apron on the back wall, compact objects on the grass. */
export function readYard(tile,h) {
  const {frame:f}=h,L=h.sides['-1'].reach+f.hv,R=h.sides['1'].reach+f.hv,depth=h.rear,yard=f.shift(-f.hu-depth/2,(R-L)/2,depth/2,(R+L)/2);
  const out={frame:yard,left:L,right:R,depth,patio:null,blobs:[],green:null};
  if (depth<3) return out;
  const p=patch(tile,yard,depth/2,(L+R)/2,.5);
  if (!p) return out;
  const tone=p.tone((u,v)=>Math.abs(v)<yard.hv*.8 && Math.abs(u)<yard.hu*.9);
  out.green=tone?.ndvi ?? null;
  const {cols,rows,n}=p,paved=new Uint8Array(n),object=new Uint8Array(n);
  for (let o=0;o<n;o++) {
    const rgb=[p.rgb[o*3],p.rgb[o*3+1],p.rgb[o*3+2]],cls=colourClass(rgb);
    if (p.ndvi[o]<.09 && p.lum[o]>78 && cls!=='blue' && cls!=='teal') paved[o]=1;
    object[o]=p.ndvi[o]<.08?1:0;
  }
  // Paved ground that touches the back wall.
  const seen=new Uint8Array(n),stack=[];
  for (let j=0;j<rows;j++) for (let i=cols-4;i<cols;i++) {const o=j*cols+i,v=p.v(j)+(R-L)/2;if (i>=0 && paved[o] && Math.abs(v)<f.hv) {stack.push(o);seen[o]=1;}}
  const apron=[];
  while (stack.length) {
    const o=stack.pop(),i=o%cols,j=(o-i)/cols;
    if (p.u(i)<yard.hu-9) continue;
    apron.push(o);
    for (const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]) {const x=i+a,y=j+b;if (x<0 || y<0 || x>=cols || y>=rows) continue;const q=y*cols+x;if (paved[q] && !seen[q]) {seen[q]=1;stack.push(q);}}
  }
  if (apron.length>28 && (tone?.ndvi ?? 0)>.06) {
    const vs=apron.map(o=>p.v(Math.floor(o/cols))).sort((a,b)=>a-b),v0=vs[Math.floor(vs.length*.06)],v1=vs[Math.floor(vs.length*.94)],wide=Math.max(2.4,Math.min(9,v1-v0+.5)),rgb=[0,1,2].map(k=>apron.reduce((s,o)=>s+p.rgb[o*3+k],0)/apron.length);
    out.patio={v:(v0+v1)/2+(R-L)/2,width:wide,depth:Math.max(2.2,Math.min(5.5,apron.length*.25/wide)),cls:colourClass(rgb),l:lightness(rgb)};
  }
  for (let o=0;o<n;o++) if (seen[o]) object[o]=0;
  for (const b of components(object,cols,rows,.5,{min:14,origin:[-yard.hu,-yard.hv]})) {
    if (b.area>34 || b.long>8 || b.fill<.55 || b.u>yard.hu-3.2) continue;
    let l=0,sum=[0,0,0];
    for (const o of b.cells) {l+=p.lum[o];for (let k=0;k<3;k++) sum[k]+=p.rgb[o*3+k];}
    const rgb=sum.map(v=>v/b.cells.length),[x,z]=yard.at(b.u,b.v);
    // Objects stand alone on grass: the ring round them must be green.
    let ring=0,green=0;
    for (let k=0;k<16;k++) {const a=k/16*Math.PI*2,r=Math.max(b.long,b.short)/2+1.2,v=tile.imagery.ndvi(x+Math.cos(a)*r,z+Math.sin(a)*r);ring++;if (v>.13) green++;}
    out.blobs.push({x,z,u:b.u,v:b.v,long:b.long,short:b.short,area:b.area,fill:b.fill,ux:yard.ux*b.ux-yard.uz*b.uz,uz:yard.uz*b.ux+yard.ux*b.uz,l:l/b.cells.length,cls:colourClass(rgb),alone:green/ring});
  }
  return out;
}

/** Strength of a thin line along a..b: fences, hedges and their shadows. Grey levels. */
export function lineEvidence(tile,a,b) {
  if (!tile.imagery) return 0;
  const l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(4,Math.round(l/.8)),dx=(b[0]-a[0])/l,dz=(b[1]-a[1])/l,c=[0,0,0],lum=(x,z)=>tile.imagery.color(x,z,c)?lightness(c):NaN;
  let best=0;
  for (const off of [-1.4,-.7,0,.7,1.4]) {
    let sum=0,count=0;
    for (let k=0;k<n;k++) {
      const x=a[0]+dx*l*(k+.5)/n-dz*off,z=a[1]+dz*l*(k+.5)/n+dx*off,m=lum(x,z),p=lum(x-dz*1.3,z+dx*1.3),q=lum(x+dz*1.3,z-dx*1.3);
      if (Number.isNaN(m+p+q)) continue;
      sum+=Math.max(-16,Math.min(16,m-(p+q)/2));count++;
    }
    if (count) best=Math.max(best,Math.abs(sum/count));
  }
  return best;
}

