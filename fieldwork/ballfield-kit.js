import {Color} from '../vendor/three.module.js';
import {contains,extent,overlaps,surfaceHeight} from './geography.js';
import {MeshBuffer} from './mesh.js';
import {appendSportFence} from './landmark-mesh.js';

const chalk=new Color('#ded8c3');
const rubber=new Color('#e2ded3');
const baseSide=new Color('#b6b2a6');

function mappedFenceAt(footprint,landmarks) {
  return landmarks.some(feature=>feature.kind==='fence' && overlaps(feature.box,footprint,1.6));
}

export function buildBallfieldDetails(terrain,materials,patches,landmarks=[]) {
  const markings=new MeshBuffer(), markers=new MeshBuffer();
  const fenceFrames=new MeshBuffer(),fenceScreens=new MeshBuffer(true);
  let layouts=0,backstops=0;
  const level=(x,z)=>surfaceHeight(terrain,x,z)+.158;
  for (const {layout} of patches) {
    if (!layout) continue;
    const {home,axis,other,spacing,lengths,backstop}=layout;
    const point=(u,v)=>[home[0]+axis[0]*u+other[0]*v,home[1]+axis[1]*u+other[1]*v];
    const top=(u,v,lift)=>{const [x,z]=point(u,v);return [x,level(x,z)+lift,z];};
    const polygon=coordinates=>({outer:coordinates.map(([u,v])=>point(u,v)),holes:[]});
    const strip=(x0,z0,x1,z1)=>markings.draped(polygon([[x0,z0],[x1,z0],[x1,z1],[x0,z1]]),
      terrain.bounds,level,chalk,1.7);
    // The strips meet beside the plate and pass along the foul edge of the
    // first and third base bags.
    strip(.21,-.05,lengths[0],.045);
    strip(-.05,.21,.045,lengths[1]);
    const pitcher=spacing*(spacing>24?.48:.44),half=.30;
    markings.draped(polygon([[pitcher-half,pitcher-.08],[pitcher-.08,pitcher-half],
      [pitcher+half,pitcher+.08],[pitcher+.08,pitcher+half]]),terrain.bounds,(x,z)=>level(x,z)+.009,rubber,.5);
    const diagonal=Math.SQRT1_2;
    const plate=(forward,lateral)=>[
      (forward+lateral)*diagonal,(forward-lateral)*diagonal,
    ];
    const homePlate=[[0,0],[.216,.216],[.432,.216],[.432,-.216],[.216,-.216]];
    markings.draped(polygon(homePlate.map(([u,v])=>plate(u,v))),
      terrain.bounds,(x,z)=>level(x,z)+.004,rubber,.5);
    for (const [u,v] of [[spacing,.18],[spacing,spacing],[.18,spacing]]) {
      const ring=half=>[[-half,-half],[half,-half],[half,half],[-half,half]];
      const bottom=ring(.19).map(([a,b])=>top(u+a,v+b,-.009));
      const shoulder=ring(.19).map(([a,b])=>top(u+a,v+b,.034));
      const upper=ring(.147).map(([a,b])=>top(u+a,v+b,.064));
      for (let i=0;i<4;i++) {
        const j=(i+1)%4;
        markers.quad(bottom[i],bottom[j],shoulder[j],shoulder[i],baseSide);
        markers.quad(shoulder[i],shoulder[j],upper[j],upper[i],rubber);
      }
      markers.quad(...upper,rubber);
    }
    if (backstop?.every(p=>contains(terrain.bounds,...p)) && !mappedFenceAt(extent(backstop),landmarks) &&
        appendSportFence(fenceFrames,fenceScreens,backstop,terrain,spacing>24?4.6:3.5)) backstops++;
    layouts++;
  }
  const fence=fenceFrames.mesh(materials.landmarks);
  if (fence) fence.castShadow=true;
  const objects=[markings.mesh(materials.courtMarkings),markers.mesh(materials.courtMarkings),fence,
    materials.fenceScreen && fenceScreens.mesh(materials.fenceScreen)].filter(Boolean);
  for (const mesh of objects) mesh.receiveShadow=true;
  return {objects,layouts,backstops};
}
