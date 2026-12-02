// Adapted from AskAlice/threejs-worldgen's grass-geometry.ts and material.ts
// at a179054f90e714dea7bdb647176996c31ec657eb (Apache-2.0).
// Fieldwork uses metre-scale folded blades and world-space GLSL wind.

export const landscapeWind=[.86,.51];

export function bladeHalfWidth(t) {
  return .5*(1-t)**.75*(.72+.28*Math.min(1,t/.25));
}

export const grassWindGLSL=`
float grassWindHash(vec2 p) {
  vec3 q=fract(vec3(p.xyx)*.1031);
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float grassWindNoise(vec2 p) {
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.0-2.0*f);
  return mix(mix(grassWindHash(i),grassWindHash(i+vec2(1,0)),f.x),
    mix(grassWindHash(i+vec2(0,1)),grassWindHash(i+1.0),f.x),f.y);
}
vec2 grassAirflow(vec2 xz,float t) {
  const vec2 wind=vec2(${landscapeWind.join(',')});
  const vec2 across=vec2(-wind.y,wind.x);
  vec2 advected=xz*.18-wind*t*.41;
  vec2 warp=vec2(sin(advected.y*1.7+t*.23),sin(advected.x*1.3-t*.31))*.35;
  float noise=grassWindNoise(advected+warp)*2.0-1.0;
  float ripple=sin(dot(xz,wind)*1.62-t*2.05);
  float gust=clamp(smoothstep(-.25,.7,noise)*.8+ripple*.2+.1,0.0,1.0);
  float swirl=sin(dot(xz,across)*1.08+t*.697+noise*3.0)*.25*gust;
  return wind*(.13+gust)+across*swirl;
}`;
