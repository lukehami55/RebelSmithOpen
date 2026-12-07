// Ground and pavement kit materials. Every colour is a palette entry; a cover
// map says which kit applies where (see gen/ground/cover.js). Detail scans fade
// to each material's own mean with distance, so nothing shifts on approach.
import * as THREE from 'three';
import {marksAt} from '../gen/vegetation/ground-marks.js';

// Linear reflectances. parched..lush for turf; one value for the rest.
const PALETTES={
  default:{lush:[.112,.142,.052],parched:[.25,.215,.115],rough:[.098,.112,.042],forest:[.090,.071,.042],soil:[.135,.1,.066],gravel:[.27,.25,.22],sand:[.43,.38,.28],crop:[.085,.125,.032],bed:[.098,.062,.04]},
  desert:{lush:[.12,.148,.055],parched:[.25,.2,.12],rough:[.2,.165,.1],forest:[.18,.135,.09],soil:[.27,.19,.125],gravel:[.33,.265,.2],sand:[.44,.35,.24],crop:[.1,.13,.04],bed:[.33,.235,.165]},
  southeast:{lush:[.105,.142,.048],parched:[.22,.2,.095],rough:[.09,.115,.038],forest:[.138,.085,.048],soil:[.23,.115,.066],gravel:[.28,.25,.21],sand:[.46,.41,.32],crop:[.085,.125,.03],bed:[.135,.07,.036]},
  florida:{lush:[.112,.148,.05],parched:[.24,.22,.12],rough:[.1,.125,.045],forest:[.123,.099,.054],soil:[.2,.17,.12],gravel:[.34,.32,.28],sand:[.55,.5,.41],crop:[.09,.13,.035],bed:[.13,.078,.045]},
  california:{lush:[.115,.145,.052],parched:[.27,.215,.11],rough:[.22,.18,.09],forest:[.131,.099,.057],soil:[.2,.15,.1],gravel:[.29,.26,.22],sand:[.45,.39,.29],crop:[.09,.125,.035],bed:[.115,.074,.047]},
  northwest:{lush:[.092,.135,.046],parched:[.2,.185,.09],rough:[.075,.11,.036],forest:[.072,.062,.038],soil:[.1,.077,.052],gravel:[.23,.22,.2],sand:[.38,.35,.28],crop:[.08,.12,.032],bed:[.07,.044,.03]},
  mountain:{lush:[.115,.142,.056],parched:[.245,.21,.12],rough:[.15,.145,.075],forest:[.123,.091,.054],soil:[.2,.15,.1],gravel:[.3,.27,.235],sand:[.4,.34,.25],crop:[.09,.125,.035],bed:[.125,.085,.055]},
};
PALETTES.highdesert=PALETTES.desert;PALETTES.south=PALETTES.southeast;PALETTES.hawaii=PALETTES.florida;PALETTES.plains=PALETTES.mountain;
export const paletteFor=biome=>PALETTES[biome] ?? PALETTES.default;
const NAMES=['lush','parched','rough','forest','soil','gravel','sand','crop','bed'];

const PARS=/* glsl */`
varying vec3 vGround;
uniform mediump sampler2DArray cover;
uniform vec4 coverBox; // west, north, 1/width, 1/height
uniform vec3 pal[9];   // lush parched rough forest soil gravel sand crop bed
uniform float coverMarks; // texels across, 0 where the cover has no marks layer
uniform float coverRock;  // layer of premultiplied rock reflectance and coverage, or 0
uniform mediump sampler2DArray detailColor;
uniform mediump sampler2DArray detailNormal;
vec2 gDx,gDy;float gNear;
float gHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float gNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(gHash(i),gHash(i+vec2(1,0)),f.x),mix(gHash(i+vec2(0,1)),gHash(i+vec2(1,1)),f.x),f.y);}
float gFbm(vec2 p){return gNoise(p)*.55+gNoise(p*2.13+7.1)*.29+gNoise(p*4.31+3.7)*.16;}
vec4 coverAt(vec2 w,float layer){return texture(cover,vec3((w-coverBox.xy)*coverBox.zw,layer));}
// Irregular material boundaries at two world scales. The same warp is used
// by neighbouring tiles and the horizon, independently of viewing distance.
vec2 coverEdge(vec2 w){
  vec2 p=mat2(.8,-.6,.6,.8)*w;
  vec2 broad=vec2(gNoise(p*.091+13.),gNoise(p*.091+47.))-.5;
  vec2 fine=vec2(gNoise(p*.37+29.),gNoise(p*.37+71.))-.5;
  return broad*3.4+fine*.95;
}
// Randomly sized angular stones with an analytic surface normal. Jitter the
// position and orientation while keeping each stone inside its sample cell.
vec3 stoneRelief(vec2 world,float spacing,float density,float height){
  mat2 lattice=mat2(.8,-.6,.6,.8);
  vec2 p=lattice*world/spacing;
  p.x+=gHash(vec2(floor(p.y),11.));
  vec2 id=floor(p);
  float seed=gHash(id+17.);
  if(seed>density) return vec3(0.);
  vec2 centre=.5+(vec2(gHash(id+31.),gHash(id+63.))-.5)*.34;
  float angle=gHash(id+103.)*6.2832;
  mat2 turn=mat2(cos(angle),sin(angle),-sin(angle),cos(angle));
  vec2 radii=vec2(mix(.14,.27,gHash(id+73.)),mix(.11,.25,gHash(id+92.)));
  vec2 q=turn*(fract(p)-centre)/radii;
  vec2 facet=abs(q.x)>abs(q.y)?vec2(q.x,0.):vec2(0.,q.y);
  float angular=mix(.18,.63,gHash(id+54.));
  float cap=max(0.,1.-mix(dot(q,q),dot(facet,facet),angular));
  vec2 slope=transpose(lattice)*transpose(turn)*(4.*cap*mix(q,facet,angular)/radii)*height/spacing;
  return vec3(slope,cap*cap);
}
// Two rotated scales of a layer, mixed by slow noise, hide the repeat. Gradients
// are explicit so a layer can be skipped where it does not show.
vec3 detail(vec2 w,float scale,float layer){
  float k=smoothstep(.36,.64,gNoise(w*.23+layer*9.));
  vec3 a=vec3(0.),b=vec3(0.);
  if (k<.99) a=textureGrad(detailColor,vec3(w/scale,layer),gDx/scale,gDy/scale).rgb;
  if (k>.01) {
    mat2 m=mat2(.809,-.588,.588,.809);
    b=textureGrad(detailColor,vec3(m*w/(scale*1.63)+.37,layer),m*gDx/(scale*1.63),m*gDy/(scale*1.63)).rgb;
  }
  vec3 c=mix(a,b,k);
  c*=c*4.;
  return mix(vec3(dot(c,vec3(.3,.59,.11))),c,.4);
}
vec3 detailSlope(vec2 w,float scale,float layer){return gNear>0.?textureGrad(detailNormal,vec3(w/scale,layer),gDx/scale,gDy/scale).xyz*2.-1.:vec3(0.,0.,1.);}
`;

// near: full kit finish. flatColor: the same finish averaged, used beyond its range.
const KINDS={
  ground:{range:[70,240],body:/* glsl */`
    vec2 j=w+coverEdge(w);
    vec4 A=coverAt(j,0.),B=coverAt(j,1.),C=coverAt(w,2.);
    float macro=gFbm(w*.06),patchy=gNoise(w*.31+5.)*.66+gNoise(w*.71+12.)*.34,broad=gNoise(w*.017+17.);
    float total=max(.001,dot(A,vec4(1.))+dot(B,vec4(1.)));
    A/=total;B/=total;
    // Dry patches: the read condition shifted by noise at three scales, so their edges wander like real ones.
    float wet=clamp(C.r*1.1-.03+(patchy-.5)*.3+(macro-.5)*.2,0.,1.);
    vec3 turf=mix(pal[1],mix(mix(pal[1],pal[0],.62)*vec3(1.04,1.,.9),pal[0],smoothstep(.42,.8,wet)),smoothstep(.12,.5,wet));
    // Dormant turf: exposed soil between warm, matted tufts.
    vec3 dryTurf=mix(pal[1],turf,.33);
    if (A.y>.02) {
      float fine=1.-smoothstep(30.,110.,range),tuft=gNoise(w*.42+4.)*.6+mix(.5,gNoise(w*1.8+8.)*.6+gNoise(w*4.7)*.4,fine)*.4;
      vec3 straw=mix(pal[1]*vec3(1.12,1.02,.83),turf,.24+.27*wet);
      dryTurf=mix(pal[4]*1.05,straw,smoothstep(.14,.67,tuft));
    }
    // Finer grain only where something uses it.
    float clump=.5,strawy=0.;
    if (A.z+A.w>.02 || coverMarks>0. && range<150.) {
      clump=gNoise(w*.8+2.)*.64+gNoise(w*1.9+9.)*.36;
      clump=mix(.5,clump,max(1.-smoothstep(105.,150.,range),smoothstep(.02,.08,A.z+A.w)));
    }
    if (A.z>.02) strawy=smoothstep(.45,.75,gNoise(w*.19+9.)*.62+gNoise(w*.44+3.)*.38);
    vec3 cLawn=turf*mix(.88,1.12,macro)*mix(.94,1.06,broad),cDry=dryTurf*mix(.86,1.1,macro);
    vec3 cRough=mix(mix(pal[2],pal[0],wet*.3),pal[1]*.8,strawy*.42*(1.15-wet))*mix(.72,1.2,clump)*mix(.92,1.08,broad);
    vec3 cForest=mix(mix(pal[3],pal[2],.22)*1.2,pal[2]*.86,.12+.62*smoothstep(.4,.72,clump))*mix(.82,1.16,patchy);
    vec3 cSoil=pal[4]*mix(.82,1.14,patchy),cGravel=pal[5]*mix(.88,1.1,patchy)*mix(.95,1.05,macro),cSand=pal[6]*mix(.9,1.07,macro),cCrop=pal[7]*mix(.85,1.15,macro)*mix(vec3(1.24,1.12,1.),vec3(.76,.9,.98),wet);
    // Rows lie as the field does: its turn is kept where pavement keeps its age.
    if (B.w>.02) {
      float turn=C.g*3.2044,along=w.x*cos(turn)-w.y*sin(turn),fine=max(abs(gDx.x)+abs(gDy.x),abs(gDx.y)+abs(gDy.y));
      cCrop=mix(cCrop,pal[4],(.5+.5*sin(along*8.27))*.55*(1.-smoothstep(.12,.34,fine)))*(1.-.16*smoothstep(.93,.99,sin(along*.5236))*(1.-smoothstep(.6,2.,fine)));
    }
    // Mowing leaves faint stripes; each lawn its own way.
    if (A.x>.3 && range<70.) {
      vec2 lawn=w/38.,id=floor(lawn),at=fract(lawn);
      float a=gHash(id+11.)*3.1416,s=dot(w,vec2(cos(a),sin(a)))*2.9,edge=at.x*(1.-at.x)*at.y*(1.-at.y)*16.;
      cLawn*=1.+.045*sin(s)*smoothstep(.1,.5,edge)*smoothstep(.35,.7,wet)*(1.-smoothstep(28.,66.,range))*step(.4,gHash(id+5.));
    }
    // Where the last drawn trees end, a wood is its crowns seen from far off, not its floor.
    if (A.w>.02 && range>1700.) cForest=mix(cForest,mix(vec3(.05,.08,.026),pal[2]*.62,.3)*mix(.78,1.2,macro),smoothstep(1700.,2600.,range));
    flatColor=cLawn*A.x+cDry*A.y+cRough*A.z+cForest*A.w+cSoil*B.x+cGravel*B.y+cSand*B.z+cCrop*B.w;
    float bed=0.,bare=0.,feet=0.,needle=0.;
    if (coverMarks>0.) {
      float px=max(length(gDx),length(gDy)),edgeD=(C.b*255.-128.)/32.;
      // Planting beds: mulch with a cut edge.
      float bd=coverAt(w,3.).a*3.-1.5;
      if (bd>-.6 && range<150.) bd+=(gNoise(w*3.1)-.5)*.14;
      bed=smoothstep(-max(.035,px*.7),max(.035,px*.7),bd);
      if (range<150.) {
        float close=1.-smoothstep(105.,150.,range);
        // Along curbs and walks: a thin trodden line, then turf that leans over it.
        if (edgeD<.45) bare=smoothstep(.3,.02,edgeD+(gNoise(w*5.3)-.5)*.2)*(A.x+A.y+A.z*.6)*close*.42;
        // Round every trunk: what falls there, what is spread there, and the shade at its foot.
        vec2 tx=(w-coverBox.xy)*coverBox.zw*coverMarks;
        ivec2 ij=ivec2(clamp(floor(tx),vec2(0.),vec2(coverMarks-1.)));
        vec4 m=texelFetch(cover,ivec3(ij,3),0);
        float code=floor(m.b*255.+.5);
        if (code>0.) {
          vec2 centre=(vec2(ij)+.5)/(coverBox.zw*coverMarks)+coverBox.xy+(floor(m.rg*255.+.5)-128.)/32.,rim=min(tx-4.,coverMarks-4.-tx);
          float d=distance(w,centre),kind=floor((code-1.)/51.),r=(mod(code-1.,51.)+1.)*.05,inTile=smoothstep(0.,.8,min(rim.x,rim.y))*close;
          vec2 spoke=normalize(w-centre+1e-4);
          float ragged=r*(1.+(kind>3.5?.1:.5)*(gNoise(spoke*2.7+centre*3.)-.5))+(gNoise(w*2.6)-.5)*(kind>3.5?.08:.34);
          float soft=kind>3.5?.05:kind<.5?.1:.34*r;
          float ring=smoothstep(ragged+soft,ragged-soft,d)*inTile;
          if (kind>3.5) bed=max(bed,ring);
          else if (kind>2.5) needle=ring*.86;
          else if (kind>1.5) {bare=max(bare,ring*.5);feet=ring*.6;}
          else if (kind>.5) bare=max(bare,ring*.8);
          else bare=max(bare,ring*.35);
          // Contact: the ground darkens into the foot.
          flatColor*=1.-.5*exp(-max(0.,d-.16)*3.2)*inTile;
        }
      }
      flatColor=mix(flatColor,mix(pal[3]*1.15,cSoil,.35),feet);
      flatColor=mix(flatColor,cSoil*.82,bare);
      flatColor=mix(flatColor,pal[3]*vec3(1.75,1.28,.9)*mix(.85,1.15,clump),needle);
      flatColor=mix(flatColor,pal[8]*mix(.8,1.18,clump),bed);
      // The edge is cut a little below the turf.
      flatColor*=1.-.3*smoothstep(.12,.0,abs(bd))*(1.-smoothstep(20.,60.,range));
    }
    if (f<1.) {
      vec3 blades=vec3(1.),worn=vec3(1.),litter=vec3(1.),grit=vec3(1.),grain=vec3(1.);
      float green=(1.-bed)*(1.-needle)*(1.-bare);
      if (A.x+A.y+A.z+B.w>.02) blades=detail(w,1.55,0.);
      if (A.y+A.z>.02) worn=mix(blades,detail(w,2.4,1.),.6);
      if (A.w+bed+needle>.02) litter=detail(w,1.7,4.);
      if (B.x+B.y+bare>.02) grit=detail(w,1.9,2.);
      if (B.z>.02) grain=detail(w,2.2,3.);
      vec3 grown=blades*A.x+worn*(A.y+A.z)+litter*A.w+grit*(B.x+B.y)+grain*B.z+blades*B.w;
      grown=mix(mix(mix(grown,grit,bare),litter,needle),litter,bed);
      near=flatColor*grown;
      slope=detailSlope(w,1.55,0.)*(A.x+A.z+B.w)*green+detailSlope(w,1.28,1.)*A.y*green+
        detailSlope(w,1.9,2.)*(A.w+B.x+B.y+B.z+1.-green);
    }
    float exposed=0.;
    if (coverRock>0.) {
      vec4 rock=coverAt(j,coverRock);
      if (rock.a>.002) {
        float strata=gNoise(vec2((w.x+w.y)*.036,vGround.y*1.1+w.x*.17-w.y*.11));
        vec3 stone=rock.rgb/rock.a*mix(.83,1.17,macro)*mix(.89,1.11,strata);
        // The cover reader already selected the blend width from the evidence.
        exposed=rock.a;
        flatColor=mix(flatColor,stone,exposed);
        if (f<1.) {
          float fractured=gFbm(w*2.1+vec2(vGround.y*.23,-vGround.y*.17));
          vec3 grain=mix(vec3(1.),detail(w,1.65,2.),.43);
          near=mix(near,stone*mix(.79,1.21,fractured)*grain,exposed);
          vec3 surface=detailSlope(w,1.65,2.)*vec3(.46,.46,1.);
          surface.xy+=vec2((fractured-.5)*.35,(strata-.5)*.38);
          slope=mix(slope,surface,exposed);
        }
      }
    }
    if (f<1. && exposed+B.y+B.x*.18>.035) {
      float footprint=max(length(gDx),length(gDy));
      float gravel=(1.-exposed)*(B.y+B.x*.18);
      vec3 chips=stoneRelief(w,.23,.84,.045)*(1.-smoothstep(.027,.095,footprint));
      vec3 slabs=stoneRelief(w+vec2(21.,9.),1.32,.63,.23)*(1.-smoothstep(.16,.5,footprint));
      vec3 relief=chips*(gravel*.88+exposed*.48)+slabs*(gravel*.25+exposed*.85);
      near*=1.+.33*relief.z;
      slope.xy+=relief.xy;
    }`},
  street:{range:[90,300],body:/* glsl */`
    float age=coverAt(w,2.).g,drift=gFbm(w*.035);
    float tone=mix(.058,.2,smoothstep(.1,.9,age))*mix(.92,1.08,drift);
    flatColor=mix(vec3(1.,.985,.955),vec3(1.,.972,.925),smoothstep(.6,.9,age))*tone;
    if (f<1.) {
      near=flatColor*detail(w,1.15,5.)*mix(.92,1.08,gFbm(w*2.3))*mix(.93,1.05,gFbm(w*.31+11.));
      slope=detailSlope(w,1.15,5.)*vec3(.55,.55,1.);
    }`},
  lot:{range:[90,300],body:/* glsl */`
    float age=coverAt(w,2.).g,drift=gFbm(w*.045+5.);
    float tone=mix(.064,.19,smoothstep(.1,.9,age))*mix(.9,1.1,drift);
    flatColor=vec3(1.,.985,.96)*tone;
    if (f<1.) {
      near=flatColor*detail(w,1.2,5.)*mix(.93,1.05,smoothstep(.2,.8,gFbm(w*.27+3.)));
      // Where engines stood: a few soft drips, never an outline.
      if (range<75.) {
        vec2 spot=w/2.7,id=floor(spot);
        float pick=gHash(id+41.);
        if (pick>.84) {
          vec2 at=(fract(spot)-.3-.4*vec2(gHash(id+7.),gHash(id+19.)))*2.7;
          float d=length(at*vec2(1.,.8))+(gNoise(w*5.1)-.5)*.16;
          near*=1.-.17*(pick-.84)*6.2*smoothstep(.62,.05,d)*(1.-smoothstep(25.,75.,range));
        }
      }
      slope=detailSlope(w,1.2,5.)*vec3(.55,.55,1.);
    }`},
  driveAsphalt:{range:[80,260],body:/* glsl */`
    flatColor=vec3(1.,.985,.96)*mix(.07,.1,gFbm(w*.06))*mix(.94,1.05,gFbm(w*.5));
    if (f<1.) {near=flatColor*detail(w,1.1,5.);slope=detailSlope(w,1.1,5.)*vec3(.5,.5,1.);}`},
  driveConcrete:{range:[80,260],body:/* glsl */`
    flatColor=vec3(1.,.98,.94)*mix(.31,.4,gFbm(w*.06))*mix(.94,1.04,gFbm(w*.5));
    if (f<1.) {near=flatColor*mix(vec3(1.),detail(w,2.4,6.),.85);slope=detailSlope(w,2.4,6.)*vec3(.4,.4,1.);}`},
  // Slabs of a paved yard or apron: joints every few metres, stained along the ways things are driven.
  apron:{range:[90,300],body:/* glsl */`
    float stain=gFbm(w*.021+9.);
    flatColor=vec3(1.,.982,.945)*mix(.25,.37,gFbm(w*.05+2.))*mix(.8,1.04,smoothstep(.3,.62,stain))*mix(.95,1.04,gFbm(w*.5));
    if (f<1.) {
      near=flatColor*mix(vec3(1.),detail(w,2.4,6.),.85)*mix(.94,1.04,gFbm(w*1.9));
      vec2 slab=abs(fract(w/6.1)-.5)*6.1,wide=max(abs(gDx)+abs(gDy),vec2(.004));
      vec2 line=smoothstep(wide*1.2+.012,wide*.2,3.05-slab);
      near*=1.-.34*max(line.x,line.y)*(1.-smoothstep(30.,90.,range));
      slope=detailSlope(w,2.4,6.)*vec3(.4,.4,1.);
    }`},
  gravelYard:{range:[70,240],body:/* glsl */`
    float worn=gFbm(w*.07+3.);
    flatColor=mix(pal[5]*.86,pal[4]*1.05,.28*smoothstep(.45,.7,worn))*mix(.84,1.1,gFbm(w*.33))*mix(.94,1.06,gNoise(w*.017));
    if (f<1.) {near=flatColor*detail(w,1.9,2.)*mix(.9,1.08,gNoise(w*4.7));slope=detailSlope(w,1.9,2.);}`},
  dirtYard:{range:[70,240],body:/* glsl */`
    float track=gFbm(w*.09+7.);
    flatColor=mix(pal[4],pal[5]*.8,.35*smoothstep(.42,.68,track))*mix(.84,1.12,gFbm(w*.27));
    if (f<1.) {near=flatColor*detail(w,2.1,2.)*mix(.9,1.08,gFbm(w*1.3));slope=detailSlope(w,2.1,2.)*vec3(.8,.8,1.);}`},
  concrete:{range:[70,240],body:/* glsl */`
    float tone=mix(.36,.46,gFbm(w*.12));
    flatColor=vec3(1.,.975,.93)*tone;
    if (f<1.) {
      near=flatColor*mix(.94,1.04,gFbm(w*1.7))*mix(vec3(1.),detail(w,2.2,6.),.8);
      slope=detailSlope(w,2.2,6.)*vec3(.4,.4,1.);
    }`},
  gutter:{range:[60,200],body:/* glsl */`
    flatColor=vec3(1.,.975,.93)*mix(.26,.33,gFbm(w*.2));
    if (f<1.) {
      near=flatColor*mix(.92,1.05,gFbm(w*2.1))*mix(vec3(1.),detail(w,2.,6.),.8);
      slope=detailSlope(w,2.,6.)*vec3(.4,.4,1.);
    }`},
  ballast:{range:[60,220],body:/* glsl */`
    flatColor=vec3(1.,.96,.9)*mix(.15,.2,gFbm(w*.3));
    if (f<1.) {near=flatColor*detail(w,.95,2.)*mix(.85,1.1,gNoise(w*6.));slope=detailSlope(w,.95,2.);}`},
  trail:{range:[60,200],body:/* glsl */`
    flatColor=vec3(1.,.985,.96)*mix(.075,.115,gFbm(w*.1+4.));
    if (f<1.) {near=flatColor*detail(w,1.1,5.);slope=detailSlope(w,1.1,5.)*vec3(.6,.6,1.);}`},
  bed:{range:[60,200],body:/* glsl */`
    vec4 A=coverAt(w,0.),B=coverAt(w,1.);
    float total=max(.001,dot(A,vec4(1.))+dot(B,vec4(1.))),patchy=gFbm(w*.31+5.);
    B/=total;
    flatColor=mix(vec3(.085,.078,.052),pal[6]*.82*B.z+pal[5]*.62*B.y+pal[4]*.72*B.x,clamp(B.x+B.y+B.z,0.,1.))*mix(.8,1.12,patchy);
    if (f<1.) near=flatColor*detail(w,2.,B.z>.5?3.:2.);`},
};
// Kinds whose finish does not depend on a tile's cover map share one material.
const FIXED=new Set(['apron','gravelYard','dirtYard','ballast','concrete','gutter','trail','driveAsphalt','driveConcrete']);

// Layer 2 alpha holds the distance to the waterline: damp ground darkens toward it and the bed stays dark.
const WET=/* glsl */`
    float shoreD=(coverAt(w,2.).a*255.-128.)/16.;
    if (shoreD<5.) {
      float damp=1.-smoothstep(.1,1.5+gFbm(w*.35)*2.2,shoreD);
      diffuseColor.rgb*=mix(vec3(1.),vec3(.56,.53,.5),damp);
      // A thin line of drift where the water last stood.
      diffuseColor.rgb*=1.-.28*smoothstep(.2,.0,abs(shoreD-1.1-(gNoise(w*.6)-.5)*1.3))*smoothstep(.42,.6,gNoise(w*2.3));
    }`;
const fragment=kind=>/* glsl */`
  {
    vec2 w=vGround.xz;
    float range=length(vViewPosition),f=smoothstep(${KINDS[kind].range.map(v=>v.toFixed(1)).join(',')},range);
    gDx=dFdx(w);gDy=dFdy(w);gNear=1.-smoothstep(14.,60.,range);
    vec3 near=vec3(.2),flatColor=vec3(.2),slope=vec3(0.,0.,1.);
    ${KINDS[kind].body}
    diffuseColor.rgb*=f<1.?mix(near,flatColor,f):flatColor;
    ${kind==='ground' || kind==='bed'?WET:''}
    groundSlope=slope.xy*gNear;
  }
`;

export function groundProgram(program,kind) {
  program.vertexShader=program.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vGround;')
    .replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvGround=(modelMatrix*vec4(transformed,1.)).xyz;');
  program.fragmentShader=program.fragmentShader.replace('#include <common>',`#include <common>\n${PARS}\nvec2 groundSlope=vec2(0.);`)
    .replace('#include <map_fragment>',fragment(kind))
    .replace('#include <normal_fragment_maps>',`
      {
        vec3 tx=normalize((viewMatrix*vec4(1.,0.,0.,0.)).xyz),tz=normalize((viewMatrix*vec4(0.,0.,1.,0.)).xyz);
        normal=normalize(normal+(tx*groundSlope.x-tz*groundSlope.y)*.55);
      }`);
}

/** source: {key, cover: texture|null, bounds} of the tile; null for fixed kinds. */
export function createGroundMaterials(textures) {
  const cache=new Map();
  const blank=new THREE.DataArrayTexture(new Uint8Array([255,0,0,0, 0,0,0,0, 150,110,0,255]),1,1,3);
  blank.needsUpdate=true;
  const shared={detailColor:{value:textures.color},detailNormal:{value:textures.normal},pal:{value:NAMES.map(()=>new THREE.Vector3())}};
  function build(kind,source) {
    const uniforms={...shared,cover:{value:source?.cover ?? blank},coverRock:{value:source?.rockLayer ?? 0},coverMarks:{value:source?.hasMarks?source.cover.image.width:0},
      coverBox:{value:source?new THREE.Vector4(source.bounds[0],source.bounds[1],1/(source.bounds[2]-source.bounds[0]),1/(source.bounds[3]-source.bounds[1])):new THREE.Vector4(0,0,1,1)}};
    const material=new THREE.MeshLambertMaterial();
    if (kind==='curb') {material.polygonOffset=true;material.polygonOffsetFactor=-1;material.polygonOffsetUnits=-2;}
    const shader=kind==='curb' || kind==='sidewalk'?'concrete':kind==='deck'?'street':kind;
    material.onBeforeCompile=program=>{Object.assign(program.uniforms,uniforms);groundProgram(program,shader);};
    material.customProgramCacheKey=()=>`ground:${shader}`;
    material.name=`ground.${kind}`;
    return material;
  }
  const paint=new THREE.MeshLambertMaterial({vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-6});
  paint.onBeforeCompile=program=>{
    program.vertexShader=program.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vGround;')
      .replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvGround=(modelMatrix*vec4(transformed,1.)).xyz;');
    program.fragmentShader=program.fragmentShader.replace('#include <common>',`#include <common>
      varying vec3 vGround;
      float pHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
      float pNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(pHash(i),pHash(i+vec2(1,0)),f.x),mix(pHash(i+vec2(0,1)),pHash(i+vec2(1,1)),f.x),f.y);}`)
      .replace('#include <color_fragment>',`#include <color_fragment>
      {
        float r=length(vViewPosition);
        float wear=pNoise(vGround.xz*7.)*.5+pNoise(vGround.xz*23.)*.3+pNoise(vGround.xz*.35)*.2;
        diffuseColor.a*=mix(.92,smoothstep(.16,.36,wear)*.9,1.-smoothstep(12.,45.,r));
        diffuseColor.a*=1.-smoothstep(420.,640.,r);
        // Filled cracks and patches darken what is under them; they are not paint.
        float top=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b));
        diffuseColor.a*=mix(1.,mix(.7,.3,smoothstep(.06,.078,top)),1.-smoothstep(.1,.15,top));
        diffuseColor.rgb*=.78;
      }`);
  };
  paint.customProgramCacheKey=()=>'ground:paint';
  paint.name='ground.paint';
  return {
    paint,uniforms:shared,
    /** The turf colour the shader settles to, for things that grow out of it. cls: cover channel (0 lawn, 1 dry, 2 rough, 3 forest ...). */
    turf(lushness,cls) {
      const p=shared.pal.value.map(v=>[v.x,v.y,v.z]),s=(e0,e1,v)=>{const t=Math.max(0,Math.min(1,(v-e0)/(e1-e0)));return t*t*(3-2*t);},mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
      const wet=Math.max(0,Math.min(1,lushness*1.1-.03)),mid=mix(p[1],p[0],.62).map((v,i)=>v*[1.04,1,.9][i]);
      const turf=mix(p[1],mix(mid,p[0],s(.42,.8,wet)),s(.12,.5,wet));
      if (cls===1) return mix(p[1],turf,.3);
      if (cls===2) return mix(mix(p[2],p[0],wet*.3),p[1].map(v=>v*.8),.16*(1.15-wet));
      if (cls===3) return mix(p[3],p[2],.2);
      if (cls>=4 && cls<=6) return p[cls];
      return turf;
    },
    /** What grows at a point of a tile: {tint:[r,g,b] linear, class} in the grass kit's classes, or null off open ground. */
    coverAt(cover,x,z,arid=false) {
      const {data,size,bounds}=cover,cell=(bounds[2]-bounds[0])/size;
      const i=Math.max(0,Math.min(size-1,Math.floor((x-bounds[0])/cell))),j=Math.max(0,Math.min(size-1,Math.floor((z-bounds[1])/cell)));
      const a=(j*size+i)*4,b=a+size*size*4,c=b+size*size*4;
      if (data[c+2]<128 || data[b+3]>127 && data[c+1]<253) return null; // rows stand there, not grass
      let best=0,at=-1;
      for (let k=0;k<4;k++) {
        if (data[a+k]>best) {best=data[a+k];at=k;}
        if (data[b+k]>best) {best=data[b+k];at=4+k;}
      }
      const rock=a+size*size*4*cover.rockLayer,stone=cover.hasRock?data[rock+3]:0;
      if (stone>best) return {tint:[data[rock]/stone,data[rock+1]/stone,data[rock+2]/stone],class:0,material:'bedrock'};
      const tint=this.turf(data[c]/255,at);
      let cls=[1,6,2,3,0,arid?4:0,0,5][at] ?? 0;
      const {bed,trunk,edge}=marksAt(cover,x,z);
      // A cover cell is half a metre: one that reaches the curb grows nothing, its neighbours lean over.
      if (bed>-.05 || edge<.16) cls=0;
      else if (trunk) {
        const bare=[0,.12,.8,.5,.75,.97][trunk.kind]*trunk.r;
        if (trunk.d<bare) cls=0;
        // What the mower cannot reach stands taller.
        else if ((cls===1 || cls===6) && trunk.d<bare+.42 && trunk.kind!==5) cls=7;
      }
      if (cls===1 && edge<.3) cls=8;
      const sparse=cls===0 && edge>=.3 && bed<=-.05 && !trunk && (at===4 || at===5) && data[a+1]+data[a+2]>=40;
      return {tint,class:cls,grassClass:sparse?4:cls};
    },
    setRegion(biome) {const p=paletteFor(biome);NAMES.forEach((n,i)=>shared.pal.value[i].set(...p[n]));},
    get(kind,source) {
      const fixed=FIXED.has(kind) || kind==='curb' || kind==='sidewalk',key=`${kind}|${fixed?'':source?.key ?? 'none'}`;
      if (!cache.has(key)) cache.set(key,build(kind,fixed?null:source));
      return cache.get(key);
    },
    release(source) {
      for (const [key,material] of cache) if (key.endsWith(`|${source.key}`)) {material.dispose();cache.delete(key);}
    },
  };
}
