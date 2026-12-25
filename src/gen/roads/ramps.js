// Curb ramps where a crossing is painted, with the tactile pad a walker meets before the roadway.
import {anchorOf,toAnchor} from '../../core/anchor.js';
import {hashPoint} from '../../core/rng.js';
import {MeshBuilder} from '../../core/packets.js';
import {overlaps} from '../../data/geography.js';
import {Outline} from '../ground/drives/apron.js';
import {signedDistance} from '../ground/distance.js';
import {crossingOf} from '../streetscape/crossings.js';
import {polygonRegion,circle,intersect,toRing} from '../ground/clip.js';

const DEPTH=.61,PAD=[.86,.64,.18],PLATES=[[PAD,.62],[[.5,.15,.09],.24],[[.2,.2,.2],.14]];
/** The plate a town buys: safety yellow mostly, brick red, or cast iron. One town, five kilometres of the Earth, one catalogue. */
function plateOf(origin,x,z) {
  const [u,v]=toAnchor(x,z,anchorOf(origin));
  let k=hashPoint(Math.floor(u/5000),Math.floor(v/5000),419)/4294967296;
  for (const [color,share] of PLATES) {if (k<share) return color;k-=share;}
  return PAD;
}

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
export function rampOpenings(ramps,[w,n,e,s]) {
  return ramps.filter(r=>r.x>w-4 && r.x<e+4 && r.z>n-4 && r.z<s+4).map(r=>{
    if (!r.axis) return circle(r.x,r.z,1.65,16);
    const [tx,tz]=r.axis;
    // Flush throat behind a 1.83 m pad, 1.9 m run and flared sides.
    const at=(u,v)=>[r.x+u*tx+v*tz,r.z+u*tz-v*tx];
    return polygonRegion([{outer:[at(-1.55,-.85),at(1.55,-.85),at(1.55,.35),
      at(.95,1.9),at(-.95,1.9),at(-1.55,.35)]}]);
  });
}

// A mapped crossing can lack a control arm (mid-block, or the second leg on a
// tight corner). Use the actual entries for both the depressed curb and the pad.
export function crossingRamps(landings,paths,pavement,bounds) {
  const out=landings.map(({x,z,ux,uz,hit})=>({x,z,dx:-ux,dz:-uz,hit}));
  const mapped=paths.filter(p=>p.crosswalk && !p.bridge && (!p.box || overlaps(p.box,bounds,4)));
  if (!out.length && !mapped.length) return out;
  const outline=new Outline(pavement);
  for (const {points,streetTags} of mapped) for (let i=1;i<points.length;i++) {
    for (const [a,b] of [[points[i-1],points[i]],[points[i],points[i-1]]]) {
      const hit=outline.enter(a,b);
      if (!hit) continue;
      const {x,z,tx,tz}=hit;
      const same=out.find(r=>Math.hypot(r.x-x,r.z-z)<2 && r.dz*tx-r.dx*tz>.7);
      if (same) {if (streetTags?.tactile_paving==='no') same.noPad=true;continue;}
      out.push({x,z,dx:-tz,dz:tx,hit,noPad:streetTags?.tactile_paving==='no'});
    }
  }
  for (const r of out) {
    const h=r.hit;
    if (h) r.axis=outline.along(r.x,r.z,h.tx,h.tz,1.2);
  }
  return out;
}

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

// On busy sidewalks a full scan per landing repeats the same triangle
// bounds tests dozens of times. Bin the panel centres once, then gather
// nearby triangles in mesh order. A panel's half diagonal is under 1 m.
function nearbyTriangles({position:p,index},panels) {
  if (panels.length<8 || index.length<3000) return null;
  const cell=v=>Math.floor(v/8),bins=new Map();
  for (const {x,z,tx,tz,width} of panels) {
    const key=cell(x+(tx*width+tz*DEPTH)/2)*65536+cell(z+(tz*width-tx*DEPTH)/2);
    if (!bins.has(key)) bins.set(key,[]);
  }
  for (let i=0;i<index.length;i+=3) {
    const a=index[i]*3,b=index[i+1]*3,c=index[i+2]*3;
    const w=cell(Math.min(p[a],p[b],p[c])-1),e=cell(Math.max(p[a],p[b],p[c])+1);
    const n=cell(Math.min(p[a+2],p[b+2],p[c+2])-1),s=cell(Math.max(p[a+2],p[b+2],p[c+2])+1);
    for (let u=w;u<=e;u++) for (let v=n;v<=s;v++) bins.get(u*65536+v)?.push(i);
  }
  return (x,z)=>bins.get(cell(x)*65536+cell(z));
}

function drape(mesh,{position:p,index},{x,z,tx,tz,width,color},lookup) {
  const local=i=>{
    const dx=p[i]-x,dz=p[i+2]-z;
    return [dx*tx+dz*tz,dx*tz-dz*tx,p[i+1]];
  };
  const cx=x+(tx*width+tz*DEPTH)/2,cz=z+(tz*width-tx*DEPTH)/2;
  const nearby=lookup?.(cx,cz),count=nearby?.length ?? index.length/3;
  for (let j=0;j<count;j++) {
    const i=nearby?nearby[j]:j*3;
    const a=index[i]*3,b=index[i+1]*3,c=index[i+2]*3;
    if (Math.min(p[a],p[b],p[c])>cx+1 || Math.max(p[a],p[b],p[c])<cx-1 ||
        Math.min(p[a+2],p[b+2],p[c+2])>cz+1 || Math.max(p[a+2],p[b+2],p[c+2])<cz-1) continue;
    const poly=cut(cut(cut(cut([local(a),local(b),local(c)],0,0,1),0,width,-1),1,0,1),1,DEPTH,-1);
    if (poly.length<3) continue;
    const base=mesh.count;
    // Negative u tags a warning panel in the shared surface material. Both coordinates are local metres.
    for (const [u,v,y] of poly) mesh.vertex(Math.fround(x+tx*u+tz*v),y+.006,Math.fround(z+tz*u-tx*v),0,1,0,-1-u,v,color);
    // Test winding at the packet's precision. Two cuts against a corner can round to the same vertex.
    const q=mesh.p,o=base*3;
    for (let j=2;j<poly.length;j++) {
      const r=o+3*(j-1),s=r+3;
      if ((q[r+2]-q[o+2])*(q[s]-q[o])-(q[s+2]-q[o+2])*(q[r]-q[o])>1e-7) mesh.triangle(base,base+j-1,base+j);
    }
  }
}

/** Fit whole warning panels behind the curb, sharing the walk triangles and the tile's surface draw. */
export function warningPads(meshes,ramps,paths,bounds,regions,curb,surfaceAt,crossings=[],origin=null) {
  const [w,n,e,s]=bounds,walks=meshes.filter(m=>m.material==='sidewalk');
  const near=(x,z)=>x>w-4 && x<e+4 && z>n-4 && z<s+4;
  const mapped=paths.filter(p=>p.crosswalk && !p.bridge && p.points.length>1 && (!p.box || overlaps(p.box,bounds,4)));
  if (!walks.length || !mapped.length && !ramps.some(r=>near(r.x,r.z))) return null;
  const outline=new Outline(regions.pavement),panels=[],mesh=new MeshBuilder('recSurface',{uv:true,color:true});
  const walk=signedDistance(regions.walk,[w-5,n-5,e+5,s+5],1,(x,z)=>surfaceAt(x,z)==='sidewalk'?-1:1);
  const tactile=crossings.filter(q=>q.point && /^(yes|no)$/.test(q.tags?.tactile_paving));
  // A crossing node describes its own landing pair. A nearby arm on a
  // different bearing, or across another carriageway, cannot cancel a pad.
  function hasPad(x,z,dx,dz) {
    let best=14,value=true;
    for (const q of tactile) {
      const u=q.point[0]-x,v=q.point[1]-z,d=u*dx+v*dz;
      if (d<-.5 || d>=best || Math.abs(u*dz-v*dx)>1.8) continue;
      best=d;value=q.tags.tactile_paving==='yes';
    }
    return value;
  }
  function put(hit,fromPath=false,dir=null) {
    if (!hit || !near(hit.x,hit.z)) return;
    const {x,z}=hit,[tx,tz]=outline.along(x,z,hit.tx,hit.tz,1.2);
    if (fromPath && (surfaceAt(x-tz*.6,z+tx*.6)!=='road' ||
        ramps.some(r=>Math.hypot(r.x-x,r.z-z)<3.5 && r.dz*tx-r.dx*tz>.7))) return;
    if (tactile.length && !hasPad(x,z,dir?.dx ?? -tz,dir?.dz ?? tx)) return;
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
      panels.push({color:plateOf(origin,x,z),hx:x,hz:z,x:px,z:pz,tx,tz,width,box});
      return;
    }
  }
  for (const r of ramps) {
    const {x,z,dx,dz}=r;
    if (!r.noPad && near(x,z)) put(r.hit ?? outline.enter([x-dx*.5,z-dz*.5],[x+dx*.5,z+dz*.5]),false,r);
  }
  // One mapped crossing may run round a corner or across multiple carriageways.
  for (const {points,streetTags} of mapped) if (streetTags?.tactile_paving!=='no') for (let i=1;i<points.length;i++) {
    put(outline.enter(points[i-1],points[i]),true);
    put(outline.enter(points[i],points[i-1]),true);
  }
  const lookups=walks.map(w=>nearbyTriangles(w,panels));
  for (const panel of panels) for (let i=0;i<walks.length;i++) drape(mesh,walks[i],panel,lookups[i]);
  return mesh.packet();
}
