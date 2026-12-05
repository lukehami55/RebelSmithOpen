// Overhead wires in the point cloud: returns classed as wire (13, 14) or left unclassified, 4.5 to 16 m above the ground, that lie along one
// line within a few metres and hang clear of everything below (the test canopy.js dropLinear uses to throw them out of crowns), away from
// roofs. Evidence for the street furniture kit that a pole line runs along a road. -> [[x,z,height]] on a 2 m lattice, inside bounds.
const FIELDS=8,LOW=4.5,HIGH=16;

export function wiresOf(points,footprints,[bw,bn,be,bs]) {
  const picked=[];
  for (let i=0;i<points.n;i++) {
    const c=points.cls[i],h=points.hag[i];
    if (h>=LOW && h<=HIGH && (c===13 || c===14 || c<=1) && points.x[i]>=bw-4 && points.x[i]<be+4 && points.z[i]>=bn-4 && points.z[i]<bs+4) picked.push(i);
  }
  if (picked.length<6) return [];
  const w=bw-4,n=bn-4,cols=Math.floor(be-bw+8)+1,rows=Math.floor(bs-bn+8)+1;
  if (cols*rows>4e6) return [];
  const sums=new Float64Array(cols*rows*FIELDS),cellOf=i=>Math.floor(points.z[i]-n)*cols+Math.floor(points.x[i]-w);
  for (const i of picked) {
    const c=cellOf(i)*FIELDS,x=points.x[i]-w,z=points.z[i]-n,h=points.hag[i];
    sums[c]++;sums[c+1]+=x;sums[c+2]+=z;sums[c+3]+=x*x;sums[c+4]+=z*z;sums[c+5]+=x*z;sums[c+6]+=h;sums[c+7]+=h*h;
  }
  const out=new Map(),t=new Float64Array(FIELDS);
  for (let j=0;j<rows;j++) for (let i=0;i<cols;i++) {
    if (!sums[(j*cols+i)*FIELDS]) continue;
    t.fill(0);
    for (let b=Math.max(0,j-2);b<=Math.min(rows-1,j+2);b++) for (let a=Math.max(0,i-2);a<=Math.min(cols-1,i+2);a++) {
      const c=(b*cols+a)*FIELDS;
      if (sums[c]) for (let k=0;k<FIELDS;k++) t[k]+=sums[c+k];
    }
    const count=t[0];
    if (count<4) continue;
    const mx=t[1]/count,mz=t[2]/count,xx=t[3]/count-mx*mx,zz=t[4]/count-mz*mz,xz=t[5]/count-mx*mz;
    const root=Math.sqrt(((xx-zz)/2)**2+xz*xz),thin=Math.sqrt(Math.max(0,(xx+zz)/2-root)),wide=Math.sqrt((xx+zz)/2+root);
    if (thin>.42 || wide<1 || wide<2.6*thin) continue;
    const h=t[6]/count,vary=Math.sqrt(Math.max(0,t[7]/count-h*h));
    const x=w+i+.5,z=n+j+.5;
    if (!(h>4.5 && vary<2.2 && h-2*vary>3) || footprints?.beside(x,z)>=0 || x<bw || x>=be || z<bn || z>=bs) continue;
    const key=`${Math.floor(x/2)},${Math.floor(z/2)}`;
    if (!out.has(key)) out.set(key,[Math.floor(x/2)*2+1,Math.floor(z/2)*2+1,+h.toFixed(1)]);
  }
  return [...out.values()].slice(0,6000);
}
