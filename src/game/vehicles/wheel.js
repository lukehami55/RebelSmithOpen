// A wheel, axle along x, outer face toward +x, centred on the hub. Pure; no three.
import {Shell,M} from './shell.js';

// Rim face layouts: spokes, spoke half-width at hub and rim (fractions of pi/spokes).
const STYLES={five:[5,.36,.3],six:[6,.4,.34],multi:[10,.34,.3],steel:[8,.62,.7],cap:[7,.5,.62],split:[10,.2,.19]};
// cap: a plastic cover over a steel wheel, dull silver; split: thin spokes in pairs over a black well.
const FACE={cast:[.52,.53,.55,0,.32,.78],cap:[.33,.335,.345,0,.42,.5],split:[.42,.43,.44,0,.24,.85]};

/** deep: how many times the width it reaches inward (twins). */
export function buildWheel(spec,detail='near',deep=1) {
  const S=new Shell(),R=spec.radius,w=R*.31,rim=R*.67,wi=w*(deep*2-1);
  if (detail!=='near') { // coarse: a drum with a hub disc; low keeps only the outer face and the lower tread
    const least=detail==='least',low=detail==='low' || least,n=least?6:low?8:12,at=(x,k,r)=>[x,Math.sin((k+.5)/n*Math.PI*2)*r,Math.cos((k+.5)/n*Math.PI*2)*r],ring=(x,r)=>Array.from({length:n},(_,k)=>at(x,k,r));
    const mean=[.14,.145,.15,0,.45,.5];
    // Shared drum rings meet the sidewalls at the same radius. Blend the
    // shoulder into the tread instead of lighting each strip as a flat slab.
    const outer=ring(w,R*.985),inner=ring(-wi,R*.985);
    if (low) out(S,outer,M.rubber);
    if (!low || deep>1) out(S,inner,M.rubber,[-1,0,0]);
    const base=S.count;
    for (let k=0;k<n;k++) {
      const [,y,z]=outer[k],ny=y/(R*.985),nz=z/(R*.985);
      S.vertex(-wi,y,z,M.rubber,0,[0,ny,nz]);
      S.vertex(w,y,z,M.rubber,0,[.6,.8*ny,.8*nz]);
      if (!low) S.vertex(w*.96,rim*ny,rim*nz,M.rubber,0,[1,0,0]);
    }
    const stride=low?2:3;
    for (let k=least?2:0;k<n;k++) {
      const a=base+k*stride,b=base+(k+1)%n*stride;
      S.quad(a,a+1,b+1,b);
      if (!low) S.quad(a+1,a+2,b+2,b+1);
    }
    const face=FACE[spec.wheel] ?? FACE.cast,[spokes,hub,tip]=STYLES[spec.wheel] ?? STYLES.five,slim=(hub+tip)/2; // as slim as the near wheel's: broad ones look like the blades of a fan
    if (!low && spec.wheel!=='steel' && spec.wheel!=='freight') { // light spokes with dark between, by turns: as many triangles as the plain disc, and no grey plate where a wheel stood
      const x=w*.96,ink=[M.dark,face],mid=ink.map(c=>S.vertex(x,0,0,c,0,[1,0,0])),step=Math.PI/spokes;
      for (let k=0;k<spokes*2;k++) {
        const dark=k%2,wide=dark?1-slim:slim,a=(k-wide)*step,b=(k+wide)*step,c=ink[1-dark]; // each spoke where the near wheel has it
        S.tri(mid[1-dark],S.vertex(x,Math.sin(b)*rim,Math.cos(b)*rim,c,0,[1,0,0]),S.vertex(x,Math.sin(a)*rim,Math.cos(a)*rim,c,0,[1,0,0]));
      }
    } else out(S,ring(w*(low?1.02:.96),rim),mean);
    return S;
  }
  // Revolve the section from the inner bead across the tread and back into
  // the barrel. Axial/radial normals follow the section without a weld pass.
  const n=30,circle=Array.from({length:n},(_,k)=>[Math.sin(k/n*Math.PI*2),Math.cos(k/n*Math.PI*2)]);
  function lathe(profile) {
    for (let j=0;j<profile.length;j++) {
      const [x,r,nx,nr,m]=profile[j],l=Math.hypot(nx,nr),base=S.count;
      for (const [s,c] of circle) S.vertex(x*w,s*r,c*r,m,0,[nx/l,nr*s/l,nr*c/l]);
      if (j) for (let k=0;k<n;k++) {
        const a=base+k,b=base+(k+1)%n;
        S.quad(a-n,a,b,b-n);
      }
    }
  }
  const sidewall=[.024,.024,.025,0,.73,0];
  lathe([[-1,rim*1.02,-1,-.08,M.rubber],[-1.04,R*.86,-1,.13,M.rubber],
    [-.82,R*.985,-.28,1,M.rubber],[0,R,0,1,M.rubber],[.82,R*.985,.28,1,M.rubber],
    [1.04,R*.86,1,.14,sidewall],[.98,rim*1.06,1,-.23,sidewall],[.86,rim,.42,-1,M.under]]);
  // Bright machined lip, shaded inner barrel, dark disc behind the spokes.
  const [count,hubW,rimW]=STYLES[spec.wheel] ?? STYLES.five,steel=spec.wheel==='steel',metal=steel?[.3,.3,.31,0,.5,.5]:FACE[spec.wheel] ?? FACE.cast;
  lathe([[.86,rim,1,.12,steel?metal:M.chrome],[.82,rim*.93,.68,-.74,metal],[-.2,rim*.9,.05,-1,M.dark]]);
  disc(S,-w*.1,rim*.92,14,M.dark); // brake disc and well
  if (spec.wheel==='freight') {
    // Pressed disc with ten ventilation holes, a recessed well and lug ring.
    // The holes look through to the dark brake drum. Share the existing draw.
    const polar=(x,r,a)=>[x*w,rim*r*Math.sin(a),rim*r*Math.cos(a)];
    const face=[.29,.305,.32,0,.37,.71];
    disc(S,w*.54,rim*.52,20,face);
    disc(S,w*.59,rim*.25,12,M.dark);
    disc(S,w*.64,rim*.19,10,metal);
    for (let i=0;i<10;i++) {
      const d=Math.PI/10,a=2*d*i;
      const hull=[polar(.535,.51,a-d),polar(.535,.51,a+d),polar(.83,.96,a+d),polar(.83,.96,a-d)];
      const hole=[polar(.62,.61,a-.13),polar(.62,.61,a+.13),polar(.73,.8,a+.11),polar(.73,.8,a-.11)];
      for (let j=0;j<4;j++) {
        const k=(j+1)%4;
        out(S,[hull[j],hull[k],hole[k],hole[j]],face);
      }
      out(S,[polar(.58,.33,a-.14),polar(.58,.33,a+.14),polar(.62,.43,a+.11),polar(.62,.43,a-.11)],M.dark);
    }
    return S;
  }
  disc(S,w*.1,rim*.5,12,[.2,.2,.21,0,.4,.8]);
  // Spokes: each a blade with a flat, bright face, bevelled flanks and dark sides, dished from the hub and sweeping out to the lip.
  const step=Math.PI*2/count,flank=metal.map((v,k)=>k<3?v*.42:v),side=metal.map((v,k)=>k<3?v*.16:v),point=(r,a,x)=>[x*w,Math.sin(a)*r*rim,Math.cos(a)*r*rim];
  /** Along stations [radius (of the rim), angle, half width (metres of arc over the rim's radius), height (of w)]. */
  function blade(list) {
    for (let k=1;k<list.length;k++) {
      const P=list[k-1],Q=list[k],mid=(P[1]+Q[1])/2,up=[1,0,0],on=(q,t,x)=>point(q[0],q[1]+t*q[2]/q[0],q[3]+x);
      out(S,[on(P,-.62,0),on(P,.62,0),on(Q,.62,0),on(Q,-.62,0)],metal,up);
      for (const t of [1,-1]) {
        const away=[.4,Math.sin(mid+t*1.57),Math.cos(mid+t*1.57)];
        out(S,[on(P,t*.62,0),on(P,t,-.09),on(Q,t,-.09),on(Q,t*.62,0)],flank,away);
        out(S,[on(P,t,-.09),on(P,t*1.05,-.42),on(Q,t*1.05,-.42),on(Q,t,-.09)],side,[0,away[1],away[2]]);
      }
    }
  }
  const arc=k=>k*step/2;
  for (let k=0;k<count;k++) {
    const a=k*step;
    if (spec.wheel==='five' || !STYLES[spec.wheel]) { // each spoke parts in two on its way out
      blade([[.2,a,.13,.7],[.5,a,.085,.7]]);
      for (const t of [1,-1]) blade([[.46,a+t*.075,.05,.7],[.74,a+t*.2,.048,.74],[.95,a+t*.27,.06,.86]]);
    } else if (spec.wheel==='split') {
      const at=(k>>1)*step*2+(k%2?.62:0)*step;
      blade([[.2,at,.045,.7],[.6,at,.042,.71],[.95,at+(k%2?.05:-.05),.05,.86]]);
    } else if (steel) blade([[.3,a,arc(.2),.66],[.62,a,arc(.3),.8],[.94,a,arc(.62),.72]]);
    else blade([[.2,a,Math.min(.12,arc(hubW)*.3),.7],[.58,a,arc(hubW)*.36,.69],[.95,a,arc(rimW)*.72,.86]]);
  }
  // The hub: a pad with five nuts sunk in it, and the cap.
  disc(S,w*.71,rim*.27,14,metal);
  for (let k=0;k<5;k++) {
    const a=(k+.5)*Math.PI*.4,c=point(.185,a,.722);
    out(S,Array.from({length:6},(_,j)=>[c[0],c[1]+Math.sin(j*1.047)*rim*.042,c[2]+Math.cos(j*1.047)*rim*.042]),M.dark);
  }
  disc(S,w*.745,rim*.125,12,steel?M.dark:M.gloss);
  return S;
}

function out(S,points,m,hint=[1,0,0]) {
  const [a,b,c]=points,u=b.map((v,k)=>v-a[k]),v=c.map((q,k)=>q-a[k]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
  S.face(n[0]*hint[0]+n[1]*hint[1]+n[2]*hint[2]<0?points.toReversed():points,m);
}
function disc(S,x,r,n,m) {out(S,Array.from({length:n},(_,k)=>[x,Math.sin(k/n*Math.PI*2)*r,Math.cos(k/n*Math.PI*2)*r]),m);}
