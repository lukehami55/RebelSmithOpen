// Small raster tools: polygon fill and exact Euclidean distance.
export function createGrid(bounds,step,Type=Float32Array) {
  const [w,n,e,s]=bounds,cols=Math.round((e-w)/step),rows=Math.round((s-n)/step);
  return {bounds,step,cols,rows,data:new Type(cols*rows)};
}

/** Scanline fill of rings in metres (cell centres, even-odd). */
export function fillPolygon(grid,rings,value) {
  const {bounds:[w,n],step,cols,rows,data}=grid;
  let z0=Infinity,z1=-Infinity;
  for (const ring of rings) for (let i=0;i<ring.length;i++) {const z=ring[i][1];if (z<z0) z0=z;if (z>z1) z1=z;}
  const r0=Math.max(0,Math.floor((z0-n)/step-.5)),r1=Math.min(rows-1,Math.ceil((z1-n)/step));
  if (r1<r0) return;
  // Crossings are gathered per edge, so cost follows the outline and not rows x edges.
  const crossings=Array.from({length:r1-r0+1},()=>[]);
  for (const ring of rings) for (let i=0,j=ring.length-1;i<ring.length;j=i++) {
    const ax=ring[j][0],az=ring[j][1],bx=ring[i][0],bz=ring[i][1];
    if (az===bz) continue;
    const lo=Math.max(r0,Math.ceil((Math.min(az,bz)-n)/step-.5)),hi=Math.min(r1,Math.floor((Math.max(az,bz)-n)/step-.5));
    const slope=(bx-ax)/(bz-az);
    for (let r=lo;r<=hi;r++) {
      const z=n+(r+.5)*step;
      if ((az>z)!==(bz>z)) crossings[r-r0].push(ax+(z-az)*slope);
    }
  }
  for (let r=r0;r<=r1;r++) {
    const xs=crossings[r-r0];
    if (xs.length<2) continue;
    xs.sort((a,b)=>a-b);
    for (let k=0;k+1<xs.length;k+=2) {
      const c0=Math.max(0,Math.ceil((xs[k]-w)/step-.5)),c1=Math.min(cols-1,Math.floor((xs[k+1]-w)/step-.5));
      if (c1>=c0) data.fill(value,r*cols+c0,r*cols+c1+1);
    }
  }
}

const BIG=1e12;
function edt1(f,n,d,v,z) {
  let k=0;
  v[0]=0;z[0]=-BIG;z[1]=BIG;
  for (let q=1;q<n;q++) {
    let s=((f[q]+q*q)-(f[v[k]]+v[k]*v[k]))/(2*q-2*v[k]);
    while (s<=z[k]) {k--;s=((f[q]+q*q)-(f[v[k]]+v[k]*v[k]))/(2*q-2*v[k]);}
    k++;
    v[k]=q;z[k]=s;z[k+1]=BIG;
  }
  k=0;
  for (let q=0;q<n;q++) {
    while (z[k+1]<q) k++;
    d[q]=(q-v[k])*(q-v[k])+f[v[k]];
  }
}

/** Distance in metres from each cell to the nearest cell where test(value) holds. */
export function distanceTo(grid,test) {
  const {cols,rows,data,step}=grid,n=Math.max(cols,rows);
  const out=new Float32Array(cols*rows),f=new Float64Array(n),d=new Float64Array(n),v=new Int32Array(n),z=new Float64Array(n+1);
  for (let i=0;i<out.length;i++) out[i]=test(data[i])?0:1e9;
  for (let c=0;c<cols;c++) {
    for (let r=0;r<rows;r++) f[r]=out[r*cols+c];
    edt1(f,rows,d,v,z);
    for (let r=0;r<rows;r++) out[r*cols+c]=d[r];
  }
  for (let r=0;r<rows;r++) {
    for (let c=0;c<cols;c++) f[c]=out[r*cols+c];
    edt1(f,cols,d,v,z);
    for (let c=0;c<cols;c++) out[r*cols+c]=Math.sqrt(d[c])*step;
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
  const pass=(src,dst,dx,dz)=>{
    for (let j=0;j<side;j++) for (let i=0;i<side;i++) {
      let v=0;
      for (let k=-r;k<=r;k++) {
        const x=Math.max(0,Math.min(side-1,i+dx*k)),z=Math.max(0,Math.min(side-1,j+dz*k));
        v+=src[z*side+x]*kernel[k+r];
      }
      dst[j*side+i]=v;
    }
  };
  const a=new Float32Array(data.length),b=new Float32Array(data.length);
  pass(data,a,1,0);
  pass(a,b,0,1);
  return b;
}
