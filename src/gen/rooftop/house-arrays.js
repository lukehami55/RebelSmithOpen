import {contains,overlapsRect} from './geometry.js';

const med=a=>a.sort((x,y)=>x-y)[a.length>>1];
// Strong, rectangular runs can survive along an eave even when the roof mask
// clips one end. Use an inside/outside collar on each candidate. Two sides
// must return to roof material inside this very footprint.
export function edgeArrays(im,f,local,holes,box,step,mask,nx,blobs,prior) {
  const result=[],occupied=prior.filter(p=>p.type==='solar'),at=(i,j)=>[box[0]+(i+.5)*step,box[1]+(j+.5)*step];
  for (const b of blobs) {
    if (b.cls!==1 || b.n*step*step<8) continue;
    const runs=[];
    for (let j=b.z0;j<=b.z1;j++) {
      for (let i=b.x0;i<=b.x1;i++) {
        if (mask[j*nx+i]!==1 || i>b.x0 && mask[j*nx+i-1]===1) continue;
        let end=b.x1;
        for (let k=j;k<=b.z1 && end>=i;k++) {
          let r=i;while (r<=end && mask[k*nx+r]===1) r++;end=r-1;
          const w=(end-i+1)*step,d=(k-j+1)*step,A=w*d;
          if (A<7 || Math.min(w,d)<1.35 || Math.max(w,d)/Math.min(w,d)>7) continue;
          runs.push({i:(i+end)/2,j:(j+k)/2,w,d,A});
        }
      }
    }
    runs.sort((p,q)=>q.A-p.A);
    let attempts=0;
    for (const r of runs) {
      const [u,v]=at(r.i,r.j),[x,z]=f.world(u,v),p={x,z,u,v,w:r.w,d:r.d,angle:f.angle};
      if (occupied.some(q=>overlapsRect(p,q,-.3))) continue;
      if (++attempts>48) break;
      const inside=[],hue=[],outerHue=[],scratch=[];
      const sample=(u,v)=>im.color(...f.world(u,v),scratch);
      for (const a of [-.31,0,.31]) for (const b of [-.31,0,.31]) {
        const c=sample(u+a*r.w,v+b*r.d);if (c) {inside.push((c[0]+2*c[1]+c[2])/4);hue.push(c[2]-c[0]);}
      }
      if (inside.length<8) continue;
      const core=med(inside),colour=med(hue);
      if (inside[7]-inside[1]>52 || colour< -14) continue;
      let sides=0,roofSides=0;
      for (let side=0;side<4;side++) {
        let light=0,onRoof=0;
        for (const t of [-.32,0,.32]) {
          const U=u+(side<2?(side?1:-1)*(r.w/2+1.15):r.w*t);
          const V=v+(side<2?r.d*t:(side===3?1:-1)*(r.d/2+1.15));
          const c=sample(U,V);
          if (!c || (c[0]+2*c[1]+c[2])/4<core+14) continue;
          light++;if (contains(local,holes,U,V)) {onRoof++;outerHue.push(c[2]-c[0]);}
        }
        if (light>=2) sides++;if (onRoof>=2) roofSides++;
      }
      if (sides<3 || roofSides<2 || !outerHue.length) continue;
      const shift=colour-med(outerHue);
      if (shift<(sides===4?4:10) || colour<2 && sides<4) continue;
      occupied.push(p);result.push({...p,type:'solar',confidence:.85,blue:colour>23});
    }
  }
  return result;
}

// The component mask quantizes a laminate edge to an aerial pixel. On blue
// modules, recover a partial pixel only while it still matches the inside strip.
export function refineBlueEdges(q,im,f,bg,local,holes) {
  if (!q.blue) return q;
  let u=q.u,v=q.v,w=q.w,d=q.d;
  const c0=[],c1=[];
  for (const axis of [0,1]) for (const side of [-1,1]) for (let j=0;j<2;j++) {
    let agree=0;
    for (const t of [-.34,0,.34]) {
      const edge=axis?d/2:w/2,inside=side*(edge-.38),outside=side*(edge+.27);
      const U=u+(axis?t*w:outside),V=v+(axis?outside:t*d);
      if (!contains(local,holes,U,V)) continue;
      const a=im.color(...f.world(u+(axis?t*w:inside),v+(axis?inside:t*d)),c0);
      const b=im.color(...f.world(U,V),c1);
      if (!a || !b || b[2]-b[0]<14) continue;
      const l=(b[0]+2*b[1]+b[2])/4,core=(a[0]+2*a[1]+a[2])/4;
      if (l<bg-18 && Math.abs(l-core)<24 && Math.abs((b[2]-b[0])-(a[2]-a[0]))<15) agree++;
    }
    if (agree<2) break;
    if (axis) {v+=side*.14;d+=.28;} else {u+=side*.14;w+=.28;}
  }
  const [x,z]=f.world(u,v);
  return {...q,x,z,u,v,w,d};
}
