// The sun through a car's windows. Glass is no hole: a windscreen and the panes of the front doors stop about a quarter of it each, the dark
// panes behind the front seats of a tall car most of it, and light that comes in by one has to go out by another: what gets through those is too
// little to see, so they stand in a shadow map as sheet metal does. A map says only yes or no, so a clear pane stands in it as a pattern of the
// map's own texels, one that the filter which reads the map (chunks.js, steadyShadow) takes for an even grey: its taps lie a texel apart in
// threes, so of every three columns one stops the light. The columns are the map's, which lie still on the ground while the car goes by.
import * as THREE from 'three';
import {look} from '../../core/look.js';
import {HANG,OVERLAP} from '../../render/sun.js';

// ?look=flecks reads the coarser maps over a disc for what hangs high (chunks.js): there one texel of four stops the light.
const DISC=look.has('flecks');
// High level: what hangs more than HANG metres up the ray is asked of the middle map, and the finest says what stands lower (render/sun.js). There a
// roof's near side or a pane would hide the boot and the doors below it, and light came through the car. So past this they are left to the middle map.
const UP=(HANG*2-OVERLAP)/2+.1,NEAR=20;

/** Does a corner belong to a pane: of a forged body (forged.js), of the plain hull of a far parked car (parked-shell.js)? */
const paneAt=(skin,surf,k)=>skin?skin.getX(k)<-1.15 && skin.getX(k)>-1.24:Boolean(surf) && surf.getX(k)===19;
/**
 * What of a body stands in the shadow maps: its corners and aPane, over .5 where a pane is clear (one that runs along a whole side is dark from
 * `behind` back). three draws the far sides of a closed body there. That is enough while all of it is solid; but light that comes in through the
 * roof and out by a window has met the roof alone. So what lies above the windows' foot is there from its near side too, a little lower
 * (NEAR more). Of clear panes only the far one counts: a near one would hide the door behind it.
 * spec: a type's numbers (specs.js); behind: where the front seats end, along the car.
 */
export function castingBody(body,spec,behind) {
  const from=body.attributes.position,skin=body.attributes.aSkin,surf=body.attributes.aSurf,ix=body.index.array,n=from.count,tall=!spec.bus && (spec.bed || spec.panel || spec.livery || (spec.tall ?? spec.height)>1.6);
  let foot=Infinity;
  for (let k=0;k<n;k++) if (paneAt(skin,surf,k)) foot=Math.min(foot,from.getY(k));
  const p=[],pane=[],at=[],twin=new Map();
  for (let k=0;k<n;k++) {
    p.push(from.getX(k),from.getY(k),from.getZ(k));
    pane.push(!paneAt(skin,surf,k)?0:tall?.5+(from.getZ(k)-behind):1);
  }
  const near=k=>{
    if (!twin.has(k)) {twin.set(k,p.length/3);p.push(p[k*3]*.97,p[k*3+1]-.045,p[k*3+2]);pane.push(pane[k]+NEAR);}
    return twin.get(k);
  };
  for (let i=0;i<ix.length;i+=3) {
    const a=ix[i],b=ix[i+1],c=ix[i+2];
    at.push(a,b,c);
    if (Math.min(pane[a],pane[b],pane[c])<.5 && Math.min(p[a*3+1],p[b*3+1],p[c*3+1])>foot-.02) at.push(near(a),near(c),near(b));
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  g.setAttribute('aPane',new THREE.Float32BufferAttribute(pane,1));
  g.setIndex(at);
  return g;
}
/** All of a mesh is one clear pane, in every map (8: more than any of the above). */
export function asPane(geometry) {
  geometry.setAttribute('aPane',new THREE.Float32BufferAttribute(new Float32Array(geometry.attributes.position.count).fill(8),1));
  return geometry;
}

/** Of a texel (x,y): does it stop the light there? The rule of the shader below, for the tests. disc: a map read over a disc; high: in the finest map, more than UP. */
export function stops(pane,x,y,{disc=false,high=false}={}) {
  const near=pane>12,v=near?pane-NEAR:pane;
  if (high && (near || v>.5 && v<6)) return false;
  return v<.5 || (disc?x%2+y%2*2:x%3)===0;
}
let depth=null;
/** One for all that has panes. */
export function paneDepth() {
  if (depth) return depth;
  depth=new THREE.MeshDepthMaterial();
  depth.onBeforeCompile=s=>{
    s.vertexShader='attribute float aPane;varying float vPane,vUp;flat varying float vDisc;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
vPane=aPane;vDisc=${DISC?'step(projectionMatrix[0][0],.012)':'0.'};
{
  // How far up the ray from the ground the car stands on; 0 in every map but the finest of the high level (84 m wide).
  mat3 turned=mat3(modelMatrix);
  #ifdef USE_INSTANCING
    turned=turned*mat3(instanceMatrix);
  #endif
  vUp=step(.012,projectionMatrix[0][0])*step(projectionMatrix[0][0],.025)*(turned*transformed).y/max(.02,viewMatrix[1].z);
}`);
    s.fragmentShader='varying float vPane,vUp;flat varying float vDisc;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
{
  bool near=vPane>12.;float v=near?vPane-${NEAR}.:vPane;
  if (vUp>${UP.toFixed(2)} && (near || v>.5 && v<6.)) discard;
  ivec2 at=ivec2(gl_FragCoord.xy);
  if (v>.5 && (vDisc<.5?at.x%3:at.x%2+at.y%2*2)!=0) discard;
}`);
  };
  depth.customProgramCacheKey=()=>'panes';
  return depth;
}
/**
 * All that casts and lies straight in a group, as one body: a car of many materials is one thing to a shadow map, and there are three of them.
 * The parts themselves cast no more. The body is instanced, as the fleet's are, so both use one program, and is neither seen nor met by a ray.
 */
export function oneCaster(group) {
  const p=[],pane=[],at=[],v=new THREE.Vector3(),parts=group.children.filter(o=>o.isMesh && !o.isInstancedMesh && o.castShadow);
  if (!parts.length) return null;
  for (const o of parts) {
    const from=o.geometry.attributes.position,mark=o.geometry.attributes.aPane,ix=o.geometry.index,first=p.length/3,both=(o.material.shadowSide ?? o.material.side)===THREE.DoubleSide;
    o.updateMatrix();
    for (let k=0;k<from.count;k++) {v.fromBufferAttribute(from,k).applyMatrix4(o.matrix);p.push(v.x,v.y,v.z);pane.push(mark?mark.getX(k):0);}
    const n=ix?ix.count:from.count,corner=k=>first+(ix?ix.getX(k):k);
    for (let k=0;k<n;k+=3) {
      const a=corner(k),b=corner(k+1),c=corner(k+2);
      at.push(a,b,c);
      // three draws the far sides alone: what casts from both is there turned round as well.
      if (both) at.push(a,c,b);
    }
    o.castShadow=false;
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  g.setAttribute('aPane',new THREE.Float32BufferAttribute(pane,1));
  g.setIndex(at);
  const mesh=new THREE.InstancedMesh(g,new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false}),1);
  mesh.setMatrixAt(0,new THREE.Matrix4());
  mesh.name='caster';mesh.castShadow=true;mesh.frustumCulled=false;mesh.customDepthMaterial=paneDepth();
  mesh.onBeforeRender=()=>{mesh.count=0;};mesh.onAfterRender=()=>{mesh.count=1;};mesh.blank=()=>true;mesh.raycast=()=>{};
  group.add(mesh);
  return mesh;
}
