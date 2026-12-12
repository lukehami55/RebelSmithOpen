// Curb ramps where a crossing is painted, with the tactile pad a walker meets before the roadway.
import {MeshBuilder} from '../../core/packets.js';
import {overlaps} from '../../data/geography.js';
import {Outline} from '../ground/drives/apron.js';
import {signedDistance} from '../ground/distance.js';
import {crossingOf} from '../streetscape/crossings.js';
import {circle,intersect,toRing} from '../ground/clip.js';

const DEPTH=.61,PAD=[.86,.64,.18];

/** [{x,z,dx,dz}]: the foot of each ramp at the curb, facing out over the crossing. */
export function rampsOf(controls,crossings=[]) {
  const out=[];
  for (const {arms} of controls.values()) for (const arm of arms) {
    const {edge}=arm;
    if (!arm.crosswalk || !edge.curbed || edge.bridge) continue;
    // At both kerbs of the line the crosswalk is painted on (streetscape/crossings.js).
    const c=crossingOf(arm,crossings);
    // A skewed crosswalk meets each kerb further along the street on one side (c.k metres per metre to the right).
    for (const [side,reach] of [[-1,c.left],[1,c.right]]) {
      const f=(c.k ?? 0)*side*reach;
      const k=c.k ?? 0,n=side/Math.hypot(1,k);
      out.push({x:c.x+c.dx*f-c.dz*side*reach,z:c.z+c.dz*f+c.dx*side*reach,dx:(c.dz-c.dx*k)*n,dz:-(c.dx+c.dz*k)*n});
    }
  }
  return out;
}
// Centre the flush opening on the actual kerb. Offsetting a disk up the
// ramp narrowed its usable throat, especially where the curb bends away.
export const rampOpenings=(ramps,[w,n,e,s])=>ramps.filter(r=>r.x>w-4 && r.x<e+4 && r.z>n-4 && r.z<s+4).map(r=>circle(r.x,r.z,1.65,16));

// Clip a sidewalk triangle in panel coordinates, interpolating height at every cut.
// The walk is triangulated on a 2 m grid. Re-sampling the continuous curb slope
// at four corners can leave most of a pad below that grid.
function cut(poly,axis,limit,sign) {
  const out=[];
  for (let i=0;i<poly.length;i++) {
    const a=poly[i],b=poly[(i+1)%poly.length],s=(a[axis]-limit)*sign,t=(b[axis]-limit)*sign;
    if (s>=0) out.push(a);
    if (s*t<0) {
      const f=s/(s-t);
      out.push([a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f]);
    }
  }
  return out;
}

function drape(mesh,{position:p,index},{x,z,tx,tz,width}) {
  const local=i=>{
    const dx=p[i]-x,dz=p[i+2]-z;
    return [dx*tx+dz*tz,dx*tz-dz*tx,p[i+1]];
  };
  const cx=x+(tx*width+tz*DEPTH)/2,cz=z+(tz*width-tx*DEPTH)/2;
  for (let i=0;i<index.length;i+=3) {
    const a=index[i]*3,b=index[i+1]*3,c=index[i+2]*3;
    if (Math.min(p[a],p[b],p[c])>cx+1 || Math.max(p[a],p[b],p[c])<cx-1 ||
        Math.min(p[a+2],p[b+2],p[c+2])>cz+1 || Math.max(p[a+2],p[b+2],p[c+2])<cz-1) continue;
    const poly=cut(cut(cut(cut([local(a),local(b),local(c)],0,0,1),0,width,-1),1,0,1),1,DEPTH,-1);
    if (poly.length<3) continue;
    const base=mesh.count;
    // Negative u tags a warning panel in the shared surface material. Both coordinates are local metres.
    for (const [u,v,y] of poly) mesh.vertex(Math.fround(x+tx*u+tz*v),y+.006,Math.fround(z+tz*u-tx*v),0,1,0,-1-u,v,PAD);
    // Test winding at the packet's precision. Two cuts against a corner can round to the same vertex.
    const q=mesh.p,o=base*3;
    for (let j=2;j<poly.length;j++) {
      const r=o+3*(j-1),s=r+3;
      if ((q[r+2]-q[o+2])*(q[s]-q[o])-(q[s+2]-q[o+2])*(q[r]-q[o])>1e-7) mesh.triangle(base,base+j-1,base+j);
    }
  }
}

/** Fit whole warning panels behind the curb, sharing the walk triangles and the tile's surface draw. */
export function warningPads(meshes,ramps,paths,bounds,regions,curb,surfaceAt) {
  const [w,n,e,s]=bounds,walks=meshes.filter(m=>m.material==='sidewalk');
  const near=(x,z)=>x>w-4 && x<e+4 && z>n-4 && z<s+4;
  const mapped=paths.filter(p=>p.crosswalk && !p.bridge && p.points.length>1 && (!p.box || overlaps(p.box,bounds,4)));
  if (!walks.length || !mapped.length && !ramps.some(r=>near(r.x,r.z))) return null;
  const outline=new Outline(regions.pavement),panels=[],mesh=new MeshBuilder('recSurface',{uv:true,color:true});
  const walk=signedDistance(regions.walk,[w-5,n-5,e+5,s+5],1,(x,z)=>surfaceAt(x,z)==='sidewalk'?-1:1);
  function put(hit,fromPath=false) {
    if (!hit || !near(hit.x,hit.z)) return;
    const {x,z}=hit,[tx,tz]=outline.along(x,z,hit.tx,hit.tz,1.2);
    if (fromPath && (surfaceAt(x-tz*.6,z+tx*.6)!=='road' ||
        ramps.some(r=>Math.hypot(r.x-x,r.z-z)<3.5 && r.dz*tx-r.dx*tz>.7))) return;
    // A mapped path can be offset from its painted crossing. Preserve opposite banks of a refuge.
    if (panels.some(p=>Math.hypot(p.hx-x,p.hz-z)<1.5 && p.tx*tx+p.tz*tz>.7)) return;
    const at=(u,v)=>[x+tx*u+tz*v,z+tz*u-tx*v];
    // Three square modules on a full landing, two on a narrower walk. Clear the 17 cm curb cap even on returns.
    // At a tight corner the usable part of the ramp can lie to one side of its centreline.
    for (const [width,shift] of [[3*DEPTH,0],[2*DEPTH,0],[2*DEPTH,.28],[2*DEPTH,-.28]]) for (const d of [.22,.32,.44,.56]) {
      const h=width/2;
      if ([shift-h,shift-h/2,shift,shift+h/2,shift+h].some(u=>curb(...at(u,d))<.19 ||
          curb(...at(u,d+DEPTH))<.19 || walk(...at(u,d))>-.01 ||
          walk(...at(u,d+DEPTH/2))>-.01 || walk(...at(u,d+DEPTH))>-.01)) continue;
      const box=[toRing([at(shift-h,d),at(shift-h,d+DEPTH),at(shift+h,d+DEPTH),at(shift+h,d)])];
      if (panels.some(p=>Math.hypot(p.hx-x,p.hz-z)<4 && intersect(p.box,box).length)) continue;
      const [px,pz]=at(shift-h,d);
      panels.push({hx:x,hz:z,x:px,z:pz,tx,tz,width,box});
      return;
    }
  }
  for (const {x,z,dx,dz} of ramps) if (near(x,z)) put(outline.enter([x-dx*.5,z-dz*.5],[x+dx*.5,z+dz*.5]));
  // One mapped crossing may run round a corner or across multiple carriageways.
  for (const {points} of mapped) for (let i=1;i<points.length;i++) {
    put(outline.enter(points[i-1],points[i]),true);
    put(outline.enter(points[i],points[i-1]),true);
  }
  for (const panel of panels) for (const walk of walks) drape(mesh,walk,panel);
  return mesh.packet();
}
