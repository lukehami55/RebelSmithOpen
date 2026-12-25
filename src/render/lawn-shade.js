// What grows in a lawn besides its grass, read alike by the ground (ground-materials.js) and the blades standing on it (gen/vegetation/grass.js):
// clover in patches, thin and worn spots, weeds, more of all of them the less a lawn is cared for. n: metres in the frame fixed on the Earth.
export const LAWN_GLSL=/* glsl */`
float lwHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float lwNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(lwHash(i),lwHash(i+vec2(1,0)),f.x),mix(lwHash(i+vec2(0,1)),lwHash(i+vec2(1,1)),f.x),f.y);}
// x clover, y thin, z how weedy, w how well kept; crown: 0..1 under leafy trees
vec4 lawnMix(vec2 n,float crown){
  float care=smoothstep(.3,.7,lwNoise(n*.023+3.));
  float a=lwNoise(n*.31+40.)*.6+lwNoise(n*1.13+9.)*.4,b=lwNoise(n*.24+80.)*.5+lwNoise(n*.87+21.)*.32+lwNoise(n*2.9+5.)*.18;
  return vec4(smoothstep(0.,.09,a-mix(.6,.8,care)),smoothstep(0.,.2,b-mix(.62,.8,care)+.05*crown),1.-care,care);
}
// How many heads of clover (x) and dandelions (y) stand open, by days since leaf-out.
vec2 lawnBloom(float day){return vec2(smoothstep(28.,46.,day)*(1.-smoothstep(120.,165.,day)),smoothstep(-6.,6.,day)*(1.-.88*smoothstep(26.,48.,day))*(1.-smoothstep(150.,190.,day)));}
`;
