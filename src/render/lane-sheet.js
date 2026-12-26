// What years of traffic leave on a carriageway, drawn over the pavement as one see-through sheet that only darkens: the strip of oil
// between the wheel paths, the joints between the paver's passes, cracks and the tar that seals them, patches, and the cuts of a
// concrete road. gen/roads/sections.js lays the ribbons and says what each corner carries (laneSheet).
//
// Everything is placed by metres across the lane and metres along the street and is measured against the pixel: a crack thinner than a
// pixel pales instead of breaking up, so nothing shimmers as it runs under the car, and nothing appears on approach.
import * as THREE from 'three';
import {uAnchor} from './anchor.js';
import {env} from './environment.js';
import {lookKey,relook} from './surface-look.js';
import {STONES} from './stones.js';
import {look} from '../core/look.js';

const VARY=/* glsl */`
varying vec2 vLane;varying vec4 vSheet;varying vec2 vPlace;varying float vRange;`;
// ?look=cracks: an old mat breaks into pieces a stride across and two along, and the crew that fills them follows only those that gape: some borders
// of a net of cells are drawn, so the lines wander, fork and close into loops as real ones do. Metres from the nearest one; which: its lot; way: across it.
const CRACKS=look.has('cracks'),NET=/* glsl */`
float crackNet(vec2 p,out float which,out vec2 way){
  const vec2 S=vec2(1.5,2.9);
  vec2 q=p/S,i=floor(q),f=q-i,at=vec2(0.),home=vec2(0.);float best=99.;which=0.;way=vec2(1.,0.);
  for (int b=-1;b<2;b++) for (int a=-1;a<2;a++) {vec2 g=vec2(a,b),r=(g+.12+.76*vec2(lHash(i+g),lHash(i+g+57.))-f)*S;float d=dot(r,r);if (d<best) {best=d;at=r;home=g;}}
  best=99.;
  for (int b=-1;b<2;b++) for (int a=-1;a<2;a++) {
    vec2 g=home+vec2(a,b),r=(g+.12+.76*vec2(lHash(i+g),lHash(i+g+57.))-f)*S,to=r-at;
    if (dot(to,to)<1e-4) continue;
    to=normalize(to);float d=dot(.5*(at+r),to);
    if (d<best) {best=d;way=abs(to);which=lHash(i+i+g+home+vec2(3.,11.));}
  }
  return best;
}
`;
const BODY=/* glsl */`
uniform vec4 uAnchor;uniform float uWet,uSnow,uFrost;uniform sampler2D stoneGrain;
float lHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float lNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(lHash(i),lHash(i+vec2(1,0)),f.x),mix(lHash(i+vec2(0,1)),lHash(i+vec2(1,1)),f.x),f.y);}
${CRACKS?NET:''}/** The share of a pixel of size px that a line of this width covers, d from its middle. */
float laid(float d,float width,float px){return clamp((.5*(width+px)-abs(d))/px,0.,min(1.,width/px));}
float darkness(){
  float busy=vSheet.r,age=vSheet.g,side=vSheet.a*16.;
  int what=int(vSheet.b*255.+.5);
  bool slab=(what&2)!=0,overlaid=(what&64)!=0,chips=(what&128)!=0;
  float lane=float((what>>3)&7);
  // Where a lane ends at a crossing its marks pale out over the last metres, as its traffic does.
  float whole=(what&4)!=0?1.:smoothstep(0.,.05,busy);
  vec2 n=vPlace*uAnchor.xy+uAnchor.zw;
  float px=max(.002,fwidth(vLane.x)),pz=max(.002,fwidth(vLane.y)),fine=max(px,pz);
  float u=vLane.x,v=vLane.y,keep=1.;
  // Oil, soot and rubber dust drop between the wheels; the wheels scour and polish their own two paths.
  float slow=lNoise(vec2(v*.045,3.)),swing=(lNoise(vec2(v*.021,9.))-.5)*.3;
  float oil=exp(-pow((u+swing*.5)/.46,2.)),paths=exp(-pow((abs(u)-.92)/.34,2.));
  float blot=fine<.25?mix(lNoise(n*1.7),.5,smoothstep(.08,.25,fine)):.5;
  keep*=1.-busy*(mix(.26,.40,smoothstep(.6,1.,busy))*oil*(.55+.9*slow)*(.75+.5*blot)*(chips?.5:1.)+.07*(1.-paths));
  // Tar comes up through the chips where the wheels press them in: black, shining ribbons, here thick, there gone.
  if (chips) keep*=1.-(.3+.7*busy)*(.12+.34*smoothstep(.45,.8,lNoise(vec2(v*.018,27.+lane))))*exp(-pow((abs(u)-.9)/mix(.2,.36,lNoise(vec2(v*.07,6.))),2.))*(.6+.4*blot);
  // Long, faint streaks the way everything rolls.
  keep*=1.-(.08*lNoise(vec2(u*2.6+lane*9.,v*.12))*(1.-smoothstep(.15,.4,px))+.055*lNoise(vec2(u*7.3+lane*9.,v*.31))*(1.-smoothstep(.05,.14,px)));
  // Tyres have worn the stones of their paths down to one height and one light, in long streaks; along the crown and the edge they stand as
  // they were laid. The pavement below has drawn them all (ground-materials.js), so here the light of the ones that stand out is taken back.
  vec2 lie=mat2(.921,.389,-.389,.921)/${STONES.size.toFixed(3)}*n,lieX=dFdx(lie),lieY=dFdy(lie);
  if (!slab && vRange<90.) {
    float calm=paths*mix(.5,.85,busy)*(.55+.45*lNoise(vec2(u*5.3+lane*7.,v*.21)));
    vec4 stone=textureGrad(stoneGrain,lie,lieX,lieY);
    if (!chips) keep*=mix(1.,1./max(1.,1.+(stone.r*3.984-1.)+(stone.a-${STONES.glint})*2.8),calm*(1.-smoothstep(60.,90.,vRange)));
  }
  float old=smoothstep(.22,.62,age),worn=smoothstep(.45,.85,age);
  if (slab) {
    // Sawn joints fifteen feet apart, filled and stained; one slab in ten has cracked across.
    float id=floor(v/4.57),at=abs(fract(v/4.57)-.5)*4.57-2.285;
    keep*=1.-.62*laid(at,.012,pz)-.16*laid(at,.11,pz);
    keep*=1.-.13*lHash(vec2(id,2.+lane))*clamp(2.-fine,0.,1.);
    if (lHash(vec2(id,17.))>.9) keep*=1.-.5*laid(fract(v/4.57)*4.57-2.2-(lNoise(n*1.3)-.5)*.7,.01,pz);
    if ((what&1)!=0) keep*=1.-.55*laid(u-side,.012,px)-.12*laid(u-side,.09,px);
  } else if (vRange<190.) {
    float ragged=lNoise(n*1.9)-.5,rough=fine<.09?(lNoise(n*9.)-.5)*(1.-smoothstep(.03,.09,fine)):0.;
    // Tar is black on any road, so on a bleached one it takes away more.
    float black=mix(.42,.84,age),shut=chips?.3:1.;
    // Lane by lane: a long stretch of one is newer, and one lane in five of an old road has been laid anew from one cut across to the next.
    float coat=v/430.+.29*lane,part=floor(coat),strip=v/140.+.37*lane,piece=floor(strip);
    if (!chips && lHash(vec2(part,47.+lane))<.3) keep*=1.-old*(.05+.2*lHash(vec2(part,48.+lane)))*clamp((.5-abs(coat-part-.5))*430./pz,0.,1.);
    if (lHash(vec2(piece,41.+lane))<.24*worn*shut) keep*=1.-(.1+.36*lHash(vec2(piece,43.+lane)))*clamp((.5-abs(strip-piece-.5))*140./pz,0.,1.);
    // The joint between two passes of the paver, a hand beside the painted line; along some stretches it has been sealed.
    if ((what&1)!=0 && !chips) {
      float at=u-side+.17+.05*ragged+.014*rough,tar=smoothstep(.52,.6,lNoise(vec2(v*.031,51.))),gap=overlaid?1.:smoothstep(.3,.42,lNoise(vec2(v*.17,33.)));
      keep*=1.-old*(gap*.5*laid(at,.012,px)*(1.-tar)+tar*black*laid(at,.055+.03*rough,px));
    }
    // Cracks straight across, where the cold has pulled the mat apart: one every fifteen metres or so of an old road, none in a new one.
    // Asphalt over a concrete road breaks over every joint of it, twenty feet apart, dead straight but for its ragged lips.
    float step_=overlaid?6.1:13.,cell=v/step_,id=floor(cell),pick=lHash(vec2(id,5.));
    if (pick<(overlaid?.55+.45*worn:(.25+.6*worn)*mix(.4,1.05,uFrost)*shut)) {
      float at=overlaid?(cell-id)*step_-3.+.1*(lNoise(n*.45+id*3.1)-.5)-.09*ragged-.03*rough
        :(cell-id)*step_-2.5-8.*lHash(vec2(id,8.))-(lNoise(n*.45+id*3.1)-.5)*1.1-.2*ragged-.035*rough;
      float tar=overlaid?smoothstep(.45,.55,lNoise(vec2(v*.006,57.))):step(mix(.8,.34,uFrost),lHash(vec2(id,12.)));
      keep*=1.-max(old,overlaid?.45:0.)*mix(.5*laid(at,.012,pz)+(overlaid?.12*laid(at,.16,pz):0.),black*laid(at,.05+.045*rough,pz),tar);
    }
    // Cracks along the wheel paths, some of them sealed too.
    float run=lNoise(vec2(v*.023,71.+lane*3.));
    if (run>.56 && !chips) {
      float at=u-.95*sign(lHash(vec2(floor(v/90.),4.+lane))-.5)-(lNoise(vec2(v*.085,14.))-.5)*.5-.14*ragged-.04*rough,tar=step(.5,lHash(vec2(floor(v/90.),13.+lane)));
      keep*=1.-worn*smoothstep(.56,.62,run)*mix(.5*laid(at,.014,px),black*laid(at,.045+.04*rough,px),tar);
    }
${CRACKS?`    float broken=chips?0.:worn*mix(.45,1.,uFrost)*smoothstep(.42,.6,lNoise(vec2(v*.013,91.+lane*5.)));
    if (broken>.02 && vRange<130.) {
      float which;vec2 way,lost=vec2(lNoise(n*1.1),lNoise(n*1.1+19.))-.5;
      float at=crackNet(vec2(u+lane*11.,v)+lost*.7+.12*ragged,which,way),wide=way.x*px+way.y*pz;
      // Each begins and ends somewhere: it thins out to a hair and is gone.
      float gape=smoothstep(.3,.5,lNoise(n*.55+which*31.)),filled=step(.3,fract(which*37.));
      if (which<.62*broken) keep*=1.-gape*(1.-smoothstep(100.,130.,vRange))*mix(.5*laid(at,.012,wide),black*laid(at,(.03+.045*gape+.03*rough)*.5+.02,wide),filled);
    }
`:''}    // A square cut out and filled again, black while it is new.
    float plot=v/41.+.31*lane,q=floor(plot)+lane*57.;
    if (lHash(vec2(q,23.))<(.10+.24*worn)*(chips?.6:1.)) {
      vec2 size=vec2(.75+1.1*lHash(vec2(q,24.)),1.2+5.*pow(lHash(vec2(q,25.)),2.)),at=vec2(u-(lHash(vec2(q,26.))-.5)*1.6,fract(plot)*41.-10.-20.*lHash(vec2(q,27.)));
      vec2 d=abs(at)-size,cover=clamp(.5-d/vec2(px,pz),0.,1.);
      float in_=cover.x*cover.y,rim=max(laid(d.x,.04,px)*step(d.y,0.),laid(d.y,.04,pz)*step(d.x,0.)),fresh=lHash(vec2(q,28.));
      keep*=1.-old*(in_*(.08+.5*fresh*fresh)+.4*rim);
    }
  }
  // A trench for a main or a service, cut straight across every lane and filled with newer, blacker stuff.
  if (!slab && vRange<200.) {
    float trench=v/83.,q=floor(trench);
    if (lHash(vec2(q,61.))<.2) {
      float d=abs((trench-q)*83.-14.-55.*lHash(vec2(q,62.))-.02*(lNoise(n*2.3)-.5))-(.32+.45*lHash(vec2(q,63.)));
      keep*=1.-(.12+.2*lHash(vec2(q,64.)))*smoothstep(.1,.4,age)*clamp(.5-d/pz,0.,1.)-.42*laid(d,.035,pz);
    }
  }
  // Lines that were ground off and laid a stride over leave a scar.
  if ((what&1)!=0 && lNoise(vec2(v*.009,83.))>.7) keep*=1.-.16*laid(u-side+.62,.13,px)*smoothstep(.3,.6,lNoise(vec2(v*.4,85.)));
  float seen=(1.-smoothstep(150.,260.,vRange))*(1.-.4*uWet)*(1.-smoothstep(.02,.3,uSnow));
  return (1.-mix(1.,clamp(keep,0.,1.),whole))*seen;
}`;

/** uFrost: how hard the winters are on a road here, 0..1. */
export function createLaneSheet(uFrost={value:.7},stoneGrain={value:null}) {
  // No light, no colour, one multiply: framebuffer × (1 − alpha).
  const sheet=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,fog:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-6,
    blending:THREE.CustomBlending,blendEquation:THREE.AddEquation,blendSrc:THREE.ZeroFactor,blendDst:THREE.OneMinusSrcAlphaFactor,
    blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor}); // the picture's alpha says how wet the road is (street-mirror.js): keep it
  sheet.onBeforeCompile=program=>{
    Object.assign(program.uniforms,{uAnchor,uFrost,stoneGrain,uWet:env.uWet,uSnow:env.uSnow});
    program.vertexShader=program.vertexShader.replace('#include <common>','#include <common>\n'+VARY)
      .replace('#include <project_vertex>','#include <project_vertex>\nvRange=-mvPosition.z;vLane=uv;\n#ifdef USE_COLOR_ALPHA\nvSheet=color;\n#else\nvSheet=vec4(0.);\n#endif\nvPlace=(modelMatrix*vec4(transformed,1.)).xz;');
    program.fragmentShader=program.fragmentShader.replace('#include <common>','#include <common>\n'+VARY+BODY)
      .replace('#include <color_fragment>','diffuseColor=vec4(0.,0.,0.,darkness());');
    relook(program,'ground.wear');
  };
  sheet.customProgramCacheKey=()=>'ground:lane-sheet'+lookKey();
  sheet.name='ground.wear';
  // Sheets on the ground whose own pieces never cross: all tiles' at once, each before or after the other as it was (render/together.js).
  sheet.lies={over:null};
  return sheet;
}
