// What the edge of the water is made of. Each 8 m stretch of shore is read from the
// map and the pictures and becomes one class with its own slope and cover.
import {createGrid,fillPolygon} from '../ground/raster.js';
import {overlaps} from '../../data/geography.js';
import {hashPoint} from '../../core/rng.js';
import {segmentDistance} from '../recreation/geometry.js';

export const SHORE=['none','mud','beach','marsh','rock','wall','lawn'];
export const S=Object.fromEntries(SHORE.map((k,i)=>[k,i]));
/** slope of the last metres above and below the waterline; width of bare ground; cover class name. */
export const EDGE={
  none:{slope:.16,bare:1.1,cover:'soil'},mud:{slope:.15,bare:1.2,cover:'soil'},beach:{slope:.075,bare:4,cover:'sand'},marsh:{slope:.07,bare:.4,cover:'marsh'},
  rock:{slope:.36,bare:2.1,cover:'gravel'},wall:{slope:.2,bare:.5,cover:'gravel'},lawn:{slope:.17,bare:.55,cover:'soil'},
};
const CELL=8;

// Mean of a strip of pixels: lightness, warmth, vegetation index.
function strip(imagery,x,z,nx,nz,from,to) {
  const c=[0,0,0];
  let l=0,warm=0,v=0,k=0,bright=0;
  for (let d=from;d<=to;d+=1) for (const o of [-2.4,0,2.4]) {
    const px=x+nx*d-nz*o,pz=z+nz*d+nx*o,q=imagery.ndvi(px,pz);
    if (q==null || !imagery.color(px,pz,c)) continue;
    const t=c[0]*.3+c[1]*.59+c[2]*.11;
    l+=t;warm+=(c[0]-c[2])/Math.max(30,Math.max(...c));v+=q;k++;
    if (t>165) bright++;
  }
  return k?{l:l/k,warm:warm/k,v:v/k,bright:bright/k}:null;
}

/** Class of one stretch. Pure, for tests. */
export function shoreClass({kind,strip:s,sand,marsh,wall,houses,steep,h}) {
  if (wall) return 'wall';
  if (sand) return 'beach';
  if (kind==='canal' || kind==='basin') return kind==='canal' && marsh?'marsh':kind==='canal'?(houses>0?'wall':'rock'):'rock';
  if (marsh) return 'marsh';
  if (kind==='stream') return steep?'rock':'mud';
  if (s) {
    if (kind==='ocean') return s.v<.12 && s.l>95?'beach':s.v>.2?'marsh':'rock';
    if (s.v<.08 && s.l>150 && s.warm>.06) return 'beach';
    if (s.v<.06 && s.l>105 && s.warm<.12) return houses>1 || kind==='bay'?'wall':'rock';
    if (s.v<.1 && s.warm>.1) return s.l>125?'beach':'mud';
  } else if (kind==='ocean') return 'beach';
  if (houses>0) return h<.42?'lawn':h<.8?'rock':'wall';
  if (steep) return h<.5?'rock':'mud';
  return h<.4 && (kind==='pond' || kind==='lake')?'marsh':'mud';
}

/** {at(x,z) -> class index} on an 8 m lattice over the window, filled near the outline only. */
export function readShores(tile,{distance,kindAt}) {
  const {padded:[w,n,e,s],vectors,imagery}=tile,cols=Math.round((e-w)/CELL)+1,rows=Math.round((s-n)/CELL)+1,data=new Uint8Array(cols*rows);
  const grid=(list,f)=>{const g=createGrid([w-4,n-4,e+4,s+4],4,Uint8Array);for (const p of list) if (overlaps(p.box,tile.padded,40)) fillPolygon(g,[p.outer,...p.holes],1);return (x,z)=>{for (const [i,j] of f) {const a=Math.floor((x+i-w+4)/4),b=Math.floor((z+j-n+4)/4);if (a>=0 && b>=0 && a<g.cols && b<g.rows && g.data[b*g.cols+a]) return true;}return false;};};
  const ring=r=>[[0,0],[r,0],[-r,0],[0,r],[0,-r],[r*.7,r*.7],[-r*.7,r*.7],[r*.7,-r*.7],[-r*.7,-r*.7]];
  const sand=grid(vectors.sand,ring(9)),marsh=grid(vectors.wetland,ring(8));
  const walls=(vectors.landmarks ?? []).filter(f=>/seawall|retaining_wall|breakwater/.test(f.kind) && (f.points || f.outer));
  const homes=vectors.nearBuildings;
  const launches=grid((tile.ruralPlan ?? []).flatMap(r=>r.ramp?r.flats.map(f=>f.shape):[]),ring(4));
  const rocks=grid(tile.ruralShoreOutlines ?? [],[[0,0]]);
  for (let r=0;r<rows;r++) for (let c=0;c<cols;c++) {
    const x=w+c*CELL,z=n+r*CELL,d=distance(x,z);
    if (d>13 || d<-26) continue;
    const g=4,gx=distance(x+g,z)-distance(x-g,z),gz=distance(x,z+g)-distance(x,z-g),l=Math.hypot(gx,gz);
    if (l<1e-3) continue;
    const nx=gx/l,nz=gz/l,px=x-nx*d,pz=z-nz*d; // on the waterline
    const raw=tile.rawHeight,h=(hashPoint(Math.floor(px/34)*34,Math.floor(pz/34)*34,53)%1000)/1000;
    let houses=0;
    for (const b of homes) if (b.area>45 && b.box[0]<px+45 && b.box[2]>px-45 && b.box[1]<pz+45 && b.box[3]>pz-45) houses++;
    data[r*cols+c]=S[shoreClass({kind:kindAt(x-nx*(d+3),z-nz*(d+3)),strip:imagery?strip(imagery,px,pz,nx,nz,1,6):null,sand:sand(px,pz),marsh:marsh(px,pz),houses,h,
      wall:walls.some(f=>{const line=f.points ?? f.outer;for (let i=1;i<line.length;i++) if (segmentDistance(px,pz,line[i-1],line[i])<5) return true;return false;}),
      steep:raw(px+nx*7,pz+nz*7)-raw(px-nx,pz-nz)>2.2})];
  }
  // Single odd stretches take the class either side of them.
  const src=data.slice();
  for (let r=1;r<rows-1;r++) for (let c=1;c<cols-1;c++) {
    const o=r*cols+c;
    // Bank furniture samples this lattice directly and scatters within 4 m.
    if (launches(w+c*CELL,n+r*CELL)) {data[o]=S.none;continue;}
    if (!src[o]) continue;
    const votes=new Map();
    for (let j=-1;j<=1;j++) for (let i=-1;i<=1;i++) {const v=src[o+j*cols+i];if (v) votes.set(v,(votes.get(v) ?? 0)+(i || j?1:1.5));}
    let best=src[o];
    for (const [v,k] of votes) if (k>votes.get(best)) best=v;
    data[o]=best;
  }
  const at=(x,z)=>{
    if (launches(x,z)) return S.none;
    if (rocks(x,z)) return S.rock;
    const c=Math.round((x-w)/CELL),r=Math.round((z-n)/CELL);
    if (c<0 || r<0 || c>=cols || r>=rows) return 0;
    return data[r*cols+c];
  };
  // Slope is blended between lattice points so a bank never steps.
  const slope=(x,z)=>{
    const u=Math.max(0,Math.min(cols-1.001,(x-w)/CELL)),v=Math.max(0,Math.min(rows-1.001,(z-n)/CELL)),i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,o=j*cols+i;
    let sum=0,t=0;
    for (const [k,q] of [[o,(1-a)*(1-b)],[o+1,a*(1-b)],[o+cols,(1-a)*b],[o+cols+1,a*b]]) if (data[k]) {sum+=EDGE[SHORE[data[k]]].slope*q;t+=q;}
    return t>.01?sum/t:EDGE.none.slope;
  };
  // Share of beach round a point, 0..1.
  const beach=(x,z)=>{
    const u=Math.max(0,Math.min(cols-1.001,(x-w)/CELL)),v=Math.max(0,Math.min(rows-1.001,(z-n)/CELL)),i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,o=j*cols+i;
    let sum=0,t=0;
    for (const [k,q] of [[o,(1-a)*(1-b)],[o+1,a*(1-b)],[o+cols,(1-a)*b],[o+cols+1,a*b]]) if (data[k]) {t+=q;if (data[k]===S.beach) sum+=q;}
    return t>.01?sum/t:0;
  };
  return {at,slope,beach,name:(x,z)=>SHORE[at(x,z)],data,cols,rows,cell:CELL,origin:[w,n]};
}
