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

// Pieces of ground cut from one another share their edges but not every corner: where a third piece begins, the first knows nothing of it
// and runs straight on, and where the ground bends there the sky shows through between the two.
const BIN=2000,NEAR=1.6;
/** Regions (millimetre rings) with every corner of any of them set into each edge it lies on, so that all of them bend at the same places. */
export function shareCorners(regions) {
  const bins=new Map(),known=new Set(),K=33554432; // 2^25 bins either way
  for (const region of regions) for (const ring of region) for (const p of ring) {
    const id=p.X*67108864+p.Y; // millimetres within 33 km: exact
    if (known.has(id)) continue;
    known.add(id);
    const key=Math.floor(p.X/BIN)*K+Math.floor(p.Y/BIN),list=bins.get(key);
    if (list) list.push(p);else bins.set(key,[p]);
  }
  const hits=[],along=(a,b)=>{
    const dx=b.X-a.X,dy=b.Y-a.Y,l=Math.hypot(dx,dy);
    if (l<3) return;
    const look=list=>{
      for (const p of list) {
        const u=p.X-a.X,v=p.Y-a.Y,t=(u*dx+v*dy)/l;
        if (t>1 && t<l-1 && Math.abs(u*dy-v*dx)<=NEAR*l && (p.X!==a.X || p.Y!==a.Y) && (p.X!==b.X || p.Y!==b.Y)) hits.push({t,p});
      }
    };
    // Row by row, the bins the edge comes near.
    const [lo,hi]=a.Y<b.Y?[a,b]:[b,a],r1=Math.floor((hi.Y+2)/BIN);
    for (let r=Math.floor((lo.Y-2)/BIN);r<=r1;r++) {
      const f=y=>hi.Y===lo.Y?0:Math.max(0,Math.min(1,(y-lo.Y)/(hi.Y-lo.Y))),x0=lo.X+(hi.X-lo.X)*f(r*BIN-2),x1=hi.Y===lo.Y?hi.X:lo.X+(hi.X-lo.X)*f((r+1)*BIN+2);
      for (let c=Math.floor((Math.min(x0,x1)-2)/BIN),c1=Math.floor((Math.max(x0,x1)+2)/BIN);c<=c1;c++) {const list=bins.get(c*K+r);if (list) look(list);}
    }
  };
  return regions.map(region=>region.map(ring=>{
    let out=null;
    for (let i=0;i<ring.length;i++) {
      hits.length=0;
      along(ring[i],ring[(i+1)%ring.length]);
      if (hits.length && !out) out=ring.slice(0,i);
      if (!out) continue;
      out.push(ring[i]);
      if (hits.length>1) hits.sort((m,n)=>m.t-n.t);
      for (const {p} of hits) out.push(p);
    }
    return out ?? ring;
  }));
}

// Every outline gets a vertex where it crosses the finest lattice any ground piece is cut on, worked out the same way from
// either side of it: two pieces that meet then share every vertex along the joint, and no crack opens where heights bend.
const JOINT=2000,FINE=500;
/** bent(x,z): says where heights bend within a stride (field.js); there the lattice is four times as fine. It asks only the place, so both sides agree.
 * cell, ox, oz, pins: edges along the lines of this grid get the corners of the outline that lie on them (pinsOf), and no others. */
function densify(region,bent=null,cell=0,ox=0,oz=0,pins=null) {
  return region.map(ring=>{
    const out=[];
    for (let i=0;i<ring.length;i++) {
      const a=ring[i],b=ring[(i+1)%ring.length];
      out.push(a);
      if (cell && (a.X===b.X && (a.X-ox)%cell===0 || a.Y===b.Y && (a.Y-oz)%cell===0)) {
        const up=a.X===b.X,[g,h]=up?[a.Y,b.Y]:[a.X,b.X],on=pins.get(pin(up,(a.X+b.X)/2-ox,(a.Y+b.Y)/2-oz,cell))?.filter(v=>(v-g)*(v-h)<0).sort((m,n)=>(m-n)*(h-g));
        for (const v of on ?? []) if (v!==(up?out.at(-1).Y:out.at(-1).X)) out.push(up?{X:a.X,Y:v}:{X:v,Y:a.Y});
        continue;
      }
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

const pin=(up,x,y,c)=>(Math.floor(y/c)*65536+Math.floor(x/c))*2+(up?1:0);
/** Corners of an outline that lie on the lines cells are cut along, inside the tile, by cell side: an outline may run along such a line, and the cell across it must bend there as well. */
function pinsOf(region,w,n,c,cols,rows) {
  const pins=new Map(),cells=new Set();
  for (const ring of region) for (const p of ring) {
    const x=p.X-w,y=p.Y-n,up=x%c===0;
    if (up===(y%c===0) || x<=0 || y<=0 || x>=cols*c || y>=rows*c) continue;
    const key=pin(up,x,y,c),i=Math.floor(x/c),j=Math.floor(y/c),list=pins.get(key);
    if (list) list.push(up?p.Y:p.X);else pins.set(key,[up?p.Y:p.X]);
    cells.add(j*cols+i).add(up?j*cols+i-1:(j-1)*cols+i);
  }
  return {pins,cells};
}

/**
 * Earcut leaves out a corner that lies on the line between its neighbours. Whatever lies across the outline has a corner there, and
 * where the ground bends between the two the sky shows through the slit. Each is set again: the triangle along that line is parted there.
 */
function keepCorners(tri,flat,starts) {
  const n=flat.length/2,used=new Uint8Array(n);
  for (const v of tri) used[v]=1;
  if (!used.includes(0)) return tri;
  for (let r=0;r<=starts.length;r++) {
    const from=r?starts[r-1]:0,m=(starts[r] ?? n)-from;
    for (let k=0;k<m;k++) {
      if (!used[from+k] || used[from+(k+1)%m]) continue;
      const a=from+k,lost=[];
      let q=k+1;
      while (!used[from+q%m]) lost.push(from+q++%m);
      const b=from+q%m,same=(u,v)=>flat[u*2]===flat[v*2] && flat[u*2+1]===flat[v*2+1];
      for (let t=0;t<tri.length;t+=3) {
        const e=[0,1,2].find(e=>{const u=tri[t+e],v=tri[t+(e+1)%3];return same(u,a) && same(v,b) || same(u,b) && same(v,a);});
        if (e===undefined) continue;
        const tip=tri[t+(e+2)%3],row=same(tri[t+e],a)?[tri[t+e],...lost,tri[t+(e+1)%3]]:[tri[t+e],...lost.toReversed(),tri[t+(e+1)%3]];
        tri[t]=row[0];tri[t+1]=row[1];tri[t+2]=tip;
        for (let i=1;i<row.length-1;i++) tri.push(row[i],row[i+1],tip);
        break;
      }
    }
  }
  return tri;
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
  const cut=joint && cell>=JOINT/1000,{pins,cells}=cut?pinsOf(region,w,n,c,cols,rows):{cells:new Set()};
  const pinned=(i0,j0,i1,j1)=>{if (cells.size) for (let j=j0;j<j1;j++) for (let i=i0;i<i1;i++) if (cells.has(j*cols+i)) return true;return false;};
  const leaf=part=>{
    for (const {outer,holes} of toPolygons(part)) {
      // In whole millimetres from the first corner: what lies on one line does so exactly.
      const flat=[],starts=[],ids=[],rings=[outer,...holes],{X:x0,Y:y0}=outer[0];
      // Cutting drops the corners of a dead straight edge: they are set again, but along the cells' own lines only where the next cell has them too.
      for (const ring of cut?densify(rings,bent,c,w,n,pins):rings) {
        if (ids.length) starts.push(flat.length/2);
        for (const p of ring) {flat.push(p.X-x0,p.Y-y0);ids.push(s.vertex(p.X,p.Y));}
      }
      const tri=keepCorners(earcut(flat,starts),flat,starts);
      for (let k=0;k<tri.length;k+=3) {
        const a=tri[k]*2,b=tri[k+1]*2,d=tri[k+2]*2;
        const cross=(flat[b]-flat[a])*(flat[d+1]-flat[a+1])-(flat[b+1]-flat[a+1])*(flat[d]-flat[a]);
        if (!cross) continue;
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
    if (Math.abs(areaOf(inside)-full)<full*1e-6 && inside.length===1 && inside[0].length===4 && !pinned(i0,j0,i1,j1)) {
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

/**
 * The face that closes a tile from below along its border: hung from the edges its meshes have there, corner by corner. Worked out from the
 * outline instead, it had other corners than the mesh, and between the two lay a slit wherever the ground bends.
 */
export function rimPacket(packets,bounds,depth,material=packets[0]?.material) {
  const position=[],normal=[],index=[],sides=[[0,bounds[0],-1,0],[2,bounds[1],0,-1],[0,bounds[2],1,0],[2,bounds[3],0,1]];
  for (const {position:p,index:q} of packets) {
    const on=new Uint8Array(p.length/3);
    for (let v=0;v<on.length;v++) for (let k=0;k<4;k++) if (Math.abs(p[v*3+sides[k][0]]-sides[k][1])<.002) on[v]|=1<<k;
    for (let t=0;t<q.length;t++) {
      const a=q[t],b=q[t%3===2?t-2:t+1],both=on[a]&on[b];
      if (!both) continue;
      const [,,nx,nz]=sides[31-Math.clz32(both)],[ax,ay,az,bx,by,bz]=[p[a*3],p[a*3+1],p[a*3+2],p[b*3],p[b*3+1],p[b*3+2]],o=position.length/3;
      // (An upright piece in the border's own plane, or one that ends in a corner of the tile.)
      if ((bz-az)*nx-(bx-ax)*nz>-.002) continue;
      position.push(ax,ay,az,ax,ay-depth,az,bx,by-depth,bz,bx,by,bz);
      for (let m=0;m<4;m++) normal.push(nx,.4,nz);
      index.push(o,o+1,o+2,o,o+2,o+3);
    }
  }
  return index.length?hung(material,position,normal,index,null,bounds):null;
}
const hung=(material,position,normal,index,color,bounds)=>({material,position:new Float32Array(position),normal:Int16Array.from(normal,v=>Math.round(v*32767)),uv:null,color,
  index:new Uint32Array(index),castShadow:false,receiveShadow:true,lod:'all',bounds:[bounds[0],-500,bounds[1],bounds[2],9000,bounds[3]]});

/** Vertical skirt below a region's outline, hiding sub-centimetre seams, but for the tile's border. Its top has the corners of the region's own mesh: stepped otherwise, it stood out over the ground as a wall of earth.
 * fall {over(x,z), to(x,z,y)}: only where the outline borders what over() says, down to to(): the step from one level of ground to another. */
export function skirtPacket(region,bounds,cell,material,field,{depth=.35,roadway=false,color=null,fall=null}={}) {
  const position=[],normal=[],index=[],[w,n0,e,s0]=bounds.map(v=>Math.round(v*SCALE));
  for (const ring of cell>=JOINT/1000?densify(region,field.bent):region) for (let i=0;i<ring.length;i++) {
    const a=ring[i],b=ring[(i+1)%ring.length];
    const ax=a.X/SCALE,az=a.Y/SCALE,bx=b.X/SCALE,bz=b.Y/SCALE,l=Math.hypot(bx-ax,bz-az);
    const outer=a.X===b.X && (a.X===w || a.X===e) || a.Y===b.Y && (a.Y===n0 || a.Y===s0);
    if (l<.01 || outer) continue; // (the border: rimPacket)
    const steps=Math.max(1,Math.ceil(l/cell)),nx=(bz-az)/l,nz=-(bx-ax)/l;
    if (fall && !(fall.over((ax+bx)/2+nx*.03,(az+bz)/2+nz*.03))) continue;
    for (let k=0;k<steps;k++) {
      // Plain numbers, not a pair spread into each call (s4).
      const px=ax+(bx-ax)*k/steps,pz=az+(bz-az)*k/steps,qx=ax+(bx-ax)*(k+1)/steps,qz=az+(bz-az)*(k+1)/steps;
      const yp=field.height(px,pz,roadway),yq=field.height(qx,qz,roadway),o=position.length/3;
      position.push(px,yp,pz,qx,yq,qz,qx,fall?fall.to(qx,qz,yq):yq-depth,qz,px,fall?fall.to(px,pz,yp):yp-depth,pz);
      for (let m=0;m<4;m++) normal.push(nx,.4,nz);
      index.push(o,o+1,o+2,o,o+2,o+3);
    }
  }
  return index.length?hung(material,position,normal,index,color,bounds):null;
}
