// The lie of fallen stuff: one world-wide field of how deep debris lies, kept at its angle of repose. Everything that comes
// down asks it where it comes to rest and adds its own bulk. What is planned is known at once; what is solid to walk and
// drive on follows when it has landed (`update(clock)`), so nothing stands up in the air before the pieces get there. Pure.
const CELL=.5,REPOSE=.72,DIAGONAL=CELL*Math.hypot(1,1);

// Split the original linear address, not the coordinates: carry across a 65536-cell
// row (including negative z) must still address exactly the same cell. Only the
// low four bits of each axis go into the offset within a 16 by 16 page.
const key=(i,j)=>i*65536+j;
const pageKey=k=>Math.floor(k/(65536*16))*4096+((k&65535)>>4);
const offset=k=>((k>>12)&240)+(k&15);
const DEEP=0,SOLID=256,BASE=512;
const PLANNED=1,LANDED=2,FLOOR=4;

export function createHeap() {
  const pages=new Map(),later=new Map();
  let clock=0,version=0,cells=0,recent,location;
  function page(k,write=false) {
    const id=pageKey(k);
    if (id!==location) {location=id;recent=pages.get(id);}
    if (!recent && write) {
      recent={values:new Float64Array(3*256),flags:new Uint8Array(256)};
      pages.set(id,recent);
    }
    return recent;
  }
  function at(m,i,j) {
    const k=key(i,j),p=page(k);
    return p?p.values[m+offset(k)]:0;
  }
  const field=m=>(x,z)=>{
    const u=x/CELL-.5,v=z/CELL-.5,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j;
    return (at(m,i,j)*(1-a)+at(m,i+1,j)*a)*(1-b)+(at(m,i,j+1)*(1-a)+at(m,i+1,j+1)*a)*b;
  };
  const depth=field(DEEP),firm=field(SOLID);
  // The bin only decides what to check. Land on the exact tick, even within a bin.
  const bin=t=>Math.floor(t*30);
  function land(k,v) {
    const p=page(k),o=offset(k);
    p.values[SOLID+o]=Math.max(p.values[SOLID+o],v);
    p.flags[o]|=LANDED;
    version++;
  }
  function put(k,v,when,floor) {
    const p=page(k,true),o=offset(k);
    if (!(p.flags[o]&PLANNED)) {cells++;p.flags[o]|=PLANNED;}
    p.values[DEEP+o]=v;
    if (floor!==undefined && !(p.flags[o]&FLOOR)) {p.values[BASE+o]=floor;p.flags[o]|=FLOOR;}
    if (when<=clock) return land(k,v);
    const slot=bin(when);
    let a=later.get(slot);
    if (!a) later.set(slot,a=[]);
    a.push(when,k,v);
  }
  /** Add bulk (m3) round a point. What stands steeper than it can slides to the lowest side. when: clock it lands; floor: what it lies on. */
  function add(x,z,volume,ground=null,when=clock,floor) {
    let left=volume/(CELL*CELL),i=Math.floor(x/CELL),j=Math.floor(z/CELL);
    for (let n=0;left>1e-4 && n<90;n++) {
      const here=at(DEEP,i,j)+(ground?ground(i,j):0);
      let best=0,bi=i,bj=j;
      for (let a=-1;a<=1;a++) for (let b=-1;b<=1;b++) {
        if (!a && !b) continue;
        const s=(here-at(DEEP,i+a,j+b)-(ground?ground(i+a,j+b):0))/(a && b?DIAGONAL:CELL);
        if (s>best) {best=s;bi=i+a;bj=j+b;}
      }
      if (best>REPOSE) {i=bi;j=bj;continue;}
      const take=Math.min(left,.14);
      put(key(i,j),at(DEEP,i,j)+take,when,floor);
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
    const i=Math.floor(x/CELL),j=Math.floor(z/CELL),k=key(i,j),cut=Math.min(at(DEEP,i,j),volume/(CELL*CELL));
    if (cut<=0) return;
    const p=page(k),o=offset(k);
    p.values[DEEP+o]-=cut;
    p.values[SOLID+o]=Math.max(0,p.values[SOLID+o]-cut);
    p.flags[o]|=LANDED;version++;
  }
  return {
    cell:CELL,depth,add,roll,take,
    /** Solid rubble here, for what walks and drives: metres over the land, or 0 where it lies on something else (a floor). */
    firm(x,z,ground=null) {
      const d=firm(x,z);
      if (d<.01 || ground===null) return d;
      const k=key(Math.floor(x/CELL),Math.floor(z/CELL)),p=page(k),o=offset(k);
      const b=p && (p.flags[o]&FLOOR)?p.values[BASE+o]:undefined;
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
        const d=f((i+.5)*CELL,(j+.5)*CELL);
        if (!(d>0)) continue;
        const was=at(DEEP,i,j);
        put(key(i,j),Math.max(was,d)+Math.min(was,d)*.35,when,floor);
      }
    },
    /** The clock moves on: what has landed is solid. */
    update(now) {
      clock=now;
      if (!later.size) return;
      const last=bin(now);
      for (const [slot,a] of later) {
        if (slot>last) continue;
        let w=0;
        for (let i=0;i<a.length;i+=3) {
          const t=a[i],k=a[i+1],v=a[i+2];
          if (t<=now) land(k,v);
          else {a[w++]=t;a[w++]=k;a[w++]=v;}
        }
        if (w) a.length=w;else later.delete(slot);
      }
    },
    get clock() {return clock;},
    get version() {return version;},
    get cells() {return cells;},
    /** All of it as it lies now, and that put back. */
    copy:()=>({pages:[...pages].map(([id,p])=>[id,p.values.slice(),p.flags.slice()]),cells}),
    put(was) {
      pages.clear();later.clear();recent=location=undefined;cells=was.cells;version++;
      for (const [id,values,flags] of was.pages) pages.set(id,{values:values.slice(),flags:flags.slice()});
    },
    clear() {pages.clear();recent=location=undefined;cells=0;later.clear();version++;},
  };
}
