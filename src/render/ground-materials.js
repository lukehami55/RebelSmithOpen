// Ground and pavement kit materials. Every colour is a palette entry; a cover
// map says which kit applies where (see gen/ground/cover.js). Detail scans fade
// to each material's own mean with distance, so nothing shifts on approach.
import {groundMix} from '../core/region.js';
import * as THREE from 'three';
import {marksAt} from '../gen/vegetation/ground-marks.js';
import {seasonal} from './season-shade.js';
import {uAnchor} from './anchor.js';
import {roadLook} from '../core/roadlook.js';
import {FIELD_SURFACE} from '../gen/rural/field-surface.js';
import {env} from './environment.js';
import {LAWN_GLSL,LOT,KINDS as KEPT,TURNS} from './lawn-shade.js';
import {FOOT} from '../core/lawn-code.js';
import {UNEVEN} from './uneven.js';
import {incident,incidentPars,incidentRoad} from './incident.js';
import {LOCAL_SKY,localUniforms} from './local-sky.js';
import {createLaneSheet} from './lane-sheet.js';
import {lookKey,relook} from './surface-look.js';
import {ASPHALT as AGED,lampGain,lit,measured} from '../core/albedo.js';
import {TURF_TONE,look,tone} from '../core/look.js';
import {BREADTH,STANDS,STONES} from './stones.js';
import {LAWNS,SPAN} from './textures.js';
import {EdgeMap} from './edge-map.js';
import {LAID_PARS,LAID_VERT,WORN,wornBody} from './laid.js';

const ROAD=measured('road');
/** Asphalt of a level, as gen/roads/pavement.js asphaltTone has it. */
const TAR=level=>ROAD?`(${AGED[0]}+${AGED[1]}*${level})`:`(.045+.32*pow(${level},1.3))`,LOT_WAS='mix(.1,.195,smoothstep(.1,.9,age))';

// Linear reflectances. parched..lush for turf; one value for the rest. The greens are far calmer than turf held in the hand: beside
// photographs of 20 real streets ours stood out at 1.6 times their colour, straw as much as green (December 2026).
const PALETTES={
  default:{lush:[.120,.135,.082],parched:[.244,.214,.134],rough:[.119,.133,.063],forest:[.090,.071,.042],soil:[.128,.104,.075],gravel:[.27,.25,.22],sand:[.43,.38,.28],crop:[.098,.118,.060],bed:[.098,.062,.04]},
  desert:{lush:[.128,.141,.086],parched:[.245,.201,.130],rough:[.2,.165,.1],forest:[.18,.135,.09],soil:[.27,.19,.125],gravel:[.33,.265,.2],sand:[.44,.35,.24],crop:[.109,.123,.070],bed:[.33,.235,.165]},
  southeast:{lush:[.116,.135,.078],parched:[.216,.199,.114],rough:[.110,.128,.060],forest:[.138,.085,.048],soil:[.23,.115,.066],gravel:[.28,.25,.21],sand:[.46,.41,.32],crop:[.098,.118,.059],bed:[.135,.07,.036]},
  florida:{lush:[.123,.141,.082],parched:[.235,.219,.138],rough:[.107,.119,.072],forest:[.123,.099,.054],soil:[.2,.17,.12],gravel:[.34,.32,.28],sand:[.55,.5,.41],crop:[.101,.122,.064],bed:[.13,.078,.045]},
  california:{lush:[.124,.138,.083],parched:[.259,.215,.130],rough:[.22,.18,.09],forest:[.131,.099,.057],soil:[.2,.15,.1],gravel:[.29,.26,.22],sand:[.45,.39,.29],crop:[.100,.118,.063],bed:[.115,.074,.047]},
  northwest:{lush:[.105,.127,.074],parched:[.197,.184,.106],rough:[.097,.119,.057],forest:[.072,.062,.038],soil:[.1,.077,.052],gravel:[.23,.22,.2],sand:[.38,.35,.28],crop:[.093,.114,.059],bed:[.07,.044,.03]},
  mountain:{lush:[.122,.135,.085],parched:[.238,.209,.137],rough:[.15,.145,.075],forest:[.123,.091,.054],soil:[.2,.15,.1],gravel:[.3,.27,.235],sand:[.4,.34,.25],crop:[.100,.118,.063],bed:[.125,.085,.055]},
};
// Red clay is the Piedmont's and the inner coastal plain's. The interior South, from the Ozarks to the valleys of Illinois and Ohio, lies on
// brown loess and shale, the Delta and the outer coast on grey-brown silt and sand.
PALETTES.south={...PALETTES.southeast,forest:[.112,.08,.048],soil:[.15,.117,.081]};PALETTES.silt={...PALETTES.southeast,forest:[.118,.086,.053],soil:[.168,.136,.098]};
PALETTES.highdesert=PALETTES.desert;PALETTES.hawaii=PALETTES.florida;PALETTES.plains=PALETTES.mountain;
export const paletteFor=biome=>PALETTES[biome] ?? PALETTES.default;
const NAMES=['lush','parched','rough','forest','soil','gravel','sand','crop','bed'];

const LEAVES=look.has('leaves');
// ?look=lawns: concrete as it lies in the street, held against a white thing in the same photograph (paint, a house number), so that no camera's own
// tint counts: two places have it grey, three tan, the middle one red 1.06 and blue .87 of its green. So it goes from the one to the other along a street.
const CEMENT=LAWNS?'flatColor*=mix(vec3(.97,.965,.94),vec3(1.04,.95,.8),gNoise(w*.013+5.));':'';
// ?look=lawns: the scans of textures.js. One beside itself, turned, in patches with ragged edges: never two at once but on the edge between
// them, or each would grey the other out. What it says of the way the ground leans lies in dTilt until the next is read.
const SCANS=/* glsl */`vec2 dTilt=vec2(0.);
const mat2 dTurnA=mat2(.921,.389,-.389,.921),dTurnB=mat2(-.53,.848,-.848,-.53);
const float dSpan[${SPAN.length}]=float[${SPAN.length}](${SPAN.map(v=>v.toFixed(3)).join()});
void scanOne(mat2 turn,vec2 n,float layer,float share,inout vec3 c){
  mat2 m=turn/dSpan[int(layer)];vec3 at=vec3(m*n+(turn[0].x<0.?.37:0.),layer);vec2 x=m*gDx,y=m*gDy;
  c+=share*textureGrad(detailColor,at,x,y).rgb*4.;
  if (gNear>0.) {vec3 t=textureGrad(detailNormal,at,x,y).xyz*2.-1.;dTilt+=share*(vec2(-t.x,t.y)/max(.3,t.z)*turn);}
}
vec3 detail(vec2 n,float scale,float layer){
  float k=smoothstep(.45,.55,gNoise(n*.41+layer*9.)*.8+.2*gNoise(n*3.1+layer));
  vec3 c=vec3(0.);dTilt=vec2(0.);
  if (k<.99) scanOne(dTurnA,n,layer,1.-k,c);
  if (k>.01) scanOne(dTurnB,n,layer,k,c);
  // Concrete is a smooth thing: its scan is of one washed out to the stones.
  return layer>5.5?1.+(c-1.)*.45:c;
}
/** Where the ray to n first meets the tufts, how far toward the eye; high: the height there, 0 to 1. e: metres it runs over the ground for each it falls. */
vec2 tuftStand(vec2 n,vec2 e,float layer,float tall,out float high){
  mat2 m=dTurnA/dSpan[int(layer)];vec2 u=m*n,d=m*e*tall;float a=length(m*gDx),b=length(m*gDy),lod=log2(max(min(a,b),max(a,b)*.12)*512.);
  float q=1.,was=1.,h=0.,before=0.;
  for (int i=0;i<10;i++) {h=textureLod(detailColor,vec3(u+d*q,layer),lod).a;if (h>=q) break;was=q;before=h;q-=.1;}
  // Between the last step above them and the first within: where the two lines cross.
  float over=was-before,under=h-q;q=max(0.,mix(was,q,over+under>1e-4?over/(over+under):0.));
  high=q;return e*tall*q;
}
`;
const PARS=/* glsl */`
varying vec3 vGround;
${LOCAL_SKY}
uniform float dropTime;
uniform vec4 uAnchor;
uniform mediump sampler2DArray cover;
uniform vec4 coverBox; // west, north, 1/width, 1/height
uniform vec3 pal[9];   // lush parched rough forest soil gravel sand crop bed
uniform float coverMarks; // texels across, 0 where the cover has no marks layer
uniform mat3 coverLush; // the usual lushness of turf, every 128 m of the tile, a column to a row from north to south; below 0: the far country, whose cover says it in layer 2
uniform float roadFilm,roadRain,roadMirror,roadNight,roadPools;
uniform vec3 uCrop;uniform vec4 uRest,uWild;uniform vec2 uTurf;uniform float uDay; // the season's grass and fields (environment.js)
// Earth between thin grass is dulled by last year's straw and dust: in red country, too, no orange patch lies in a green lawn.
vec3 trodden(vec3 c){return mix(c,dot(c,vec3(.3,.6,.1))*vec3(1.25,.98,.72),.7*uTurf.x);}
uniform mediump sampler2DArray detailColor;
uniform mediump sampler2DArray detailNormal;
uniform sampler2D stoneGrain;
vec2 gDx,gDy;float gNear;
${TURF_TONE}float gHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float gNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(gHash(i),gHash(i+vec2(1,0)),f.x),mix(gHash(i+vec2(0,1)),gHash(i+vec2(1,1)),f.x),f.y);}
// Blocks of a face of rock as light and shade, 1 on average: at: along it and up, size: of a block, px: of a pixel. Each row breaks where it likes.
float gBlocks(vec2 at,vec2 size,vec2 px){
  vec2 q=at/size;
  at+=size*(vec2(gNoise(q*.8),gNoise(q*.7+31.))-.5)*vec2(1.1,.75)+size*(vec2(gNoise(q*2.7+7.),gNoise(q*2.3+3.))-.5)*.3;
  float y=at.y/size.y;y+=.9*sin(y*.9)*gNoise(vec2(y*.13,2.));
  float row=floor(y),wide=size.x*mix(.5,2.4,gHash(vec2(row,7.))),x=at.x/wide+9.*gHash(vec2(row,3.)),g=fract(x),h=gHash(vec2(floor(x),row)),w=gHash(vec2(row,floor(x)+.5));
  float v=mix(.3,1.45,h*mix(.4,1.,h))*mix(.35,1.,min(smoothstep(-.1,.42,1.-fract(y)+.3*w),smoothstep(-.06,.2,min(g,1.-g)+.2*fract(w*7.))));
  return mix(1.,v/.72,1.-smoothstep(.3,.95,max(px.x/wide,px.y/size.y)));}
float gFbm(vec2 p){return gNoise(p)*.55+gNoise(p*2.13+7.1)*.29+gNoise(p*4.31+3.7)*.16;}
${LAWN_GLSL}${UNEVEN('gNoise')}
/** What rain and wheels have washed to a kerb, 0..1 along it: a bed for ten strides, then swept clean. Its width and its ragged rim go by it. */
float washed(vec2 n){return smoothstep(.47,.72,gNoise(n*.052+61.)*.72+gNoise(n*.31+11.)*.28);}
/** Its colour: sand and road grit, a little browner where earth and rotten leaves are in it. Beside seven real kerbs in red country, too, the gutter was
 *  only a tenth warmer than its road. */
vec3 washedTone(vec2 n){vec3 t=mix(mix(pal[5],pal[6],.3),pal[4],.04+.16*gNoise(n*.23+83.));return mix(vec3(dot(t,vec3(.34))),t,.72)*(.8+.28*gNoise(n*2.7+4.));}
// The small unevenness of paving that water finds, 0..1 about .5; px: metres a pixel covers.
float wetLie(vec2 n,float px){
  return mix(gNoise(n*.23+17.),.5,smoothstep(1.2,4.,px))*.5+mix(gNoise(n*.83+5.),.5,smoothstep(.35,1.2,px))*.3+(px<.35?mix(gNoise(n*2.9+3.),.5,smoothstep(.1,.35,px)):.5)*.2;}
/** Where it stands deep enough to be a mirror: a few hollows, more of them and wider ones the longer it has rained. */
float wetPool(float lie,float px){float brim=mix(.93,.695,roadPools);return smoothstep(brim,brim+.028+.1*min(1.,px),lie);}
vec4 coverAt(vec2 w,float layer){return texture(cover,vec3((w-coverBox.xy)*coverBox.zw,layer));}
${LAWNS?SCANS:`// Two rotated scales of a layer, mixed by slow noise, hide the repeat. Gradients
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
`}/** A drive's years: hairline cracks that wander, and the drips under where a car stands. aged 0..1; both gone before they are thinner than a pixel. */
float driveWear(vec2 n,vec2 w,float px,float aged,float range){
  float k=1.,show=1.-smoothstep(22.,55.,range);
  if (show<=0.) return k;
  float fine=1.-smoothstep(.01,.045,px);
  if (fine>0.) {
    float c=abs(gNoise(n*.42+gNoise(n*1.7)*.35)-.5);
    k*=1.-.55*fine*(1.-smoothstep(.003,.005+px*.6,c))*aged*smoothstep(.35,.5,gNoise(n*.17+31.));
  }
  vec2 spot=n/2.9,id=floor(spot);
  float pick=gHash(id+73.);
  if (pick>.72) {
    float d=length((fract(spot)-.3-.4*vec2(gHash(id+11.),gHash(id+23.)))*2.9)+(gNoise(n*5.1)-.5)*.22;
    k*=1.-(pick-.62)*1.05*smoothstep(.42,.04,d);
  }
  return mix(1.,k,show);
}
${LAWNS?`vec3 detailSlope(vec2 w,float scale,float layer){return vec3(-dTilt.x,dTilt.y,1.);}`:`vec3 detailSlope(vec2 w,float scale,float layer){return gNear>0.?textureGrad(detailNormal,vec3(w/scale,layer),gDx/scale,gDy/scale).xyz*2.-1.:vec3(0.,0.,1.);}`}
`;

// Slow, faint changes of tone; what the eye takes for asphalt is its single stones (STONY below). All that has a direction (oil, joints,
// cracks, patches) belongs to the lane and lies on the lane sheet (lane-sheet.js).
const ASPHALT=/* glsl */`
      float px=max(length(gDx),length(gDy)),fade=1.-smoothstep(44.,112.,range);
      float wear=gNoise(n*.29+11.);
      near=flatColor*(1.+.05*(wear-.5)+.08*(gNoise(n*1.7+4.)-.5)*(1.-smoothstep(.2,.6,px)));
      // Paler and more open along the edge, where no wheel runs and the binder goes first.
      float rim=step(0.,seasonEdge)*(1.-smoothstep(.06,.62,seasonEdge+.5*(gNoise(n*.9+4.)-.5)));
      near*=1.+rim*fade*.16*(.4+.6*age);`;

// Beside photographs of real roads ours had their contrast upside down: at seven metres a real one varies by 14 % from one pixel to the next,
// 11 at two, 6 at four and 3 at eight, ours by 3 at every size, a carpet with clouds. So each stone is there with its light and its slope
// (stones.js), read once, over two pixels' breadth (BREADTH, stones.js): a street photograph holds no more than that. At half the contrast, read
// pixel by pixel, the road turned to a sheet; at two pixels only the finest speckle goes. What lies open is a trifle
// darker than what fines have filled: any more, and clouds lie on the road.
const STONY=kind=>/* glsl */`
    if (range<300.${kind==='driveAsphalt'?'':' && (vFinish<.5 || vFinish>5.5 || vFinish>2.5 && vFinish<3.5)'}) {
      // Turned, so that no row of the picture runs with a street.
      float size=${STONES.size.toFixed(3)}${kind==='driveAsphalt'?'':'*(vFinish>6.5?1.15:1.)'};mat2 turn=mat2(.921,.389,-.389,.921)/size;
      vec4 stone=textureGrad(stoneGrain,turn*n,${BREADTH}*turn*gDx,${BREADTH}*turn*gDy);
      // Here fines have filled it, there it stands open, and most of all along the edge, where nothing rolls. What the wheels have polished
      // the lane sheet knows (lane-sheet.js).
      float open=smoothstep(.25,.75,gNoise(n*.37+13.)*.55+gNoise(n*1.3+5.)*.45),rough=${kind==='driveAsphalt'?'.62':STANDS('age')}*mix(.62,1.12,.6*open+.4*gNoise(n*6.1+3.))*(1.-smoothstep(180.,300.,range))*(1.-.25*min(1.,roadFilm));
      ${kind==='street'?'rough*=1.+.3*step(0.,seasonEdge)*exp(-2.2*max(0.,seasonEdge));':''}
      ${kind==='driveAsphalt'?'':'if (vFinish>2.5 && vFinish<3.5) rough*=.27;else if (vFinish>6.5) rough*=.9;'}
      float wide=max(length(gDx),length(gDy));
      ${kind==='driveAsphalt'?'':'diffuseColor.rgb*=1.+.05*(.5-open)*(1.-smoothstep(.2,.6,wide));'}
      // A glint is the sun's: it goes with it.
      float sunny=0.;
      #if NUM_DIR_LIGHTS > 0
        sunny=min(1.,directionalLights[0].color.g);
      #endif
      diffuseColor.rgb*=max(vec3(.12),1.+rough*((stone.r*3.984-1.)*vec3(1.05,1.03,.98)+(stone.a-${STONES.glint})*2.8*sunny*mix(.4,1.2,open)*(1.-min(1.,roadFilm))));
      stoneSlope=(stone.gb-.502)*6.07*.15*rough*turn*size;
    }`;
// ?look=lawns: what grows and lies on soft ground. A lawn is no carpet: its tufts hide one another, shade one another and are dark between, so
// it is paler seen from above than along, and changes with the sun. Near by (past 25 m nobody can tell) the ray is walked through their height.
const GROWN=/* glsl */`
      vec3 blades=vec3(1.),litter=vec3(1.),grit=vec3(1.),grain=vec3(1.);vec2 lean=vec2(0.);
      float green=(1.-bed)*(1.-needle)*(1.-bare),turfy=A.x+A.y+A.z+B.w;
      if (turfy*green>.02) {
        vec2 at=n;float light=1.,deep=.3,close=1.-smoothstep(12.,25.,range),dry=smoothstep(-.12,.12,gRest*1.05-.02-(gNoise(n*5.3)*.45+gNoise(n*1.9)*.35+gNoise(n*14.)*.2)*.95),layer=step(.5,dry);
        if (close>0.) {
          vec3 eye=normalize(cameraPosition-vGround);
          float tall=mix(.036*lawnCut(gLot),.11,min(1.,A.z*1.3))*mix(.6,1.3,gNoise(n*.9+21.)*.6+gNoise(n*.31+2.)*.4)*close,high;
          at+=tuftStand(n,eye.xz/max(.06,eye.y)*uAnchor.xy,layer,tall,high);
          // The sky reaches between the tufts, the sun does not: in shade and under cloud a lawn is far more even (darkest over lightest third
          // of a verge .8 in the photograph of a grey day, ours .5). What the sun alone is kept from is taken off its light (turfSun).
          light=mix(1.,.66+.55*high,.8*close);turfSun=mix(1.,(.42+.94*high)/(.66+.55*high),.8*close);
          deep=mix(deep,1.-smoothstep(.1,.6,high),close);
          #if NUM_DIR_LIGHTS > 0
            // The next tuft toward the sun: how far it stands above the line to it.
            vec3 sun=(vec4(directionalLights[0].direction,0.)*viewMatrix).xyz;
            float rise=min(1.-high,.4),block=textureLod(detailColor,vec3(dTurnA*(at+sun.xz*uAnchor.xy/max(.15,sun.y)*tall*rise)/dSpan[int(layer)],layer),1.).a-high-rise;
            turfSun*=1.-.55*close*smoothstep(0.,.12,block);
          #endif
        }
        // Straw and green stand side by side, tuft by tuft, not mixed to olive.
        blades=vec3(0.);
        if (dry<.99) {blades+=(1.-dry)*detail(at,0.,0.);lean+=(1.-dry)*dTilt;}
        if (dry>.01) {blades+=dry*detail(at,0.,1.);lean+=dry*dTilt;}
        // The tips are the driest, green only down between.
        float y=dot(blades,vec3(.3,.6,.1)),tip=smoothstep(.85,1.6,y);
        blades=mix(vec3(y),blades,.5)*mix(vec3(1.),vec3(1.1,.95,.8),tip*(${WORN?'.15+.85*gRest':'.45+.55*gRest'}));
        // Worn thin: brown patches a stride or two across with ragged edges, dead stalks and earth. Few on a kept lawn in its growth, many at rest.
        float care=gLot<0.?.5:gHash(vec2(gLot,7.)),thin=gNoise(n*.37+gLot)*.5+gNoise(n*1.27+3.)*.3+gNoise(n*4.7)*.2;
        // Worn most a stride from the kerb and at the foot of a tree, where it is trodden and dry.
        float tired=smoothstep(-.07,.07,thin-.82+.1*care+.21*gRest+.2*(1.-smoothstep(.1,1.1,seasonEdge))+.3*smoothstep(.35,1.,under))*turfy*${WORN?'mix(.4+.4*gRest,.8*gWear,uTurf.x)':'.8*(1.-.88*uTurf.x)'};
        blades=mix(blades,mix(vec3(dot(pal[4],vec3(.3,.6,.1)))*vec3(1.2,.98,.68),pal[1]*.9,.35+.45*gNoise(n*9.))/max(flatColor,vec3(.02))*mix(1.,y,.75),tired)*light*mix(vec3(1.),vec3(1.16,1.,.74),deep*${WORN?'(.45+.55*gRest)':'1.'}); // down between the blades lies thatch, not green
        lean*=.35*turfy*green;
      }
      if (A.w+needle>.02) {litter=detail(n,0.,4.);lean+=dTilt*min(1.,A.w+needle)*(1.-bed)*.8;}
      if (bed>.02) {litter=mix(litter,detail(n,0.,5.),bed);lean+=dTilt*bed*.8;}
      if (B.x+B.y+bare>.02) {grit=detail(n,0.,2.);lean+=dTilt*min(1.,B.x*.6+B.y+bare*.6)*.9;grit=mix(grit,(1.+(grit-1.)*.55)*(.8+.4*gNoise(n*2.3+7.)),clamp((B.x+bare)/max(.01,B.x+B.y+bare),0.,1.));}
      if (gSide>0. && B.y>.02) {
        // Single stones, a few as big as a fist's half.
        float s=${STONES.size.toFixed(3)}*3.1;mat2 lie=mat2(.788,.616,-.616,.788)/s;
        float stones=textureGrad(stoneGrain,lie*n,lie*gDx,lie*gDy).r*3.984;
        grit=mix(grit,mix(vec3(1.),grit,.5)*mix(1.,max(.2,stones),.62),gSide);
      }
      if (B.z>.02) {grain=detail(n,0.,3.);lean+=dTilt*B.z*.5;}
      vec3 grown=blades*turfy+litter*A.w+grit*(B.x+B.y)+grain*B.z;
      grown=mix(mix(mix(grown,grit,bare),litter,needle),litter,bed);
      // On a face of rock nothing stands up.
      if (gFace.a>.01) {grown=mix(grown,detail(n,0.,2.),gFace.a);lean*=1.-gFace.a;turfSun=mix(turfSun,1.,gFace.a);}
      near=flatColor*grown;
      slope=vec3(-lean.x,lean.y,.55)/.55;
`;
// near: full kit finish. flatColor: the same finish averaged, used beyond its range.
const KINDS={
  ground:{range:[70,240],body:/* glsl */`
    // Break class outlines with blade-scale noise so kits interlock instead of blurring.
    vec2 j=w;
    if (f<1.) j+=(vec2(gNoise(w*1.7),gNoise(w*1.7+31.))-.5)*1.1*(1.-f);
    vec4 A=coverAt(j,0.),B=coverAt(j,1.),C=coverAt(w,2.);
    float pixel=max(length(gDx),length(gDy)),gLot=-1.;
    if (A.x+A.y>.05 && pixel<1.6) {
      // Whose lawn (lawn-shade.js): the nearest cell's, asked a little way off, so the line between two is a mown one, not a stair.
      float side=1./coverBox.z;vec2 cells=vec2(textureSize(cover,0).xy);
      gLot=floor(texelFetch(cover,ivec3(ivec2(clamp(floor((w+(vec2(gNoise(w*1.3),gNoise(w*1.3+17.))-.5)*1.1-coverBox.xy)*coverBox.zw*cells),vec2(0.),cells-1.)),2),0).a*255.+.5)-209.;
      if (gLot<0. || gLot>44.) gLot=-1.;
${WORN?`      // Along paving the cells say how near that is, not whose the grass is: ask a stride away on all sides.
      if (gLot<0. && C.b*255.<200.) for (int i=0;i<4 && gLot<0.;i++) {
        vec2 off=i<2?vec2(i<1?1.5:-1.5,0.):vec2(0.,i<3?1.5:-1.5);
        gLot=floor(texelFetch(cover,ivec3(ivec2(clamp(floor((w+off-coverBox.xy)*coverBox.zw*cells),vec2(0.),cells-1.)),2),0).a*255.+.5)-209.;
        if (gLot<0. || gLot>44.) gLot=-1.;
      }
`:''}    }
    float macro=gFbm(w*.06),patchy=gNoise(w*.31+5.)*.66+gNoise(w*.71+12.)*.34,broad=gNoise(w*.017+17.);
    float total=max(.001,dot(A,vec4(1.))+dot(B,vec4(1.)));
    A/=total;B/=total;
    // Beside a road (gen/ground/verge.js) grit and grass do not blend: tufts stand in the grit and tongues of it run into the grass.
    float gGrit=B.y,gSide=B.y>.01?1.-smoothstep(3.3,3.9,(C.b*255.-128.)/32.):0.,gGrows=min(1.,uTurf.x+uTurf.y),gWorn=gSide*gGrows*min(1.,4.*B.x);
    if (gSide>0. && pixel<.7) {
      // (Earth worn bare there while things grow frays with it: gen/vegetation/lawn-marks.js, markVerge.)
      float earth=B.x*gGrows,bared=B.y+earth,grit=bared*(1.+.65*(1.-bared)*(1.-2.*smoothstep(.2,.9,(C.b*255.-128.)/32.)));
      // As much of the ground is grit as the cover says: a tenth of it is a patch here and there, not nothing.
      float frayed=smoothstep(.36,.64,.5+.105*log((grit+.012)/(1.012-grit))+(gNoise(w*.9+3.)*.5+gNoise(w*3.3+21.)*.32+gNoise(w*9.1+5.)*.18-.5)*1.15),left=1.-bared;
      frayed=mix(bared,left>.03?frayed:bared,gSide*(1.-smoothstep(.25,.7,pixel)));
      float rest=left>.03?(1.-frayed)/left:1.;
      A*=rest;B.zw*=rest;B.x=(B.x-earth)*rest+earth/bared*frayed;B.y*=frayed/bared;
    }
    // Dry patches: the read condition shifted by noise at three scales, so their edges wander like real ones.
    float wet=clamp(C.r*1.1-.03+(patchy-.5)*.3+(macro-.5)*.2,0.,1.);
    // What nobody waters is green or straw by the month and the country (uRest.w, grass-year.js), not by the day the picture was taken from the air:
    // that says only which patch is the better one. Where it is lush while all round it is burnt somebody does water it.
    float gStraw=clamp(uRest.w*1.1-.04+(patchy-.5)*.4*(1.-uRest.w)*smoothstep(0.,.2,uRest.w),0.,1.),gWild=(gLot<0.?.7:gLot>=27.?.12:0.)*(1.-smoothstep(.72,.88,C.r)*smoothstep(.3,.6,uRest.w));
    wet=mix(wet,clamp(.98-gStraw+(patchy-.5)*.3+(macro-.5)*.2,0.,1.),gWild);
    // Where and while it rains a mown lawn is green to its edges: the picture from the air only says which part is the better one. Where summers
    // are dry a lawn is let go, but for the one in four that is fed and what is far greener than all round it (season-climate.js, uTurf).
    A.xy+=vec2(1.,-1.)*A.y*.85*uTurf.x*(1.-gWorn);
    wet=mix(wet,mix(.74,1.,wet),.8*uTurf.x);
    wet*=1.-uTurf.y*(gLot>=0. && gLot<9.?.25:1.)*(1.-smoothstep(.8,.95,C.r))*mix(.72,1.,patchy);
    vec3 turf=mix(pal[1],mix(mix(pal[1],pal[0],.62)*vec3(1.04,1.,.9),pal[0],smoothstep(.42,.8,wet)),smoothstep(.12,.5,wet));
    float gRest=0.;
    #if defined( SEASON_LIVE ) || defined( SEASON_LEAN )
    // At rest: lawns dull to olive and straw as growth stops, the thin and dry patches first and furthest, and green again in spring
    // (grass.js does the same to the blades). What is fed and watered keeps some green under the straw.
    float gRich=clamp(wet*1.15-.2+(patchy-.5)*.7,0.,1.);
    gRest=seasonDormant()>0.?smoothstep(0.,.3+.27*gRich,seasonDormant())*(1.-.25*gRich):0.;
    gRest=lawnRest(gLot,gRest);
    gRest*=mix(1.,smoothstep(.05,.6,gStraw),gWild*1.4);
    turf=mix(turf,uRest.rgb*mix(.84,1.14,patchy),gRest);
    #endif
    // Dormant turf: straw with living tufts through it, down to the grain of the tufts where that can be seen.
    vec3 dryTurf=mix(pal[1],turf,.5);
    if (A.y>.02) {
      float fine=1.-smoothstep(45.,130.,range),tuft=gNoise(w*.23+4.)*.55+mix(.5,gNoise(w*1.15+8.)*.6+gNoise(w*3.3)*.4,fine)*.45;
      dryTurf=mix(pal[1]*vec3(.94,.95,.97),turf,mix(.24+.52*smoothstep(.3,.72,tuft),1.,gWild*1.2*(1.-smoothstep(.1,.6,gStraw))));
    }
    // Finer grain only where something uses it.
    float clump=.5,strawy=0.;
    if (A.z+A.w>.02 || coverMarks>0. && range<150.) {
      clump=gNoise(w*.8+2.)*.64+gNoise(w*1.9+9.)*.36;
      clump=mix(.5,clump,max(1.-smoothstep(105.,150.,range),smoothstep(.02,.08,A.z+A.w)));
    }
    if (A.z>.02) strawy=smoothstep(.45,.75,gNoise(w*.19+9.)*.62+gNoise(w*.44+3.)*.38);
    // Keep visible variation across mown yards even after individual
    // blades have faded into the ground. Dry and shaded patches differ.
    vec3 cLawn=turf*mix(.81,1.17,macro)*mix(.92,1.07,broad)*mix(.89,1.07,patchy);
    vec3 cDry=dryTurf*mix(.78,1.15,macro)*mix(.87,1.1,patchy);
    cLawn*=mix(mix(vec3(.91,.98,.87),vec3(.76,.95,.71),smoothstep(.22,.68,wet)),vec3(.93),gRest);
    cDry*=vec3(.93,.98,.92);
${WORN?`    // Fed and watered unevenly, shaded here and dry there: a lawn goes from dark to light and back over a few strides, softly, and where it is
    // light it is yellower. While it grows its dry places are pale green; straw is for the ones at rest.
    float swell=gNoise(n*.27+51.)*.5+gNoise(n*.58+7.)*.33+gNoise(n*1.31+3.)*.17;
    cLawn=mix(vec3(dot(cLawn,vec3(.3,.6,.1))),cLawn,mix(.78,1.,gRest));
    cLawn*=mix(vec3(1.),vec3(.72,.97,.72),(1.-gRest)*(1.-smoothstep(.2,.55,wet)))*mix(vec3(1.),mix(mix(vec3(.68,.76,.8),vec3(.84,.88,.86),uTurf.x*.55),mix(vec3(1.36,1.24,1.06),vec3(1.1,1.12,1.04),uTurf.x*.55),smoothstep(.2,.8,swell)),1.-.5*gRest)*mix(vec3(1.),vec3(.88,1.,.78),uTurf.x);
`:''}${WORN?`    // Dry and green run into one another while the grass grows; there is no line round a dry patch.
    cDry=mix(cDry,cLawn,.7*(1.-gRest)*(1.-gWorn));
`:'    cDry=mix(cDry,cLawn,.7*uTurf.x*(1.-gRest)*(1.-gWorn));\n'}    if (gLot>=0.) {vec3 own=mix(vec3(1.),lawnTone(gLot,gRest),(1.-smoothstep(.5,1.6,pixel))*(1.-.25*uTurf.x));cLawn*=own;cDry*=mix(vec3(1.),own,.7);}
    if (uTurf.x>0.) {
      vec2 at=clamp(((w-coverBox.xy)*coverBox.zw*264.-4.)/128.,0.,2.),knot=min(floor(at),1.);at-=knot;ivec2 k=ivec2(knot);
      float gUsual=coverLush[0][0]<0.?C.g:mix(mix(coverLush[k.y][k.x],coverLush[k.y][k.x+1],at.x),mix(coverLush[k.y+1][k.x],coverLush[k.y+1][k.x+1],at.x),at.y);
      vec3 own=mix(vec3(1.),lawnDrift(C.r-gUsual+(patchy-.5)*.3),uTurf.x*(1.-gRest));
      cLawn*=own;cDry*=own;
    }
    vec3 cRough=mix(mix(pal[2],pal[0],wet*.3),pal[1]*.8,strawy*.42*(1.15-wet)*(1.-.5*uTurf.x))*mix(.72,1.2,clump)*mix(.92,1.08,broad)*mix(vec3(1.),vec3(.86,1.02,.8),uTurf.x*(1.-uWild.a));
    // Tall grass stands dead and tan from autumn until the new growth has hidden it.
    vec3 gTall=pal[2];
    if (uWild.a>0.) {
      cRough=mix(cRough,uWild.rgb*mix(.66,1.22,clump)*mix(.9,1.1,broad)*mix(vec3(.97,1.03,1.),vec3(1.05,.95,.92),strawy),uWild.a*mix(.96,.74,wet*(1.-strawy)));
      gTall=mix(gTall,uWild.rgb*.72,uWild.a*.8);
    }
    vec3 cForest=mix(mix(pal[3],gTall,.22)*1.2,gTall*.86,.12+.62*smoothstep(.4,.72,clump))*mix(.82,1.16,patchy);
    vec3 cSoil=pal[4]*mix(.82,1.14,patchy),cGravel=pal[5]*mix(.88,1.1,patchy)*mix(.95,1.05,macro),cSand=pal[6]*mix(.9,1.07,macro),cCrop=pal[7]*mix(.85,1.15,macro)*mix(vec3(1.24,1.12,1.),vec3(.76,.9,.98),wet);
    // Light deposits on earth and worn-through pockets of stone. Reuse
    // the same anchored fields at all distances, including the horizon.
    float deposit=smoothstep(.32,.7,.52*macro+.31*broad+.17*patchy);
    cSoil=mix(cSoil*.91,cGravel,.38*deposit);
    cGravel=mix(cGravel*1.04,pal[4],.34*(1.-deposit));
    // What lies beside a road is its own crumbs, sand and earth: greyer and duller than a yard's clean stone.
    if (gSide>0.) cGravel=mix(cGravel,mix(mix(vec3(dot(pal[5],vec3(.33)))*vec3(1.05,1.,.92),pal[5],.4)*.66,pal[4]*1.15,.08+.34*gNoise(w*.47+41.))*mix(.8,1.14,patchy),gSide);
    cSoil=mix(cSoil,mix(trodden(cSoil),cGravel,.45),gSide*gGrows);
    ${FIELD_SURFACE}
    // Mowing leaves faint stripes; each lawn its own way.
    if (gLot>=0. && A.x>.1) cLawn*=1.+lawnStripe(n,gLot,normalize(cameraPosition.xz-w+1e-3),pixel)*(1.-.6*gRest);
    else if (A.x>.3 && range<70.) {
      vec2 lawn=w/38.,id=floor(lawn),at=fract(lawn);
      float a=gHash(id+11.)*3.1416,s=dot(w,vec2(cos(a),sin(a)))*2.9,edge=at.x*(1.-at.x)*at.y*(1.-at.y)*16.;
      cLawn*=1.+(.05+.09*smoothstep(.3,.7,lwNoise(n*.023+3.)))*sin(s)*smoothstep(.1,.5,edge)*smoothstep(.2,.6,wet)*(1.-smoothstep(35.,69.,range))*step(.25,gHash(id+5.));
    }
    float gCrown=0.,gWear=.12;
    if (A.x+A.y>.05 && range<260.) {
      // Under crowns, a step off the paving (nearer, that channel is the paving's).
      gCrown=(coverLush[0][0]<0.?.47:C.g)*smoothstep(.45,.9,(C.b*255.-128.)/32.);
      // While it grows a lawn is worn where nobody keeps it, under crowns and within a stride of the paving, and whole elsewhere: of 37 summer
      // streets half show next to no brown grass, a quarter over an eighth, one in ten over a third. The picture from the air does not tell which.
      vec4 mixed=lawnMix(n,gCrown+uTurf.x*(.9*gCrown+.6*(1.-smoothstep(.1,1.,(C.b*255.-128.)/32.))),gLot);gWear+=mixed.y;
      float shown=1.-smoothstep(130.,260.,range);
      ${WORN?'mixed.y*=mix(.4,1.,max(gRest,uTurf.x));':''}
      vec2 heads=lawnBloom(uDay);
      // Clover: darker and bluer than the grass, paler while it flowers. Thin turf lets last year's straw and the earth through.
      cLawn=mix(cLawn,cLawn*vec3(.74,.97,.84)+vec3(.02,.021,.016)*heads.x,mixed.x*.85*shown*(1.-gRest));
      vec3 thinned=mix(pal[1]*.95,trodden(pal[4]),.12+.36*patchy);
      cLawn=mix(cLawn,thinned,mixed.y*(gLot>=36.?.78:.46)*shown);
      cDry=mix(cDry,thinned,mixed.y*(gLot>=36.?.7:.4)*shown);
      cLawn*=1.+(.16*mixed.z*(patchy-.45)-.05*mixed.w)*shown;
    }
    // Where the last drawn trees end, a wood is its crowns seen from far off, not its floor.
    if (A.w>.02 && range>1700.) {
      vec3 gCrowns=mix(vec3(.054,.077,.042),pal[2]*.62,.3);
      #if defined( SEASON_LIVE ) || defined( SEASON_LEAN )
      // The same season as the drawn crowns before it: turned, then grey-brown wood as the leaves lie.
      gCrowns=mix(mix(gCrowns,vec3(.085,.055,.022),seasonWet().y*.65),vec3(.052,.046,.04),seasonWet().z*.55);
      #endif
      cForest=mix(cForest,gCrowns*mix(.78,1.2,macro),smoothstep(1700.,2600.,range));
    }
    ${TURF_TONE?`cLawn=turfTone(cLawn,gRest*step(-.5,gLot));cDry=turfTone(cDry,0.);cRough=turfTone(cRough,0.);cForest=turfTone(cForest,1.);cCrop=turfTone(cCrop,1.);
    `:''}flatColor=cLawn*A.x+cDry*A.y+cRough*A.z+cForest*A.w+cSoil*B.x+cGravel*B.y+cSand*B.z+cCrop*B.w;
    // Ground in the colour of the rock under it, and, where it is too steep for earth, the rock itself: its beds or its upright joints,
    // as far off as nothing else is built of it (gen/rock/country.js).
    vec4 gFace=vec4(0.);
    if (textureSize(cover,0).z>(coverMarks>0.?4:3)) {
      vec4 gRock=coverAt(w,coverMarks>0.?4.:3.);
      float bedded=step(.5,gRock.a),much=min(1.,(gRock.a*255.-128.*bedded)/127.);
      if (much>.01) {
        vec3 own=gRock.rgb*gRock.rgb,cross_=cross(dFdx(vGround),dFdy(vGround));
        float face=smoothstep(.72,.94,much),up=vGround.y,along=abs(cross_.x)>abs(cross_.z)?n.y:n.x,py=max(fwidth(up),pixel*.5),px=max(fwidth(along),1e-3);
        vec3 earth=mix(pal[4],own,.6)*mix(.84,1.12,patchy)*mix(.92,1.08,broad);
        face=smoothstep(.2,.7,face+(patchy-.5)*1.2*face*(1.-face)*4.);
        float relief=.8;
        if (face>.01) {
          up+=gNoise(vec2(along*.013,3.))*6.;
          vec2 at=vec2(along,up),px2=vec2(px,py);
          relief=bedded>.5?gBlocks(at,vec2(3.,1.7),px2)*mix(1.,gBlocks(at,vec2(17.,7.),px2),.65):gBlocks(at,vec2(2.6,7.),px2)*mix(1.,gBlocks(at,vec2(9.,29.),px2),.65);
          relief=mix(.62,relief*.52,smoothstep(90.,420.,range)); // close by, only what shows between the blocks that stand there
        }
        float shown=max(face,much*clamp(B.x+B.y+B.z+.75*A.y+.6*A.z+.35*A.w,0.,1.));
        gFace=vec4(mix(earth,own*relief,face),shown);
        flatColor=mix(flatColor,gFace.rgb,shown);
      }
    }
    float bed=0.,bare=0.,feet=0.,needle=0.,under=0.;
    if (coverMarks>0.) {
      float px=max(length(gDx),length(gDy)),edgeD=(C.b*255.-128.)/32.;
      seasonEdge=edgeD+1.8*(1.-B.x-B.y);
      // Planting beds: mulch with a cut edge.
      float bd=coverAt(w,3.).a*3.-1.5;
      if (bd>-.6 && range<150.) bd+=(gNoise(w*3.1)-.5)*.14;
      bed=smoothstep(-max(.035,px*.7),max(.035,px*.7),bd);
      if (range<150.) {
        float close=1.-smoothstep(105.,150.,range);
        // Along curbs and walks: a thin trodden line, then turf that leans over it.
        // wider and barer where feet cut the corner or salt has lain, grown shut where the lawn is kept.
        if (edgeD<1.2) {
          float trod=smoothstep(.45,.75,gNoise(w*.37+61.)*.7+gNoise(w*1.3+7.)*.3+lawnEdge(gLot));
          bare=smoothstep(.22+.5*trod,.02,edgeD+(gNoise(w*5.3)-.5)*.2)*(A.x+A.y+A.z*.6)*close*mix(.42,.72,trod);${WORN?`
          // While it grows, grass stands in most of it.
          bare*=mix(smoothstep(.42,.66,gNoise(w*2.7+13.)*.55+gNoise(w*8.3+3.)*.45),1.,.25+.6*gRest);`:''}
          bare*=mix(1.,gWear,uTurf.x);
        }
        // Round every trunk: what falls there, what is spread there, and the shade at its foot.
        vec2 tx=(w-coverBox.xy)*coverBox.zw*coverMarks;
        ivec2 ij=ivec2(clamp(floor(tx),vec2(0.),vec2(coverMarks-1.)));
        vec4 m=texelFetch(cover,ivec3(ij,3),0);
        float code=floor(m.b*255.+.5);
        if (code>0.) {
          vec2 centre=(vec2(ij)+.5)/(coverBox.zw*coverMarks)+coverBox.xy+(floor(m.rg*255.+.5)-128.)/32.,rim=min(tx-4.,coverMarks-4.-tx);
          float d=distance(w,centre),kind=floor((code-1.)/51.),r=(mod(code-1.,51.)+1.)*.05,inTile=smoothstep(0.,.8,min(rim.x,rim.y))*close;
          if (mod(code,51.)<.5) {
            flatColor*=1.-.45*(1.-smoothstep(0.,.64,max(0.,d-code/510.)))*inTile;
          } else {
            under=exp(-max(0.,d-.4)*.5)*smoothstep(min(3.7,r+1.5),min(3.7,r+1.5)-1.,d)*inTile;
            // Past r*1.6+.6 no outline, lip or chip reaches (each term below is zero there): their noise is not worked out.
            if (d<r*1.6+.6) {
              vec2 spoke=normalize(w-centre+1e-4);
              // Spread by hand: a lobed, uneven outline, a soft lip where turf leans over it, and chips kicked out onto the grass.
              float ragged=r*(1.+(kind>3.5?.26:.5)*(gNoise(spoke*1.6+centre*3.)-.5)+(kind>3.5?.1:0.)*(gNoise(spoke*4.3+centre*7.)-.5))+(gNoise(w*2.6)-.5)*(kind>3.5?.12:.34);
              float soft=kind>3.5?.09:kind<.5?.1:.34*r;
              float ring=smoothstep(ragged+soft,ragged-soft,d)*inTile;
              if (kind>3.5) bed=max(bed,max(ring,smoothstep(.72,.86,gNoise(w*9.)*.6+gNoise(w*23.)*.4)*smoothstep(ragged+.45,ragged+.05,d)*inTile*.85));
              else if (kind>2.5) needle=ring*.86;
              else if (kind>1.5) {bare=max(bare,ring*.5);feet=ring*.6;}
              else if (kind>.5) bare=max(bare,ring*.8);
              else bare=max(bare,ring*.35);
            }
            // Contact: the ground darkens into the foot.
            flatColor*=1.-.5*exp(-max(0.,d-.16)*3.2)*inTile;
          }
        }
      }
      flatColor=mix(flatColor,mix(pal[3]*1.15,cSoil,.35),feet);
      flatColor=mix(flatColor,trodden(cSoil)*.82,bare);
      flatColor=mix(flatColor,pal[3]*vec3(1.42,1.16,.95)*mix(.85,1.15,clump),needle);
      flatColor=mix(flatColor,pal[8]*mix(.8,1.18,clump),bed);
      // The edge is cut a little below the turf.
      flatColor*=1.-.3*smoothstep(.12,.0,abs(bd))*(1.-smoothstep(20.,60.,range));
    }
    if (f<1.) {
${LAWNS?GROWN:`      vec3 blades=vec3(1.),worn=vec3(1.),litter=vec3(1.),grit=vec3(1.),grain=vec3(1.);
      float green=(1.-bed)*(1.-needle)*(1.-bare);
      if (A.x+A.y+A.z+B.w>.02) blades=detail(w,1.55,0.);
      if (A.y+A.z>.02) worn=mix(blades,detail(w,2.4,1.),${WORN?'mix(.25,.6,gRest)':'.6'});
      if (A.w+bed+needle>.02) litter=detail(w,1.7,4.);
      if (B.x+B.y+bare>.02) grit=detail(w,1.9,2.);
      if (B.z>.02) grain=detail(w,2.2,3.);
      if (gSide>0. && B.y>.02) {
        // Single stones, a few as big as a fist's half.
        float s=${STONES.size.toFixed(3)}*3.1;mat2 lie=mat2(.788,.616,-.616,.788)/s;
        float stones=textureGrad(stoneGrain,lie*n,lie*gDx,lie*gDy).r*3.984;
        grit=mix(grit,mix(vec3(1.),grit,.5)*mix(1.,max(.2,stones),.62),gSide);
      }
      vec3 grown=blades*A.x+worn*(A.y+A.z)+litter*A.w+grit*(B.x+B.y)+grain*B.z+blades*B.w;
      grown=mix(mix(mix(grown,grit,bare),litter,needle),litter,bed);
      near=flatColor*mix(grown,gFace.a>.01?detail(w,1.9,2.):grown,gFace.a);
      slope=detailSlope(w,1.55,0.)*(A.x+A.y+A.z+B.w)*green+detailSlope(w,1.9,2.)*(A.w+B.x+B.y+B.z+1.-green);
      slope.xy*=1.+(.52-.42*deposit)*B.y-.38*B.x-.45*B.z;
`}    }
    #if defined( SEASON_LIVE ) || defined( SEASON_LEAN )
    // Fallen leaves: thick under crowns and in woods, a few blown across open lawn. A lawn is raked, the better it is kept the cleaner; and
    // wind heaps and strips them everywhere.
    float gRaked=lawnLeaves(gLot),gHeap=smoothstep(.25,.75,patchy);
    float gLitter=seasonWet().z*clamp((gLot<0.?.11:.13)*gRaked*mix(.4,1.6,gHeap)+.5*under*min(1.,gRaked+.25)+.66*gCrown*gRaked*mix(.45,1.4,gHeap)+A.w*mix(.68,1.,gHeap)+A.z*mix(.35,.75,gHeap)+(1.6+2.4*min(1.,A.w+gCrown))*gGrit*(1.-gGrit)*gHeap+gSide*B.y*.34*(.3+min(1.,A.w+gCrown))*gHeap,0.,1.); // (against the grass of a verge the wind leaves them in drifts)
    ${LEAVES?`if (gLitter>.002 && f<1.) leavesLie(near,n,gLitter*2.2);
    `:''}if (gLitter>.002) {${LEAVES?'':'leafLay(near,w,max(length(gDx),length(gDy))*.7+1e-4,gLitter);'}leafLay(flatColor,w,1.,gLitter);}
    #endif`},
  street:{range:[90,300],body:/* glsl */`
    vec4 C=coverAt(w,2.);
    float age=C.g,drift=gFbm(w*.035);
    seasonEdge=(128.-C.b*255.)/32.;
    // Under a bridge the cover tells of the ground below, crowns and all. The deck says for itself how worn it is (gen/ground/decks.js).
    #ifdef GROUND_DECK
      age=vAcross>4.?vAcross-8.:.47;seasonEdge=99.;
    #endif
    // Asphalt reflects about .05 new and .15 to .2 when its binder has worn off the stone, and is a plain grey: a little less blue as dust
    // gathers on it. With a tenth less blue it was olive in the picture, with as much blue as red and no more green it leaned to lilac; both
    // were seen at once beside photographs of 16 places. Age runs on smoothly from street to street (gen/ground/age.js).
    // Held against 170 street-level photographs an aerial tells old from new only a little: most streets are the middle grey of
    // worn asphalt whatever it reads, and paving younger than the picture reads as pale as what it replaced. So the age is made of more
    // than the aerial (gen/roads/pavement.js), and the scale is that of measured asphalt and of roads in photographs (core/albedo.js).
    float tone=${TAR('age')};${lit('.045+.32*pow(age,1.3)','tone')}
    // A paver lays an even mat: what varies in it runs with the lanes (lane-sheet.js), and no damp cloud lies across them.
    flatColor=uneven(vec3(.967,.992,.968-.06*age)*tone,n,max(length(gDx),length(gDy)),.05);
    // The great roads are resurfaced more often: in 46 street photos, exposed by their paint, the middle one gives back 13 % of the light
    // against 17 % on lesser streets. Half of that difference is taken, for the two overlap widely.
    #ifndef GROUND_DECK
      flatColor*=1.+vec3(-.14,-.13,-.12)*smoothstep(.59,.85,C.r);
    #endif
    if (f<1.) {
      ${ASPHALT}
      // A cut between old and reinstated pavement follows the local pair
      // of ages. The ordinary gradual blend between streets has no join.
      if (range<92. && age>.39 && age<.76) {
        vec3 atAge=vec3((w-coverBox.xy)*coverBox.zw,2.);
        vec2 across=vec2(textureLodOffset(cover,atAge,0.,ivec2(1,0)).g,textureLodOffset(cover,atAge,0.,ivec2(-1,0)).g);
        vec2 along=vec2(textureLodOffset(cover,atAge,0.,ivec2(0,1)).g,textureLodOffset(cover,atAge,0.,ivec2(0,-1)).g);
        bool lateral=abs(across.x-across.y)>abs(along.x-along.y);
        vec2 ends=lateral?across:along;
        float delta=abs(ends.x-ends.y);
        // Darker joint at the reinstatement's ends and along the strip,
        // broken by missing sealant. Reuse the measured edge direction
        // for filtering, so a long seam remains visible at grazing angles.
        vec2 footprint=abs(gDx)+abs(gDy);
        float width=max(.025,lateral?footprint.x:footprint.y);
        float cut=abs((age-.5*(ends.x+ends.y))/max(.01,delta)+.09*(wear-.5));
        float bead=clamp((.5*width+.04-cut)/width,0.,min(1.,.08/width));
        float edge=(1.-smoothstep(.025,.18,cut))*.18;
        near*=1.-(.44*bead+edge)*smoothstep(.14,.24,delta)*smoothstep(.1,.43,wear)*fade;
      }
    }
    // Fresh seals hold a smoother film. The full season pass supplies
    // wet darkening and sky reflection. Summer has no such pass.
    if (roadFilm>.004) {
      float exposed=1.;
      #if NUM_RECT_AREA_LIGHTS > 6
        exposed-=snowShelter(vGround);
      #endif
      float film=roadFilm*exposed*(1.-.32*age)*(.72+.28*drift);
      // Water settles in shallow depressions and next to the gutter.
      // Reuse the pavement grain and repair mask, even as the film dries.
      float gutter=1.-smoothstep(.1,1.1,abs(seasonEdge));
      // Follow the same pair of outer wheel paths as snow clearance.
      // The signed distance saturates at 4 m, so this never draws
      // invented lanes across a wide junction. Filter before grazing.
      float lateral=abs(seasonEdge-1.83+(drift-.5)*.14);
      float track=(1.-smoothstep(.13,.41,abs(lateral-.78)))*(1.-smoothstep(.14,.65,max(length(gDx),length(gDy))));
      // Still water stands in the slow hollows; between them the stone shows through a film, and dries first where it is highest.
      // The film between the hollows lies on every stone and is no mirror: it throws long soft streaks (street-mirror.js reads half of
      // what is told here as film and the other half as water that stands).
      float px=max(length(gDx),length(gDy)),lie=wetLie(n,px),pool=wetPool(lie+.13*gutter+.055*track,px)*min(1.,film*1.6);
      roadSheen=mix(.5*film*mix(.72,1.,smoothstep(.3,.62,lie+.1*track)),1.,pool)*(1.-smoothstep(170.,420.,range));
      // Water between the stones takes the light in: old pale asphalt darkens most.
      float shade=1.-.08*film-.05*pool;
      #ifdef SEASON_LEAN
        // By night the light comes from lamps and goes on past the eye: wet asphalt is all but black between its streaks.
        shade*=1.-film*mix(.36,.56,smoothstep(.1,.7,age))*(1.+.36*roadNight);
      #endif
      near*=shade;
      flatColor*=shade;
      slope.xy*=(1.-.3*film)*(1.-pool);
    }`},
  lot:{range:[90,300],body:/* glsl */`
    vec4 C=coverAt(w,2.);
    float age=C.g,drift=gFbm(w*.045+5.);
    seasonEdge=(128.-C.b*255.)/32.;
    float tone=${ROAD?TAR('age'):LOT_WAS}*mix(.9,1.1,drift);${lit(LOT_WAS,TAR('age'))}
    flatColor=mix(vec3(1.,1.,.985),vec3(1.,.992,.945),smoothstep(.15,.8,age))*tone;
    if (f<1.) {
      ${ASPHALT}
      // Where engines stood: a few soft drips, never an outline.
      if (range<75.) {
        vec2 spot=n/2.7,id=floor(spot);
        float pick=gHash(id+41.);
        if (pick>.84) {
          vec2 at=(fract(spot)-.3-.4*vec2(gHash(id+7.),gHash(id+19.)))*2.7;
          float d=length(at*vec2(1.,.8))+(gNoise(w*5.1)-.5)*.16;
          near*=1.-.17*(pick-.84)*6.2*smoothstep(.62,.05,d)*(1.-smoothstep(25.,75.,range));
        }
      }
    }`},
  driveAsphalt:{range:[80,260],body:/* glsl */`
    // Coated black this summer or bleached by twenty: one paver and one habit do for a few houses together.
    float aged=smoothstep(.34,.66,gNoise(w*.031+17.)),px=max(length(gDx),length(gDy));
    flatColor=mix(vec3(1.,.995,.975)*.052,vec3(1.,.985,.93)*.138,aged);
    flatColor=uneven(flatColor,n,px,.3);
    if (f<1.) {
      near=flatColor${WORN?'':'*driveWear(n,w,px,aged,range)'};
    }`},
  driveConcrete:{range:[80,260],body:/* glsl */`
    flatColor=vec3(1.,.982,.915)*mix(.24,.36,smoothstep(.28,.72,gFbm(w*.045)));
    // One drive is new, the next thirty years old; cars drip where they stand, and what runs off leaves its grey.
    float px=max(length(gDx),length(gDy));
    flatColor=uneven(flatColor,n,px,.3);
    flatColor*=1.-.16*smoothstep(.62,.8,gNoise(w*.27+41.)*.7+gNoise(w*1.9)*.3);${CEMENT}
    if (f<1.) {near=flatColor*detail(w,2.4,6.)${WORN?'':'*driveWear(n,w,px,.55*gNoise(w*.09+3.)+.2,range)'};slope=detailSlope(w,2.4,6.)*vec3(.67,.67,1.);}`},
  // Slabs of a paved yard or apron: joints every few metres, stained along the ways things are driven.
  apron:{range:[90,300],body:/* glsl */`
    float stain=gFbm(w*.021+9.);
    flatColor=vec3(1.,.982,.92)*mix(.25,.36,gFbm(w*.05+2.))*mix(.8,1.04,smoothstep(.3,.62,stain))*mix(.95,1.04,gFbm(w*.5));${CEMENT}
    if (f<1.) {
      float grit=gNoise(n*1.9);
      near=flatColor*detail(n,2.4,6.)*mix(.94,1.05,grit);
      // Integrate the narrow saw cut over the pixel. Its stained edges
      // stay soft without turning distant slabs into a heavy grid.
      vec2 slab=n/6.1,dist=(.5-abs(fract(slab)-.5))*6.1;
      vec2 wide=max(abs(gDx)+abs(gDy),vec2(.001));
      vec2 line=clamp((.5*wide+.009-dist)/wide,vec2(0.),min(vec2(1.),.018/wide));
      float joint=max(line.x,line.y),dirt=1.-smoothstep(.012,.11,min(dist.x,dist.y));
      float close=1.-smoothstep(25.,75.,range);
      near*=1.+close*(.064*(gHash(floor(slab))-.5)-.38*joint-.10*dirt*(1.-grit));
      slope=detailSlope(n,2.4,6.)*vec3(.52,.52,1.);
    }`},
  gravelYard:{range:[70,240],body:/* glsl */`
    // Crushed aggregate over a packed base. Patch colour and relief
    // change together as fines fill the voids between the stones.
    float worn=gFbm(w*.07+3.),packed=smoothstep(.31,.71,worn);
    flatColor=mix(pal[5]*.89,pal[4]*1.1,.39*packed)*mix(.84,1.1,gNoise(w*.33))*mix(.94,1.06,gNoise(w*.017));
    if (f<1.) {
      float relief=1.13-.58*packed;
      near=flatColor*mix(vec3(1.),detail(w,1.9,2.),relief);
      slope=detailSlope(w,1.9,2.)*vec3(relief,relief,1.);
    }`},
  dirtYard:{range:[70,240],body:/* glsl */`
    float track=gFbm(w*.09+7.);
    flatColor=mix(pal[4],pal[5]*.8,.35*smoothstep(.42,.68,track))*mix(.84,1.12,gFbm(w*.27));
    if (f<1.) {near=flatColor*detail(w,2.1,2.)*mix(.9,1.08,gFbm(w*1.3));slope=detailSlope(w,2.1,2.)*vec3(.8,.8,1.);}`},
  concrete:{range:[70,240],body:/* glsl */`
    // Weathered concrete, not fresh: a third of the light, a little warm.
    float tone=mix(.3,.39,gFbm(w*.05));
    flatColor=uneven(vec3(1.,.982,.915)*tone,n,max(length(gDx),length(gDy)),.24);${CEMENT}
    #ifdef GROUND_CURB
      // Curb UVs measure distance along the sweep and up its profile.
      // Use the actual arc length even around a rolled corner.
      float toe=1.-smoothstep(.035,.2,vUv.y);
      float cut=abs(fract(vUv.x/3.05+.5)-.5)*3.05;
      float width=max(.001,fwidth(vUv.x));
      float joint=clamp((.5*width+.007-cut)/width,0.,min(1.,.014/width));
      float pour=gHash(vec2(floor(vUv.x/3.05),13.));
      // Years of road film: a kerb is a good deal duller than the walk behind it.
      flatColor*=${LAWNS?'.86':'.72'};
      flatColor*=1.+(.17*(pour-.5)+.09*step(.945,pour))*(1.-smoothstep(34.,85.,range));
    #endif
    if (f<1.) {
      float grit=mix(gNoise(n*1.7),gNoise(n*6.4+9.),.32*gNear);
${LAWNS?`      // Each pour its own, darker where water stands and feet go. (The kerb's own coordinates run
      // along its sweep, so its grain does not smear down the face.)
      vec2 at=n;
      #ifdef GROUND_CURB
        vec2 wx=gDx,wy=gDy;at=vUv;gDx=dFdx(vUv);gDy=dFdy(vUv);
      #endif
      vec3 sand=detail(at,0.,6.);
      #ifdef GROUND_CURB
        gDx=wx;gDy=wy;dTilt=vec2(0.);
      #endif
      near=flatColor*sand*mix(.86,1.12,gNoise(n*.9+3.)*.5+gNoise(n*2.3+8.)*.3+gNoise(n*6.1)*.2)*(1.-vec3(.13,.13,.14)*smoothstep(.55,.8,gNoise(n*.37+19.)*.6+gNoise(n*1.7+4.)*.4));`
:`      near=flatColor*mix(.91,1.08,grit)*detail(n,2.2,6.);`}
      #ifdef GROUND_CURB
        near*=1.-(toe*(.24-.16*grit)+.45*joint)*(1.-smoothstep(28.,78.,range));
      #endif
      slope=detailSlope(n,2.2,6.)*vec3(.52,.52,1.);
    }`},
  gutter:{range:[60,200],body:/* glsl */`
    float stain=gFbm(w*.2);
    // Cast on its own and never swept clean: a grey between the road's and the walk's.
    flatColor=uneven(vec3(1.,.985,.93)*mix(${LAWNS?'.2,.29':'.165,.25'},stain),n,max(length(gDx),length(gDy)),.2);${CEMENT}
    if (f<1.) {
      float grit=gNoise(w*2.1);
      near=flatColor*mix(.89,1.07,grit)*detail(w,2.,6.);
      // Thin silt on the pan, here and there, distinct from wet darkening.
      float sediment=1.-smoothstep(.28,.53,stain*.78+grit*.22);
      near*=1.-vec3(.16,.18,.21)*sediment;
      // The bed against the kerb, widest where most has come down, thin at its rim. In the joint a dark, damp line, and tufts that have found soil.
      float px=max(length(gDx),length(gDy)),lay=washed(n),d=vAcross,away=1.-f,ragged=(gNoise(n*1.9+3.)-.5)*.2+(gNoise(n*7.3)-.5)*.07*(1.-smoothstep(.04,.14,px));
      float reach=.02+.5*lay+ragged*min(1.,lay*3.+.25),soft=.05+.09*lay+.5*px;
      float bed=(1.-smoothstep(reach-soft,reach+soft,d))*(.45+.5*lay);
      near=mix(near,washedTone(n)*mix(vec3(1.),detail(n,1.27,2.),.7),bed*away);
      near*=1.-.42*(1.-smoothstep(.012,.05+px,d))*(.4+.6*gNoise(n*.9+7.))*min(1.,.05/max(px,.05))*away;
      float tuft=smoothstep(.44,.6,gNoise(n*.13+29.)*.55+.45*lay)*smoothstep(.48,.72,gNoise(n*3.1+5.)),far=.04+.13*gNoise(n*8.3+2.);
      float weed=tuft*mix(smoothstep(.34,.6,gNoise(n*19.)*.6+gNoise(n*41.)*.4),.5,smoothstep(.02,.07,px))*max(1.-smoothstep(far-.5*px,far+.02+.5*px,d),.7*(1.-smoothstep(.02,.05+.5*px,abs(d-.47)))*step(.5,gNoise(n*1.1+47.)));
      near=mix(near,mix(pal[1]*.95,mix(pal[1],pal[0],.6)*.8,smoothstep(.4,.65,gNoise(n*.6+19.)))*(.7+.6*gNoise(n*31.)*(1.-smoothstep(.02,.06,px))+.18*smoothstep(.02,.06,px)),weed*away);
      slope=detailSlope(w,2.,6.)*vec3(.4,.4,1.);
    }`},
  ballast:{range:[60,220],body:/* glsl */`
    flatColor=vec3(1.,.96,.9)*mix(.15,.2,gFbm(w*.3));
    if (f<1.) {near=flatColor*detail(w,.95,2.)*mix(.85,1.1,gNoise(w*6.));slope=detailSlope(w,.95,2.);}`},
  trail:{range:[60,200],body:/* glsl */`
    flatColor=vec3(1.,.985,.96)*mix(.075,.115,gFbm(w*.1+4.));
    if (f<1.) {near=flatColor*${LAWNS?'mix(vec3(1.),detail(w,1.1,2.),.4)':'detail(w,1.1,5.)'};slope=detailSlope(w,1.1,5.)*vec3(.6,.6,1.);}`},
  bed:{range:[60,200],body:/* glsl */`
    vec4 A=coverAt(w,0.),B=coverAt(w,1.);
    float total=max(.001,dot(A,vec4(1.))+dot(B,vec4(1.))),patchy=gFbm(w*.31+5.);
    B/=total;
    flatColor=mix(vec3(.085,.078,.052),pal[6]*.82*B.z+pal[5]*.62*B.y+pal[4]*.72*B.x,clamp(B.x+B.y+B.z,0.,1.))*mix(.8,1.12,patchy);
    if (f<1.) near=flatColor*detail(w,2.,B.z>.5?3.:2.);`},
};
// Kinds whose finish does not depend on a tile's cover map share one material.
// (Drives as they wear must know where their edge is: that stands for all tiles together in edge-map.js.)
const FIXED=new Set(['gravelYard','dirtYard','ballast','concrete','gutter','trail','driveAsphalt','driveConcrete']);
const DRIVES=new Set(['driveConcrete','driveAsphalt']);
// How far off these still ask their tile's cover, and a little more: how near the lawn is (laid.js, 160 m), what stands on it (CONTACT, 90 m).
// Beyond that the tiles need not be drawn apart (together.js).
const REACH=WORN?180:110;

// Ground-marks stores exact centres and reserved support codes. Never
// interpolate these bytes across texels or apply them to a bridge above.
const CONTACT=/* glsl */`
    if (coverMarks>0. && range<90.) {
      vec2 tx=(w-coverBox.xy)*coverBox.zw*coverMarks;
      ivec2 ij=ivec2(clamp(floor(tx),vec2(0.),vec2(coverMarks-1.)));
      vec3 m=floor(texelFetch(cover,ivec3(ij,3),0).rgb*255.+.5);
      if (m.b>0.) {
        vec2 foot=(vec2(ij)+.5)/(coverBox.zw*coverMarks)+coverBox.xy+(m.rg-128.)/32.;
        float radius=mod(m.b,51.)<.5?m.b/510.:.16;
        diffuseColor.rgb*=1.-.46*(1.-smoothstep(radius,radius+.64,distance(w,foot)))*(1.-smoothstep(48.,90.,range));
      }
    }`;

// What snow, melt and fallen leaves do to each hard kind (season-shade.js); soft ground has its own way.
const SEASON={street:'road',deck:'road',lot:'lot',apron:'lot',driveAsphalt:'walk',driveConcrete:'walk',sidewalk:'walk',concrete:'walk',trail:'walk',curb:'bank',gutter:'bank',gravelYard:'land',dirtYard:'land',ballast:'land',ground:'land',bed:'land'};

// Layer 2 alpha holds the distance to the waterline: damp ground darkens toward it and the bed stays dark.
const WET=/* glsl */`
    float shoreD=(coverAt(w,2.).a*255.-128.)/16.;
    if (shoreD<5.) {
      float damp=1.-smoothstep(.1,1.5+gFbm(w*.35)*2.2,shoreD);
      diffuseColor.rgb*=mix(vec3(1.),vec3(.56,.53,.5),damp);
      // A thin line of drift where the water last stood.
      diffuseColor.rgb*=1.-.28*smoothstep(.2,.0,abs(shoreD-1.1-(gNoise(w*.6)-.5)*1.3))*smoothstep(.42,.6,gNoise(w*2.3));
    }`;
// Noise, grain and joints are read at n, fixed on the Earth (render/anchor.js); the cover map and tree rings stay at w.
const anchored=t=>t.replace(/\b(gNoise|gFbm|detail|detailSlope)\(w\b/g,'$1(n').replace('w/38.','n/38.')
  .replace('dot(w,vec2','dot(n,vec2');
// Concrete contraction joints, running bond and aggregate. Keep joints fixed in the world
// and attenuate subpixel courses before they shimmer. uv.x is constant on each piece.
// ?look=worn: how such an edge goes. First a net of cracks a stride wide, then pieces as big as a hand go and leave a ragged line; sand from the
// verge lies in tongues over what holds, most where cars turn in, and single stones have been thrown out on to the paving.
const RIM=/* glsl */`
      if (!loose && f<1. && wide<.35) {
        // (The map of edges is half a metre to a cell and says a fifth of a metre at the very edge.)
        float rim=seasonEdge-.18;
        float away=(1.-smoothstep(.12,.35,wide))*(1.-smoothstep(70.,130.,range)),where=smoothstep(.3,.5,gNoise(n*.083+61.)*.7+gNoise(n*.31+4.)*.3),bad=max(.35,poor)*where,reach=.3+.6*bad; // it ends before the painted line; beyond that the lane sheet cracks the road. (Nothing holds the rim of a young mat either: that breaks first)
        float net=min(abs(gNoise(n*2.3+gNoise(n*5.1)*.3)-.5)/2.3,abs(gNoise(n*3.7+17.)-.5)/3.7);
        near*=1.-.78*away*where*mix(.6,1.,poor)*(1.-smoothstep(reach*.6,reach,rim+.3*(gNoise(n*1.3+7.)-.5)))*(1.-smoothstep(.003,.006+.009*gNoise(n*1.7+23.)+wide*.55,net))*min(1.,.03/max(wide,.004));
        float gone=max(.5,poor)*where*(.6*smoothstep(.38,.66,gNoise(n*.55+2.)*.65+gNoise(n*1.9+9.)*.35)+.2*(gNoise(n*6.1+3.)-.5)+.11*(gNoise(n*17.+5.)-.5));
        lay=max(lay,(1.-smoothstep(gone-soft,gone+soft,rim))*step(.02,gone)*away);
        // The broken face of the mat is black, two fingers high and in its own shade.
        near*=1.-.5*gNoise(n*2.9+31.)*away*smoothstep(.05,.12,gone)*clamp((.5*(wide+.05)-abs(rim-gone-soft-.02))/wide,0.,min(1.,.05/wide));
        float tongue=(.3+1.5*smoothstep(.42,.75,gNoise(n*.12+37.)))*(.35+.95*gNoise(n*.7+13.)),sand=(1.-smoothstep(tongue*.25,tongue,rim))*(.35+.65*gNoise(n*3.3+1.));
        lay=max(lay,.72*sand*away);
        // Stones the size of a thumb: fewer the further in.
        float s=${STONES.size.toFixed(3)}*3.4;mat2 lie=mat2(.788,.616,-.616,.788)/s;
        float big=textureGrad(stoneGrain,lie*n,lie*gDx,lie*gDy).r*3.984;
        lay=max(lay,smoothstep(1.35,1.75,big)*step(gNoise(n*7.1+3.),.75-.5*rim)*(1.-smoothstep(.5,1.3,rim))*(1.-smoothstep(.02,.07,wide))*.9);
      }`;
const ROAD_FINISH=/* glsl */`
    if (vFinish>6.5) {
      // Chips the size of a fingernail, rolled into sprayed tar: the region's own stone, coarse and open, dark between (STONY).
      float px=max(length(gDx),length(gDy));
      vec3 chip=mix(vec3(.975,.99,.955),pal[5]/max(.02,dot(pal[5],vec3(.3,.59,.11))),.2);
      // New ones are no blacker than their stone, which hides the tar; old ones are as pale as any country road beside them.
      flatColor=uneven(chip*mix(.13,.235,age),n,px,.2);
      near=flatColor;
    }
    if (vFinish>.5 && vFinish<2.5) {
      // Crushed stone and earth: the region's own, as light as the aerial shows this road (age). Wheels pack fines into two
      // pale smooth paths a lane and throw the loose stone into the ridge between them and out to the edges.
      float at=vAcross>32.?abs(abs(vAcross-64.)-1.5):abs(vAcross);
      at+=(gNoise(n*.11+3.)-.5)*.42;
      float path=smoothstep(.62,.18,abs(at-.79))*clamp((vFinish-floor(vFinish+.05))*2.5,0.,1.);
      float worn=clamp(path*.85+.5*(gFbm(n*.16+5.)-.42),0.,1.);
      vec3 stone=mix(pal[5],pal[4],.22),earth=mix(pal[4],pal[5],.25);
      flatColor=(vFinish<1.5?stone:earth)*mix(.8,1.22,smoothstep(.1,.9,age))*(.86+.2*gFbm(n*.35))*mix(.93,1.13,worn);
      near=flatColor;
      if (f<1.) {
        float relief=vFinish<1.5?mix(.92,.4,worn):mix(.7,.34,worn);
        near*=mix(vec3(1.),detail(n,1.27,2.),relief);
        slope=detailSlope(n,1.27,2.)*vec3(relief,relief,1.);
      }
    } else if (vFinish>2.5 && vFinish<5.5) {
      bool slab=vFinish<3.5,brick=vFinish>4.5;
      vec3 tone=slab?vec3(1.,.965,.89)*mix(.215,.275,age):brick?vec3(.235,.088,.051):vec3(.216,.20,.177);
      flatColor=uneven(tone,n,max(length(gDx),length(gDy)),.24);
      near=flatColor;
      if (f<1.) {
        float px=max(length(gDx),length(gDy));
        float grain=gNoise(n*22.)-.5;
        near*=(1.+grain*(slab?.06:.20)*(1.-smoothstep(.025,.16,px)));
        vec2 cell=slab?vec2(3.66,4.57):brick?vec2(.204,.102):vec2(.30,.15);
        vec2 q=n/cell;
        if (!slab) q.x+=.5*mod(floor(q.y),2.);
        vec2 d=(.5-abs(fract(q)-.5))*cell;
        float r=slab?.009:.004,aa=max(.001,px*.55);
        float joint=1.-smoothstep(max(0.,r-aa),r+aa,min(d.x,d.y));
        float fade=1.-smoothstep(.22,.86,px/min(cell.x,cell.y));
        // A street's cuts run with its lanes (lane-sheet.js); only a yard's lie square to the world.
        if (slab && LANED) fade=0.;
        near*=1.+((gHash(floor(q))-.5)*(slab?.07:.23)-.55*joint*min(1.,r/aa))*fade;
      }
    }
    if (LANED && vFinish<.5 && seasonEdge<1.5 && range<140. && f<1.) {
      // Where the bed in the gutter is widest it runs out over the joint onto the asphalt, thinner by the stride.
      float drifted=washed(n),away=1.-smoothstep(80.,140.,range),out_=.5+.75*drifted*(.45+.9*gNoise(n*1.9+3.));
      near=mix(near,washedTone(n),.72*smoothstep(.15,.7,drifted)*(1.-smoothstep(.45,.5+out_,seasonEdge))*(.6+.4*gNoise(n*5.3+9.))*away);
    }
    if ((vFinish>5.5 || vFinish>.5 && vFinish<2.5) && seasonEdge<1.3 && range<160.) {
      // No kerb holds this edge. It crumbles in bites a hand to a stride long, and grit from the verge lies over what is left.
      float poor=smoothstep(.3,.75,age),wide=max(length(gDx),length(gDy));
      // Broken, not washed: cusps between short bites, ragged by the stones, and long stretches that hold.
      float bite=.03+mix(.06,.24,poor)*smoothstep(.38,.68,gNoise(n*.21+2.))*(1.-abs(2.*gNoise(n*1.45+5.)-1.))+.13*(gNoise(n*4.1+6.)-.4)+.05*(gNoise(n*12.7+3.)-.5),soft=.022+.5*wide;
      // A road of loose stone has no edge at all: it runs out into the grass, further in some places than in others.
      bool loose=vFinish<2.5;
      if (loose) {bite+=.6*smoothstep(.2,.75,gNoise(n*.37+23.))*(.55+.7*gNoise(n*1.9+9.));soft+=.16;}
      float over=1.-smoothstep(bite-soft,bite+soft,seasonEdge);
      float dust=(1.-smoothstep(0.,.55,seasonEdge-bite))*.34*gNoise(n*2.1+8.),lay=clamp(over*.94+dust,0.,1.)*(1.-smoothstep(110.,160.,range));
      // (Crumbs of the road's own stone, grey, with a little of the earth in them: in red country, too, no orange line runs along a road.)
      vec3 verge=mix(loose?pal[5]:mix(vec3(dot(pal[5],vec3(.33)))*vec3(1.05,1.,.92),pal[5],.4),pal[4],loose?.08:.13)*mix(loose?.84:.7,loose?1.06:.95,gNoise(n*1.3));
      // Grass takes the crumbs where nobody drives, and a crack runs along a stride in, where the wheels break the edge down.
      verge=mix(verge,mix(pal[0],pal[1],.45)*.86,smoothstep(loose?.4:.5-.14*uTurf.x,.66,gNoise(n*.29+17.))*smoothstep(.35,.6,gNoise(n*2.9+1.))*.85);
      if (vFinish>5.5 && f<1.) {
        float run=abs(seasonEdge-bite-.34-.3*gNoise(n*.7+31.)-.05*gNoise(n*5.+3.));
        near*=1.-.55*poor*smoothstep(.45,.6,gNoise(n*.11+41.))*clamp((.5*(wide+.03)-run)/wide,0.,min(1.,.03/wide));
      }
      ${WORN?RIM:''}
      flatColor=mix(flatColor,verge,lay*.8);
      near=mix(near,verge*(f<1.?mix(vec3(1.),detail(n,1.27,2.),.8):vec3(1.)),lay);
    }`;
// Paving made of stones in tar.
const STONED=new Set(['street','lot','driveAsphalt']);
// Paving that says for itself how wet it is.
const WETS=new Set(['street']);
// Paving under the street camera (core/look.js TONES).
const toned=kind=>{const t=/^(street|lot|driveAsphalt)$/.test(kind)?tone.road:/^(concrete|driveConcrete|gutter|apron)$/.test(kind)?tone.concrete:1;return t===1?'':t.toFixed(3)+'*';};
const fragment=kind=>/* glsl */`
  {
    vec2 w=vGround.xz,n=w*uAnchor.xy+uAnchor.zw;
    float range=length(vViewPosition),f=smoothstep(${KINDS[kind].range.map(v=>v.toFixed(1)).join(',')},range);
    gDx=dFdx(w);gDy=dFdy(w);gNear=1.-smoothstep(14.,60.,range);
    vec3 near=vec3(.2),flatColor=vec3(.2),slope=vec3(0.,0.,1.);
    ${anchored(KINDS[kind].body)}
    ${WORN?wornBody(kind):''}
    ${kind==='street' || kind==='lot'?ROAD_FINISH.replaceAll('LANED',String(kind==='street')):''}
    diffuseColor.rgb*=${toned(kind)}(f<1.?mix(near,flatColor,f):flatColor);
    ${STONED.has(kind)?STONY(kind):''}
    ${kind==='concrete' || kind==='lot' || kind==='apron'?CONTACT:''}
    ${kind==='ground' || kind==='bed'?anchored(WET):''}
    // On the high tier the light itself knows what stands about (bounce-field.js), and the sun is not dimmed for it.
    if (localBox.w>0. && range<95. && !streetLit()) {
      vec2 uv=(w-localBox.xz)*localBox.w;
      float fade=localFade(uv)*(1.-smoothstep(54.,95.,range));
      // Sky blocked by the nearest wall and the broader canopy. The
      // two footprints come from the same filtered map as reflections.
      vec4 contact=textureLod(localHeights,uv,1.15);
      vec4 area=textureLod(localHeights,uv,3.05);
      float trees=area.b*(.24+.76*localLeaves);
      ${kind==='ground'?`
      // A gap in the near crown admits diffuse sky even in the shade
      // of a larger stand. Leave the trunk and mulch contacts alone.
      trees*=1.-.53*(1.-contact.b)*(A.x+A.y)*(1.-under)*(1.-bed);`:''}
      float shade=.46*(contact.a-contact.b)+.36*(area.a-area.b)+.31*trees;
      float above=area.r*255.-(vGround.y-localBox.y)*area.a;
      diffuseColor.rgb*=1.-shade*fade*smoothstep(-.2,.8,above)*${LAWNS?'vec3(.94,.92,.92)':'vec3(1.,.92,.79)'};
    }
    ${WETS.has(kind)?'':`
    #ifdef SEASON_LEAN
    // Wet earth, grass and stone are darker than dry; the season's own pass (season-shade.js) says it on other days.
    if (roadFilm>.004) {
      float open=1.;
      #if NUM_RECT_AREA_LIGHTS > 6
        open-=snowShelter(vGround);
      #endif
      diffuseColor.rgb*=1.-${kind==='ground' || kind==='bed'?'.2':'.4'}*roadFilm*open;
    }
    #endif`}
    groundSlope=slope.xy*gNear;
  }
`;

// ?look=leaves: leaves with the shape, the lights and the shadow of leaves, off scans. share: how much of the ground they hide. Each has a rank of
// its own, so more of them come where the wind has left more; where they lie thick they lie on one another.
const LITTER=/* glsl */`
vec2 leafLean=vec2(0.);float leafOver=0.;
#ifdef SEASON_LIVE
uniform mediump sampler2DArray leafScan,leafLie;
void leavesLie(inout vec3 albedo,vec2 n,float share){
  share*=1.-smoothstep(.05,.35,snowOpen(vec3(vGround.x,cameraPosition.y,vGround.z)));
  if (share<.004) return;
  const mat2 m=mat2(.921,.389,-.389,.921)/2.4;
  vec2 q=m*n,x=m*gDx,y=m*gDy;
  float px=max(length(gDx),length(gDy)),drift=gNoise(n*.8+5.)*.6+gNoise(n*2.9+3.)*.4;
  float thick=smoothstep(.3,.62,share+.5*(drift-.5)),thin=clamp(share*(.25+1.5*drift)*5.,0.,1.4),soft=mix(.02,.5,smoothstep(.02,.12,px)),old=smoothstep(.08,.5,seasonDormant());
  vec4 c=vec4(0.);vec2 t=vec2(0.);
  if (thick<.99) {vec4 b=textureGrad(leafLie,vec3(q,0.),x,y);float on=smoothstep(-soft,soft,thin-b.b);c=textureGrad(leafScan,vec3(q,0.),x,y)*on;t=(b.rg-.498)*4.*on;}
  if (thick>.01) {vec2 r=q.yx*vec2(1.,-1.)+.31,rx=x.yx*vec2(1.,-1.),ry=y.yx*vec2(1.,-1.),s=(textureGrad(leafLie,vec3(r,1.),rx,ry).rg-.498)*4.;c=mix(c,textureGrad(leafScan,vec3(r,1.),rx,ry),thick);t=mix(t,vec2(-s.y,s.x),thick);}
  // Tan and rust to a grey brown over the winter, as the lawns go.
  vec3 leaf=c.rgb*.62;leaf=mix(leaf,dot(leaf,vec3(.35,.5,.15))*vec3(1.2,1.,.68),.3+.35*old);
  albedo=albedo*(1.-c.a)+leaf;leafOver=c.a;leafLean=leafLean*(1.-c.a)+t*m*.25;
}
#else
void leavesLie(inout vec3 albedo,vec2 n,float share){}
#endif
// On paving wheels and wind leave few single ones: they lie thick against the kerb, where it keeps them, and seldom on top of it.
void leavesDrift(inout vec3 albedo,vec2 n,float share){
  #ifdef GROUND_CURB
    share*=.4;
  #endif
  leavesLie(albedo,n,min(1.,share*(.12+2.4*share)));
}
`;
// The tops of the stones are worn as smooth as an eggshell: toward the sun a dry road shines, and grows paler to the horizon. That is seen
// slantwise and far off: before the wheels one looks down between the stones, and no photograph has a sheen there. (Distant roads too: world/horizon.js.)
export const stoneGloss=dry=>`#include <lights_fragment_end>
    #if NUM_DIR_LIGHTS > 0
    {
      // What the sun gives here, shadows and all, is in the diffuse light already. Snow and leaves (paler) do not shine.
      vec3 V=normalize(vViewPosition),L=directionalLights[0].direction,H=normalize(V+L),U=nonPerturbedNormal;
      float nl=max(.02,dot(U,L)),nv=max(.04,dot(U,V)),nh=dot(U,H),d=nh*nh*(.24-1.)+1.,turned=1.-max(0.,dot(V,H)),t2=turned*turned;
      vec3 sun=reflectedLight.directDiffuse/max(diffuseColor.rgb,vec3(.02));
      float slant=(1.-nv)*(1.-nv);slant*=slant;
      float gloss=.24/(d*d)*(.04+.96*t2*t2*turned)*.25/mix(2.*nl*nv,nl+nv,.49)*slant;gloss/=1.+gloss/(.02+.12*slant);
      reflectedLight.directDiffuse+=min(sun,vec3(8.))*(gloss*(1.-smoothstep(.34,.5,diffuseColor.g))${dry});
    }
    #endif`;
/** Aslant one sees the stones' tops and none of the pits, and they throw the low sky back: five roads in photographs pale by a third
 *  to a half from six metres to thirty. */
export const stonePale=(dry,close='')=>`{
      vec3 eye=(vec4(normalize(vViewPosition),0.)*viewMatrix).xyz,ray=vec3(-eye.x,max(.02,eye.y),-eye.z);
      float az=rectAreaLights[3].color.z,toward=.5+.5*dot(normalize(ray.xz+1e-5),vec2(cos(az),sin(az))),c=1.-clamp(eye.y,0.,1.),pale=.15*c*c*c*c*c${dry};
      vec3 low=mix(rectAreaLights[0].color,rectAreaLights[1].color,toward*toward);${close}
      outgoingLight=outgoingLight*(1.+1.6*pale)+mix(vec3(dot(low,vec3(.2126,.7152,.0722))),low,.2)*pale*.6;
    }`;
/** Distant paving under the street camera, as light as `toned` makes it here. A strip has only its colour to say what it is: grey is tar or, paler,
 *  concrete; gravel is warmer, earth more so (both in the region's colours, as the tiles' yards), and a painted court has a colour. pal: that palette. */
export const farToned=`{float k=diffuseColor.b/max(1e-3,diffuseColor.r);
  if (k>.45 && k<.86 && diffuseColor.r<.25 && diffuseColor.g<diffuseColor.r) diffuseColor.rgb=mix(diffuseColor.rgb,k>.7?mix(pal[5]*.89,pal[4]*1.1,.2)*.97:mix(pal[4],pal[5]*.8,.12)*.98,smoothstep(.45,.5,k)*(1.-smoothstep(.82,.86,k)));
  diffuseColor.rgb*=mix(1.,mix(${tone.road.toFixed(3)},${tone.concrete.toFixed(3)},smoothstep(.2,.27,diffuseColor.r)),smoothstep(.82,.88,k+(diffuseColor.r>.25?.1:0.))*(1.-smoothstep(1.,1.1,k)));}`;
/** The share of the sun on level road that reaches the kerb's face beside it: half its view, a fifth thrown back. */
const KERB_BOUNCE='.11';
export function groundProgram(program,kind) {
  const pavement=['street','lot','driveAsphalt','apron'].includes(kind),slab=['concrete','driveConcrete','gutter'].includes(kind);
  if (pavement) Object.assign(program.uniforms,incident);
  const worn=WORN && /^(concrete|driveConcrete|driveAsphalt)$/.test(kind);
  program.vertexShader=program.vertexShader.replace('#include <common>',`#include <common>\nvarying vec3 vGround;${worn?LAID_VERT:''}`)
    .replace('#include <worldpos_vertex>',`#include <worldpos_vertex>\nvGround=(modelMatrix*vec4(transformed,1.)).xyz;${worn?'\n#ifdef GROUND_LAID\nvRun=aRun;vLaid=aLaid;\n#endif\n':''}`);
  program.fragmentShader=program.fragmentShader.replace('#include <common>',`#include <common>\n${STONED.has(kind)?lampGain():''}${PARS}${worn?LAID_PARS(kind):''}\nvec2 groundSlope=vec2(0.),stoneSlope=vec2(0.);float roadSheen=0.,turfSun=1.;`)
    .replace('#include <map_fragment>',fragment(kind))
    .replace('#include <normal_fragment_maps>',`
      {
        vec3 tx=normalize((viewMatrix*vec4(1.,0.,0.,0.)).xyz),tz=normalize((viewMatrix*vec4(0.,0.,1.,0.)).xyz);
        normal=normalize(normal+(tx*groundSlope.x-tz*groundSlope.y)*.55${STONED.has(kind)?'-tx*stoneSlope.x-tz*stoneSlope.y':''});
      }`);
  if (LEAVES) program.fragmentShader=program.fragmentShader.replace('#include <lights_pars_begin>','#include <lights_pars_begin>\n'+LITTER)
    .replace('#include <lights_lambert_fragment>',THREE.ShaderChunk.lights_lambert_fragment.replace(/leafLay\(diffuseColor\.rgb,sAt\.xz,sPx,/g,'leavesDrift(diffuseColor.rgb,sAt.xz*uAnchor.xy+uAnchor.zw,')+`
      if (leafOver>.01) {
        vec3 tx=normalize((viewMatrix*vec4(1.,0.,0.,0.)).xyz),tz=normalize((viewMatrix*vec4(0.,0.,1.,0.)).xyz);
        normal=normalize(mix(normal,nonPerturbedNormal,leafOver)-tx*leafLean.x-tz*leafLean.y);
      }`);
  if (STONED.has(kind)) program.fragmentShader=program.fragmentShader.replace('#include <lights_fragment_end>',stoneGloss('*(1.-min(1.,roadFilm))'));
  if (LAWNS && kind==='ground') program.fragmentShader=program.fragmentShader.replace('#include <lights_fragment_end>','reflectedLight.directDiffuse*=turfSun;\n#include <lights_fragment_end>');
  // The probe lights a wall off all the ground about it. A kerb's face looks straight at open road a hand away, which throws the sun back at it.
  if (kind==='concrete') program.fragmentShader=program.fragmentShader.replace('#include <lights_fragment_end>',`
    #if defined(GROUND_CURB) && NUM_DIR_LIGHTS > 0
      irradiance+=directionalLights[0].color*max(0.,(vec4(directionalLights[0].direction,0.)*viewMatrix).y)*BOUNCE*(1.-smoothstep(.04,.2,vUv.y));
    #endif
    #include <lights_fragment_end>`.replace('BOUNCE',KERB_BOUNCE));
  if (kind==='gutter') {
    program.vertexShader=program.vertexShader.replace('varying vec3 vGround;','varying vec3 vGround; varying float vAcross;').replace('vGround=(modelMatrix','vAcross=uv.y; vGround=(modelMatrix');
    program.fragmentShader=program.fragmentShader.replace('#include <common>','#include <common>\nvarying float vAcross;');
  }
  if (kind==='street' || kind==='lot') {
    program.vertexShader=program.vertexShader.replace('varying vec3 vGround;','varying vec3 vGround; varying float vFinish,vAcross;')
      .replace('vGround=(modelMatrix','vFinish=uv.x; vAcross=uv.y; vGround=(modelMatrix');
    program.fragmentShader=program.fragmentShader.replace('#include <common>','#include <common>\nvarying float vFinish,vAcross;');
  }
  if (pavement || slab) program.fragmentShader=program.fragmentShader.replace('#include <common>','#include <common>\n'+(pavement?incidentPars:'')).replace('#include <opaque_fragment>',`
    #if NUM_RECT_AREA_LIGHTS > 6
    ${STONED.has(kind)?stonePale('*(1.-min(1.,roadFilm))',`
      if (localBox.w>0. && length(vViewPosition)<68.) low*=mix(vec3(1.),localTint(localBlock(vGround,normalize(ray))),1.-smoothstep(42.,68.,length(vViewPosition)));`):''}
    ${kind==='street'?'':`if (roadFilm>.004) {
      // Concrete drinks: it goes dark and stays dull where asphalt shines. Along a gutter the water runs.
      float px=max(length(gDx),length(gDy)),lie=wetLie(vGround.xz*uAnchor.xy+uAnchor.zw,px),film=roadFilm*(1.-snowShelter(vGround));
      roadSheen=mix(${slab?'.24':'.46'}*film*mix(.6,1.,smoothstep(.3,.62,lie)),1.,wetPool(lie${kind==='gutter'?'+.12':slab?'-.035':''},px)*min(1.,film*1.6))*(1.-smoothstep(120.,300.,length(vViewPosition)));
    }`}
    if (roadSheen>.001) {
      // Return the sky on the reflected bearing. Limit the lobe where
      // the view becomes nearly parallel to a road on the horizon.
      vec3 eye=normalize(vViewPosition);
      vec3 ray=(vec4(reflect(-eye,normal),0.)*viewMatrix).xyz;
      // A drop briefly tips a ring of normals. Integrate out rings
      // smaller than a pixel rather than sparkling down the street.
      float ripplesAt=0.,closeRain=roadRain*smoothstep(.5,.75,roadSheen)*(1.-smoothstep(.007,.035,max(length(gDx),length(gDy))));
      if (closeRain>.01) {
        vec2 cell=(vGround.xz*uAnchor.xy+uAnchor.zw)*4.6;
        vec2 id=floor(cell);
        float seed=gHash(id),age=fract(dropTime*2.1+seed);
        vec2 r=fract(cell)-.5-.39*(vec2(gHash(id+seed),gHash(id+6.))-.5);
        float radius=length(r);
        float wave=(radius-age*.32)*29.;
        float ripple=wave*exp(-wave*wave)*smoothstep(.0,.16,age)*(1.-age);
        ray=normalize(ray+vec3(r.x,.55,r.y)*ripple*.39*closeRain);
        ripplesAt=abs(ripple)*closeRain;
      }
      // What lies on a slope, a kerb's face above all, holds no water.
      roadSheen*=smoothstep(.8,.97,(vec4(nonPerturbedNormal,0.)*viewMatrix).y);
      #ifdef SEASON_LIVE
        roadSheen*=1.-smoothstep(.01,.22,snowOpen(vGround));
      #endif
      if (roadMirror>.5) roadSheen*=1.-min(.6,1.6*ripplesAt);
      else {
      float az=rectAreaLights[3].color.z;
      float alignment=.5+.5*dot(normalize(ray.xz+1e-5),vec2(cos(az),sin(az)));
      vec3 reflection=mix(rectAreaLights[0].color,rectAreaLights[1].color,alignment*alignment);
      float graze=1.-clamp(dot(normal,eye),0.,1.);
      // Below twilight the sky is too dark to resolve these silhouettes.
      // Lamp reflections still come from the live light field.
      float skyWeight=smoothstep(.035,.12,reflection.r+reflection.g);
      if (skyWeight>0. && localBox.w>0. && length(vViewPosition)<68.) {
        vec2 hit=localBlock(vGround,ray);
        reflection*=mix(vec3(1.),localTint(hit),skyWeight*(1.-smoothstep(42.,68.,length(vViewPosition))));
      }
      float film=(.84*roadSheen+.32*max(0.,roadSheen-.5))*min(.74,.02+.98*pow4(graze)*graze)*smoothstep(-.15,.04,ray.y);
      outgoingLight=mix(outgoingLight,reflection,film);
      roadSheen=0.;
      }
    }
    #endif
    ${pavement?incidentRoad:''}
    #include <opaque_fragment>
    if (roadMirror>.5) gl_FragColor.a=1.-roadSheen;`);

}

/** The usual lushness of turf at a place of a tile's cover, as the shader reads coverLush. */
const usualOf=({lush,bounds},x,z)=>{
  if (!lush) return .59;
  const u=Math.max(0,Math.min(2,((x-bounds[0])/(bounds[2]-bounds[0])*264-4)/128)),v=Math.max(0,Math.min(2,((z-bounds[1])/(bounds[3]-bounds[1])*264-4)/128)),i=Math.min(1,Math.floor(u)),j=Math.min(1,Math.floor(v)),a=u-i,b=v-j,o=j*3+i;
  return (lush[o]*(1-a)+lush[o+1]*a)*(1-b)+(lush[o+3]*(1-a)+lush[o+4]*a)*b;
};
/** source: {key, cover: texture|null, bounds, lush} of the tile; null for fixed kinds. */
export function createGroundMaterials(textures) {
  const cache=new Map(),edges=WORN?new EdgeMap():null;
  const blank=new THREE.DataArrayTexture(new Uint8Array([255,0,0,0, 0,0,0,0, 150,110,0,255]),1,1,3);
  blank.needsUpdate=true;
  const shared={uFrost:{value:.7},uAnchor,...localUniforms,dropTime:env.uTime,roadFilm:env.uWet,roadRain:env.uRain,roadMirror:env.uMirror,roadPools:env.uPools,roadNight:env.uNight,uRest:env.uRest,uWild:env.uWild,uTurf:env.uTurf,uDay:env.uDay,uCrop:env.uCrop,detailColor:{value:textures.color},detailNormal:{value:textures.normal},stoneGrain:{value:textures.stones},...(LEAVES?{leafScan:{value:textures.leaf},leafLie:{value:textures.leafLie}}:{}),pal:{value:NAMES.map(()=>new THREE.Vector3())},...(edges?{edges:{value:edges.texture}}:{})};
  function build(kind,source) {
    const uniforms={...shared,cover:{value:source?.cover ?? blank},coverMarks:{value:source?.cover?.image?.depth>3?source.cover.image.width:0},
      coverBox:{value:source?new THREE.Vector4(source.bounds[0],source.bounds[1],1/(source.bounds[2]-source.bounds[0]),1/(source.bounds[3]-source.bounds[1])):new THREE.Vector4(0,0,1,1)},coverLush:{value:new THREE.Matrix3().fromArray(source?.lush ?? Array(9).fill(.59))}};
    const material=new THREE.MeshLambertMaterial();
    if (kind==='deck') material.defines={GROUND_DECK:1};
    if (WORN && (kind==='sidewalk' || DRIVES.has(kind))) material.defines={GROUND_LAID:1};
    if (kind==='curb') {
      material.defines={USE_UV:1,GROUND_CURB:1};
      material.polygonOffset=true;material.polygonOffsetFactor=-1;material.polygonOffsetUnits=-2;
    }
    const shader=kind==='curb' || kind==='sidewalk'?'concrete':kind==='deck'?'street':kind;
    material.onBeforeCompile=program=>{Object.assign(program.uniforms,uniforms);groundProgram(program,shader);relook(program,`ground.${shader}`);};
    const worn=SEASON[kind];
    if (worn) seasonal(material,worn);
    material.customProgramCacheKey=()=>`ground:${shader}${lookKey()}`;
    material.name=`ground.${kind}`;
    // All that sets one tile's ground apart from another's (render/together.js).
    if (source) material.own={look:material.name,uniforms,reach:kind==='sidewalk'?REACH:undefined};
    return material;
  }
  const paint=new THREE.MeshLambertMaterial({vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-6,
    // Paint is as wet as the road under it: what that says in its alpha stays (street-mirror.js).
    blending:THREE.CustomBlending,blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor});
  paint.onBeforeCompile=program=>{
    program.uniforms.uAnchor=uAnchor;program.uniforms.stoneGrain=shared.stoneGrain;
    program.vertexShader=program.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vGround;')
      .replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvGround=(modelMatrix*vec4(transformed,1.)).xyz;');
    program.fragmentShader=program.fragmentShader.replace('#include <common>',`#include <common>
      ${lampGain()}varying vec3 vGround;
      uniform vec4 uAnchor;
      uniform sampler2D stoneGrain;vec2 stoneSlope=vec2(0.);
      float pHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
      float pNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(pHash(i),pHash(i+vec2(1,0)),f.x),mix(pHash(i+vec2(0,1)),pHash(i+vec2(1,1)),f.x),f.y);}`)
      .replace('#include <color_fragment>',`#include <color_fragment>
      {
        float r=length(vViewPosition);
        vec2 n=vGround.xz*uAnchor.xy+uAnchor.zw;
        // It lies on the stones: their grain shows in it, and tyres and ploughs take it off their tops first, on some stretches half of it.
        mat2 turn=mat2(.921,.389,-.389,.921)/${STONES.size.toFixed(3)};
        // Worn or not is a yes or no asked of each stone, and a yes or no jumps as the eye creeps: so the grain is read one step coarser than
        // for a mere shade, and the line between the two is never thinner than what one pixel spans.
        vec2 pX=dFdx(n),pY=dFdy(n);
        vec4 stone=textureGrad(stoneGrain,turn*n,2.*turn*pX,2.*turn*pY);
        float px=max(length(pX),length(pY)),soft=max(mix(.02,.3,smoothstep(.002,.03,px)),.6*fwidth(stone.r*3.984)),worn=.75*smoothstep(.35,.8,pNoise(n*.35)*.5+pNoise(n*1.9+3.)*.5);
        float coverage=.97-.75*smoothstep(1.55-soft-worn,1.55+soft-worn,stone.r*3.984);
        diffuseColor.rgb*=max(.3,1.+(stone.r*3.984-1.)*.42);
        stoneSlope=(stone.gb-.502)*6.07*.2*turn*${STONES.size.toFixed(3)};
        // Along some stretches the plough and the tyres have nearly had it all: slow enough to look the same from any distance.
        coverage*=mix(1.,.52,smoothstep(.56,.86,pNoise(n*.017+7.)));
        // How much of it a street has kept (gen/roads/pavement.js) comes as the light of its colour. What has gone goes stone by stone,
        // sooner here than there; from afar only the mean of it is seen.
        float full=max(diffuseColor.r,diffuseColor.g);
        if (full>.72) {
          float gone=clamp((1.-full/.865)/.14,0.,1.);
          diffuseColor.rgb*=.865/full;
          float bare=.5*pNoise(n*3.1)+.3*pNoise(n*11.)+.2*min(1.,stone.r*2.);
          coverage*=1.-gone*mix(.95*smoothstep(.62-.3*gone-.1,.62-.3*gone+.1,bare),.75*gone,smoothstep(.02,.12,px));
        }
        diffuseColor.a*=coverage;
        diffuseColor.a*=1.-smoothstep(420.,640.,r);
        // Filled cracks and patches darken what is under them; they are not paint.
        float top=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b));
        diffuseColor.a*=mix(1.,mix(.7,.3,smoothstep(.06,.078,top)),1.-smoothstep(.1,.15,top));${ROAD?'\n        float less=mix(.75,1.,smoothstep(.1,.15,top));diffuseColor.rgb*=less;'+lit('1.','less')+' // as much darker than the road as before':''}
        // Yellow paint in the street is golden, not lemon: nine photographs of double lines have a hue of 40 degrees where ours had 50.
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.r*vec3(.96,.605,.18),smoothstep(.4,.2,diffuseColor.b/max(top,1e-3))*smoothstep(.45,.6,diffuseColor.g/max(top,1e-3))*step(diffuseColor.g,diffuseColor.r));
        diffuseColor.rgb*=.78;
      }`).replace('#include <normal_fragment_maps>',`
      {vec3 tx=normalize((viewMatrix*vec4(1.,0.,0.,0.)).xyz),tz=normalize((viewMatrix*vec4(0.,0.,1.,0.)).xyz);normal=normalize(normal-tx*stoneSlope.x-tz*stoneSlope.y);}`);
    relook(program,'ground.paint');
  };
  seasonal(paint,'paint');
  paint.customProgramCacheKey=()=>'ground:paint'+lookKey();
  paint.name='ground.paint';
  const wear=roadLook('wear')?createLaneSheet(shared.uFrost,shared.stoneGrain,{value:textures.cracks}):null;
  paint.lies={over:wear};
  return {
    paint,wear,uniforms:shared,
    /** The turf colour the shader settles to, for things that grow out of it. cls: cover channel (0 lawn, 1 dry, 2 rough, 3 forest ...). */
    turf(lushness,cls) {
      const p=shared.pal.value.map(v=>[v.x,v.y,v.z]),s=(e0,e1,v)=>{const t=Math.max(0,Math.min(1,(v-e0)/(e1-e0)));return t*t*(3-2*t);},mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
      const wet=Math.max(0,Math.min(1,lushness*1.1-.03)),mid=mix(p[1],p[0],.62).map((v,i)=>v*[1.04,1,.9][i]);
      const turf=mix(p[1],mix(mid,p[0],s(.42,.8,wet)),s(.12,.5,wet));
      if (cls===1) return mix(p[1],turf,.3);
      if (cls===2) return mix(mix(p[2],p[0],wet*.3),p[1].map(v=>v*.8),.16*(1.15-wet));
      if (cls===3) return mix(p[3],p[2],.2);
      return turf;
    },
    /** Grass cover: {tint:[r,g,b] linear, class, crown: 0..1 under trees that shed, lush: how much greener the photo has it than the country round it}, or just the class for fine samples. Null off open ground. */
    coverAt(cover,x,z,arid=false,classOnly=false) {
      const {data,size,bounds}=cover,cell=(bounds[2]-bounds[0])/size,plane=size*size*4;
      const i=Math.max(0,Math.min(size-1,Math.floor((x-bounds[0])/cell))),j=Math.max(0,Math.min(size-1,Math.floor((z-bounds[1])/cell)));
      const a=(j*size+i)*4,b=a+plane,c=b+plane;
      if (data[c+2]<128 || data[b+3]>127 && data[c+1]<253) return null; // rows stand there, not grass
      // Classes and condition between texel centres, as the ground shader blends them: a border is a smooth line, never a metre's stair.
      const u=Math.max(0,Math.min(size-1.001,(x-bounds[0])/cell-.5)),v=Math.max(0,Math.min(size-1.001,(z-bounds[1])/cell-.5)),i0=Math.floor(u),j0=Math.floor(v),fu=u-i0,fv=v-j0;
      const o00=(j0*size+i0)*4,o10=o00+4,o01=o00+size*4,o11=o01+4,w00=(1-fu)*(1-fv),w10=fu*(1-fv),w01=(1-fu)*fv,w11=fu*fv;
      const mix4=o=>data[o00+o]*w00+data[o10+o]*w10+data[o01+o]*w01+data[o11+o]*w11;
      let best=0,at=-1;
      for (let k=0;k<8;k++) {
        const q=mix4((k<4?0:plane)+k%4);
        if (q>best) {best=q;at=k;}
      }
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
      // Grass that is let grow rises from the paving: lowest where salt and the wind of the traffic keep it down.
      if (cls===2 && edge<2.6) cls=edge<1.1?9:10;
      // At the foot of a thicket it stands to the knee and the waist.
      if (data[c+3]===FOOT && edge>.6 && (cls===2 || cls===3 || cls===10)) cls=11;
      if (classOnly) {
        // Whose lawn it is goes along with the class (gen/vegetation/grass.js): 16 and up, 48 to a class.
        const lot=data[c+3]-LOT;
        return lot>=0 && lot<KEPT*TURNS && (cls===1 || cls===6 || cls===8)?16+lot+(cls===1?0:cls===6?48:96):cls;
      }
      return {tint:this.turf(mix4(plane*2)/255,at),class:cls,crown:edge>.5?data[c+1]/255:0,lush:mix4(plane*2)/255-usualOf(cover,x,z)};
    },
    setRegion(region) {
      // How hard the frost works on the roads: none by the Gulf, all of it from the Ohio north and in the mountains.
      shared.uFrost.value=region?.lat==null?.7:Math.max(.1,Math.min(1,(region.lat+Math.max(0,region.elevation ?? 0)/260-31)/9.5));
      // One continuous palette for the visit, independent of tile arrival order.
      const weights=typeof region==='string'?{[region]:1}:groundMix(region);
      NAMES.forEach((n,i)=>{
        const v=shared.pal.value[i].setScalar(0);
        for (const [name,w] of Object.entries(weights)) v.addScaledVector(new THREE.Vector3(...paletteFor(name)[n]),w);
      });
    },
    /** Before each picture: from where it is seen. */
    follow(x,z) {edges?.follow(x,z);},
    get(kind,source) {
      if (edges && source && DRIVES.has(kind)) edges.add(source);
      const fixed=FIXED.has(kind) || kind==='curb',key=`${kind}|${fixed?'':source?.key ?? 'none'}`;
      if (!cache.has(key)) cache.set(key,build(kind,fixed?null:source));
      return cache.get(key);
    },
    release(source) {
      edges?.drop(source);
      for (const [key,material] of cache) if (key.endsWith(`|${source.key}`)) {material.dispose();cache.delete(key);}
    },
  };
}
