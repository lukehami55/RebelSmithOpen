// Pictures read in bulk. The same numbers imagerySampler gives, both bands in one look, with no closure per point: kits read
// hundreds of thousands of points a tile. Anything that only looks like an imagery sampler (tests, the far mosaic) is asked point by point.
import {missingTap} from '../../data/imagery.js';
const BLOCK=512,readers=new WeakMap();

/**
 * A reader of one picture: at(x,z) -> true where the colour is known, left in r, g, b; v holds the infrared index and nir near infrared (NaN where unknown).
 * colour(x,z) reads the colour alone. Numbers stay until the next read.
 */
export function pixelReader(imagery) {
  let held=readers.get(imagery);
  if (!held) readers.set(imagery,held=imagery.blocks?.size && [...imagery.blocks.values()].every(b=>b.rgb && b.cir && b.size)?new BlockReader(imagery):new PointReader(imagery));
  return held;
}
class PointReader {
  constructor(imagery) {this.imagery=imagery;this.r=this.g=this.b=this.v=this.nir=0;this.c=[0,0,0];}
  at(x,z) {this.v=this.imagery.ndvi(x,z) ?? NaN;this.nir=this.imagery.nir?.(x,z) ?? NaN;return this.colour(x,z);}
  colour(x,z) {
    const c=this.c;
    if (!this.imagery.color(x,z,c)) return false;
    this.r=c[0];this.g=c[1];this.b=c[2];
    return true;
  }
}
class BlockReader {
  constructor(imagery) {
    this.blocks=imagery.blocks;
    this.r=this.g=this.b=this.v=this.nir=0;
    this.bx=this.bz=NaN;this.held=false;this.rgb=this.cir=null;this.west=this.north=this.ku=this.kv=0;this.size=0;
  }
  find(cx,cz) {
    this.bx=cx;this.bz=cz;
    const block=this.blocks.get(`${cx},${cz}`);
    this.held=Boolean(block);
    if (!block) return;
    const [w,n,e,s]=block.bounds;
    this.size=block.size;this.west=w;this.north=n;this.ku=block.size/(e-w);this.kv=block.size/(s-n);
    this.masked=block.masked;this.rgb=block.rgb;this.cir=block.cir;
  }
  at(x,z) {
    const cx=Math.floor(x/BLOCK),cz=Math.floor(z/BLOCK);
    if (cx!==this.bx || cz!==this.bz) this.find(cx,cz);
    if (!this.held) {this.v=this.nir=NaN;return false;}
    const rgb=this.rgb,cir=this.cir,size=this.size,u=(x-this.west)*this.ku-.5,v=(z-this.north)*this.kv-.5,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,o=(j*size+i)*4,q=o+size*4,c=1-a,d=1-b;
    if (this.masked && missingTap(rgb,o,q,a,b)) {this.v=this.nir=NaN;return false;}
    this.r=(rgb[o]*c+rgb[o+4]*a)*d+(rgb[q]*c+rgb[q+4]*a)*b;
    this.g=(rgb[o+1]*c+rgb[o+5]*a)*d+(rgb[q+1]*c+rgb[q+5]*a)*b;
    this.b=(rgb[o+2]*c+rgb[o+6]*a)*d+(rgb[q+2]*c+rgb[q+6]*a)*b;
    const nir=(cir[o]*c+cir[o+4]*a)*d+(cir[q]*c+cir[q+4]*a)*b,red=(cir[o+1]*c+cir[o+5]*a)*d+(cir[q+1]*c+cir[q+5]*a)*b;
    this.nir=nir;this.v=(nir-red)/(nir+red+1);
    return true;
  }
  colour(x,z) {
    const cx=Math.floor(x/BLOCK),cz=Math.floor(z/BLOCK);
    if (cx!==this.bx || cz!==this.bz) this.find(cx,cz);
    if (!this.held) return false;
    const rgb=this.rgb,size=this.size,u=(x-this.west)*this.ku-.5,v=(z-this.north)*this.kv-.5,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,o=(j*size+i)*4,q=o+size*4,c=1-a,d=1-b;
    if (this.masked && missingTap(rgb,o,q,a,b)) {this.v=this.nir=NaN;return false;}
    this.r=(rgb[o]*c+rgb[o+4]*a)*d+(rgb[q]*c+rgb[q+4]*a)*b;
    this.g=(rgb[o+1]*c+rgb[o+5]*a)*d+(rgb[q+1]*c+rgb[q+5]*a)*b;
    this.b=(rgb[o+2]*c+rgb[o+6]*a)*d+(rgb[q+2]*c+rgb[q+6]*a)*b;
    return true;
  }
}

const lattices=new WeakMap();
/** Every metre of a window (every `step` metres: the cells of a grid of that step), at cell centres, kept as long as the picture:
 *  {cols, rows, r, g, b, v (NaN unknown), known Uint8}. */
export function metres(imagery,[w,n,e,s],step=1) {
  let list=lattices.get(imagery);
  if (!list) lattices.set(imagery,list=[]);
  const cols=Math.round((e-w)/step),rows=Math.round((s-n)/step),size=cols*rows;
  for (const l of list) if (l.w===w && l.n===n && l.cols===cols && l.rows===rows && l.step===step) return l;
  const out={w,n,cols,rows,step,r:new Float64Array(size),g:new Float64Array(size),b:new Float64Array(size),v:new Float64Array(size),known:new Uint8Array(size)},p=pixelReader(imagery);
  for (let j=0,o=0;j<rows;j++) for (let i=0;i<cols;i++,o++) {
    if (p.at(w+(i+.5)*step,n+(j+.5)*step)) {out.known[o]=1;out.r[o]=p.r;out.g[o]=p.g;out.b[o]=p.b;}
    out.v[o]=p.v;
  }
  list.push(out);
  return out;
}

/**
 * What a kit finds in one cell of the world by looking at the pictures alone, kept for the tiles that look there after it.
 * box: all the ground looked at. Holds while the very same photograph blocks are in hand.
 */
const finds=new WeakMap();
export function oncePerPicture(imagery,name,box,find) {
  if (!imagery.blocks?.get) return find();
  const under=[];
  for (let j=Math.floor(box[1]/BLOCK);j*BLOCK<box[3];j++) for (let i=Math.floor(box[0]/BLOCK);i*BLOCK<box[2];i++) under.push(imagery.blocks.get(`${i},${j}`) ?? null);
  const first=under.find(Boolean);
  if (!first) return find();
  let store=finds.get(first);
  if (!store) finds.set(first,store=new Map());
  const had=store.get(name);
  if (had && had.under.length===under.length && had.under.every((b,k)=>(b?.deref() ?? null)===under[k])) return had.value;
  const value=find();
  store.set(name,{under:under.map(b=>b && new WeakRef(b)),value});
  return value;
}
