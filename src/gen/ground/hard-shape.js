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

// Metres. A verge and the walk behind it lie within this of a street's kerb; a yard that opens on to a street goes on past it.
// The yard has some hundred square metres there (cells of 4) within 16 m: a scrap of a corner lawn or a path to a door has not.
const VERGE=7.5,JOIN=7,YARD=25;
/**
 * Clears from `kept` the strips that only run along a street. A walk, the shade of a hedge, dormant grass and what the street's own
 * drawn width leaves out all read as a band of pavement there, and a sheet of it beside the kerb cuts the kerb to pieces. Judged
 * within a few metres of each cell, so that tiles agree. street: metres to a street; reach(mask): metres to its cells; sum(mask): how many
 * of its cells lie about each.
 */
export function beyondVerge(kept,sure,street,reach,sum) {
  const deep=new Uint8Array(kept.length);
  let any=false,strip=false;
  for (let o=0;o<kept.length;o++) if (kept[o]) {if (street[o]>VERGE) {deep[o]=1;any=true;} else strip=true;}
  if (!strip) return;
  let near=null;
  if (any) {
    const count=sum(deep),yard=deep.map((v,o)=>v && count[o]>=YARD?1:0);
    if (yard.includes(1)) near=reach(yard);
  }
  for (let o=0;o<kept.length;o++) if (kept[o] && street[o]<=VERGE && !sure(o) && !(near && near[o]<JOIN)) kept[o]=0;
}

const STEEPEST=.55; // metres of rise to the metre, over 8 m
/** Is the ground at x,z steeper than anybody paves? The grey of a cliff or a cut is no yard. */
export const bank=height=>(x,z)=>Boolean(height) && Math.hypot(height(x+4,z)-height(x-4,z),height(x,z+4)-height(x,z-4))/8>STEEPEST;
