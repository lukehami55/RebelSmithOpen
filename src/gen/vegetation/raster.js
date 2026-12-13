// Small grid helpers shared by crown detection and placement. A grid covers
// [w,n] + side cells of `step` metres; cell centres sit at w+(i+.5)*step.

export function makeGrid([w,n,e,s],step) {
  const width=Math.round((e-w)/step),height=Math.round((s-n)/step);
  return {w,n,e,s,step,width,height,size:width*height,
    x:i=>w+(i+.5)*step,z:j=>n+(j+.5)*step,
    index(x,z) {
      const i=Math.floor((x-w)/step),j=Math.floor((z-n)/step);
      return i<0 || j<0 || i>=width || j>=height?-1:j*width+i;
    }};
}

let scratch=new Float32Array(0); // kept between calls: these are the largest arrays a tile makes
/** Mean over a (2r+1)^2 window, edges clamped. */
export function boxBlur(source,width,height,r,out=new Float32Array(source.length)) {
  if (scratch.length<source.length) scratch=new Float32Array(source.length);
  const tmp=scratch,n=2*r+1,last=width-1,inner=Math.max(r,width-r-1);
  // Two rows in step, each with its own sum taken in its own order: the same numbers, twice the work in flight.
  // (Rows narrower than the window go one at a time below, as their sums run on past the row's end.)
  let j=0;
  if (width>2*r+1) for (;j+1<height;j+=2) {
    const o=j*width,p=o+width;
    let sum=0,sum2=0;
    for (let k=-r;k<=r;k++) {const c=Math.min(width-1,Math.max(0,k));sum+=source[o+c];sum2+=source[p+c];}
    let i=0;
    for (;i<r;i++) {tmp[o+i]=sum/n;tmp[p+i]=sum2/n;const c=Math.min(last,i+r+1);sum+=source[o+c]-source[o];sum2+=source[p+c]-source[p];}
    for (;i<inner;i++) {tmp[o+i]=sum/n;tmp[p+i]=sum2/n;sum+=source[o+i+r+1]-source[o+i-r];sum2+=source[p+i+r+1]-source[p+i-r];}
    for (;i<width;i++) {tmp[o+i]=sum/n;tmp[p+i]=sum2/n;sum+=source[o+last]-source[o+i-r];sum2+=source[p+last]-source[p+i-r];}
  }
  for (;j<height;j++) {
    const o=j*width;
    let sum=0;
    for (let k=-r;k<=r;k++) sum+=source[o+Math.min(width-1,Math.max(0,k))];
    let i=0;
    for (;i<r && i<width;i++) {tmp[o+i]=sum/n;sum+=source[o+Math.min(last,i+r+1)]-source[o];}
    for (;i<inner;i++) {tmp[o+i]=sum/n;sum+=source[o+i+r+1]-source[o+i-r];}
    for (;i<width;i++) {tmp[o+i]=sum/n;sum+=source[o+last]-source[o+i-r];}
  }
  // Columns together, a row at a time: the same sums in an order the cache likes.
  const sums=new Float64Array(width);
  for (let k=-r;k<=r;k++) {
    const o=Math.min(height-1,Math.max(0,k))*width;
    for (let i=0;i<width;i++) sums[i]+=tmp[o+i];
  }
  for (let j=0;j<height;j++) {
    const o=j*width,add=Math.min(height-1,j+r+1)*width,drop=Math.max(0,j-r)*width;
    for (let i=0;i<width;i++) {
      const sum=sums[i];
      out[o+i]=sum/n;
      sums[i]=sum+(tmp[add+i]-tmp[drop+i]);
    }
  }
  return out;
}

/** Chamfer distance (metres) to the nearest zero cell, capped. */
export function distanceInside(mask,width,height,step,cap=40) {
  const d=new Float32Array(mask.length),a=step,b=step*Math.SQRT2;
  for (let k=0;k<d.length;k++) d[k]=mask[k]?cap:0;
  const relax=(k,q,c)=>{if (d[q]+c<d[k]) d[k]=d[q]+c;};
  for (let j=0;j<height;j++) for (let i=0;i<width;i++) {
    const k=j*width+i;
    if (!d[k]) continue;
    if (i) relax(k,k-1,a);
    if (j) {
      relax(k,k-width,a);
      if (i) relax(k,k-width-1,b);
      if (i<width-1) relax(k,k-width+1,b);
    }
  }
  for (let j=height-1;j>=0;j--) for (let i=width-1;i>=0;i--) {
    const k=j*width+i;
    if (!d[k]) continue;
    if (i<width-1) relax(k,k+1,a);
    if (j<height-1) {
      relax(k,k+width,a);
      if (i) relax(k,k+width-1,b);
      if (i<width-1) relax(k,k+width+1,b);
    }
  }
  return d;
}

/** Otsu threshold of samples in [lo,hi]. Returns {threshold, separation 0..1}. */
export function otsu(values,lo,hi,bins=64) {
  const h=new Float64Array(bins);
  let n=0;
  for (const v of values) {
    if (!(v>=lo && v<=hi)) continue;
    h[Math.min(bins-1,Math.floor((v-lo)/(hi-lo)*bins))]++;
    n++;
  }
  if (!n) return {threshold:(lo+hi)/2,separation:0};
  let total=0,square=0;
  for (let k=0;k<bins;k++) {total+=k*h[k];square+=k*k*h[k];}
  const variance=square/n-(total/n)**2;
  let wb=0,sb=0,best=-1,at=bins/2;
  for (let k=0;k<bins-1;k++) {
    wb+=h[k];sb+=k*h[k];
    const wf=n-wb;
    if (!wb || !wf) continue;
    const between=wb/n*wf/n*(sb/wb-(total-sb)/wf)**2;
    if (between>best) {best=between;at=k+1;}
  }
  return {threshold:lo+at/bins*(hi-lo),separation:variance>0?best/variance:0};
}

export const extentOf=points=>points.reduce((b,[x,z])=>[Math.min(b[0],x),Math.min(b[1],z),Math.max(b[2],x),Math.max(b[3],z)],
  [Infinity,Infinity,-Infinity,-Infinity]);

/** Even-odd scan fill of rings into a byte grid. */
export function fillPolygon(grid,data,rings,value) {
  const {w,n,step,width,height}=grid;
  let z0=Infinity,z1=-Infinity;
  for (const ring of rings) for (const p of ring) {z0=Math.min(z0,p[1]);z1=Math.max(z1,p[1]);}
  const j0=Math.max(0,Math.floor((z0-n)/step)),j1=Math.min(height-1,Math.ceil((z1-n)/step)),xs=[];
  for (let j=j0;j<=j1;j++) {
    const z=n+(j+.5)*step;
    xs.length=0;
    for (const ring of rings) for (let k=0,m=ring.length-1;k<ring.length;m=k++) {
      const a=ring[m],b=ring[k];
      if ((a[1]>z)!==(b[1]>z)) xs.push(a[0]+(z-a[1])/(b[1]-a[1])*(b[0]-a[0]));
    }
    xs.sort((a,b)=>a-b);
    for (let k=0;k+1<xs.length;k+=2) {
      const i0=Math.max(0,Math.ceil((xs[k]-w)/step-.5)),i1=Math.min(width-1,Math.floor((xs[k+1]-w)/step-.5));
      for (let i=i0;i<=i1;i++) data[j*width+i]=value;
    }
  }
}

/** Fill every cell within `radius` of a polyline. */
export function strokeLine(grid,data,points,radius,value,flatEnd=0) {
  const {w,n,step,width,height}=grid;
  for (let k=1;k<points.length;k++) {
    const [ax,az]=points[k-1],[bx,bz]=points[k],dx=bx-ax,dz=bz-az,l2=dx*dx+dz*dz || 1e-9;
    const i0=Math.max(0,Math.floor((Math.min(ax,bx)-radius-w)/step)),i1=Math.min(width-1,Math.ceil((Math.max(ax,bx)+radius-w)/step));
    const j0=Math.max(0,Math.floor((Math.min(az,bz)-radius-n)/step)),j1=Math.min(height-1,Math.ceil((Math.max(az,bz)+radius-n)/step));
    for (let j=j0;j<=j1;j++) for (let i=i0;i<=i1;i++) {
        const x=w+(i+.5)*step,z=n+(j+.5)*step,u=((x-ax)*dx+(z-az)*dz)/l2;
        if (flatEnd<0 && k===1 && u<0 || flatEnd>0 && k===points.length-1 && u>1) continue;
        const t=Math.max(0,Math.min(1,u));
      if ((ax+dx*t-x)**2+(az+dz*t-z)**2<=radius*radius) data[j*width+i]=value;
    }
  }
}
