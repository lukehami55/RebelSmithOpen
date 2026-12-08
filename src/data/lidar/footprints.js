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
  // Each pass gives a cell nobody holds the largest index among its four neighbours. Only a cell held already can pass one on, and
  // after a pass only the cells it just gave can still have an empty neighbour: so each pass starts from those alone.
  const out=grid.slice(),stamp=new Uint8Array(out.length);
  let edge=[];
  for (let j=0;j<rows;j++) for (let i=0;i<cols;i++) {
    const c=j*cols+i;
    if (out[c]>=0 && (i && out[c-1]<0 || i<cols-1 && out[c+1]<0 || j && out[c-cols]<0 || j<rows-1 && out[c+cols]<0)) edge.push(c);
  }
  for (let t=1;t<=times && edge.length;t++) {
    const next=[];
    // A cell given in this pass (stamp t) still takes the largest offered, as the pass reads only what stood before it.
    const give=(c,v)=>{
      if (out[c]<0) {out[c]=v;stamp[c]=t;next.push(c);}
      else if (stamp[c]===t && v>out[c]) out[c]=v;
    };
    for (const c of edge) {
      const v=out[c],i=c%cols;
      if (i) give(c-1,v);
      if (i<cols-1) give(c+1,v);
      if (c>=cols) give(c-cols,v);
      if (c<(rows-1)*cols) give(c+cols,v);
    }
    edge=next;
  }
  return out;
}
