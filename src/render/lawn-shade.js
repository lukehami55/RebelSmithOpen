// What grows in a lawn besides its grass, read alike by the ground (ground-materials.js) and the blades standing on it (gen/vegetation/grass.js):
// clover in patches, thin and worn spots, weeds, more of all of them the less a lawn is cared for. n: metres in the frame fixed on the Earth.
// Whose lawn it is: gen/vegetation/lawn-marks.js gives the ground round every house one of KINDS ways it is kept and one of TURNS ways it
// is mown, in the bytes of the cover's shore channel that mean "no water near" (LOT and up; 255: nobody's, a park or a verge).
import {look} from '../core/look.js';

export {LOT,KINDS,TURNS} from '../core/lawn-code.js';
export const LAWN_GLSL=/* glsl */`
float lwHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float lwNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(lwHash(i),lwHash(i+vec2(1,0)),f.x),mix(lwHash(i+vec2(0,1)),lwHash(i+vec2(1,1)),f.x),f.y);}
// x clover, y thin, z how weedy, w how well kept; crown: 0..1 under leafy trees
vec4 lawnMix(vec2 n,float crown,float lot){
  // Fed, ordinary, dry, weedy, worn: how each keeps it against what the noise says of the neighbourhood.
  float care=clamp(smoothstep(.3,.7,lwNoise(n*.023+3.))+(lot<0.?0.:lot<9.?.5:lot<18.?0.:lot<27.?-.1:lot<36.?-.55:-.3),0.,1.);
  float a=lwNoise(n*.31+40.)*.6+lwNoise(n*1.13+9.)*.4,b=lwNoise(n*.24+80.)*.5+lwNoise(n*.87+21.)*.32+lwNoise(n*2.9+5.)*.18;
  return vec4(smoothstep(0.,.09,a-mix(.6,.8,care)),smoothstep(0.,.2,b-mix(.62,.8,care)+.17*crown+(lot>=36.?.17:lot>=27.?.03:0.)),1.-care,care);
}
// How each is kept shows from the pavement as well: how high it is cut (against the common lawn), how much of it goes to rest in winter (fed
// turf and cool grasses stay green beside a neighbour's straw), how many of the fallen leaves lie on, how far feet wear its edge.
float lawnCut(float lot){return lot<0.?1.:lot<9.?1.16:lot<18.?1.:lot<27.?.74:lot<36.?1.75:.6;}
float lawnRest(float lot,float rest){return 1.-pow(max(1.-rest,.0001),lot<0.?1.3:lot<9.?.8:lot<18.?2.4:lot<27.?4.:lot<36.?1.6:3.);}
float lawnLeaves(float lot){return lot<0.?1.:lot<9.?.15:lot<18.?.8:lot<27.?1.1:lot<36.?1.9:1.6;}
float lawnEdge(float lot){return lot<0.?0.:lot<9.?-.3:lot<18.?0.:lot<27.?.07:lot<36.?.05:.2;}
// The lawn's own colour, against its neighbours'. rest: 0 growing, 1 at rest, when straw is straw.
vec3 lawnTone(float lot,float rest){
  vec3 t=lot<0.?vec3(1.):lot<9.?vec3(.7,.92,.68):lot<18.?vec3(1.02,1.01,.99):lot<27.?vec3(1.36,1.17,1.):lot<36.?vec3(.86,1.02,.76):vec3(1.3,1.1,.98);
${look.has('worn')?'  t=mix(vec3(1.),t,.55); // seen from above, neighbours differ by a shade, not by a season\n':''}  return mix(t,vec3(1.)+(t-1.)*vec3(.55,.5,.4),rest);
}
// How far a mown place has gone to straw at the tips while all about it grows, 0..1, by whose it is and patch by patch. Of twenty lawns
// photographed in July and August where it rains, twelve were one deep green, four thinner, four tipped with straw; of twenty-five strips, banks
// and medians along streets, which nobody waters, twenty were duller than a kept lawn and six as much straw as green.
float lawnTipped(vec2 n,float lot){
  float by=lwNoise(n*.019+71.),much=lot<0.?mix(.06,.66,smoothstep(.2,.8,by)):lot<9.?.02:lot<18.?.22*smoothstep(.35,.7,by):lot<27.?.42:lot<36.?.2:.46;
  return min(.8,much*(.25+1.5*smoothstep(.2,.8,lwNoise(n*.43+13.)*.55+lwNoise(n*1.7+4.)*.45)));
}
// Mower stripes: blades laid from the eye are paler than those laid toward it, so they show looking along them and fade looking across.
// eye: from the point to the eye, flat and of length one; px: metres a pixel covers there.
float lawnStripe(vec2 n,float lot,vec2 eye,float px){
  float turn=mod(lot,9.),much=lot<0.?0.:lot<9.?1.:lot<18.?.3*step(4.5,turn):lot<36.?0.:.22;
  if (much<=0. || px>.7) return 0.;
  float a=turn*.349,c=cos(a),s=sin(a);
  float wave=sin((dot(n,vec2(c,s))+.16*sin(dot(n,vec2(-s,c))*.21))*3.);
  return much*clamp(wave*1.8,-1.,1.)*(.06+.13*dot(eye,vec2(-s,c)))*(1.-smoothstep(.25,.7,px));
}
// How many heads of clover (x) and dandelions (y) stand open, by days since leaf-out.
vec2 lawnBloom(float day){return vec2(smoothstep(28.,46.,day)*(1.-smoothstep(120.,165.,day)),smoothstep(-6.,6.,day)*(1.-.88*smoothstep(26.,48.,day))*(1.-smoothstep(150.,190.,day)));}
`;
