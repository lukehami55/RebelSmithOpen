// Where a patch of roof ends. Fire and char spread over the shingle and stop at the eave, the ridge and the chimney: nothing of them
// may hang in the air past it. Each roof seat knows how far its plane goes in eight directions; between two of them the edge is straight.
const N=8,FAR=4.2,STEP=.6,OFF=.22,S=Math.SQRT1_2,WAYS=[[1,0],[S,S],[0,1],[-S,S],[-1,0],[-S,-S],[0,-1],[S,-S]];

/** The two axes of a patch on a slope with normal n: u across, v up it. */
export function axesOf(n) {
  const l=Math.hypot(n.nx,n.ny,n.nz),a=[n.nx/l,n.ny/l,n.nz/l],cross=(p,q)=>[p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]];
  const v=cross(a,Math.abs(a[0])>.6?[0,0,1]:[1,0,0]),k=Math.hypot(...v);
  for (let i=0;i<3;i++) v[i]/=k;
  return {u:cross(v,a),v};
}
/** Metres of plain roof round a seat, in eight directions of its own plane. top(x,y,z): the height of what lies under a point. */
export function roofReach(s,top) {
  const {u,v}=axesOf(s),on=(du,dv)=>{
    const x=s.x+u[0]*du+v[0]*dv,y=s.y+u[1]*du+v[1]*dv,z=s.z+u[2]*du+v[2]*dv,h=top(x,y+1.6,z);
    return h!==null && Math.abs(h-y)<OFF;
  };
  return WAYS.map(([cu,cv])=>{
    let a=0,b=STEP;
    while (b<FAR && on(cu*b,cv*b)) {a=b;b+=STEP;}
    if (b>=FAR) return FAR;
    for (let i=0;i<3;i++) {const m=(a+b)/2;if (on(cu*m,cv*m)) a=m;else b=m;}
    return Math.max(.3,a);
  });
}
/** 0 at the seat, 1 on the edge, more past it. */
export function edgeAt(reach,du,dv) {
  const r=Math.hypot(du,dv);
  if (r<1e-6) return 0;
  const t=((Math.atan2(dv,du)/(Math.PI/4))%N+N)%N,i=Math.floor(t)%N,f=(t-Math.floor(t))*Math.PI/4;
  return r/S*(Math.sin(Math.PI/4-f)/reach[i]+Math.sin(f)/reach[(i+1)%N]);
}
