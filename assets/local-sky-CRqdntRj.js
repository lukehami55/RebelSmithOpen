import{e as E}from"./environment-ChF6lM4V.js";import{t as D,n as K,u as Y,L as U}from"./three.core-DSq6A77I.js";const J=["lawns","leaves","walls","worn","flecks","shade","deep","lens","meter","film","chroma","cast","sky","tone"],Z={all:J,camera:["lens","meter","film","chroma","cast","sky","tone"]};function j(e){const i=new URLSearchParams(e??""),o=new Set;if(i.has("qa"))for(const v of(i.get("look")??"").split(",").filter(Boolean)){const s=v[0]==="-",r=s?v.slice(1):v;for(const t of Z[r]??[r])s?o.delete(t):o.add(t)}return o}const R=j(typeof document>"u"?"":globalThis.location?.search),q={bark:.8,leaf:.7,leafhue:.57,sunhue:1,needle:1.36,brush:1.34,lawn:.55,green:.8,thin:.95,road:.68,concrete:.6,paint:.76,cloud:.42},Q={leaf:.69,leafhue:.68,sunhue:.68,needle:1.24,brush:1.22};function X(e,i=j(e)){const o=new URLSearchParams(e??""),v=o.has("qa")?Object.fromEntries((o.get("tone")??"").split(",").map(s=>s.split(":")).filter(([s,r])=>s in q&&Number.isFinite(parseFloat(r))).map(([s,r])=>[s,parseFloat(r)])):{};return Object.fromEntries(Object.entries(q).map(([s,r])=>[s,i.has("tone")?v[s]??r:Q[s]??1]))}const O=X(typeof document>"u"?"":globalThis.location?.search),le=O.lawn===1&&O.green===1?"":`vec3 turfTone(vec3 c,float rest) {return c*mix(mix(${O.thin.toFixed(3)},${O.lawn.toFixed(3)},rest),${O.green.toFixed(3)},smoothstep(0.,.14,(c.g-c.r)/max(c.g,1e-4)));}
`,he=()=>{const e=typeof document<"u"?new URLSearchParams(globalThis.location?.search??"").get("roadlook")??"":"";return R.has("worn")?(e||"islands,wear")+",worn":e},k=new Set,W=new WeakMap,ee=e=>e===10||e===12?e:5;function G(e){e.defines&&"SEASON_LEAN"in e.defines||(W.set(e,e.defines?.SEASON),e.defines={...e.defines,SEASON_LEAN:""},e.defines.SEASON!==void 0&&(e.defines.SEASON=ee(e.defines.SEASON)),e.needsUpdate=!0)}function $(e){if(!e.defines||!("SEASON_LEAN"in e.defines))return;const i={...e.defines};delete i.SEASON_LEAN,W.get(e)!==void 0&&(i.SEASON=W.get(e)),e.defines=i,e.needsUpdate=!0}let z="lean";const se=e=>e.wet===0&&e.autumn===0&&e.litter===0&&e.dormant===0&&Math.max(e.snow,e.hills)<=.002&&(!V||e.leaf===1&&e.bloom===0);let V=!1;function oe(e,i="season"){return i==="leaf"&&(V=!0),z==="lean"&&(e.defines&&delete e.defines.SEASON_LEAN,G(e)),k.has(e)||(k.add(e),e.addEventListener("dispose",function o(){k.delete(e),e.removeEventListener("dispose",o)})),e}const fe=()=>z!=="full";function ce(e,i=()=>!0){for(const o of k)i(o)&&(e?G:$)(o)}function de(){if(z!=="full"){z="full";for(const e of k)$(e)}}const ue=e=>z==="full"||se(e),I={road:1,lot:2,walk:3,roof:4,thing:5,land:6,wall:7,car:8,bank:9,paint:10,deck:11,marks:12};function me(e,i){return e.defines={...e.defines,SEASON:I[i]??I.thing},e.needsUpdate=!0,oe(e)}const B=R.has("leaves"),_=`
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
`,pe={uSnow:E.uSnow,uAutumn:E.uAutumn,uLeaf:E.uLeaf,uIce:E.uIce,uBloom:E.uBloom,uWet:E.uWet,uLitter:E.uLitter,uDormant:E.uDormant},ve=`uniform float uSnow,uAutumn,uLeaf,uIce,uBloom,uWet,uLitter,uDormant;
${_}`,xe=`
float seasonEdge=99.; // metres in from the edge of the paving, where a material knows it
float seasonFlush=0.; // 1: let into the road, and cleared with it
#if NUM_RECT_AREA_LIGHTS > 6
// Even the summer build needs dry patches in a downpour.
float snowShelter(vec3 p){
  if (rectAreaLights[3].color.y<.5) return 0.;
  vec2 roof=ceilingAt(ltc_1,rectAreaLights[2].color,p.xz);
  return roof.x*(1.-smoothstep(roof.y-.75,roof.y-.3,p.y));
}
#endif
#if NUM_RECT_AREA_LIGHTS > 6 && defined( SEASON_LEAN )
${_}
// Summer (season-variants.js): what each function gives while nothing lies; the season block (SEASON_APPLY) is not compiled.
float snowOpen(vec3 p){return 0.;}
float snowLie(vec3 p){return 0.;}
vec3 seasonWet(){return rectAreaLights[5].color;}
float seasonDormant(){return rectAreaLights[7].color.z;}
void snowLay(inout vec3 albedo,inout float rough,float cover,vec3 p,float dirt){}
void leafLay(inout vec3 albedo,vec2 w,float px,float share){}
#elif NUM_RECT_AREA_LIGHTS > 6
${_}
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
`,we=e=>`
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
    float sField=snowField(sAt.xz,sPx),sCover=0.,sNear=1.-smoothstep(.02,.1,sPx),sDirt=0.,sRough=${e?"roughnessFactor":"1."};
    #if SEASON == 1 || SEASON == 2
      // Plowed: bare wheel ways with a film of salt, what the blade left along the edge, and thin packed snow on some stretches.
      float sEdge=seasonEdge+(sField-.5)*(SEASON == 2?1.5:.9)+(snNoise(sAt.xz*.13+2.)-.5)*.6;
      float sHeld=snowCover(sLie,sField,sN.y,.4),sSide=(1.-smoothstep(SEASON == 2?.4:.15,SEASON == 2?1.6:.95,sEdge))*smoothstep(.12,.5,sLie);
      float sPacked=smoothstep(.5,.78,snNoise(sAt.xz*.019+5.)*.75+sField*.25)*(SEASON == 2?.55:.38);
      float sNew=sHeld*(1.-smoothstep(.15,.6,sLie))*.5;
      sCover=max(max(sSide,sNew),sPacked*sHeld*smoothstep(.32,.62,sField+.06));
      #if SEASON == 1
        // Paired tire paths relative to the curb. Drop out where the distance channel saturates
        // (4 m), at junction centres and once the tracks fall under a pixel.
        float lateral=abs(seasonEdge-1.83+(sField-.5)*.14);
        float tracks=(1.-smoothstep(.115,.29,abs(lateral-.78)))*(1.-smoothstep(.1,.38,sPx));
        sCover*=1.-.83*tracks;
        diffuseColor.rgb*=1.-.24*tracks*sLie;
      #endif
      sDirt=mix(.25,.55,smoothstep(.2,.9,sSide))*(.7+.6*sField);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.22,.215,.205),.26*sLie*(1.-sWet.x*.75)*(.6+.8*sField));
      if (sWet.z>.004 && sLie<.35) leafLay(diffuseColor.rgb,sAt.xz,sPx,sWet.z*(${B?".012+leafDrift(sAt.xz)*(.2*(1.-smoothstep(.0,1.4,seasonEdge))+1.2*(1.-smoothstep(.05,.25+.6*snNoise(sAt.xz*1.3+5.),seasonEdge)))":".015+.5*(1.-smoothstep(.0,1.5,seasonEdge))*smoothstep(.3,.65,snNoise(sAt.xz*.06+31.))"})*(1.-sCover));
    #elif SEASON == 3
      // Shovelled, by some more than others.
      float sCare=smoothstep(.4,.6,snNoise(sAt.xz*.043+71.));
      float sHeld=snowCover(sLie,sField,sN.y,.4);
      sCover=sHeld*mix(smoothstep(.5,.72,sField)*.75,.94,sCare*smoothstep(.1,.5,sLie));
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
      sDirt=(.4+.45*smoothstep(.35,.75,snNoise(sAt.xz*1.3+7.)))*(.7+.6*sField);
      if (sWet.z>.004 && sLie<.35) leafLay(diffuseColor.rgb,sAt.xz,sPx,sWet.z*(${B?".1+1.1*leafDrift(sAt.xz)*smoothstep(.1,.5,snNoise(sAt.xz*1.3+5.))":".42*smoothstep(.3,.65,snNoise(sAt.xz*.06+31.))"})*(1.-sCover)*smoothstep(.6,.9,sN.y));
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
      diffuseColor.a*=1.-.22*sLie;
    #else
      sCover=snowCover(sLie,.5+(sField-.5)*.5,sN.y,.62);
      // A manhole cover is plowed and driven over like the road round it.
      if (seasonFlush>.5) {sCover=snowCover(sLie,sField,sN.y,.4)*max((1.-smoothstep(.15,.6,sLie))*.5,smoothstep(.5,.78,snNoise(sAt.xz*.019+5.)*.75+sField*.25)*.38*smoothstep(.32,.62,sField+.06));sDirt=.3;}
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
        ${e?"roughnessFactor=sRough=mix(sRough,min(.32,sRough),sFilm);":`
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
      ${e?"roughnessFactor=sRough;metalnessFactor*=1.-sCover;":""}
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
`,p=256,b=.75,F=p*b,T=(e,i,o)=>{const[v,s,r,t]=e.bounds;return r>=i-28&&t>=o-28&&v<=i+F+28&&s<=o+F+28},M=new D(new Uint8Array(4),1,1);M.needsUpdate=!0;const L={localHeights:{value:M},localBox:{value:new K},localLeaves:E.uLeaf,localTrees:{value:.5},localPorches:{value:M}};function te(e,i,o,v,s){e.fill(0);const r=d=>Math.min(255,Math.max(0,Math.round(d-v))),t=[];for(const d of i){if(!d.shown||!T(d,o,s))continue;const A=d.meta?.vegetation?.list;let N=0;for(const n of d.colliders??[])if(n.kind==="tree"){const a=A?.[N++];if(!a||n.gone||a.gone||a.x!==n.x||a.z!==n.z||a.h<2)continue;const w=(a.x-o)/b-.5,g=(a.z-s)/b-.5,h=Math.min(14,a.r)/b;if(w+h<0||w-h>=p||g+h<0||g-h>=p||!(h>0))continue;const y=n.y0+.5;for(let x=Math.max(0,Math.ceil(g-h));x<=Math.min(p-1,g+h);x++)for(let u=Math.max(0,Math.ceil(w-h));u<=Math.min(p-1,w+h);u++){const S=((u-w)**2+(x-g)**2)/(h*h);if(S>1)continue;const f=(x*p+u)*4,l=Math.sqrt(1-S),m=r(y+a.h*(.63+.37*l));e[f+3]&&(!e[f+2]||e[f]>=m)||(e[f]=m,e[f+1]=r(y+a.h*(.63-.38*l)),e[f+2]=255,e[f+3]=255)}}else if(n.kind==="building"&&n.ring&&!n.gone&&!n.standin&&n.y1>v&&n.y1-n.y0>1){const a=n.box;if(a&&(a[2]<o||a[0]>=o+F||a[3]<s||a[1]>=s+F))continue;const w=n.ring,g=r(n.y1),h=r(n.y0);let y=a?.[1]??1/0,x=a?.[3]??-1/0;if(!a)for(const u of w)y=Math.min(y,u[1]),x=Math.max(x,u[1]);for(let u=Math.max(0,Math.ceil((y-s)/b-.5));u<p&&s+(u+.5)*b<x;u++){let S=0;const f=s+(u+.5)*b;for(let l=0,m=w[w.length-1];l<w.length;m=w[l++]){const c=w[l];m[1]>f!=c[1]>f&&(t[S++]=(m[0]+(f-m[1])*(c[0]-m[0])/(c[1]-m[1])-o)/b-.5)}if(S>2)t.length=S,t.sort((l,m)=>l-m);else if(S===2&&t[0]>t[1]){const l=t[1];t[1]=t[0],t[0]=l}for(let l=1;l<S;l+=2)for(let m=Math.max(0,Math.ceil(t[l-1]));m<p&&m<t[l];m++){const c=(u*p+m)*4,C=e[c+3]&&!e[c+2];e[c]=C?Math.max(e[c],g):g,e[c+1]=C?Math.min(e[c+1],h):h,e[c+2]=0,e[c+3]=255}}}}}const ae=R.has("walls");function ne(e,i,o,v,s){e.fill(0);for(const r of i)if(!(!r.shown||!T(r,o,s)))for(const t of r.colliders??[]){if(t.under===void 0||t.gone)continue;const[d,A,,N]=t.ring,n=Math.hypot(A[0]-d[0],A[1]-d[1]),a=Math.hypot(N[0]-d[0],N[1]-d[1]);if(!(n>0&&a>0))continue;const w=(A[0]-d[0])/n,g=(A[1]-d[1])/n,h=(N[0]-d[0])/a,y=(N[1]-d[1])/a,x=t.ring.map(f=>f[0]),u=t.ring.map(f=>f[1]),S=Math.max(0,Math.min(255,(t.under-v-48)*4));for(let f=Math.max(0,Math.floor((Math.min(...u)-1-s)/b));f<=Math.min(p-1,(Math.max(...u)+1-s)/b);f++)for(let l=Math.max(0,Math.floor((Math.min(...x)-1-o)/b));l<=Math.min(p-1,(Math.max(...x)+1-o)/b);l++){const m=o+(l+.5)*b-d[0],c=s+(f+.5)*b-d[1],C=m*w+c*g,P=m*h+c*y;if(C<0||C>n||P<-1||P>a)continue;const H=(f*p+l)*4;e[H]=Math.floor(S),e[H+2]=Math.round(S%1*255),e[H+3]=255,e[H+1]=Math.round(Math.max(.1,Math.min(6,a-P,.45*(a-P+Math.min(C,n-C))))*42)}}}function ge(e,i=!0){const o=L.localBox.value;if(o.set(0,0,0,0),!i)return null;const v=new Uint8Array(p*p*4),s=new D(v,p,p);s.generateMipmaps=!0,s.minFilter=Y,s.magFilter=U,L.localHeights.value=s;const r=ae?new Uint8Array(p*p*4):null,t=r&&new D(r,p,p);t&&(t.magFilter=t.minFilter=U,L.localPorches.value=t);let d=!0,A=-1,N=0;const n={updates:0,ms:0,worst:0};let a=-1;const w=e.onTile((g,h)=>{(!h||T(h,o.x,o.z))&&(d=!0)});return{stats:n,update(g){const h=L.localTrees;a>=0&&(h.value+=(a-h.value)*.01);const y=12*Math.round(g.x/12)-F/2,x=12*Math.round(g.z/12)-F/2,u=24*Math.round(g.y/24)-72;let S=0;for(const c of e.tiles.values())c.shown&&T(c,y,x)&&S++;if(!d&&S===N&&A===e.destroyed?.size&&y===o.x&&u===o.y&&x===o.z)return;N=S;const f=performance.now();d=!1,A=e.destroyed?.size,te(v,e.tiles.values(),y,u,x),t&&(ne(r,e.tiles.values(),y,u,x),t.needsUpdate=!0),o.set(y,u,x,1/F);let l=0;for(let c=2;c<v.length;c+=28)l+=v[c];const m=a<0;a=l/255/(v.length/28),m&&(L.localTrees.value=a),s.needsUpdate=!0,n.updates++,n.ms=performance.now()-f,n.worst=Math.max(n.worst,n.ms)},dispose(){w?.(),s.dispose(),t?.dispose(),L.localPorches.value===t&&(L.localPorches.value=M),L.localHeights.value===s&&(L.localHeights.value=M,o.w=0)}}}const Se=`
#ifndef LOCAL_METRES
#define LOCAL_METRES 1.
#endif
uniform sampler2D localHeights;
uniform vec4 localBox;
uniform float localLeaves;
float localFade(vec2 uv){
  vec2 edge=abs(uv-.5);
  return 1.-smoothstep(.35,.485,max(edge.x,edge.y));
}
// Trace a broad cone. Near hits have sharper edges than distant ones.
// Return occlusion by walls and foliage separately for different tints.
vec2 localBlock(vec3 p,vec3 ray){
  if (localBox.w==0. || ray.y<-.38 || ray.y>.96) return vec2(0.);
  vec2 uv=(p.xz-localBox.xz)*localBox.w;
  float fade=localFade(uv);
  if (fade<=0.) return vec2(0.);
  vec2 hit=vec2(0.);
  float travel=1.85;
  for (int i=0;i<9;i++){
    vec2 q=uv+ray.xz*(localBox.w*travel);
    vec4 t=textureLod(localHeights,q,max(0.,float(i)*.32-.7));
    vec3 h=t.rgb*vec3(vec2(LOCAL_METRES),1.)/max(.002,t.a);
    float y=p.y-localBox.y+ray.y*travel;
    float span=min(h.r-y,y-h.g);
    float weight=smoothstep(-.8,.9,span)*smoothstep(.06,.74,t.a)*localFade(q);
    hit=max(hit,weight*vec2(1.-h.b,h.b));
    travel*=1.54;
  }
  return hit*fade;
}
vec3 localTint(vec2 hit){
  return mix(mix(vec3(1.),vec3(.105,.19,.105),hit.y*(.29+.71*localLeaves)),vec3(.22,.21,.20),hit.x);
}
`,ye=`
uniform sampler2D localPorches;
float porchShare(vec3 p,vec3 n,vec4 box) {
  vec2 uv=(p.xz+n.xz*.3-box.xz)*box.w,edge=abs(uv-.5);
  float fade=1.-smoothstep(.35,.485,max(edge.x,edge.y));
  if (box.w==0. || fade<=0.) return 1.;
  vec4 t=textureLod(localPorches,uv,0.);
  if (t.a<.02) return 1.;
  float rise=(t.r*63.75+t.b*.25)/t.a+48.+box.y-p.y,deep=t.g/t.a*6.07,e=atan(max(0.,rise),deep);
  float wall=max(0.,(e+sin(e)*cos(e))*.6366-.26)/.74,flat2=.6*sin(e)*sin(e);
  // The boards overhead have the lit lawn and the floor below them instead.
  // So has the wall, and the more the shallower the porch: a hood over a door is no cave.
  float least=.07+.4*exp(-deep*.8),share=mix(mix(mix(least,1.,wall),.1+.9*flat2,clamp(n.y,0.,1.)),.3+.65*exp(-deep*1.6),clamp(-n.y,0.,1.));
  // As high as the ceiling, .21 over the beam's foot. The roof itself lies in the open, and so does the face of the beam.
  return mix(1.,share,fade*t.a*smoothstep(-.32,-.23,rise-1.5*smoothstep(.2,.5,n.y)-.4*(1.-smoothstep(.2,.6,deep))));
}
// Pale walls, floor and ceiling throw light at one another, and it takes their colour: what comes back again and again in a corner of this paint (Jimenez 2016),
// half of it, for a porch is open in front. White boards behind a deep porch keep .17 of the light and brick .1, not .08 both.
vec3 porchGlow(float share,vec3 paint) {
  if (share>.995) return vec3(1.);
  vec3 c=min(paint,vec3(.85)),all=((share*(2.0404*c-.3324)-(4.7951*c-.6417))*share+2.7552*c+.6903)*share;
  return mix(vec3(1.),max(vec3(1.),all/max(share,.01)),.5);
}
`;export{ae as C,Se as L,ve as S,le as T,R as a,oe as b,ge as c,pe as d,j as e,ce as f,de as g,xe as h,fe as i,we as j,ye as k,L as l,ue as m,he as r,me as s,O as t};
