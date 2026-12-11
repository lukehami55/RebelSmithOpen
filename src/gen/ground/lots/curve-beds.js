import {corners} from './stalls.js';

// Use the aisle on the approach to the stalls as the local asphalt reference.
// A muted grass strip can have negative NDVI in the same flight as dark paving.
function pavement(row,photo) {
  const values=[];
  for (const p of row.stalls) {
    const d=p.depth/2+2,q=photo(p.x-p.fx*d,p.z-p.fz*d);
    if (q && !q.dark) values.push(q.ndvi);
  }
  if (values.length<3) return;
  return values.sort((a,b)=>a-b)[values.length>>1];
}

// Test one or two pitches at the head stripe. The opposite side may have
// a different pitch and phase. Trim to its actual dividers, never to pixels.
function candidate(p,offset,count,bins,photo,base,open,clear) {
  const {pitch,depth,lot}=p;
  const u=offset*pitch,x=p.x+p.fx*depth/2+p.ux*u,z=p.z+p.fz*depth/2+p.uz*u;
  const at=(a,b)=>[x+p.ux*a+p.fx*b,z+p.uz*a+p.fz*b];
  const along=(a,b)=>(a-x)*p.ux+(b-z)*p.uz;
  const across=(a,b)=>(a-x)*p.fx+(b-z)*p.fz;
  const half=pitch*count/2;
  let lo=-half,hi=half,mate=false,continues=false;
  for (const q of bins.near(x,z,10)) {
    const t=along(q.x,q.z),v=across(q.x,q.z);
    if (Math.abs(v)>depth || Math.abs(t)>pitch*3) continue;
    if (q.lot===lot && q.row?.arc && q.fx*p.fx+q.fz*p.fz<-.97 && Math.abs(v-depth/2)<.6) mate=true;
    if (q.lot===lot && q.row?.arc && t*offset>half && v<0) continues=true;
    if (Math.abs(t)<half-.25 && q.lot===lot && q.row?.arc) {
      // A confirmed continuation beneath a canopy may have green pixels
      // across both heads. Its open aisle and visible rears define the edge.
      if (q.shade) return;
      continue;
    }
    for (const pt of corners(q)) {
      if (t<0) lo=Math.max(lo,along(...pt));
      else hi=Math.min(hi,along(...pt));
    }
  }
  if (!mate || hi-lo<2*half-.95) return;
  const width=hi-lo-.2,mid=(hi+lo)/2;
  let paved=0;
  const support=[],columns=count===1?[-.3,0,.3]:[-.375,-.125,.125,.375];
  for (const side of [-1,1]) {
    let green=0;
    for (let i=0;i<5;i++) for (const j of columns) {
      const pos=at(mid+j*width,side*depth*(i+.5)/5),q=photo(...pos);
      if (!q || !clear(...pos)) return;
      if (open(...pos)) paved++;
      const lift=q.ndvi-base;
      if (lift>.16 || lift>.075 && q.warm && q.sat>.14) green++;
    }
    support.push(green/(5*columns.length));
  }
  // A crown over just one row is common. Only bridge the stripe with
  // support on both sides. A staggered end can have a single-sided nose.
  const [a,b]=support;
  if (!paved || a<.6 || b<.53 && (count===1 || a<.8)) return;
  const paired=b>=.53,[cx,cz]=at(mid,paired?0:-depth/2);
  return {x:cx,z:cz,ux:p.ux,uz:p.uz,width,depth:depth*(paired?2:1)-.3,lot,
    score:width*(a+(paired?b:0)),interior:count===1 && continues};
}

// A narrow break may repeat across the aisle in a single perimeter row.
// Require a pale, warm bed in that bay too. Verge foliage alone is insufficient.
export function oppositeBed(b,bins,photo,clear) {
  for (const p of bins.near(b.x,b.z,19)) {
    if (p.lot!==b.lot || !p.row?.arc || p.angled || p.pitch<b.width-.2) continue;
    const dx=p.x-b.x,dz=p.z-b.z,d=dx*p.fx+dz*p.fz;
    if (d<12 || d>19 || Math.abs(dx*p.ux+dz*p.uz)>.5 || Math.abs(p.ux*b.ux+p.uz*b.uz)<.99) continue;
    const base=pavement(p.row,photo);
    let warm=0;
    for (const u of [-.6,0,.6]) for (const f of [-1,0,1]) {
      const x=p.x+p.fx*f+p.ux*u,z=p.z+p.fz*f+p.uz*u,q=photo(x,z);
      if (clear(x,z) && q?.warm && q.L>90 && q.sat>.14 && q.ndvi>base+.055) warm++;
    }
    if (warm>=7) return {...p,width:p.pitch-.3,depth:p.depth-.3};
  }
}

export function curveBeds(rows,bins,photo,open,clear) {
  const beds=[];
  for (const row of rows) {
    if (!row.arc || !row.head || row.stalls.length<3 || row.stalls[0].angled) continue;
    const base=pavement(row,photo);
    if (!Number.isFinite(base)) continue;
    for (const [i,p] of row.stalls.entries()) {
      const offer=(offset,count)=>{
        const b=candidate(p,offset,count,bins,photo,base,open,clear);
        if (b) beds.push(b);
      };
      // A faint curb can survive as a provisional stall, or it can split
      // both runs. Test the next whole pitch even when no stall survived.
      // Always project from a neighbour so a missing bay and a weakly
      // detected bay produce exactly the same curb on adjoining tiles.
      for (const dir of [-1,1]) {
        const end=!row.stalls[i+dir];
        if (end || row.stalls[i+2*dir]) offer(dir,1);
        if (!end) continue;
        offer(dir*1.5,2);
        offer(dir*.5,2);
      }
    }
  }
  return beds.sort((a,b)=>b.score-a.score);
}
