// Which patches of seen pavement have a shape pavement has. A patch that is small and stands by itself is a worn lawn, dead
// leaves or a shadow: what is small must meet what is paved or built along a fair share of its outline,
// or be broad and beyond doubt. Patches longer than
// the tiles' shared ground can show whole are never judged, so that both tiles of a seam answer alike.

// Cells of 2 m.
const LONG=22,MEET=3.2,SHARE=.2,BROAD=70,SURE=.8;
/** Clears from `kept` what stands alone. sure(o): mapped; away: metres to pavement; score: 0..1. */
export function believable(kept,sure,away,score,C,R) {
  const seen=new Uint8Array(kept.length),queue=new Int32Array(kept.length);
  for (let s=0;s<kept.length;s++) {
    if (!kept[s] || seen[s]) continue;
    let n=1,x0=C,x1=0,z0=R,z1=0,edge=0,meets=0,total=0,mapped=false;
    queue[0]=s;seen[s]=1;
    for (let k=0;k<n;k++) {
      const o=queue[k],x=o%C,z=(o-x)/C;
      x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z);
      if (sure(o)) mapped=true;
      total+=score[o];
      let rim=false;
      for (let d=0;d<4;d++) {
        if (d===0?x===0:d===1?x===C-1:d===2?z===0:z===R-1) continue;
        const q=d===0?o-1:d===1?o+1:d===2?o-C:o+C;
        if (!kept[q]) {rim=true;continue;}
        if (!seen[q]) {seen[q]=1;queue[n++]=q;}
      }
      if (rim) {edge++;if (away[o]<MEET) meets++;}
    }
    if (mapped || x0===0 || z0===0 || x1===C-1 || z1===R-1 || x1-x0>=LONG || z1-z0>=LONG || meets>=edge*SHARE || n>=BROAD && total>=n*SURE) continue;
    for (let k=0;k<n;k++) kept[queue[k]]=0;
  }
}
