// A wheel, axle along x, outer face toward +x, centred on the hub. Pure; no three.
import {Shell,M} from './shell.js';

// Rim face layouts: spokes, spoke half-width at hub and rim (fractions of pi/spokes).
const STYLES={five:[5,.36,.3],six:[6,.4,.34],multi:[10,.34,.3],steel:[8,.62,.7],cap:[7,.5,.62],split:[10,.2,.19]};
// cap: a plastic cover over a steel wheel, dull silver; split: thin spokes in pairs over a black well.
const FACE={cap:[.33,.335,.345,0,.42,.5],split:[.42,.43,.44,0,.24,.85]};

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
    out(S,ring(w*(low?1.02:.96),rim),mean);
    return S;
  }
  // Revolve the section from the inner bead across the tread and back into
  // the barrel. Axial/radial normals follow the section without a weld pass.
  const n=22,circle=Array.from({length:n},(_,k)=>[Math.sin(k/n*Math.PI*2),Math.cos(k/n*Math.PI*2)]);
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
  const [count,hubW,rimW]=STYLES[spec.wheel] ?? STYLES.five,steel=spec.wheel==='steel',metal=steel?[.3,.3,.31,0,.5,.5]:FACE[spec.wheel] ?? M.alloy;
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
  // Spokes: raised wedges from hub to rim.
  const step=Math.PI*2/count;
  for (let k=0;k<count;k++) {
    const a=spec.wheel==='split'?(k>>1)*step*2+(k%2?.62:0)*step:k*step,at=(r,off,x)=>[x,Math.sin(a+off)*r,Math.cos(a+off)*r],h=hubW*step/2,e=rimW*step/2;
    const o=[at(rim*.16,-h*1.8,w*.72),at(rim*.16,h*1.8,w*.72),at(rim*.94,e,w*.84),at(rim*.94,-e,w*.84)];
    const b=[at(rim*.16,-h*1.8,w*.35),at(rim*.16,h*1.8,w*.35),at(rim*.94,e*1.1,w*.5),at(rim*.94,-e*1.1,w*.5)];
    out(S,o,metal);
    out(S,[o[1],b[1],b[2],o[2]],metal,[0,Math.sin(a+step/2),Math.cos(a+step/2)]);
    out(S,[o[3],b[3],b[0],o[0]],metal,[0,Math.sin(a-step/2),Math.cos(a-step/2)]);
  }
  disc(S,w*.76,rim*.2,10,steel?M.dark:M.gloss);
  return S;
}

function out(S,points,m,hint=[1,0,0]) {
  const [a,b,c]=points,u=b.map((v,k)=>v-a[k]),v=c.map((q,k)=>q-a[k]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
  S.face(n[0]*hint[0]+n[1]*hint[1]+n[2]*hint[2]<0?points.toReversed():points,m);
}
function disc(S,x,r,n,m) {out(S,Array.from({length:n},(_,k)=>[x,Math.sin(k/n*Math.PI*2)*r,Math.cos(k/n*Math.PI*2)*r]),m);}
