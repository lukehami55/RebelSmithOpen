// Ground in the colour of the rock under it. A steep place far off is a face too, though no face is built there, and in dry country the
// earth of every bare slope is the rock's own crumbs. One reading serves a tile and the distant patch it takes the place of: the same
// coarse picture, slopes taken over sixteen metres, on nodes fixed in the world.
import {regionAt} from '../../core/region.js';
import {toGeo} from '../../data/geography.js';
import {kindAt} from './find.js';
import {ROCKS,toneOf} from './kinds.js';

const ramp=(v,a,b)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t);};
const NODE=8,WIDE=64,SLOPE=8,DEG=180/Math.PI,TILE=256,LAYERED=/^(limestone|shale)$/;
/** How green a spot of the coarse picture is, 0..1; woods are dark in it. */
const leafy=([r,g,b])=>{const s=r+g+b+1;return Math.max(ramp((2*g-r-b)/s,.015,.09),1-ramp(s,120,210));};

/**
 * height(x,z), color(x,z,out) (falsy where unknown), origin. size: texels across the box. -> null | Uint8 RGBA: the root of the tone, and
 * how much of the ground has it: up to 127 for jointed rock, from 128 for bedded.
 */
export function rockCountry({height,color,origin},[w,n,e,s],size) {
  if (!origin?.mPerDegLat || !color) return null;
  const c0=Math.floor(w/NODE),r0=Math.floor(n/NODE),cols=Math.ceil(e/NODE)-c0+1,rows=Math.ceil(s/NODE)-r0+1,rgb=[0,0,0],dryAt=new Map(),look=new Map();
  const slopeAt=(x,z)=>Math.hypot(height(x+SLOPE,z)-height(x-SLOPE,z),height(x,z+SLOPE)-height(x,z-SLOPE))/(2*SLOPE);
  const arid=(x,z)=>{
    const i=Math.floor(x/TILE),j=Math.floor(z/TILE),key=i*65536+j;
    if (!dryAt.has(key)) {const cx=(i+.5)*TILE,cz=(j+.5)*TILE;dryAt.set(key,regionAt(...toGeo(cx,cz,origin),height(cx,cz)).arid);}
    return dryAt.get(key);
  };
  // Kind and tone of a wide square, from the bare slopes in and about it.
  const wide=(i,j)=>{
    const key=i*65536+j;
    let q=look.get(key);
    if (q!==undefined) return q;
    const x=i*WIDE,z=j*WIDE;
    let kind=kindAt(origin,x,z),r=0,g=0,b=0,k=0;
    if (!kind || !ROCKS[kind]) {look.set(key,null);return null;}
    for (let v=-56;v<=56;v+=16) for (let u=-56;u<=56;u+=16) {
      if (!color(x+u,z+v,rgb) || leafy(rgb)>.4 || slopeAt(x+u,z+v)<.2) continue;
      r+=(rgb[0]/255)**2.2;g+=(rgb[1]/255)**2.2;b+=(rgb[2]/255)**2.2;k++;
    }
    if (LAYERED.test(kind) && k && r/(r+g+b)>.44) kind='sandstone'; // as the faces themselves are read (find.js)
    const rock=ROCKS[kind];
    q={rock,tone:k>2?toneOf(rock,r/k,g/k,b/k):rock.tones[0]};
    look.set(key,q);
    return q;
  };
  const node=new Float32Array(cols*rows*4);
  let any=false;
  for (let j=0;j<rows;j++) for (let i=0;i<cols;i++) {
    const x=(c0+i)*NODE,z=(r0+j)*NODE,o=(j*cols+i)*4,u=x/WIDE,v=z/WIDE,I=Math.floor(u),J=Math.floor(v),near=wide(Math.round(u),Math.round(v));
    if (!near) continue;
    const a=ramp(u-I,0,1),b=ramp(v-J,0,1);
    for (const [q,k] of [[wide(I,J),(1-a)*(1-b)],[wide(I+1,J),a*(1-b)],[wide(I,J+1),(1-a)*b],[wide(I+1,J+1),a*b]]) for (let c=0;c<3;c++) node[o+c]+=(q ?? near).tone[c]*k;
    node[o+3]=near.rock.layered?1:0;
    const slope=slopeAt(x,z);
    if (slope<.06 || !color(x,z,rgb)) continue;
    const green=leafy(rgb),deg=Math.atan(slope)*DEG,dry=arid(x,z),from=near.rock.stand-(dry?3:1)+green*(dry?7:11);
    // Sixteen metres lay a wall back: what is a face within the tile looks a good deal gentler here.
    const amount=Math.max(ramp(deg,from-15,from-3),dry?.7*ramp(deg,3.5,15)*(1-green):0);
    if (amount>.03) {any=true;node[o+3]+=amount*.996;}
  }
  if (!any) return null;
  const out=new Uint8Array(size*size*4),step=(e-w)/size;
  for (let q=0,o=0;q<size;q++) for (let p=0;p<size;p++,o+=4) {
    const u=(w+(p+.5)*step)/NODE-c0,v=(n+(q+.5)*step)/NODE-r0,i=Math.min(cols-2,Math.floor(u)),j=Math.min(rows-2,Math.floor(v)),a=u-i,b=v-j,k=(j*cols+i)*4,k2=k+cols*4;
    const mix=c=>(node[k+c]*(1-a)+node[k+4+c]*a)*(1-b)+(node[k2+c]*(1-a)+node[k2+4+c]*a)*b;
    for (let c=0;c<3;c++) out[o+c]=Math.round(255*Math.sqrt(Math.min(1,mix(c))));
    // Whether it is bedded is the nearest node's to say; how much of it shows is read between them.
    const bedded=node[((v-j>.5?j+1:j)*cols+(u-i>.5?i+1:i))*4+3]>=1?1:0,part=c=>node[c+3]-(node[c+3]>=1?1:0);
    const amount=(part(k)*(1-a)+part(k+4)*a)*(1-b)+(part(k2)*(1-a)+part(k2+4)*a)*b;
    out[o+3]=Math.round(amount*127)+(bedded?128:0);
  }
  return out;
}
