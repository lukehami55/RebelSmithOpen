// Plan: the line of an outfield fence. Fences run straight or on one sweep; a traced outline does neither, so the stretch of it
// between the foul lines is read as what it was meant to be.
import {insideRing} from './geometry.js';

const dist=(p,a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz) || 1;return Math.abs((p[0]-a[0])*dz-(p[1]-a[1])*dx)/l;};
export function simplifyLine(points,tolerance) {
  if (points.length<3) return points;
  let far=0,at=0;
  for (let i=1;i<points.length-1;i++) {const d=dist(points[i],points[0],points.at(-1));if (d>far) {far=d;at=i;}}
  if (far<tolerance) return [points[0],points.at(-1)];
  return [...simplifyLine(points.slice(0,at+1),tolerance),...simplifyLine(points.slice(at),tolerance).slice(1)];
}
/** Circle through points, least squares: {x,z,r,off (worst miss)}. */
export function circleFit(points) {
  let sx=0,sz=0;
  for (const [x,z] of points) {sx+=x;sz+=z;}
  const n=points.length,mx=sx/n,mz=sz/n;
  let uu=0,vv=0,uv=0,uuu=0,vvv=0,uvv=0,vuu=0;
  for (const [x,z] of points) {const u=x-mx,v=z-mz;uu+=u*u;vv+=v*v;uv+=u*v;uuu+=u*u*u;vvv+=v*v*v;uvv+=u*v*v;vuu+=v*u*u;}
  const det=uu*vv-uv*uv;
  if (Math.abs(det)<1e-6) return null;
  const a=(uuu+uvv)/2,b=(vvv+vuu)/2,uc=(a*vv-b*uv)/det,vc=(b*uu-a*uv)/det,r=Math.sqrt(uc*uc+vc*vc+(uu+vv)/n),x=uc+mx,z=vc+mz;
  return {x,z,r,off:Math.max(...points.map(p=>Math.abs(Math.hypot(p[0]-x,p[1]-z)-r)))};
}
/** Points every few metres along a curve through the corners of a line, straights kept straight. */
function round(points,step=3) {
  let p=points;
  for (let pass=0;pass<3;pass++) {
    const out=[p[0]];
    for (let i=0;i<p.length-1;i++) {const a=p[i],b=p[i+1];if (i) out.push([a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25]);if (i<p.length-2) out.push([a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75]);}
    out.push(p.at(-1));
    p=out;
  }
  return even(p,step);
}
export function even(points,step) {
  const lengths=points.slice(1).map((p,i)=>Math.hypot(p[0]-points[i][0],p[1]-points[i][1])),total=lengths.reduce((a,b)=>a+b,0),n=Math.max(1,Math.round(total/step)),out=[];
  for (let k=0;k<=n;k++) {
    let s=total*k/n,i=0;
    while (i<lengths.length-1 && s>lengths[i]) s-=lengths[i++];
    const t=lengths[i]?s/lengths[i]:0,a=points[i],b=points[i+1];
    out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);
  }
  return out;
}

/**
 * The outline seen from home between the foul lines, as a fence would run: {points, kind:'arc'|'straight'|'curve'} or null.
 * base: direction of second base; inset: metres within the outline.
 */
export function outfieldLine(home,base,ring,inset=0) {
  const raw=[];
  for (let k=0;k<=60;k++) {
    const a=base-Math.PI/4+Math.PI/2*k/60;
    let far=0;
    for (let r=24;r<150;r+=.5) {if (!insideRing(home[0]+Math.cos(a)*r,home[1]+Math.sin(a)*r,ring)) break;far=r;}
    if (far<30) return null;
    raw.push([home[0]+Math.cos(a)*(far-inset),home[1]+Math.sin(a)*(far-inset)]);
  }
  const c=circleFit(raw);
  if (c && c.r>25 && c.off<2.2) {
    const on=p=>{const l=Math.hypot(p[0]-c.x,p[1]-c.z) || 1;return [c.x+(p[0]-c.x)/l*c.r,c.z+(p[1]-c.z)/l*c.r];};
    return {kind:'arc',points:even(raw.map(on),3)};
  }
  const corners=simplifyLine(raw,1.6);
  // A few long sides are sides; many short ones are somebody's tracing of a curve.
  if (corners.length<=4) return {kind:'straight',points:corners};
  return {kind:'curve',points:round(simplifyLine(raw,2.6),3)};
}
/** An arc of one radius about home. */
export function outfieldArc(home,base,r) {
  return {kind:'arc',points:Array.from({length:Math.max(8,Math.round(r*Math.PI/2/3))+1},(_,k,)=>k).map((k,_,all)=>{const a=base-Math.PI/4+Math.PI/2*k/(all.length-1);return [home[0]+Math.cos(a)*r,home[1]+Math.sin(a)*r];})};
}
