// Small raster tools: polygon fill and exact Euclidean distance.
export function createGrid(bounds,step,Type=Float32Array) {
  const [w,n,e,s]=bounds,cols=Math.round((e-w)/step),rows=Math.round((s-n)/step);
  return {bounds,step,cols,rows,data:new Type(cols*rows)};
}

// Where outlines cross the middle of rows, gathered for all of them and then sorted row by row.
let crossRow=new Int32Array(4096),crossX=new Float64Array(4096),sortedX=new Float64Array(4096),crossed=0;
let starts=new Int32Array(1024);
function crossing(row,x) {
  if (crossed===crossX.length) {
    const rows=new Int32Array(crossed*2),xs=new Float64Array(crossed*2);
    rows.set(crossRow);xs.set(crossX);
    crossRow=rows;crossX=xs;sortedX=new Float64Array(crossed*2);
  }
  crossRow[crossed]=row;crossX[crossed++]=x;
}
function edge(ax,az,bx,bz,n,step,r0,r1) {
  if (az===bz) return;
  const lo=Math.max(r0,Math.ceil((Math.min(az,bz)-n)/step-.5)),hi=Math.min(r1,Math.floor((Math.max(az,bz)-n)/step-.5));
  if (hi<lo) return;
  const slope=(bx-ax)/(bz-az);
  for (let r=lo;r<=hi;r++) {
    const z=n+(r+.5)*step;
    if ((az>z)!==(bz>z)) crossing(r-r0,ax+(z-az)*slope);
  }
}
function fillRows({bounds:[w],step,cols,data},value,r0,r1) {
  const rows=r1-r0+1;
  if (starts.length<rows+2) starts=new Int32Array(rows*2+2);
  starts.fill(0,0,rows+2);
  for (let k=0;k<crossed;k++) starts[crossRow[k]+2]++;
  for (let r=2;r<=rows+1;r++) starts[r]+=starts[r-1];
  for (let k=0;k<crossed;k++) sortedX[starts[crossRow[k]+1]++]=crossX[k];
  for (let r=0;r<rows;r++) {
    const from=starts[r],to=starts[r+1];
    if (to-from<2) continue;
    if (to-from>24) sortedX.subarray(from,to).sort();
    else for (let i=from+1;i<to;i++) {
      const x=sortedX[i];
      let j=i-1;
      for (;j>=from && sortedX[j]>x;j--) sortedX[j+1]=sortedX[j];
      sortedX[j+1]=x;
    }
    const at=(r+r0)*cols;
    for (let k=from;k+1<to;k+=2) {
      const c0=Math.max(0,Math.ceil((sortedX[k]-w)/step-.5)),c1=Math.min(cols-1,Math.floor((sortedX[k+1]-w)/step-.5));
      if (c1>=c0) data.fill(value,at+c0,at+c1+1);
    }
  }
}
/** Scanline fill of rings in metres (cell centres, even-odd). */
export function fillPolygon(grid,rings,value) {
  const {bounds:[,n],step,rows}=grid;
  let z0=Infinity,z1=-Infinity;
  for (const ring of rings) for (let i=0;i<ring.length;i++) {const z=ring[i][1];if (z<z0) z0=z;if (z>z1) z1=z;}
  const r0=Math.max(0,Math.floor((z0-n)/step-.5)),r1=Math.min(rows-1,Math.ceil((z1-n)/step));
  if (!(r1>=r0)) return;
  crossed=0;
  for (const ring of rings) for (let i=0,j=ring.length-1;i<ring.length;j=i++) edge(ring[j][0],ring[j][1],ring[i][0],ring[i][1],n,step,r0,r1);
  fillRows(grid,value,r0,r1);
}
/** The same for a region as clip.js keeps it (millimetres). */
export function fillRegion(grid,region,value) {
  const {bounds:[,n],step,rows}=grid;
  let z0=Infinity,z1=-Infinity;
  for (const ring of region) for (let i=0;i<ring.length;i++) {const z=ring[i].Y;if (z<z0) z0=z;if (z>z1) z1=z;}
  const r0=Math.max(0,Math.floor((z0/1000-n)/step-.5)),r1=Math.min(rows-1,Math.ceil((z1/1000-n)/step));
  if (!(r1>=r0)) return;
  crossed=0;
  for (const ring of region) {
    const count=ring.length;
    if (!count) continue;
    let ax=ring[count-1].X/1000,az=ring[count-1].Y/1000;
    for (let i=0;i<count;i++) {
      const bx=ring[i].X/1000,bz=ring[i].Y/1000;
      edge(ax,az,bx,bz,n,step,r0,r1);
      ax=bx;az=bz;
    }
  }
  fillRows(grid,value,r0,r1);
}

const FAR=1e9;
let up=new Float64Array(1024),envelope=new Int32Array(1024),cut=new Float64Array(1025),height=new Float64Array(1024);
const halves=n=>Float64Array.from({length:n},(_,k)=>1/(2*k));
let inverse=halves(1024);
/** Distance in metres from each cell to the nearest cell where test(value) holds (test: a predicate, or the value itself). */
export function distanceTo(grid,test) {
  const {cols,rows,data,step}=grid,size=cols*rows,out=new Float32Array(size);
  // Empty categories (openings, buildings, roads) are common away from towns.
  // Use exactly the same sentinel as an empty row of the distance transform.
  if (data instanceof Uint8Array && typeof test==='number' && !data.includes(test)) {
    out.fill(Math.sqrt(FAR)*step);
    return {...grid,data:out};
  }
  // Cells that hold: bytes are judged once per value.
  if (typeof test!=='function') for (let i=0;i<size;i++) out[i]=data[i]===test?0:FAR;
  else if (data instanceof Uint8Array) {
    const is=new Uint8Array(256);
    for (let v=0;v<256;v++) is[v]=test(v)?1:0;
    for (let i=0;i<size;i++) out[i]=is[data[i]]?0:FAR;
  } else for (let i=0;i<size;i++) out[i]=test(data[i])?0:FAR;
  // Down and up the columns, a row at a time: squared rows to the nearest that holds.
  if (up.length<cols) {up=new Float64Array(cols*2);envelope=new Int32Array(cols*2);cut=new Float64Array(cols*2+1);height=new Float64Array(cols*2);inverse=halves(cols*2);}
  up.fill(FAR,0,cols);
  for (let r=0,o=0;r<rows;r++) for (let c=0;c<cols;c++,o++) {
    if (out[o]===0) up[c]=0;
    else if (up[c]!==FAR) {const d=up[c]+1;up[c]=d;out[o]=d*d;}
  }
  up.fill(FAR,0,cols);
  for (let r=rows-1;r>=0;r--) for (let c=0,o=r*cols;c<cols;c++,o++) {
    if (out[o]===0) up[c]=0;
    else if (up[c]!==FAR) {const d=up[c]+1;up[c]=d;if (d*d<out[o]) out[o]=d*d;}
  }
  // Along each row, the lowest of the parabolas that stand on its cells.
  for (let r=0;r<rows;r++) {
    const o=r*cols;
    let k=-1;
    for (let q=0;q<cols;q++) {
      const f=out[o+q];
      if (f===FAR) continue;
      let s=-Infinity;
      // Side by side within what holds: half way between.
      if (f===0 && k>=0 && envelope[k]===q-1 && height[k]===0) s=q-.5;
      else while (k>=0) {
        const v=envelope[k];
        s=((f+q*q)-(height[k]+v*v))*inverse[q-v];
        if (s>cut[k]) break;
        k--;
        s=-Infinity;
      }
      k++;
      envelope[k]=q;height[k]=f;cut[k]=s;
    }
    if (k<0) {out.fill(Math.sqrt(FAR)*step,o,o+cols);continue;}
    cut[k+1]=Infinity;
    for (let q=0,j=0;q<cols;q++) {
      if (out[o+q]===0) continue;
      while (cut[j+1]<q) j++;
      const a=q-envelope[j],d=a*a+height[j];
      out[o+q]=Math.sqrt(d)*step;
    }
  }
  return {...grid,data:out};
}

/** Bilinear sample at cell centres, clamped. */
export function sampler({bounds:[w,n],step,cols,rows,data}) {
  return (x,z)=>{
    const u=Math.max(0,Math.min(cols-1.001,(x-w)/step-.5)),v=Math.max(0,Math.min(rows-1.001,(z-n)/step-.5));
    const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,o=j*cols+i;
    return (data[o]*(1-a)+data[o+1]*a)*(1-b)+(data[o+cols]*(1-a)+data[o+cols+1]*a)*b;
  };
}

export function cellAt({bounds:[w,n],step,cols,rows,data}) {
  return (x,z)=>{
    const i=Math.floor((x-w)/step),j=Math.floor((z-n)/step);
    return i<0 || j<0 || i>=cols || j>=rows?0:data[j*cols+i];
  };
}

/** Separable Gaussian on a square lattice. */
export function blur(data,side,sigma) {
  const r=Math.ceil(sigma*2.5),kernel=[];
  let sum=0;
  for (let k=-r;k<=r;k++) {const w=Math.exp(-k*k/(2*sigma*sigma));kernel.push(w);sum+=w;}
  for (let k=0;k<kernel.length;k++) kernel[k]/=sum;
  const n=r*2+1,across=(src,dst)=>{
    for (let j=0;j<side;j++) for (let i=0,o=j*side;i<side;i++) {
      let v=0;
      if (i>=r && i<side-r) for (let k=0,q=o+i-r;k<n;k++,q++) v+=src[q]*kernel[k];
      else for (let k=0;k<n;k++) v+=src[o+Math.max(0,Math.min(side-1,i+k-r))]*kernel[k];
      dst[o+i]=v;
    }
  },down=(src,dst)=>{
    // A row at a time: every column's sum grows in the same order.
    const sum=new Float64Array(side);
    for (let j=0;j<side;j++) {
      sum.fill(0);
      for (let k=0;k<n;k++) {
        const o=Math.max(0,Math.min(side-1,j+k-r))*side,w=kernel[k];
        for (let i=0;i<side;i++) sum[i]+=src[o+i]*w;
      }
      dst.set(sum,j*side);
    }
  };
  const a=new Float32Array(data.length),b=new Float32Array(data.length);
  across(data,a);
  down(a,b);
  return b;
}
