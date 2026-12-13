// Low, flat roof strips OUTSIDE a taller building. Keep one decimetre
// height per metre in the scout. Only the fitted edges leave the worker.
export function ledgeGrid(buildings,[w,n,e,s]) {
  if (!buildings.some(b=>b.area>=170 && b.area<=6500)) return null;
  const cols=Math.ceil(e-w),rows=Math.ceil(s-n);
  return {w,n,cols,rows,data:new Uint8Array(cols*rows)};
}

export function ledgesOf(grid,b,roof) {
  if (!grid || !(roof.ridge>7.2 && roof.confidence>=.45) || !(b.area>=170 && b.area<=6500)) return;
  const {w,n,cols,rows,data}=grid,ring=b.outer;
  let area=0;
  for (let j=0,i=ring.length-1;j<ring.length;i=j++) area+=ring[i][0]*ring[j][1]-ring[j][0]*ring[i][1];
  const sign=area>0?1:-1;
  let found;
  for (let j=0,i=ring.length-1;j<ring.length;i=j++) {
    const [x,z]=ring[i],dx=ring[j][0]-x,dz=ring[j][1]-z,len=Math.hypot(dx,dz);
    if (len<8 || len>95) continue;
    const nx=sign*dz/len,nz=-sign*dx/len;
    // A nearly level outer row alone can be the tops of parked vans or
    // an overhanging tree. Demand a coherent surface across both axes.
    const count=Math.max(6,Math.floor((len-1)/1.25)),bands=new Uint8Array(count*4),hist=new Uint16Array(64);
    for (let k=0;k<count;k++) {
      const f=(k+.5)/count;
      for (let d=0;d<4;d++) {
        const c=Math.floor(x+dx*f+nx*(d+1)-w),r=Math.floor(z+dz*f+nz*(d+1)-n);
        if (c<0 || r<0 || c>=cols || r>=rows) continue;
        const v=data[r*cols+c];
        if (!v) continue;
        bands[k*4+d]=v;
        hist[v-1]++;hist[v]++;hist[v+1]++;
      }
    }
    let peak=0;
    for (let k=30;k<=60;k++) if (hist[k]>hist[peak]) peak=k;
    if (hist[peak]<count || peak>10*(roof.ridge-2.6)) continue;
    const hits=[0,0,0,0];
    let across=0,ends=0;
    for (let k=0;k<count;k++) {
      let wide=0;
      for (let d=0;d<4;d++) if (Math.abs(bands[k*4+d]-peak)<=2) {hits[d]++;wide++;}
      if (wide>=2) {across++;if (k<count*.3) ends|=1;if (k>=count*.7) ends|=2;}
    }
    if (across<Math.max(5,count*.49) || hits[0]<count*.39 || hits[1]<count*.45 || ends!==3) continue;
    const depth=hits[2]<count*.37?2.3:hits[3]<count*.34?3:3.8;
    (found??=[]).push({x:x+dx*.5,z:z+dz*.5,nx,nz,len,depth,height:peak*.1});
  }
  return found;
}
