// The water surface. One material for every lake, river and shore: waves at four
// scales that flatten into roughness with distance (so nothing sparkles far away),
// sky and sun from the scene's own light, the far shore from a per-vertex rim of
// tree heights, depth-tinted body colour, soft edges, foam and swash.
import {uAnchor} from './anchor.js';
import * as THREE from 'three';
import {FREEZE_CODES} from './season.js';
import {env} from './environment.js';

const SIZE=256;
// Tiling field of wind waves: slope x, slope z, height. Mipmaps average it to calm.
function waveTexture() {
  const waves=[];
  let s=7;
  const random=()=>{s=(s*16807)%2147483647;return s/2147483647;};
  for (let i=0;i<88;i++) {
    const k=1.6+20*random()**1.7,a=(random()-.5)*2.5,kx=Math.round(Math.cos(a)*k),kz=Math.round(Math.sin(a)*k);
    // A few integer harmonics near zero can dominate every octave and
    // stamp a lattice in the sun path. Keep long waves for foam and gusts,
    // with a broad, shorter spectrum for the reflecting facets.
    const f=Math.hypot(kx,kz);
    if (f) waves.push({kx,kz,amp:f**-1.45,slope:f*f/(f*f+18),phase:random()*6.283});
  }
  const sx=new Float32Array(SIZE*SIZE),sz=new Float32Array(SIZE*SIZE),h=new Float32Array(SIZE*SIZE);
  const turn=Math.PI*2/SIZE,sin=Float32Array.from({length:SIZE*4},(_,i)=>Math.sin(i*turn/4));
  for (const w of waves) for (let j=0;j<SIZE;j++) for (let i=0;i<SIZE;i++) {
    const at=Math.round(((w.kx*i+w.kz*j)+w.phase/turn)*4),q=((at%(SIZE*4))+SIZE*4)%(SIZE*4),v=sin[q],c=sin[(q+SIZE)%(SIZE*4)]*w.slope,o=j*SIZE+i;
    h[o]+=v*w.amp;sx[o]+=c*w.amp*w.kx;sz[o]+=c*w.amp*w.kz;
  }
  let rms=0,top=0;
  for (let o=0;o<h.length;o++) {rms+=sx[o]*sx[o]+sz[o]*sz[o];top+=h[o]*h[o];}
  rms=Math.sqrt(rms/h.length/2);top=Math.sqrt(top/h.length);
  const data=new Uint8Array(SIZE*SIZE*4),byte=v=>Math.max(0,Math.min(255,Math.round(127.5+v*127.5)));
  for (let o=0;o<h.length;o++) {data[o*4]=byte(sx[o]/rms/3.2);data[o*4+1]=byte(sz[o]/rms/3.2);data[o*4+2]=byte(h[o]/top/3);data[o*4+3]=Math.floor(random()*256);} // (alpha: chance alone, for wGrain)
  const t=new THREE.DataTexture(data,SIZE,SIZE);
  Object.assign(t,{wrapS:THREE.RepeatWrapping,wrapT:THREE.RepeatWrapping,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,generateMipmaps:true,anisotropy:4});
  t.needsUpdate=true;
  return t;
}
/** Shared by every water material: the high tier's mirrored scene (water-mirror.js). */
export const waterMirror={mirror:{value:null},mirrorMatrix:{value:new THREE.Matrix4()},mirrorY:{value:0},mirrorOn:{value:0}};
let shared=null;
const textures=()=>shared ??={waves:{value:waveTexture()}};

// By kind code: none pond lake river stream canal bay ocean pool basin.
const list=(type,rows)=>`${type}[10](${rows.map(v=>v.toFixed(3)).join(',')})`;
const EXTINCT=[1,1.6,1.1,1.5,1.,1.3,.8,.45,.2,1.1];
const WIND=[.8,.36,.8,.5,.4,.42,.95,1.25,.22,.25];

const PARS=/* glsl */`
varying vec3 vGround;
#ifndef FAR_WATER
varying vec4 vBody,vMotion,vRimA,vRimB;
#endif
varying vec4 vTone;
uniform float time,wRain,wWet;
uniform vec4 uAnchor;
uniform sampler2D waves;
#ifdef WATER_MIRROR
uniform sampler2D mirror;uniform mat4 mirrorMatrix;uniform float mirrorY,mirrorOn;
#endif
// Blue, green, brown; each paler where the water carries silt.
vec3 wTone(vec2 t){
  vec3 c=t.x<1.?mix(vec3(.011,.034,.046),vec3(.026,.050,.037),t.x):mix(vec3(.026,.050,.037),vec3(.060,.054,.031),t.x-1.);
  return c*mix(.5,2.3,t.y);
}
const float wExtinct[10]=${list('float',EXTINCT)};
const float wWind[10]=${list('float',WIND)};
const float wFreeze[10]=${list('float',FREEZE_CODES)};
float wIce=0.,wIceSnow=0.,wDrift=.5,wMargin=0.,wBed=0.,wContact=0.;
vec4 wBody,wMove;vec2 wLeaf=vec2(.5);float wWhite=1.,wSlack,wFoam,wSpread,wMat,wFine;
// One explicit level for every lookup, so a layer that cannot be seen can be skipped outright.
vec4 wT(vec2 uv,float scale){return textureLod(waves,uv,max(0.,wFine-log2(scale)));}
vec2 wSlope;
float wHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float wNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(wHash(i),wHash(i+vec2(1,0)),f.x),mix(wHash(i+vec2(0,1)),wHash(i+vec2(1,1)),f.x),f.y);}
// The same from a table, in one look instead of four sums: it comes round after 256 cells, so only for what moves or is small in the picture.
float wGrain(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return textureLod(waves,(i+f+.5)/256.,0.).a;}
vec2 wRot(vec2 p,float c,float s){return vec2(p.x*c-p.y*s,p.x*s+p.y*c);}
// The footprint of a grazing pixel is long in just one direction. Keep its
// short axis sharp, even in a conditional sample. Transform slopes back to
// lake coordinates so the crests agree with their direction of travel.
vec2 wDx,wDy;
vec2 wLayer(vec2 p,float scale,vec2 drift,vec2 turn){
  mat2 r=mat2(turn,vec2(-turn.y,turn.x));
  vec2 slope=textureGrad(waves,r*p/scale+drift*time,r*wDx/scale,r*wDy/scale).xy*2.-1.;
  return (slope*r)*3.2;
}
// Two phases of the same pattern carried by the current, cross-faded, so it streams without stretching.
vec2 wCarried(vec2 p,float scale,vec2 flow,vec2 drift,vec2 turn){
  float span=3.2,a=fract(time/span),b=fract(time/span+.5);
  return mix(wLayer(p-flow*(a-.5)*span,scale,drift,turn),wLayer(p-flow*(b-.5)*span+scale*.37,scale,drift,turn),abs(a*2.-1.));
}
// Churned water, carried by the current: white torn along the stream, milky where air is in it, dark where it wells up. w: how much
// it is churned. Returns how white, and how bright the white is. Of noise that never repeats; each scale settles to its mean with distance.
vec2 wTorn(vec2 p,vec2 along,vec2 seen){
  float w=wGrain(p*.7+3.)-.5,m=0.;
  for (int i=-1;i<2;i++) m+=wGrain(wRot((p+along*float(i))*1.25+w*1.3,.8,.6));
  return vec2(mix(.5,m/3.,seen.x),seen.y>0.?mix(.5,wGrain(wRot(p*4.3+vec2(w,-w)*3.,.6,-.8)),seen.y):.5);
}
vec2 wChurn(vec2 p,vec2 flow,float w){
  float span=2.6,a=fract(time/span),b=fract(time/span+.5),px=exp2(wFine)/256.;
  vec2 along=flow*.75/max(length(flow),.3),seen=1.-smoothstep(vec2(.3,.08),vec2(1.2,.3),vec2(px));
  vec2 t=mix(wTorn(p-flow*(a-.5)*span*1.6,along,seen),wTorn(p-flow*(b-.5)*span*1.6+3.7,along,seen),abs(a*2.-1.));
  float broad=mix(.5,wNoise(p*.16+7.)*.6+wNoise(p*.37+5.)*.4,1.-smoothstep(2.,8.,px)),lace=.5+(t.x-.5)*1.2+(broad-.5)*.75+(t.y-.5)*.3;
  return vec2(max(.2*smoothstep(0.,1.6,w)*smoothstep(.2,.7,broad),min(.88,w*1.3)*smoothstep(.4,.86,lace+w*.085+.25*smoothstep(3.,5.5,w))),.6+.4*smoothstep(.15,.85,t.y*.35+t.x*.65));
}
// Falling water. What left the crest together falls together: noise over the crest and the moment of leaving it, so that clumps part and
// stretch as they gain speed, sharp at the head with a torn tail after. c: the crest, metres; v: moments; s: clumps to a metre; u: a place of its own.
float wClump(vec2 c,float v,float s,float u,float seen){
  if (seen<=0.) return .5;
  float i=floor(v),f=v-i;vec2 q=c*s+u;const vec2 k=vec2(.618034,.414214);
  float a=wGrain(q+fract(i*k)*57.),b=wGrain(q+fract((i+1.)*k)*57.);
  return mix(.5,mix(a,b,b>a?smoothstep(0.,.34,f):f),seen);
}
float wPour=-1.,wMist=0.; // wPour: how much falling water hides, film and all; -1: this lies. wMist: how much of it its own spray hides
#ifndef FAR_WATER
float wRimAt(int i){i=i&7;return i<4?vRimA[i]:vRimB[i-4];}
#endif
`;

const WAVES=/* glsl */`
  {
    float range=length(vViewPosition);
    #ifdef FAR_WATER
      wBody=vec4(9.,-60.,floor(vTone.w*255.+.5),1.);wMove=vec4(0.);
    #else
      wBody=vBody;wMove=vMotion;
      // A sheet that falls (gen/water/falls.js) has its crest, the seconds since it left it, how full it is and the seconds to its foot there.
      bool pours=vMotion.w<-.5;
      vec2 pourWide=fwidth(vBody.xy);float pourLong=fwidth(vBody.w);
      // Nor does a river lie on a cliff beside one: it comes down in pieces too.
      vec3 upright_=cross(dFdx(vGround),dFdy(vGround));
      bool steep=!pours && vMotion.z>.3 && abs(upright_.y)<.5*length(upright_);
      if (steep) {pourWide=fwidth(vGround.xz);pourLong=fwidth(vGround.y)/11.;}
      if (pours) {wBody=vec4(.3,-3.,vBody.z,0.);wMove=vec4(vMotion.xy,0.,0.);}
    #endif
    int code=int(clamp(wBody.z+.5,0.,9.));
    vec2 p=vGround.xz;
    wDx=dFdx(p);wDy=dFdy(p);
    vec2 foot=vec2(length(wDx),length(wDy));
    #if NUM_RECT_AREA_LIGHTS > 7
    {
      // Ice in metres as season.js iceAt has it: thickest by the shore, none on the sea, little on running water.
      float k=wFreeze[code],off0=max(0.,-wBody.y),deep=max(.1,wBody.x),depth=rectAreaLights[7].color.y;
      #ifdef FAR_WATER
      off0=60.;deep=3.;
      #endif
      if (depth>0. && k>0.) {
        float thick=depth*k*(1.+.12*exp(-off0/9.))-.05*(1.-exp(-off0/30.))*min(1.4,deep/3.)*(k<1.?1.6:1.)-length(wMove.xy)*.3;
        float px0=max(foot.x,foot.y),rag=mix(snNoise(p*.09+3.)*.6+snNoise(p*.43)*.4,.5,smoothstep(2.,12.,px0));
        wIce=smoothstep(.0,.03,thick+(rag-.5)*.036);
        if (wIce>0.) {
          // Long drifts stay legible farther out than the loose snow streaks.
          // The rough margin retains a broken band of darker refrozen slush.
          vec2 wind=wRot(p*uAnchor.xy+uAnchor.zw,.8,.6);
          float broad=mix(snNoise(wind*vec2(.009,.032)),.5,smoothstep(9.,36.,px0));
          float streak=mix(snNoise(wind*vec2(.042,.31)+broad*2.),.5,smoothstep(.8,4.,px0));
          wDrift=broad*.54+streak*.24+rag*.22;
          wMargin=1.-smoothstep(.3,1.6+rag*3.+broad*2.,off0);
          float held=snowCover(snowLie(vGround),snowField(p,px0),1.,.4)*smoothstep(.04,.12,thick);
          float scoured=smoothstep(.28,.65,wDrift);
          wIceSnow=held*(.18+.77*scoured)*(1.-.7*wMargin)*(1.-.22*wWet*(1.-scoured));
        }
      }
    }
    #endif
    float wide=max(max(foot.x,foot.y),1e-4),thin=max(min(foot.x,foot.y),1e-4),px=exp2(mix(log2(thin),log2(wide),.6)),off=-wBody.y;
    wFine=log2(px*256.);
    // Wind builds with fetch and drops in the lee of the bank.
    vec2 windField=vec2(wT(p/190.+time*vec2(.0035,.0012),190.).z,wT(wRot(p,.77,.64)/437.-time*vec2(.0011,.0016),437.).z);
    float gust=dot(windField,vec2(.5));
    // Beyond the horizon of detail the gust pattern settles too, so its repeat is never seen.
    gust=mix(gust,.5,smoothstep(420.,1500.,range));
    float amp=wWind[code]*mix(.42,1.,smoothstep(.0,.55,wBody.w))*mix(.5,1.,smoothstep(0.,22.,off))*mix(.55,1.35,smoothstep(.3,.72,gust));
    vec2 flow=wMove.xy;
    float pace=length(flow);
    // Long swells steer the short ripples. Perturb phase in metres, with
    // different bearings for each band, so neighbouring repeats drift apart.
    vec2 swell=windField-.5;
    vec2 q=p+vec2(1.8,3.2)*swell;
    vec2 s=vec2(0.);
    float near=1.-smoothstep(60.,190.,range),mid_=1.-smoothstep(130.,400.,range),big=1.-smoothstep(170.,640.,range);
    #ifndef FAR_WATER
    if (pours) near=mid_=big=0.; // (what falls has no ripples)
    #endif
    #ifndef FAR_WATER
    if (near>0. && wIce<1.) {
      vec2 riff=q+wRot(swell,.28,-.96)*1.3;
      vec2 fine=pace>.04?wCarried(riff,2.39,flow,vec2(.05,.018),vec2(.96,-.28)):wLayer(riff,2.39,vec2(.14,-.034),vec2(.96,-.28));
      vec2 mid=pace>.04?wCarried(q,6.13,flow,vec2(.02,.03),vec2(.8,.6)):wLayer(q,6.13,vec2(.068,.052),vec2(.8,.6));
      s+=(fine*.044+mid*.041)*near;
      if (wRain>.01 && range<80.) {
        float drops=wRain*(1.-smoothstep(32.,80.,range))*(1.-smoothstep(.03,.19,px));
        s+=wLayer(riff,.93,vec2(.31,-.27),vec2(.6,-.8))*.085*drops;
      }
    }
    if (mid_>0. && wIce<1.) s+=wLayer(p-wRot(swell,.6,.8)*2.1,19.7,vec2(.029,.013),vec2(.94,-.34))*.034*mid_;
    if (big>0. && wIce<1.) s+=(wLayer(q,53.,vec2(.011,.008),vec2(.8,.6))+wLayer(p,89.,vec2(.007,-.009),vec2(-.36,.93)))*.017*big*mix(.4,1.5,gust);
    #endif
    s*=amp*(1.-wIce);
    s*=1.+wMove.z*2.2;
    // Slope lost to the pixel or to distance comes back as roughness.
    float lost=.00194*smoothstep(.1,.7,px/.58)+.00168*smoothstep(.1,.7,px/1.5)+.00116*smoothstep(.1,.7,px/4.8)+.0007*smoothstep(.1,.7,px/15.);
    lost=max(lost,(1.-near)*.00362+(1.-mid_)*.00116+(1.-big)*.0007)*amp*amp;
    wSpread=sqrt(lost)*2.2;
    // Breakers: crests roll in, steepen and spill.
    wFoam=0.;
    wMat=0.;
    #ifndef FAR_WATER
    #ifndef DEEP_WATER
    float beach=wMove.w;
    vec2 toShore=vec2(dFdx(wBody.y),dFdy(wBody.y)),gx=dFdx(p),gy=dFdy(p);
    float det=gx.x*gy.y-gx.y*gy.x;
    vec2 grad=abs(det)>1e-9?clamp(vec2(toShore.x*gy.y-toShore.y*gx.y,toShore.y*gx.x-toShore.x*gy.x)/det,-1.,1.):vec2(0.);
    if (off<16.) {
      float shallows=(1.-smoothstep(.12,1.85,wBody.x))*(1.-smoothstep(6.,16.,off));
      wBed=(vTone.w*2.-1.)*shallows;
      // Sediment collects in the lee of a bank. Keep it off the surf
      // and fade before its uneven edge falls below a pixel. Use an
      // Earth-fixed field so wind and mirror motion cannot drag it.
      if (off<2. && near>0. && beach<1.) {
        float silt=wNoise((p*uAnchor.xy+uAnchor.zw)*.69);
        wContact=near*(1.-beach)*(1.-smoothstep(.1,.49+1.35*silt,off))*
          (1.-smoothstep(.2,1.2,wide))*(.48+.52*silt);
      }
      // Ripples turn parallel to the bank and die among emergent vegetation.
      s=mix(s,grad*dot(grad,s),shallows*.39);
      s*=1.+min(0.,wBed)*.55-.21*wContact;
    }
    if (beach>.02 && off>-10.) {
      float bend=wT(p/131.,131.).z;
      float phase=off/12.5+time*.145+bend*.75,crest=fract(phase),set=textureLod(waves,vec2(floor(phase)*.137,p.x*.004+p.y*.003),0.).z;
      float zone=smoothstep(29.,15.,off)*smoothstep(-1.,3.,off),lace=wT(p/5.3+time*.012,5.3).z*.42+wT(wRot(p,.6,.8)/1.9-time*.02,1.9).z*.36+wT(wRot(p,.28,-.96)/.83+time*.03,.83).z*.26*near+.13*(1.-near);
      float spill=smoothstep(.0,.05,crest)*(1.-smoothstep(.06,mix(.22,.75,smoothstep(26.,4.,off)),crest));
      wFoam=beach*zone*spill*smoothstep(.5,.68,lace+spill*.26)*smoothstep(.25,.5,set)*(1.-smoothstep(260.,620.,range)*.65);
      s+=grad*beach*zone*(smoothstep(.0,.06,crest)-smoothstep(.86,1.,crest)*.6-.12)*.16;
    }
    if (wMove.z>.01) {vec2 churn=wChurn(p,flow,wMove.z);churn.x*=mix(1.,.6,smoothstep(120.,420.,range));if (churn.x>wFoam) {wFoam=churn.x;wWhite=churn.y;}}
    #endif
    // A breath of foam where waves lap an open shore.
    if (wBody.x<.3 && near>0.) wFoam=max(wFoam,near*.55*amp*smoothstep(.4,.9,wBody.w)*smoothstep(.17,.02,abs(wBody.x-.05-.035*sin(time*1.3+gust*21.)))*smoothstep(.46,.62,wT(p/1.3+time*.03,1.3).z));
    // Floating plants: rafts with ragged rims that fray into specks and lie still. The outline comes from noise at four
    // unrelated scales, so neither the mesh nor the reading shows; each scale settles to its mean with distance.
    if (vTone.z>.012 && wIce<1.) {
      vec2 pa=p*uAnchor.xy+uAnchor.zw; // fixed on the Earth (render/anchor.js)
      float broad=wNoise(pa*.031)*.5+wNoise(pa*.083+7.)*.32+wNoise(pa*.21+3.)*.18,fray=mix(.5,wNoise(pa*.74+11.)*.6+wNoise(pa*2.1)*.4,1.-smoothstep(.2,1.2,px));
      float speck=px<.3?mix(wNoise(pa*7.3+5.)*.55+wNoise(pa*19.)*.45,.5,smoothstep(.03,.3,px)):.5;
      float field=min(vTone.z,.73)+(broad-.5)*1.23+(fray-.5)*.68,soft=.095+.23*smoothstep(.15,2.5,px);
      float raft=smoothstep(.5-soft,.5+soft,field+(speck-.5)*.2);
      // Loose leaves round the rafts.
      float loose=smoothstep(.22,.5,field)*smoothstep(.6,.72,speck)*(1.-smoothstep(.04,.25,px));
      wMat=max(raft*mix(.58,.94,smoothstep(.25,.71,fray*.65+speck*.35)),loose*.75)*smoothstep(.012,.1,vTone.z);
      wLeaf=vec2(speck,broad*.6+fray*.4);
      s*=1.-wMat*.9;
    }
    #endif
    wFoam*=1.-wIce;wMat*=1.-wIce;
    wSlope=s;
    vec3 tx=(viewMatrix*vec4(1.,0.,0.,0.)).xyz,tz=(viewMatrix*vec4(0.,0.,1.,0.)).xyz,up=(viewMatrix*vec4(0.,1.,0.,0.)).xyz;
    // Of the unseen facets, those leaning toward the eye show: the mean normal leans with them.
    vec3 eye=normalize(vViewPosition),flat_=normalize(eye-up*dot(eye,up)+1e-5);
    float graze=1.-abs(dot(eye,up));
    normal=normalize(up-tx*s.x-tz*s.y+flat_*wSpread*.8*graze*graze);
    if (!gl_FrontFacing) normal=-normal;
    float body=wBody.x;
    #ifndef FAR_WATER
      vec3 tone=wTone(vTone.xy);
      // Shallow water over sand is paler; stirred-up water off a beach is greener.
      tone=mix(tone,tone*1.5+vec3(.012,.022,.016),(1.-smoothstep(.2,2.4,body))*step(0.,body)*(code==2 || code>5?1.:.2));
      tone=mix(tone,vec3(.037,.053,.022),max(0.,-wBed)*.67);
      tone+=vec3(.032,.037,.012)*max(0.,wBed);
      // A short green path through clear shallows. Silt, plants and
      // deep water keep the tint read from the overhead survey.
      float shallows=(1.-smoothstep(.5,3.,body))*(1.-smoothstep(.24,1.16,vTone.x));
      tone+=vec3(.002,.034,.019)*shallows*smoothstep(.04,.42,body);
      if (code==7) tone=mix(tone,vec3(.032,.105,.094),(1.-smoothstep(4.,60.,off))*.62);
      tone*=mix(.86,1.12,gust);
      if (wMat>0.) tone=mix(tone,mix(mix(vec3(.07,.112,.028),vec3(.128,.172,.045),smoothstep(.3,.7,wLeaf.x)),vec3(.145,.145,.06),smoothstep(.5,.72,wLeaf.y)*.55),wMat);
      diffuseColor.rgb=mix(tone,vec3(.74,.77,.78)*wWhite,wFoam);
      #ifndef DEEP_WATER
      if (pours || steep) {
        vec2 c=steep?vGround.xz:vBody.xy;
        float tau=steep?1.2:max(0.,vBody.w),last=steep?2.:-vMotion.w-1.,full=steep?.24+.16*min(2.,vMotion.z):vMotion.z,fell=4.9*tau*tau,wide=length(pourWide),small=step(last,1.35),fine=1.+1.1*small,since=steep?time+vGround.y/11.:time-tau,late=smoothstep(.5,1.6,min(tau,last));
        // Short drops: finer, and drawn out into threads, for there is no time to part. One or the other: a pace that changed along a fall would tear it.
        // A pixel that spans several clumps has their mean.
        #define POUR(s,t) (1.-smoothstep(.35,.9,max(wide*(s),pourLong*(t))))
        float own=wGrain(c*1.3+9.)*1.6+wGrain(c*4.3+5.)*.9;
        float broad=wClump(c,since*.12+own*.12,.11,5.,1.),strand=wClump(c,since*.3+own*.3,.5*fine,3.,POUR(.5*fine,.3)),lump=mix(late<1.?wClump(c,since*mix(3.6,2.4,small)+own*2.2,1.5*fine,11.,POUR(1.5*fine,3.6)):.5,late>0.?wClump(c,since*9.+own*2.2,1.1*fine,17.,POUR(1.1*fine,9.)):.5,late)+(late>0.?(wClump(c,since*3.+own*1.1,.42,29.,POUR(.42,3.))-.5)*.8*late:0.), // (faster, it breaks again, and goes in clouds of such clumps)
          tuft=wClump(c,since*mix(17.,7.5,small)+own*2.2,4.3*fine,23.,POUR(4.3*fine,17.)),hair=wClump(c,since*mix(46.,21.,small)+own*2.2,mix(14.,19.,small),37.,POUR(mix(14.,19.,small),46.));
        float sway=(strand-.5)*.9+(broad-.5)*.7;
        // Clear at the crest, the longer the more water runs there, but no more than a part of its way down; then it breaks.
        float whole=min(.5+2.2*max(0.,full),.25+.2*4.9*last*last),torn=smoothstep(.1,whole,fell+(sway*2.6*full+(lump-.5)*.8)*min(1.,whole));
        float thick=full*1.15-.14+sway*(1.5-.75*full)+torn*((lump-.5)*mix(1.3,.85,small)+(tuft-.5)*mix(.7,.95,small)+(hair-.5)*mix(.35,.6,small))-.22*min(1.,tau/max(last,.01))*(1.-.75*full);
        float there=smoothstep(.26,.5,thick),white=torn*smoothstep(.28,.66,thick),light=smoothstep(.02,1.,.46+.45*clamp(full-.85,-.4,.4)+sway*.45+(lump-.5)*mix(1.5,.9,small)+(tuft-.5)*1.1+(hair-.5)*mix(.7,1.,small));
        // The foot of a high fall stands in its own spray.
        float veil=smoothstep(1.3,2.4,last)*smoothstep(.91,1.,tau/max(last,.01)+(broad-.5)*.1)*step(tau,last*1.01);
        white=mix(white,1.,veil*.9);there=mix(there,max(there,smoothstep(.3,.7,full)),veil);light=mix(light,.85,veil*.7);
        vec3 clear=mix(vec3(.028,.066,.052),vec3(.075,.145,.115),strand*.5+lump*.5);
        // Before the lowest fifth hangs a cloud of it, in billows that climb and sink.
        if (pours && last>1.5) {
          float h=min(1.,tau/last),billow=wGrain(c*.055+vec2(time*.06,-time*.045))*.6+wGrain(c*.16+vec2(-time*.11,time*.09)+h*2.5)*.4;
          wMist=.92*smoothstep(1.5,2.9,last)*smoothstep(.66,.97,h*h+(billow-.5)*.5)*smoothstep(.1,.6,full);
        }
        float shows=max(there*mix(.74,.96,white),wMist);
        // Where none runs the rock is wet.
        wPour=max(shows,.25*smoothstep(-.5,-.1,full));
        diffuseColor.rgb=mix(clear,mix(vec3(.10,.135,.165),vec3(.53,.55,.55),light),white)*(shows/max(wPour,.001));
        wFoam=white;
        // It stands upright and is lit so, every clump its own way.
        vec2 out_=vMotion.xy/max(length(vMotion.xy),.001);
        vec3 lean=vec3(out_.x*.6,.8,out_.y*.6)+vec3(-out_.y,0.,out_.x)*((lump-.5)*1.1+(tuft-.5)*.9);
        normal=normalize((viewMatrix*vec4(lean,0.)).xyz);
      }
      #endif
    #else
      // Far out the sky is nearly all that is seen of it: every water takes one colour before the outer ring, which knows none, begins.
      diffuseColor.rgb=mix(wTone(mix(vTone.xy,vec2(.5,.2),smoothstep(700.,2700.,range)))*mix(.86,1.12,gust),vec3(.098,.145,.04),vTone.z*.5);
    #endif
  }
`;

// The scene's sun and sky probe, without the general light loop: water needs one highlight.
const LIGHT=/* glsl */`
  vec3 geometryNormal=normal,geometryViewDir=isOrthographic?vec3(0.,0.,1.):normalize(vViewPosition);
  roughnessFactor=mix(min(.42,sqrt(roughness*roughness+wSpread*wSpread*.35)),.9,max(wFoam,wMat));
  roughnessFactor=mix(roughnessFactor,mix(.21,.86,wIceSnow),wIce);
  // ambientLightColor carries the down-sun horizon in this renderer.
  // Adding it here would light the lake twice and turn it orange at dusk.
  vec3 irradiance=vec3(0.),radiance=vec3(0.),sunColor=vec3(0.);
  #if defined( USE_LIGHT_PROBES )
    irradiance=getLightProbeIrradiance(lightProbe,geometryNormal);
  #else
    irradiance=getAmbientLightIrradiance(ambientLightColor);
  #endif
  #if NUM_DIR_LIGHTS > 0
  {
    vec3 l=directionalLights[0].direction,h=normalize(l+geometryViewDir);
    sunColor=directionalLights[0].color;
    float nl=saturate(dot(geometryNormal,l)),nh=saturate(dot(geometryNormal,h)),lh=saturate(dot(l,h)),a=roughnessFactor*roughnessFactor,a2=a*a,d=nh*nh*(a2-1.)+1.;
    float f=.02+.98*pow(clamp(1.-lh,0.,1.),5.);
    // GGX with the Karis visibility approximation.
    reflectedLight.directSpecular=sunColor*(nl*f*a2*RECIPROCAL_PI/(d*d)/(4.*max(.1,lh*lh)*(a+.5)));
    reflectedLight.directDiffuse=sunColor*diffuseColor.rgb*(nl*RECIPROCAL_PI);
  }
  #endif
`;

const FINISH=/* glsl */`
  {
    vec3 up=(viewMatrix*vec4(0.,1.,0.,0.)).xyz;
    vec3 bounce=reflect(-geometryViewDir,geometryNormal),world=(vec4(bounce,0.)*viewMatrix).xyz;
    // A facet that would look down sees another wave, which shows the sky low down.
    world.y=sqrt(world.y*world.y+.0009);
    world=normalize(world);
    bounce=normalize((viewMatrix*vec4(world,0.)).xyz);
    radiance=getIBLRadiance(bounce,bounce,max(.15,roughnessFactor*.8));
    vec3 amb=irradiance*RECIPROCAL_PI;
    #ifndef FAR_WATER
    {
      float range=length(vViewPosition),flatLen=length(world.xz),el=world.y/max(flatLen,1e-3);
      float turn=atan(world.z,world.x)*1.2732395;
      if (turn<0.) turn+=8.;
      int i=int(turn);
      float rim=mix(wRimAt(i),wRimAt(i+1),fract(turn));
      rim*=rim;
      // Nothing to do where the reflected ray clears the tallest crown.
      if (rim>.002 && el<rim*1.6+.03+wSpread && range<610.) {
        vec2 land=vGround.xz+world.xz/max(flatLen,1e-3)*min(260.,9./max(rim,.01));
        float crown=wT(land/57.,57.).z*.65+wT(land/19.,19.).z*.35,top=rim*mix(.45,1.35,crown);
        float soft=.012+wSpread*.5+top*.12;
        float band=smoothstep(top+soft,top-soft,el)*(1.-smoothstep(330.,610.,range));
        vec3 trees=mix(vec3(.026,.036,.018),vec3(.05,.062,.034),crown)*(amb*2.2+sunColor*.16);
        radiance=mix(radiance,trees,band*.88*(1.-wFoam));
      }
    }
    #endif
    #if defined(WATER_MIRROR) && !defined(FAR_WATER)
    {
      // Ripples smear the mirror image mostly toward the eye.
      float range=length(vViewPosition),hold=mirrorOn*(1.-smoothstep(.12,.5,abs(vGround.y-mirrorY)))*(1.-smoothstep(260.,520.,range))*(1.-wFoam)*(1.-wIce);
      if (hold>.01) {
        vec4 m=mirrorMatrix*vec4(vGround,1.);
        vec2 uv=m.xy/m.w+wSlope*vec2(.35,.85)*min(1.,9./range+.12);
        vec3 seen=texture2D(mirror,clamp(uv,.002,.998)).rgb;
        radiance=mix(radiance,seen,hold);
      }
    }
    #endif
    float cosine=saturate(dot(geometryNormal,geometryViewDir)),fresnel=.02+.98*pow(1.-cosine,5.)/(1.+wSpread*3.);
    if (!gl_FrontFacing) fresnel=.12;
    fresnel*=(1.-wFoam)*(1.-wMat*.85);
    #ifndef FAR_WATER
    // Water that falls stands upright, though it is lit as if it lay: it mirrors no sky.
    vec3 upright=cross(dFdx(vGround),dFdy(vGround));
    fresnel*=smoothstep(.3,.7,abs(upright.y)/max(length(upright),1e-9));
    #ifndef DEEP_WATER
    if (wPour>=0.) fresnel*=smoothstep(.25,.9,wPour); // (a wet rock is no mirror)
    #endif
    #endif
    vec3 gleam=radiance*fresnel+reflectedLight.directSpecular*(1.-wFoam)*(wPour>=0.?.05:1.);
    vec3 scatter=reflectedLight.directDiffuse+amb*diffuseColor.rgb;
    #if !defined(FAR_WATER) && !defined(DEEP_WATER)
    // Light goes into a cloud of drops and comes out all round: less of it on the sunny side, more on the other.
    if (wPour>=0.) scatter=mix(reflectedLight.directDiffuse*.5+amb*diffuseColor.rgb*1.9,(sunColor*RECIPROCAL_PI*.42+amb)*vec3(.66,.69,.70),wMist);
    #endif
    float haze=1.;
    #if !defined(FAR_WATER) && !defined(DEEP_WATER)
      int code=int(clamp(wBody.z+.5,0.,9.));
      float off=-wBody.y,beach=wMove.w;
      float slant=sqrt(1.-.56*(1.-cosine*cosine));
      haze=1.-exp(-wExtinct[code]*(1.-.36*wBed)*max(0.,wBody.x)*(.55+.75/slant));
      haze=max(haze,max(smoothstep(17.,27.,off),max(wFoam,wMat*.96)));
      float edge=smoothstep(.0,.075,wBody.x);
      if (wPour>=0.) haze=wPour;
      if (beach>.02) {
        // Swash: a thin sheet that climbs the sand and slides back.
        vec2 p=vGround.xz;
        float lag=wT(p/37.,37.).z*5.,run=1.6+1.9*sin(time*.97+lag)+.9*sin(time*.41+lag*2.);
        float sheet=smoothstep(0.,.8,run+off);
        float lip=smoothstep(.55,.12,abs(run+off-.3))*smoothstep(.36,.6,wT(p/1.3+time*.015,1.3).z*.45+wT(p/4.7,4.7).z*.35+wT(wRot(p,.6,.8)/.6,.6).z*.2);
        edge=max(edge,sheet*beach*smoothstep(-8.6,-6.,off));
        wFoam=max(wFoam,lip*beach*.8);
        haze=max(haze,lip*beach*.7);
        scatter=mix(scatter,(reflectedLight.directDiffuse/max(diffuseColor.rgb,vec3(.01))+amb)*vec3(.74,.77,.78),lip*beach*.8);
      }
      float cover=(1.-(1.-fresnel)*(1.-haze));
      diffuseColor.a=cover*edge;
      wSlack=max(cover,.02);
    #else
      wSlack=1.;
    #endif
    // Reflection sits on the surface whatever shows through it.
    totalWater=(gleam+scatter*haze*(1.-fresnel))/wSlack;
    totalWater*=1.-wContact*vec3(.22,.23,.29);
    if (wIce>0.) {
      // Black ice where it is new, grey where it is old and white where snow lies on it; it holds the sky dully.
      vec2 p=vGround.xz;
      float seam=(1.-smoothstep(.0,.032,abs(wNoise(p*.35)-.5)))*(1.-smoothstep(.1,1.,exp2(wFine)/256.));
      vec3 albedo=mix(vec3(.045,.083,.1),vec3(.19,.29,.36),smoothstep(.24,.77,wDrift))*(1.-.26*seam);
      albedo=mix(albedo,vec3(.062,.096,.118),wMargin*.7);
      albedo=mix(albedo,vec3(.58,.67,.75),wIceSnow);
      vec3 sunLit=reflectedLight.directDiffuse/max(diffuseColor.rgb,vec3(.002));
      vec3 iceLit=albedo*(sunLit+amb)+radiance*mix(.06,.01,wIceSnow);
      totalWater=mix(totalWater,iceLit,wIce);
      #if !defined(FAR_WATER) && !defined(DEEP_WATER)
      diffuseColor.a=mix(diffuseColor.a,smoothstep(-.025,.04,wBody.x),wIce);
      wSlack=1.;
      #endif
    }
  }
`;

/**
 * far: the variant for distant patches, whose meshes carry only a tone.
 * deep: open water whose bed cannot be seen: opaque, so nothing under it is shaded.
 */
export function createWaterMaterial(time,{far=false,deep=false,mirror=false}={}) {
  const material=new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.07,metalness:0,envMapIntensity:1,transparent:!far && !deep,side:THREE.DoubleSide});
  // The sheet has no thickness. Both sides can share a draw above and below it.
  material.forceSinglePass=true;
  const uniforms={time,uAnchor,wRain:env.uRain,wWet:env.uWet,...textures(),...(mirror?waterMirror:{})};
  if (mirror) material.defines={...material.defines,WATER_MIRROR:''};
  if (far) material.defines={...material.defines,FAR_WATER:''};
  if (deep) material.defines={...material.defines,DEEP_WATER:''};
  material.onBeforeCompile=program=>{
    Object.assign(program.uniforms,uniforms);
    program.vertexShader=program.vertexShader.replace('#include <common>',`#include <common>
      varying vec3 vGround;
      #ifndef FAR_WATER
      attribute vec4 aBody,aMotion,aRimA,aRimB;
      varying vec4 vBody,vMotion,vRimA,vRimB;
      #endif
      attribute vec4 aTone;varying vec4 vTone;`)
      .replace('#include <worldpos_vertex>',`#include <worldpos_vertex>
      vGround=(modelMatrix*vec4(transformed,1.)).xyz;
      vTone=vec4(aTone.x*2.,aTone.yzw);
      #ifndef FAR_WATER
      vBody=aBody;vMotion=aMotion;vRimA=aRimA;vRimB=aRimB;
      #endif`);
    program.fragmentShader=program.fragmentShader.replace('#include <common>',`#include <common>\n${PARS}`)
      .replace('#include <normal_fragment_maps>',WAVES)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=roughness;')
      .replace('#include <lights_physical_fragment>','')
      .replace('#include <lights_fragment_begin>',LIGHT)
      .replace('#include <lights_fragment_maps>','')
      .replace('#include <aomap_fragment>','')
      .replace('#include <lights_fragment_end>',`vec3 totalWater;\n${FINISH}`)
      .replace('#include <opaque_fragment>','outgoingLight=totalWater;\n#include <opaque_fragment>');
  };
  material.customProgramCacheKey=()=>`water${far?'-far':deep?'-deep':''}${mirror?'-mirror':''}`;
  material.name=far?'water.far':deep?'water.deep':'water';
  material.userData.far=far?null:()=>createWaterMaterial(time,{far:true});
  return material;
}
