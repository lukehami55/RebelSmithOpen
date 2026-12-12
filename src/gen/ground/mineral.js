// Bare plots are often the largest grey object in a dry block. Correcting for
// the block's average cast then makes the earth itself look like pavement.
// Check the original channel differences on sunlit, non-green ground.
import {boxSum,YARD} from './hard-read.js';
import {fillPolygon} from './raster.js';

export function mineral(r,g,b) {
  return r>105 && r<206 && r-g>1.5 && r-b>Math.max(10,.08*r);
}

// A local vote rather than the connected component's mean: an entire parcel
// need not fit in a tile, and a narrow entrance cannot vote for the interior.
export function dryPlots(grid,px,seeds,{zones,nearBuildings}) {
  const {cols,rows,data}=grid;
  const vote=new Uint8Array(data.length),access={...grid,data:seeds.slice()};
  for (const p of nearBuildings ?? []) if (p.outer) fillPolygon(access,[p.outer,...(p.holes ?? [])],1);
  const support=boxSum(access.data,cols,rows,10);
  for (let i=0;i<data.length;i++) {
    if (data[i] || access.data[i] || !px.known[i] || !(px.v[i]<.14)) continue;
    const r=px.r[i],g=px.g[i],b=px.b[i];
    if (!mineral(r,g,b)) continue;
    // Strong ochre, or a quieter dusty grey on even ground. Cars, roof
    // shadows and painted rows seldom have both the tint and the texture.
    if (r-g>9 && r-b>22 || support[i]<10 && i%cols && !data[i-1] && px.known[i-1] && Math.abs(g-px.g[i-1])<8) vote[i]=1;
  }
  const sum=boxSum(vote,cols,rows,5);
  for (let i=0;i<vote.length;i++) vote[i]=sum[i]>=68 || vote[i] && sum[i]>=43?1:0;
  // Loading courts can be equally dusty and empty. Leave their access to
  // the normal yard and service-road readers.
  for (const p of zones ?? []) if (YARD.test(p.kind))
    fillPolygon({...grid,data:vote},[p.outer,...(p.holes ?? [])],0);
  return vote;
}
