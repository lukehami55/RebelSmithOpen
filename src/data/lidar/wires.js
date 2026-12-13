// Overhead wires in the point cloud: returns classed as wire (13, 14) or left unclassified, 4.5 to 16 m above the ground, that lie along one
// line within a few metres and hang clear of everything below (the test canopy.js dropLinear uses to throw them out of crowns), away from
// roofs. Evidence for the street furniture kit that a pole line runs along a road. -> [[x,z,height]] on a 2 m lattice, inside bounds.
import {linearCells} from './linear.js';
const LOW=4.5,HIGH=16;

export function wiresOf(points,footprints,[bw,bn,be,bs]) {
  const picked=[];
  for (let i=0;i<points.n;i++) {
    const c=points.cls[i],h=points.hag[i];
    if (h>=LOW && h<=HIGH && (c===13 || c===14 || c<=1) && points.x[i]>=bw-4 && points.x[i]<be+4 && points.z[i]>=bn-4 && points.z[i]<bs+4) picked.push(i);
  }
  if (picked.length<6) return [];
  const w=bw-4,n=bn-4,cols=Math.floor(be-bw+8)+1,rows=Math.floor(bs-bn+8)+1;
  if (cols*rows>4e6) return [];
  const out=new Map();
  linearCells(points,picked,w,n,cols,rows,4,(i,j,h,vary)=>{
    const x=w+i+.5,z=n+j+.5;
    if (!(h>4.5 && vary<2.2 && h-2*vary>3) || footprints?.beside(x,z)>=0 || x<bw || x>=be || z<bn || z>=bs) return;
    const key=`${Math.floor(x/2)},${Math.floor(z/2)}`;
    if (!out.has(key)) out.set(key,[Math.floor(x/2)*2+1,Math.floor(z/2)*2+1,+h.toFixed(1)]);
  });
  return [...out.values()].slice(0,6000);
}
