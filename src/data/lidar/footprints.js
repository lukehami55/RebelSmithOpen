// Building footprints as a raster: which building, if any, stands at a point.

export function rasterFootprints(buildings,box,cell=.5) {
  const [w,n,e,s]=box,cols=Math.ceil((e-w)/cell),rows=Math.ceil((s-n)/cell);
  const id=new Int16Array(cols*rows).fill(-1);
  buildings.forEach((building,index)=>{
    if (index>32000) return;
    const rings=[building.outer,...(building.holes ?? [])];
    let top=Infinity,bottom=-Infinity;
    for (const [,z] of building.outer) {top=Math.min(top,z);bottom=Math.max(bottom,z);}
    const last=Math.min(rows-1,Math.floor((bottom-n)/cell));
    for (let row=Math.max(0,Math.floor((top-n)/cell));row<=last;row++) {
      const z=n+(row+.5)*cell,cuts=[];
      for (const ring of rings) for (let i=0,j=ring.length-1;i<ring.length;j=i++) {
        const [ax,az]=ring[i],[bx,bz]=ring[j];
        if ((az>z)!==(bz>z)) cuts.push(ax+(z-az)/(bz-az)*(bx-ax));
      }
      cuts.sort((a,b)=>a-b);
      for (let q=0;q+1<cuts.length;q+=2) {
        const first=Math.max(0,Math.ceil((cuts[q]-w)/cell-.5)),end=Math.min(cols-1,Math.floor((cuts[q+1]-w)/cell-.5));
        for (let col=first;col<=end;col++) id[row*cols+col]=index;
      }
    }
  });
  const near=dilate(id,cols,rows,Math.max(1,Math.round(.9/cell))),beside=dilate(near,cols,rows,Math.max(1,Math.round(1.2/cell)));
  const sample=grid=>(x,z)=>{
    const col=Math.floor((x-w)/cell),row=Math.floor((z-n)/cell);
    return col<0 || row<0 || col>=cols || row>=rows?-1:grid[row*cols+col];
  };
  /** Building index exactly at a point, within an eave's width of it, and about 2 m out. */
  return {at:sample(id),near:sample(near),beside:sample(beside),cols,rows,cell,id};
}

function dilate(grid,cols,rows,times) {
  let current=grid;
  for (let t=0;t<times;t++) {
    const next=current.slice();
    for (let j=0;j<rows;j++) for (let i=0;i<cols;i++) {
      const c=j*cols+i;
      if (current[c]>=0) continue;
      const found=Math.max(i?current[c-1]:-1,i<cols-1?current[c+1]:-1,j?current[c-cols]:-1,j<rows-1?current[c+cols]:-1);
      if (found>=0) next[c]=found;
    }
    current=next;
  }
  return current;
}
