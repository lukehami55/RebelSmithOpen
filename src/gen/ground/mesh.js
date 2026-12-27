// Meshes a region on a world-aligned grid. Interior cells become plain quads;
// cells the outline crosses are clipped and triangulated. Vertices sit on the
// shared height function, so neighbouring regions meet along the same points.
import earcut from 'earcut';
import {SCALE,areaOf,intersect,toPolygons} from './clip.js';
import {createGrid,fillPolygon} from './raster.js';

const rect=(x0,z0,x1,z1)=>[[{X:x0,Y:z0},{X:x1,Y:z0},{X:x1,Y:z1},{X:x0,Y:z1}]];

// Corners already made, by their millimetres: an open table of x, y, number + 1.
let table=new Int32Array(3*8192);
class Surface {
  constructor(cell) {this.p=[];this.i=[];this.cell=cell;this.count=0;table.fill(0);}
  vertex(X,Y) {
    if (this.count*6>table.length) this.widen();
    const mask=table.length/3-1;
    for (let h=(Math.imul(X,73856093)^Math.imul(Y,19349663))>>>0;;h=h+1) {
      const o=(h&mask)*3,id=table[o+2];
      if (id===0) {
        table[o]=X;table[o+1]=Y;table[o+2]=++this.count;
        this.p.push(X/SCALE,Y/SCALE);
        return this.count-1;
      }
      if (table[o]===X && table[o+1]===Y) return id-1;
    }
  }
  widen() {
    const old=table,mask=old.length/3*2-1;
    table=new Int32Array(old.length*2);
    for (let q=0;q<old.length;q+=3) if (old[q+2]) {
      let h=(Math.imul(old[q],73856093)^Math.imul(old[q+1],19349663))>>>0;
      while (table[(h&mask)*3+2]) h++;
      const o=(h&mask)*3;
      table[o]=old[q];table[o+1]=old[q+1];table[o+2]=old[q+2];
    }
  }
}

/**
 * For blocks of cells: 1 where they lie wholly inside the region, 0 where wholly outside, -1 where an outline comes near (within
 * millimetres: cutting rounds). Cells are judged by their middles.
 */
function untouched(region,w,n,c,cols,rows) {
  const W=cols+1,touch=new Int32Array(W*(rows+1)),near=new Uint8Array(cols*rows),inside=createGrid([0,0,cols,rows],1,Uint8Array),pad=4;
  const mark=(i0,i1,j)=>{if (j<0 || j>=rows) return;for (let i=Math.max(0,i0);i<=Math.min(cols-1,i1);i++) near[j*cols+i]=1;};
  for (const ring of region) for (let k=0,m=ring.length-1;k<ring.length;m=k++) {
    // Row by row, the cells an edge passes through.
    let ax=ring[m].X-w,ay=ring[m].Y-n,bx=ring[k].X-w,by=ring[k].Y-n;
    if (ay>by) {let t=ax;ax=bx;bx=t;t=ay;ay=by;by=t;}
    const j1=Math.min(rows-1,Math.floor((by+pad)/c));
    for (let j=Math.max(0,Math.floor((ay-pad)/c));j<=j1;j++) {
      const t0=by===ay?0:Math.max(0,Math.min(1,(j*c-pad-ay)/(by-ay))),t1=by===ay?1:Math.max(0,Math.min(1,((j+1)*c+pad-ay)/(by-ay))),x0=ax+(bx-ax)*t0,x1=ax+(bx-ax)*t1;
      mark(Math.floor((Math.min(x0,x1)-pad)/c),Math.floor((Math.max(x0,x1)+pad)/c),j);
    }
  }
  for (let j=0;j<rows;j++) for (let i=0;i<cols;i++) touch[(j+1)*W+i+1]=touch[(j+1)*W+i]+touch[j*W+i+1]-touch[j*W+i]+near[j*cols+i];
  fillPolygon(inside,region.map(ring=>ring.map(p=>[(p.X-w)/c,(p.Y-n)/c])),1);
  return (i0,j0,i1,j1)=>touch[j1*W+i1]-touch[j0*W+i1]-touch[j1*W+i0]+touch[j0*W+i0]?-1:inside.data[j0*cols+i0];
}

// Every outline gets a vertex where it crosses the finest lattice any ground piece is cut on, worked out the same way from
// either side of it: two pieces that meet then share every vertex along the joint, and no crack opens where heights bend.
const JOINT=2000,FINE=500;
/** bent(x,z): says where heights bend within a stride (field.js); there the lattice is four times as fine. It asks only the place, so both sides agree.
 * cell, ox, oz: edges along the lines of this grid are left as they are. */
function densify(region,bent=null,cell=0,ox=0,oz=0) {
  return region.map(ring=>{
    const out=[];
    for (let i=0;i<ring.length;i++) {
      const a=ring[i],b=ring[(i+1)%ring.length];
      out.push(a);
      if (cell && (a.X===b.X && (a.X-ox)%cell===0 || a.Y===b.Y && (a.Y-oz)%cell===0)) continue;
      // From the lower end, so a joint walked either way gives one set of points.
      const flip=a.X>b.X || a.X===b.X && a.Y>b.Y,p=flip?b:a,q=flip?a:b,cuts=[];
      for (const [u,v] of [['X','Y'],['Y','X']]) {
        const lo=Math.min(p[u],q[u]),hi=Math.max(p[u],q[u]);
        const step=bent?FINE:JOINT;
        for (let k=Math.floor(lo/step)+1;k*step<hi;k++) {
          const t=(k*step-p[u])/(q[u]-p[u]);
          if (k*step%JOINT===0 || bent((p.X+(q.X-p.X)*t)/SCALE,(p.Y+(q.Y-p.Y)*t)/SCALE)) cuts.push(t);
        }
      }
      cuts.sort((m,n)=>m-n);
      const list=cuts.map(t=>({X:Math.round(p.X+(q.X-p.X)*t),Y:Math.round(p.Y+(q.Y-p.Y)*t)}));
      if (flip) list.reverse();
      for (const c of list) if ((c.X!==out.at(-1).X || c.Y!==out.at(-1).Y) && (c.X!==b.X || c.Y!==b.Y)) out.push(c);
    }
    return out;
  });
}

/**
 * Returns {points:[x,z...], index:[...]} covering the region (millimetre rings). Upward winding. joint:false for a sheet that
 * meets no other ground piece (far water): its outline is not cut on the joint lattice. bent: as densify takes it.
 */
export function meshRegion(region,bounds,cell,{joint=true,bent=null}={}) {
  const s=new Surface(cell);
  if (!region.length) return s;
  if (joint && cell>=JOINT/1000) region=densify(region,bent);
  const c=Math.round(cell*SCALE);
  const [w,n,e,so]=bounds.map(v=>Math.round(v*SCALE));
  const cols=Math.round((e-w)/c),rows=Math.round((so-n)/c);
  const quad=(i,j)=>{
    const x0=w+i*c,z0=n+j*c,a=s.vertex(x0,z0),b=s.vertex(x0+c,z0),d=s.vertex(x0,z0+c),f=s.vertex(x0+c,z0+c);
    s.i.push(a,d,b,b,d,f);
  };
  const cut=joint && cell>=JOINT/1000;
  const leaf=part=>{
    for (const {outer,holes} of toPolygons(part)) {
      const flat=[],starts=[],ids=[],rings=[outer,...holes];
      // Cutting drops the corners of a dead straight edge: they are set again, but not along the cells' own lines, where the next cell has none.
      for (const ring of cut?densify(rings,bent,c,w,n):rings) {
        if (ids.length) starts.push(flat.length/2);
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
  const bare=untouched(region,w,n,c,cols,rows);
  const split=(part,i0,j0,i1,j1)=>{
    const all=bare(i0,j0,i1,j1);
    if (all===0) return;
    if (all===1) {
      for (let j=j0;j<j1;j++) for (let i=i0;i<i1;i++) quad(i,j);
      return;
    }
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

/**
 * Where part of a triangle's corners go down under a face of rock and part stay (down(x,z)), one flat piece would lean from the top of the
 * face to its foot, in front of it. Those are cut in sixteen, so that the ground goes down as soon as the rock begins. A side whose two ends
 * agree stays straight, as whatever lies beyond it has it: y holds the heights of the points on those.
 */
export function stepped(surface,down,level) {
  const p=[...surface.p],index=[],y=new Map(),low=Array.from({length:p.length/2},(_,k)=>down(p[k*2],p[k*2+1])),sides=new Map(),N=4;
  const point=(x,z)=>{p.push(x,z);return p.length/2-1;};
  const side=(a,b)=>{
    const lo=Math.min(a,b),hi=Math.max(a,b),key=lo*67108864+hi;
    let list=sides.get(key);
    if (!list) {
      sides.set(key,list=[]);
      const straight=low[lo]===low[hi],y0=straight?level(p[lo*2],p[lo*2+1]):0,y1=straight?level(p[hi*2],p[hi*2+1]):0;
      for (let k=1;k<N;k++) {
        const t=k/N,id=point(p[lo*2]+(p[hi*2]-p[lo*2])*t,p[lo*2+1]+(p[hi*2+1]-p[lo*2+1])*t);
        if (straight) y.set(id,y0+(y1-y0)*t);
        list.push(id);
      }
    }
    return k=>list[a===lo?k-1:N-1-k];
  };
  for (let t=0;t<surface.i.length;t+=3) {
    const a=surface.i[t],b=surface.i[t+1],c=surface.i[t+2];
    if (low[a]===low[b] && low[b]===low[c]) {index.push(a,b,c);continue;}
    const ab=side(a,b),ac=side(a,c),bc=side(b,c),grid=[];
    for (let i=0;i<=N;i++) for (let j=0;j<=N-i;j++) {
      const k=N-i-j; // shares of b, c and a
      grid[i*8+j]=i===N?b:j===N?c:k===N?a:j===0?ab(i):i===0?ac(j):k===0?bc(j):point((p[a*2]*k+p[b*2]*i+p[c*2]*j)/N,(p[a*2+1]*k+p[b*2+1]*i+p[c*2+1]*j)/N);
    }
    for (let i=0;i<N;i++) for (let j=0;j<N-i;j++) {
      index.push(grid[i*8+j],grid[i*8+8+j],grid[i*8+j+1]);
      if (i+j<N-1) index.push(grid[i*8+8+j],grid[i*8+9+j],grid[i*8+j+1]);
    }
  }
  return {p,i:index,y};
}

/** Packet from a surface: heights, smooth normals, world-metre uv. */
export function surfacePacket(surface,material,field,{roadway=false,lift=0,lod='all',color=null,heightAt=null}={}) {
  const count=surface.p.length/2;
  if (!surface.i.length) return null;
  const position=new Float32Array(count*3),normal=new Int16Array(count*3),n=[0,1,0];
  const bounds=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
  for (let k=0;k<count;k++) {
    const x=surface.p[k*2],z=surface.p[k*2+1],y=(heightAt?heightAt(x,z,k):field.height(x,z,roadway))+lift;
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

/** Vertical skirt below a region's outline, hiding sub-centimetre seams. Its top has the corners of the region's own mesh: stepped otherwise, it stood out over the ground as a wall of earth. */
export function skirtPacket(region,bounds,cell,material,field,{depth=.35,edge=depth,roadway=false,color=null,rim=false,step=cell}={}) {
  const position=[],normal=[],index=[],[w,n0,e,s0]=bounds.map(v=>Math.round(v*SCALE));
  for (const ring of cell>=JOINT/1000?densify(region,field.bent):region) for (let i=0;i<ring.length;i++) {
    const a=ring[i],b=ring[(i+1)%ring.length];
    const ax=a.X/SCALE,az=a.Y/SCALE,bx=b.X/SCALE,bz=b.Y/SCALE,l=Math.hypot(bx-ax,bz-az);
    const outer=a.X===b.X && (a.X===w || a.X===e) || a.Y===b.Y && (a.Y===n0 || a.Y===s0),down=outer?edge:depth;
    if (l<.01 || rim && !outer) continue;
    const steps=Math.max(1,Math.ceil(l/(outer?step:cell))),nx=(bz-az)/l,nz=-(bx-ax)/l;
    for (let k=0;k<steps;k++) {
      // Plain numbers, not a pair spread into each call (s4).
      const px=ax+(bx-ax)*k/steps,pz=az+(bz-az)*k/steps,qx=ax+(bx-ax)*(k+1)/steps,qz=az+(bz-az)*(k+1)/steps;
      const yp=field.height(px,pz,roadway),yq=field.height(qx,qz,roadway),o=position.length/3;
      position.push(px,yp,pz,qx,yq,qz,qx,yq-down,qz,px,yp-down,pz);
      for (let m=0;m<4;m++) normal.push(nx,.4,nz);
      index.push(o,o+1,o+2,o,o+2,o+3);
    }
  }
  if (!index.length) return null;
  const n=Int16Array.from(normal,v=>Math.round(v*32767));
  return {material,position:new Float32Array(position),normal:n,uv:null,color,index:new Uint32Array(index),castShadow:false,receiveShadow:true,lod:'all',
    bounds:[bounds[0],-500,bounds[1],bounds[2],9000,bounds[3]]};
}
