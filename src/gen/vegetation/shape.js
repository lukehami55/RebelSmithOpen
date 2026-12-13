// Geometry sink for plant parts plus the few vector helpers they need (pure).
// Per vertex: position, bent normal, uv, data = [texture layer (+128: thins out as it turns edge-on), occlusion 0..255, flex 0..255,
// leaf 0..255] and root = the point this piece grows from or folds back into, with w: 0 stays whole, .75 wood (root on its axis), 1 a
// leaf, 2+h wood or leaf of a clump whose lowest leaf hangs at height h. rank: when it leaves with distance (0 never; glsl.js vegGrown); triangles
// are kept in order of rank, so every distance draws a prefix of one index.
export const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k];
export const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
export const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
export const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const len=a=>Math.hypot(a[0],a[1],a[2]);
export const norm=a=>{const l=len(a) || 1;return [a[0]/l,a[1]/l,a[2]/l];};
export const lerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
export const clamp=(v,a,b)=>v<a?a:v>b?b:v;
export const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);};
export const jitter=(random,k)=>[(random()-.5)*2*k,(random()-.5)*2*k,(random()-.5)*2*k];

export class Shape {
  constructor() {this.p=[];this.n=[];this.uv=[];this.d=[];this.i=[];this.r=[];this.k=[];this.at=0;}
  get triangles() {return this.i.length/3;}
  vertex(p,n,u,v,layer,ao,flex,leaf,root=p,hold=0) {
    this.p.push(p[0],p[1],p[2]);this.n.push(n[0],n[1],n[2]);this.uv.push(u,v);
    this.d.push(layer,Math.round(clamp(ao,0,1)*255),Math.round(clamp(flex,0,1)*255),Math.round(leaf*255));
    this.r.push(root[0],root[1],root[2],hold);
    this.k.push(this.at);
    return this.p.length/3-1;
  }
  quadIndex(a,b,c,d) {this.i.push(a,b,c,a,c,d);}

  /** Tapered tube through points with radii. v runs along the length in metres so bark keeps its scale. */
  tube(points,radii,sides,layer,{tile=1,flex=()=>0,ao=()=>1,flute=0,leaf=0,cap=false,lobes=null,hold=.75}={}) {
    let ref=Math.abs(norm(sub(points[1],points[0]))[1])>.9?[1,0,0]:[0,1,0],start=-1,along=0;
    const around=Math.max(1,Math.round(2*Math.PI*radii[0]/tile*1.2));
    for (let k=0;k<points.length;k++) {
      const lo=Math.max(0,k-1),hi=Math.min(points.length-1,k+1);
      const axis=sub(points[hi],points[lo]),length=len(axis) || 1,t=[axis[0]/length,axis[1]/length,axis[2]/length];
      const b=norm(cross(t,ref)),c=norm(cross(b,t));
      ref=c;
      if (k) along+=len(sub(points[k],points[k-1]));
      const row=this.p.length/3,lobe=lobes?.(k),v=k/(points.length-1),shade=ao(v),wind=flex(v);
      // Lean the normal up where the trunk flares into the roots, down under
      // a widening shoulder. The tangent and slope are shared across the ring.
      const slope=(radii[lo]-radii[hi])/Math.max(.001,length),scale=1/Math.sqrt(1+slope*slope);
      for (let s=0;s<=sides;s++) {
        const a=s/sides*Math.PI*2,x=Math.cos(a),y=Math.sin(a),dir=add([b[0]*x,b[1]*x,b[2]*x],c,y);
        const rib=(flute?flute*Math.cos(a*Math.floor(sides/2)):0)+(lobe?lobe[1]*Math.cos(a*lobe[0]+lobe[2]):0);
        const n=[(dir[0]+t[0]*slope)*scale,(dir[1]+t[1]*slope)*scale,(dir[2]+t[2]*slope)*scale];
        this.vertex(add(points[k],dir,radii[k]*(1+rib)),n,s/sides*around,along/tile,layer,shade*(1+rib*.7),wind,leaf,points[k],hold);
      }
      if (start>=0) for (let s=0;s<sides;s++) this.i.push(start+s,row+s,row+s+1,start+s,row+s+1,start+s+1);
      start=row;
    }
    if (cap) {
      const top=points.at(-1),t=norm(sub(top,points.at(-2))),o=this.vertex(add(top,t,radii.at(-1)*.6),t,.5,along/tile,layer,1,flex(1),leaf,top,hold);
      for (let s=0;s<sides;s++) this.i.push(start+s,o,start+s+1);
    }
  }

  /** Card from a base point along `dir`, `width` wide. Normal and occlusion come from shade(point). */
  // pivot: where along it the card folds to and grows from (default its base); widen: it folds to and grows from its own midline.
  card(base,dir,right,length,width,layer,shade,{bend=0,segments=1,flex=.5,v0=0,v1=1,anchor=0,leaf=1,hold=1,strip=length>=width*2.4 || width>=length*2.4,pivot=anchor,widen=false}={}) {
    // Strips are always edge-on one way: only pieces near square thin out.
    if (!strip) layer+=128;
    const up=norm(cross(right,dir)),root=add(add(base,dir,length*(pivot-anchor)),up,-bend*length*pivot*pivot);
    for (let k=0;k<=segments;k++) {
      const t=k/segments,c=add(add(base,dir,length*(t-anchor)),up,-bend*length*t*t),row=this.p.length/3;
      for (const s of [-.5,.5]) {
        const q=add(c,right,s*width),{normal,ao}=shade(q);
        this.vertex(q,normal,s<0?.012:.988,1-(v0+(v1-v0)*t)*.976-.012,layer,ao,flex,leaf,widen?c:root,hold);
      }
      if (k) this.quadIndex(row-2,row-1,row+1,row);
    }
  }

  arrays() {
    // A branch or spray keeps one rank throughout. Sort runs instead of
    // individual triangles, preserving the original order of equal ranks.
    const count=this.p.length/3,tri=this.i.length/3,runs=[];
    for (let a=0;a<this.i.length;) {
      const start=a,rank=this.k[this.i[a]];
      do {a+=3;} while (a<this.i.length && this.k[this.i[a]]===rank);
      runs.push({start,end:a,rank});
    }
    runs.sort((a,b)=>a.rank-b.rank);
    const index=count>65535?new Uint32Array(this.i.length):new Uint16Array(this.i.length),ranks=new Float32Array(tri);
    let n=0;
    for (const {start,end,rank} of runs) for (let i=start;i<end;i+=3) {
      ranks[n/3]=rank;
      index[n++]=this.i[i];index[n++]=this.i[i+1];index[n++]=this.i[i+2];
    }
    const normal=new Int8Array(this.n.length);
    for (let i=0;i<normal.length;i++) normal[i]=Math.round(clamp(this.n[i],-1,1)*127);
    return {position:new Float32Array(this.p),rank:new Float32Array(this.k),ranks,
      normal,
      uv:new Float32Array(this.uv),root:new Float32Array(this.r),data:Uint8Array.from(this.d),
      index,triangles:this.triangles};
  }
}

/** Any unit vector perpendicular to d, turned by angle. */
export function perpendicular(d,angle) {
  const a=norm(cross(d,Math.abs(d[1])>.95?[1,0,0]:[0,1,0])),b=cross(d,a);
  return norm(add([a[0]*Math.cos(angle),a[1]*Math.cos(angle),a[2]*Math.cos(angle)],b,Math.sin(angle)));
}

export function bezier(a,b,c,steps) {
  const out=[];
  for (let i=0;i<=steps;i++) {const t=i/steps,s=1-t;out.push([0,1,2].map(k=>a[k]*s*s+2*b[k]*s*t+c[k]*t*t));}
  return out;
}

/** Stratified rank of the i-th of a set (van der Corput), turned by `shift`: every prefix of ranks spreads evenly over the set. */
export function stratum(i,shift=0) {
  let v=0,f=.5;
  for (let n=i+1;n;n>>=1,f/=2) if (n&1) v+=f;
  return (v+shift)%1;
}
/** Rank of wood `r` metres thick: it leaves once thinner than about three pixels (finer is hidden in the leaves), at the distances of the balanced tiers. */
export const woodRank=r=>1.28*Math.min(1,(17/Math.max(17,560*r))**1.6);
