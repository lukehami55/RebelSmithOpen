// ?look=walls: what a window shows by day is the street in front of it, sharp and dark: trees and lawn against the sky, and hardly
// anything of the room behind. The street is a photograph (assets/buildings/panes.webp, tools/panes.py): half a turn of it, 14 degrees below
// the horizon to 46 above, each point as a share of the sky's own light there, its root stored. Above it in leaf, below it bare. What the sky
// itself looks like comes from the game's sky, so the panes go with the weather and the hour.
import * as THREE from 'three';
import {look} from '../core/look.js';

export const PANES=look.has('walls');
const map=new THREE.DataTexture(new Uint8Array([255]),1,1,THREE.RedFormat);map.needsUpdate=true;
export const paneUniforms=PANES?{uPanes:{value:map}}:{};
if (PANES && typeof document!=='undefined') new THREE.TextureLoader().load(`${import.meta.env?.BASE_URL ?? '/'}assets/buildings/panes.webp`,t=>{
  Object.assign(t,{format:THREE.RedFormat,wrapS:THREE.MirroredRepeatWrapping,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,flipY:false});
  t.needsUpdate=true;paneUniforms.uPanes.value=t;
});

/** vec4 paneStreet(ray mirrored by the pane, how far to lift it): rgb what the street leaves of the sky's light, a: 1 where the ray meets the ground close by, which the sky's own picture has. */
export const PANE_STREET=/* glsl */`
uniform sampler2D uPanes;
uniform float localTrees;
vec4 paneStreet(vec3 ray,float lift) {
  // It stands some 20 m off: it slides past as one walks along, and is one row of trees for all the windows of a wall.
  vec2 at=vWPos.xz*uAnchor.xy+uAnchor.zw;
  float turn=atan(ray.x,ray.z)+dot(at,gT.xz)/21.,rise=asin(clamp(ray.y+lift,-1.,1.))*57.29578;
  // Few trees about: they stand far off, a low line under the sky. None (desert, plains): the line of the land and what is built on it.
  float tall=mix(6.,1.3,smoothstep(.015,.11,localTrees)),near=smoothstep(-6.,-12.,rise),over=smoothstep(35.,44.,rise*tall);
  // Points that lie apart on the wall see it from another place, and in another direction: far off both are more than a point of the photograph.
  float lod=log2(max(1e-6,length(fwidth(normalize(vWPos-cameraPosition)))+length(fwidth(vWPos))/21.)*900.);
  vec2 uv=vec2(turn*.3183099,.5*clamp((46.-rise*(rise>0.?tall:1.3))/60.,.004,.99));
  float share=localLeaves>.02?textureLod(uPanes,uv,lod).r:0.;
  if (localLeaves<.98) share=mix(textureLod(uPanes,uv+vec2(0.,.5),lod).r,share,localLeaves);
  share*=share;
  return vec4(mix(share*mix(vec3(.93,1.02,.86),vec3(1.),smoothstep(.1,.5,share)),vec3(1.),max(near,over)),near);
}
`;
