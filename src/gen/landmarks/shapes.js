// Round and framed shapes shared by landmark pieces, on the buildings kit's mesh buffers.
import {polygon} from '../buildings/mesh.js';

/** Surface of revolution. profile: [[r,y]...] from the bottom up, outside facing out. Normals are smooth along and around. */
export function lathe(b,x,z,profile,n,colour,extra,{flutes=0,depth=0}={}) {
  const rows=profile.length,base=b.count;
  for (let j=0;j<rows;j++) {
    const [r,y]=profile[j],p=profile[Math.max(0,j-1)],q=profile[Math.min(rows-1,j+1)],dr=q[0]-p[0],dy=q[1]-p[1],l=Math.hypot(dr,dy) || 1;
    for (let i=0;i<=n;i++) {
      const a=i/n*Math.PI*2,w=flutes?1+depth*Math.cos(a*flutes):1,t=flutes?-depth*flutes*Math.sin(a*flutes):0,c=Math.cos(a),s=Math.sin(a);
      // Normal of a fluted wall leans round the axis.
      const nx=c*dy/l+s*t*.7,nz=s*dy/l-c*t*.7,ny=-dr/l,m=Math.hypot(nx,ny,nz) || 1;
      b.vertex(x+c*r*w,y,z+s*r*w,nx/m,ny/m,nz/m,0,0,colour,extra);
    }
  }
  for (let j=0;j<rows-1;j++) for (let i=0;i<n;i++) {
    const k=base+j*(n+1)+i,u=k+n+1;
    if (profile[j][0]>.01) b.tri(k,u+1,k+1);
    if (profile[j+1][0]>.01) b.tri(k,u,u+1);
  }
}
/** Straight member of square section between two points. */
export function strut(b,p,q,t,colour,extra) {
  const d=[q[0]-p[0],q[1]-p[1],q[2]-p[2]],l=Math.hypot(...d);
  if (l<.02) return;
  const u=d.map(v=>v/l),side=Math.abs(u[1])>.9?[1,0,0]:[0,1,0];
  const a=[u[1]*side[2]-u[2]*side[1],u[2]*side[0]-u[0]*side[2],u[0]*side[1]-u[1]*side[0]],m=Math.hypot(...a),e=a.map(v=>v/m*t),f=[u[1]*e[2]-u[2]*e[1],u[2]*e[0]-u[0]*e[2],u[0]*e[1]-u[1]*e[0]];
  // e cross f is the beam axis. Walk the section first, then along the
  // beam, so light hits the exterior rather than the inside of the tube.
  const ring=o=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>
    [o[0]+e[0]*i+f[0]*j,o[1]+e[1]*i+f[1]*j,o[2]+e[2]*i+f[2]*j]);
  const start=ring(p),end=ring(q);
  for (let k=0;k<4;k++) {
    const next=(k+1)%4;
    polygon(b,[start[k],start[next],end[next],end[k]],colour,null,extra);
  }
}
/** Points of a half ellipse: r from 0 to R (top) or R to 0 (bottom). */
export function dome(R,y,h,n,{from=0,to=1}={}) {
  const out=[];
  for (let k=0;k<=n;k++) {const t=(from+(to-from)*k/n)*Math.PI/2;out.push([R*Math.cos(t),y+h*Math.sin(t)]);}
  return out;
}
