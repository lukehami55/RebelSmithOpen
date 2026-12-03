// Roof heights of a large building on a lattice: what its masses are cut from.
const LEAST=600;

/** points: the survey; list: indices of hard returns over one footprint. -> {x0,z0,step,cols,rows,y (absolute, NaN unseen)} or null. */
export function heightCells(points,list,building) {
  const area=building.area ?? 0;
  if (!(area>=LEAST) || list.length<60) return null;
  const [w,n,e,s]=building.box,step=Math.max(2,Math.min(4.5,Math.sqrt(area/1500))),cols=Math.max(1,Math.ceil((e-w)/step)),rows=Math.max(1,Math.ceil((s-n)/step));
  if (cols*rows>40000) return null;
  const cells=new Map();
  for (const i of list) {
    const k=Math.floor((points.x[i]-w)/step),j=Math.floor((points.z[i]-n)/step);
    if (k<0 || j<0 || k>=cols || j>=rows) continue;
    const c=j*cols+k,held=cells.get(c);
    if (held) held.push(points.y[i]);else cells.set(c,[points.y[i]]);
  }
  const y=new Float32Array(cols*rows).fill(NaN);
  for (const [c,list2] of cells) y[c]=list2.sort((a,b)=>a-b)[Math.floor(list2.length*.6)];
  return {x0:w,z0:n,step,cols,rows,y};
}
