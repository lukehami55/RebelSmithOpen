// Triangle soup of one tile on a flat grid: rays, spheres and floors against what is drawn.
// Pure and allocation-free in queries. Degenerate triangles (destroyed parts) never hit.
export const CELL=8;
const FAR=120; // metres beyond the tile: a building or a deck belongs to one tile but may reach into the next

/** Materials with no body. Ground has its own finer index. */
export const HOLLOW=new Set(['water','paint','recPaint','bldgSign','bldgFar','ground','street','gutter','lot','driveAsphalt','driveConcrete','sidewalk','curb','trail','bed']);
/** Rays that see or shoot pass these; bodies do not. */
export const SHEER=new Set(['recFabric']);

const bodies=(packets,near=false)=>packets.filter(m=>m && m.index && m.position && !HOLLOW.has(m.material) && (near || !m.fade)).slice(0,250);

/** Resumable: step(ms) returns the index when finished, else null. */
export function solidBuilder(packets,bounds,{near=false}={}) {
  const meshes=bodies(packets,near),box=[...bounds];
  for (const {position:p,bounds:b} of meshes) {
    if (b) {box[0]=Math.min(box[0],b[0]);box[1]=Math.min(box[1],b[2]);box[2]=Math.max(box[2],b[3]);box[3]=Math.max(box[3],b[5]);}
    else for (let k=0;k<p.length;k+=3) {box[0]=Math.min(box[0],p[k]);box[1]=Math.min(box[1],p[k+2]);box[2]=Math.max(box[2],p[k]);box[3]=Math.max(box[3],p[k+2]);}
  }
  const low=(v,edge)=>edge-Math.ceil(Math.min(FAR,Math.max(0,edge-v))/CELL)*CELL,high=(v,edge)=>edge+Math.ceil(Math.min(FAR,Math.max(0,v-edge))/CELL)*CELL;
  const w=low(box[0],bounds[0]),n=low(box[1],bounds[1]),cols=Math.round((high(box[2],bounds[2])-w)/CELL),rows=Math.round((high(box[3],bounds[3])-n)/CELL);
  const counts=new Uint32Array(cols*rows+1);
  let fill=null,data=null,pass=0,mesh=0,tri=0,index=null;
  const work=function* () {
    for (pass=0;pass<2;pass++) {
      if (pass) {
        for (let i=1;i<counts.length;i++) counts[i]+=counts[i-1];
        fill=counts.slice();data=new Uint32Array(counts[counts.length-1]);
      }
      for (mesh=0;mesh<meshes.length;mesh++) {
        const {position:p,index:ix}=meshes[mesh],total=ix.length/3;
        for (tri=0;tri<total;tri++) {
          if ((tri&511)===511) yield;
          const a=ix[tri*3]*3,b=ix[tri*3+1]*3,c=ix[tri*3+2]*3;
          if (a===b || b===c) continue;
          const x0=Math.min(p[a],p[b],p[c]),x1=Math.max(p[a],p[b],p[c]),z0=Math.min(p[a+2],p[b+2],p[c+2]),z1=Math.max(p[a+2],p[b+2],p[c+2]);
          const c0=Math.max(0,Math.floor((x0-w)/CELL)),c1=Math.min(cols-1,Math.floor((x1-w)/CELL)),r0=Math.max(0,Math.floor((z0-n)/CELL)),r1=Math.min(rows-1,Math.floor((z1-n)/CELL));
          for (let r=r0;r<=r1;r++) for (let k=c0;k<=c1;k++) {
            const cell=r*cols+k;
            if (pass) data[fill[cell]++]=(mesh<<24|tri)>>>0; else counts[cell+1]++;
          }
        }
      }
    }
    index={w,n,e:w+cols*CELL,s:n+rows*CELL,cols,rows,starts:counts,data,meshes,extra:[]};
  }();
  return {
    step(ms=Infinity,now=()=>performance.now()) {
      const end=now()+ms;
      while (!work.next().done) if (now()>end) return null;
      return index;
    },
  };
}
export const buildSolid=(packets,bounds,options)=>solidBuilder(packets,bounds,options).step();
/** The index of a tile as its worker sends it along: which meshes it is of is told by their number, for the page has them too. */
export function packSolid(packets,bounds) {
  const {meshes,extra,...grid}=buildSolid(packets,bounds);
  void extra;
  return {...grid,of:packets.length,bodies:meshes.length};
}
/** The same index over the page's own packets, or null where those are not the ones it was made of. */
export function unpackSolid(solid,packets) {
  if (!solid) return null;
  const {of,bodies:n,...grid}=solid,meshes=bodies(packets.slice(0,of));
  return meshes.length===n && !bodies(packets.slice(of)).length?{...grid,meshes,extra:[]}:null;
}

/** Ray against one triangle, both faces. Returns t or -1. d need not be unit. */
export function rayTriangle(ox,oy,oz,dx,dy,dz,ax,ay,az,bx,by,bz,cx,cy,cz) {
  const e1x=bx-ax,e1y=by-ay,e1z=bz-az,e2x=cx-ax,e2y=cy-ay,e2z=cz-az;
  const hx=dy*e2z-dz*e2y,hy=dz*e2x-dx*e2z,hz=dx*e2y-dy*e2x,det=e1x*hx+e1y*hy+e1z*hz;
  if (det>-1e-12 && det<1e-12) return -1;
  const f=1/det,sx=ox-ax,sy=oy-ay,sz=oz-az,u=f*(sx*hx+sy*hy+sz*hz);
  if (u<-1e-5 || u>1.00001) return -1;
  const qx=sy*e1z-sz*e1y,qy=sz*e1x-sx*e1z,qz=sx*e1y-sy*e1x,v=f*(dx*qx+dy*qy+dz*qz);
  if (v<-1e-5 || u+v>1.00001) return -1;
  return f*(e2x*qx+e2y*qy+e2z*qz);
}

function triNormal(p,a,b,c,out) {
  const ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2];
  let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
  const l=Math.hypot(nx,ny,nz) || 1;
  out.nx=nx/l;out.ny=ny/l;out.nz=nz/l;
}

/**
 * Nearest hit of o+d*t, 0<=t<=max, d unit. Fills out {t,nx,ny,nz,material,mesh,tri}, the normal facing the ray.
 * Returns true on a hit nearer than max.
 */
export function rayGrid(index,ox,oy,oz,dx,dy,dz,max,out,{sheer=true,only=null}={}) {
  const {w,n,cols,rows,starts,data,meshes}=index;
  // Clip to the grid.
  let t0=0,t1=max;
  for (const [o,d,lo,hi] of [[ox,dx,w,w+cols*CELL],[oz,dz,n,n+rows*CELL]]) {
    if (Math.abs(d)<1e-9) {if (o<lo || o>hi) return false;continue;}
    let a=(lo-o)/d,b=(hi-o)/d;
    if (a>b) {const q=a;a=b;b=q;}
    if (a>t0) t0=a;
    if (b<t1) t1=b;
  }
  if (t0>t1) return false;
  const x=ox+dx*t0,z=oz+dz*t0;
  let c=Math.max(0,Math.min(cols-1,Math.floor((x-w)/CELL))),r=Math.max(0,Math.min(rows-1,Math.floor((z-n)/CELL)));
  const sc=dx>0?1:-1,sr=dz>0?1:-1;
  let tc=Math.abs(dx)<1e-9?Infinity:(w+(c+(dx>0?1:0))*CELL-ox)/dx,tr=Math.abs(dz)<1e-9?Infinity:(n+(r+(dz>0?1:0))*CELL-oz)/dz;
  const ic=Math.abs(dx)<1e-9?Infinity:CELL/Math.abs(dx),ir=Math.abs(dz)<1e-9?Infinity:CELL/Math.abs(dz);
  let best=max,found=false;
  for (;;) {
    const cell=r*cols+c,leave=Math.min(tc,tr,t1);
    for (let k=starts[cell];k<starts[cell+1];k++) {
      const ref=data[k],mesh=meshes[ref>>>24];
      if (sheer===false && SHEER.has(mesh.material) || only && !only(mesh.material)) continue;
      const q=(ref&0xffffff)*3,{position:p,index:ix}=mesh,a=ix[q]*3,b=ix[q+1]*3,e=ix[q+2]*3;
      const t=rayTriangle(ox,oy,oz,dx,dy,dz,p[a],p[a+1],p[a+2],p[b],p[b+1],p[b+2],p[e],p[e+1],p[e+2]);
      if (t>=0 && t<best) {
        best=t;found=true;
        triNormal(p,a,b,e,out);
        out.t=t;out.material=mesh.material;out.mesh=mesh;out.tri=ref&0xffffff;
      }
    }
    if (best<=leave || leave>=t1) break;
    if (tc<tr) {c+=sc;tc+=ic;if (c<0 || c>=cols) break;} else {r+=sr;tr+=ir;if (r<0 || r>=rows) break;}
  }
  for (const mesh of index.extra) { // patched walls, few triangles
    if (sheer===false && SHEER.has(mesh.material)) continue;
    const p=mesh.position,b=mesh.box;
    if (b && !rayBox(ox,oy,oz,dx,dy,dz,best,b,0)) continue;
    for (let q=0;q<mesh.count*3;q+=9) {
      if (mesh.boxes && q%576===0 && !rayBox(ox,oy,oz,dx,dy,dz,best,mesh.boxes,q/96)) {q+=567;continue;}
      const t=rayTriangle(ox,oy,oz,dx,dy,dz,p[q],p[q+1],p[q+2],p[q+3],p[q+4],p[q+5],p[q+6],p[q+7],p[q+8]);
      if (t>=0 && t<best) {best=t;found=true;triNormal(p,q,q+3,q+6,out);out.t=t;out.material=mesh.material;out.mesh=null;out.tri=-1;}
    }
  }
  if (found && out.nx*dx+out.ny*dy+out.nz*dz>0) {out.nx=-out.nx;out.ny=-out.ny;out.nz=-out.nz;}
  return found;
}

// Patched walls carry a box for each 64 triangles: [x0,y0,z0,x1,y1,z1] from o on.
const apart=(b,o,x0,y0,z0,x1,y1,z1)=>b[o]>x1 || b[o+3]<x0 || b[o+1]>y1 || b[o+4]<y0 || b[o+2]>z1 || b[o+5]<z0;
function rayBox(ox,oy,oz,dx,dy,dz,max,b,o) {
  let t0=0,t1=max;
  for (let i=0;i<3;i++) {
    const p=i===0?ox:i===1?oy:oz,d=i===0?dx:i===1?dy:dz,lo=b[o+i]-1e-3,hi=b[o+i+3]+1e-3;
    if (Math.abs(d)<1e-9) {if (p<lo || p>hi) return false;continue;}
    let u=(lo-p)/d,v=(hi-p)/d;
    if (u>v) {const w=u;u=v;v=w;}
    if (u>t0) t0=u;
    if (v<t1) t1=v;
    if (t0>t1) return false;
  }
  return true;
}

/** A growing list of loose triangles, nine floats each. */
export class Soup {
  constructor(capacity=256) {this.p=new Float32Array(capacity*9);this.count=0;}
  clear() {this.count=0;}
  add(ax,ay,az,bx,by,bz,cx,cy,cz) {
    if (this.count*9===this.p.length) {const n=new Float32Array(this.p.length*2);n.set(this.p);this.p=n;}
    const q=this.count++*9,p=this.p;
    p[q]=ax;p[q+1]=ay;p[q+2]=az;p[q+3]=bx;p[q+4]=by;p[q+5]=bz;p[q+6]=cx;p[q+7]=cy;p[q+8]=cz;
  }
}

/** Copy every triangle whose box meets the given box into a Soup. */
export function gatherGrid(index,x0,y0,z0,x1,y1,z1,soup) {
  const {w,n,cols,rows,starts,data,meshes}=index;
  const c0=Math.max(0,Math.floor((x0-w)/CELL)),c1=Math.min(cols-1,Math.floor((x1-w)/CELL)),r0=Math.max(0,Math.floor((z0-n)/CELL)),r1=Math.min(rows-1,Math.floor((z1-n)/CELL));
  for (let r=r0;r<=r1;r++) for (let c=c0;c<=c1;c++) {
    const cell=r*cols+c;
    for (let k=starts[cell];k<starts[cell+1];k++) {
      const ref=data[k],{position:p,index:ix}=meshes[ref>>>24],q=(ref&0xffffff)*3,a=ix[q]*3,b=ix[q+1]*3,e=ix[q+2]*3;
      if (a===b) continue;
      const ay=p[a+1],by=p[b+1],cy=p[e+1];
      if (ay<y0 && by<y0 && cy<y0 || ay>y1 && by>y1 && cy>y1) continue;
      const ax=p[a],bx=p[b],cx=p[e];
      if (ax<x0 && bx<x0 && cx<x0 || ax>x1 && bx>x1 && cx>x1) continue;
      const az=p[a+2],bz=p[b+2],cz=p[e+2];
      if (az<z0 && bz<z0 && cz<z0 || az>z1 && bz>z1 && cz>z1) continue;
      soup.add(ax,ay,az,bx,by,bz,cx,cy,cz);
    }
  }
  for (const {position:p,count,box,boxes} of index.extra) for (let q=0;q<count*3;q+=9) {
    if (box && apart(box,0,x0,y0,z0,x1,y1,z1)) break;
    if (boxes && q%576===0 && apart(boxes,q/96,x0,y0,z0,x1,y1,z1)) {q+=567;continue;}
    if (Math.max(p[q],p[q+3],p[q+6])<x0 || Math.min(p[q],p[q+3],p[q+6])>x1 || Math.max(p[q+1],p[q+4],p[q+7])<y0 || Math.min(p[q+1],p[q+4],p[q+7])>y1 || Math.max(p[q+2],p[q+5],p[q+8])<z0 || Math.min(p[q+2],p[q+5],p[q+8])>z1) continue;
    soup.add(p[q],p[q+1],p[q+2],p[q+3],p[q+4],p[q+5],p[q+6],p[q+7],p[q+8]);
  }
}

const near={x:0,y:0,z:0};
/** Closest point on a triangle (Ericson). */
export function closestOnTriangle(px,py,pz,ax,ay,az,bx,by,bz,cx,cy,cz,out=near) {
  const abx=bx-ax,aby=by-ay,abz=bz-az,acx=cx-ax,acy=cy-ay,acz=cz-az,apx=px-ax,apy=py-ay,apz=pz-az;
  const d1=abx*apx+aby*apy+abz*apz,d2=acx*apx+acy*apy+acz*apz;
  if (d1<=0 && d2<=0) {out.x=ax;out.y=ay;out.z=az;return out;}
  const bpx=px-bx,bpy=py-by,bpz=pz-bz,d3=abx*bpx+aby*bpy+abz*bpz,d4=acx*bpx+acy*bpy+acz*bpz;
  if (d3>=0 && d4<=d3) {out.x=bx;out.y=by;out.z=bz;return out;}
  const vc=d1*d4-d3*d2;
  if (vc<=0 && d1>=0 && d3<=0) {const v=d1/(d1-d3);out.x=ax+v*abx;out.y=ay+v*aby;out.z=az+v*abz;return out;}
  const cpx=px-cx,cpy=py-cy,cpz=pz-cz,d5=abx*cpx+aby*cpy+abz*cpz,d6=acx*cpx+acy*cpy+acz*cpz;
  if (d6>=0 && d5<=d6) {out.x=cx;out.y=cy;out.z=cz;return out;}
  const vb=d5*d2-d1*d6;
  if (vb<=0 && d2>=0 && d6<=0) {const v=d2/(d2-d6);out.x=ax+v*acx;out.y=ay+v*acy;out.z=az+v*acz;return out;}
  const va=d3*d6-d5*d4;
  if (va<=0 && d4-d3>=0 && d5-d6>=0) {const v=(d4-d3)/(d4-d3+d5-d6);out.x=bx+v*(cx-bx);out.y=by+v*(cy-by);out.z=bz+v*(cz-bz);return out;}
  const k=1/(va+vb+vc),v=vb*k,q=vc*k;
  out.x=ax+abx*v+acx*q;out.y=ay+aby*v+acy*q;out.z=az+abz*v+acz*q;
  return out;
}

/** Deepest contact of a sphere with a Soup: fills out {depth,nx,ny,nz} and returns true. */
export function sphereSoup(soup,x,y,z,r,out) {
  const p=soup.p;
  let best=0;
  for (let k=0,q=0;k<soup.count;k++,q+=9) {
    const ax=p[q],bx=p[q+3],cx=p[q+6];
    if (ax>x+r && bx>x+r && cx>x+r || ax<x-r && bx<x-r && cx<x-r) continue;
    const ay=p[q+1],by=p[q+4],cy=p[q+7];
    if (ay>y+r && by>y+r && cy>y+r || ay<y-r && by<y-r && cy<y-r) continue;
    const c=closestOnTriangle(x,y,z,ax,ay,p[q+2],bx,by,p[q+5],cx,cy,p[q+8]);
    const ox=x-c.x,oy=y-c.y,oz=z-c.z,d2=ox*ox+oy*oy+oz*oz;
    if (d2>=r*r) continue;
    const d=Math.sqrt(d2),depth=r-d;
    if (depth<=best) continue;
    best=depth;
    if (d>1e-5) {out.nx=ox/d;out.ny=oy/d;out.nz=oz/d;}
    else {
      triNormal(p,q,q+3,q+6,out);
      if (out.ny<0) {out.nx=-out.nx;out.ny=-out.ny;out.nz=-out.nz;}
    }
  }
  out.depth=best;
  return best>0;
}

/** First crossing of a Soup by a segment, as a fraction 0..1, or -1. Fills the facing normal. */
export function segmentSoup(soup,ax,ay,az,bx,by,bz,out) {
  const p=soup.p,dx=bx-ax,dy=by-ay,dz=bz-az;
  let best=2;
  for (let k=0,q=0;k<soup.count;k++,q+=9) {
    const t=rayTriangle(ax,ay,az,dx,dy,dz,p[q],p[q+1],p[q+2],p[q+3],p[q+4],p[q+5],p[q+6],p[q+7],p[q+8]);
    if (t>=0 && t<=1 && t<best) {best=t;triNormal(p,q,q+3,q+6,out);}
  }
  if (best>1) return -1;
  if (out.nx*dx+out.ny*dy+out.nz*dz>0) {out.nx=-out.nx;out.ny=-out.ny;out.nz=-out.nz;}
  return best;
}

/** Highest surface of one material at or below y, over the padded tile. Returns y or null; fills the normal. */
export function floorGrid(index,x,z,y,out,material='deck') {
  const {w,n,cols,rows,starts,data,meshes}=index,c=Math.floor((x-w)/CELL),r=Math.floor((z-n)/CELL);
  if (c<0 || r<0 || c>=cols || r>=rows) return null;
  const cell=r*cols+c;
  let best=null;
  for (let k=starts[cell];k<starts[cell+1];k++) {
    const ref=data[k],mesh=meshes[ref>>>24];
    if (mesh.material!==material) continue;
    const {position:p,index:ix}=mesh,q=(ref&0xffffff)*3,a=ix[q]*3,b=ix[q+1]*3,e=ix[q+2]*3;
    const ux=p[b]-p[a],uz=p[b+2]-p[a+2],vx=p[e]-p[a],vz=p[e+2]-p[a+2],den=ux*vz-uz*vx;
    if (Math.abs(den)<1e-7) continue;
    const qx=x-p[a],qz=z-p[a+2],s=(qx*vz-qz*vx)/den,t=(ux*qz-uz*qx)/den;
    if (s<-1e-4 || t<-1e-4 || s+t>1.0002) continue;
    const h=p[a+1]+s*(p[b+1]-p[a+1])+t*(p[e+1]-p[a+1]);
    if (h<=y && (best===null || h>best)) {best=h;triNormal(p,a,b,e,out);if (out.ny<0) {out.nx=-out.nx;out.ny=-out.ny;out.nz=-out.nz;}}
  }
  return best;
}
