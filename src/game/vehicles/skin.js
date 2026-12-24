// The painted skin of a vehicle: windows, shut lines, lamps and trim as signed distances in four flat views
// (side, top, front, rear), one small texture per kind. Every tier reads the same skin, so tiers cannot disagree,
// and an edge stays sharp however close the camera comes. Pure; no three.
//
// Channels, positive inside:  sheet 0: seam A, seam B (the sign only tells sides), glass, dark trim
//                             sheet 1: lamp, amber lens, bright (chrome; inside a lamp its bulb), second colour
export const SIZE=384,CH={seamA:0,seamB:1,glass:2,trim:3,lamp:4,amber:5,bright:6,second:7};
const M=.05; // metres of margin about the body
// Texel boxes: side, top, front, rear (u0,v0,u1,v1).
const BOX=[[2,2,382,128],[2,134,382,204],[2,210,188,382],[196,210,382,382]];

/** How a view maps: metres (a along u, b along v) to texels. */
export function layoutOf(spec) {
  const z0=spec.rear-M,z1=spec.front+M,y1=spec.height+M,x1=spec.width/2+M;
  const range=[[z0,0,z1,y1],[z0,-M,z1,x1],[-M,0,x1,y1],[-M,0,x1,y1]];
  return {reach:Math.max(.04,(z1-z0)/380*2.6),range};
}
/** Texture coordinate 0..1 of a point {z,y,x>=0} in a view. */
export function skinUv(layout,view,z,y,x,out) {
  const [a0,b0,a1,b1]=layout.range[view],[u0,v0,u1,v1]=BOX[view],a=view<2?z:x,b=view===1?x:y;
  out[0]=(u0+(a-a0)/(a1-a0)*(u1-u0))/SIZE;out[1]=(v0+(b-b0)/(b1-b0)*(v1-v0))/SIZE;
  return out;
}

/** Corners of a polygon rounded by r (metres), each by a short arc. */
export function round(points,r,n=3) {
  const out=[],L=points.length;
  points.forEach((p,i)=>{
    const a=points[(i+L-1)%L],b=points[(i+1)%L],da=Math.hypot(a[0]-p[0],a[1]-p[1]),db=Math.hypot(b[0]-p[0],b[1]-p[1]),k=Math.min(typeof r==='number'?r:r[i],da*.48,db*.48);
    if (k<.002) {out.push(p);return;}
    const s=[p[0]+(a[0]-p[0])/da*k,p[1]+(a[1]-p[1])/da*k],e=[p[0]+(b[0]-p[0])/db*k,p[1]+(b[1]-p[1])/db*k];
    for (let j=0;j<=n;j++) {const t=j/n,q=1-t;out.push([s[0]*q*q+p[0]*2*q*t+e[0]*t*t,s[1]*q*q+p[1]*2*q*t+e[1]*t*t]);}
  });
  return out;
}

export function createSkin(spec) {
  const layout=layoutOf(spec),R=layout.reach,data=new Uint8Array(SIZE*SIZE*8); // two sheets end to end
  const views={side:0,top:1,front:2,rear:3};
  /** points: one ring, or [outer, ...holes]. */
  function polygon(view,channel,shape) {
    const rings=typeof shape[0][0]==='number'?[shape]:shape,points=rings.flat(),v=views[view],[a0,b0,a1,b1]=layout.range[v],[u0,v0,u1,v1]=BOX[v],sa=(a1-a0)/(u1-u0),sb=(b1-b0)/(v1-v0),n=points.length;
    let lo0=Infinity,lo1=Infinity,hi0=-Infinity,hi1=-Infinity;
    for (const [a,b] of points) {lo0=Math.min(lo0,a);lo1=Math.min(lo1,b);hi0=Math.max(hi0,a);hi1=Math.max(hi1,b);}
    const i0=Math.max(u0-2,Math.floor(u0+(lo0-R-a0)/sa)),i1=Math.min(u1+1,Math.ceil(u0+(hi0+R-a0)/sa)),j0=Math.max(v0-2,Math.floor(v0+(lo1-R-b0)/sb)),j1=Math.min(v1+1,Math.ceil(v0+(hi1+R-b0)/sb));
    const sheet=channel>3?SIZE*SIZE*4:0,c=channel&3,X=new Float64Array(n),Y=new Float64Array(n),EX=new Float64Array(n),EY=new Float64Array(n),IL=new Float64Array(n);
    const prev=new Int32Array(n);
    let at=0;
    for (const ring of rings) {ring.forEach((p,k)=>{X[at+k]=p[0];Y[at+k]=p[1];prev[at+k]=at+(k+ring.length-1)%ring.length;});at+=ring.length;}
    for (let k=0;k<n;k++) {const l=prev[k];EX[k]=X[l]-X[k];EY[k]=Y[l]-Y[k];IL[k]=1/(EX[k]*EX[k]+EY[k]*EY[k] || 1e-12);}
    // Only texels within reach of an edge need its distance; the rest are plainly in or out (crossings, row by row).
    const wide=i1-i0+1,row=new Float64Array(Math.max(0,wide)),flips=new Uint8Array(Math.max(0,wide)+1);
    for (let j=j0;j<=j1;j++) {
      const b=b0+(j+.5-v0)*sb;
      row.fill(R*R*1.01);flips.fill(0);
      for (let k=0;k<n;k++) {
        const l=prev[k],px=X[k],py=Y[k],ex=EX[k],ey=EY[k],qy=py+ey;
        if ((py>b)!==(Y[l]>b)) {const x=ex*(b-py)/ey+px;let c=Math.max(0,Math.min(wide,Math.ceil((x-a0)/sa+u0-.5)-i0));flips[c]^=1;}
        const lo=Math.min(py,qy),hi=Math.max(py,qy);
        if (b<lo-R || b>hi+R) continue;
        // The stretch of the edge within reach of this row.
        let s=0,e=1;
        if (hi-lo>1e-9) {const p=(b-R-py)/ey,q=(b+R-py)/ey;s=Math.max(0,Math.min(p,q));e=Math.min(1,Math.max(p,q));}
        const xs=px+ex*s,xe=px+ex*e,c0=Math.max(0,Math.floor((Math.min(xs,xe)-R-a0)/sa+u0-.5)-i0),c1=Math.min(wide-1,Math.ceil((Math.max(xs,xe)+R-a0)/sa+u0-.5)-i0);
        for (let c=c0;c<=c1;c++) {
          const wx=a0+(c+i0+.5-u0)*sa-px,wy=b-py;
          let t=(wx*ex+wy*ey)*IL[k];
          t=t<0?0:t>1?1:t;
          const dx=wx-ex*t,dy=wy-ey*t,q=dx*dx+dy*dy;
          if (q<row[c]) row[c]=q;
        }
      }
      let odd=0;
      for (let c=0;c<=wide;c++) odd^=flips[c];
      for (let i=i0;i<=i1;i++) {
        odd^=flips[i-i0];
        const inside=odd===1,d=Math.sqrt(row[i-i0])*(inside?1:-1),o=sheet+(j*SIZE+i)*4+c,value=Math.max(1,Math.min(255,Math.round(128+d/R*127)));
        if (channel<2?!data[o] || Math.abs(value-128)<Math.abs(data[o]-128) || inside && data[o]<128:value>data[o]) data[o]=value;
      }
    }
  }
  const add=(view,channel,points)=>{
    const c=CH[channel];
    polygon(view,c,points);
    if (view!=='side') {const f=view==='top'?([z,x])=>[z,-x]:([x,y])=>[-x,y];polygon(view,c,typeof points[0][0]==='number'?points.map(f):points.map(r=>r.map(f)));} // both halves meet in the middle
  };
  return {data,layout,add};
}
