// The sun through a car's windows. Glass is no hole: a windscreen and the panes of the front doors stop about a quarter of it, the dark
// panes behind the front seats of a tall car most of it. A shadow map says only yes or no, so a pane stands in it as a pattern of the map's
// own texels, one that the filter which reads the map (chunks.js, steadyShadow) takes for an even grey: its taps lie a texel apart in threes,
// so of every three columns one stops the light, or two. The columns are the map's, which lie still on the ground while the car goes by.
import * as THREE from 'three';
import {look} from '../../core/look.js';

// ?look=flecks reads the coarser maps over a disc for what hangs high (chunks.js): there one texel of four stops the light, or three.
const DISC=look.has('flecks');

/** Does a corner belong to a pane: of a forged body (forged.js), of the plain hull of a far parked car (parked-shell.js)? */
const paneAt=(skin,surf,k)=>skin?skin.getX(k)<-1.15 && skin.getX(k)>-1.24:Boolean(surf) && surf.getX(k)===19;
/**
 * What of a body stands in the shadow maps: its corners and aPane, 0 for what is solid, else a pane: 1 clear, over 1.5 dark, and 10 more
 * for one the light comes in by. three draws the far sides of a closed body there. That is enough while all of it is solid; but light that
 * comes in through the roof and out by a window has met the roof alone. So what lies above the windows' foot is there from its near side too,
 * a little lower, and so are the dark panes. spec: a type's numbers (specs.js); behind: where the front seats end, along the car.
 */
export function castingBody(body,spec,behind) {
  const from=body.attributes.position,skin=body.attributes.aSkin,surf=body.attributes.aSurf,ix=body.index.array,n=from.count,tall=!spec.bus && (spec.bed || spec.panel || spec.livery || (spec.tall ?? spec.height)>1.6);
  let foot=Infinity;
  for (let k=0;k<n;k++) if (paneAt(skin,surf,k)) foot=Math.min(foot,from.getY(k));
  const p=[],pane=[],at=[],twin=new Map();
  for (let k=0;k<n;k++) {
    p.push(from.getX(k),from.getY(k),from.getZ(k));
    pane.push(!paneAt(skin,surf,k)?0:tall?Math.min(4,Math.max(1,1.5+(behind-from.getZ(k))*2)):1);
  }
  const near=k=>{
    if (!twin.has(k)) {twin.set(k,p.length/3);p.push(p[k*3]*.97,p[k*3+1]-.045,p[k*3+2]);pane.push(pane[k] && pane[k]+10);}
    return twin.get(k);
  };
  for (let i=0;i<ix.length;i+=3) {
    const a=ix[i],b=ix[i+1],c=ix[i+2],glass=pane[a]>0 && pane[b]>0 && pane[c]>0;
    at.push(a,b,c);
    if (glass?Math.max(pane[a],pane[b],pane[c])>1.5:Math.min(p[a*3+1],p[b*3+1],p[c*3+1])>foot-.02) at.push(near(a),near(c),near(b));
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  g.setAttribute('aPane',new THREE.Float32BufferAttribute(pane,1));
  g.setIndex(at);
  return g;
}
/** All of a mesh is one clear pane. */
export function asPane(geometry) {
  // Entered and left by the light alike: its material's shadowSide is both.
  geometry.setAttribute('aPane',new THREE.Float32BufferAttribute(new Float32Array(geometry.attributes.position.count).fill(1),1));
  return geometry;
}

/** Of a texel (x,y): does a pane stop the light there? The rule of the shader below, for the tests. disc: a map read over a disc. */
export function stops(pane,x,y,disc=false) {
  const comes=pane>5,v=comes?pane-10:pane;
  if (v<.5) return true;
  if (!disc) {const c=x%3;return v>1.5?c!==(comes?0:2):!comes && c===0;}
  const c=x%2+y%2*2;
  return v>1.5?c!==(comes?0:3):!comes && c===0;
}
let depth=null;
/** One for all that has panes. */
export function paneDepth() {
  if (depth) return depth;
  depth=new THREE.MeshDepthMaterial();
  depth.onBeforeCompile=s=>{
    s.vertexShader='attribute float aPane;varying float vPane;flat varying float vDisc;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>\nvPane=aPane;vDisc=${DISC?'step(projectionMatrix[0][0],.012)':'0.'};`);
    s.fragmentShader='varying float vPane;flat varying float vDisc;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
if (vPane>.5) {
  bool comes=vPane>5.;float v=comes?vPane-10.:vPane;ivec2 at=ivec2(gl_FragCoord.xy);
  int c=vDisc<.5?at.x%3:at.x%2+at.y%2*2;
  bool shut=v>1.5?c!=(comes?0:vDisc<.5?2:3):!comes && c==0;
  if (!shut) discard;
}`);
  };
  depth.customProgramCacheKey=()=>'panes';
  return depth;
}
