// Roof heights of a large building on a lattice: what its masses are cut from.
const LEAST=600;
/** The least building whose roof is looked at that closely. */
export const NAMED=240;

/** points: the survey; list: indices of hard returns over one footprint. -> {x0,z0,step,cols,rows,y (absolute, NaN unseen)} or null. */
export function heightCells(points,list,building,least=building.name?NAMED:LEAST) {
  const area=building.area ?? 0;
  // A building with a name of its own may carry a tower or an arch at half that size.
  if (!(area>=least) || list.length<60) return null;
  const [w,n,e,s]=building.box,step=Math.max(area<LEAST?1.5:2,Math.min(4.5,Math.sqrt(area/1500))),cols=Math.max(1,Math.ceil((e-w)/step)),rows=Math.max(1,Math.ceil((s-n)/step));
  if (cols*rows>40000) return null;
  const cells=new Array(cols*rows);
  for (const i of list) {
    const k=Math.floor((points.x[i]-w)/step),j=Math.floor((points.z[i]-n)/step);
    if (k<0 || j<0 || k>=cols || j>=rows) continue;
    (cells[j*cols+k]??=[]).push(points.y[i]);
  }
  const y=new Float32Array(cols*rows).fill(NaN);
  for (let c=0;c<cells.length;c++) {
    const heights=cells[c];
    if (!heights) continue;
    // Most cells have only a handful of points. Keep the sort stable
    // but avoid an allocation and comparator calls for each small cell.
    if (heights.length>32) heights.sort((a,b)=>a-b);
    else for (let i=1;i<heights.length;i++) {
      const h=heights[i];
      let j=i;
      while (j && heights[j-1]>h) {heights[j]=heights[j-1];j--;}
      heights[j]=h;
    }
    y[c]=heights[Math.floor(heights.length*.6)];
  }
  return {x0:w,z0:n,step,cols,rows,y};
}
