// Where people may walk: mapped walks, less the stretches that run along a roadway or through a lot. Crossing one is fine.
const STEP=2,ACROSS=26;

/** walks: [[x,z]...]. surfaceAt(x,z). Keeps what is off the pavement and crossings no longer than a wide street. */
export function openWalks(walks,surfaceAt) {
  const out=[];
  for (const line of walks) {
    const pts=[];
    for (let i=0;i<line.length;i++) {
      if (i) {const [a,b]=[line[i-1],line[i]],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(l/STEP);for (let k=1;k<n;k++) pts.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n]);}
      pts.push(line[i]);
    }
    const on=pts.map(([x,z])=>/^(road|parking)$/.test(surfaceAt(x,z)));
    let run=[];
    const flush=()=>{if (run.length>3) out.push(run.filter((p,i)=>i%3===0 || i===run.length-1));run=[];};
    for (let i=0;i<pts.length;) {
      if (!on[i]) {run.push(pts[i++]);continue;}
      let j=i,l=0;
      while (j<pts.length && on[j]) {if (j>i) l+=Math.hypot(pts[j][0]-pts[j-1][0],pts[j][1]-pts[j-1][1]);j++;}
      if (l>ACROSS || i===0 || j===pts.length) flush();else run.push(...pts.slice(i,j));
      i=j;
    }
    flush();
  }
  return out;
}
