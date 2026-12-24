// Small roofs in the open: garden sheds that no map has. Pure. Returns that lie near each other in place and in height are joined; what is
// left the size of a shed is measured. Whether one is a shed is decided in its yard, with the photograph (gen/yards/sheds.js).

const LEAST=1.55,MOST=4.1,TOO_MANY=400,TURNS=24,PI2=Math.PI/2;

/**
 * points {n,x,z,hag}; at(x,z): index of the building there or -1; box: where; density: returns a square metre.
 * -> [{x,z,ux,uz,long,short,top,rough,under,over,round}]: rough = mean distance from a flat, leaning or gabled roof, m;
 *    under = returns beneath it, over = tall returns beside it, round = returns at its own height beside it (the last two a square metre, over the density)
 */
export function smallRoofs(points,at,box,density) {
  const [w,n,e,s]=box,cols=Math.ceil(e-w),rows=Math.ceil(s-n),first=new Int32Array(cols*rows).fill(-1),next=[],X=[],Z=[],H=[],state=[],out=[];
  if (!(density>=1)) return out;
  for (let i=0;i<points.n;i++) {
    const h=points.hag[i];
    if (!(h>.35 && h<7)) continue;
    const x=points.x[i]-w,z=points.z[i]-n;
    if (x<0 || z<0 || x>=e-w || z>=s-n || at(x+w,z+n)>=0) continue;
    const c=Math.floor(z)*cols+Math.floor(x);
    X.push(x);Z.push(z);H.push(h);state.push(0);next.push(first[c]);first[c]=X.length-1;
  }
  const each=(x,z,r,f)=>{
    const i1=Math.min(cols-1,Math.floor(x+r)),j1=Math.min(rows-1,Math.floor(z+r));
    for (let j=Math.max(0,Math.floor(z-r));j<=j1;j++) for (let i=Math.max(0,Math.floor(x-r));i<=i1;i++) for (let p=first[j*cols+i];p>=0;p=next[p]) if (Math.abs(X[p]-x)<=r && Math.abs(Z[p]-z)<=r) f(p);
  };
  const reach=Math.max(.75,Math.min(1.25,1.75/Math.sqrt(density))),enough=Math.max(5,density*1.6);
  for (let i=0,id=0;i<X.length;i++) {
    if (state[i] || H[i]<LEAST+.1 || H[i]>MOST-.2) continue;
    const list=[i];
    state[i]=++id;
    let p=i;
    const join=q=>{if (!state[q] && H[q]>=LEAST && H[q]<MOST && Math.abs(H[q]-H[p])<.2+.16*Math.hypot(X[q]-X[p],Z[q]-Z[p])) {state[q]=id;list.push(q);}};
    for (let a=0;a<list.length;a++) {p=list[a];each(X[p],Z[p],reach,join);}
    if (list.length<enough || list.length>=TOO_MANY) continue;
    const r=measure(list,X,Z,H);
    if (!r) continue;
    // What goes on under it and right beside it.
    let under=0,over=0,round=0;
    each(r.x,r.z,r.long/2+1.6,q=>{
      const dx=X[q]-r.x,dz=Z[q]-r.z,u=Math.abs(dx*r.ux+dz*r.uz)-r.long/2,v=Math.abs(dz*r.ux-dx*r.uz)-r.short/2;
      if (u<-.25 && v<-.25) {if (H[q]<1.4) under++;}
      else if ((u>.25 || v>.25) && u<1.3 && v<1.3) {if (H[q]>1.4) round++;if (H[q]>3.6) over++;}
    });
    const ring=((r.long+2.6)*(r.short+2.6)-(r.long+.3)*(r.short+.3))*density;
    out.push({...r,x:r.x+w,z:r.z+n,under:under/list.length,over:over/ring,round:round/ring});
  }
  return out;
}

/** The least box round a group, if it is a shed's size, and how well a roof fits it. */
function measure(list,X,Z,H) {
  let best=null;
  for (let k=0;k<TURNS;k++) {
    const c=Math.cos(k/TURNS*PI2),q=Math.sin(k/TURNS*PI2);
    let u0=Infinity,u1=-Infinity,v0=Infinity,v1=-Infinity;
    for (const p of list) {const u=X[p]*c+Z[p]*q,v=Z[p]*c-X[p]*q;if (u<u0) u0=u;if (u>u1) u1=u;if (v<v0) v0=v;if (v>v1) v1=v;}
    const area=(u1-u0+.3)*(v1-v0+.3);
    if (!best || area<best.area) best={area,c,q,u0,u1,v0,v1};
  }
  let long=best.u1-best.u0,short=best.v1-best.v0,ux=best.c,uz=best.q;
  const cu=(best.u0+best.u1)/2,cv=(best.v0+best.v1)/2,x=cu*ux-cv*uz,z=cu*uz+cv*ux;
  if (short>long) [long,short,ux,uz]=[short,long,-uz,ux];
  if (long<1.4 || long>6.5 || short<1.1 || short>4.6) return null;
  const heights=list.map(p=>H[p]).sort((a,b)=>a-b),mid=heights[Math.floor(list.length/2)];
  const lean=(ax,az)=>{
    let sx=0,sh=0,sxx=0,sxh=0,miss=0;
    for (const p of list) {const v=Math.abs((X[p]-x)*ax+(Z[p]-z)*az);sx+=v;sh+=H[p];sxx+=v*v;sxh+=v*H[p];}
    const n=list.length,k=(n*sxh-sx*sh)/(n*sxx-sx*sx || 1),b=(sh-k*sx)/n;
    for (const p of list) miss+=Math.abs(H[p]-b-k*Math.abs((X[p]-x)*ax+(Z[p]-z)*az));
    return miss/n;
  };
  const rough=Math.min(heights.reduce((t,h)=>t+Math.abs(h-mid),0)/list.length,lean(ux,uz),lean(-uz,ux));
  return {x,z,ux,uz,long,short,top:heights[Math.min(list.length-1,Math.floor(list.length*.9))],rough};
}
