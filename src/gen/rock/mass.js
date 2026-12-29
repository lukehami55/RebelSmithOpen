// A face of rock as a jointed mass: the ground the survey shows, filled with the blocks its kind breaks into, of which each stands
// or is gone. What is left between them are the ledges, corners, overhangs and open cracks. The surface is taken from that
// solid cell by cell with a corner kept in each (dual contouring), so an edge between two joints stays an edge.
//
// Positions are taken in the frame fixed on the Earth (core/anchor.js): two tiles, and two visits, lay the same blocks.
import {anchorOf,toAnchor} from '../../core/anchor.js';
import {beltAt} from '../../core/folds.js';

const h3=(a,b,c)=>{let h=Math.imul(a,374761393)^Math.imul(b,668265263)^Math.imul(c,2246822519);h=Math.imul(h^h>>>13,1274126177);h=Math.imul(h^h>>>15,2246822519);return ((h^h>>>16)>>>0)/4294967296;};
const smooth=t=>t*t*(3-2*t);
function noise(u,v,salt) {
  const i=Math.floor(u),j=Math.floor(v),a=smooth(u-i),b=smooth(v-j);
  return (h3(i,j,salt)*(1-a)+h3(i+1,j,salt)*a)*(1-b)+(h3(i,j+1,salt)*(1-a)+h3(i+1,j+1,salt)*a)*b;
}
// Boundaries at uneven steps along one axis; some are missing, so two or three steps lie as one. Leaves [number, from, to].
const cut=[0,0,0];
function between(w,mean,merge,salt) {
  const at=k=>(k+.55*h3(k,salt,11))*mean,there=k=>h3(k,salt,12)>=merge || !(k&3);
  let k=Math.floor(w/mean);
  if (at(k)>w) k--;
  let lo=k,hi=k+1;
  while (!there(lo)) lo--;
  while (!there(hi)) hi++;
  cut[0]=lo;cut[1]=at(lo);cut[2]=at(hi);
}

/**
 * The lie of a kind of rock about a place: which way its layers dip and its cracks run. The same over some half a degree, and in a belt
 * of folds (core/folds.js) over one limb of a fold.
 */
export function layOf(rock,origin,x,z) {
  const a=anchorOf(origin),[X,Z]=toAnchor(x,z,a),belt=rock.layered && origin.mPerDegLat?beltAt(origin.centerLat-z/origin.mPerDegLat,origin.centerLon+x/origin.mPerDegLon):null,S=belt?4096:48000;
  const qx=Math.floor(X/S),qz=Math.floor(Z/S),D=Math.PI/180,h=h3(qx,qz,4);
  const strike=belt?(belt.run+(h3(qx,qz,3)-.5)*24)*D:h3(qx,qz,3)*Math.PI,dip=belt?(belt.tilt[0]+(belt.tilt[1]-belt.tilt[0])*h)*D*(h3(qx,qz,6)<.5?-1:1):(.25+.75*h)*rock.dip*D;
  return {a,x0:qx*S,z0:qz*S,cs:Math.cos(strike),sn:Math.sin(strike),cd:Math.cos(dip),sd:Math.sin(dip)};
}

/**
 * The solid. height(x,z): finished ground, bare(x,z): 0..1 how much of it is rock. Returns {depth(x,y,z) > 0 within the rock, and block: what
 * the last call stood in}. cell: metres of the lattice it will be read on; beds too thin for that lie as one. lift: how far the middle of the rock stands proud of the survey's softened slope, sink: how far below ground it dives where it ends.
 */
const OUT=2.4; // no block stands further out of the slope, or is missing further into it
// Where the rock gives way to soil only its highest blocks still show; past that it dives.
const sunk=(m,sink)=>{const a=1-ramp(m,.05,.35),b=1-ramp(m,.3,.7);return a*sink+b*.65;};
const ramp=(v,a,b)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t);};
export function massOf(rock,lay,height,bare,{lift=.3,sink=2.1,cell=.8}={}) {
  const {a,x0,z0,cs,sn,cd,sd}=lay,[ju,jv]=rock.joint,blocks=new Map(),hex=rock.columns,unit=rock.bed*rock.unit;
  const at={block:null,y:0,s:1,m:0};
  // The plan is asked over and over at one spot on the way up a column.
  let lx=NaN,lz=NaN,U=0,V=0,warp=0;
  const plan=(x,z)=>{
    lx=x;lz=z;
    const X=x*a.sx+a.ox-x0,Z=z*a.sz+a.oz-z0;
    U=X*cs+Z*sn;V=Z*cs-X*sn;
    warp=rock.wave*(noise(U/9,V/9,21)-.5)*2;
    const e=1;
    at.y=height(x,z);
    const gx=(height(x+e,z)-height(x-e,z))/(2*e),gz=(height(x,z+e)-height(x,z-e))/(2*e);
    at.s=1/Math.hypot(1,gx,gz);
    at.m=bare(x,z);
  };
  // World metres of a spot in the rock's own frame.
  const back=(u,v,w)=>{
    const uu=u*cd-w*sd,y=w*cd+u*sd,X=uu*cs-v*sn+x0,Z=uu*sn+v*cs+z0;
    return [(X-a.ox)/a.sx,y,(Z-a.oz)/a.sz];
  };
  const blockAt=(u,v,w)=>{
    // Layers come in packs: here one or two thick beds, there many thin ones.
    between(w,unit,rock.merge,31);
    const K=cut[0],from=cut[1],thick=cut[2]-from,massive=h3(K,7,32)<rock.massive;
    const n=Math.max(1,Math.min(24,Math.floor(thick/(cell*.75)),massive?1+(h3(K,8,32)<.3?1:0):2+Math.floor(h3(K,9,32)*thick/(rock.bed*.45)))),edge=i=>i<=0?0:i>=n?1:(i+.7*(h3(K,i,33)-.5))/n;
    let m=Math.min(n-1,Math.floor((w-from)/thick*n));
    if (edge(m)*thick>w-from) m--;else if (edge(m+1)*thick<=w-from) m++;
    const k=K*32+m,w0=from+edge(m)*thick,w1=from+edge(m+1)*thick;
    let i,j,uc,vc,hu=1,hv=1;
    if (hex) {
      // Columns: each spot belongs to the nearest of a slightly shaken triangular lattice.
      const row=hex*.866,jj=Math.floor(v/row);
      let least=Infinity;
      for (let r=jj-1;r<=jj+1;r++) {
        const shift=(r&1)*.5,ii=Math.floor(u/hex-shift);
        for (let c=ii-1;c<=ii+1;c++) {
          const cu=(c+shift+.5+.42*(h3(c,r,41)-.5))*hex,cv=(r+.5+.42*(h3(c,r,42)-.5))*row,d=(cu-u)**2+(cv-v)**2;
          if (d<least) {least=d;i=c;j=r;uc=cu;vc=cv;}
        }
      }
    } else {
      // Some cracks go through a whole pack and those next to it; the rest end within their bed, wide apart in a thick one, close in a thin one.
      const through=h3(k,6,54)<rock.through,own=through?1:Math.max(.55,Math.min(2,Math.sqrt((w1-w0)/rock.bed))),salt=through?Math.floor(K/rock.persist)*2:k*2+1;
      between(u,ju*own,.25,salt+5200);i=cut[0];uc=(cut[1]+cut[2])/2;hu=(cut[2]-cut[1])/2;
      between(v,jv*own,.25,salt+9300);j=cut[0];vc=(cut[1]+cut[2])/2;hv=(cut[2]-cut[1])/2;
    }
    const key=((i&4095)*4096+(j&4095))*65536+(k&65535);
    let b=blocks.get(key);
    if (!b) {
      const wc=(w0+w1)/2,c=back(uc,vc,wc-warp),salt=Math.imul(k,7919);
      // The weak beds weather back under the strong ones: a pack of thin beds as a whole, and every third bed besides.
      const layer=h3(k,5,61),pack=h3(K,5,60),stout=Math.max(.3,Math.min(1.25,(w1-w0)/rock.bed)),soft=rock.strata>.09?(layer<.3?.6:0)+(massive?0:.5):0;
      const y=height(c[0],c[2]),e=1.5,gx=(height(c[0]+e,c[2])-height(c[0]-e,c[2]))/(2*e),gz=(height(c[0],c[2]+e)-height(c[0],c[2]-e))/(2*e);
      const deep=Math.max(-1.15,Math.min(1.15,(y+lift-c[1])/Math.hypot(1,gx,gz)));
      const jut=rock.jut*((h3(i,j,salt+62)-.5)*1.5*stout+(pack-.5)*.7-soft*.6),t=rock.tilt*2*stout,luck=h3(i,j,salt+68);
      b={i,j,k,c,push:rock.blocky*deep+jut,tx:(h3(i,j,salt+63)-.5)*t,ty:(h3(i,j,salt+64)-.5)*t,tz:(h3(i,j,salt+65)-.5)*t,
        tone:(h3(i,j,salt+66)-.5)*.14+(pack-.5)*1.5*rock.strata+(layer-.5)*rock.strata,warm:h3(i,j,salt+67),pack,
        // 0: broken off of late, pale and clean .. 1: weathered dark long ago
        age:luck<rock.fresh?0:.45+.55*h3(i,j,salt+69)};
      if (rock.taper) {
        // Rock without layers ends in a blunt point over the middle of each block, not in whatever corner the slope reaches highest.
        let most=y,least=y;
        for (const [p,q] of [[-.8,-.8],[.8,-.8],[-.8,.8],[.8,.8]]) {const o=back(uc+p*hu,vc+q*hv,wc-warp);const at=height(o[0],o[2]);most=Math.max(most,at);least=Math.min(least,at);}
        b.top=most+lift+.2;b.uc=uc+(h3(i,j,salt+70)-.5)*hu;b.vc=vc+(h3(i,j,salt+71)-.5)*hv;b.hu=hu;b.hv=hv;b.fall=Math.min(rock.taper*Math.min(hu,hv)*(.6+.8*h3(i,j,salt+72)),.2+.3*(most-least));
      }
      blocks.set(key,b);
    }
    return b;
  };
  const depth=(x,y,z)=>{
    if (x!==lx || z!==lz) plan(x,z);
    const d=(at.y+lift-y)*at.s;
    const dive=sink*Math.max(.3,at.s); // so many metres straight down, on a wall too
    if (at.m<=0) return d-dive;
    // Far from the face nothing can change sides.
    if (d>OUT || d<-OUT) return d;
    const w0=y,u=U*cd+w0*sd,w=w0*cd-U*sd+warp,b=at.block=blockAt(u,V,w);
    const f=(1-rock.blocky)*d+b.push+b.tx*(x-b.c[0])+b.ty*(y-b.c[1])+b.tz*(z-b.c[2]);
    if (b.top===undefined) return f-sunk(at.m,dive);
    const p=(u-b.uc)/b.hu,q=(V-b.vc)/b.hv;
    // Never so far down that the ground kept beneath comes through.
    return Math.max(Math.min(f,(b.top-b.fall*Math.sqrt(p*p+q*q)-y)*.7),Math.min(f,d-1.1))-sunk(at.m,dive);
  };
  /** The normal of the crack between two blocks: from the first to the second. */
  const crack=(b,c)=>{
    let u=0,v=0,w=0;
    if (hex && (b.i!==c.i || b.j!==c.j)) {const X=(c.c[0]-b.c[0])*a.sx,Z=(c.c[2]-b.c[2])*a.sz;u=X*cs+Z*sn;v=Z*cs-X*sn;}
    else if (b.k!==c.k) w=Math.sign(c.k-b.k);
    else if (b.i!==c.i) u=Math.sign(c.i-b.i);
    else v=Math.sign(c.j-b.j);
    const uu=u*cd-w*sd,y=w*cd+u*sd,l=Math.hypot(uu,v,y) || 1;
    return [(uu*cs-v*sn)/l,y/l,(uu*sn+v*cs)/l];
  };
  return {depth,at,crack,blocks};
}

/**
 * The surface of the solid over a box of the plan, cells of `cell` metres on the world's lattice: {position, index, color, mark}.
 * wanted(x,z,cell): is any rock near this corner. Quads belong to the box their edge starts in, one more row is made past it.
 */
export function contour(mass,[w,n,e,s],cell,wanted,out,paint,buried=()=>false) {
  const i0=Math.floor(w/cell+.001),j0=Math.floor(n/cell+.001),ni=Math.round((e-w)/cell)+3,nj=Math.round((s-n)/cell)+3,{depth,at,crack}=mass;
  // Corner columns: which levels the surface can lie between.
  const lo=new Int32Array(ni*nj),hi=new Int32Array(ni*nj).fill(-1),from=new Int32Array(ni*nj+1);
  for (let j=0;j<nj;j++) for (let i=0;i<ni;i++) {
    const x=(i0+i-1)*cell,z=(j0+j-1)*cell;
    if (!wanted(x,z,cell)) continue;
    depth(x,-1e5,z);
    const t=1/Math.max(.2,at.s);
    lo[j*ni+i]=Math.floor((at.y-(OUT+.2)*t)/cell);hi[j*ni+i]=Math.ceil((at.y+(OUT+.5)*t)/cell);
  }
  let total=0;
  for (let o=0;o<ni*nj;o++) {from[o]=total;total+=Math.max(0,hi[o]-lo[o]+1);}
  if (!total) return;
  const value=new Float32Array(total),home=new Array(total);
  for (let j=0,o=0;j<nj;j++) for (let i=0;i<ni;i++,o++) for (let k=lo[o],q=from[o];k<=hi[o];k++,q++) {
    at.block=null;
    value[q]=depth((i0+i-1)*cell,k*cell,(j0+j-1)*cell);
    home[q]=at.block;
  }
  const read=(o,k)=>k<lo[o]?1:k>hi[o]?-1:value[from[o]+k-lo[o]];
  const cells=new Map(),key=(i,j,k)=>((k+65536)*1024+j)*1024+i;
  const touch=(i,j,k,px,py,pz,nx,ny,nz)=>{
    if (i<0 || j<0) return;
    const id=key(i,j,k);
    let c=cells.get(id);
    if (!c) cells.set(id,c={n:0,x:0,y:0,z:0,a:[0,0,0,0,0,0],b:[0,0,0],i,j,k,v:-1});
    c.n++;c.x+=px;c.y+=py;c.z+=pz;
    const m=c.a,r=nx*px+ny*py+nz*pz;
    m[0]+=nx*nx;m[1]+=nx*ny;m[2]+=nx*nz;m[3]+=ny*ny;m[4]+=ny*nz;m[5]+=nz*nz;
    c.b[0]+=nx*r;c.b[1]+=ny*r;c.b[2]+=nz*r;
  };
  const edges=[];
  const edge=(axis,i,j,k,va,vb)=>{
    // From the end within the rock to the end outside it.
    const ax=(i0+i-1)*cell,ay=k*cell,az=(j0+j-1)*cell,flip=va<=0;
    let x0=ax,y0=ay,z0=az,x1=ax+(axis===0?cell:0),y1=ay+(axis===1?cell:0),z1=az+(axis===2?cell:0);
    if (flip) {let t=x0;x0=x1;x1=t;t=y0;y0=y1;y1=t;t=z0;z0=z1;z1=t;}
    let f0=flip?vb:va,f1=flip?va:vb,b0=null,b1=null;
    for (let t=0;t<6;t++) {
      const x=(x0+x1)/2,y=(y0+y1)/2,z=(z0+z1)/2;
      at.block=null;
      const f=depth(x,y,z);
      if (f>0) {x0=x;y0=y;z0=z;f0=f;b0=at.block;} else {x1=x;y1=y;z1=z;f1=f;b1=at.block;}
    }
    let nx,ny,nz;
    if (b0 && b1 && b0!==b1) [nx,ny,nz]=crack(b0,b1);
    else {
      const d=.02,f=depth(x0,y0,z0);
      nx=f-depth(x0+d,y0,z0);ny=f-depth(x0,y0+d,z0);nz=f-depth(x0,y0,z0+d);
      const l=Math.hypot(nx,ny,nz) || 1;nx/=l;ny/=l;nz/=l;
      // Over the brink of a block: the slope of the ground does.
      if (!(l<.2)) {nx=0;ny=1;nz=0;}
    }
    const x=(x0+x1)/2,y=(y0+y1)/2,z=(z0+z1)/2;
    for (let q=0;q<4;q++) {
      const p=q&1,r=q>>1;
      if (axis===0) touch(i,j-p,k-r,x,y,z,nx,ny,nz);
      else if (axis===1) touch(i-p,j-r,k,x,y,z,nx,ny,nz);
      else touch(i-p,j,k-r,x,y,z,nx,ny,nz);
    }
    edges.push(axis,i,j,k,flip?1:0);
  };
  for (let j=0,o=0;j<nj;j++) for (let i=0;i<ni;i++,o++) {
    if (hi[o]<lo[o]) continue;
    for (let k=lo[o];k<hi[o];k++) {const a=read(o,k),b=read(o,k+1);if (a>0!==b>0) edge(1,i,j,k,a,b);}
    for (const [axis,q] of [[0,i+1<ni?o+1:-1],[2,j+1<nj?o+ni:-1]]) {
      if (q<0 || hi[q]<lo[q]) continue;
      for (let k=Math.min(lo[o],lo[q]);k<=Math.max(hi[o],hi[q]);k++) {const a=read(o,k),b=read(q,k);if (a>0!==b>0) edge(axis,i,j,k,a,b);}
    }
  }
  const spot=[0,0,0],place=c=>{
    if (c.v>=0) return c.v;
    corner(c,cell,(i0+c.i-1)*cell,c.k*cell,(j0+c.j-1)*cell,spot);
    c.v=out.position.length/3;
    out.position.push(spot[0],spot[1],spot[2]);
    paint(spot[0],spot[1],spot[2]);
    return c.v;
  };
  // Quads first, then only those of pieces that hang together: a splinter no bigger than a few cells floats beside its block.
  const quads=[],top=c=>{while (c.up) c=c.up;return c;};
  for (let q=0;q<edges.length;q+=5) {
    const axis=edges[q],i=edges[q+1],j=edges[q+2],k=edges[q+3];
    // Owned: the edge starts within the box or on the row just past it.
    if (i<1 || j<1 || i>ni-2 || j>nj-2) continue;
    const c=axis===0?[[i,j,k],[i,j-1,k],[i,j-1,k-1],[i,j,k-1]]:axis===1?[[i,j,k],[i-1,j,k],[i-1,j-1,k],[i,j-1,k]]:[[i,j,k],[i,j,k-1],[i-1,j,k-1],[i-1,j,k]];
    const list=c.map(([a,b,d])=>cells.get(key(a,b,d)));
    if (list.some(v=>!v)) continue;
    quads.push(list,edges[q+4]);
    const root=top(list[0]);
    for (const v of list) {const r=top(v);if (r!==root) {r.up=root;root.size=(root.size ?? 0)+(r.size ?? 0);}}
    root.size=(root.size ?? 0)+1;
  }
  for (let q=0;q<quads.length;q+=2) {
    const list=quads[q],rim=list.some(c=>c.i<2 || c.j<2 || c.i>ni-4 || c.j>nj-4);
    if (top(list[0]).size<14 && !rim) continue;
    if (list.every(c=>{if (c.hid===undefined) c.hid=buried(c.x/c.n,c.y/c.n,c.z/c.n);return c.hid;})) continue;
    const [a,b,d,f]=list.map(place);
    if (quads[q+1]) out.index.push(a,b,d,a,d,f);else out.index.push(a,d,b,a,f,d);
  }
}
/** Where in its cell the surface's planes meet: least squares about the middle of the crossings, held within the cell. */
function corner({n,x,y,z,a,b},cell,x0,y0,z0,out) {
  const mx=x/n,my=y/n,mz=z/n,g=.06*n;
  const A=a[0]+g,B=a[1],C=a[2],D=a[3]+g,E=a[4],F=a[5]+g;
  const r0=b[0]-(a[0]*mx+a[1]*my+a[2]*mz),r1=b[1]-(a[1]*mx+a[3]*my+a[4]*mz),r2=b[2]-(a[2]*mx+a[4]*my+a[5]*mz);
  const c0=D*F-E*E,c1=C*E-B*F,c2=B*E-C*D,det=A*c0+B*c1+C*c2;
  const px=mx+(c0*r0+c1*r1+c2*r2)/det,py=my+(c1*r0+(A*F-C*C)*r1+(B*C-A*E)*r2)/det,pz=mz+(c2*r0+(B*C-A*E)*r1+(A*D-B*B)*r2)/det;
  const hold=(v,lo)=>Math.max(lo+cell*.02,Math.min(lo+cell*.98,v));
  out[0]=hold(px,x0);out[1]=hold(py,y0);out[2]=hold(pz,z0);
}
