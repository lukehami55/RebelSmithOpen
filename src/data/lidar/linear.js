// One-metre cells for both linear-return tests (canopy exclusion and
// overhead wires). The two surveys have different origins and filters.
// Accumulate in row order so borderline widths stay bit-for-bit stable.
export function linearCells(points,picked,w,n,cols,rows,minimum,visit) {
  const sums=new Float64Array(cols*rows*8);
  for (const i of picked) {
    const x=points.x[i]-w,z=points.z[i]-n,h=points.hag[i],c=(Math.floor(z)*cols+Math.floor(x))*8;
    sums[c]++;sums[c+1]+=x;sums[c+2]+=z;sums[c+3]+=x*x;sums[c+4]+=z*z;sums[c+5]+=x*z;sums[c+6]+=h;sums[c+7]+=h*h;
  }
  for (let j=0;j<rows;j++) for (let i=0;i<cols;i++) {
    if (!sums[(j*cols+i)*8]) continue;
    let count=0,sx=0,sz=0,sxx=0,szz=0,sxz=0,sh=0,shh=0;
    const first=Math.max(0,i-2),last=Math.min(cols-1,i+2);
    for (let b=Math.max(0,j-2);b<=Math.min(rows-1,j+2);b++) {
      for (let c=(b*cols+first)*8,end=(b*cols+last)*8;c<=end;c+=8) {
        if (!sums[c]) continue;
        count+=sums[c];sx+=sums[c+1];sz+=sums[c+2];
        sxx+=sums[c+3];szz+=sums[c+4];sxz+=sums[c+5];
        sh+=sums[c+6];shh+=sums[c+7];
      }
    }
    if (count<minimum) continue;
    const mx=sx/count,mz=sz/count,xx=sxx/count-mx*mx,zz=szz/count-mz*mz,xz=sxz/count-mx*mz;
    const root=Math.sqrt(((xx-zz)/2)**2+xz*xz),thin=Math.sqrt(Math.max(0,(xx+zz)/2-root)),wide=Math.sqrt((xx+zz)/2+root);
    if (thin>.42 || wide<1 || wide<2.6*thin) continue;
    const h=sh/count,vary=Math.sqrt(Math.max(0,shh/count-h*h));
    visit(i,j,h,vary,mx,mz);
  }
}
