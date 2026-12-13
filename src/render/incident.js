import * as T from 'three';

// World-space emitters. The survival scene leases these during a run.
// Sharing the uniforms keeps streamed streets and already-loaded roads in
// sync without replacing tile materials or changing the weather settings.
export const incident={
  uIncident:{value:0},
  uSignal:{value:new T.Vector4()},
  uSignalColor:{value:new T.Color()},
  uBlaze:{value:new T.Vector4()},
  uFlare:{value:new T.Vector4()},
};
export function resetIncident() {
  incident.uIncident.value=0;
  for (const light of [incident.uSignal,incident.uBlaze,incident.uFlare]) light.value.set(0,0,0,0);
}

export const incidentPars=/* glsl */`
uniform float uIncident;
uniform vec4 uSignal,uBlaze,uFlare;
uniform vec3 uSignalColor;

// An elongated reflection along the projected view ray, broken by the
// street normal. Reject a light below this deck or on the far side of a hill.
float streetLight(vec4 source,vec3 eye,vec3 surface,float grit) {
  vec3 path=source.xyz-surface;
  float range2=dot(path,path);
  if(source.w<.001 || range2>1156. || path.y<-.8 || path.y>9.) return 0.;
  vec2 bearing=normalize(eye.xz+vec2(.00001));
  float beyond=-dot(path.xz,bearing);
  float offset=dot(path.xz,vec2(bearing.y,-bearing.x));
  float spread=.21+.068*max(0.,beyond);
  float across=(offset+.34*spread*grit)/spread;
  float lobe=1./(1.+across*across);
  float grazing=smoothstep(-.4,1.8,beyond)*(1.-smoothstep(13.,32.,beyond));
  float falloff=1./(1.+.17*range2);
  return source.w*(.19*falloff+grazing*lobe*lobe*(.48+.39*grit)/(.85+.012*range2));
}
`;

export const incidentRoad=/* glsl */`
if (uIncident>.001 && length(vViewPosition)<90.) {
  vec3 sight=normalize(cameraPosition-vGround);
  vec2 uvLocal=vGround.xz*uAnchor.xy+uAnchor.zw;
  float distFade=1.-smoothstep(46.,90.,length(vViewPosition));
  float grainFade=1.-smoothstep(.035,.26,max(length(gDx),length(gDy)));
  float ridges=(gNoise(uvLocal*vec2(9.,23.))-.5)*2.*grainFade;
  float erosion=gFbm(uvLocal*.88)+.14*gNoise(uvLocal*4.7)+.04*ridges;
  float pool=smoothstep(.56,.69,erosion);
  float wet=uIncident*distFade;
  #if NUM_RECT_AREA_LIGHTS > 6
    wet*=1.-snowShelter(vGround);
  #endif
  #ifdef SEASON_LIVE
    wet*=1.-smoothstep(.01,.18,snowOpen(vGround));
  #endif
  float gloss=wet*(.16+.84*pool);
  float graze=pow(1.-clamp(sight.y,0.,1.),3.);
  vec3 reflected=mix(vec3(.105,.132,.169),vec3(.33,.203,.151),.5+.5*sight.x);
  #if NUM_RECT_AREA_LIGHTS > 6
    float heading=rectAreaLights[3].color.z;
    float lobe=.5-.5*dot(normalize(sight.xz+.0001),vec2(cos(heading),sin(heading)));
    reflected=mix(rectAreaLights[0].color,rectAreaLights[1].color,lobe*lobe);
    if (pool>.05 && localBox.w>0. && length(vViewPosition)<58.) {
      vec3 ray=vec3(-sight.x,sight.y,-sight.z);
      vec2 hit=localBlock(vGround,normalize(ray+.022*ridges));
      reflected*=mix(vec3(1.),localTint(hit),1.-smoothstep(36.,58.,length(vViewPosition)));
    }
  #endif
  float visibleFilm=1.-min(1.,roadFilm);
  outgoingLight*=1.-visibleFilm*(.24*wet+.22*gloss);
  outgoingLight=mix(outgoingLight,reflected,gloss*(.06+.5*graze)*visibleFilm);
  vec3 streak=uSignalColor*streetLight(uSignal,sight,vGround,ridges);
  streak+=vec3(2.9,.48,.053)*streetLight(uBlaze,sight,vGround,ridges);
  streak+=vec3(.095,1.38,.76)*streetLight(uFlare,sight,vGround,ridges);
  outgoingLight+=streak*gloss*(.44+.56*graze);
}
`;
