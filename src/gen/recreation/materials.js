// Main thread. Materials for the recreation and yard kits:
//   recPiece    instanced equipment (palette slots, finish classes)
//   recFabric   instanced and meshed netting: chain link, sport nets, screens
//   recBuild    generated walls, fences, coping and timber that follow an outline
//   recSurface  flat regions the ground stage cuts (courts, infields, play surfaces, decks)
//   recPaint    lines, draped a hair above a surface
//   recPool     pool water with a tiled floor seen through it
import * as THREE from 'three';
import {SCHEMES,linear} from './palette.js';
import {env} from '../../render/environment.js';
import {WAVE_GLSL} from './wave.js';
import {rinkMaterial} from './rink-material.js';
import {seasonal} from '../../render/season-shade.js';
import {lampGain} from '../../core/albedo.js';
import {turfSunlight} from '../../core/turf-light.js';

const NOISE=/* glsl */`
float rHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float rNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(rHash(i),rHash(i+vec2(1,0)),f.x),mix(rHash(i+vec2(0,1)),rHash(i+vec2(1,1)),f.x),f.y);}
float rFbm(vec2 p){return rNoise(p)*.55+rNoise(p*2.17+5.2)*.3+rNoise(p*4.6+1.7)*.15;}
float rBand(float x,float a,float b,float w){w=max(w,1e-5);return clamp((x-a)/w+.5,0.,1.)-clamp((x-b)/w+.5,0.,1.);}
// Filtered line of relative width t at each integer; fades to its mean when too small to see.
float rLine(float x,float t,float w){float s=fract(x+.5)-.5;return mix(rBand(s,-t*.5,t*.5,w),t,smoothstep(.35,.8,w));}
// Fine grain that disappears before it can shimmer.
float rFine(vec2 p,float px){return px>.5?.5:mix(rNoise(p),.5,smoothstep(.22,.5,px));}
`;
const palette=()=>{
  const out=[];
  for (const scheme of SCHEMES) for (const c of scheme) out.push(new THREE.Vector3(...linear(c)));
  return out;
};

function inject(m,key,{vertexPars='',vertex='',pars='',color='',rough='',grass='',uniforms={}}) {
  m.onBeforeCompile=p=>{
    Object.assign(p.uniforms,uniforms);
    p.vertexShader=p.vertexShader.replace('#include <common>',`#include <common>\n${vertexPars}`)
      .replace('#include <begin_vertex>',`#include <begin_vertex>\n${vertex}`);
    p.fragmentShader=p.fragmentShader.replace('#include <common>',`#include <common>\n${NOISE}\n${pars}\nfloat gRough=.8,gMetal=0.;vec3 gBump=vec3(0.),gGlow=vec3(0.);`)
      .replace('#include <color_fragment>',color)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=gRough;')
      .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=gGlow;')
      .replace('#include <metalnessmap_fragment>','float metalnessFactor=gMetal;')
      .replace('#include <normal_fragment_maps>','normal=normalize(normal+(viewMatrix*vec4(gBump,0.)).xyz);')
      .replace('#include <lights_fragment_end>',(grass && turfSunlight(grass))+'#include <lights_fragment_end>');
  };
  m.customProgramCacheKey=()=>'rec-'+key;
  m.name=key;
  const kind={piece:'thing',build:'thing',surface:'land',paint:'marks'}[key];
  return kind?seasonal(m,kind):m;
}

/** Instanced equipment. aVariant.x picks the colour scheme. */
export function pieceMaterial() {
  const uniforms={uScheme:{value:palette()},uNight:env.uNight,uTime:env.uTime};
  return inject(new THREE.MeshStandardMaterial({vertexColors:true}),'piece',{uniforms,
    vertexPars:`attribute vec2 aVariant;uniform vec3 uScheme[${SCHEMES.length*6}];uniform float uTime;varying vec3 vTone;varying float vClass;varying vec3 vLocal;
${WAVE_GLSL}`,
    vertex:/* glsl */`
      vTone=color;vClass=uv.y;vLocal=position;
      // Play kit subclasses in uv.y: 1.2 grip, 1.3 zinc, 1.31 tube, 1.35 polished sheet,
      // 1.4 and 1.45 crossed links, 4.3 belt top. The second variant carries
      // negative wear, with -2 reserved for an unpainted climbing dome.
      if (uv.y>1.38 && uv.y<1.5) vLocal.x=uv.x;
      if (aVariant.y<0.) {
        float age=min(1.,-aVariant.y);
        if (uv.y==2. && uv.x>.5) vClass-=age*.3;
        if (abs(uv.y-1.2)<.01) vClass=1.-age*.3;
      }
      #ifdef USE_INSTANCING
      // Give thin stays a continuous coverage margin as they approach
      // a pixel at street distance, without a geometry swap.
      if (abs(uv.y-1.31)<.004) {
        float d=length((modelViewMatrix*instanceMatrix*vec4(position,1.)).xyz);
        transformed+=normal*.016*smoothstep(12.,29.,d);
      }
      if (uv.y>7.5) transformed=flagWave(transformed,atan(-instanceMatrix[0].z,instanceMatrix[0].x),uTime);
      #endif
      if (uv.x>.5) vTone=uScheme[int(clamp(aVariant.x,0.,${SCHEMES.length-1}.)+.5)*6+int(uv.x-.5)];
      if (aVariant.y< -1. && uv.y==1.) {vTone=vec3(.64,.64,.61);vClass=1.3;}
      #ifdef USE_INSTANCING_COLOR
      vTone*=instanceColor;
      #endif`,
    pars:'varying vec3 vTone;varying float vClass;varying vec3 vLocal;uniform float uNight;',
    color:/* glsl */`
      {
        float px=fwidth(vLocal.x)+fwidth(vLocal.y)+fwidth(vLocal.z);
        float broad=rNoise(vLocal.xz*2.1+vLocal.y*1.7);
        vec3 c=mix(vTone,vec3(dot(vTone,vec3(.3,.6,.1))),.12)*(.93+.14*broad)*.74;
        if (vClass<.5) {gRough=.62;}
        else if (vClass<1.5) {
          gRough=.42;gMetal=.35;
          if (vClass>1.38) {
            // Crossing ribbons, one row of open links and one row turned
            // edge-on. When a link is subpixel retain just its narrow spine.
            float t=mod(vLocal.y+(vClass>1.425?.024:0.),.048)-.024;
            float ring=abs(length(vec2(vLocal.x,max(0.,abs(t)-.006)))-.009)-.0037;
            float join=max(abs(vLocal.x)-.0035,.012-abs(t));
            float detail=1.-smoothstep(.005,.018,fwidth(vLocal.y)+fwidth(vLocal.x));
            if (mix(abs(vLocal.x)-.007,min(ring,join),detail)>0.) discard;
            c*=1.+.44*detail*cos(t*235.);
          } else if (vClass>1.28) {
            // Rolled zinc and the burnished sliding surface share the
            // world lighting and reflection pass with the other metals.
            float polished=step(1.33,vClass);
            gRough=.62-.19*polished;gMetal=.24+.17*polished;
            c*=.95+.1*rFine(vLocal.xz*54.+vLocal.y*43.,px*45.);
          } else if (vClass<.999) {
            float patchiness=rFine((vLocal.xz+vec2(vLocal.y,-vLocal.y))*15.,px*13.);
            float rub=(1.-vClass)*smoothstep(.52,.72,.55*patchiness+.45*broad);
            c=mix(c,vec3(.43,.42,.39),rub*2.5);
            gRough-=rub*.55;
          }
        }
        else if (vClass<2.5) {
          gRough=.36;c*=.97+.06*broad;
          if (vClass<1.999) {
            float age=(2.-vClass)*3.33;
            float stripe=rFine(vec2(vLocal.x*89.,vLocal.z*6.+vLocal.y*9.),px*52.);
            float scuff=smoothstep(.66,.89,stripe)*smoothstep(.22,.6,broad);
            float light=dot(c,vec3(.3,.6,.1));
            c=mix(c,vec3(.18+.9*light),age*(.085+.11*broad+.095*scuff));
            gRough+=age*(.18-.3*scuff);
          }
        }
        else if (vClass<3.5) {
          float g=rFine(vec2((vLocal.x+vLocal.z)*3.,vLocal.y*70.+vLocal.x*40.*step(abs(vLocal.y),-1.)),px*40.);
          float b=rFine(vec2(vLocal.x*55.,vLocal.z*55.+vLocal.y*3.),px*40.);
          c*=.84+.18*g+.14*b;gRough=.86;
        }
        else if (vClass<4.5) {gRough=vClass>4.2?.44:.9;}
        else if (vClass<5.5) {c*=.86+.28*rFine(vLocal.xz*31.+vLocal.y*23.,px*22.);gRough=.94;}
        else if (vClass<6.5) {gRough=.8;}
        else if (vClass<7.5) {gRough=.25;gGlow=vTone*uNight*vec3(3.4,3.2,2.8);}  // lamp glass
        else {gRough=.9;}                                                    // flag cloth
        // Contact grime just above the ground.
        c*=mix(.72,1.,smoothstep(-.02,.22,vLocal.y));
        diffuseColor.rgb=c;
      }`});
}

/**
 * Netting. uv is in metres; pattern in aPattern/aVariant: 0 chain link, 1 sport net, 2 goal net, 3 screen, 4 black link, 5 windscreen, 6 iron pickets, 7 range netting, 8 barbed wire, 9 woven field wire.
 * Blended, so threads melt to an even veil with distance instead of shimmering.
 */
export function fabricMaterial({instanced=false}={}) {
  const m=new THREE.MeshStandardMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,vertexColors:false});
  return inject(m,instanced?'fabric-i':'fabric',{
    vertexPars:instanced?'attribute vec2 aVariant;varying vec3 vNet;':'attribute float aPattern;varying vec3 vNet,vNetAt,vNetN;varying float vFar;',
    vertex:instanced?/* glsl */`
      { vec3 sx=vec3(instanceMatrix[0].xyz),sy=vec3(instanceMatrix[1].xyz);
        vNet=vec3(uv.x*length(sx),uv.y*length(sy),floor(aVariant.x+.5)); }`:/* glsl */`
      vNet=vec3(uv,aPattern);vNetAt=(modelMatrix*vec4(position,1.)).xyz;vNetN=normalize(mat3(modelMatrix)*objectNormal);
      float far=distance(vNetAt,cameraPosition);
      // Range netting stands forty metres tall and is seen from as far as the tiles go.
      vFar=aPattern>7.5?1.-smoothstep(95.,150.,far):aPattern>6.5?1.-smoothstep(1900.,2600.,far):1.-smoothstep(255.,355.,far);`,
    pars:'varying vec3 vNet;'+(instanced?'':'varying vec3 vNetAt,vNetN;varying float vFar;'),
    color:/* glsl */`
      {
        float kind=floor(vNet.z+.5);
        vec2 p=vNet.xy;
        float cell=kind<.5?.055:kind<1.5?.045:kind<2.5?.12:kind<3.5?.018:kind<4.5?.06:kind<5.5?.02:kind<6.5?.115:.028;
        float wire=kind<.5?.1:kind<1.5?.16:kind<2.5?.045:kind<3.5?.2:kind<4.5?.08:kind<5.5?.5:kind<6.5?.15:.1;
        vec2 q=kind<.5?vec2(p.x+p.y,p.x-p.y)*.7071/cell:p/cell;
        vec2 w=fwidth(q);
        float a=1.-(1.-rLine(q.x,wire,w.x))*(1.-rLine(q.y,wire,w.y));
        vec3 tone=kind<.5?vec3(.42,.44,.45):kind<1.5?vec3(.02):kind<2.5?vec3(.85):kind<3.5?vec3(.025):kind<4.5?vec3(.03):kind<5.5?vec3(.02,.07,.045):kind<6.5?vec3(.012):vec3(.055,.058,.055);
        if (kind>7.5) {
          // Farm wire: strands a hand's breadth apart with a barb every span, or square mesh with two strands over it. Weathered zinc.
          float y=(p.y-.2)/.22,wy=fwidth(y),knot=rLine(p.x/.125,.09,fwidth(p.x/.125));
          float strand=max(rLine(y,.02,wy),rLine(y,.075,wy)*knot);
          vec2 m=p/.155,mw=fwidth(m);
          a=kind>8.5?(p.y<.97?1.-(1.-rLine(m.x,.021,mw.x))*(1.-rLine(m.y,.024,mw.y)):strand):p.y>.33?strand:0.;
          tone=mix(vec3(.2,.19,.17),vec3(.115,.075,.05),smoothstep(.35,.75,rNoise(vec2(p.x*.21,floor(y+.5)*3.))));
        } else if (kind>6.5) {
          // Range netting: inch-square knotted mesh of dark twine, a heavier rope every 6 m up it. Seen along its length the
          // strands close up (a pane seen at a slant covers more), so a net reads as dark mesh near and as a haze far off.
          vec2 r=p/vec2(30.,6.1),rw=fwidth(r);
          a=max(a,max(rLine(r.x,.0008,rw.x),rLine(r.y,.004,rw.y)));
          ${instanced?'':'float c=abs(dot(normalize(cameraPosition-vNetAt),normalize(vNetN)));a=1.-pow(1.-a,1./max(c,.4));'}
          a=min(a,.48);
        }
        else if (kind>5.5) a=rLine(q.x,wire,w.x); else if (kind>4.5) a=.9;
        gRough=kind>6.5?kind>7.5?.7:.95:.55;gMetal=kind<.5?.4:0.;
        diffuseColor=vec4(tone,a${instanced?'':'*vFar'});
      }`});
}

/** Walls, fences, coping, timber: uv metres, color gamma 2, aBuild=(pattern, fade end). */
export function buildMaterial() {
  return inject(new THREE.MeshStandardMaterial({vertexColors:true}),'build',{uniforms:{uSnow:env.uSnow,uIce:env.uIce,uNight:env.uNight},grass:'abs(vBuild.x-10.)<.5?1.:0.',
    vertexPars:'attribute vec2 aBuild;uniform float uSnow,uIce;varying vec3 vTone;varying vec2 vUvM,vBuild;varying vec3 vAt;',
    // Snow banks (pattern 12) lie buried, deeper than any bank is tall, and rise as snow lies and the rink freezes.
    vertex:'vTone=color*color;vUvM=uv;vBuild=aBuild;if (aBuild.x>11.5) {float k=smoothstep(.04,.55,min(uSnow,uIce*1.4));transformed.y-=2.2*(1.-k);}vAt=(modelMatrix*vec4(transformed,1.)).xyz;',
    pars:'varying vec3 vTone;varying vec2 vUvM,vBuild;varying vec3 vAt;uniform float uNight;',
    color:/* glsl */`
      {
        if (vBuild.y>0.) {
          float k=1.-smoothstep(vBuild.y*.72,vBuild.y,distance(vAt,cameraPosition));
          if (k<1. && k<=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))) discard;
        }
        float code=floor(vBuild.x+.5);
        vec2 p=vUvM;
        float px=max(fwidth(p.x),fwidth(p.y));
        vec3 c=vTone*(.94+.12*rNoise(p*.8+vAt.xz*.21));
        gRough=.7;
        if (code<.5) {}
        else if (code<1.5) {                               // vertical boards
          float b=p.x/.14;
          float id=floor(b),gap=rLine(b,.07,fwidth(b));
          c*=.82+.3*rHash(vec2(id,7.));
          c*=.88+.24*rFine(vec2(p.x*60.,p.y*2.2),px*45.);
          c*=1.-.62*gap;
          c*=mix(.72,1.,smoothstep(0.,.35,p.y));
          gRough=.9;
        } else if (code<2.5) {                             // concrete block
          vec2 q=p/vec2(.4,.2);
          q.x+=.5*mod(floor(q.y),2.);
          vec2 w=fwidth(q);
          float joint=max(rLine(q.x,.03,w.x),rLine(q.y,.06,w.y));
          c*=.93+.14*rHash(floor(q));
          c*=.93+.14*rFine(p*34.,px*28.);
          c*=1.-.3*joint;
          gRough=.95;
        } else if (code<3.5) {                             // vinyl: wide boards, smooth
          float b=p.x/.19;
          c*=1.-.28*rLine(b,.05,fwidth(b));
          gRough=.42;
        } else if (code<4.5) {gRough=.4;gMetal=.45;}       // galvanised
        else if (code<5.5) {                               // stone or concrete edge
          c*=.86+.28*rFine(p*26.,px*22.);
          c*=1.-.3*rLine(p.x/.6,.02,fwidth(p.x/.6));
          gRough=.85;
        } else if (code<6.5) {                             // planks running along uv.y, joints along x
          float b=p.x/.145;
          c*=.8+.34*rHash(vec2(floor(b),3.));
          c*=.88+.24*rFine(vec2(p.x*55.,p.y*2.4),px*40.);
          c*=1.-.7*rLine(b,.06,fwidth(b));
          gRough=.85;
        } else if (code<7.5) {                             // waterline tile
          vec2 q=p/.15,w=fwidth(q);
          c*=.8+.4*rHash(floor(q));
          c=mix(c,vec3(.55,.6,.6),max(rLine(q.x,.06,w.x),rLine(q.y,.06,w.y))*.7);
          gRough=.2;
        } else if (code<8.5) {                             // rough timber
          c*=.8+.35*rFine(vec2(p.x*3.,p.y*60.),px*45.);
          gRough=.92;
        } else if (code>12.5) {                            // lamp panel, sign face: lit after dark
          gRough=.35;gGlow=vTone*uNight*2.6;
        } else if (code>11.5) {                            // banked snow
          c=vec3(.78,.81,.86)*(.86+.2*rFine(vAt.xz*9.,px*9.))*(.92+.1*rNoise(vAt.xz*.8));
          gRough=.95;
        } else if (code>10.5) {                            // dasher boards: panel seams, puck marks low down
          c*=1.-.45*rLine(p.x/2.44,.006,fwidth(p.x/2.44));
          float puck=smoothstep(.62,.8,rNoise(vec2(p.x*3.1,p.y*7.)))*smoothstep(.85,.25,p.y)*smoothstep(.12,.3,px*0.+p.y);
          c*=1.-.35*puck*smoothstep(.08,.02,px);
          gRough=.45;
        } else if (code>9.5) {                             // clipped turf
          c*=.72+.5*rFine(vAt.xz*38.,px*38.);c*=.82+.34*rFbm(vAt.xz*1.6);
          gRough=.97;
        } else {                                           // stucco
          c*=.93+.14*rFine(p*24.,px*20.);
          gRough=.95;
        }
        diffuseColor.rgb=c;
      }`});
}

/** Flat regions. color gamma 2, uv=(pattern code, seed), or (-1-u,v) in metres on a warning panel. */
export function surfaceMaterial() {
  return inject(new THREE.MeshStandardMaterial({vertexColors:true,roughness:1}),'surface',{
    grass:'vKind.x>10.5 && vKind.x<11.5 || vKind.x>14.5 && vKind.x<18.5?1.:0.', // mown grass and a golf course's; what is woven lies flat
    vertexPars:'varying vec3 vTone,vAt;varying vec2 vKind;',
    vertex:'vTone=color*color;vKind=uv;vAt=(modelMatrix*vec4(position,1.)).xyz;',
    pars:lampGain('abs(vKind.x-20.)<.5')+'varying vec3 vTone,vAt;varying vec2 vKind;',
    color:/* glsl */`
      {
        vec2 w=vAt.xz;
        float px=max(sqrt(length(dFdx(w))*length(dFdy(w)))*1.3,1e-4),code=floor(vKind.x+.5);
        bool profiled=vKind.x>15.05 && vKind.x<15.45;
        float seed=profiled || code>100.?0.:vKind.y;
        float broad=rFbm(w*.13+seed),mid=rFbm(w*.9+seed);
        vec3 c=vTone;
        gRough=.9;
        if (code>100.) {                                  // roundabout truck apron
          vec2 q=vKind-vec2(128.,0.);
          float radius=length(q),sector=atan(q.y,q.x)*(24./6.2831853);
          float joint=rLine(sector,.012,min(.5,fwidth(sector)));
          float rim=1.-smoothstep(.016,.026+fwidth(radius),radius-1.);
          c*=1.16+.18*broad+.08*mid-.35*joint+.21*rim;
          c*=1.-.27*rBand(radius,1.026,1.034,fwidth(radius));
        } else if (code<0.) {                              // curb ramp: ten rows of flat-topped domes per 61 cm module
          vec2 panel=vec2(-1.-vKind.x,vKind.y),cell=panel/.061;
          vec2 d=(fract(cell)-.5)*.061,fw=fwidth(panel);
          float r=length(d),aa=max(.0005,.5*max(fw.x,fw.y)),fade=1.-smoothstep(.006,.017,aa);
          float top=1.-smoothstep(.006-aa,.006+aa,r),base=1.-smoothstep(.013-aa,.013+aa,r);
          float rim=1.-smoothstep(.017-aa,.017+aa,r);
          vec2 q=panel/.61;
          float joint=max(rLine(q.x,.012,fwidth(q.x)),rLine(q.y,.012,fwidth(q.y)));
          c*=(.92+.1*mid)*(1.-.58*joint)*(1.+fade*(.17*top-.14*(base-top)-.42*(rim-base)));
          // Rotate the radial slope into the walk's world frame using the local UV gradients.
          vec2 dx=dFdx(w),dy=dFdy(w),g=vec2(dot(d,dFdx(panel)),dot(d,dFdy(panel)));
          float det=dx.x*dy.y-dx.y*dy.x;
          vec2 radial=vec2(g.x*dy.y-g.y*dx.y,g.y*dx.x-g.x*dy.x)*sign(det)/max(abs(det),1e-10);
          gBump=vec3(radial.x,0.,radial.y)*(.7*fade*(base-top)/max(r,.001));
          gRough=.73-.22*top*fade;
        } else if (code==20.) {                            // old recess blacktop
          float foot=max(length(dFdx(w)),length(dFdy(w)));
          float patchy=smoothstep(.43,.58,rNoise(w*.17+seed));
          float grit=rFine(w*27.,foot*27.)-.5;
          c*=(.82+.17*broad+.1*mid+.09*patchy)*(1.+.37*grit+.16*(rFine(w*7.,foot*7.)-.5));
          gBump=vec3(grit,0.,rFine(w.yx*31.,foot*31.)-.5)*.17;
          // Match street hairlines (6 to 19 mm). Estimate distance in
          // metres rather than widening cracks on shallow noise slopes.
          float trace=rFbm(w*.79+9.)-.5,aa=max(.001,fwidth(trace));
          float gap=mix(.006,.019,smoothstep(.3,.7,mid));
          float width=min(gap*aa/max(.002,foot),.012);
          float line=(1.-smoothstep(0.,aa+width,abs(trace)))*width/(width+aa);
          c*=1.-.4*line*smoothstep(.41,.67,broad)*(1.-smoothstep(.016,.085,foot));
        } else if (code==19.) {                           // playground pea gravel
          float stone=rFine(w*33.,px*33.)-.5,cluster=rFine(w*8.,px*8.)-.5;
          c*=.98+.16*(broad-.5)+.7*stone+.32*cluster;
          c*=1.+vec3(.13,.02,-.17)*cluster;
          gBump=vec3(stone,0.,cluster)*.28;gRough=1.;
        } else if (code<.5) {                             // acrylic court
          c*=.92+.14*broad;c*=.95+.1*rFine(w*46.,px*46.);
          // Sun-bleached patches and occasional fine breaks in the coat.
          float worn=smoothstep(.42,.69,broad);
          c=mix(c,vec3(.28,.26,.23),.13*worn);
          float seam=rFbm(w*.64+9.)-.5,aa=max(.001,fwidth(seam));
          float width=min(.012,.008*aa/max(.002,px));
          c*=1.-.52*worn*(1.-smoothstep(0.,aa+width,abs(seam)))*width/(width+aa)*(1.-smoothstep(.02,.09,px));
          gRough=.82;
        } else if (code<1.5) {                            // asphalt
          c*=.84+.26*broad;c*=.8+.4*rFine(w*55.,px*55.);
          float crack=smoothstep(.02,.0,abs(rFbm(w*.23+9.)-.5))*smoothstep(.3,.02,px);
          c*=1.-.35*crack;
        } else if (code<2.5) {                            // concrete, 1.5 m joints
          vec2 q=w/1.5,f=fwidth(q);
          c*=.9+.16*broad;c*=.95+.1*rFine(w*38.,px*38.);
          // Same anchors as the cuts. A few replaced panels stand out
          // from the smaller variations between consecutive pours.
          float pour=rHash(floor(q)),fade=1.-smoothstep(.16,.55,max(f.x,f.y));
          float seam=max(rLine(q.x,.018,f.x),rLine(q.y,.018,f.y));
          c*=1.+fade*(.069*(pour-.5)+.059*step(.946,pour)-.31*seam);
        } else if (code<3.5) {                            // pavers
          vec2 q=w/vec2(.3,.15);q.x+=.5*mod(floor(q.y),2.);
          vec2 f=fwidth(q);float fade=smoothstep(.9,.3,max(f.x,f.y));
          c*=mix(1.,.82+.36*rHash(floor(q)),fade);
          c*=1.-.45*max(rLine(q.x,.05,f.x),rLine(q.y,.08,f.y));
          c*=.92+.14*broad;
        } else if (code<4.5) {                            // brick
          vec2 q=w/vec2(.21,.105);q.x+=.5*mod(floor(q.y),2.);
          vec2 f=fwidth(q);float fade=smoothstep(.9,.3,max(f.x,f.y));
          c*=mix(1.,.78+.44*rHash(floor(q)),fade);
          c=mix(c,vec3(.3,.28,.25),max(rLine(q.x,.06,f.x),rLine(q.y,.1,f.y))*.7);
        } else if (code<5.5) {                            // flagstone
          vec2 q=w*1.35,id=floor(q),best=vec2(9.);vec2 pick=id;
          for (int j=-1;j<=1;j++) for (int i=-1;i<=1;i++) {
            vec2 g=id+vec2(float(i),float(j)),o=g+.15+.7*vec2(rHash(g),rHash(g+17.3));
            float d=distance(q,o);
            if (d<best.x) {best.y=best.x;best.x=d;pick=g;} else best.y=min(best.y,d);
          }
          float far=smoothstep(.12,.5,px);
          c*=mix(.8+.4*rHash(pick),1.,far);
          c*=1.-.5*(1.-smoothstep(.03,.07,best.y-best.x))*(1.-far);
        } else if (code<6.5) {                            // raked soil
          c*=.88+.2*broad;c*=.9+.2*mid;c*=.86+.28*rFine(w*42.,px*42.);c*=.93+.14*rFine(w*8.,px*8.);
          gRough=.97;
        } else if (code<7.5) {                            // wood chips
          // At a grazing angle a pixel can cover ten times as much bed
          // in depth as across it. Use the larger projected footprint for
          // every octave, including clumps, tint and the normal.
          float foot=max(length(dFdx(w)),length(dFdy(w)));
          mat2 m=mat2(.82,-.57,.57,.82);
          float chip=rFine(m*w*vec2(19.,32.),foot*32.)-.5;
          float fleck=rFine(m*m*w*vec2(31.,17.)+7.,foot*31.)-.5;
          float cluster=rFine(w*9.,foot*9.)-.5;
          float varied=rFine(m*w*3.1+13.,foot*3.1)-.5;
          c*=.91+.34*chip+.33*fleck+.16*cluster+.038*varied+.05*(broad-.5);
          c*=1.+vec3(.07,.02,-.08)*(chip+cluster+.4*varied);
          gRough=1.;gBump=vec3(chip,0.,fleck)*.42;
          // Overlapping, randomly turned splinters. A bevel on each long
          // edge catches the sun. Fade on distance and projected footprint.
          float detail=(1.-smoothstep(6.,12.,distance(vAt,cameraPosition)))*(1.-smoothstep(.009,.042,foot));
          if (detail>0.) {
            for (int layer=0;layer<2;layer++) {
              vec2 grid=(layer==0?m*w:m*m*w)*vec2(13.,18.)+float(layer)*13.;
              vec2 cell=floor(grid),local=fract(grid)-.5;
              float r=rHash(cell),s=rHash(cell+17.);
              vec2 axis=normalize(vec2(r-.5,.501-s));
              vec2 q=mat2(axis.x,-axis.y,axis.y,axis.x)*local;
              float edge=max(abs(q.x)-.29-.15*s,abs(q.y)-.09-.095*r+.07*q.x);
              float mask=(1.-smoothstep(-.055,.02+foot*4.,edge))*detail;
              c*=1.+mask*(.72*(s-.5)+.21*sign(q.y));
              vec2 ridge=vec2(-axis.y,axis.x)*clamp(q.y*8.,-1.,1.);
              gBump.xz+=ridge*mask*.32;
            }
          }
        } else if (code<8.5) {                            // poured rubber
          float s=rFine(w*95.,px*95.);
          c*=.9+.12*broad;c*=.84+.32*s;c*=.94+.1*rFine(w*7.,px*7.);
          gRough=.92;
        } else if (code<9.5) {                            // sand
          float grain=(rFine(w*84.,px*84.)-.5)*(1.-smoothstep(5.,12.,distance(vAt,cameraPosition)));
          c*=.9+.16*broad;c*=.9+.2*rFine(w*52.,px*52.)+.58*grain;c*=.92+.14*rFine(w*9.,px*9.);
          gBump=vec3(rFbm(w*4.)-.5,0.,rFbm(w*4.+31.)-.5)*.35*(1.-smoothstep(.02,.12,px))+vec3(grain,0.,-grain)*.36;
          gRough=1.;
        } else if (code<10.5) {                           // synthetic turf
          c*=.9+.16*mid;c*=.7+.6*rFine(w*70.,px*70.);c*=.9+.2*rFine(w*13.,px*13.);
        } else if (code<11.5 || code==18.) {              // mown grass, including golf rough
          float tuft=rFine(w*34.,px*34.)-.5;
          c*=.88+.2*broad;c*=1.+.4*tuft;c*=.92+.14*mid;
          c+=c*vec3(.16,.035,-.12)*(mid-.5);
          gBump=vec3(tuft,0.,mid-.5)*(.32*(1.-smoothstep(.015,.09,px)));
        } else if (code<12.5) {                           // gravel
          float s=rFine(w*30.,px*30.);
          c*=.68+.6*s;c*=.9+.16*broad;gRough=1.;
        } else if (code<13.5) {                           // deck boards
          // Boards lie across the way a walk runs, where that is given.
          float way=abs(vKind.y-.4)<.002?1.5708:vKind.y,b=dot(w,vec2(cos(way),sin(way)))/.145;
          c*=.82+.32*rHash(vec2(floor(b),3.))*smoothstep(1.,.3,fwidth(b))+.16*smoothstep(.3,1.,fwidth(b));
          c*=1.-.6*rLine(b,.06,fwidth(b));
        } else if (code<14.5) {c*=.95+.1*mid;gRough=.3;}
        else {                                            // close-mown turf, striped along its own direction
          vec2 dir=vec2(cos(seed),sin(seed)),across=vec2(-dir.y,dir.x);
          bool fair=code<15.5;
          float width=fair?5.2:code<16.5?1.5:2.1;
          float u=(profiled?vKind.y:dot(w,across))/width,fade=1.-smoothstep(.25,.9,fwidth(u));
          if (profiled) fade*=1.-smoothstep(15.1,15.4,vKind.x);
          float s=smoothstep(-.12,.12,abs(fract(u)-.5)-.25)*2.-1.;
          if (code>15.5 && code<16.5) {float t=dot(w,dir)/width;s=(s+(smoothstep(-.12,.12,abs(fract(t)-.5)-.25)*2.-1.))*.5;}
          // Reverse the sheen with the eye across successive mower passes.
          // On curved fairways recover the tangent from the fitted stripe field.
          vec2 dx=dFdx(w),dy=dFdy(w);
          vec2 grad=vec2(dFdx(u)*dy.y-dFdy(u)*dx.y,dFdy(u)*dx.x-dFdx(u)*dy.x);
          vec2 along=vec2(grad.y,-grad.x)*sign(dx.x*dy.y-dx.y*dy.x);
          vec2 look=cameraPosition.xz-w;
          float nap=clamp(dot(along,look)*inversesqrt(max(1.e-16,dot(along,along)*dot(look,look))),-1.,1.);
          c*=1.+s*fade*((fair?.045:.035)+nap*.055);
          float blade=rFine(w*(fair?46.:88.),px*(fair?46.:88.));
          c*=.9+.2*blade;c*=.91+.12*broad;c*=.95+.1*mid;
          c+=c*vec3(.17,.055,-.09)*(broad-.5);
          gBump=vec3(blade-.5,0.,mid-.5)*(.18*(1.-smoothstep(.012,.07,px)));
          gRough=.95;
        }
        diffuseColor.rgb=c;
      }`});
}

export function paintMaterial() {
  return inject(new THREE.MeshStandardMaterial({vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-6}),'paint',{
    vertexPars:'attribute vec3 aSide;varying vec3 vTone,vAt;varying float vWear,vCover,vSoft;',
    // A line never gets thinner than a pixel: it widens and pales instead, so it cannot crawl or blink out.
    vertex:/* glsl */`
      vTone=color*color;vWear=uv.x;vAt=(modelMatrix*vec4(position,1.)).xyz;vCover=1.;vSoft=uv.y;
      float hw=abs(aSide.z);
      if (hw>0.) {
        float d=distance(vAt,cameraPosition);
        vec3 v=(vAt-cameraPosition)/max(d,.01),s=vec3(aSide.x,0.,aSide.y);
        float seen=length(s-dot(s,v)*v),need=.62*d/(projectionMatrix[1][1]*540.)/max(.07,seen),e=min(max(hw,need),hw*9.);
        transformed+=s*sign(aSide.z)*(e-hw);
        vCover=hw/e*(1.-smoothstep(420.,700.,d));
      }`,
    pars:'varying vec3 vTone,vAt;varying float vWear,vCover,vSoft;',
    color:/* glsl */`
      {
        float px=length(fwidth(vAt.xz));
        float n=rFbm(vAt.xz*1.7)*.6+rFine(vAt.xz*37.,px*37.)*.4;
        // Chalk on grass breaks up; court paint barely does. A fixed world pattern, fading to its mean.
        float keep=vWear<=0.?1.:mix(smoothstep(vWear-.25,vWear+.1,n),1.-vWear*.35,smoothstep(.1,.5,px));
        if (vWear>0. && keep<.3) discard;
        diffuseColor=vec4(vTone*(.94+.1*n),vCover);
        if (vWear<0.) {
          float wear=-vWear;
          float close=1.-smoothstep(.075,.42,px);
          float edge=smoothstep(wear-.18,wear+.06,n);
          // Thin, warm white, with aggregate visible through the whole film.
          float film=mix(max(.035,1.-1.37*wear),edge*(.98-.65*wear),close);
          diffuseColor*=vec4(.91,.88,.81,film);
        }
        // Trodden patches thin out raggedly toward their rim.
        if (vSoft>.001) {float m=rFbm(vAt.xz*2.3);diffuseColor=vec4(vTone*(.8+.4*rFine(vAt.xz*23.,px*23.)),clamp((1.-vSoft)*(.55+.9*m),0.,1.)*(1.-smoothstep(300.,480.,distance(vAt,cameraPosition))));}
        gRough=.85;
      }`});
}

/** uv=(distance from the edge, depth). Opaque: the floor is found by following the refracted view ray. */
export function poolMaterial(uniforms={}) {
  const u={uTime:uniforms.uTime ?? uniforms.time ?? env.uTime};
  const vary='varying vec4 vBasin,vWell,vRail,vLane,vLaneSize;varying vec3 vAt;varying vec2 vPool;';
  return inject(new THREE.MeshStandardMaterial({roughness:.06,metalness:0}),'pool',{uniforms:u,
    vertexPars:vary+'attribute vec4 aLaneFrame,aLaneSize,aBasin,aWell,aRail;',
    vertex:'vAt=(modelMatrix*vec4(position,1.)).xyz;vPool=uv;vLane=aLaneFrame;vLaneSize=aLaneSize;vBasin=aBasin;vWell=aWell;vRail=aRail;',
    pars:vary+/* glsl */`
      uniform float uTime;
      // Distance to a shared cell edge and to a three-way junction.
      vec2 poolCells(vec2 p){
        vec2 base=floor(p),local=fract(p);
        vec3 nearest=vec3(9.);
        for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++){
          vec2 d=vec2(float(x),float(y)),q=base+d;
          vec2 v=d+.14+.72*vec2(rHash(q),rHash(q+51.3))-local;
          float t=dot(v,v);
          nearest.z=min(nearest.z,max(nearest.y,t));
          nearest.y=min(nearest.y,max(nearest.x,t));
          nearest.x=min(nearest.x,t);
        }
        nearest=sqrt(nearest);
        return nearest.yz-nearest.xx;
      }`,
    color:/* glsl */`
      {
        vec2 w=vAt.xz;
        float t=uTime*.35,px=length(fwidth(w));
        vec2 s=vec2(rNoise(w*1.9+t)+rNoise(w*4.3-t*1.3)*.5,rNoise(w*1.9+37.-t)+rNoise(w*4.3+11.+t*1.2)*.5)-.75;
        s*=1.-smoothstep(.04,.5,px);
        vec3 eye=normalize(vAt-cameraPosition);
        vec3 surface=normalize(vec3(s.x*.115,1.,s.y*.115));
        vec3 down=refract(eye,surface,.75);
        // vPool.x reaches only the first interior ring, roughly a metre
        // from the edge. The whole floor beyond that ring is submerged.
        vec2 inset=min(vBasin.xy-vWell.xy,vWell.zw-vBasin.xy);
        float well=step(.5,vWell.z-vWell.x)*smoothstep(-.75,.85,min(inset.x,inset.y));
        float shelf=smoothstep(.0,1.05,vPool.x);
        float depth=mix(.48,vPool.y+.95*well,shelf);
        vec2 f=w+down.xz/max(.18,-down.y)*depth;
        vec2 q=f/.3,g=fwidth(q);
        float grout=max(rLine(q.x,.05,g.x),rLine(q.y,.05,g.y));
        vec3 tile=vec3(.50,.70,.74)*(.96+.08*rHash(floor(q))*smoothstep(1.,.3,max(g.x,g.y)));
        tile=mix(tile,vec3(.62,.78,.8),grout*.5);
        vec2 axis=vLaneSize.zw,delta=f-w;
        vec2 lane=vLane.xy+vec2(dot(delta,axis),dot(delta,vec2(-axis.y,axis.x))/max(1.,vLaneSize.y));
        if(vLane.w>0. && lane.y>-.48 && lane.y<vLane.w-.52){
          float across=abs(fract(lane.y+.5)-.5);
          float end=vLaneSize.x-abs(lane.x);
          float aa=max(.012,fwidth(lane.y)*.55);
          float stripe=1.-smoothstep(vLane.z*.5-aa,vLane.z*.5+aa,across);
          float tee=(1.-smoothstep(.085,.165,abs(end-1.8)))*(1.-smoothstep(.44,.55,across*vLaneSize.y));
          tile=mix(tile,vec3(.008,.018,.028),.91*max(stripe*smoothstep(1.7,1.9,end),tee));
        }
        float path=depth/max(.2,-down.y)+depth;
        vec3 c=tile*exp(-vec3(.80,.30,.19)*path*1.24)+vec3(.006,.027,.034);
        // Small drifting caustic cells share a rim. The light spreads
        // out and loses contrast as the floor falls away.
        if (px<.13) {
          vec2 warp=vec2(rNoise(f*1.55+t*.37),rNoise(f.yx*1.7-t*.44))-.5;
          vec2 a=poolCells((f+.11*warp)*vec2(2.52,1.86)+t*vec2(.31,-.18));
          vec2 b=poolCells((f.yx-.085*warp)*vec2(2.15,2.83)+t*vec2(.18,.34)+37.);
          vec2 edge=min(a,b*1.4);
          float wide=.061+.04*well+px*1.65;
          float light=1.-smoothstep(0.,wide,edge.x);
          float knot=1.-smoothstep(0.,wide*1.6,edge.y);
          float strength=(1.-smoothstep(.018,.13,px))*(1.-.62*well);
          c*=1.+strength*((.43*light+.62*knot)*.074/wide-.07);
        }
        c*=mix(.64,1.,smoothstep(0.,.24,vPool.x));
        // At grazing angles project the reflected ray onto a four-sided
        // approximation of the deck fence. No scene copy or extra pass.
        vec3 ray=reflect(eye,surface);
        vec2 dir=vec2(dot(ray.xz,vBasin.zw),dot(ray.xz,vec2(-vBasin.w,vBasin.z)));
        vec2 side=mix(vRail.xy,vRail.zw,step(vec2(0.),dir));
        vec2 hit=(side-sign(dir)*vBasin.xy)/max(abs(dir),vec2(.001));
        float reach=min(hit.x,hit.y),h=reach*ray.y;
        float along=hit.x<hit.y?vBasin.y+reach*dir.y:vBasin.x+reach*dir.x;
        float posts=rLine(along/2.6,.043,.025+px);
        float bars=1.-smoothstep(.03,.105,abs(h-1.88));
        float metal=step(.01,reach)*(1.-smoothstep(1.83,2.,h))*max(.15,max(posts,bars));
        vec3 sky=mix(vec3(.31,.43,.54),vec3(.09,.21,.38),smoothstep(.0,.68,ray.y));
        float fresnel=.022+.84*pow(1.-clamp(dot(-eye,surface),0.,1.),5.);
        diffuseColor.rgb=mix(c,sky*(1.-.81*metal),fresnel);
        gRough=.12;
        gBump=surface-vec3(0.,1.,0.);
        #if NUM_RECT_AREA_LIGHTS > 7
        {
          // Closed for the season: a cover pulled over, and whatever has fallen on it.
          float shut=rectAreaLights[7].color.x;
          if (shut>.01) {
            vec3 tarp=vec3(.03,.075,.06)*(.85+.3*rFbm(w*.7))*mix(1.,.7,smoothstep(.6,.9,rFbm(w*1.9+4.)));
            float lie=snowCover(snowLie(vAt),snowField(w,px),1.,.4);
            tarp=mix(tarp,snowTone(w,.06),lie);
            diffuseColor.rgb=mix(diffuseColor.rgb,tarp,shut);
            gRough=mix(gRough,.85,shut);gBump*=1.-shut;
          }
        }
        #endif
      }`});
}

export function createRecreationMaterials({uniforms={}}={}) {
  return {recSurface:surfaceMaterial(),recPaint:paintMaterial(),recBuild:buildMaterial(),recFabric:fabricMaterial(),recPool:poolMaterial(uniforms),recRink:rinkMaterial()};
}
