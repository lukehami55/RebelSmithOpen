// The corner of a brick house, torn out whole: what the monster throws. Everything at its true size, for it comes to within a few metres of
// the eye: bricks of 21 cm in two leaves, broken off one by one along the edge, plaster behind them, floors of concrete with their bars
// bent out of the break, boards on them, a wall between two rooms, windows with their frames, a beam. Made once; metres, about its middle.
import * as THREE from 'three';
import {rng} from '../../core/rng.js';

const lin=v=>(v/255)**2.2,rgb=(r,g,b)=>[lin(r),lin(g),lin(b)],clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,k)=>a+(b-a)*k,smooth=t=>t*t*(3-2*t);
/** A brick with its joint, metres: how long, how high, how deep; and how many of them the picture of the wall holds. */
const BRICK=[.225,.075,.108],TILE=[8,16];
const PAINT=rgb(214,208,192),STEEL=rgb(74,52,42),RUST=rgb(104,56,34),WOOD=rgb(128,92,60),STONE=rgb(176,170,158),CREAM=rgb(206,190,152),SAGE=rgb(150,166,150),WHITE=rgb(196,190,178),MORTAR=rgb(150,140,126);

function noise(seed) {
  const h=(x,y)=>{let n=Math.imul(x+seed*31,374761393)^Math.imul(y+seed*17,668265263);n=Math.imul(n^n>>>13,1274126177);return ((n^n>>>16)>>>0)/4294967296;};
  const v=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),a=smooth(x-i),b=smooth(y-j);return lerp(lerp(h(i,j),h(i+1,j),a),lerp(h(i,j+1),h(i+1,j+1),a),b)*2-1;};
  return (x,y)=>v(x,y)*.62+v(x*2.3+5.1,y*2.3+1.7)*.27+v(x*5.1+2.9,y*5.1+8.3)*.13;
}
/** How far inside a polygon [[x,y]…] a point is, metres; below 0: outside it. */
export function within(poly,x,y) {
  let d=Infinity,on=false;
  for (let i=0,j=poly.length-1;i<poly.length;j=i++) {
    const [ax,ay]=poly[j],[bx,by]=poly[i],ux=bx-ax,uy=by-ay,t=clamp(((x-ax)*ux+(y-ay)*uy)/(ux*ux+uy*uy),0,1);
    d=Math.min(d,Math.hypot(x-ax-ux*t,y-ay-uy*t));
    if (by>y!==ay>y && x<(ax-bx)*(y-by)/(ay-by)+bx) on=!on;
  }
  return on?d:-d;
}

/** Corners by the thousand, into one shape. */
function sheet() {
  const P=[],N=[],T=[],C=[];
  const face=(a,b,c,d,col,uv=[0,0,1,0,1,1,0,1],shade=null)=>{ // seen from where a, b, c, d go round against the clock
    const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-a[0],vy=d[1]-a[1],vz=d[2]-a[2];let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const l=Math.hypot(nx,ny,nz) || 1;nx/=l;ny/=l;nz/=l;
    for (const [q,k] of [[a,0],[b,1],[c,2],[a,0],[c,2],[d,3]]) {const s=shade?shade[k]:1;P.push(q[0],q[1],q[2]);N.push(nx,ny,nz);T.push(uv[k*2],uv[k*2+1]);C.push(col[0]*s,col[1]*s,col[2]*s);}
  };
  const o={face,
    /** A box: its middle, three axes (unit), half its sizes. skin(f): the picture of a face, f 0,1: across the third axis, 2,3: the first, 4,5: the second. */
    box(m,[X,Y,Z],[a,b,c],col,skin=null,ends=1) {
      if ((X[1]*Y[2]-X[2]*Y[1])*Z[0]+(X[2]*Y[0]-X[0]*Y[2])*Z[1]+(X[0]*Y[1]-X[1]*Y[0])*Z[2]<0) X=X.map(v=>-v);
      const q=(i,j,k)=>[m[0]+X[0]*a*i+Y[0]*b*j+Z[0]*c*k,m[1]+X[1]*a*i+Y[1]*b*j+Z[1]*c*k,m[2]+X[2]*a*i+Y[2]*b*j+Z[2]*c*k],dim=col.map(v=>v*ends);
      face(q(-1,-1,1),q(1,-1,1),q(1,1,1),q(-1,1,1),col,skin?.(0));face(q(1,-1,-1),q(-1,-1,-1),q(-1,1,-1),q(1,1,-1),col,skin?.(1));
      face(q(1,-1,1),q(1,-1,-1),q(1,1,-1),q(1,1,1),dim,skin?.(2));face(q(-1,-1,-1),q(-1,-1,1),q(-1,1,1),q(-1,1,-1),dim,skin?.(3));
      face(q(-1,1,1),q(1,1,1),q(1,1,-1),q(-1,1,-1),dim,skin?.(4));face(q(-1,-1,-1),q(1,-1,-1),q(1,-1,1),q(-1,-1,1),dim,skin?.(5));
    },
    /** A bar along a line of points, its outline [[x,y]…] square to it. */
    sweep(path,outline,col) {
      const rings=path.map((p,i)=>{
        const a=path[Math.max(0,i-1)],b=path[Math.min(path.length-1,i+1)],d=new THREE.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize(),s=new THREE.Vector3(0,1,0);
        if (Math.abs(d.y)>.9) s.set(1,0,0);
        const u=new THREE.Vector3().crossVectors(s,d).normalize(),v=new THREE.Vector3().crossVectors(d,u);
        return outline.map(([x,y])=>[p[0]+u.x*x+v.x*y,p[1]+u.y*x+v.y*y,p[2]+u.z*x+v.z*y]);
      });
      for (let i=1;i<rings.length;i++) for (let k=0,j=outline.length-1;k<outline.length;j=k++) face(rings[i-1][j],rings[i-1][k],rings[i][k],rings[i][j],col);
      const end=rings.at(-1);for (let k=1;k<end.length-1;k++) face(end[0],end[k],end[k+1],end[k+1],col);
    },
    done() {const g=new THREE.BufferGeometry();for (const [k,a,n] of [['position',P,3],['normal',N,3],['uv',T,2],['color',C,3]]) g.setAttribute(k,new THREE.Float32BufferAttribute(a,n));return g;},
  };
  return o;
}
const AXES=[[1,0,0],[0,1,0],[0,0,1]];
const round_=(r,n)=>Array.from({length:n},(_,k)=>[Math.cos(k/n*6.283)*r,Math.sin(k/n*6.283)*r]);

/**
 * The shapes, one for each of what they are made of: {brick, stone, matter}. brick: with the picture of a wall; stone: concrete, a picture
 * every two metres; matter: plaster, wood, paint, steel, by the colours of their corners.
 */
export function torn(seed=5) {
  const R=rng(seed),r=(a,b)=>a+R()*(b-a),brick=sheet(),stone=sheet(),matter=sheet(),V=new THREE.Vector3(),Q=new THREE.Quaternion();
  const turned=(axes,by)=>{Q.setFromAxisAngle(V.set(R()-.5,R()-.5,R()-.5).normalize(),by);return axes.map(a=>V.set(...a).applyQuaternion(Q).toArray());};
  const onStone=(k=1)=>f=>{const a=R(),b=R();return [a,b,a+.12*k,b,a+.12*k,b+.12*k,a,b+.12*k];};

  /**
   * One leaf of a wall. place(u,v,d): a place on it, d metres in from its face; axes: its own (along, up, out). left(u,v) metres still
   * standing about a point, below 0 it is gone; hole(u,v): a window. Whole stretches are one face; at the break every brick is its own.
   */
  function leaf({from,to,low,high,size:[bu,bv,thick],place,axes,left,hole,into,tint,skinned=false,both=true,inward=false,loose=1}) {
    const out=axes[2],stands=(u,v)=>left(u,v)>0 && !hole(u,v);
    for (let j=0,v=low+bv/2;v<high;j++,v+=bv) {
      let start=null,last=0;
      const run=()=>{
        if (start===null) return;
        const uv=skinned?[start/(bu*TILE[0]),(v-bv/2)/(bv*TILE[1]),last/(bu*TILE[0]),(v-bv/2)/(bv*TILE[1]),last/(bu*TILE[0]),(v+bv/2)/(bv*TILE[1]),start/(bu*TILE[0]),(v+bv/2)/(bv*TILE[1])]:[start/2,v/2,last/2,v/2,last/2,(v+bv)/2,start/2,(v+bv)/2],t=tint(start,v),s=skinned || inward?1:.97+.06*R();
        if (inward) into.face(place(last,v-bv/2,0),place(start,v-bv/2,0),place(start,v+bv/2,0),place(last,v+bv/2,0),t.map(c=>c*s),uv);
        else into.face(place(start,v-bv/2,0),place(last,v-bv/2,0),place(last,v+bv/2,0),place(start,v+bv/2,0),t.map(c=>c*s),uv);
        if (both) into.face(place(last,v-bv/2,thick),place(start,v-bv/2,thick),place(start,v+bv/2,thick),place(last,v+bv/2,thick),t.map(c=>c*.8),uv);
        start=null;
      };
      for (let i=0,u=from+(j%2)*bu/2;u-bu/2<to;i++,u+=bu) {
        let a=Math.max(from,u-bu/2),b=Math.min(to,u+bu/2);
        if (hole(a,v)!==hole(b,v)) {
          // At a window the bricks are cut flush.
          const gone=hole(a,v);let p=a,q=b;
          for (let k=0;k<8;k++) {const h=(p+q)/2;if (hole(h,v)===gone) p=h;else q=h;}
          if (gone) {run();a=q;}else b=p;
        }
        const m=(a+b)/2,w=(b-a)/2;
        if (w<.01) continue;
        if (!stands(m,v)) {run();continue;}
        const rest=left(m,v),near=rest<bu*1.15,edge=rest<bu*.55,beside=hole(a-bu*.3,v) || hole(b+bu*.3,v) || hole(m,v-bv) || hole(m,v+bv) || m<from+bu*.8 || m>to-bu*.8;
        if (!near && !beside) {if (start===null) start=a;last=b;continue;}
        run();
        if (edge && R()<.2*loose) continue; // knocked out
        const shake=near?(edge?1:.35)*loose:0,joint=near?.008:0,mid=place(m,v,thick/2),ax=shake?turned(axes,r(0,.16)*shake):axes,t=tint(m,v,rest).map(c=>c*r(.86,1.1)),cell=[Math.floor(R()*TILE[0]),Math.floor(R()*TILE[1])*1];
        for (let k=0;k<3;k++) mid[k]+=r(-.014,.014)*shake+out[k]*r(-.02,.035)*shake;
        const half=[w*(edge && R()<.35?r(.45,.85):1)-joint/2,bv/2-joint/2,thick/2],row=(cell[1]%2)*.5;
        const skin=skinned?f=>{
          const x0=f<2 && !near?(f?b:a)/(bu*TILE[0]):(cell[0]+row+.06)/TILE[0],x1=f<2 && !near?(f?a:b)/(bu*TILE[0]):x0+(f===2 || f===3?.44:.88)/TILE[0],y0=f<2 && !near?(v-bv/2)/(bv*TILE[1]):(cell[1]+.14)/TILE[1],y1=f<2 && !near?(v+bv/2)/(bv*TILE[1]):y0+.72/TILE[1];
          return [x0,y0,x1,y0,x1,y1,x0,y1];
        }:null;
        into.box(mid,ax,half,t,skin,.9);
      }
      run();
    }
  }

  // --- the two walls of the corner ---------------------------------------------------------
  // What is left of each, as it broke: across and up. Its left end is the corner of the house.
  const X0=-3.45,Z0=-2.5,front=[[-9,-9],[-3.9,-3.6],[-2.6,-3.0],[-1.7,-3.45],[-.5,-2.85],[.5,-3.2],[2.1,-2.75],[3.1,-1.7],[3.3,-.4],[2.55,.45],[2.2,1.35],[1.25,1.75],[.55,2.9],[-.9,3.4],[-9,2.75]],flank=[[-9,-9],[-.4,-3.7],[.6,-2.95],[1.3,-3.3],[2.5,-2.9],[3.6,-1.9],[3.2,-.6],[3.75,.35],[2.5,1.1],[1.7,2.45],[.5,2.3],[-9,3.0]];
  const windows=[[-1.3,-1.42,1.15,1.62],[1.3,-1.42,1.15,1.62],[-1.3,1.5,1.15,1.62]],side_=[[1.75,-1.42,1.05,1.62]]; // middle, breadth, height
  const inHole=(list,grow=0)=>(u,v)=>list.some(([x,y,w,h])=>Math.abs(u-x)<w/2+grow && Math.abs(v-y)<h/2+grow);
  const wall=(poly,n,at)=>(u,v)=>{const d=within(poly,u,v);return d-.03>1.2?d:d+n(u*1.15,v*1.15)*.42+n(u*4.3+9,v*4.3)*.13-at;};
  const nf=noise(3),ns=noise(11),none=()=>false;
  const walls=[
    {poly:front,n:nf,list:windows,to:3.4,place:(u,v,d)=>[u,v,Z0+d],axes:[[-1,0,0],[0,1,0],[0,0,-1]],mirror:true},
    {poly:flank,n:ns,list:side_,to:3.9,from:0,place:(u,v,d)=>[X0+d,v,Z0+u],axes:[[0,0,1],[0,1,0],[-1,0,0]]},
  ];
  // Where it broke, mortar and plaster lie on it as a pale powder.
  const powder=(rest,n)=>{const k=clamp(1-rest/.26,0,1)*clamp(.62+n*.9,.1,1);return [1+.75*k,1+1.25*k,1+1.6*k];};
  const ROOMS=v=>v>.0?CREAM:SAGE;
  for (const w of walls) {
    // Seen from outside the first wall runs to the left: its own measure is turned round, so that every face looks out.
    const from=w.from ?? X0,flip=w.mirror?u=>from+w.to-u:u=>u,hole=(list,g)=>{const f=inHole(list,g);return (u,v)=>f(flip(u),v);},left=at=>{const f=wall(w.poly,w.n,at);return (u,v)=>f(flip(u),v);},place=(u,v,d)=>w.place(flip(u),v,d);
    const common={from,to:w.to,low:-3.5,high:3.4,axes:w.axes};
    leaf({...common,size:BRICK,place,left:left(0),hole:hole(w.list),into:brick,skinned:true,tint:(u,v,rest=9)=>powder(rest,w.n(u*2.6,v*2.6))});
    // The inner leaf, coarser and paler; it broke elsewhere.
    leaf({...common,size:[.225,.075,.12],place:(u,v,d)=>place(u,v,d+.135),left:left(-.08),hole:hole(w.list),into:brick,skinned:true,tint:(u,v,rest=9)=>{const k=1.02+.2*w.n(u*3,v*3);return powder(rest-.05,w.n(u*2.1+7,v*2.1)).map((c,i)=>c*k*[1,1.06,1.08][i]);}});
    // Plaster on it, fallen off wide of the break, and the paint of its room.
    leaf({...common,from:from+.27*(w.mirror?0:1),size:[.1,.07,.016],place:(u,v,d)=>place(u,v,.273-d),axes:w.axes.map((a,i)=>i===1?a:a.map(c=>-c)),left:(u,v)=>left(.16)(u,v)-Math.max(0,w.n(u*2.2+4,v*2.2)-.3)*3-Math.max(0,w.n(u*9,v*9))*.12,hole:hole(w.list,.02),into:matter,both:false,inward:true,loose:.5,
      tint:(u,v)=>{const k=.86+.16*w.n(u*1.4,v*1.4)-.22*clamp(1-Math.abs(v+(v>0?-.12:2.85))/.5,0,1);return ROOMS(v).map(c=>c*k);}});
    // The windows: a sill and a lintel of stone, a painted frame, a bar across it, and what is left of the glass.
    for (const [x,y,b,h] of w.list) {
      const X=w.axes[0].map(c=>Math.abs(c)),Y=[0,1,0],O=w.axes[2],at=(du,dv,d)=>w.place(x+du,y+dv,d),stay=(du,dv)=>wall(w.poly,w.n,0)(x+du,y+dv)>.02;
      const bar=(du,dv,d,a,c,e,col,to=matter,skin=null)=>{if (stay(du,dv)) to.box(at(du,dv,d),[X,Y,O],[a/2,c/2,e/2],col,skin,.86);};
      for (const s of [-.3,0,.3]) {bar(s*b*1.12,-h/2-.05,.1,b*.375,.1,.34,STONE,stone,onStone());bar(s*b*1.2,h/2+.1,.11,b*.41,.2,.225,STONE,stone,onStone());}
      for (const s of [-1,1]) for (const t of [-.25,.25]) {bar(s*(b/2-.035),t*h,.17,.07,h/2,.08,PAINT);bar(t*b,s*(h/2-.035),.17,b/2,.07,.08,PAINT);}
      for (const t of [-.25,.25]) {bar(t*b,.12,.17,b/2,.05,.06,PAINT);bar(0,t*h,.17,.04,h/2,.055,PAINT);}
      for (const p of [-1,1]) for (const s of [-1,1]) {
        // Shards still held by the putty: along a side and round a corner of each pane, none like the other.
        if (R()<.3) continue;
        const x0=p*.045,x1=p*(b/2-.07),y0=s*(h/2-.07),wide=x1-x0,n=6,col=rgb(104,124,130),line=Array.from({length:n+1},(_,i)=>{const t=i/n;return [x0+wide*t,(t>.7?.18+t*.34:.03+R()*R()*.3)*r(.7,1.1)];});
        if (stay(x1,y0) && stay(x0,y0)) for (let i=1;i<=n;i++) {const [ua,la]=line[i-1],[ub,lb]=line[i],a=at(ua,y0,.175),c=at(ub,y0,.175),d=at(ub,y0-s*lb,.175),e=at(ua,y0-s*la,.175);matter.face(a,c,d,e,col);matter.face(c,a,e,d,col);}
      }
    }
  }

  // --- the floors --------------------------------------------------------------------------
  const outlines=[
    [-3.2,.24,[[-3.18,-2.23],[2.3,-2.23],[2.75,-1.1],[2.15,.3],[1.5,1.25],[.1,1.55],[-1.6,1.35],[-3.18,1.2]]],
    [-.1,.24,[[-3.18,-2.23],[2.35,-2.23],[2.2,-1.0],[1.35,-.1],[1.1,1.0],[-.4,1.5],[-1.9,1.25],[-3.18,1.3]]],
    [2.86,.22,[[-3.18,-2.23],[-.2,-2.23],[-.4,-1.2],[-1.35,-.7],[-1.9,.1],[-3.18,-.1]]],
  ];
  for (const [n,[y,deep,poly]] of outlines.entries()) {
    // The free edge, bitten; the two sides that lie in the walls stay straight.
    const rim=[],bite=noise(23+n);
    for (let i=0;i<poly.length;i++) {
      const [ax,az]=poly[i],[bx,bz]=poly[(i+1)%poly.length],l=Math.hypot(bx-ax,bz-az),free=i>0 && i<poly.length-1,m=free?Math.max(1,Math.round(l/.11)):1;
      for (let k=0;k<m;k++) {const t=k/m,o=free && (i>1 || k)?bite(ax+(bx-ax)*t*2.2,az+(bz-az)*t*2.2)*.34+r(-.05,.05):0;rim.push({x:ax+(bx-ax)*t+(bz-az)/l*o,z:az+(bz-az)*t-(bx-ax)/l*o,free,nx:(bz-az)/l,nz:-(bx-ax)/l});}
    }
    const flat=rim.map(p=>new THREE.Vector2(p.x,p.z)),tris=THREE.ShapeUtils.triangulateShape(flat,[]),area=THREE.ShapeUtils.area(flat),uv=q=>[q.x/2,q.y/2],tone=rgb(158,154,146),under=rgb(172,168,158);
    for (const [a,b,c] of tris) {
      const [p,q,s]=area>0?[a,b,c]:[a,c,b],A=flat[p],B=flat[q],D=flat[s],at=(v,h)=>[v.x,h,v.y];
      stone.face(at(A,y),at(D,y),at(B,y),at(B,y),tone,[...uv(A),...uv(D),...uv(B),...uv(B)]);stone.face(at(A,y-deep),at(B,y-deep),at(D,y-deep),at(D,y-deep),under,[...uv(A),...uv(B),...uv(D),...uv(D)]);
    }
    // Its broken side: rough, further out in the middle or below, each height by itself.
    const levels=[0,.3,.62,1],lay=rim.map(p=>levels.map((h,i)=>{const o=p.free?i===0?0:i===3?r(-.14,.0):r(-.04,.09):0;return [p.x+p.nx*o,y-deep*h+(p.free && i%3?r(-.02,.02):0),p.z+p.nz*o];}));
    rim.forEach((p,i)=>{const q=lay[(i+1)%rim.length],o=lay[i];for (let k=0;k<3;k++) {const t=tone.map(c=>c*r(.72,1.0)),u=i*.06,v=k*.1;if (area>0) stone.face(o[k],q[k],q[k+1],o[k+1],t,[u,v,u+.06,v,u+.06,v+.1,u,v+.1]);else stone.face(q[k],o[k],o[k+1],q[k+1],t,[u,v,u+.06,v,u+.06,v+.1,u,v+.1]);}});
    // Its bars, bent as they were pulled out of what tore off.
    rim.forEach((p,i)=>{
      if (!p.free || i%2 || R()<.42) return;
      const s=Math.sign(area)*1,ox=p.nx*s,oz=p.nz*s,l=R()<.6?r(.12,.4):r(.4,1.05),h=y-deep*(i%4?.28:.76),path=[[p.x-ox*.2,h,p.z-oz*.2],[p.x+ox*.04,h,p.z+oz*.04]],kink=r(.25,.7);
      let up=r(-.25,.25),side=r(-.35,.35),at_=path[1];
      for (let k=1;k<=7;k++) {
        if (Math.abs(k/7-kink)<.08) {up+=r(-1.5,.9);side+=r(-.9,.9);}else {up+=r(-.12,.08);side+=r(-.1,.1);}
        const c=Math.cos(up)*l/7;at_=[at_[0]+(ox*Math.cos(side)+oz*Math.sin(side))*c,at_[1]+Math.sin(up)*l/7,at_[2]+(oz*Math.cos(side)-ox*Math.sin(side))*c];path.push(at_);
      }
      matter.sweep(path,round_(.0115,6),RUST.map(c=>c*r(.6,1.1)));
    });
    // Boards on it: each ends where it broke.
    if (n<2) for (let z=-2.15;z<1.5;z+=.142) {
      let a=null;
      for (let x=-3.1;x<2.9;x+=.1) {
        const on=within(poly,x,z)>.12+.3*Math.abs(bite(x*.4+3,z*9));
        if (on && a===null) a=x;
        const cut=on && a!==null && x-a>r(1.4,2.6);
        if ((!on || cut) && a!==null) {const k=r(.74,1.08),m=(a+x)/2;if (x-a>.25) matter.box([m,y+.014,z+.07],turned(AXES,on?0:r(0,.015)),[(x-a)/2-.004,.014,.068],WOOD.map(c=>c*k*(.8+.2*clamp((z+2.2)/1.5,0,1))),null,.7);a=on?x:null;}
      }
    }
  }

  // --- in the rooms ------------------------------------------------------------------------
  // The wall between two of them, in thin blocks: its paint, a door's opening with what is left of its frame.
  const part=noise(41),stub=[[-9,-9],[2.6,-9],[2.9,-2.1],[2.35,-1.2],[2.7,-.3],[2.2,.6],[-9,.6]],stub2=[[-9,-9],[2.4,-9],[2.1,.7],[1.35,1.1],[1.1,1.9],[.35,2.25],[-9,2.5]];
  for (const [y0,y1,x,poly,col] of [[-3.18,-.36,.34,stub,SAGE],[-.08,2.6,-.12,stub2,CREAM]]) {
    const left=(u,v)=>within(poly,u,v)+part(u*1.6+y0,v*1.6)*.35,door=(u,v)=>y0<-1 && Math.abs(u-1.35)<.42 && v<y0+2.05;
    leaf({from:.28,to:3.6,low:y0,high:y1,size:[.3,.2,.09],place:(u,v,d)=>[x+d,v,Z0+u],axes:[[0,0,1],[0,1,0],[-1,0,0]],left,hole:door,into:matter,tint:(u,v)=>{const k=.8+.14*part(u*2,v*2)-.2*clamp(1-(v-y0)/.4,0,1);return col.map(c=>c*k);},loose:.7});
    if (y0<-1) {for (const s of [-1,1]) matter.box([x+.045,y0+1.02,Z0+1.35+s*.44],AXES,[.07,1.02,.03],PAINT.map(c=>c*.8));matter.box([x+.045,y0+2.07,Z0+1.35],AXES,[.07,.03,.47],PAINT.map(c=>c*.8));}
  }
  // A radiator under the window, its pipe, skirting, a lamp's cord.
  for (let k=0;k<13;k++) matter.box([-1.75+k*.075,-2.72,-2.12],AXES,[.03,.29,.055],WHITE.map(c=>c*(k%2?.95:.86)));
  for (const v of [-2.96,-2.48]) matter.sweep([[-1.82,v,-2.12],[-.4,v,-2.12],[-.32,v+.02,-2.08],[-.3,v+(v<-2.7?-.25:.6),-1.9]],round_(.014,6),WHITE.map(c=>c*.8));
  matter.sweep([[-1.6,-.36,-.4],[-1.6,-.62,-.4],[-1.52,-.86,-.36],[-1.36,-1.02,-.3]],round_(.007,5),rgb(30,28,26));matter.box([-1.32,-1.06,-.29],turned(AXES,.6),[.08,.05,.08],WHITE);
  // Two steel beams under the middle floor, one of them bent down where the rest of it was torn away; timbers above.
  const I=[[-.075,-.12],[.075,-.12],[.075,-.105],[.007,-.1],[.007,.1],[.075,.105],[.075,.12],[-.075,.12],[-.075,.105],[-.007,.1],[-.007,-.1],[-.075,-.105]];
  matter.sweep([[-3.2,-.47,-1.35],[1.1,-.47,-1.35],[1.9,-.5,-1.34],[2.5,-.66,-1.3],[2.95,-1.0,-1.22],[3.2,-1.42,-1.1]],I,STEEL);
  matter.sweep([[-3.2,-.47,.25],[.6,-.47,.25],[1.3,-.45,.27],[1.95,-.33,.4],[2.4,-.12,.62]],I,STEEL.map(c=>c*1.15));
  for (const [z,l,a] of [[-1.7,3.3,.02],[-1.05,2.5,-.05],[-.35,2.0,.09]]) matter.box([X0+.3+l/2,2.55,z],turned(AXES,a),[l/2,.1,.045],WOOD.map(c=>c*.62));
  // The rainpipe at the corner, wrenched off its hooks at the top.
  matter.sweep([[-3.3,-3.3,-2.6],[-3.3,-1,-2.6],[-3.3,1.2,-2.6],[-3.26,2.0,-2.64],[-3.05,2.7,-2.86],[-2.7,3.15,-3.2]],round_(.05,10),rgb(70,74,74));
  // What lies on the floors: bricks by themselves and in lumps, mortar, splinters.
  for (let k=0;k<150;k++) {
    const n=k%5<3?0:1,[y,,poly]=outlines[n],x=r(-3,2.4),z=n || R()<.6?r(-2.1,-.9):r(-2.1,1.3);
    if (within(poly,x,z)<.15) continue;
    const kind=R(),up=y+.03+R()*R()*.22,skin=()=>{const i=Math.floor(R()*TILE[0]),j=Math.floor(R()*8)*2,a=(i+.06)/TILE[0],b=(j+.14)/TILE[1];return [a,b,a+.88/TILE[0],b,a+.88/TILE[0],b+.72/TILE[1],a,b+.72/TILE[1]];};
    if (kind<.62) brick.box([x,up+.04,z],turned(AXES,r(0,3)),[.107*(R()<.4?.5:1),.0325,.051],[1,1,1].map(c=>c*r(.7,1.05)),skin,.9);
    else if (kind<.85) {const b=r(.03,.13);stone.box([x,up+b*.4,z],turned(AXES,r(0,3)),[b,b*r(.4,.8),b*r(.6,1)],rgb(158,152,142).map(c=>c*r(.7,1)),onStone(.6));}
    else matter.box([x,up+.05,z],turned(AXES,r(0,.8)),[r(.15,.6),.012,.03],WOOD.map(c=>c*r(.6,1)));
  }
  return {brick:brick.done(),stone:stone.done(),matter:matter.done()};
}

/** The picture of the wall, eight bricks by sixteen rows, and how deep it is: brick by brick, each of its own fire. */
export function courses(size=1024) {
  const R=rng(77),W=size/TILE[0],H=size/TILE[1],px=size/1.8,color=new Uint8ClampedArray(size*size*4),height=new Uint8ClampedArray(size*size*4),soft=noise(5),fine=noise(9);
  const bricks=Array.from({length:TILE[0]*TILE[1]},()=>{const k=R(),base=k<.1?[92,70,64]:k<.26?[166,120,96]:k<.4?[126,84,72]:[146,97,80],m=.86+.26*R();return {c:base.map(v=>v*m),edge:[R(),R(),R(),R()].map(v=>.6+v*1.5),chip:R()<.34?[Math.round(R()),Math.round(R()),.1+.2*R()]:null,h:.9+.1*R()};});
  const joint=.0055*px,jointY=.0055*size/1.2;
  for (let y=0;y<size;y++) {
    const row=Math.floor(y/H),fy=y-row*H;
    for (let x=0;x<size;x++) {
      const sx=(x+(row%2?W/2:0))%size,i=Math.floor(sx/W),fx=sx-i*W,b=bricks[row*TILE[0]+i],o=(y*size+x)*4;
      // Wraps at the edges of the picture: the noise is read on a ring.
      const n=fine(x/size*40%40,y/size*40%40),s=soft(Math.cos(x/size*6.283)*1.6+3,Math.sin(x/size*6.283)*1.6+Math.sin(y/size*6.283)*1.3),grit=R();
      let in_=Math.min(fx-joint*b.edge[0],W-fx-joint*b.edge[1],(fy-jointY*b.edge[2])*1.0,(H-fy-jointY*b.edge[3])*1.0)+n*2.2;
      if (b.chip) in_=Math.min(in_,Math.hypot(fx/W-b.chip[0],(fy/H-b.chip[1])*.33)*W-b.chip[2]*W*.5+n*2);
      const k=clamp(in_/2.6+.5,0,1),m=(.86+.2*n+.16*grit)*(1+.13*s),q=.84+.2*n+.22*grit;
      const face=grit>.965?1.22:grit<.03?.6:1;
      for (let c=0;c<3;c++) color[o+c]=lerp([146,137,122][c]*q,b.c[c]*m*face,k);
      color[o+3]=255;
      const h=lerp(70+40*n+40*grit,(196+26*n+22*grit)*b.h*(face<1?.8:1),k);height[o]=height[o+1]=height[o+2]=h;height[o+3]=255;
    }
  }
  return {color,height,size};
}

/** Cast concrete, two metres of it: blotches, pores, stones where it broke; it goes on without a seam. */
export function cast(size=512) {
  const R=rng(31),color=new Uint8ClampedArray(size*size*4),height=new Uint8ClampedArray(size*size*4),h=new Float32Array(size*size),tone=new Float32Array(size*size);
  for (const [cells,k] of [[4,.5],[11,.3],[37,.24],[90,.2]]) {
    const g=Float32Array.from({length:cells*cells},()=>R()*2-1);
    for (let y=0;y<size;y++) for (let x=0;x<size;x++) {const u=x/size*cells,v=y/size*cells,i=Math.floor(u),j=Math.floor(v),a=smooth(u-i),b=smooth(v-j),i1=(i+1)%cells,j1=(j+1)%cells;tone[y*size+x]+=k*lerp(lerp(g[j*cells+i],g[j*cells+i1],a),lerp(g[j1*cells+i],g[j1*cells+i1],a),b);}
  }
  for (let n=0;n<900;n++) {
    const x=R()*size,y=R()*size,r=.8+R()*R()*6,d=R()<.5?-.5:.35;
    for (let j=-8;j<9;j++) for (let i=-8;i<9;i++) if (i*i+j*j<r*r) h[((Math.floor(y+j)+size)%size)*size+(Math.floor(x+i)+size)%size]=d*(1-(i*i+j*j)/(r*r));
  }
  for (let i=0;i<h.length;i++) {
    const grit=R()*.16,k=.8+.26*tone[i]+grit*.8+.3*h[i],o=i*4;
    color[o]=232*k;color[o+1]=228*k;color[o+2]=220*k;color[o+3]=255;height[o]=height[o+1]=height[o+2]=128+70*tone[i]+90*h[i]+120*grit;height[o+3]=255;
  }
  return {color,height,size};
}
