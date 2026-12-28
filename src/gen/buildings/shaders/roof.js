// Roof coverings. uv is in surface metres: x along the eave, y up the slope.
import * as THREE from 'three';
import {LAP,LAPS,surfaceMaterial} from './common.js';

const PARS=/* glsl */`
varying vec2 vUV2;
varying float vRoofA;
${LAPS?LAP:''}// What years leave on a flat roof, in cells so that most of it stays clean. x: the dirt a puddle left as it dried, strongest in rings at
// its edge; y: a mended patch, square to the rolls; z: its shade; w: the bead round it. wet, mend: the shares of cells that have one.
vec4 roofWear(vec2 p,float seed,float px,float wet,float mend) {
  float shown=1.-smoothstep(.5,2.2,px),edge=max(px,.02);
  vec4 r=vec4(0.);
  if (shown<.01) return r;
  vec2 c=p/11.+seed*31.,id=floor(c),q=(c-id-.5)*11.;
  float h=bHash(id+seed*7.);
  if (h<wet) {
    vec2 at=(vec2(bHash(id+3.1),bHash(id+5.7))-.5)*4.,size=vec2(1.1+1.9*bHash(id+9.3),.8+1.1*bHash(id+1.9));
    vec2 d=(q-at)/size;
    // A shallow of the deck has a wandering shore, the same shore for every ring.
    float s=length(d)+(bNoise(p*.9+seed*17.)-.5)*.42+(bNoise(p*2.7)-.5)*.12,w=edge/size.y;
    float ring=bBand(s,.93,1.0,w)*.85+bBand(s,.70,.75,w)*.5+bBand(s,.44,.48,w)*.35;
    r.x=(ring+.34*(1.-smoothstep(.55,1.02,s)))*(.55+.45*h/wet);
  }
  vec2 e=p/7.3+seed*53.+.37,ie=floor(e),m=(e-ie-.5)*7.3;
  float k=bHash(ie+seed*11.);
  if (k<mend) {
    vec2 half2=.3+vec2(1.1*bHash(ie+2.3),.7*bHash(ie+4.9)),d=abs(m-(vec2(bHash(ie+6.1),bHash(ie+8.3))-.5)*2.6)-half2;
    float o=max(d.x,d.y);
    r.y=1.-smoothstep(-edge,edge,o);r.z=k/mend;r.w=bBand(o,-.06,.02,edge);
  }
  return r*shown;
}
`;
// The same sheet seen from below: an eave, a gable's overhang, a porch without a ceiling. Boards painted with the trim, some left brown.
const UNDER=/* glsl */`
if (!gl_FrontFacing) {
  float pk=floor(vRoofA+.5),seed=(pk-floor(pk/256.)*256.)/255.,e=seed<.5?.14:.092,y=vUV2.y/e,w=max(fwidth(vUV2.y),1e-4)/e,id=floor(y),keep=1.-smoothstep(.2,.6,w);
  diffuseColor.rgb=mix(painted(vec3(.60,.585,.55)),vec3(.17,.105,.06),step(.8,fract(seed*7.31)));
  diffuseColor.rgb*=(1.-bLine(y,.09,w)*.6)*(1.+(bHash(vec2(id,seed*31.+floor(vUV2.x/3.66+id*.37)))-.5)*.1*keep);
  gRough=.6;
} else
`;
const SURFACE=/* glsl */`${LAPS?UNDER:''}
{
  float pk=floor(vRoofA+.5),code=floor(pk/256.),seed=(pk-code*256.)/255.;
  vec2 p=vUV2;
  vec2 fw=max(fwidth(p),vec2(1e-4));
  float px=max(fw.x,fw.y);
  // Frame along the slope: gT across, gB up.
  float large=bNoise(p*(code>2.5?.098:.22)+seed*61.)*.62+bNoise(p*1.1+seed*17.)*.38;
  float tone=1.+(large-.5)*.23;
  gRough=.92;
  if (code<.5) {                                   // laminated shingles
    float e=.143,y=p.y/e,row=floor(y),f=fract(y),w=fw.y/e,keep=1.-smoothstep(.12,.42,w);
    float x=(p.x+bHash(vec2(row,seed*37.))*.9)/.17,id=floor(x),kx=1.-smoothstep(.14,.45,max(fw.x/.17,w));
    float h=bHash(vec2(id,row)+seed*11.),tab=step(.45,bHash(vec2(id,row)*1.31+seed*7.));
    float k=keep*kx;
    // Packs span several courses. Keep this larger change of value when
    // the individual cutouts have disappeared at driving distance.
    float pack=bHash(vec2(floor(p.x/.94+.5*mod(floor(y/2.),2.)),floor(y/2.))+seed*27.);
    float blend=1.-smoothstep(.23,.86,max(w*.5,fw.x/.94));
    tone*=.86+(h-.5)*${LAPS?'.5':'.41'}*k+(pack-.5)*${LAPS?'.3':'.19'}*blend;
    tone*=1.-tab*.1*k;
    // Shadow line where the course above ends, deeper under the laminated tabs.
    float lap=bStripe(y,${LAPS?'.93':'.86'},.99,w);
    ${LAPS?'tone*=1.-lap*.55;gSun*=1.-lapShade(y,e,.004+.005*tab*k+.0025*(1.-k),w);':'tone*=1.-lap*mix(.36,.26+.2*tab,k);'}
    ${LAPS?`// The plain kind, three tabs to a sheet, on one roof in three: tabs a foot wide of one shade, a dark slot between them, and over that
    // slot the middle of a tab of the next course. Seen from the street it is a net of short dark strokes.
    float plain=step(fract(seed*17.3),.35),xt=(p.x+.1525*mod(row,2.))/.305,wt=fw.x/.305;
    tone=mix(tone,(1.+(large-.5)*.23)*(.86+(bHash(vec2(floor(xt),row)+seed*11.)-.5)*.13*k+(pack-.5)*.1*blend)*(1.-lap*.55),plain);
    tone*=1.-mix(bLine(x,.035,fw.x/.17)*.12*k,bLine(xt,.035,wt)*.62*(1.-smoothstep(.3,.7,max(w,wt))),plain);
`:'tone*=1.-bLine(x,.035,fw.x/.17)*.12*k;\n'}    float grit=px<.006?bHash(floor(p*260.)):.5;
    tone*=1.+(grit-.5)*.3*(1.-smoothstep(.0015,.006,px));
    gNm.y=(.055-.29*lap)*keep;
    // Sheathing sags between the rafters and packs lie unevenly; a low sun finds both.
    gNm.x+=(pack-.5)*.1*blend+(large-.5)*.16;
    if (streetLit()) gNm.y+=(bNoise(vec2(p.x*.41+seed*23.,p.y*1.7))-.5)*.12;
    // Streaks that follow the water down.
    float run=bNoise(vec2(p.x*1.1+seed*9.,p.y*.07));
    // Algae live on what the sun does not dry: the north slope is streaked, the south one bleached.
    float north=smoothstep(-.25,.45,-gN.z);
    tone*=(1.-smoothstep(mix(.55,.38,north),.93,run)*(.12+.2*north+.13*(1.-large)))*mix(1.07,.96,north);
    gRough=.95;
  } else if (code<1.5) {                           // barrel tile
    float per=.29,x=p.x/per,w=fw.x/per,keep=1.-smoothstep(.12,.42,w),f=fract(x);
    float cy=p.y/.36,row=floor(cy),g=fract(cy),ky=1.-smoothstep(.12,.45,max(fw.y/.36,w));
    float a=f*6.28318;
    float crown=.5+.5*cos(a);
    float h=bHash(vec2(floor(x),row)+seed*19.),k=keep*ky;
    tone*=1.+(h-.5)*.36*k;
    tone*=mix(.88,.68+.38*crown,keep);
    gNm.x=sin(a)*.62*keep;
    tone*=1.-bStripe(cy,.87,.99,fw.y/.36)*.45;
    diffuseColor.rgb=vTone*mix(vec3(1.),vec3(1.06,.97,.9),(bHash(vec2(floor(x)+9.,row))-.5)*k);
    gRough=.78;
  } else if (code<2.5) {                           // standing seam
    float per=.41,x=p.x/per,w=fw.x/per,keep=1.-smoothstep(.25,.7,w),f=fract(x);
    float rib=bBand(f,.46,.54,w);
    gNm.x=keep*(bBand(f,.53,.57,w)-bBand(f,.43,.47,w))*.8;
    tone*=1.-keep*bBand(f,.54,.62,w)*.25+rib*.04;
    // Slight crown between folded ribs catches a broader highlight.
    gNm.x+=keep*(fract(x+.5)-.5)*.09;
    gNm.xy+=(large-.5)*vec2(.1,.06);
    // Its paint is matt: at the slant a street sees it, a glossy one is a strip of blue sky and no longer the colour it was given.
    gRough=.57+(large-.5)*.055;gMetal=.05;
  } else if (code<3.5) {                           // single-ply membrane
    // Welded rolls: a lap every three metres, end welds staggered from roll to roll, each roll a shade of its own.
    float x=p.x/3.05+seed,roll=bHash(vec2(floor(x),seed*13.)),y=p.y/15.+roll*7.;
    float lap=bLine(x,.075/3.05,fw.x/3.05),weld=bLine(y,.09/15.,fw.y/15.);
    float keep=1.-smoothstep(.5,2.6,px);
    tone=1.+(bNoise(p*.045+seed*61.)-.5)*.045+(roll-.5)*.07*keep;
    tone*=1.-max(lap,weld)*.24;
    tone*=1.+((px<.12?bNoise(p*7.):.5)-.5)*.06;
    vec4 wear=roofWear(p,seed,px,.34,.14);
    // A weld-on patch is newer than the sheet about it.
    tone*=1.+wear.y*(wear.z-.42)*.2-wear.w*.2;
    diffuseColor.rgb=vTone*mix(vec3(1.),vec3(.80,.765,.70),wear.x);
    gRough=.82-.12*wear.x;
  } else if (code>4.5) {                           // rows of seats: a dark tread, and the bench or the chairs on it
    float e=.8,y=p.y/e,w=fw.y/e,f=fract(y),keep=1.-smoothstep(.3,.9,w),chair=step(.5,seed);
    float on=mix(bBand(f,.46,.92,w),bBand(f,.42,.98,w),chair),lip=bBand(f,.0,.07,w);
    // Down the rake the backs of the seats hide the treads; from above both are seen.
    float over=clamp(dot(normalize(cameraPosition-vWPos),gN),0.,1.),all=mix(.86,.58,over);
    float cx=p.x/.5,kx=(1.-smoothstep(.2,.5,fw.x/.5))*keep*chair;
    on*=1.-bLine(cx,.12,fw.x/.5)*.7*kx;
    float cover=mix(all,on,keep);
    tone=1.+(bNoise(p*vec2(.21,.5)+seed*61.)-.5)*.13+(bHash(vec2(floor(cx),floor(y)))-.5)*.16*kx;
    diffuseColor.rgb=mix(vec3(.205,.2,.19)*(1.+lip*keep*.9),vTone,cover);
    gNm.y=keep*(bBand(f,.42,.5,w)-bBand(f,.0,.05,w))*.5;
    gRough=mix(.9,mix(.5,.62,chair),cover);
  } else {                                         // gravel on built-up roof
    float g=px<.03?bHash(floor(p*45.)):.5,g2=px<.3?bNoise(p*3.):.5;
    // Raked stones: slow streaks one way, no clouds.
    tone=1.+(g-.5)*.5+(g2-.5)*.14+(bNoise(vec2(p.x*.6,p.y*.05)+seed*61.)-.5)*.07*(1.-smoothstep(.4,2.,px));
    vec4 wear=roofWear(p,seed+.37,px,.3,.1);
    // Where a leak was mended the stones are swept off a dark, flood-coated square.
    tone*=1.-wear.x*.2-wear.y*(.2+.14*wear.z)+wear.w*.08;
    gRough=.97-.13*max(wear.x,wear.y);
  }
  diffuseColor.rgb=(code>.5 && code<1.5 || code>2.5 && code<3.5 || code>4.5?diffuseColor.rgb:vTone)*tone;
  diffuseColor.rgb=uneven(diffuseColor.rgb,p+seed*53.,px,code<2.5?.3:.2);
  gNm=normalize(gNm);
}
`;
export const roofMaterial=uniforms=>surfaceMaterial('roof',{uniforms,options:{side:THREE.DoubleSide},
  vertexPars:'attribute float aRoof;\nvarying float vRoofA;\nvarying vec2 vUV2;\n',
  vertexMain:'vRoofA=aRoof;vUV2=uv;\n',pars:PARS,surface:SURFACE});
