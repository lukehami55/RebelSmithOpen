// Assemble: the turf lip of a bunker. A rolled edge of grass round the outline, its face dropping to the sand.
import {PATTERN} from '../recreation/builder.js';
import {ringArea} from '../recreation/geometry.js';

const TURF=[.105,.125,.042],FACE=[.085,.092,.036];
/** Cross-section: [metres out from the outline, height over the ground there, colour]. */
const SECTION=[[-.1,-.04,FACE],[.02,.045,FACE],[.16,.085,TURF],[.45,.06,TURF],[.95,-.02,TURF]];

export function buildLip(source,{build,tile,own}) {
  const ring=ringArea(source)<0?source:source.slice().reverse(),n=ring.length;
  const normal=i=>{
    const a=ring[(i+n-1)%n],b=ring[(i+1)%n],l=Math.hypot(b[0]-a[0],b[1]-a[1]) || 1;
    // Outward for a ring of this winding.
    return [(b[1]-a[1])/l,-(b[0]-a[0])/l];
  };
  const sign=(()=>{
    // Trust geometry over winding: a step out must leave the ring.
    const [nx,nz]=normal(0),x=ring[0][0]+nx*.05,z=ring[0][1]+nz*.05;
    let r=false;
    for (let i=0,j=n-1;i<n;j=i++) {const [a,b]=ring[i],[c,d]=ring[j];if ((b>z)!==(d>z) && x<(c-a)*(z-b)/(d-b)+a) r=!r;}
    return r?-1:1;
  })();
  const line=ring.map((p,i)=>{const [nx,nz]=normal(i);return SECTION.map(([d,h])=>{const x=p[0]+nx*sign*d,z=p[1]+nz*sign*d;return [x,tile.height(x,z)+h,z];});});
  let at=0;
  for (let i=0;i<n;i++) {
    const a=line[i],b=line[(i+1)%n];
    at+=Math.hypot(b[2][0]-a[2][0],b[2][2]-a[2][2]);
    if (!own((a[2][0]+b[2][0])/2,(a[2][2]+b[2][2])/2)) continue;
    // No lip over pavement or water.
    if (tile.surfaceAt && [0,2,4].some(k=>/road|parking|driveway|path|sidewalk|water|curb/.test(tile.surfaceAt((a[k][0]+b[k][0])/2,(a[k][2]+b[k][2])/2)))) continue;
    const l=Math.hypot(b[2][0]-a[2][0],b[2][2]-a[2][2]);
    for (let k=1;k<SECTION.length;k++) {
      const q=[a[k-1],b[k-1],b[k],a[k]],up=cross(q)>=0?q:[q[1],q[0],q[3],q[2]];
      rolled(build,up,flip(up,q)?[b,a]:[a,b],k,l,at);
    }
  }
}
const flip=(up,q)=>up[0]!==q[0];
/** One strip of the roll, its normals turned along the section so it reads as turf and not as a kerb. */
function rolled(build,[p0,p1,p2,p3],[s,e],k,l,at) {
  const normal=(side,m)=>{
    const lo=side[Math.max(0,m-1)],hi=side[Math.min(SECTION.length-1,m+1)],run=Math.hypot(hi[0]-lo[0],hi[2]-lo[2]) || 1,rise=hi[1]-lo[1],d=Math.hypot(run,rise);
    return [-(hi[0]-lo[0])/run*rise/d,run/d,-(hi[2]-lo[2])/run*rise/d];
  };
  // Corners run along the inner edge of the strip, then back along its outer edge.
  const o=build.count,put=(p,side,m,u)=>build.vertex(p,normal(side,m),SECTION[m][2],u,m*.35,PATTERN.turf,170);
  put(p0,s,k-1,at);put(p1,e,k-1,at+l);put(p2,e,k,at+l);put(p3,s,k,at);
  build.i.push(o,o+1,o+2,o,o+2,o+3);
}
const cross=([a,b,c])=>(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]);
