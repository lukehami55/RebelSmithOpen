// Meshes a region on a world-aligned grid. Interior cells become plain quads;
// cells the outline crosses are clipped and triangulated. Vertices sit on the
// shared height function, so neighbouring regions meet along the same points.
import earcut from 'earcut';
import {SCALE,areaOf,intersect,toPolygons} from './clip.js';

const rect=(x0,z0,x1,z1)=>[[{X:x0,Y:z0},{X:x1,Y:z0},{X:x1,Y:z1},{X:x0,Y:z1}]];

class Surface {
  constructor(cell) {this.p=[];this.i=[];this.map=new Map();this.cell=cell;}
  vertex(X,Y) {
    const k=X*1e8+Y;
    let id=this.map.get(k);
    if (id===undefined) {id=this.p.length/2;this.p.push(X/SCALE,Y/SCALE);this.map.set(k,id);}
    return id;
  }
}

/** Returns {points:[x,z...], index:[...]} covering the region (millimetre rings). Upward winding. */
export function meshRegion(region,bounds,cell) {
  const s=new Surface(cell);
  if (!region.length) return s;
  const c=Math.round(cell*SCALE);
  const [w,n,e,so]=bounds.map(v=>Math.round(v*SCALE));
  const cols=Math.round((e-w)/c),rows=Math.round((so-n)/c);
  const quad=(i,j)=>{
    const x0=w+i*c,z0=n+j*c,a=s.vertex(x0,z0),b=s.vertex(x0+c,z0),d=s.vertex(x0,z0+c),f=s.vertex(x0+c,z0+c);
    s.i.push(a,d,b,b,d,f);
  };
  const leaf=part=>{
    for (const {outer,holes} of toPolygons(part)) {
      const flat=[],starts=[],ids=[];
      for (const ring of [outer,...holes]) {
        if (ring!==outer) starts.push(flat.length/2);
        for (const p of ring) {flat.push(p.X/SCALE,p.Y/SCALE);ids.push(s.vertex(p.X,p.Y));}
      }
      const tri=earcut(flat,starts);
      for (let k=0;k<tri.length;k+=3) {
        const a=tri[k]*2,b=tri[k+1]*2,d=tri[k+2]*2;
        const cross=(flat[b]-flat[a])*(flat[d+1]-flat[a+1])-(flat[b+1]-flat[a+1])*(flat[d]-flat[a]);
        if (Math.abs(cross)<1e-7) continue;
        // x right, z down: counter-clockwise from above means negative cross here.
        if (cross<0) s.i.push(ids[tri[k]],ids[tri[k+1]],ids[tri[k+2]]);
        else s.i.push(ids[tri[k]],ids[tri[k+2]],ids[tri[k+1]]);
      }
    }
  };
  const split=(part,i0,j0,i1,j1)=>{
    const clip=rect(w+i0*c,n+j0*c,w+i1*c,n+j1*c);
    const inside=intersect(part,clip);
    if (!inside.length) return;
    const full=(i1-i0)*(j1-j0)*cell*cell;
    if (Math.abs(areaOf(inside)-full)<full*1e-6 && inside.length===1 && inside[0].length===4) {
      for (let j=j0;j<j1;j++) for (let i=i0;i<i1;i++) quad(i,j);
      return;
    }
    if (i1-i0===1 && j1-j0===1) {leaf(inside);return;}
    const im=i1-i0>1?(i0+i1)>>1:i1,jm=j1-j0>1?(j0+j1)>>1:j1;
    split(inside,i0,j0,im,jm);
    if (im<i1) split(inside,im,j0,i1,jm);
    if (jm<j1) split(inside,i0,jm,im,j1);
    if (im<i1 && jm<j1) split(inside,im,jm,i1,j1);
  };
  split(region,0,0,cols,rows);
  return s;
}

/** Packet from a surface: heights, smooth normals, world-metre uv. */
export function surfacePacket(surface,material,field,{roadway=false,lift=0,lod='all',color=null,heightAt=null}={}) {
  const count=surface.p.length/2;
  if (!surface.i.length) return null;
  const position=new Float32Array(count*3),normal=new Int16Array(count*3),n=[0,1,0];
  const bounds=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
  for (let k=0;k<count;k++) {
    const x=surface.p[k*2],z=surface.p[k*2+1],y=(heightAt?heightAt(x,z):field.height(x,z,roadway))+lift;
    position[k*3]=x;position[k*3+1]=y;position[k*3+2]=z;
    field.normal(x,z,n);
    for (let a=0;a<3;a++) {
      normal[k*3+a]=Math.round(n[a]*32767);
      const v=position[k*3+a];
      bounds[a]=Math.min(bounds[a],v);bounds[a+3]=Math.max(bounds[a+3],v);
    }
  }
  return {material,position,normal,uv:null,color,index:count>65535?new Uint32Array(surface.i):new Uint16Array(surface.i),
    castShadow:false,receiveShadow:true,lod,bounds};
}

/** One packet from several of the same material and layout. */
export function mergePackets(list) {
  if (list.length===1) return list[0];
  const vertices=list.reduce((n,p)=>n+p.position.length/3,0),indices=list.reduce((n,p)=>n+p.index.length,0);
  const out={...list[0],index:vertices>65535?new Uint32Array(indices):new Uint16Array(indices),bounds:[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity]};
  for (const name of ['position','normal','uv','color']) if (list[0][name]) {
    out[name]=new list[0][name].constructor(list.reduce((n,p)=>n+p[name].length,0));
    let at=0;
    for (const p of list) {out[name].set(p[name],at);at+=p[name].length;}
  }
  let first=0,at=0;
  for (const p of list) {
    for (const i of p.index) out.index[at++]=i+first;
    first+=p.position.length/3;
    for (let a=0;a<3;a++) {out.bounds[a]=Math.min(out.bounds[a],p.bounds[a]);out.bounds[a+3]=Math.max(out.bounds[a+3],p.bounds[a+3]);}
  }
  return out;
}

/** Vertical skirt below a region's outline, hiding sub-centimetre seams. */
export function skirtPacket(region,bounds,cell,material,field,{depth=.35,roadway=false,color=null,rim=false}={}) {
  const position=[],normal=[],index=[],[w,n0,e,s0]=bounds.map(v=>Math.round(v*SCALE));
  for (const ring of region) for (let i=0;i<ring.length;i++) {
    const a=ring[i],b=ring[(i+1)%ring.length];
    const ax=a.X/SCALE,az=a.Y/SCALE,bx=b.X/SCALE,bz=b.Y/SCALE,l=Math.hypot(bx-ax,bz-az);
    if (l<.01 || rim && !(a.X===b.X && (a.X===w || a.X===e) || a.Y===b.Y && (a.Y===n0 || a.Y===s0))) continue;
    const steps=Math.max(1,Math.ceil(l/cell)),nx=(bz-az)/l,nz=-(bx-ax)/l;
    for (let k=0;k<steps;k++) {
      const p=[ax+(bx-ax)*k/steps,az+(bz-az)*k/steps],q=[ax+(bx-ax)*(k+1)/steps,az+(bz-az)*(k+1)/steps];
      const yp=field.height(...p,roadway),yq=field.height(...q,roadway),o=position.length/3;
      position.push(p[0],yp,p[1],q[0],yq,q[1],q[0],yq-depth,q[1],p[0],yp-depth,p[1]);
      for (let m=0;m<4;m++) normal.push(nx,.4,nz);
      index.push(o,o+1,o+2,o,o+2,o+3);
    }
  }
  if (!index.length) return null;
  const n=Int16Array.from(normal,v=>Math.round(v*32767));
  return {material,position:new Float32Array(position),normal:n,uv:null,color,index:new Uint32Array(index),castShadow:false,receiveShadow:true,lod:'all',
    bounds:[bounds[0],-500,bounds[1],bounds[2],9000,bounds[3]]};
}
