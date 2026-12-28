// How the season lies on things. Every lit shader carries these functions (chunks.js); a material that should wear snow,
// meltwater and fallen leaves says so with seasonal(material,kind) and nothing else. Cover follows the same noise of the world
// in every kind and at every distance (it settles to its mean as it shrinks under a pixel), so a yard, the walk beside it and
// the roof above go white together and nothing swims. One comparison a pixel while there is no snow anywhere in sight.
import {env} from './environment.js';
import {leanable} from './season-variants.js';
import {look} from '../core/look.js';

export const KINDS={road:1,lot:2,walk:3,roof:4,thing:5,land:6,wall:7,car:8,bank:9,paint:10,deck:11,marks:12};
/** Lets a Lambert or Standard material take the season. Call before its first use. */
export function seasonal(material,kind) {
  material.defines={...material.defines,SEASON:KINDS[kind] ?? KINDS.thing};
  material.needsUpdate=true;
  return leanable(material);
}

// ?look=leaves: drawn as leaves (ground-materials.js) they lie as drifts; the flat specks do not bear being that thick.
const DRIFTS=look.has('leaves');
const FIELD=/* glsl */`
float snHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float snNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(snHash(i),snHash(i+vec2(1,0)),f.x),mix(snHash(i+vec2(0,1)),snHash(i+vec2(1,1)),f.x),f.y);}
// How readily a spot holds snow, 0..1; px: metres to a pixel.
float snowField(vec2 w,float px){
  float broad=px<9.?mix(snNoise(w*.085+13.),.5,smoothstep(2.5,9.,px)):.5;
  if (px>1.6) return .5+(broad-.5)*.5;
  float mid=mix(snNoise(w*.41+3.),.5,smoothstep(.5,1.6,px)),fine=px<.22?mix(snNoise(w*2.3),.5,smoothstep(.07,.22,px)):.5;
  return broad*.5+mid*.32+fine*.18;
}
// lie: how much snow lies at this height; up: the world normal's y; steep: the slope that sheds it.
float snowCover(float lie,float field,float up,float steep){
  if (lie<=0.) return 0.;
  float k=smoothstep(.3,.58,lie*1.36-.2+(field-.5)*(1.05-.35*lie));
  return k*smoothstep(steep-.14,steep+.16,up+(field-.5)*.22);
}
vec3 snowTone(vec2 w,float dirt){
  return mix(vec3(.79,.825,.87),vec3(.235,.22,.2),dirt);
}
`;
/** For shaders outside the light loop: Object.assign(uniforms,seasonUniforms). */
export const seasonUniforms={uSnow:env.uSnow,uAutumn:env.uAutumn,uLeaf:env.uLeaf,uIce:env.uIce,uBloom:env.uBloom,uWet:env.uWet,uLitter:env.uLitter,uDormant:env.uDormant};
export const SEASON_GLSL=`uniform float uSnow,uAutumn,uLeaf,uIce,uBloom,uWet,uLitter,uDormant;\n${FIELD}`;

/** Appended to lights_pars_begin: the season arrives in lights that shine on nothing (light-field.js, slots 4 to 6). */
export const SEASON_PARS=/* glsl */`
float seasonEdge=99.; // metres in from the edge of the paving, where a material knows it
float seasonFlush=0.; // 1: let into the road, and cleared with it
// Snow of this very hour (weather.js), before a plow has been by: it lies on the road and the walk as on the lawn. Sent with the lights no shader reads as lights.
float snowFresh(){
  #if NUM_DIR_LIGHTS > 2
    return directionalLights[2].color.z;
  #else
    return 0.;
  #endif
}
// How far the wind has gone, as the shadows of clouds do.
vec2 snowWay(){
  #if NUM_DIR_LIGHTS > 2
    return directionalLights[2].color.xy;
  #else
    return vec2(0.);
  #endif
}
#if NUM_RECT_AREA_LIGHTS > 6
// Even the summer build needs dry patches in a downpour.
float snowShelter(vec3 p){
  if (rectAreaLights[3].color.y<.5) return 0.;
  vec2 roof=ceilingAt(ltc_1,rectAreaLights[2].color,p.xz);
  return roof.x*(1.-smoothstep(roof.y-.75,roof.y-.3,p.y));
}
#endif
#if NUM_RECT_AREA_LIGHTS > 6 && defined( SEASON_LEAN )
${FIELD}
// Summer (season-variants.js): what each function gives while nothing lies; the season block (SEASON_APPLY) is not compiled.
float snowOpen(vec3 p){return 0.;}
float snowLie(vec3 p){return 0.;}
vec3 seasonWet(){return rectAreaLights[5].color;}
float seasonDormant(){return rectAreaLights[7].color.z;}
void snowLay(inout vec3 albedo,inout float rough,float cover,vec3 p,float dirt){}
void leafLay(inout vec3 albedo,vec2 w,float px,float share){}
#elif NUM_RECT_AREA_LIGHTS > 6
${FIELD}
#define SEASON_LIVE
// How much lies at this height under open sky.
float snowOpen(vec3 p){
  if (rectAreaLights[6].color.x<.5) return 0.;
  vec3 a=rectAreaLights[4].color;
  float odds=max(a.x+a.y*(p.y-a.z),(p.y-rectAreaLights[6].color.y)/130.);
  return smoothstep(.2,.75,1./(1.+exp(-odds)));
}
float snowLie(vec3 p){
  float lie=snowOpen(p);
  return lie>0.?lie*(1.-snowShelter(p)):0.;
}
vec3 seasonWet(){return rectAreaLights[5].color;}
// How brown the lawns are, 0..1: not the trees' autumn (a mild wet winter keeps turf green, the South's grass browns at frost).
float seasonDormant(){return rectAreaLights[7].color.z;}
// How much more of the sun this point of the snow throws at the eye.
float snGlint=0.;
// Snow laid over what is there. near: no farther than sparkle can be seen.
void snowLay(inout vec3 albedo,inout float rough,float cover,vec3 p,float dirt){
  if (cover<=0.) return;
  vec3 tone=snowTone(p.xz,dirt);
  float d=distance(p,cameraPosition);
  if (d<22. && dirt<.4) {
    // Crystals that face the eye just so; which ones changes as the eye moves. One is a point, about a pixel wide wherever it lies, and it
    // throws back the sun: in shade there are none (chunks.js puts them to the sun's light).
    float cell=exp2(ceil(log2(max(d,2.)*.0011)));vec3 q=p/cell,eye=normalize(cameraPosition-p);
    float g=snHash(mod(floor(q.xz)+floor(q.y)*17.,4096.)),turn=fract(g*71.3+dot(eye,vec3(3.1,5.7,4.3))*1.7);
    snGlint=cover*(1.-dirt*2.5)*step(.99,g)*(1.-smoothstep(.0,.35,abs(turn-.5)))*2.2*(1.-smoothstep(9.,22.,d));
  }
  albedo=mix(albedo,tone,cover);
  rough=mix(rough,.82,cover);
}
// Where wind and rain leave them on a street: a drift against the kerb, a hand to a stride wide, in long stretches with bare ones between
// (in 8 of 15 street photographs of the cold months; the open carriageway had next to none in any).
float leafDrift(vec2 w){return smoothstep(.3,.6,snNoise(w*.06+31.));}
// Leaves lying loose: specks of three colours near, their mean far off; where they lie thick (woods, under big crowns), a carpet of them hides
// the ground. They go from tan and rust to a grey brown over the winter, as the lawns do.
void leafLay(inout vec3 albedo,vec2 w,float px,float share){
  if (share<=.002) return;
  // Under lying snow they are not seen.
  share*=1.-smoothstep(.05,.35,snowOpen(vec3(w.x,cameraPosition.y,w.y)));
  if (share<=.002) return;
  float old=smoothstep(.08,.5,seasonDormant()),far=smoothstep(.03,.12,px),carpet=smoothstep(.4,.9,share)*.88;
  vec3 mean=mix(vec3(.186,.126,.068),vec3(.155,.122,.084),old);
  if (far<1.) {
    vec2 q=w*9.+vec2(snNoise(w*3.1),snNoise(w*3.1+9.))*2.2,id=floor(q);
    vec2 f=fract(q)-.5;
    if (carpet>0.) albedo=mix(albedo,mean*(.58+.84*snNoise(w*8.3)),carpet*smoothstep(.12,.5,snNoise(w*1.3)+.45*carpet)*(1.-far));
    float h=snHash(id),on=step(1.-share,h)*(1.-smoothstep(.34,.46,length(f*vec2(1.,1.5))));
    vec3 leaf=h*31.-floor(h*31.)<.4?vec3(.25,.13,.045):fract(h*31.)<.75?vec3(.29,.2,.07):vec3(.135,.083,.042);
    albedo=mix(albedo,mix(leaf,vec3(dot(leaf,vec3(.4)))*vec3(1.25,.95,.62),old*.6),on*(1.-far));
  }
  albedo=mix(albedo,mean,max(share*.55,carpet*.92)*far);
}
#endif
`;

/** Put before the light loop's material: diffuseColor, and for Standard the roughness, take what lies on them. */
export const SEASON_APPLY=standard=>/* glsl */`
#if defined( SEASON ) && defined( SEASON_LIVE )
// No snow anywhere in sight, nothing wet or lying: the same for every pixel, so all of it is passed by at once (most of the year).
#if SEASON < 4 || SEASON == 9
vec3 sWet=seasonWet();
#elif SEASON == 4 || SEASON == 6 || SEASON == 11
vec3 sWet=vec3(seasonWet().x,0.,0.);
#else
vec3 sWet=vec3(0.);
#endif
if (rectAreaLights[6].color.x>=.5 || sWet.x>.004 || sWet.z>.004)
{
  vec3 sAt=(vec4(-vViewPosition,0.)*viewMatrix).xyz+cameraPosition,sN=(vec4(nonPerturbedNormal,0.)*viewMatrix).xyz;
  // Every screen derivative here, before any branch: inside one, a block of pixels that its edge cuts has none to give (black dots along the edge).
  vec3 sDx=dFdx(-vViewPosition),sDy=dFdy(-vViewPosition);
  float sPx=max(length((vec4(sDx,0.)*viewMatrix).xz),length((vec4(sDy,0.)*viewMatrix).xz))*.7+1e-4;
  float sLie=snowOpen(sAt);
  // One shelter lookup shared by snow and meltwater. A bridge can have a wet deck and a dry road underneath.
  if (sLie>0. || sWet.x>.004) {
    float openSky=1.-snowShelter(sAt);
    sLie*=openSky;
    sWet.x*=openSky;
  }
  if (sLie>0. || sWet.x>.004 || sWet.z>.004)
  {
    float sField=snowField(sAt.xz,sPx),sCover=0.,sNear=1.-smoothstep(.02,.1,sPx),sDirt=0.,sRough=${standard?'roughnessFactor':'1.'};
    #if SEASON == 1 || SEASON == 2
      // Plowed: bare wheel ways with a film of salt, what the blade left along the edge, and thin packed snow on some stretches.
      float sEdge=seasonEdge+(sField-.5)*(SEASON == 2?1.5:.9)+(snNoise(sAt.xz*.13+2.)-.5)*.6;
      float sHeld=snowCover(sLie,sField,sN.y,.4),sSide=(1.-smoothstep(SEASON == 2?.4:.15,SEASON == 2?1.6:.95,sEdge))*smoothstep(.12,.5,sLie);
      float sPacked=smoothstep(.5,.78,snNoise(sAt.xz*.019+5.)*.75+sField*.25)*(SEASON == 2?.55:.38);
      float sNew=sHeld*(1.-smoothstep(.15,.6,sLie))*.5;
      sCover=max(max(sSide,sNew),sPacked*sHeld*smoothstep(.32,.62,sField+.06));
      // Fresh: driven to a thin grey sheet in the lanes, whole toward the edge.
      float sFresh=snowFresh()*sHeld;
      if (sFresh>0.) {
        // Tires draw it out along the way: bands of slush beside bands that still lie, told by how far in from the kerb they are. Farther in, that
        // distance bends with every corner, and bands would curl like marble: there it only lies thicker and thinner.
        float sBand=mix(.5,snNoise(vec2(seasonEdge*4.3,dot(sAt.xz,vec2(.07,.09))))*.6+snNoise(vec2(seasonEdge*11.,dot(sAt.xz,vec2(.21,-.17))+7.))*.4,(1.-smoothstep(1.5,2.9,seasonEdge))*(1.-smoothstep(.12,.5,sPx)));
        sCover=max(sCover,sFresh*mix(clamp(.5+.36*sField+.4*(sBand-.5)+.5*(snNoise(sAt.xz*.31+3.)-.5),0.,1.),.97,sSide));
        // In a snowstorm it runs over the road in low snakes, the way the wind goes.
        float sBlown=smoothstep(.86,1.,snowFresh())*(1.-smoothstep(.1,.5,sPx));
        if (sBlown>0.) {
          vec2 q=vec2(dot(sAt.xz,vec2(.871,.491))+dot(snowWay(),vec2(.871,.491))*670.,dot(sAt.xz,vec2(-.491,.871)));
          q.y+=1.3*snNoise(q*vec2(.16,.3));
          sCover=max(sCover*(1.-.35*sBlown),sBlown*sFresh*smoothstep(.5,.8,snNoise(q*vec2(.22,1.5))*.65+snNoise(q*vec2(.7,4.3)+9.)*.35));
        }
      }
      #if SEASON == 1
        // Paired tire paths relative to the curb. Drop out where the distance channel saturates
        // (4 m), at junction centres and once the tracks fall under a pixel.
        float lateral=abs(seasonEdge-1.83+(sField-.5)*.14);
        float tracks=(1.-smoothstep(.115,.29,abs(lateral-.78)))*(1.-smoothstep(.1,.38,sPx));
        sCover*=1.-.83*(1.-snowFresh())*tracks;
        diffuseColor.rgb*=1.-.24*tracks*sLie*(1.-snowFresh());
      #endif
      sDirt=mix(mix(.25,.55,smoothstep(.2,.9,sSide))*(.7+.6*sField),.06+.16*(1.-sField),sFresh);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.22,.215,.205),.26*sLie*(1.-sWet.x*.75)*(.6+.8*sField));
      if (sWet.z>.004 && sLie<.35) leafLay(diffuseColor.rgb,sAt.xz,sPx,sWet.z*(${DRIFTS?'.012+leafDrift(sAt.xz)*(.2*(1.-smoothstep(.0,1.4,seasonEdge))+1.2*(1.-smoothstep(.05,.25+.6*snNoise(sAt.xz*1.3+5.),seasonEdge)))':'.015+.5*(1.-smoothstep(.0,1.5,seasonEdge))*smoothstep(.3,.65,snNoise(sAt.xz*.06+31.))'})*(1.-sCover));
    #elif SEASON == 3
      // Shovelled, by some more than others.
      float sCare=smoothstep(.4,.6,snNoise(sAt.xz*.043+71.));
      float sHeld=snowCover(sLie,sField,sN.y,.4);
      sCover=sHeld*mix(mix(smoothstep(.5,.72,sField)*.75,.94,sCare*smoothstep(.1,.5,sLie)),.95,snowFresh());
      // What a shovel leaves ends in an edge a hand wide at most, ragged with crumbs, not in a mist.
      if (sNear>0. && sCover>0.) sCover=mix(sCover,.95*smoothstep(.32,.56,sCover+(snNoise(sAt.xz*11.)*.6+snNoise(sAt.xz*31.)*.4-.5)*.34),sNear);
      sDirt=.1+.16*sField;
      if (sWet.z>.004 && sLie<.35) leafLay(diffuseColor.rgb,sAt.xz,sPx,sWet.z*.16*smoothstep(.35,.7,snNoise(sAt.xz*.06+31.))*(1.-sCover));
    #elif SEASON == 9
      // Curb and gutter: the bank the plow leaves.
      sCover=snowCover(sLie,.5+(sField-.5)*.7,sN.y,-.2)*smoothstep(.16,.42,sField+sLie*.3);
      // The blade and the salt bare the curb in stretches, fewer when the winter is deep, and what stays is grey with the road.
      if (sCover>0.) {
        float sLeft=mix(snNoise(sAt.xz*.8+19.),.5,smoothstep(.35,1.1,sPx))*.65+mix(snNoise(sAt.xz*4.3+23.),.5,smoothstep(.05,.2,sPx))*.35,sSoft=mix(.2,.05,sNear);
        sCover*=smoothstep(.5-sSoft,.5+sSoft,sLeft+.2*smoothstep(.45,1.,sLie)-.05);
      }
      // Fresh snow lies on it as on the lawn beside.
      sCover=max(sCover,.96*snowFresh()*snowCover(sLie,sField,sN.y,.15));
      sDirt=mix((.4+.45*smoothstep(.35,.75,snNoise(sAt.xz*1.3+7.)))*(.7+.6*sField),.06,snowFresh());
      if (sWet.z>.004 && sLie<.35) leafLay(diffuseColor.rgb,sAt.xz,sPx,sWet.z*(${DRIFTS?'.1+1.1*leafDrift(sAt.xz)*smoothstep(.1,.5,snNoise(sAt.xz*1.3+5.))':'.42*smoothstep(.3,.65,snNoise(sAt.xz*.06+31.))'})*(1.-sCover)*smoothstep(.6,.9,sN.y));
    #elif SEASON == 4
      // South-facing pitches shed first during thaw. Keep level roofs and the shaded pitch cooler.
      float sMelt=sWet.x*max(0.,sN.z);
      sCover=snowCover(sLie*(1.-.36*sMelt),.5+(sField-.5)*.75+.07,sN.y,.46+.17*sMelt);
    #elif SEASON == 6
      sCover=snowCover(sLie,sField,sN.y,.4);
      // Gravel at a plowed edge mixes into the snow. Break up the bank
      // on the same world-space field as the paving, exposing more grit
      // on a slope. Ground without a measured edge has seasonEdge = 99.
      if (sCover>0. && seasonEdge<2.4) {
        float scuff=1.-smoothstep(.08,1.45,seasonEdge+1.35*(sField-.5));
        float bank=scuff*(1.-smoothstep(.27,.68,sField));
        sDirt=.17*scuff+.39*bank;
        sCover*=1.-bank*(.23+.37*(1.-smoothstep(.76,1.,sN.y)));
      }
    #elif SEASON == 11
      // Decks, docks, platforms: trodden.
      sCover=snowCover(sLie,sField-.04,sN.y,.5);sDirt=.04;
    #elif SEASON == 7
      sCover=snowCover(sLie,.5,sN.y,.8);
    #elif SEASON == 8
      sCover=seasonCar<.1?0.:snowCover(clamp(sLie*(.5+.7*seasonCar),0.,1.),.5+(sField-.5)*.5,sN.y,.42);
    #elif SEASON == 12
      diffuseColor.a*=1.-snowCover(sLie,sField,1.,.4);
    #elif SEASON == 10
      // Paint goes under with the road it is on.
      diffuseColor.a*=1.-.8*max(snowCover(sLie,sField,1.,.4)*(1.-smoothstep(.15,.6,sLie))*.5,smoothstep(.5,.78,snNoise(sAt.xz*.019+5.)*.75+sField*.25)*.38*snowCover(sLie,sField,1.,.4)*smoothstep(.32,.62,sField+.06));
      diffuseColor.a*=1.-max(.22*sLie,.86*snowFresh()*snowCover(sLie,sField,1.,.4));
    #else
      sCover=snowCover(sLie,.5+(sField-.5)*.5,sN.y,.62);
      // A manhole cover is plowed and driven over like the road round it.
      if (seasonFlush>.5) {sCover=snowCover(sLie,sField,sN.y,.4)*max((1.-smoothstep(.15,.6,sLie))*.5,smoothstep(.5,.78,snNoise(sAt.xz*.019+5.)*.75+sField*.25)*.38*smoothstep(.32,.62,sField+.06));sCover=max(sCover,.8*snowFresh()*snowCover(sLie,sField,sN.y,.4));sDirt=.3;}
    #endif
    #if SEASON != 10 && SEASON != 12
    if (sWet.x>.004) {
      // Water collects first in the same hollows that held snow. Dirty banks turn to slush.
      float sFilm=sWet.x*(.42+.58*smoothstep(.26,.7,sField))*smoothstep(.18,.86,sN.y);
      #if SEASON < 4 || SEASON == 11
        #if SEASON == 1
          // A wet carriageway keeps a thin continuous film. The same
          // troughs pool after hard rain, without blotting out the lamp.
          sFilm=mix(sFilm,sWet.x,.35*smoothstep(.8,.98,sN.y));
        #endif
        lampFilm=sFilm*(1.-sCover);
      #endif
      float sSlush=sWet.x*smoothstep(.04,.42,sDirt);
      sDirt+=.23*sSlush;
      #if SEASON == 6
        diffuseColor.rgb*=1.-.25*sFilm;
      #else
        diffuseColor.rgb*=1.-.42*sFilm;
        // Lambert paving has no specular term. Use the existing horizon radiance at glancing angles.
        ${standard?'roughnessFactor=sRough=mix(sRough,min(.32,sRough),sFilm);':`
        float grazing=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
        totalEmissiveRadiance+=rectAreaLights[0].color*(.012+.14*pow4(grazing))*sFilm*(1.-sCover+.35*sCover*sSlush);
        `}
      #endif
    }
    // The lumps' slope: taken where the lie begins it may be nothing to go by, so anything wild is let go.
    float sH=sField*.05*(1.-smoothstep(.03,.12,sPx)),sHx=dFdx(sH),sHy=dFdy(sH);
    sHx=abs(sHx)<.02?sHx:0.;sHy=abs(sHy)<.02?sHy:0.;
    if (sCover>0.) {
      snowLay(diffuseColor.rgb,sRough,sCover,sAt,clamp(sDirt,0.,1.));
      // The underlying field still shows through unbroken snow, even beyond the range of bumps.
      diffuseColor.rgb*=1.+sCover*(sField-.58)*.27;
      sRough-=.33*sCover*sWet.x*smoothstep(.05,.55,sDirt);
      // Snow fills the grain under it and has a soft surface of its own.
      // Its soft lumps, bumped from the same field by screen derivatives: no more noise to look up.
      vec3 sN0=nonPerturbedNormal;
      if (sPx<.12) {
        vec3 r1=cross(sDy,sN0),r2=cross(sN0,sDx);
        float det=dot(sDx,r1);
        if (abs(det)>1e-12) sN0=normalize(abs(det)*sN0-sign(det)*(sHx*r1+sHy*r2));
      }
      normal=normalize(mix(normal,sN0,sCover));
      ${standard?'roughnessFactor=sRough;metalnessFactor*=1.-sCover;':''}
    }
    #endif
  }
}
#elif defined( SEASON ) && defined( SEASON_LEAN ) && NUM_RECT_AREA_LIGHTS > 6 && SEASON != 10 && SEASON != 12
// Summer: never taken (lean is only drawn with no snow in sight), but while a branch may change the normal the compiler treats it as
// the full build does, to the last bit (without it one pixel in a million differed by one step).
if (rectAreaLights[6].color.x>=.5) normal=normalize(mix(normal,nonPerturbedNormal,.5));
#if SEASON < 4 || SEASON == 11
if (seasonWet().x>.004 && rectAreaLights[3].color.x>.5) {
  vec3 sAt=(vec4(-vViewPosition,0.)*viewMatrix).xyz+cameraPosition;
  lampFilm=seasonWet().x*(1.-snowShelter(sAt));
}
#endif
#endif
`;
