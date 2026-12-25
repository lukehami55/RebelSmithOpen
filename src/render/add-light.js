// Light added over the picture. The picture's alpha says how wet the paving is (street-mirror.js), and three's own additive blending
// adds to it: a glow would then dry the road under its whole card, with a hard edge where the card ends.
import {AddEquation,CustomBlending,OneFactor,SrcAlphaFactor,ZeroFactor} from 'three';

export const KEEP_WET={blendEquationAlpha:AddEquation,blendSrcAlpha:ZeroFactor,blendDstAlpha:OneFactor};
export const ADD_LIGHT={blending:CustomBlending,blendEquation:AddEquation,blendSrc:SrcAlphaFactor,blendDst:OneFactor,...KEEP_WET};
