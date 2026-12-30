// Light added over the picture. The picture's alpha says how wet the paving is (street-mirror.js), and three's own additive blending
// adds to it: a glow would then dry the road under its whole card, with a hard edge where the card ends.
import {AddEquation,CustomBlending,NormalBlending,OneFactor,OneMinusSrcAlphaFactor,SrcAlphaFactor,ZeroFactor} from 'three';
import {env} from './environment.js';

export const KEEP_WET={blendEquationAlpha:AddEquation,blendSrcAlpha:ZeroFactor,blendDstAlpha:OneFactor};
export const ADD_LIGHT={blending:CustomBlending,blendEquation:AddEquation,blendSrc:SrcAlphaFactor,blendDst:OneFactor,...KEEP_WET};

/** Leaves and wires tell the card by alpha how much of a pixel they cover, and that number stays in the picture: a wet road's mirror
 *  would take every leaf's edge for paving. While something is wet they are blended, colour as it is and alpha toward one; dry, as ever. */
let turned=false;
/** f() with everything of that kind set the other way about, wet when it is dry: what the driver has to have ready by the first drop. */
export function otherwise(f) {turned=true;try {return f();} finally {turned=false;}}
export function neverWet(material) {
  Object.assign(material,{blendEquation:AddEquation,blendSrc:OneFactor,blendDst:ZeroFactor,blendEquationAlpha:AddEquation,blendSrcAlpha:OneFactor,blendDstAlpha:OneMinusSrcAlphaFactor});
  Object.defineProperty(material,'blending',{get:()=>env.uWet.value>.004!==turned?CustomBlending:NormalBlending,set() {},enumerable:true,configurable:true});
  return material;
}
