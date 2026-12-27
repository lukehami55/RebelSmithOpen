// Ground in the colour of the rock under it. A steep place far off is a face too, though no face is built there, and in dry country the
// earth of every bare slope is the rock's own crumbs. One reading serves a tile and the distant patch it takes the place of: the same
// coarse picture, slopes taken over sixteen metres, on nodes fixed in the world.
import {regionAt} from '../../core/region.js';
import {toGeo} from '../../data/geography.js';
import {anchorOf} from '../../core/anchor.js';
import {countryRock} from './find.js';
import {ROCKS,tonesOf} from './kinds.js';

const ramp=(v,a,b)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t);};
const NODE=8,WIDE=64,SLOPE=8,DEG=180/Math.PI,TILE=256,LAYERED=/^(limestone|shale)$/;
/** How green a spot of the coarse picture is, 0..1; woods are dark in it. */
const green=([r,g,b])=>ramp((2*g-r-b)/(r+g+b+1),.015,.09),leafy=c=>Math.max(green(c),1-ramp(c[0]+c[1]+c[2],120,210));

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
  const a0=anchorOf(origin),seen=new Map();
  // What the bare slopes of a wide square look like: sums and their number.
  const slopes=(i,j)=>{
    const key=i*65536+j;
    let q=seen.get(key);
    if (q) return q;
    q=[0,0,0,0];
    const dry=arid(i*WIDE,j*WIDE); // where no wood stands, dark is a wall in its own shade
    for (let v=-28;v<=28;v+=14) for (let u=-28;u<=28;u+=14) {
      const x=i*WIDE+u,z=j*WIDE+v;
      const steep=slopeAt(x,z);
      if (steep<.2 || !color(x,z,rgb) || (dry?rgb[0]+rgb[1]+rgb[2]<110?1:green(rgb):leafy(rgb))>.4) continue;
      const k=.04+ramp(steep,.35,.7); // the wall says what the rock is, not the sand before it
      for (let c=0;c<3;c++) q[c]+=k*(rgb[c]/255)**2.2;
      q[3]+=k;
    }
    seen.set(key,q);
    return q;
  };
  // Kind and tone of a wide square, from those of it and the squares about it: tones pass into one another over some hundred metres.
  const wide=(i,j)=>{
    const key=i*65536+j;
    let q=look.get(key);
    if (q!==undefined) return q;
    const x=i*WIDE,z=j*WIDE;
    const kind=countryRock(origin,a0,x,z),sum=[0,0,0,0];
    if (!kind || !ROCKS[kind]) {look.set(key,null);return null;}
    for (let v=-2;v<=2;v++) for (let u=-2;u<=2;u++) {const s=slopes(i+u,j+v),k=(3-Math.abs(u))*(3-Math.abs(v));for (let c=0;c<4;c++) sum[c]+=s[c]*k;}
    const [r,g,b]=sum,rock=ROCKS[kind];
    q={rock,tone:sum[3]>.1?tonesOf(rock,r/sum[3],g/sum[3],b/sum[3]):rock.tones[0]};
    // Of layered rocks mapped together the red one is the sandstone (find.js), here by degrees.
    const red=LAYERED.test(kind) && sum[3]>.1?ramp(r/(r+g+b),.41,.47):0;
    if (red) {const t=tonesOf(ROCKS.sandstone,r/sum[3],g/sum[3],b/sum[3]);q.tone=q.tone.map((v,c)=>v+(t[c]-v)*red);}
    look.set(key,q);
    return q;
  };
  // Blocks thrown down under a cliff (talus.js) lie at 23 to 43 degrees with nothing green on them, and wide: most places about it are the same.
  const thrown=new Map(),blocks=(i,j)=>{
    const key=i*65536+j;
    let q=thrown.get(key);
    if (q===undefined) {
      const g=slopeAt(i*NODE,j*NODE);
      q=g>.4 && g<1.05 && color(i*NODE,j*NODE,rgb) && leafy(rgb)<.3 && (rgb[0]-rgb[2])/(rgb[0]+rgb[1]+rgb[2])<.12?1:0;
      thrown.set(key,q);
    }
    return q;
  };
  const field=(i,j)=>{
    if (!blocks(i,j)) return 0;
    let n=0;
    for (let v=-1;v<=1;v++) for (let u=-1;u<=1;u++) n+=blocks(i+u,j+v);
    return ramp(n,3,7);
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
    const leaf=leafy(rgb),deg=Math.atan(slope)*DEG,dry=arid(x,z),from=near.rock.stand-(dry?3:1)+leaf*(dry?7:11);
    // Sixteen metres lay a wall back: what is a face within the tile looks a good deal gentler here.
    const amount=Math.max(dry?ramp(deg,from-23,from-11):ramp(deg,from-15,from-3),dry?.7*ramp(deg,3.5,15)*(1-leaf):0);
    const shown=dry || near.rock===ROCKS.shale?amount:Math.max(amount,.97*field(c0+i,r0+j));
    if (shown>.03) {any=true;node[o+3]+=shown*.996;}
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
/** Within a tile the ground that shows between the blocks of its faces is rock too, whatever the wide slopes say, and so is
 * what stands too steep for any earth. plan: planRock's, or null. */
export function bareAmong(out,plan,height,[w,n,e],size) {
  if (!out || !plan) return out;
  const step=(e-w)/size;
  for (let q=0,o=3;q<size;q++) for (let p=0;p<size;p++,o+=4) {
    const x=w+(p+.5)*step,z=n+(q+.5)*step,b=Math.max(ramp(plan.bare(x,z),.15,.5),ramp(Math.hypot(height(x+2,z)-height(x-2,z),height(x,z+2)-height(x,z-2))/4,.85,1.15));
    if (b>.02) out[o]=out[o]&128|Math.max(out[o]&127,Math.round(127*b));
  }
  return out;
}
