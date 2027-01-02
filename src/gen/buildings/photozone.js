// Where a roof lies on the photograph. It is pictured up to some metres beside its outline, by the lean of the building and the drift between photograph and map;
// read at the outline, two parts of a roof mix. Evidence only.

/** Reads the photograph at places [[x, z, ...]] moved by dx, dz, and says how much of its colours plain zones leave unexplained. */
export function zoneReader(im,at) {
  const n=at.length,tones=new Float64Array(n*3),rgb=[0,0,0],sum=new Float64Array(20);
  return {
    read(dx,dz) {for (let i=0;i<n;i++) {const q=im.color(at[i][0]+dx,at[i][1]+dz,rgb);for (let k=0;k<3;k++) tones[i*3+k]=q?q[k]:NaN;}},
    /** zone: place -> 0..4, or -1 to leave it out; need: the fewest places per zone, where it matters. What is left, as a middle distance in colour. */
    left(zone,need=null) {
      sum.fill(0);
      let all=0,count=0;
      for (let i=0;i<n;i++) {
        const k=zone(at[i])*4,r=tones[i*3],g=tones[i*3+1],b=tones[i*3+2];
        if (k<0 || r!==r) continue;
        sum[k]++;sum[k+1]+=r;sum[k+2]+=g;sum[k+3]+=b;all+=r*r+g*g+b*b;count++;
      }
      if (count<n*.6 || need?.some((m,k)=>sum[k*4]<m)) return Infinity;
      for (let k=0;k<20;k+=4) if (sum[k]) all-=(sum[k+1]**2+sum[k+2]**2+sum[k+3]**2)/sum[k];
      return Math.sqrt(Math.max(0,all)/count);
    }
  };
}

/** The move up to `far` metres each way, and the one of `ways`, that leaves least: {dx, dz, way, off}. Near ones are preferred a little. ways: [[zone, need]]. */
export function bestShift(reader,ways,far=6) {
  const best=ways.map(()=>null),look=(u,v,r,by,own)=>{
    for (let dx=u-r;dx<=u+r;dx+=by) for (let dz=v-r;dz<=v+r;dz+=by) {
      reader.read(dx,dz);
      const near=1+.012*Math.hypot(dx,dz);
      for (const w of own) {const off=reader.left(...ways[w]),s=off*near;if (off<Infinity && !(best[w]?.s<=s)) best[w]={dx,dz,way:w,off,s};}
    }
  };
  look(0,0,far,2,ways.map((_,w)=>w));
  const first=()=>best.filter(Boolean).sort((a,b)=>a.s-b.s)[0] ?? null,b=first();
  if (b) look(b.dx,b.dz,1,1,ways.map((_,w)=>w));
  return first();
}
