// A wheel, axle along x, outer face toward +x, centred on the hub. Pure; no three.
import {Shell,M} from './shell.js';

// Rim face layouts: spokes, spoke half-width at hub and rim (fractions of pi/spokes).
const STYLES={five:[5,.36,.3],six:[6,.4,.34],multi:[10,.34,.3],steel:[8,.62,.7]};

/** deep: how many times the width it reaches inward (twins). */
export function buildWheel(spec,detail='near',deep=1) {
  const S=new Shell(),R=spec.radius,w=R*.31,rim=R*.67,wi=w*(deep*2-1);
  if (detail!=='near') { // coarse: a drum with a hub disc; low keeps only the outer face and the lower tread
    const least=detail==='least',low=detail==='low' || least,n=least?6:low?8:12,at=(x,k,r)=>[x,Math.sin((k+.5)/n*Math.PI*2)*r,Math.cos((k+.5)/n*Math.PI*2)*r],ring=(x,r)=>Array.from({length:n},(_,k)=>at(x,k,r));
    const mean=[.14,.145,.15,0,.45,.5];
    if (low) {out(S,ring(w*.98,R*.985),M.rubber);if (deep>1) out(S,ring(-wi,R*.97),M.rubber,[-1,0,0]);} else {
      for (let k=0;k<n;k++) out(S,[at(w,k,R*.97),at(w,k+1,R*.97),at(w*.96,k+1,rim),at(w*.96,k,rim)],M.rubber);
      out(S,ring(-wi,R*.97),M.rubber,[-1,0,0]);
    }
    for (let k=least?2:0;k<n;k++) { // least: only the tread the body does not cover
      const a=(k+1)/n*Math.PI*2;
      out(S,[at(w,k,R*.985),at(-wi,k,R*.985),at(-wi,k+1,R*.985),at(w,k+1,R*.985)],M.rubber,[0,Math.sin(a),Math.cos(a)]);
    }
    out(S,ring(w*(low?1.02:.96),rim),mean);
    return S;
  }
  const n=22,lathe=(profile,m,crease=.3)=>{
    const start=S.count;
    S.grid(profile.map(([x,r])=>Array.from({length:n},(_,k)=>{const a=k/n*Math.PI*2;return [x,Math.sin(a)*r,Math.cos(a)*r];})),m,{closed:true});
    orient(S,start);
    S.smooth(start,S.count,crease);
  };
  // Tyre: inner wall, tread, outer wall, bead.
  lathe([[-w,rim*1.02],[-w*1.04,R*.86],[-w*.82,R*.985],[0,R],[w*.82,R*.985],[w*1.04,R*.86],[w*.98,rim*1.06],[w*.86,rim]],M.rubber,.5);
  // Rim barrel and dark disc behind the spokes.
  const [count,hubW,rimW]=STYLES[spec.wheel] ?? STYLES.five,steel=spec.wheel==='steel',metal=steel?[.3,.3,.31,0,.5,.5]:M.alloy;
  const barrel=S.count;
  S.grid([[w*.88,rim],[w*.8,rim*.93],[-w*.2,rim*.9]].map(([x,r])=>Array.from({length:n},(_,k)=>{const a=k/n*Math.PI*2;return [x,Math.sin(a)*r,Math.cos(a)*r];})),metal,{closed:true});
  orient(S,barrel,true);
  S.smooth(barrel,S.count,.2);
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
    const a=k*step,at=(r,off,x)=>[x,Math.sin(a+off)*r,Math.cos(a+off)*r],h=hubW*step/2,e=rimW*step/2;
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
/** Wind a lathe away from (or toward) its axis. */
function orient(S,from,inward=false) {
  for (let t=0;t<S.i.length;t+=3) if (S.i[t]>=from) {
    const [a,b,c]=[S.i[t]*3,S.i[t+1]*3,S.i[t+2]*3],P=S.p;
    const ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[c]-P[a],vy=P[c+1]-P[a+1],vz=P[c+2]-P[a+2];
    const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,mx=(P[a]+P[b]+P[c])/3,my=(P[a+1]+P[b+1]+P[c+1])/3,mz=(P[a+2]+P[b+2]+P[c+2])/3;
    const r=Math.hypot(my,mz),d=(ny*my+nz*mz)/Math.max(r,1e-6)+nx*Math.sign(mx)*.5*(Math.abs(nx)>Math.hypot(ny,nz)?2:0);
    if (inward?d>0:d<0) [S.i[t+1],S.i[t+2]]=[S.i[t+2],S.i[t+1]];
  }
}
