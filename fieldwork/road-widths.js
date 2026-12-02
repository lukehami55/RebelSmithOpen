const maxEdgeSlope=.18;

export function roadWidths(road,records) {
  const half=road.width*.5;
  const widths=road.stations.map(()=>[half,half]);
  for (const [i,left,right] of records) widths[i]=[left,right];
  return widths;
}

// Fit independent edge corrections in metres along the alignment. Keep the
// map width wherever the image leaves the road edge unresolved.
export function fitRoadWidths(road,records,bounds) {
  if (!records.length) return [];
  const {stations,width}=road, half=width*.5;
  const chainage=[0];
  for (let i=1;i<stations.length;i++) {
    const [x,z]=stations[i], [a,b]=stations[i-1];
    chainage.push(chainage.at(-1)+Math.hypot(x-a,z-b));
  }
  const [west,north,east,south]=bounds;
  // Leave the full road cross section at map width at the boundary so a
  // neighbouring chunk can join it even when its imagery is unavailable.
  const reach=(half+3.4)*1.45+4;
  const junctions=road.junctionClearance ?? [];
  const clearance=stations.map(([x,z],i)=>junctions.reduce((room,[index,margin])=>
    Math.min(room,Math.abs(chainage[i]-chainage[index])-margin-3.5),
  Math.min(x-west,east-x,z-north,south-z)-reach));
  const fits=new Map();

  for (const side of [1,2]) {
    const score=side+2, other=3-side;
    const observed=records.filter(record=>record[score]!=null);
    for (let start=0;start<observed.length;) {
      let end=start+1;
      const direction=Math.sign(observed[start][side]-half);
      for (;end<observed.length;end++) {
        const a=observed[end-1],b=observed[end];
        if (b[0]-a[0]>2 || chainage[b[0]]-chainage[a[0]]>6.4 || Math.sign(b[side]-half)!==direction) break;
      }
      const run=observed.slice(start,end);
      start=end;
      const first=run[0][0], last=run.at(-1)[0];
      const average=run.reduce((sum,r)=>sum+Math.abs(r[side]-half),0)/run.length;
      const paired=run.filter(r=>r[other+2]!=null && Math.sign(r[other]-half)===direction).length;
      const largeUnpaired=average>=1.85 && paired<run.length*.67;
      if (run.length<3 || chainage[last]-chainage[first]<(largeUnpaired?13.5:5.5)) continue;

      const entry=(chainage[first-1]+chainage[first])*.5;
      const exit=(chainage[last]+chainage[last+1])*.5;
      const offsets=[];
      for (let i=first,next=1;i<=last;i++) {
        while (run[next][0]<i) next++;
        const a=run[next-1], b=run[next];
        const t=(chainage[i]-chainage[a[0]])/(chainage[b[0]]-chainage[a[0]]);
        const observedShift=Math.abs(a[side]+(b[side]-a[side])*t-half);
        const transition=Math.min(chainage[i]-entry,exit-chainage[i],clearance[i]);
        const shift=Math.min(observedShift,maxEdgeSlope*Math.max(0,transition));
        const previous=offsets.at(-1)?.shift ?? 0;
        const stepped=Math.min(shift,previous+maxEdgeSlope*(chainage[i]-chainage[i-1]));
        offsets.push({shift:stepped,confidence:a[score]+(b[score]-a[score])*t});
      }
      let following=0;
      for (let i=last;i>=first;i--) {
        const {shift,confidence}=offsets[i-first];
        following=Math.min(shift,following+maxEdgeSlope*(chainage[i+1]-chainage[i]));
        if (following<.025) continue;
        const result=fits.get(i) ?? [i,half,half,null,null];
        result[side]=half+direction*Math.floor(following*100)/100;
        result[score]=Math.round(confidence*1000)/1000;
        fits.set(i,result);
      }
    }
  }
  return [...fits.values()].sort((a,b)=>a[0]-b[0]);
}
