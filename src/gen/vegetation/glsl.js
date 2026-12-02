// Shader pieces shared by every vegetation material, so all tiers are lit, tinted
// and faded by exactly the same code.

// Instances are read straight from InstancePacket rows (STRIDE 12).
export const INSTANCE=`
attribute vec4 iPlace;
attribute vec4 iScale;
attribute vec4 iTint;
`;

// Interleaved gradient noise: fixed to the screen, offset per plant so a wood does not fade in one pattern.
export const DITHER=`
float vegNoise(vec2 p,float seed) {return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))+seed*.61803);}
`;

// Tier visibility. Distances are stretched for tall plants and shortened for small
// ones; lod.js computes the same number when it fills the instance lists.
export const FADE_VERTEX=`
uniform vec3 uEye;
uniform vec4 uRange;
uniform vec2 uSize;
float vegStretch(float scaleY) {return clamp(uSize.x*scaleY/uSize.y,.5,1.3);}
vec2 vegFade(vec3 root,float scaleY) {
  float d=distance(uEye,root)/vegStretch(scaleY);
  return vec2(uRange.y>0.?smoothstep(uRange.x,uRange.y,d):1.,uRange.w>0.?1.-smoothstep(uRange.z,uRange.w,d):1.);
}
`;
// x = appearing, y = leaving. Complementary tests: at any pixel exactly one of two overlapping tiers draws.
export const FADE_FRAGMENT=`
void vegDither(vec2 fade,float seed) {
  if (fade.x>=1. && fade.y>=1.) return;
  float n=vegNoise(gl_FragCoord.xy,seed);
  if (n<1.-fade.x || n>=fade.y) discard;
}
`;

// Sky light as six directions measured once from scene.environment (ambient.js):
// per-pixel environment lookups cost a third of the foliage pass on integrated graphics.
export const AMBIENT=`
uniform vec3 uSky[6];
vec3 vegSky(vec3 n) {
  vec3 q=n*n;
  return q.x*(n.x<0.?uSky[1]:uSky[0])+q.y*(n.y<0.?uSky[3]:uSky[2])+q.z*(n.z<0.?uSky[5]:uSky[4]);
}
`;

// Leaf lighting: wrapped diffuse on a bent normal, light through the leaf toward
// the viewer, occlusion by depth in the crown, and a floor so nothing goes black.
export const LIGHT=`
vec3 vegThrough=vec3(0.);
float vegAo=1.;
float vegLeaf=0.;
vec3 vegIrradiance=vec3(0.);
uniform vec3 uMinAmbient;
void RE_Direct_Veg(const in IncidentLight directLight,const in vec3 geometryPosition,const in vec3 geometryNormal,const in vec3 geometryViewDir,
    const in vec3 geometryClearcoatNormal,const in LambertMaterial material,inout ReflectedLight reflectedLight) {
  float nl=dot(geometryNormal,directLight.direction);
  float lit=mix(saturate(nl),pow2(saturate((nl+.42)/1.42))*.9+.1*saturate(nl),vegLeaf);
  reflectedLight.directDiffuse+=directLight.color*lit*(.2+.8*vegAo)*BRDF_Lambert(material.diffuseColor);
  float toward=saturate(dot(geometryViewDir,-directLight.direction)),thru=saturate(.55-.6*nl);
  reflectedLight.directDiffuse+=directLight.color*RECIPROCAL_PI*vegThrough*(.16+.84*vegAo)*thru*(.26+.7*pow3(toward));
}
void RE_IndirectDiffuse_Veg(const in vec3 irradiance,const in vec3 geometryPosition,const in vec3 geometryNormal,const in vec3 geometryViewDir,
    const in vec3 geometryClearcoatNormal,const in LambertMaterial material,inout ReflectedLight reflectedLight) {
  vec3 sky=max((irradiance+vegIrradiance)*1.15,uMinAmbient)*(.46+.54*vegAo);
  // Sunlight scattered from leaf to leaf reaches shaded crowns too: a shadow map alone makes them black.
#if NUM_DIR_LIGHTS > 0
  sky+=directionalLights[0].color*mix(.45,1.,vegLeaf)*(.07+.17*vegAo)*(.7+.3*geometryNormal.y);
#endif
  reflectedLight.indirectDiffuse+=sky*BRDF_Lambert(material.diffuseColor+vegThrough*.3);
}
#undef RE_Direct
#undef RE_IndirectDiffuse
#define RE_Direct RE_Direct_Veg
#define RE_IndirectDiffuse RE_IndirectDiffuse_Veg
`;

/** Leaf colour from texture, instance tint and depth in the crown. */
export const LEAF_COLOUR=`
vec3 vegColour(vec3 texel,vec3 tint,float leaf,float ao,float patchy) {
  vec3 leafy=texel*tint*mix(vec3(.9,.96,.86),vec3(1.07,1.03,.94),ao)*(1.+patchy*vec3(.12,.06,-.05));
  // Summer leaves in full sun read darker and greyer than their scans.
  leafy=mix(vec3(dot(leafy,vec3(.2126,.7152,.0722))),leafy,.8)*vec3(.82,.8,.92);
  return mix(texel*mix(vec3(1.),tint,.15),leafy,leaf);
}
`;
