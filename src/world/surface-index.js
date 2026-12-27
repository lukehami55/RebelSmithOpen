// Exact ground lookups on the rendered triangles, bucketed on a 4 m grid.
const CELL=4,SLAB=.95;
export const WALKABLE=new Set(['street','deck','gutter','lot','driveAsphalt','driveConcrete','sidewalk','trail','ground','curb','bed','ballast','bedDeep','waterDock','poolShell','recSurface','apron','gravelYard','dirtYard','rock']);

/** Worker side: compressed rows of triangle references per cell. */
export function buildSurfaceIndex(meshes,bounds) {
  const [w,n,e,s]=bounds,cols=Math.ceil((e-w)/CELL),rows=Math.ceil((s-n)/CELL);
  const counts=new Uint32Array(cols*rows+1),refs=[];
  const visit=emit=>meshes.forEach((mesh,m)=>{
    if (!WALKABLE.has(mesh.material)) return;
    const {position:p,index}=mesh;
    for (let t=0;t<index.length;t+=3) {
      const a=index[t]*3,b=index[t+1]*3,c=index[t+2]*3;
      const x0=Math.min(p[a],p[b],p[c]),x1=Math.max(p[a],p[b],p[c]),z0=Math.min(p[a+2],p[b+2],p[c+2]),z1=Math.max(p[a+2],p[b+2],p[c+2]);
      const area=(p[b]-p[a])*(p[c+2]-p[a+2])-(p[b+2]-p[a+2])*(p[c]-p[a]);
      if (Math.abs(area)<1e-5) continue; // vertical faces
      const c0=Math.max(0,Math.floor((x0-w)/CELL)),c1=Math.min(cols-1,Math.floor((x1-w)/CELL));
      const r0=Math.max(0,Math.floor((z0-n)/CELL)),r1=Math.min(rows-1,Math.floor((z1-n)/CELL));
      for (let r=r0;r<=r1;r++) for (let k=c0;k<=c1;k++) emit(r*cols+k,m,t/3);
    }
  });
  visit(cell=>{counts[cell+1]++;});
  for (let i=1;i<counts.length;i++) counts[i]+=counts[i-1];
  const fill=counts.slice(),data=new Uint32Array(counts.at(-1));
  // Mesh number in the top 10 bits, triangle below. Keep each cell in mesh order:
  // grassGround uses equal first and last mesh numbers to prove there is only one.
  visit((cell,m,t)=>{data[fill[cell]++]=(m<<22|t)>>>0;});
  return {cols,rows,starts:counts,data,refs};
}

// The cells that cars, people and the eye stand in are asked again and again, thirty or more triangles each time, whose corners lie all over
// the tile's memory. Of the cells asked last the sides of each triangle are kept in a row, as they come out of the corners, so that the
// answer is the same to the last bit. What passes the test is held against the corners themselves: ground that was razed since is noticed there.
const PLACES=2048,SIDES=7,kept=Array.from({length:PLACES},()=>({id:0,cell:-1,state:0,sides:null}));
let ids=0; // a number for each tile's index: to keep the index itself would keep a tile that is gone
function sidesOf(index,packets,cell) {
  const id=index.id??=++ids,k=kept[cell*31+id*977&PLACES-1];
  // The first question only leaves its name: the far ring reads whole tiles, and would push the streets out.
  if (k.id!==id || k.cell!==cell) {k.id=id;k.cell=cell;k.state=0;return null;}
  if (k.state===1) return k.sides;
  if (k.state===2) return null;
  const {starts,data}=index,lo=starts[cell],n=starts[cell+1]-lo;
  if (!(k.sides?.length>=n*SIDES)) k.sides=new Float64Array(Math.max(32,n)*SIDES);
  const {sides}=k;
  k.state=2;
  for (let i=0,o=0;i<n;i++,o+=SIDES) {
    const ref=data[lo+i],t=(ref&0x3fffff)*3,{position:p,index:ix}=packets[ref>>>22],a=ix[t]*3,b=ix[t+1]*3,d=ix[t+2]*3;
    const ax=p[a],az=p[a+2],ux=p[b]-ax,uz=p[b+2]-az,vx=p[d]-ax,vz=p[d+2]-az,den=ux*vz-uz*vx;
    if (!(Math.abs(den)>1e-9)) return null; // razed, and may be put back: such a cell is read from its corners
    sides[o]=ax;sides[o+1]=az;sides[o+2]=ux;sides[o+3]=uz;sides[o+4]=vx;sides[o+5]=vz;sides[o+6]=den;
  }
  k.state=1;
  return sides;
}

/** Main side: highest surface at or below yHint + step (or the highest of all). */
export function sampleSurface(tile,x,z,yHint=Infinity,step=.6,skip=null) {
  const {index,packets,bounds:[w,n]}=tile,{cols,rows,starts,data}=index;
  const c=Math.floor((x-w)/CELL),r=Math.floor((z-n)/CELL);
  if (c<0 || r<0 || c>=cols || r>=rows) return null;
  const cell=r*cols+c;
  // Only the winner's corners are read again below: most triangles of a cell miss, and making a record of each that does not cost more than the test.
  let best=-1,top=-Infinity,lowest=-1,low=Infinity;
  const lo=starts[cell],hi=starts[cell+1],sides=hi-lo>3?sidesOf(index,packets,cell):null;
  for (let k=lo,o=0;k<hi;k++,o+=SIDES) {
    if (sides) {
      const qx=x-sides[o],qz=z-sides[o+1],den=sides[o+6],s=(qx*sides[o+5]-qz*sides[o+4])/den;
      if (s<-1e-4) continue;
      const q=(sides[o+2]*qz-sides[o+3]*qx)/den;
      if (q<-1e-4 || s+q>1.0002) continue;
    }
    // Few come this far; without the row all do.
    const ref=data[k],mesh=packets[ref>>>22];
    if (mesh.material===skip || mesh.onDeck && skip==='deck') continue;
    const t=(ref&0x3fffff)*3,{position:p,index:ix}=mesh;
    const a=ix[t]*3,b=ix[t+1]*3,d=ix[t+2]*3;
    const ax=p[a],az=p[a+2],ux=p[b]-ax,uz=p[b+2]-az,vx=p[d]-ax,vz=p[d+2]-az,den=ux*vz-uz*vx;
    // Razed triangles (one corner thrice) and walls have no area: 0/0 would pass every test below as NaN.
    if (!(Math.abs(den)>1e-9)) continue;
    const qx=x-ax,qz=z-az,s=(qx*vz-qz*vx)/den,q=(ux*qz-uz*qx)/den;
    if (s<-1e-4 || q<-1e-4 || s+q>1.0002) continue;
    const uy=p[b+1]-p[a+1],vy=p[d+1]-p[a+1],y=p[a+1]+s*uy+q*vy;
    // Inside a slab means on it: nothing that fits beneath a deck comes this close to its surface.
    if (y<=yHint+(mesh.material==='deck' || mesh.onDeck?Math.max(step,SLAB):step)) {
      if (best<0 || y>top) {best=k;top=y;}
    } else if (lowest<0 || y<low) {lowest=k;low=y;}
  }
  const hit=best<0?lowest:best;
  if (hit<0) return null;
  const mesh=packets[data[hit]>>>22],t=(data[hit]&0x3fffff)*3,{position:p,index:ix}=mesh,a=ix[t]*3,b=ix[t+1]*3,d=ix[t+2]*3;
  const ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],vx=p[d]-p[a],vy=p[d+1]-p[a+1],vz=p[d+2]-p[a+2];
  let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
  if (ny<0) {nx=-nx;ny=-ny;nz=-nz;}
  const l=Math.hypot(nx,ny,nz) || 1;
  return {y:best<0?low:top,nx:nx/l,ny:ny/l,nz:nz/l,surface:mesh.material,onDeck:mesh.material==='deck' || mesh.onDeck===true,hard:mesh.hard===true,finish:mesh.material==='recSurface' && mesh.uv?mesh.uv[a/3*2]:undefined};
}

/** Grass only asks whether the highest surface is ground. A single mesh needs no height comparison. */
export function grassGround(tile,x,z) {
  const {index,packets,bounds:[w,n]}=tile,{cols,rows,starts,data}=index;
  const c=Math.floor((x-w)/CELL),r=Math.floor((z-n)/CELL);
  if (c<0 || r<0 || c>=cols || r>=rows) return false;
  // Beside a retaining wall no blade stands (gen/walls/field.js bladeless).
  const ledges=tile.meta?.ledges;
  if (ledges) {const o=Math.floor((z-n)*2)*512+Math.floor((x-w)*2);if (ledges[o>>3]>>(o&7)&1) return false;}
  const cell=r*cols+c,lo=starts[cell],hi=starts[cell+1];
  if (lo===hi) return false;
  const m=data[lo]>>>22;
  if (m!==(data[hi-1]>>>22)) return sampleSurface(tile,x,z)?.surface==='ground';
  const mesh=packets[m];
  if (mesh.material!=='ground') return false;
  // Match sampleSurface's projected area and edge tolerances, including triangles razed since indexing.
  const {position:p,index:ix}=mesh;
  for (let k=lo;k<hi;k++) {
    const t=(data[k]&0x3fffff)*3,a=ix[t]*3,b=ix[t+1]*3,d=ix[t+2]*3;
    const ax=p[a],az=p[a+2],ux=p[b]-ax,uz=p[b+2]-az,vx=p[d]-ax,vz=p[d+2]-az,den=ux*vz-uz*vx;
    if (!(Math.abs(den)>1e-9)) continue;
    const qx=x-ax,qz=z-az,s=(qx*vz-qz*vx)/den,q=(ux*qz-uz*qx)/den;
    if (s<-1e-4 || q<-1e-4 || s+q>1.0002) continue;
    return true;
  }
  return false;
}
