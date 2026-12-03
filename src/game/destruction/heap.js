// The lie of fallen stuff: one world-wide field of how deep debris lies, kept at its angle of repose.
// Everything that comes down asks it where it comes to rest and adds its own bulk. Pure.
const CELL=.5,REPOSE=.72;

export function createHeap() {
  const deep=new Map(),key=(i,j)=>i*65536+j,at=(i,j)=>deep.get(key(i,j)) ?? 0;
  /** Depth at a point, between cells. */
  function depth(x,z) {
    const u=x/CELL-.5,v=z/CELL-.5,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j;
    return (at(i,j)*(1-a)+at(i+1,j)*a)*(1-b)+(at(i,j+1)*(1-a)+at(i+1,j+1)*a)*b;
  }
  /** Add bulk (m3) round a point. What stands steeper than it can slides to the lowest side. */
  function add(x,z,volume,ground=null) {
    let left=volume/(CELL*CELL),i=Math.floor(x/CELL),j=Math.floor(z/CELL);
    for (let n=0;left>1e-4 && n<90;n++) {
      const here=at(i,j)+(ground?ground(i,j):0);
      let best=0,bi=i,bj=j;
      for (let a=-1;a<=1;a++) for (let b=-1;b<=1;b++) {
        if (!a && !b) continue;
        const s=(here-at(i+a,j+b)-(ground?ground(i+a,j+b):0))/(CELL*Math.hypot(a,b));
        if (s>best) {best=s;bi=i+a;bj=j+b;}
      }
      if (best>REPOSE) {i=bi;j=bj;continue;}
      const put=Math.min(left,.14);
      deep.set(key(i,j),at(i,j)+put);
      left-=put;
    }
    return [(i+.5)*CELL,(j+.5)*CELL];
  }
  /** Where something set down at (x,z) comes to lie: it rolls off what is too steep. `h(x,z)` ground height. */
  function roll(x,z,h,steps=7) {
    for (let n=0;n<steps;n++) {
      const y=h(x,z)+depth(x,z);
      let best=0,bx=x,bz=z;
      for (let k=0;k<8;k++) {
        const a=k*.785398,px=x+Math.cos(a)*CELL,pz=z+Math.sin(a)*CELL,s=(y-h(px,pz)-depth(px,pz))/CELL;
        if (s>best) {best=s;bx=px;bz=pz;}
      }
      if (best<=REPOSE*1.15) break;
      x=bx;z=bz;
    }
    return [x,z];
  }
  return {
    cell:CELL,depth,add,roll,
    /** Upward normal of the surface, ground and debris together. */
    normal(x,z,h) {
      const e=CELL*.8,f=(a,b)=>h(a,b)+depth(a,b),nx=f(x-e,z)-f(x+e,z),nz=f(x,z-e)-f(x,z+e),l=Math.hypot(nx,2*e,nz);
      return [nx/l,2*e/l,nz/l];
    },
    /** Lay a smooth body of fine stuff over an area: add(x,z) gives the depth at a cell centre. */
    lay(x0,z0,x1,z1,f) {
      for (let j=Math.floor(z0/CELL);j<=Math.floor(z1/CELL);j++) for (let i=Math.floor(x0/CELL);i<=Math.floor(x1/CELL);i++) {
        const d=f((i+.5)*CELL,(j+.5)*CELL);
        if (d>0) deep.set(key(i,j),Math.max(at(i,j),d));
      }
    },
    get cells() {return deep.size;},
    clear() {deep.clear();},
  };
}
