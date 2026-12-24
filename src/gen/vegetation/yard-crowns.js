// In a yard the photograph alone is a poor witness: of 265 crowns it added near homes to what the laser survey had measured, sorted by
// hand in seventy neighbourhoods, seven in ten were mown lawn, shade or a roof edge. There only the likeliest of them are kept, so that
// a yard has about as many trees as the real one. Woods and parks, where a gap costs more than a tree too many, are left alone.
const HOME=700,REACH=13;

/** -> (x,z) => whether a home stands within reach. */
export function homesNear(buildings=[]) {
  const cells=new Map(),size=32;
  for (const b of buildings) {
    if (!b.box || !(b.area<HOME)) continue;
    const [w,n,e,s]=[b.box[0]-REACH,b.box[1]-REACH,b.box[2]+REACH,b.box[3]+REACH];
    for (let i=Math.floor(w/size);i<=Math.floor(e/size);i++) for (let j=Math.floor(n/size);j<=Math.floor(s/size);j++) {
      const k=i*100003+j,list=cells.get(k);
      if (list) list.push([w,n,e,s]);else cells.set(k,[[w,n,e,s]]);
    }
  }
  return (x,z)=>(cells.get(Math.floor(x/size)*100003+Math.floor(z/size)) ?? []).some(b=>x>b[0] && x<b[2] && z>b[1] && z<b[3]);
}

/**
 * Whether a crown only the photo shows is likely a tree: how sure the crown reading is of its cells, how green they are (mown lawn is the
 * greener of the two), its breadth, and whether a measured crown stands right beside it. Fitted on the sorted crowns; it keeps a quarter
 * of them, just over half of those real.
 */
export function likelyCrown({grid,seg},crown,x,z,beside) {
  let score=0,green=0,n=0;
  const r=crown.radius;
  for (let dz=-r;dz<=r;dz+=.5) for (let dx=-r;dx<=r;dx+=.5) {
    if (dx*dx+dz*dz>r*r) continue;
    const k=grid.index(x+dx,z+dz);
    if (k<0) continue;
    score+=seg.score?.[k] ?? seg.mask[k];green+=seg.vegMean[k];n++;
  }
  return !n || 4*score/n-4.5*green/n+3.8*Math.min(1,.4+r*.15)+(beside?.6:0)>5;
}
