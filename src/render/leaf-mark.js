// Leaves tell the ambient occlusion pass (n8ao, High) to leave them alone: a pixel full of leaf has an alpha of two. To the card anything from one up
// is the whole pixel, to a wet road's mirror it is dry, and the pass itself hands on no more than one. While something is wet leaves are blended
// (add-light.js neverWet) and two would come to nothing: no mark then.
import {env} from './environment.js';

const WET=.004;
export const dry=()=>env.uWet.value<=WET;
/** The last lines of the shader of leaves, near and far; its uniforms. */
export const LEAF_MARK=`
if (leafWet<=${WET} && gl_FragColor.a>=1. && vegLeaf>.5) gl_FragColor.a=2.;`,MARK_UNIFORMS={leafWet:env.uWet};
const READ='vec4 sceneTexel = texture2D(sceneDiffuse, vUv);',LAST='finalAo = mix(finalAo, 1.0, fogFactor);';
/** The shader that lays the occlusion over the picture, with leaves spared. */
export function spareLeaves(shader) {
  if (!shader.includes(READ) || !shader.includes(LAST)) throw new Error('n8ao has another shader now');
  return shader.replace(READ,READ+'\nfloat ofLeaf=clamp(sceneTexel.a-1.,0.,1.);sceneTexel.a=min(sceneTexel.a,1.);').replace(LAST,'finalAo=mix(finalAo,1.,max(fogFactor,ofLeaf));');
}
