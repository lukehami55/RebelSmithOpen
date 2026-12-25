// Roof coverings. uv is in surface metres: x along the eave, y up the slope.
import * as THREE from 'three';
import {surfaceMaterial} from './common.js';

const PARS=/* glsl */`
varying vec2 vUV2;
varying float vRoofA;
`;
const SURFACE=/* glsl */`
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
    tone*=.86+(h-.5)*.41*k+(pack-.5)*.19*blend;
    tone*=1.-tab*.1*k;
    // Shadow line where the course above ends, deeper under the laminated tabs.
    float lap=bStripe(y,.86,.99,w);
    tone*=1.-lap*mix(.36,.26+.2*tab,k);
    tone*=1.-bLine(x,.035,fw.x/.17)*.12*k;
    float grit=px<.006?bHash(floor(p*260.)):.5;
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
    // Overlapped rolls with staggered end welds and slight sheet variation.
    float x=p.x/3.05+seed,roll=bHash(vec2(floor(x),seed*13.));
    float s=bLine(x,.066/3.05,fw.x/3.05),s2=bLine(p.y/30.+roll,.08/30.,fw.y/30.);
    float keep=1.-smoothstep(.46,1.6,fw.x);
    tone*=(1.-max(s,s2)*.26)*(1.+(roll-.5)*.085*keep);
    float pond=smoothstep(.56,.8,bNoise(p*.16+seed*91.)),dirt=bNoise(p*.55+seed*13.);
    diffuseColor.rgb=vTone*mix(vec3(1.),vec3(.86,.83,.78),pond*.6+dirt*.18);
    tone*=1.+((px<.2?bNoise(p*4.):.5)-.5)*.05;
    tone*=1.-.16*pond-.065*(1.-large);
    gRough=.81-.19*pond;
  } else {                                         // gravel on built-up roof
    float g=px<.03?bHash(floor(p*45.)):.5,g2=px<.3?bNoise(p*3.):.5;
    tone*=1.+(g-.5)*.5+(g2-.5)*.14;
    float pond=smoothstep(.55,.85,bNoise(p*.13+seed*71.));
    tone*=1.-pond*(.13+.12*(1.-large));
    gRough=.97-.13*pond;
  }
  diffuseColor.rgb=(code>.5 && code<1.5 || code>2.5 && code<3.5?diffuseColor.rgb:vTone)*tone;
  diffuseColor.rgb=uneven(diffuseColor.rgb,p+seed*53.,px,code<2.5?.3:.2);
  gNm=normalize(gNm);
}
`;
export const roofMaterial=uniforms=>surfaceMaterial('roof',{uniforms,options:{side:THREE.DoubleSide},
  vertexPars:'attribute float aRoof;\nvarying float vRoofA;\nvarying vec2 vUV2;\n',
  vertexMain:'vRoofA=aRoof;vUV2=uv;\n',pars:PARS,surface:SURFACE});
