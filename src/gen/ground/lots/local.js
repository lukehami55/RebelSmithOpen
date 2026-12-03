// Means over squares of cells, counting only cells that are on. One column of sums and a few rows are held, never the whole picture.
let rows_=new Float64Array(0),counts=new Uint16Array(0),colSum=new Float64Array(0),colCount=new Int32Array(0);

/** box: [x0,y0,x1,y1], the cells (both ends in) outside which nothing is on. Means are given for cells that are on. */
export function boxMean(src,on,cols,r,[x0,y0,x1,y1],out=new Float32Array(src.length)) {
  const W=x1-x0+1,keep=2*r+2;
  if (rows_.length<W*keep) {rows_=new Float64Array(W*keep);counts=new Uint16Array(W*keep);}
  if (colSum.length<W) {colSum=new Float64Array(W);colCount=new Int32Array(W);}
  const sum=rows_,count=counts,S=colSum,T=colCount;
  S.fill(0,0,W);T.fill(0,0,W);
  for (let y=y0-r;y<=y1;y++) {
    const add=y+r,drop=y-r-1;
    if (add<=y1) {
      // Sliding sums along the row that comes in.
      const base=(add%keep)*W,o=add*cols;
      let s=0,t=0;
      for (let x=x0-r;x<=x1;x++) {
        const a=x+r,b=x-r-1;
        if (a<=x1 && on[o+a]) {s+=src[o+a];t++;}
        if (b>=x0 && on[o+b]) {s-=src[o+b];t--;}
        if (x>=x0) {sum[base+x-x0]=s;count[base+x-x0]=t;}
      }
      for (let x=0;x<W;x++) {S[x]+=sum[base+x];T[x]+=count[base+x];}
    }
    if (drop>=y0) {const base=(drop%keep)*W;for (let x=0;x<W;x++) {S[x]-=sum[base+x];T[x]-=count[base+x];}}
    if (y>=y0) for (let x=0,q=y*cols+x0;x<W;x++,q++) if (on[q]) out[q]=T[x]?S[x]/T[x]:0;
  }
  return out;
}

/** [x0,y0,x1,y1] of the cells that are on, or null. */
export function extentOf(on,cols,rows) {
  let x0=cols,y0=-1,x1=-1,y1=-1;
  for (let y=0,q=0;y<rows;y++) for (let x=0;x<cols;x++,q++) if (on[q]) {
    if (y0<0) y0=y;
    y1=y;
    if (x<x0) x0=x;
    if (x>x1) x1=x;
  }
  return y0<0?null:[x0,y0,x1,y1];
}

/** Brightness over the local mean, in local deviations, clamped: zero where nothing is on. */
export function localContrast(lum,on,cols,rows) {
  const out=new Float32Array(lum.length),box=extentOf(on,cols,rows);
  if (!box) return out;
  const [x0,y0,x1,y1]=box,mean=boxMean(lum,on,cols,3,box),high=new Float32Array(lum.length),square=new Float32Array(lum.length);
  for (let y=y0;y<=y1;y++) for (let x=x0,i=y*cols+x0;x<=x1;x++,i++) if (on[i]) {high[i]=lum[i]-mean[i];square[i]=high[i]*high[i];}
  const spread=boxMean(square,on,cols,6,box,mean);
  for (let y=y0;y<=y1;y++) for (let x=x0,i=y*cols+x0;x<=x1;x++,i++) if (on[i]) out[i]=Math.max(-2.5,Math.min(2.5,high[i]/(Math.sqrt(spread[i])+3)));
  return out;
}
