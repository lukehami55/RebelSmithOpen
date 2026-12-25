import {samples} from '../../core/line.js';
import {overlaps} from '../../data/geography.js';
import {readEvidence} from './evidence.js';

// The ground-level road shader reads the same age at texel centres (layer 2,
// green). Off roads this channel can instead describe a crop's direction.
export function roadWearAt(cover,x,z) {
  if (!cover?.data) return 120/255;
  const {data,size,bounds:[w,n,e,s]}=cover;
  const u=Math.max(0,Math.min(size-1,(x-w)*size/(e-w)-.5)),v=Math.max(0,Math.min(size-1,(z-n)*size/(s-n)-.5));
  const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,o=(2*size*size+j*size+i)*4+1;
  const dx=i+1<size?4:0,dz=j+1<size?size*4:0;
  return ((data[o]*(1-a)+data[o+dx]*a)*(1-b)+(data[o+dz]*(1-a)+data[o+dz+dx]*a)*b)/255;
}

/** The lane sheet (gen/roads/sections.js) is laid before the pavement's age is read: its green byte is filled in here, save on a bridge, which says its own. */
export function sheetAge(packet,cover) {
  if (packet) for (let i=0,p=packet.position,n=p.length/3;i<n;i++) if (!packet.color[i*4+1]) packet.color[i*4+1]=Math.round(255*roadWearAt(cover,p[i*3],p[i*3+2]));
}

// A darker strip along a lane can be a reinstatement. Demand a run, neutral
// colours on both sides, and a lighter control on the same cross section.
// Leave paint, deep shadows, single cars and newly laid roads alone.
function grey(ev,x,z) {
  const p=ev.pixels;
  if (!p.at(x,z)) return 0;
  // A cold block's calibration also uses the shared pixel reader.
  const {r,g,b,v}=p,stats=ev.stats(x,z);
  if (!(v<stats.paved+.25*(stats.green-stats.paved))) return 0;
  const top=Math.max(r,g,b),l=(r+2*g+b)/4;
  return top-Math.min(r,g,b)<.17*top && l>84 && l<199?l:0;
}

// Only ordinary two-way streets have this simple lane layout. Sample from
// the edge's ends, never a tile boundary, with room for the full vote.
export function repairStrips(tile,age,bounds,size) {
  const ev=readEvidence(tile);
  if (!ev || !tile.surfaceAt || !tile.network) return;
  const [w,n,e,s]=bounds;
  for (const edge of tile.network.edges) {
    if (edge.bridge || edge.tunnel || edge.oneway || edge.half<2.9 || edge.half>5 ||
        (edge.lanes && (edge.lanes[0]!==1 || edge.lanes[1]!==1)) ||
        !/^(residential|tertiary|unclassified)$/.test(edge.cls) || edge.length<22 ||
        edge.surface && !/^(asphalt|paved)$/.test(edge.surface) || !overlaps(edge.box,bounds,7)) continue;
    const line=samples(edge.points,1.25),offset=Math.min(2,edge.half*.46);
    const votes=new Int8Array(line.length);
    for (let i=4;i<line.length-4;i++) {
      const {x,z,dx,dz}=line[i];
      if (x<w-9 || x>e+9 || z<n-9 || z>s+9) continue;
      const left=grey(ev,x+dz*offset,z-dx*offset),right=grey(ev,x-dz*offset,z+dx*offset);
      const d=left-right;
      if (Math.abs(d)>=10 && Math.abs(d)<46) votes[i]=Math.sign(d);
    }
    for (let i=5;i<line.length-5;i++) {
      let sum=0;
      for (let j=i-2;j<=i+2;j++) sum+=votes[j];
      if (Math.abs(sum)<4) continue;
      const {x,z,dx,dz}=line[i],o=offset*Math.sign(sum),cx=x-dz*o,cz=z+dx*o;
      for (let r=Math.max(0,Math.floor(cz-n-2));r<Math.min(size,cz-n+2);r++)
        for (let k=Math.max(0,Math.floor(cx-w-2));k<Math.min(size,cx-w+2);k++) {
          const q=r*size+k,px=w+k+.5,pz=n+r+.5,u=px-cx,v=pz-cz;
          if (age[q]<132 || Math.abs(u*dx+v*dz)>1.35 || Math.abs(v*dx-u*dz)>.98 || tile.surfaceAt(px,pz)!=='road') continue;
          age[q]=96;
        }
    }
  }
}
