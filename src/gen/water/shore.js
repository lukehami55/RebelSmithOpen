// What the edge of the water is made of. Every 8 m of shore is read from the map, the pavement behind it and the
// pictures, settled over the reach it lies in, and becomes one class with its own slope and cover.
import {createGrid,fillPolygon} from '../ground/raster.js';
import {overlaps} from '../../data/geography.js';
import {hashPoint} from '../../core/rng.js';
import {fixedOf} from '../../core/fixed.js';
import {segmentDistance} from '../recreation/geometry.js';
import {groundToneOf} from '../../world/evidence-ground.js';

// wall: bulkhead or seawall. quay: pavement to a sheer edge. bare: the strip a falling level uncovers. wild: growth down to the water.
export const SHORE=['none','mud','beach','marsh','rock','wall','lawn','quay','bare','wild'];
export const S=Object.fromEntries(SHORE.map((k,i)=>[k,i]));
/** slope of the last metres above and below the waterline; width of bare ground; cover class name. */
export const EDGE={
  none:{slope:.16,bare:.6,cover:'rough'},mud:{slope:.15,bare:.8,cover:'soil'},beach:{slope:.075,bare:4,cover:'sand'},marsh:{slope:.07,bare:.5,cover:'marsh'},
  rock:{slope:.36,bare:2.1,cover:'gravel'},wall:{slope:.2,bare:0,cover:'lawn'},lawn:{slope:.17,bare:.15,cover:'rough'},quay:{slope:.2,bare:0,cover:'gravel'},
  bare:{slope:.11,bare:3,cover:'gravel'},wild:{slope:.21,bare:.7,cover:'rough'},
};
export const SHEER=new Set(['wall','quay']);
const CELL=8,REACH=3,WIDEST=26;

/** Figures of a strip of pixels from `from` to `to` metres inland: lightness over pavement's, warmth, life, spread. */
function strip(imagery,tone,x,z,nx,nz,from,to) {
  const c=[0,0,0];
  let l=0,ll=0,warm=0,v=0,live=0,bright=0,k=0;
  for (let d=from;d<=to;d+=1) for (const o of [-2.6,0,2.6]) {
    const px=x+nx*d-nz*o,pz=z+nz*d+nx*o,q=imagery.ndvi(px,pz);
    if (q==null || !imagery.color(px,pz,c)) continue;
    const t=c[0]*.3+c[1]*.59+c[2]*.11,veg=(q-tone.paved)/Math.max(.16,tone.turf-tone.paved);
    l+=t;ll+=t*t;warm+=(c[0]-c[2])/Math.max(30,Math.max(...c));v+=veg;k++;
    if (veg>.4) live++;
    if (t>165) bright++;
  }
  return k?{l:l/k,warm:warm/k,v:v/k,live:live/k,bright:bright/k,rough:Math.sqrt(Math.max(0,ll/k-(l/k)**2))/Math.max(40,l/k)}:null;
}

/** Metres of bare ground from the waterline inland, up to WIDEST. */
function bareWidth(imagery,tone,x,z,nx,nz) {
  const c=[0,0,0];
  let reach=0,miss=0;
  for (let d=1;d<=WIDEST;d+=1) {
    let bare=0,n=0;
    for (const o of [-2,0,2]) {
      const px=x+nx*d-nz*o,pz=z+nz*d+nx*o,q=imagery.ndvi(px,pz);
      if (q==null || !imagery.color(px,pz,c)) continue;
      n++;
      const l=c[0]*.3+c[1]*.59+c[2]*.11;
      if ((q-tone.paved)/Math.max(.16,tone.turf-tone.paved)<.3 && l>tone.pave*.62) bare++;
    }
    if (n && bare>=n*.6) {reach=d;miss=0;} else if (++miss>2) break;
  }
  return reach;
}

/**
 * Class of one stretch. Pure, for tests.
 * strip: the first metres inland; mid: the next ones; hard 0..1: how much of the ground behind is paved, edge: of the first metres, walks too; surf 0..1: open to swell;
 * fetch: metres of open water; bare: metres of bare ground from the waterline; tall: the bank 8 m inland over the water.
 */
export function shoreClass({kind,strip:s,mid=null,sand,marsh,wall,houses,steep,h,hard=0,edge=0,surf=1,fetch=400,bare=0,tall=1}) {
  const salt=kind==='ocean' || kind==='bay',live=s?s.live ?? (s.v>.2?1:0):null;
  if (wall) return wall==='quay' || hard>.5?'quay':'wall';
  if (sand) return 'beach';
  // Pavement to the edge of water a boat can use.
  if (hard>.55 && (salt && surf<.6 || kind==='river' || kind==='canal' || kind==='basin' || fetch>60 && kind==='lake')) return 'quay';
  // A promenade is held up by a wall.
  if (edge>.6 && kind!=='stream' && !(salt && surf>.6)) return 'wall';
  if (kind==='basin') return live!==null && live>.45?'wild':'rock';
  if (kind==='canal') return marsh?'marsh':houses>0 || hard>.3?'wall':live!==null && live>.5?'wild':s?'rock':'wild';
  if (marsh) return 'marsh';
  if (kind==='stream') return steep?'rock':live===null || live>.3?'wild':'mud';
  if (salt && surf>.35) {
    if (!s) return 'beach';
    return (s.live ?? 0)<.35 && s.v<.2 && s.l>95?'beach':live>.6 && tall<1.2 && s.rough<.12?'marsh':'rock';
  }
  if (salt) {
    // Dredged water between houses: a bulkhead behind every yard.
    if (houses>1 && fetch<190) return live!==null && live>.85 && mid && mid.live>.9 && mid.rough>.22?'wild':'wall';
    if (!s) return houses>0?'wall':'rock';
    if (hard>.25) return 'rock';
    if (live>.55) return tall<1.1 && s.rough<.16?'marsh':houses>0 && h<.5?'wall':'wild';
    if (s.l>128 && s.warm>.05 && bare>3) return 'beach';
    return houses>0?(h<.6?'wall':'rock'):s.warm>.12 && s.l<120?'mud':'rock';
  }
  if (kind==='river') {
    if (hard>.35) return 'rock';
    if (!s) return steep?'rock':'wild';
    if (live>.4) return 'wild';
    if (bare>=4 && s.l>112) return 'bare';
    return steep?(h<.5?'rock':'wild'):'mud';
  }
  // Bright stone on a steep bank is not a sand beach. On gentle, sheltered
  // residential shores continuous turf carries to the water.
  if (steep && s && live<.4 && bare<7) return 'rock';
  if (houses>0 && !steep && live>.7 && mid?.live>.72 && s.rough<.18 && hard<.2) return 'lawn';
  if (s) {
    if (s.bright>.45 && s.warm>.06 && bare>3) return 'beach';
    if (bare>=5 && live<.25) return s.l>150 && s.warm>.08 && houses>0?'beach':'bare';
    if (live<.2 && s.l>105 && s.warm<.12 && hard>.15) return houses>1?'wall':'rock';
    if (live<.2 && s.warm>.1) return s.l>125?'beach':'mud';
  }
  if (houses>0) return h<.5?'lawn':h<.8?'rock':'wall';
  if (steep) return h<.35?'rock':'wild';
  return tall<1 && h<(kind==='pond'?.45:.3)?'marsh':'wild';
}

// Water works span the padded tile and include quays with no landmark
// record. A wall crossing the bank cannot hold up a length of the bank.
function mappedBanks(vectors,box) {
  const edges=[];
  for (const features of [vectors.works,vectors.landmarks]) for (const f of features ?? []) {
    if (!/^(quay|seawall|retaining_wall|breakwater)$/.test(f.kind) || f.box && !overlaps(f.box,box,5)) continue;
    const line=f.points ?? f.outer;
    if (!line?.length) continue;
    for (let i=f.points?1:0;i<line.length;i++) {
      const a=line[i?i-1:line.length-1],b=line[i],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);
      if (l<.1) continue;
      const w=Math.min(a[0],b[0])-5,e=Math.max(a[0],b[0])+5,n=Math.min(a[1],b[1])-5,s=Math.max(a[1],b[1])+5;
      if (e<box[0] || w>box[2] || s<box[1] || n>box[3]) continue;
      edges.push({w,e,n,s,a,b,ux:dx/l,uz:dz/l,kind:f.kind});
    }
  }
  if (!edges.length) return null;
  return (x,z,nx,nz)=>{
    let wall=false;
    for (const edge of edges) {
      if (x<edge.w || x>edge.e || z<edge.n || z>edge.s || Math.abs(nx*edge.ux+nz*edge.uz)>.65) continue;
      if (segmentDistance(x,z,edge.a,edge.b)>=5) continue;
      if (edge.kind==='quay') return 'quay';
      wall=true;
    }
    return wall;
  };
}

/** Cover of a bare strip by what it looks like. */
export const bareCover=s=>!s?'gravel':s.l>150 && s.warm>.07?'sand':s.warm>.27 && s.l<140?'soil':'gravel';

/**
 * {at(x,z) -> class index, slope, beach, sheer (0..1 share of wall or quay), width, cover} on an 8 m lattice over the window,
 * filled near the outline only. hard(x,z): 1 pavement, 2 a walk, 0 neither; surf(x,z), fetch(x,z): see plan.js; level(x,z): the water's height.
 */
export function readShores(tile,{distance,kindAt,hard=()=>0,surf=()=>1,fetch=()=>400,level=()=>NaN}) {
  const {padded:[w,n,e,s],vectors,imagery}=tile,cols=Math.round((e-w)/CELL)+1,rows=Math.round((s-n)/CELL)+1,size=cols*rows,raw=new Uint8Array(size),locked=new Uint8Array(size);
  const widths=new Float32Array(size),covers=new Uint8Array(size),COVERS=['gravel','sand','soil'];
  const rise=new Float32Array(size),east=new Float32Array(size),south=new Float32Array(size);
  const grid=(list,f)=>{const g=createGrid([w-4,n-4,e+4,s+4],4,Uint8Array);for (const p of list) if (overlaps(p.box,tile.padded,40)) fillPolygon(g,[p.outer,...p.holes],1);return (x,z)=>{for (const [i,j] of f) {const a=Math.floor((x+i-w+4)/4),b=Math.floor((z+j-n+4)/4);if (a>=0 && b>=0 && a<g.cols && b<g.rows && g.data[b*g.cols+a]) return true;}return false;};};
  const ring=r=>[[0,0],[r,0],[-r,0],[0,r],[0,-r],[r*.7,r*.7],[-r*.7,r*.7],[r*.7,-r*.7],[-r*.7,-r*.7]];
  const sand=grid(vectors.sand,ring(9)),marsh=grid(vectors.wetland,ring(8));
  const bank=mappedBanks(vectors,tile.padded);
  const homes=vectors.nearBuildings,figures=imagery?groundToneOf(imagery):null,tone={};
  // Boat ramps (the rural kit's): nothing of the bank grows or lies on one.
  const ramps=(tile.ruralPlan ?? []).flatMap(r=>r.ramp?r.flats.map(f=>f.shape):[]),launches=ramps.length?grid(ramps,ring(4)):null;
  for (let r=0;r<rows;r++) for (let c=0;c<cols;c++) {
    const x=w+c*CELL,z=n+r*CELL,d=distance(x,z);
    if (d>13 || d<-26) continue;
    const g=4,gx=distance(x+g,z)-distance(x-g,z),gz=distance(x,z+g)-distance(x,z-g),l=Math.hypot(gx,gz);
    if (l<1e-3) continue;
    const nx=gx/l,nz=gz/l,px=x-nx*d,pz=z-nz*d; // on the waterline
    const ground=tile.rawHeight,h=(hashPoint(...fixedOf(px,pz,tile.origin).map(v=>Math.floor(v/34)*34),53)%1000)/1000;
    let houses=0,paved=0,k=0,first=0;
    for (const b of homes) if (b.area>45 && b.box[0]<px+45 && b.box[2]>px-45 && b.box[1]<pz+45 && b.box[3]>pz-45) {
      if (++houses===2) break;
    }
    for (const q of [1.5,3,4.5,6.5,9]) for (const t of [-4,0,4]) {k++;const p=hard(px+nx*q-nz*t,pz+nz*q+nx*t);paved+=p===1?1:0;if (q<4) first+=p?1:0;}
    if (figures) figures(px,pz,tone);
    const near=imagery?strip(imagery,tone,px,pz,nx,nz,1,6):null,bare=imagery?bareWidth(imagery,tone,px,pz,nx,nz):0,y=level(px-nx*2,pz-nz*2),o=r*cols+c;
    const facts={kind:kindAt(x-nx*(d+3),z-nz*(d+3)),strip:near,mid:imagery?strip(imagery,tone,px,pz,nx,nz,7,16):null,sand:sand(px,pz),marsh:marsh(px,pz),houses,h,
      wall:bank?.(px,pz,nx,nz),
      hard:paved/k,edge:first/6,surf:surf(px,pz),fetch:fetch(px-nx*16,pz-nz*16),bare,tall:Number.isNaN(y)?1:ground(px+nx*8,pz+nz*8)-y,
      steep:ground(px+nx*7,pz+nz*7)-ground(px-nx,pz-nz)>2.2};
    raw[o]=S[shoreClass(facts)];
    east[o]=nx;south[o]=nz;
    rise[o]=Number.isFinite(y)?Math.max(.04,Math.min(.48,facts.tall/8)):EDGE[SHORE[raw[o]]].slope;
    locked[o]=facts.wall || facts.sand || facts.marsh?1:0;
    widths[o]=bare;covers[o]=COVERS.indexOf(bareCover(near));
  }
  // A reach is of one make: each stretch takes the class most of the shore some 25 m either way has.
  const data=raw.slice(),width=widths.slice(),cover=covers.slice(),grade=new Float32Array(size),votes=new Float32Array(SHORE.length),kinds=new Float32Array(COVERS.length);
  for (let r=0;r<rows;r++) for (let c=0;c<cols;c++) {
    const o=r*cols+c;
    // Bank furniture samples this lattice directly and scatters within 4 m.
    if (launches?.(w+c*CELL,n+r*CELL)) {data[o]=S.none;continue;}
    if (!raw[o]) continue;
    votes.fill(0);kinds.fill(0);
    let sum=0,total=0,slope=0;
    for (let j=-REACH;j<=REACH;j++) for (let i=-REACH;i<=REACH;i++) {
      const y=r+j,x=c+i;
      if (y<0 || x<0 || y>=rows || x>=cols || !raw[y*cols+x]) continue;
      // Across an inlet the opposite bank may have entirely different cover.
      const p=y*cols+x,align=east[o]*east[p]+south[o]*south[p];
      if (align<=0) continue;
      const k=align/(1+i*i+j*j);
      votes[raw[p]]+=k;kinds[covers[p]]+=k;sum+=widths[p]*k;slope+=rise[p]*k;total+=k;
    }
    let best=raw[o],kind=covers[o];
    if (!locked[o]) for (let v=1;v<votes.length;v++) if (votes[v]>votes[best]) best=v;
    for (let v=0;v<kinds.length;v++) if (kinds[v]>kinds[kind]) kind=v;
    // Ground exposed along a low shore can be narrower than the reach used
    // for voting. Keep local pockets of pale soil even along a grassy bank.
    data[o]=best;width[o]=.62*widths[o]+.38*sum/total;
    cover[o]=widths[o]>=2?covers[o]:kind;
    const base=EDGE[SHORE[best]].slope;
    grade[o]=base*.48+.52*Math.max(base*.48,Math.min(base*1.85,slope/total));
  }
  const at=(x,z)=>{
    if (launches?.(x,z)) return S.none;
    const c=Math.round((x-w)/CELL),r=Math.round((z-n)/CELL);
    if (c<0 || r<0 || c>=cols || r>=rows) return 0;
    return data[r*cols+c];
  };
  // Blended between lattice points, so a bank never steps.
  const blend=(x,z,value,none)=>{
    const u=Math.max(0,Math.min(cols-1.001,(x-w)/CELL)),v=Math.max(0,Math.min(rows-1.001,(z-n)/CELL)),i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,o=j*cols+i;
    const q0=data[o]?(1-a)*(1-b):0,q1=data[o+1]?a*(1-b):0,q2=data[o+cols]?(1-a)*b:0,q3=data[o+cols+1]?a*b:0;
    const t=q0+q1+q2+q3;
    return t>.01?(value(o)*q0+value(o+1)*q1+value(o+cols)*q2+value(o+cols+1)*q3)/t:none;
  };
  const isSheer=SHORE.map(k=>SHEER.has(k)?1:0);
  return {at,data,cols,rows,cell:CELL,origin:[w,n],name:(x,z)=>SHORE[at(x,z)],
    slope:(x,z)=>blend(x,z,k=>grade[k],EDGE.none.slope),
    /** Share of beach round a point, 0..1. */
    beach:(x,z)=>blend(x,z,k=>data[k]===S.beach?1:0,0),
    /** Share of wall or quay round a point. */
    sheer:(x,z)=>launches?.(x,z)?0:blend(x,z,k=>isSheer[data[k]],0),
    /** Metres the bare strip reaches inland, where the class has one read from the picture. */
    width:(x,z)=>blend(x,z,k=>width[k],0),
    cover(x,z) {const c=Math.round((x-w)/CELL),r=Math.round((z-n)/CELL);return COVERS[c<0 || r<0 || c>=cols || r>=rows?0:cover[r*cols+c]];}};
}
