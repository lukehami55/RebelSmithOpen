// A school point describes a building, never the position of a play set.
// These windows only limit the search. They do not paint a guessed campus.
import {areaOf,depthInside,insideShape,makeFrame,segmentDistance,segmentMeetsBox,wholeBoxInside} from './geometry.js';

const near=(x,z,[l,t,r,b],d)=>x>=l-d && z>=t-d && x<=r+d && z<=b+d;
const school=p=>p.kind==='school' || p.kind==='schoolyard';

export function playSites(tile) {
  const v=tile.vectors,sites=(v.grounds ?? []).filter(p=>(school(p) || p.kind==='park' || p.kind==='recreation_ground') && areaOf(p)>=400);
  const mapped=sites.slice();
  for (const {x,z} of tile.schools ?? []) {
    if (mapped.some(p=>school(p) && near(x,z,p.box,6) && depthInside(x,z,p)>-6)) continue;
    let roof=null,best=250;
    for (const b of v.built ?? v.nearBuildings ?? []) {
      if (b.solid===false || !near(x,z,b.box,55)) continue;
      const area=areaOf(b);
      if (area>best && depthInside(x,z,b)>-55) {roof=b;best=area;}
    }
    if (!roof || sites.some(p=>p.roof===roof)) continue;
    const [w,n,e,s]=roof.box;
    sites.push({kind:'school',anchor:[x,z],roof,box:[Math.max(w-90,x-174),Math.max(n-90,z-174),Math.min(e+90,x+174),Math.min(s+90,z+174)]});
  }
  // Overture park points can be on a sidewalk or across the street.
  // Stay within the common places halo and never cross a street to get there.
  for (const {category,x,z,confidence} of v.places ?? []) {
    if (category!=='park' || confidence<.8 || mapped.some(p=>!school(p) && near(x,z,p.box,8) && depthInside(x,z,p)>-8)) continue;
    sites.push({kind:'park',anchor:[x,z],box:[x-32,z-32,x+32,z+32]});
  }
  return sites;
}

function crossed(x,z,end,points) {
  const dx=end[0]-x,dz=end[1]-z;
  for (let i=1;i<points.length;i++) {
    const [a,b]=points[i-1],u=points[i][0]-a,v=points[i][1]-b,d=dx*v-dz*u;
    if (!d) continue;
    const t=((a-x)*v-(b-z)*u)/d,k=((a-x)*dz-(b-z)*dx)/d;
    if (t>=0 && t<=1 && k>=0 && k<=1) return true;
  }
  return false;
}

export function inYard(q,site,v) {
  const {x,z}=q;
  if (!site.anchor) return insideShape(x,z,site);
  if (site.roof) {
    if (depthInside(x,z,site.roof)<-90 || Math.hypot(x-site.anchor[0],z-site.anchor[1])>174) return false;
  } else if (Math.hypot(x-site.anchor[0],z-site.anchor[1])>32) return false;
  for (const list of [v.roads,v.barriers,v.stoneWalls]) for (const line of list ?? []) {
    if (line.tunnel || line.bridge || !line.points) continue;
    if (crossed(x,z,site.anchor,line.points)) return false;
  }
  // Keep the gardens of nearby homes, including the ones with no class.
  for (const b of v.nearBuildings ?? []) if (near(x,z,b.box,16) &&
      (areaOf(b)<230 || /^(house|residential|apartments|detached|garage)$/.test(b.kind)) && depthInside(x,z,b)>-16) return false;
  return true;
}

// The whole safety bed, including its short sides, has to clear the
// boundary. Use less apron or shift it inward around the measured deck.
export function fitBed(q,site,paths=[]) {
  const {x,z,f}=q;
  const full=makeFrame(x,z,f.ux,f.uz,Math.min(8,f.hu+3.5),Math.min(7,f.hv+3.5));
  // The deck and its slide fit on a single compact bed. When a walk
  // runs along a long side, align the bed with it and reduce the apron.
  let walk=null,distance=Infinity;
  for (const p of paths) if (!p.box || near(x,z,p.box,13)) {
    for (let i=1;i<p.points.length;i++) {
      const a=p.points[i-1],b=p.points[i],d=segmentDistance(x,z,a,b);
      if (d<distance) {distance=d;walk=[a,b];}
    }
  }
  if (walk && distance<Math.hypot(full.hu,full.hv)+.8) {
    const [a,b]=walk,dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
    if (distance<4 || length<.01) return null;
    const compact=makeFrame(x,z,dx/length,dz/length,4.6,Math.min(4,distance-.85));
    if (!site.anchor && !wholeBoxInside(compact,site)) return null;
    for (const p of paths) if (!p.box || near(x,z,p.box,8)) {
      for (let i=1;i<p.points.length;i++) {
        const [u,v]=compact.local(...p.points[i-1]),[s,t]=compact.local(...p.points[i]);
        if (segmentMeetsBox(u,v,s-u,t-v,-compact.hu-.8,-compact.hv-.8,compact.hu+.8,compact.hv+.8)) return null;
      }
    }
    return compact;
  }
  if (site.anchor || wholeBoxInside(full,site)) return full;
  const tight=makeFrame(f.x,f.z,f.ux,f.uz,Math.max(4.8,f.hu+1.5),Math.max(3.8,f.hv+1.5));
  if (wholeBoxInside(tight,site)) return tight;
  for (const [u,v] of [[0,1],[0,-1],[1,0],[-1,0]]) {
    const b=tight.shift(u*(tight.hu-f.hu-1),v*(tight.hv-f.hv-1));
    if (wholeBoxInside(b,site)) return b;
  }
  return null;
}
