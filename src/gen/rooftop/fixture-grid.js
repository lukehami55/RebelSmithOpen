import {fits,bounds} from './geometry.js';
import {water} from './raster.js';

const median=a=>a.sort((p,q)=>p-q)[a.length>>1];
function lattice(points,key,cross) {
  const stripes=new Map(),votes=Array.from({length:31},()=>[]);
  for (const p of points) {
    const row=Math.floor(p[cross]/2);
    for (let r=row-1;r<=row+1;r++) for (const q of stripes.get(r) ?? []) {
      const gap=Math.abs(p[key]-q[key]);
      if (Math.abs(p[cross]-q[cross])<=1.8 && gap>=6 && gap<=29) votes[Math.round(gap)].push(gap);
    }
    if (!stripes.has(row)) stripes.set(row,[]);
    stripes.get(row).push(p);
  }
  const best=votes.reduce((a,b)=>b.length>a.length?b:a);
  if (best.length<3) return null;
  const pitch=median(best),bins=Math.ceil(pitch*4),hist=new Uint16Array(bins);
  for (const p of points) {
    const phase=(p[key]/pitch%1+1)%1;
    hist[Math.floor(phase*bins)%bins]++;
  }
  let count=0,origin=0;
  const reach=Math.floor(1.65*bins/pitch);
  for (let i=0;i<bins;i++) {
    let n=0;for (let j=-reach;j<=reach;j++) n+=hist[(i+j+bins)%bins];
    if (n>count) {origin=(i+.5)*pitch/bins;count=n;}
  }
  const near=x=>Math.abs((x-origin)/pitch-Math.round((x-origin)/pitch))*pitch<1.65;
  return count>=6?{pitch,origin,near}:null;
}

// Two independent repeats establish the pitch. Extend along evidenced rows
// and columns while the roof tone still agrees with the sampled deck.
export function completeGrid(points,out,im,f,local,holes) {
  if (points.length<8) return;
  const [u0,v0,u1,v1]=bounds(local);
  for (const bright of [true,false]) {
    const group=points.filter(q=>q.bright===bright && !q.bump && q.w*q.d<27);
    if (group.length<8) continue;
    const a=lattice(group,'u','v'),b=lattice(group,'v','u');if (!a || !b) continue;
    const grid=group.filter(q=>a.near(q.u) && b.near(q.v));if (grid.length<7) continue;
    const w=median(grid.map(q=>q.w)),d=median(grid.map(q=>q.d));
    const type=w*d<7 && (bright || grid.filter(q=>q.pearl).length>grid.length/2)?'skylight':'hvac';
    const scratch=[],tone=(u,v)=>{const c=im.color(f.cx+u*f.c-v*f.s,f.cz+u*f.s+v*f.c,scratch);return c?(c[0]+2*c[1]+c[2])/4:null;};
    const cells=new Set(),rows=new Map(),cols=new Map(),edges=[],known=new Set(out.map(q=>q.x+','+q.z));
    for (const q of grid) {
      const i=Math.round((q.u-a.origin)/a.pitch),j=Math.round((q.v-b.origin)/b.pitch);
      cells.add(i+','+j);rows.set(j,(rows.get(j) ?? 0)+1);cols.set(i,(cols.get(i) ?? 0)+1);
      const l=tone(q.u+w/2+1,q.v);if (l!=null) edges.push(l);
      if (!known.has(q.x+','+q.z)) out.push({...q,type});
    }
    if (!edges.length || cells.size<7) continue;
    const bg=median(edges);
    for (let j=Math.ceil((v0-b.origin)/b.pitch);j*b.pitch+b.origin<v1;j++) for (let i=Math.ceil((u0-a.origin)/a.pitch);i*a.pitch+a.origin<u1;i++) {
      if (cells.has(i+','+j) || !(rows.get(j)>=2 && cols.get(i)>=2)) continue;
      const u=a.origin+i*a.pitch,v=b.origin+j*b.pitch,[x,z]=f.world(u,v);
      const c=im.color(x,z,scratch);
      if (!c || (im.ndvi?.(x,z) ?? 0)>.16 || water(c)) continue;
      const mid=(c[0]+2*c[1]+c[2])/4;
      const edge=[tone(u-w/2-1,v),tone(u+w/2+1,v),tone(u,v+d/2+1),tone(u,v-d/2-1)];
      if (edge.some(c=>c==null)) continue;
      const surrounding=median(edge);
      if (Math.abs(surrounding-bg)>18 || (mid-surrounding)*(bright?1:-1)<-2 || !fits(u,v,w,d,0,local,holes,1)) continue;
      out.push({type,x,z,u,v,w,d,angle:f.angle,bright,confidence:.83});
    }
  }
}
