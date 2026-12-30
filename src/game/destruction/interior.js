// What is behind a wall, made the first time a building is broken open: the back of its own shell (so a hole follows any
// shape and never shows the sky through the far side), floors, ceilings, partitions with doorways, a core, columns, and a
// few plain things in the rooms. Loose triangles of flat colour with a tag: the thing they belong to, and how thick they
// are where they are broken. Pure.
import earcut from 'earcut';
import {inRing} from '../../world/destruction.js';
import {at,frameOf} from './cells.js';
import {hashPoint,rng} from '../../core/rng.js';

export const THICK={wood:.15,brick:.27,concrete:.24,metal:.1,glass:.12,tank:.03};
// What shows at a broken edge: outer part, the middle (insulation, block), inner face.
export const EDGE={
  wood:[[.42,.33,.22],[.52,.33,.33],[.5,.48,.44]],brick:[[.31,.13,.09],[.4,.36,.31],[.46,.44,.4]],concrete:[[.36,.35,.33],[.3,.29,.27],[.4,.39,.37]],
  metal:[[.33,.34,.35],[.5,.42,.2],[.45,.45,.43]],glass:[[.25,.26,.27],[.4,.36,.22],[.4,.39,.37]],tank:[[.3,.22,.17],[.24,.15,.1],[.2,.12,.08]],
};
const WARE=/bigbox|warehouse|barn|shed|garage|metal|industrial|hangar|strip-garage|parking|silo|tank|storage/;
const LAYOUT=[{name:'position',size:3,type:Float32Array,normalized:false},{name:'normal',size:3,type:Int8Array,normalized:true},{name:'color',size:3,type:Uint8Array,normalized:true},{name:'aTag',size:2,type:Float32Array,normalized:false}];
export const INNER={material:'ruin',layout:LAYOUT,stride:11};

/** A growing list of flat coloured triangles with tags. */
export function sheet() {
  const D=[];
  const tri=(a,b,c,col,group=0,rim=0)=>{
    const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
    let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
    const l=Math.hypot(nx,ny,nz);
    if (l<1e-8) return;
    nx=nx/l*127;ny=ny/l*127;nz=nz/l*127;
    for (const p of [a,b,c]) D.push(p[0],p[1],p[2],nx,ny,nz,col[0]*255,col[1]*255,col[2]*255,group,rim);
  };
  const quad=(a,b,c,d,col,group=0,rim=0)=>{tri(a,b,c,col,group,rim);tri(a,c,d,col,group,rim);};
  return {tri,quad,
    /** Turned box: middle, three axes, half sizes. */
    box(m,u,v,n,hu,hv,hn,col,group=0) {
      const at=(a,b,c)=>[0,1,2].map(i=>m[i]+u[i]*hu*a+v[i]*hv*b+n[i]*hn*c),dim=col.map(x=>x*.8);
      quad(at(-1,-1,1),at(1,-1,1),at(1,1,1),at(-1,1,1),col,group);quad(at(1,-1,-1),at(-1,-1,-1),at(-1,1,-1),at(1,1,-1),dim,group);
      quad(at(-1,1,1),at(1,1,1),at(1,1,-1),at(-1,1,-1),col,group);quad(at(-1,-1,-1),at(1,-1,-1),at(1,-1,1),at(-1,-1,1),dim,group);
      quad(at(1,-1,1),at(1,-1,-1),at(1,1,-1),at(1,1,1),dim,group);quad(at(-1,-1,-1),at(-1,-1,1),at(-1,1,1),at(-1,1,-1),dim,group);
    },
    get count() {return D.length/11;},
    piece:()=>({...INNER,data:Float32Array.from(D),count:D.length/11}),
  };
}

/** Where a line of the grid's frame lies inside rings: [[t0,t1]...]. p+d*t. */
function spans(rings,px,pz,dx,dz) {
  const out=[];
  for (const ring of rings) {
    const t=[];
    for (let i=0,j=ring.length-1;i<ring.length;j=i++) {
      const a=ring[j],b=ring[i],ux=b[0]-a[0],uz=b[1]-a[1],den=dx*uz-dz*ux;
      if (Math.abs(den)<1e-9) continue;
      const wx=a[0]-px,wz=a[1]-pz,s=(wx*dz-wz*dx)/den,q=(wx*uz-wz*ux)/den;
      if (s>=0 && s<1) t.push(q);
    }
    t.sort((a,b)=>a-b);
    for (let k=0;k+1<t.length;k+=2) if (t[k+1]-t[k]>.6) out.push([t[k],t[k+1]]);
  }
  return out;
}
/** A ring drawn in by d. */
function inset(ring,d) {
  const n=ring.length;
  let turn=0;
  for (let i=0,j=n-1;i<n;j=i++) turn+=ring[j][0]*ring[i][1]-ring[i][0]*ring[j][1];
  const s=turn>0?1:-1;
  return ring.map((p,i)=>{
    const a=ring[(i+n-1)%n],b=ring[(i+1)%n],u=[p[0]-a[0],p[1]-a[1]],v=[b[0]-p[0],b[1]-p[1]],lu=Math.hypot(...u) || 1,lv=Math.hypot(...v) || 1,m=[-u[1]/lu*s,u[0]/lu*s],o=[-v[1]/lv*s,v[0]/lv*s],k=1+m[0]*o[0]+m[1]*o[1],q=k>.3?d/k:d;
    return [p[0]+(m[0]+o[0])*q,p[1]+(m[1]+o[1])*q];
  });
}
export const isTank=b=>/water_tower|silo|storage_tank|tank|digester/.test(b.kind ?? '');

/**
 * b: the building; S: its bays (cells.js) or null for tanks; shell: loose pieces of its outside (position first);
 * ground: height of the land inside. A generator: yields now and then, returns a sheet.
 */
export function* interiorOf(b,S,shell,ground) {
  const out=sheet(),seed=hashPoint(b.x,b.z,5),R=rng(seed),tank=isTank(b),matter=tank?'tank':b.material,th=THICK[matter] ?? .2,pick=list=>list[R()*list.length|0];
  const ware=WARE.test(b.kind ?? '') || b.material==='metal' || b.floors===1 && b.area>900,bodies=b.colliders.filter(c=>(c.kind ?? 'building')==='building'),drums=bodies.filter(c=>c.type==='cylinder'),rings=bodies.filter(c=>c.ring);
  // Unlit rooms: the sky's light hardly reaches in.
  const dim=(c,k)=>c.map(v=>v*k);
  const wallTone=tank?[.16,.1,.07]:ware?pick([[.4,.4,.38],[.46,.45,.42],[.34,.35,.36]]):pick([[.62,.58,.5],[.56,.57,.55],[.6,.55,.44],[.5,.54,.56],[.66,.64,.6]]);
  const inside=(x,y,z)=>rings.some(c=>inRing(c.ring,x,z)) || drums.some(c=>Math.hypot(x-c.x,z-c.z)<c.r+.1 && (!tank || y>c.y0-6 && y<c.y1+6));
  let n=0;
  for (const p of shell) {
    const S0=p.stride,D=p.data,trim=/Trim/.test(p.material);
    for (let t=0;t<p.count;t+=3) {
      if (++n%700===0) yield;
      const a=[],o=t*S0;
      for (let k=0;k<3;k++) a.push([D[o+k*S0],D[o+k*S0+1],D[o+k*S0+2]]);
      const ux=a[1][0]-a[0][0],uy=a[1][1]-a[0][1],uz=a[1][2]-a[0][2],vx=a[2][0]-a[0][0],vy=a[2][1]-a[0][1],vz=a[2][2]-a[0][2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,l=Math.hypot(nx,ny,nz);
      if (l<(trim?.24:.06)) continue;
      const N=[nx/l,ny/l,nz/l],mx=(a[0][0]+a[1][0]+a[2][0])/3,my=(a[0][1]+a[1][1]+a[2][1])/3,mz=(a[0][2]+a[1][2]+a[2][2])/3,in2=th+.3;
      // Only what has a room behind it: not a parapet's inner face, a canopy, a rail.
      if (!inside(mx-N[0]*in2,my-N[1]*in2,mz-N[2]*in2) || Math.abs(N[1])<.5 && inside(mx+N[0]*.25,my+N[1]*.25,mz+N[2]*.25) && rings.some(c=>inRing(c.ring,mx+N[0]*.6,mz+N[2]*.6) && c.y1>my+.4 && c.y0<my)) continue;
      if (N[1]<-.6 && !tank) continue;
      const roof=N[1]>.3,tone=tank?dim(wallTone,.5+.2*R()):roof && b.material!=='concrete'?dim(ware?[.4,.4,.39]:[.36,.27,.17],.42):dim(wallTone,.5),q=a.map(v=>[v[0]-N[0]*th,v[1]-N[1]*th,v[2]-N[2]*th]);
      out.tri(q[0],q[2],q[1],tone,0,0);
    }
  }
  if (tank || !S) return out;
  // How high the building's own shell stands over a point. Nothing inside may stand above it: a wing of one storey beside two has no
  // second floor, no attic floor and no furniture up there (they stood out of its roof once the house was broken open).
  let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;
  for (const p of shell) for (let t=0;t<p.count;t++) {const x=p.data[t*p.stride],z=p.data[t*p.stride+2];if (x<x0) x0=x;if (x>x1) x1=x;if (z<z0) z0=z;if (z>z1) z1=z;}
  const cell=Math.max(.5,Math.sqrt((x1-x0)*(z1-z0)/16000)),gw=Math.max(1,Math.ceil((x1-x0)/cell)+1),gh=Math.max(1,Math.ceil((z1-z0)/cell)+1),cover=new Float32Array(gw*gh).fill(-Infinity);
  for (const p of shell) {
    const S0=p.stride,D=p.data;
    for (let t=0;t<p.count;t+=3) {
      if (++n%700===0) yield;
      const o=t*S0,ax=D[o],ay=D[o+1],az=D[o+2],bx=D[o+S0],by=D[o+S0+1],bz=D[o+S0+2],cx=D[o+2*S0],cy=D[o+2*S0+1],cz=D[o+2*S0+2];
      const den=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz);
      if (Math.abs(den)<.02) continue; // walls
      for (let j=Math.max(0,Math.floor((Math.min(az,bz,cz)-z0)/cell));j<=Math.min(gh-1,Math.ceil((Math.max(az,bz,cz)-z0)/cell));j++)
        for (let i=Math.max(0,Math.floor((Math.min(ax,bx,cx)-x0)/cell));i<=Math.min(gw-1,Math.ceil((Math.max(ax,bx,cx)-x0)/cell));i++) {
          const x=x0+i*cell,z=z0+j*cell,l1=((bz-cz)*(x-cx)+(cx-bx)*(z-cz))/den,l2=((cz-az)*(x-cx)+(ax-cx)*(z-cz))/den,l3=1-l1-l2;
          if (l1<-.02 || l2<-.02 || l3<-.02) continue;
          const y=l1*ay+l2*by+l3*cy,q=j*gw+i;
          if (y>cover[q]) cover[q]=y;
        }
    }
  }
  // Where the shell does not say (no roof among its pieces), there is no limit.
  const roofAt=(x,z)=>{const i=Math.round((x-x0)/cell),j=Math.round((z-z0)/cell);if (i<0 || j<0 || i>=gw || j>=gh) return Infinity;const v=cover[j*gw+i];return v===-Infinity?Infinity:v;};
  /** A triangle of floor at y [x,z]x3, kept where the roof stands above it: split along where it does not. */
  const under=(a,b,c,y,emit,depth=0)=>{
    const ok=p=>roofAt(p[0],p[1])>y+.15,m=[(a[0]+b[0]+c[0])/3,(a[1]+b[1]+c[1])/3],ka=ok(a),kb=ok(b),kc=ok(c),km=ok(m);
    if (ka && kb && kc && km) {emit(a,b,c);return;}
    const big=Math.max(Math.hypot(b[0]-a[0],b[1]-a[1]),Math.hypot(c[0]-b[0],c[1]-b[1]),Math.hypot(a[0]-c[0],a[1]-c[1]));
    if (depth>=6 || big<cell*1.2) {if (km) emit(a,b,c);return;}
    const ab=[(a[0]+b[0])/2,(a[1]+b[1])/2],bc=[(b[0]+c[0])/2,(b[1]+c[1])/2],ca=[(c[0]+a[0])/2,(c[1]+a[1])/2];
    under(a,ab,ca,y,emit,depth+1);under(ab,b,bc,y,emit,depth+1);under(ca,bc,c,y,emit,depth+1);under(ab,bc,ca,y,emit,depth+1);
  };
  // --- storeys ------------------------------------------------------------------------
  const F=frameOf(b.ring),slab=b.material==='wood'?.28:b.material==='metal'?.2:.32,U=[S.ux,0,S.uz],V=[-S.uz,0,S.ux],Y=[0,1,0],ringsAt=y=>rings.filter(c=>c.y0<y-.2 && c.y1>y-.25).map(c=>c.ring);
  const drumsAt=y=>drums.filter(c=>c.y0<y-.2 && c.y1>y-.25).map(c=>Array.from({length:16},(_,k)=>[c.x+Math.cos(k/16*6.283)*c.r,c.z+Math.sin(k/16*6.283)*c.r]));
  const levels=[];
  for (let k=0;k<=S.nk;k++) levels.push(k===0?Math.min(ground+.04,b.base+1.4):b.base+k*S.h-.06);
  const pitched=b.roof>0 && shell.some(p=>/Roof/.test(p.material)) && b.material!=='concrete' && b.height<14;
  let item=0;
  for (let k=0;k<levels.length;k++) {
    if (k===levels.length-1 && !pitched && k>0) continue; // the roof itself is the last
    const y=levels[k],list=[...ringsAt(Math.max(y,b.base+.3)),...drumsAt(Math.max(y,b.base+.3))];
    const floorTone=k===levels.length-1?[.42,.33,.22]:ware?[.36,.36,.35]:b.material==='wood'?pick([[.4,.27,.16],[.46,.42,.36],[.34,.33,.31],[.42,.3,.2]]):pick([[.35,.34,.33],[.28,.3,.33],[.4,.37,.33]]);
    const ceiling=[.56,.55,.53];
    for (const ring0 of list) {
      const ring=inset(ring0,th*.8),flat=ring.flat(),ix=earcut(flat,null,2),P=(q,h)=>[flat[q*2],h,flat[q*2+1]];
      for (let t=0;t<ix.length;t+=3) {
        let [p,q,r]=[ix[t],ix[t+1],ix[t+2]];
        const A=P(p,y),B=P(q,y),C=P(r,y);
        // Upward: the face looks up.
        if ((B[2]-A[2])*(C[0]-A[0])-(B[0]-A[0])*(C[2]-A[2])<0) [q,r]=[r,q];
        const xz=i=>[flat[i*2],flat[i*2+1]];
        under(xz(p),xz(q),xz(r),y,(a,c,e)=>{
          out.tri([a[0],y,a[1]],[c[0],y,c[1]],[e[0],y,e[1]],dim(floorTone,.5),0,k?slab:0);
          if (k) out.tri([a[0],y-slab,a[1]],[e[0],y-slab,e[1]],[c[0],y-slab,c[1]],dim(ceiling,.5),0,0);
        });
      }
      yield;
    }
    if (k===levels.length-1) continue;
    const top=(k===S.nk-1 && !pitched?b.roof-.15:levels[k+1]-slab)-.02,low=y,H=top-low;
    if (H<1.7) continue;
    const all=[...ringsAt(y+H*.6),...drumsAt(y+H*.6)];
    if (!ware) for (const axis of [0,1]) { // rooms
      const n=axis?S.nv:S.nu,d=axis?S.dv:S.du,step=Math.max(1,Math.round((b.floors>10?9:3.4)/d));
      for (let i=step;i<n;i+=step) {
        const off=(R()-.5)*d*.3,[px,pz]=axis?at(S,0,i+off/d):at(S,i+off/d,0),dx=axis?S.ux:-S.uz,dz=axis?S.uz:S.ux;
        for (const [t0,t1] of spans(all,px,pz,dx,dz)) {
          if (R()<(b.floors>6?.35:.16)) continue;
          let s=t0+th;
          const end=t1-th,tone=dim(R()<.75?wallTone:pick([[.5,.4,.36],[.36,.44,.46],[.55,.5,.36],[.45,.46,.4]]),.5),w=.055,nx=-dz*w,nz=dx*w;
          const p=(t,h,o)=>[px+dx*t+nx*o,h,pz+dz*t+nz*o];
          // A metre at a time, each no higher than the roof over it.
          const face=(a0,e0,h0,top1)=>{
            for (let a=a0;e0-a>=.08;) {
              const e=Math.min(e0,a+1),h1=Math.min(top1,roofAt(px+dx*a,pz+dz*a)-.08,roofAt(px+dx*e,pz+dz*e)-.08);
              if (h1-h0>.3) {out.quad(p(a,h0,1),p(e,h0,1),p(e,h1,1),p(a,h1,1),tone,0,.1);out.quad(p(e,h0,-1),p(a,h0,-1),p(a,h1,-1),p(e,h1,-1),dim(tone,.92),0,.1);}
              a=e;
            }
          };
          while (s<end) {
            const run=Math.min(end-s,1.6+R()*2.6),door=Math.min(.9,end-s-run),head=Math.min(top,low+2.08);
            face(s,s+run,low,top);
            s+=run;
            if (door>.5) {face(s,s+door,head,top);s+=door;} else if (end-s<.6) {face(s,end,low,top);s=end;}
          }
        }
      }
      yield;
    } else if (b.area>260 && b.material!=='wood') { // columns and joists of a wide roof
      const nx=Math.max(1,Math.round((F.box[2]-F.box[0])/9)),nz=Math.max(1,Math.round((F.box[3]-F.box[1])/9)),P=(i,j)=>{const u=F.box[0]+(F.box[2]-F.box[0])*i/nx,v=F.box[1]+(F.box[3]-F.box[1])*j/nz;return [u*S.ux-v*S.uz,u*S.uz+v*S.ux];},iron=[.2,.19,.18];
      for (let i=1;i<nx;i++) for (let j=1;j<nz;j++) {const [x,z]=P(i,j);if (all.some(r=>inRing(r,x,z))) out.box([x,(low+top)/2,z],U,Y,V,.12,H/2,.12,iron,++item);}
      for (let j=1;j<nz*2;j++) {
        const [px,pz]=P(0,j/2);
        for (const [t0,t1] of spans(all,px,pz,S.ux,S.uz)) for (let t=t0+.3;t<t1-.3;t+=9) {const e=Math.min(t1-.3,t+9),m=(t+e)/2;out.box([px+S.ux*m,top-.3,pz+S.uz*m],U,Y,V,(e-t)/2,.22,.05,dim(iron,.9),++item);}
        yield;
      }
    }
    // Plain things in the rooms, so that a broken wall shows somebody's place and not a box.
    const many=Math.min(b.floors>8?10:26,Math.round(b.area/(ware?26:11)));
    for (let q=0;q<many;q++) {
      const i=R()*S.nu,j=R()*S.nv,[x,z]=at(S,i,j);
      if (!all.some(r=>inRing(r,x,z)) || Math.min(roofAt(x,z),roofAt(x-1,z-1),roofAt(x+1,z-1),roofAt(x-1,z+1),roofAt(x+1,z+1))<low+2) continue;
      const turn=R()<.5,A=turn?U:V,B=turn?V:U,g=++item,put=(dx,y0,dz,hx,hy,hz,c)=>out.box([x+A[0]*dx+B[0]*dz,low+y0+hy,z+A[2]*dx+B[2]*dz],A,Y,B,hx,hy,hz,dim(c,.55),g);
      const r=R();
      if (ware) {
        const tone=pick([[.5,.36,.2],[.4,.2,.14],[.2,.28,.36],[.45,.44,.4],[.5,.4,.12]]);
        if (r<.6 && b.area>400) {for (let s=0;s<4;s++) put(0,s*.55,0,1.8,.02,.45,[.3,.3,.3]);for (const e of [-1.8,1.8]) put(e,0,0,.03,1.1,.45,[.25,.3,.4]);for (let s=0;s<7;s++) put(-1.5+s*.5,(s%4)*.55+.02,0,.2,.14+R()*.1,.35,pick([tone,[.5,.5,.48],[.3,.4,.3]]));}
        else {put(0,0,0,.4+R()*.4,.3+R()*.4,.4+R()*.3,tone);if (R()<.4) put(.1,.9,0,.3,.25,.3,dim(tone,.9));}
      } else if (b.material==='wood' || b.floors<=3 && b.area<400) {
        const cloth=pick([[.35,.28,.24],[.26,.3,.36],[.4,.38,.34],[.3,.2,.18],[.32,.36,.28]]);
        if (r<.28) {put(0,0,0,.95,.22,.42,cloth);put(0,.4,-.36,.95,.22,.1,cloth);put(.9,.4,0,.1,.12,.42,cloth);put(-.9,.4,0,.1,.12,.42,cloth);}
        else if (r<.5) {put(0,0,0,1,.14,.75,[.36,.25,.15]);put(0,.28,0,.98,.12,.72,[.6,.58,.55]);put(-.75,.5,0,.2,.07,.6,[.62,.62,.62]);put(-1.02,0,0,.04,.5,.78,[.32,.2,.12]);}
        else if (r<.68) {put(0,.7,0,.75,.025,.45,[.4,.28,.17]);for (const a of [-.68,.68]) for (const c of [-.38,.38]) put(a,0,c,.03,.35,.03,[.34,.24,.15]);for (const c of [-.75,.75]) {put(0,.42,c,.2,.02,.2,[.36,.25,.16]);put(0,.45,c*1.25,.2,.22,.02,[.36,.25,.16]);}}
        else if (r<.86) put(0,0,0,.5,.9+R()*.2,.28,pick([[.36,.24,.14],[.6,.58,.54],[.3,.2,.13]]));
        else {put(0,0,0,.9,.45,.3,[.55,.53,.5]);put(0,.9,0,.92,.02,.32,[.25,.24,.23]);}
      } else {
        if (r<.55) {put(0,.7,0,.75,.02,.38,[.5,.45,.38]);for (const a of [-.7,.7]) put(a,0,0,.02,.35,.36,[.3,.3,.3]);put(0,.74,-.15,.28,.19,.02,[.03,.03,.035]);put(0,0,.7,.25,.45,.25,[.08,.08,.09]);}
        else if (r<.8) put(0,0,0,.45,.66,.25,[.4,.4,.4]);
        else put(0,0,0,1.2,.7,.05,[.36,.4,.42]);
      }
    }
    yield;
  }
  if (b.floors>=6) { // lifts and stairs
    const u=(F.box[0]+F.box[2])/2,v=(F.box[1]+F.box[3])/2,hu=Math.min(6,(F.box[2]-F.box[0])*.16),hv=Math.min(4.5,(F.box[3]-F.box[1])*.16),P=(a,c,y)=>[(u+a)*S.ux-(v+c)*S.uz,y,(u+a)*S.uz+(v+c)*S.ux],tone=[.2,.195,.19];
    // Only in a middle that is built: the middle of a stadium is its field, that of a block round a court its court.
    if (![[0,0],[-hu,-hv],[hu,-hv],[hu,hv],[-hu,hv]].every(([a,c])=>inside(...P(a,c,b.base+1)))) return out;
    for (let k=0;k<S.nk;k++) {
      // Bare walls with the edge of a floor and a way in at every storey: where everything round it has gone it stands there to be looked at.
      const shade=.86+R()*.26;
      for (const [a0,c0,a1,c1] of [[-hu,-hv,hu,-hv],[hu,-hv,hu,hv],[hu,hv,-hu,hv],[-hu,hv,-hu,-hv]]) {
        const y=levels[k],len=Math.hypot(a1-a0,c1-c0),ea=(a1-a0)/len,ec=(c1-c0)/len,face=(s0,s1,h0,h1,d,col,thick=0)=>{const q=(s,h)=>P(a0+ea*s+ec*d,c0+ec*s-ea*d,h);out.quad(q(s0,h0),q(s0,h1),q(s1,h1),q(s1,h0),col,0,thick);};
        face(0,len,y,y+S.h,0,tone.map(v=>v*shade*(ea?1:.86)),.25);
        if (k) face(-.1,len+.1,y-slab,y,.1,[.3,.29,.27]);
        const doors=len>7?2:1,room=len/doors,wide=Math.min(ea?1.3:.95,room*.5);
        if (S.h>2.5) for (let q=0;q<doors;q++) {const m=room*(q+.5);face(m-wide/2,m+wide/2,y+.02,y+2.15,.03,[.035,.035,.04]);}
      }
    }
  }
  return out;
}

/** Marks a broken edge (aTag): it goes with what it is the edge of. */
export const EDGED=-1;
/** Broken edges: the wall's own layers between its faces, and what it was built on sticking out. rims: from carve(). */
export function rimsOf(rims,matter,random,{tank=false,room=1}={}) {
  const out=sheet(),key=tank?'tank':matter,[a,m,c]=EDGE[key] ?? EDGE.concrete,th=THICK[key] ?? .2;
  let stubs=0;
  for (const e of rims) {
    const len=Math.hypot(e[3]-e[0],e[4]-e[1],e[5]-e[2]);
    if (len<.015) continue;
    const t=e.room?e[9]:th,N=[e[6],e[7],e[8]];
    if (!(t>.005)) continue;
    const P=[e[0],e[1],e[2]],Q=[e[3],e[4],e[5]],k=.72+random()*.5,off=(p,d)=>[p[0]-N[0]*d,p[1]-N[1]*d,p[2]-N[2]*d],cols=e.room?[[.3,.23,.15],[.34,.27,.18],[.42,.4,.37]]:[a,m,c],ja=.85+random()*.3,jb=.85+random()*.3;
    const cut=[0,.3,.74,1];
    for (let s=0;s<3;s++) {
      const d0=cut[s]*t,d1=cut[s+1]*t,tone=cols[s].map(v=>v*k*(e.room?.6:.8)),A=off(P,d0),B=off(Q,d0),C=off(Q,d1*(s===2?1:jb)),D=off(P,d1*(s===2?1:ja));
      if (e.room && s!==1) continue; // a floor or a partition: its middle shows enough
      out.quad(A,B,C,D,tone,EDGED,0);
    }
    // Into the hole: across the edge, in the wall's plane.
    if (stubs>40*room || tank) continue;
    const E=[(Q[0]-P[0])/len,(Q[1]-P[1])/len,(Q[2]-P[2])/len],I=[N[1]*E[2]-N[2]*E[1],N[2]*E[0]-N[0]*E[2],N[0]*E[1]-N[1]*E[0]],at=random(),mid=[0,1,2].map(i=>P[i]+(Q[i]-P[i])*at-N[i]*t*.5),sign=random()<.5?1:-1;
    const stub=(dir,l,w,h,col)=>{stubs++;const side=[N[1]*dir[2]-N[2]*dir[1],N[2]*dir[0]-N[0]*dir[2],N[0]*dir[1]-N[1]*dir[0]];out.box(mid.map((q,i)=>q+dir[i]*l*.6),dir,side,N,l,w,h,col.map(v=>v*(.6+random()*.4)),EDGED);};
    if (matter==='wood' && Math.abs(N[1])<.6 && Math.abs(E[1])<.75 && random()<len*1.6) stub([I[0]*.05,(I[1]>0?1:-1)*sign,I[2]*.05],.1+random()*.3,.02,.045,[.47,.35,.21]);
    else if (matter==='wood' && e.room && random()<len*.9) stub(I.map(v=>v*sign),.1+random()*.35,.02,.09,[.42,.31,.19]);
    else if ((matter==='concrete' || matter==='glass') && random()<len*1.1) stub(I.map((v,i)=>(v*sign+N[i]*(random()-.5)*.7+E[i]*(random()-.5)*.6)),.12+random()*.4,.011,.011,[.22,.12,.08]);
    else if (matter==='metal' && random()<len*.35) stub(I.map((v,i)=>v*sign+N[i]*(random()-.3)*.8),.12+random()*.25,.1+random()*.1,.006,[.34,.34,.34]);
  }
  return out;
}
