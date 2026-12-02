import {insidePolygon,overlaps} from './geography.js';

const wireTypes=new Set(['chain_link','chainlink','metal_mesh','wire','wire_mesh']);
const sports=/^(baseball|softball|tennis|pickleball|basketball|beachvolleyball|volleyball)$/i;
const clearance=3;

function nearEdge(x,z,[a,b],[c,d]) {
  const dx=c-a,dz=d-b;
  const t=Math.min(1,Math.max(0,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz || 1)));
  return (x-a-dx*t)**2+(z-b-dz*t)**2<=clearance**2;
}

export function fenceFabric(feature,courts) {
  if (feature.kind!=='fence') return null;
  const type=String(feature.fenceType ?? '').trim().toLowerCase().replace(/[ -]+/g,'_');
  if (type) return wireTypes.has(type)?'mapped':null;
  const outline=feature.points ?? (feature.outer?.length ? [...feature.outer,feature.outer[0]] : []);
  for (const field of courts) {
    if (!sports.test(field.sport ?? '') || !overlaps(field.box,feature.box,clearance)) continue;
    const [w,n,e,s]=field.box;
    const fieldEdges=[field.outer,...field.holes];
    for (let i=1;i<outline.length;i++) {
      const [a,b]=outline[i-1], [c,d]=outline[i];
      if (!overlaps([Math.min(a,c),Math.min(b,d),Math.max(a,c),Math.max(b,d)],field.box,clearance)) continue;
      const steps=Math.max(1,Math.ceil(Math.hypot(c-a,d-b)/clearance));
      for (let j=0;j<=steps;j++) {
        const fraction=j/steps,x=a+(c-a)*fraction,z=b+(d-b)*fraction;
        if (x<w-clearance || x>e+clearance || z<n-clearance || z>s+clearance) continue;
        if (insidePolygon(x,z,field) || fieldEdges.some(ring=>ring.some((p,k)=>nearEdge(x,z,p,ring[(k+1)%ring.length])))) {
          return 'representative';
        }
      }
    }
  }
  return null;
}
