// The lie of fallen stuff: one world-wide field of how deep debris lies, kept at its angle of repose. Everything that comes
// down asks it where it comes to rest and adds its own bulk. What is planned is known at once; what is solid to walk and
// drive on follows when it has landed (`update(clock)`), so nothing stands up in the air before the pieces get there. Pure.
const CELL=.5,REPOSE=.72;

export function createHeap() {
  const deep=new Map(),solid=new Map(),base=new Map(),later=[],key=(i,j)=>i*65536+j,at=(m,i,j)=>m.get(key(i,j)) ?? 0;
  let clock=0,version=0;
  const field=m=>(x,z)=>{
    const u=x/CELL-.5,v=z/CELL-.5,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j;
    return (at(m,i,j)*(1-a)+at(m,i+1,j)*a)*(1-b)+(at(m,i,j+1)*(1-a)+at(m,i+1,j+1)*a)*b;
  };
  const depth=field(deep),firm=field(solid);
  function put(k,v,when,floor) {
    deep.set(k,v);
    if (floor!==undefined && !base.has(k)) base.set(k,floor);
    if (when<=clock) {solid.set(k,Math.max(solid.get(k) ?? 0,v));version++;} else later.push([when,k,v]);
  }
  /** Add bulk (m3) round a point. What stands steeper than it can slides to the lowest side. when: clock it lands; floor: what it lies on. */
  function add(x,z,volume,ground=null,when=clock,floor) {
    let left=volume/(CELL*CELL),i=Math.floor(x/CELL),j=Math.floor(z/CELL);
    for (let n=0;left>1e-4 && n<90;n++) {
      const here=at(deep,i,j)+(ground?ground(i,j):0);
      let best=0,bi=i,bj=j;
      for (let a=-1;a<=1;a++) for (let b=-1;b<=1;b++) {
        if (!a && !b) continue;
        const s=(here-at(deep,i+a,j+b)-(ground?ground(i+a,j+b):0))/(CELL*Math.hypot(a,b));
        if (s>best) {best=s;bi=i+a;bj=j+b;}
      }
      if (best>REPOSE) {i=bi;j=bj;continue;}
      const take=Math.min(left,.14);
      put(key(i,j),at(deep,i,j)+take,when,floor);
      left-=take;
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
  /** Take bulk away round a point (a piece that lay there was pushed off). */
  function take(x,z,volume) {
    const i=Math.floor(x/CELL),j=Math.floor(z/CELL),k=key(i,j),cut=Math.min(at(deep,i,j),volume/(CELL*CELL));
    if (cut<=0) return;
    deep.set(k,at(deep,i,j)-cut);solid.set(k,Math.max(0,at(solid,i,j)-cut));version++;
  }
  return {
    cell:CELL,depth,add,roll,take,
    /** Solid rubble here, for what walks and drives: metres over the land, or 0 where it lies on something else (a floor). */
    firm(x,z,ground=null) {
      const d=firm(x,z);
      if (d<.01 || ground===null) return d;
      const b=base.get(key(Math.floor(x/CELL),Math.floor(z/CELL)));
      return b===undefined || Math.abs(b-ground)<1.6?d:0;
    },
    /** Upward normal of the surface, ground and debris together. */
    normal(x,z,h,f=depth) {
      const e=CELL*.8,g=(a,b)=>h(a,b)+f(a,b),nx=g(x-e,z)-g(x+e,z),nz=g(x,z-e)-g(x,z+e),l=Math.hypot(nx,2*e,nz);
      return [nx/l,2*e/l,nz/l];
    },
    firmNormal(x,z,h) {return this.normal(x,z,h,firm);},
    /** Lay a smooth body of fine stuff over an area: f(x,z) gives the depth at a cell centre. */
    lay(x0,z0,x1,z1,f,when=clock,floor) {
      for (let j=Math.floor(z0/CELL);j<=Math.floor(z1/CELL);j++) for (let i=Math.floor(x0/CELL);i<=Math.floor(x1/CELL);i++) {
        const d=f((i+.5)*CELL,(j+.5)*CELL),was=at(deep,i,j);
        if (d>0) put(key(i,j),Math.max(was,d)+Math.min(was,d)*.35,when,floor);
      }
    },
    /** The clock moves on: what has landed is solid. */
    update(now) {
      clock=now;
      if (!later.length) return;
      let w=0;
      for (const q of later) {if (q[0]<=now) {solid.set(q[1],Math.max(solid.get(q[1]) ?? 0,q[2]));version++;} else later[w++]=q;}
      later.length=w;
    },
    get clock() {return clock;},
    get version() {return version;},
    get cells() {return deep.size;},
    clear() {deep.clear();solid.clear();base.clear();later.length=0;version++;},
  };
}
