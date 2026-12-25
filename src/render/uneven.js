// Nothing out of doors is one tone. One rule for what is built or paved (drives, kerbs, walls, roofs): slow patches of wear, blots in them,
// and a grain that goes before it is finer than a pixel. What is darker is damp, oily or grown over, so greyer and a trifle green; what is
// paler is worn or bleached, so warmer. noise: the name of the shader's own value noise, 0..1. Two or three calls of it a pixel.
export const UNEVEN=noise=>/* glsl */`
vec3 uneven(vec3 c,vec2 p,float px,float much) {
  float v=(${noise}(p*.13+3.)-.5)*.85+(${noise}(p*.61+17.)-.5)*.65;
  if (px<.25) v+=(${noise}(p*2.7+29.)-.5)*.4*(1.-smoothstep(.1,.25,px));
  return c*(1.+v*much)*mix(vec3(1.),v<0.?vec3(.98,1.,.97):vec3(1.03,1.,.95),min(1.,abs(v)*5.*much));
}
`;
