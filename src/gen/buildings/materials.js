// Main-thread materials, keyed by packet material name.
// uNight (0 day .. 1 night) is the world's own unless one is given.
import * as THREE from 'three';
import {emblemMaterial} from '../brands/emblem-atlas.js';
import {wallMaterial} from './shaders/wall.js';
import {roofMaterial} from './shaders/roof.js';
import {openingMaterial} from './shaders/opening.js';
import {facadeMaterial} from './shaders/facade.js';
import {trimMaterial,detailMaterial,propMaterial,porchLit} from './shaders/trim.js';
import {farMaterial} from './shaders/far.js';
import {surfaceMaterial} from './shaders/common.js';
import {GLYPHS,ATLAS} from './glyphs.js';
import {env} from '../../render/environment.js';
import {uAnchor} from '../../render/anchor.js';

// Lettering atlas, drawn once. Glyph advances are fixed in glyphs.js so workers can lay text out.
function glyphTexture() {
  const c=document.createElement('canvas');
  c.width=ATLAS.columns*ATLAS.cell;c.height=ATLAS.rows*ATLAS.cell;
  const g=c.getContext('2d');
  g.fillStyle='#000';g.fillRect(0,0,c.width,c.height);
  g.textBaseline='alphabetic';g.textAlign='center';g.globalCompositeOperation='lighter';
  // Bold in red; a book weight in green for painted lettering (u past 1 picks it).
  for (const [weight,colour] of [[700,'#f00'],[500,'#0f0']]) {
    g.fillStyle=colour;g.font=`${weight} ${ATLAS.cell*.8}px Arial, Helvetica, sans-serif`;
    [...GLYPHS].forEach((ch,i)=>{
      const x=(i%ATLAS.columns+.5)*ATLAS.cell,y=(Math.floor(i/ATLAS.columns)+.82)*ATLAS.cell;
      g.fillText(ch,x,y,ATLAS.cell*.92);
    });
  }
  const t=new THREE.CanvasTexture(c);
  t.colorSpace=THREE.NoColorSpace;t.anisotropy=8;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;
  return t;
}
function signMaterial(uniforms) {
  return surfaceMaterial('sign',{uniforms:{...uniforms,uGlyphs:{value:glyphTexture()}},
    options:{polygonOffset:true,polygonOffsetFactor:0,polygonOffsetUnits:-8},
    vertexPars:'varying vec2 vUV2;\n',vertexMain:'vUV2=uv;\n',
    pars:'varying vec2 vUV2;\nuniform sampler2D uGlyphs;\n',
    surface:/* glsl */`
{
  float a=vUV2.x>1.?texture2D(uGlyphs,vUV2-vec2(1.,0.)).g:texture2D(uGlyphs,vUV2).r;
  if (a<.45) discard;
  diffuseColor.rgb=vTone;
  gRough=.45;
  gEmissive=vTone*uNight*1.6;
}`});
}

export function createBuildingMaterials({uniforms={}}={}) {
  const u={uNight:uniforms.uNight ?? env.uNight,uHour:uniforms.uHour ?? env.uHour,uTime:uniforms.uTime ?? env.uTime,uAnchor};
  return {bldgWall:porchLit(wallMaterial(u)),bldgRoof:roofMaterial(u),bldgOpening:porchLit(openingMaterial(u)),bldgFacade:facadeMaterial(u),
    bldgTrim:porchLit(trimMaterial(u)),bldgDetail:porchLit(detailMaterial(u)),bldgSign:signMaterial(u),bldgEmblem:emblemMaterial(u),bldgFar:farMaterial(u),
    bldgPropFine:propMaterial('fine',u,120),bldgPropLarge:propMaterial('large',u,520)};
}
export const createBuildingsMaterials=createBuildingMaterials;
