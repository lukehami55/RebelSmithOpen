// Ordinary road spans. Keep all details within the swept deck collider. The
// bearing pads take their height out of the cap, never out of the headroom.
import {project} from '../../core/line.js';
import {DEPTH} from './structures.js';

const WEB=[.235,.225,.205],FLANGE=[.35,.335,.31],JOINT=[.12,.125,.13],PAD=[.075,.08,.085];
export const CAP_DEPTH=1.1,PAD_HEIGHT=.17;
const profile=[[.15,.28],[.15,DEPTH-.24],[.36,DEPTH],[-.36,DEPTH],[-.15,DEPTH-.24],[-.15,.28]];
const offset=(k,count,spread)=>spread*(2*k/(count-1)-1);

/** One owned interval between stations. Return flanges and a transverse
 * diaphragm share the steel packet used by the other bridge members. */
export function soffit(mesh,a,b,ya,yb,half,count,brace,drain) {
  const spread=half-.9;
  const at=(p,o,y)=>[p.x-p.dz*o,y,p.z+p.dx*o];
  for (let k=0;k<count;k++) {
    const o=offset(k,count,spread);
    let u,v;
    for (let j=0;j<profile.length;j++) {
      const [r,h]=profile[j],p=at(a,o+r,ya-h),q=at(b,o+r,yb-h);
      if (j) {
        const web=j===1 || j===5;
        mesh.quad(u,p,q,v,null,web?WEB:FLANGE);
        // The top of the web is sheltered by the slab. Its two upper
        // vertices exchange places on the opposite side of the beam.
        if (web && mesh.c) for (const corner of j===1?[0,3]:[1,2]) {
          const i=(mesh.count-4+corner)*3;
          for (let ch=0;ch<3;ch++) mesh.c[i+ch]*=.53;
        }
      }
      u=p;v=q;
    }
  }
  if (!brace) return;
  // Follow the chord, including its grade, at both faces of each cross member.
  const F=(f,o,h)=>{
    const t=.5+f/(b.s-a.s),p=at(a,o,ya-h),q=at(b,o,yb-h);
    return p.map((x,k)=>x+(q[k]-x)*t);
  };
  // Open on top, where the slab lies. Ends terminate inside the outer webs.
  const r=spread,d=DEPTH-.31;
  mesh.quad(F(-.11,-r,.28),F(-.11,-r,d),F(-.11,r,d),F(-.11,r,.28),null,WEB);
  mesh.quad(F(.11,r,.28),F(.11,r,d),F(.11,-r,d),F(.11,-r,.28),null,WEB);
  mesh.quad(F(-.11,-r,d),F(.11,-r,d),F(.11,r,d),F(-.11,r,d),null,JOINT);
  if (!drain) return;
  // A shutter joint across the soffit and a recessed scupper at each fascia.
  mesh.quad(F(.13,-r,.32),F(.26,-r,.32),F(.26,r,.32),F(.13,r,.32),null,JOINT);
  for (const side of [-1,1]) {
    const o=side*(half-.44),corners=[[-.15,o-.11],[.15,o-.11],[.15,o+.11],[-.15,o+.11]];
    for (let i=0;i<4;i++) {
      const p=corners[i],q=corners[(i+1)%4];
      mesh.quad(F(...p,1.12),F(...p,.28),F(...q,.28),F(...q,1.12),null,FLANGE);
    }
    mesh.quad(...corners.map(p=>F(...p,1.12)),null,PAD);
  }
}

/** The cap and all its bearings are owned by the same tile, even at seams. */
export function bearings(mesh,at,half,count,top) {
  for (let k=0;k<count;k++) {
    const o=offset(k,count,half-.9),corners=[[-.39,o-.43],[.39,o-.43],[.39,o+.43],[-.39,o+.43]];
    for (let i=0;i<4;i++) {
      const p=corners[i],q=corners[(i+1)%4];
      mesh.quad(at(...p,top-PAD_HEIGHT),at(...p,top+.08),at(...q,top+.08),at(...q,top-PAD_HEIGHT),null,PAD);
    }
  }
}

// Feet can both be outside a road while their cap cuts right across it.
// Sample every 1.5 m. The search margin covers half a step and the cap's depth in plan.
export function capClears(edge,p,reach,top,standing,structures,base) {
  const low=top-CAP_DEPTH,n=Math.ceil(2*reach/1.5);
  const near=(e,x,z,r)=>x>e.box[0]-r && x<e.box[2]+r && z>e.box[1]-r && z<e.box[3]+r && project(e.points,x,z).distance<r;
  for (let i=0;i<=n;i++) {
    const o=reach*(2*i/n-1),x=p.x-p.dz*o,z=p.z+p.dx*o;
    for (const q of structures.at(x,z)) if (q.edge!==edge && q.d<q.edge.half+1.6 && q.y<top+1 && low-q.y<5) return false;
    const clear=low-base(x,z);
    if (clear<5 && standing.roads.some(e=>near(e,x,z,e.half+1.6))) return false;
    if (clear<6.7 && standing.rails.some(e=>near(e,x,z,4.3))) return false;
  }
  return true;
}
