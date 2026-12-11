// Painted (flush) islands, MUTCD 3B.23 / 3B.24: a solid outline and diagonal crosshatch inside it. Yellow where the
// island separates opposing traffic (a flush median), white where it channelises one direction (a corner island).
// The hatch phase is fixed on the world (stripes at u = k * spacing across the stripe direction), and the direction is
// the island's principal axis rounded to the degree, so two tiles that each hold part of an island draw the same stripes.
import {difference,intersection,offsetShape,union} from './geom.js';
import {PARAM} from './standards.js';

/** Outline and hatch of one island polygon ([[outer], holes...], any frame): paint polygons in the same frame. */
export function hatchIsland(poly) {
  const ring=poly[0];if (!ring || ring.length<3) return [];
  let cx=0,cz=0;for (const [x,z] of ring) {cx+=x;cz+=z;}cx/=ring.length;cz/=ring.length;
  let sxx=0,szz=0,sxz=0;for (const [x,z] of ring) {const dx=x-cx,dz=z-cz;sxx+=dx*dx;szz+=dz*dz;sxz+=dx*dz;}
  const th=Math.round(0.5*Math.atan2(2*sxz,sxx-szz)*180/Math.PI)*Math.PI/180;
  const a=th+PARAM.hatchAngle.def*Math.PI/180,dx=Math.cos(a),dz=Math.sin(a),nx=-dz,nz=dx;
  const sp=PARAM.hatchSpacing.def,hw=PARAM.hatchWidth.def/2,lw=PARAM.lineWidth.def;
  const inner=offsetShape([poly],-lw),out=difference([poly],inner);
  if (!inner.length) return out;
  let lo=Infinity,hi=-Infinity,t0=Infinity,t1=-Infinity;
  for (const [x,z] of ring) {const u=x*nx+z*nz,t=x*dx+z*dz;if (u<lo) lo=u;if (u>hi) hi=u;if (t<t0) t0=t;if (t>t1) t1=t;}
  const p=(t,u)=>[dx*t+nx*u,dz*t+nz*u],strips=[];
  for (let k=Math.ceil((lo-hw)/sp);k*sp<=hi+hw;k++) {const u=k*sp;strips.push([[p(t0-1,u-hw),p(t1+1,u-hw),p(t1+1,u+hw),p(t0-1,u+hw)]]);}
  if (strips.length) out.push(...intersection(union(strips),inner));
  return out;
}
