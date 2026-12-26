// One feature, one decision. A feature is generated once per tile it crosses, so whatever is decided
// about it must be decided from inputs every one of those tiles holds: the mapped shape, its id, or
// evidence read over its whole extent on a lattice fixed to the world. See work/p3-contracts.md.
//   evidenceOf(tile).polygon(feature)  one set of robust figures for the whole feature
//   evidenceOf(tile).tone(x,z)         smooth fields of position: how green open ground is, how light pavement is
//   decide(tile,kind,id,value)         notes a decision, so tools/look/seams.mjs can compare tiles
import {extent,geoBounds,overlaps,toWorld} from '../data/geography.js';
import {COARSE,COARSE_STEP} from '../data/imagery.js';
import {createTone} from './evidence-tone.js';
import {byName} from '../data/nearby.js';

/** A feature this long or shorter is read at full resolution: every tile that touches it holds all of it. */
export const FINE_SPAN=190;
const REACH=256,VIEW=720,COARSE_CAP=9,TILE_CAP=20,STEPS=[.75,1,1.5,2,3,4,6,8,12,16,24,32];
const PREFETCH=['water','parking','pitches','playgrounds','golf'];

const all=new WeakMap();
/** The evidence of a tile; a stub that knows nothing where none was gathered (tests). */
export function evidenceOf(tile) {
  if (tile.evidence) return tile.evidence;
  if (!all.has(tile)) all.set(tile,createEvidence({imagery:tile.imagery ?? null,coarse:new Map(),height:tile.far ?? tile.rawHeight,shapes:new Map()}));
  return all.get(tile);
}

/** Records one decision about one feature: two tiles that both hold it must record the same value. */
export function decide(tile,kind,id,value) {
  (tile.decisions ??={})[`${kind}|${id}`]=typeof value==='number'?Math.round(value*1e4)/1e4:value;
  return value;
}

// --- gathering (async, while pictures arrive) ---------------------------------
const span=v=>Math.floor(v/COARSE);
const blocksOver=([w,n,e,s])=>{
  const out=[];
  for (let bz=span(n);bz<=span(s-.01);bz++) for (let bx=span(w);bx<=span(e-.01);bx++) out.push([bx,bz]);
  return out;
};
/** Coarse blocks a feature is read from: those nearest its middle, the same list for every tile. */
export function coarseBlocks(box) {
  const list=blocksOver(box),x=(box[0]+box[2])/2/COARSE-.5,z=(box[1]+box[3])/2/COARSE-.5;
  if (list.length<=COARSE_CAP) return list;
  return list.sort((a,b)=>Math.hypot(a[0]-x,a[1]-z)-Math.hypot(b[0]-x,b[1]-z) || a[0]-b[0] || a[1]-b[1]).slice(0,COARSE_CAP);
}

export class FeatureSource {
  /** map: MapSource; imagery: ImagerySource. */
  constructor(map,imagery) {Object.assign(this,{map,imagery});}
  /** Starts the blocks round a tile; call before anything else is known. */
  start(padded,origin,signal) {
    return this.blocks(blocksOver(padded.map((v,i)=>i<2?v-REACH:v+REACH)),origin,signal);
  }
  /** A mosaic block that cannot be had is left out (map.lost): pictures are evidence, never a reason to fail a tile. */
  async blocks(list,origin,signal) {
    let lost=false;
    const out=await Promise.all(list.map(([bx,bz])=>this.imagery.coarse(bx,bz,origin,signal).catch(()=>{signal.throwIfAborted();lost=true;return null;})));
    return Object.assign(new Map(out.filter(Boolean).map(b=>[b.key,b])),{lost});
  }
  /** Whole shapes and the coarse blocks under every feature that reaches far past the tile. */
  async gather({vectors,padded,origin,started,signal,kinds=PREFETCH,view=true,rank}) {
    const first=await started,coarse=new Map(first),context={signal,count(){},rank,forGeo:origin && geoBounds(padded,origin)},wanted=new Set();
    for (const k of kinds) for (const f of vectors[k] ?? []) if (f.id!=null && overlaps(f.box,padded)) wanted.add(String(f.id));
    const shapes=wanted.size?await this.wholeShapes(wanted,padded,origin,context):new Map(),more=new Map();
    const boxes=[...shapes.values()].map(s=>s.box);
    for (const k of kinds) for (const f of vectors[k] ?? []) if (overlaps(f.box,padded) && !shapes.has(String(f.id))) boxes.push(f.box);
    for (const box of boxes) if (Math.max(box[2]-box[0],box[3]-box[1])>FINE_SPAN) for (const b of coarseBlocks(box)) if (!coarse.has(b.join(','))) more.set(b.join(','),b);
    const extra=await this.blocks([...more.values()],origin,signal);
    for (const [k,b] of extra) coarse.set(k,b);
    // What stands round the water, as far as its reflections reach.
    const around=view && vectors.water?.some(f=>overlaps(f.box,padded))?await this.around(padded,origin,context):null;
    return {coarse,shapes,around,lost:Boolean(first?.lost || extra.lost)};
  }
  async around(padded,origin,context) {
    const box=padded.map((v,i)=>i<2?v-VIEW:v+VIEW),out={water:[],woods:[]};
    const {tiles}=await this.map.theme('base',geoBounds(box,origin),context);
    for (const tile of tiles) for (const k of ['water','woods']) for (const p of indexOf(tile,origin)[k]) if (overlaps(p.box,box)) out[k].push(p);
    return out;
  }
  /**
   * Map tiles cut a feature at their borders. The pieces of every wanted one that crosses a border are read from
   * the tiles beyond, so all tiles know one shape: Map(id -> {parts:[{outer,holes}], box, whole}).
   */
  async wholeShapes(wanted,padded,origin,context) {
    const seen=new Map(),found=new Map(),cut=new Set(),read=async box=>{
      const out=await this.map.theme('base',box,context),next=[];
      for (const tile of out.tiles) {
        const name=tile.address.join('/');
        if (seen.has(name)) continue;
        seen.set(name,true);
        const index=indexOf(tile,origin);
        for (const id of wanted) for (const piece of index.get(id) ?? []) {
          if (!found.has(id)) found.set(id,[]);
          found.get(id).push(piece);
          for (const [i,j] of piece.beyond) {cut.add(id);next.push([tile.address[0],tile.address[1]+i,tile.address[2]+j]);}
        }
      }
      return next;
    };
    let frontier=await read(geoBounds(padded,origin)),capped=false;
    while (frontier.length) {
      const list=[...new Map(frontier.map(a=>[a.join('/'),a])).values()].filter(a=>!seen.has(a.join('/'))).sort((a,b)=>a[1]-b[1] || a[2]-b[2]);
      if (seen.size+list.length>TILE_CAP) {capped=true;break;}
      frontier=(await Promise.all(list.map(a=>read(tileBox(a,.2))))).flat();
    }
    const out=new Map();
    for (const id of cut) {
      const parts=found.get(id).sort((a,b)=>a.box[0]-b.box[0] || a.box[1]-b.box[1]),box=[Infinity,Infinity,-Infinity,-Infinity];
      for (const p of parts) for (let k=0;k<4;k++) box[k]=k<2?Math.min(box[k],p.box[k]):Math.max(box[k],p.box[k]);
      out.set(id,{id,parts:parts.map(({outer,holes})=>({outer,holes})),box,whole:!capped});
    }
    return out;
  }
}
function tileBox([z,x,y],inset=0) {
  const n=2**z,lat=row=>Math.atan(Math.sinh(Math.PI*(1-2*row/n)))*180/Math.PI;
  return [(x+inset)/n*360-180,lat(y+1-inset),(x+1-inset)/n*360-180,lat(y+inset)];
}
const indexed=new WeakMap();
const SHAPES=['water','land','land_use','infrastructure'];
const isWater=f=>!/swimming_pool|wetland/.test(f.tags.class),isWood=f=>/^(wood|forest)$/.test(f.tags.class ?? '');
/** Polygons of a map tile by id, with the borders each one crosses, and its water and woods. Worked out one by one, when they are asked for. */
function indexOf(tile,origin) {
  const place=`${origin.centerLat},${origin.centerLon}`,held=indexed.get(tile);
  if (held?.place===place) return held.index;
  const [w,s,e,n]=tileBox(tile.address),made=new Map(),piecesOf=f=>{
    let out=made.get(f);
    if (out) return out;
    made.set(f,out=[]);
    if (f.type===3 && f.tags.id!=null) for (const p of f.geom) {
      const beyond=new Map();
      for (const [lat,lon] of p.outer) for (const [i,j,out] of [[-1,0,lon<w],[1,0,lon>e],[0,-1,lat>n],[0,1,lat<s]]) if (out) beyond.set(`${i},${j}`,[i,j]);
      const outer=p.outer.map(([a,b])=>toWorld(a,b,origin));
      out.push({outer,holes:p.holes.map(h=>h.map(([a,b])=>toWorld(a,b,origin))),box:extent(outer),cls:f.tags.class ?? '',beyond:[...beyond.values()]});
    }
    return out;
  };
  let water,woods;
  const index={
    get:id=>SHAPES.flatMap(layer=>tile[layer]?(byName(tile[layer]).get(id) ?? []).flatMap(piecesOf):[]),
    get water() {return water??=(tile.water ?? []).filter(isWater).flatMap(piecesOf);},
    get woods() {return woods??=SHAPES.slice(1).flatMap(layer=>(tile[layer] ?? []).filter(isWood).flatMap(piecesOf));},
  };
  indexed.set(tile,{place,index});
  return index;
}

// --- reading (pure) -----------------------------------------------------------
/** The lattice step a feature of this size is read with. */
export const stepFor=length=>STEPS.find(s=>length/s<=72) ?? STEPS.at(-1);
const quantile=(list,f)=>list[Math.min(list.length-1,Math.floor(list.length*f))];
export const HUES=['dark','grey','white','green','blue','red','tan','olive'];
/** Broad colour class of a pixel. */
export function hueOf(r,g,b) {
  const max=Math.max(r,g,b),min=Math.min(r,g,b),l=(r+g+b)/3,chroma=(max-min)/Math.max(30,max);
  if (l<46) return 'dark';
  if (chroma<.13) return l>196?'white':'grey';
  if (b>=max-1 && b>r*1.1) return 'blue';
  if (g>=max-1) return r>g*.93?'olive':'green';
  if (r>=max-1 && g<r*.72 && b<r*.72) return 'red';
  return 'tan';
}

export function createEvidence({imagery,coarse,height,shapes,around=null}) {
  const cache=new Map(),readings=new Map(),tone=createTone(coarse);
  // Coarse colour, bilinear between 4 m pixels and across blocks.
  // Blocks by number: the tile's busiest read, which built a string for every texel. A block that is not there is asked
  // for again only once more have come; reads come in runs, so the last answer is tried first.
  const found=new Map(),missed=new Map();
  let lastKey=NaN,last;
  const blockAt=(bx,bz)=>{
    const key=(bx+32768)*65536+bz+32768;
    if (key===lastKey && (last || missed.get(key)===coarse.size)) return last;
    let block=found.get(key);
    if (block===undefined && missed.get(key)!==coarse.size) {
      block=coarse.get(`${bx},${bz}`);
      if (block) found.set(key,block);else missed.set(key,coarse.size);
    }
    lastKey=key;last=block;
    return block;
  };
  const texel=(i,j,out)=>{
    const n=COARSE/COARSE_STEP,bx=Math.floor(i/n),bz=Math.floor(j/n),block=blockAt(bx,bz);
    if (!block) return false;
    const o=((j-bz*n)*n+i-bx*n)*4;
    if (!block.rgb[o+3]) return false;
    out[0]=block.rgb[o];out[1]=block.rgb[o+1];out[2]=block.rgb[o+2];
    return true;
  };
  const q=[0,0,0];
  const coarseColor=(x,z,out=[0,0,0])=>{
    const u=x/COARSE_STEP-.5,v=z/COARSE_STEP-.5,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j;
    out[0]=out[1]=out[2]=0;
    let t=0;
    // The four corners in the same order as ever, without making arrays for them.
    for (let c=0;c<4;c++) {
      const di=c&1,dj=c>>1,k=(di?a:1-a)*(dj?b:1-b);
      if (k>0 && texel(i+di,j+dj,q)) {out[0]+=q[0]*k;out[1]+=q[1]*k;out[2]+=q[2]*k;t+=k;}
    }
    if (t<.4) return null;
    out[0]/=t;out[1]/=t;out[2]/=t;
    return out;
  };
  const shapeOf=f=>{
    const s=f.id!=null && shapes.get(String(f.id));
    return s && f.parts===undefined && overlaps(s.box,f.box,2)?s:{parts:f.parts ?? [f],box:f.box ?? extent(f.outer),whole:true};
  };
  // World-aligned points inside a shape: [[x,z]...], step.
  const points=(shape,step,inset)=>{
    const [w,n,e,s]=shape.box,i0=Math.floor(w/step),j0=Math.floor(n/step),i1=Math.ceil(e/step),j1=Math.ceil(s/step),cols=i1-i0,out=[],mask=new Uint8Array(Math.max(0,cols*(j1-j0)));
    for (const p of shape.parts) for (let j=j0;j<j1;j++) {
      const z=(j+.5)*step,xs=[];
      for (const ring of [p.outer,...(p.holes ?? [])]) for (let a=0,b=ring.length-1;a<ring.length;b=a++) {
        const [ax,az]=ring[b],[bx,bz]=ring[a];
        if ((az>z)!==(bz>z)) xs.push(ax+(bx-ax)*(z-az)/(bz-az));
      }
      xs.sort((a,b)=>a-b);
      for (let k=0;k+1<xs.length;k+=2) for (let i=Math.max(i0,Math.ceil(xs[k]/step-.5));i<i1 && (i+.5)*step<xs[k+1];i++) mask[(j-j0)*cols+i-i0]=1;
    }
    const r=Math.round(inset/step);
    for (let j=j0;j<j1;j++) for (let i=i0;i<i1;i++) {
      const o=(j-j0)*cols+i-i0;
      if (!mask[o]) continue;
      if (r>0 && !(i-r>=i0 && i+r<i1 && j-r>=j0 && j+r<j1 && mask[o-r] && mask[o+r] && mask[o-r*cols] && mask[o+r*cols])) continue;
      out.push([(i+.5)*step,(j+.5)*step]);
    }
    return out;
  };
  /** [{x,z,r,g,b,l,v}] over the whole feature; v (vegetation index) is null where read coarsely. */
  const samples=(feature,{inset=0,step=0}={})=>{
    const key=`s|${feature.kind ?? ''}|${feature.id}|${(feature.box ?? []).map(v=>Math.round(v)).join()}|${inset}|${step}`;
    if (feature.id!=null && cache.has(key)) return cache.get(key);
    const shape=shapeOf(feature),long=Math.max(shape.box[2]-shape.box[0],shape.box[3]-shape.box[1]),fine=long<=FINE_SPAN && Boolean(imagery),list=[],c=[0,0,0];
    const allowed=fine?null:new Set(coarseBlocks(shape.box).map(b=>b.join(',')));
    let asked=0;
    for (const [x,z] of points(shape,step || Math.max(fine?.75:COARSE_STEP,stepFor(long)),inset)) {
      if (allowed && !allowed.has(`${span(x)},${span(z)}`)) continue;
      asked++;
      if (!(fine?imagery.color(x,z,c):coarseColor(x,z,c))) continue;
      list.push({x,z,r:c[0],g:c[1],b:c[2],l:c[0]*.3+c[1]*.59+c[2]*.11,v:fine?imagery.ndvi(x,z):null});
    }
    const out=Object.assign(list,{source:fine?'fine':'coarse',known:asked?list.length/asked:0,whole:shape.whole,box:shape.box});
    if (feature.id!=null) {
      cache.set(key,out);
      readings.set(String(feature.id),{source:out.source,coverage:Math.round(out.known*100)/100,whole:shape.whole,samples:list.length});
    }
    return out;
  };
  const figures=list=>{
    if (list.length<4 || list.known<.85) return null;
    const pick=f=>{const s=list.map(f).sort((a,b)=>a-b);return {p10:quantile(s,.1),p25:quantile(s,.25),p50:quantile(s,.5),p75:quantile(s,.75),p90:quantile(s,.9)};};
    const r=pick(p=>p.r),g=pick(p=>p.g),b=pick(p=>p.b),hues=Object.fromEntries(HUES.map(h=>[h,0]));
    for (const p of list) hues[hueOf(p.r,p.g,p.b)]+=1/list.length;
    const rgb=[r.p50,g.p50,b.p50],max=Math.max(...rgb),infra=list.filter(p=>p.v!=null).map(p=>p.v).sort((a,b)=>a-b);
    let cx=0,cz=0,xx=0,zz=0,xz=0;
    for (const p of list) {cx+=p.x;cz+=p.z;}
    cx/=list.length;cz/=list.length;
    for (const p of list) {xx+=(p.x-cx)**2;zz+=(p.z-cz)**2;xz+=(p.x-cx)*(p.z-cz);}
    return {n:list.length,source:list.source,whole:list.whole,box:list.box,rgb,r,g,b,light:pick(p=>p.l),
      chroma:(max-Math.min(...rgb))/Math.max(30,max),warm:(rgb[0]-rgb[2])/Math.max(30,max),fresh:pick(p=>(p.g-p.r)/Math.max(40,p.g,p.r)),
      ndvi:infra.length>list.length*.8?{p10:quantile(infra,.1),p50:quantile(infra,.5),p90:quantile(infra,.9)}:null,hues,
      centre:[cx,cz],axis:.5*Math.atan2(2*xz,xx-zz)};
  };
  const memo=(key,make)=>{if (!cache.has(key)) cache.set(key,make());return cache.get(key);};
  return {
    /** More of the mosaic, for features a kit gathered for itself. */
    hold(blocks) {for (const [k,b] of blocks) if (!coarse.has(k)) coarse.set(k,b);},
    reading:id=>readings.get(String(id)),
    shape:shapeOf,samples,coarseColor,around,height:(x,z)=>height?.(x,z) ?? null,tone,
    /** Robust figures over a whole polygon, or null where too little of it is known. */
    polygon(feature,options={}) {
      if (feature.id==null) return figures(samples(feature,options));
      return memo(`p|${feature.kind ?? ''}|${feature.id}|${(feature.box ?? []).map(v=>Math.round(v)).join()}|${options.inset ?? 0}|${options.step ?? 0}`,()=>figures(samples(feature,options)));
    },
    /** The same over a strip along a whole line. Lines longer than FINE_SPAN are read at 4 m: too coarse for anything thin. */
    line(id,line,{half=1}={}) {
      return memo(`l|${id}|${half}`,()=>{
        const box=extent(line).map((v,i)=>i<2?v-half:v+half),parts=[];
        for (let i=1;i<line.length;i++) {
          const [ax,az]=line[i-1],[bx,bz]=line[i],l=Math.hypot(bx-ax,bz-az) || 1,ox=(bz-az)/l*half,oz=-(bx-ax)/l*half;
          parts.push({outer:[[ax+ox,az+oz],[bx+ox,bz+oz],[bx-ox,bz-oz],[ax-ox,az-oz]],holes:[]});
        }
        return figures(samples({id:null,parts,box},{step:Math.min(1,half)}));
      });
    },
  };
}
