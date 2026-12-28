// ?look=worn: what years leave on walks, drives and kerbs. Every corner knows its place along and across the line it was laid on
// (gen/ground/laid.js), so joints, slabs of another year, tyre tracks and stains run with the walk or the drive they belong to. Counted in
// photographs of 60 walks, drives and kerbs from 17 states: a joint every 1.2 to 1.8 m; one slab in eight of another pour, up to twice as
// light; earth and roots standing in one joint in three, cracks through one slab in seven of an old walk; a tan margin a hand wide along
// the lawn and a dark cut of earth outside it; on a drive a grey strip between the wheels and black drops where the engine stands.
//
// All of it is measured against the pixel: a line thinner than one pales, a slab smaller than one is gone into the mean.
import {look,tone} from '../core/look.js';
import {EDGE_PARS} from './edge-map.js';

export const WORN=look.has('worn');
export const LAID_VERT=/* glsl */`
#ifdef GROUND_LAID
attribute vec2 aRun;attribute vec4 aLaid;varying vec2 vRun;varying vec4 vLaid;
#endif
`;
// Grass and earth on paving are as light as those they come from, whatever the camera does to the paving.
export const LAID_PARS=kind=>/* glsl */`${EDGE_PARS}
#define GRASS_TONE ${(tone.green/(kind==='driveAsphalt'?tone.road:tone.concrete)).toFixed(3)}
#ifdef GROUND_LAID
varying vec2 vRun;varying vec4 vLaid;
#endif
#define EARTH_TONE ${(.6/(kind==='driveAsphalt'?tone.road:tone.concrete)).toFixed(3)}
/** The share of a pixel of size px that a line of this width covers, d from its middle. */
float ruled(float d,float width,float px){return clamp((.5*(width+px)-abs(d))/px,0.,min(1.,width/px));}
/** The cement skin wears off and the stones in it stand out, dark and light. much: how far it has gone; big: how coarse they are. */
float bared(vec2 n,vec2 dx,vec2 dy,float much,float big){
  mat2 turn=mat2(.921,.389,-.389,.921)/big;
  return clamp(1.+(textureGrad(stoneGrain,turn*n,turn*dx,turn*dy).r*3.984-1.)*much,.3,1.8);
}
float bared(vec2 n,float much,float big){return bared(n,gDx,gDy,much,big);}
/** A crack over a slab: wanders by hand and by finger. at: metres on the slab from its middle; lean: how much askew. */
float cracked(vec2 at,vec2 n,float lean,float px){
  float d=(at.y-lean*at.x-(gNoise(n*1.3)-.5)*.5-(gNoise(n*5.3+7.)-.5)*.11-(gNoise(n*23.)-.5)*.018*(1.-smoothstep(.01,.05,px)))/sqrt(1.+lean*lean);
  return ruled(d,.007+.01*gNoise(n*3.1+4.),px);
}
/** Concrete of a walk (1 the street's, 2 a house's): by, what it is multiplied with; over and lay, what lies on it; tilt, how each slab leans. */
void wornWalk(vec2 w,vec2 n,float range,inout vec3 by,inout vec3 over,inout float lay,inout vec2 tilt){
#ifdef GROUND_LAID
  int code=int(vLaid.b*255.+.5),kind=code&3;
  if (kind<1 || kind>2 || range>240.) return;
  float age=float(code>>2)/63.,seed=floor(vLaid.g*255.+.5),h=max(.4,vLaid.r*8.),crown=vLaid.a,u=vRun.x,v=vRun.y+seed*.37;
  float pu=max(.0015,fwidth(u)),pv=max(.0015,fwidth(v)),px=max(pu,pv);
  // As a rule as long as it is wide; a broad one is cut along as well.
  float lanes=max(1.,floor(h*2./1.95+.4)),wide=2.*h/lanes,pick=gHash(vec2(seed,1.)),lng=clamp(wide*(pick<.6?1.:pick<.85?.8:1.25),.95,1.9);
  float a=v/lng,b=(u+h)/wide,row=floor(a),col=floor(b),da=(a-row-.5)*lng,db=(b-col-.5)*wide,joint=row+step(0.,da),dj=.5*lng-abs(da),dl=.5*wide-abs(db);
  float old=smoothstep(.12,.75,age+.3*(gHash(vec2(seed,2.))-.5)),far=1.-smoothstep(.3,.8,pv/lng);
  // Each pour takes its own colour; where a slab was broken up the new one is pale and smooth beside the old brown ones, for thirty years.
  vec2 id=vec2(row,col+seed*7.);
  float q=gHash(id),pour=gHash(vec2(floor((row+seed)*.5),seed+3.)),fresh=step(1.-(.05+.13*old),pour)*step(.12,gHash(vec2(floor((row+seed)*.5),9.)));
  vec3 aged=mix(vec3(1.09,1.075,1.04),vec3(.98,.9,.775),old*(.8+.4*(gHash(vec2(seed,5.))-.5)));
  vec3 slab=mix(aged*(1.+(.1+.2*old)*(q-.5)),vec3(1.16,1.155,1.14)*(.94+.1*q),fresh*.9);
  by*=mix(mix(aged,vec3(1.14),.12*old),slab,far);
  // Rain runs from the middle to the lawn: pale and scoured along the crown, tan along both margins, blotched between.
  // (The map of edges is half a metre to a cell: round a corner the walk's own width knows better.)
  float in_=max((128.-coverAt(w,2.).b*255.)/32.,h-abs(u)-.03);
  if (range<130.) {
    if (range<60.) by*=bared(n,(.06+.34*old)*(1.-fresh)*(1.-smoothstep(40.,60.,range)),.75);
    float close=1.-smoothstep(80.,130.,range),blot=gNoise(n*2.1+seed)*.55+gNoise(n*5.7)*.3+gNoise(n*.6+9.)*.15;
    float margin=(1.-smoothstep(.02,.24+.4*blot,in_))*(.55+.45*old)*(1.-.6*fresh);
    by*=mix(vec3(1.),vec3(.88,.785,.665),margin*close);
    by*=1.+close*(.2*(blot-.5)+.13*smoothstep(.56,.7,blot))*(1.-.5*fresh);
    // Leaves have lain here and left their brown.
    float tan_=crown*smoothstep(.45,.75,gNoise(n*1.1+31.)*.6+gNoise(n*7.3+2.)*.4);
    by*=mix(vec3(1.),vec3(.7,.6,.47),tan_*close*.68);
    if (px<.12) {
      // Drops of all sorts and trodden gum: small, dark, more of them where many walk.
      vec2 s=n/.47,c=floor(s);float e=gHash(c+61.),r=.012+.028*gHash(c+17.);
      float dot_=step(1.-(kind==1 && h>1.3?.4:.1),e)*clamp(.5-(length((fract(s)-.25-.5*vec2(gHash(c+5.),gHash(c+29.)))*.47)-r)/max(px,.004),0.,1.)*min(1.,r*r*3.14/max(px*px,1e-5));
      by*=1.-.42*dot_*(1.-smoothstep(.04,.12,px));
    }
  }
  // Slabs do not lie level: each has its own light, most where frost and roots have been at them.
  vec2 lean=vec2(gHash(id+71.),gHash(id+83.))-.5;
  tilt+=lean*(.03+.05*old+.17*crown*old)*far*(1.-fresh);
  if (range<160.) {
    bool long_=lanes>1.5;
    // The joint: tooled thin; every fifth or so left open for the slabs to grow into, and wider with the years.
    float open=step(.8,gHash(vec2(joint,seed+11.))),gap=mix(.008,.017,open)+.008*old*gHash(vec2(joint,seed+12.)),near=min(dj,long_?dl:9.);
    float line=max(ruled(dj,gap,pv),long_ && col+step(0.,db)>.5 && col+step(0.,db)<lanes-.5?ruled(dl,.008,pu):0.);
    // Where it meets a drive or the town's paving it was cast against a board.
    by*=1.-.66*max(line,.8*(1.-smoothstep(.014,.03+pu,h-abs(u)))*min(1.,.03/pu));
    by*=1.-(.1+.1*old)*(1.-smoothstep(.01,.07,near))*(1.-smoothstep(.03,.12,px));
    // One edge stands proud of the next and throws a shadow on it.
    float step_=smoothstep(.72,1.,gHash(vec2(joint,seed+13.)))*max(old*.55,crown*old*1.3);
    if (step_>.05) {float t=.01+.045*min(1.,step_),side=gHash(vec2(joint,14.))<.5?1.:-1.;by*=1.-.6*ruled((a-floor(a+.5))*lng*side-.5*t,t,pv)*min(1.,step_*1.6);}
    // Cracked: across, or a corner gone.
    float broke=gHash(id+47.);
    if (broke<.03+.17*old*(1.+crown) && fresh<.5) {
      float lines=cracked(vec2(db,da),n,(q-.5)*1.5,px);
      if (broke<.06*old) {vec2 k=vec2(db*(q<.5?1.:-1.),da*(pour<.5?1.:-1.));lines=max(lines,cracked(k-vec2(0.,.62*wide),n+3.,-1.3,px));}
      by*=1.-.62*lines;
    }
    // Earth in the joints, and what grows in it; the lawn creeps over the edge, here a finger, there a hand.
    float wild=.35+.65*old,sprout=smoothstep(.62-.22*wild,.74-.1*wild,gNoise(vec2(joint*3.7+seed,u*1.1+3.)))*(.35+.65*open);
    float tuft=sprout*ruled(near,.02+.05*gNoise(n*9.)*sprout,px)*(1.-fresh);
    float creep=.01+.09*wild*pow(gNoise(n*.8+seed),2.)+.06*(gNoise(n*8.)-.4)+.035*(gNoise(n*27.)-.5),rim=(1.-smoothstep(creep-.5*px-.012,creep+.5*px+.012,in_))*(1.-smoothstep(100.,160.,range));
    vec3 earth=mix(pal[4],pal[8],.3)*EARTH_TONE,grass=mix(pal[0],uRest.rgb,.45)*mix(.7,1.05,gNoise(n*13.))*GRASS_TONE;
    over=mix(earth,grass,max(smoothstep(.3,.6,gNoise(n*3.3+5.)*.6+tuft*.4),0.));lay=max(tuft*.85,rim*.9);
  }
#endif
}
/** A kerb. uv: metres along, and up its profile: 0 the gutter, .1 the head of the face, .2 the arris, .3 the back of the top, .4 the lawn's side. */
void wornKerb(vec2 n,vec2 uv,float range,inout vec3 by,inout vec3 over,inout float lay,inout vec2 tilt){
#ifdef GROUND_CURB
  if (range>140.) return;
  float s=uv.x,y=uv.y,ps=max(.0015,fwidth(s)),py=max(.001,fwidth(y)),px=max(ps,py*1.3),close=1.-smoothstep(90.,140.,range);
  float cut=s/3.05+.5,stick=floor(s/3.05),ds=(fract(cut)-.5)*3.05,old=smoothstep(.25,.75,gNoise(n*.011+13.));
  float q=gHash(vec2(stick,31.)),fresh=step(.93-.05*old,gHash(vec2(stick,33.))),top=smoothstep(.17,.23,y),face=smoothstep(.02,.07,y)*(1.-smoothstep(.13,.19,y));
  // Rain and sun keep it paler than what lies beside it; the town's earth has made it tan.
  by*=mix(mix(vec3(1.32,1.27,1.17),vec3(1.2,1.06,.86),old)*(1.+(.12+.14*old)*(q-.5)),vec3(1.45,1.43,1.38),fresh*.85);
  float blot=gNoise(n*3.1)*.5+gNoise(vec2(s*1.3,y*9.))*.3+gNoise(n*11.)*.2;
  by*=1.+close*.3*(blot-.5);
  // (Up its face the ground's own two directions do not count.)
  bool up=y<.2;
  by*=bared(up?vec2(s,y*1.3):n,up?vec2(dFdx(s),dFdx(y)*1.3):gDx,up?vec2(dFdy(s),dFdy(y)*1.3):gDy,mix(.35,1.,top)*(.3+.45*old)*(1.-fresh)*close,1.1);
  if (px<.25) {
    // Tyres have rubbed along the face where cars are parked: black, long, at the height of a rim.
    float run=s/2.3,id=floor(run),e=gHash(vec2(id,41.));
    if (e>.52) {
      float from=gHash(vec2(id,42.))*.5,to=from+.12+.38*gHash(vec2(id,43.)),f=fract(run),in_=smoothstep(from-.03,from+.02,f)*(1.-smoothstep(to-.1,to,f));
      by*=1.-(.25+.4*(e-.52)*2.)*in_*face*smoothstep(.3,.6,gNoise(vec2(s*2.1,y*70.+id)))*close;
    }
    // Ploughs and wheels take bites out of the arris; old ones are grey, new ones pale.
    float bite=smoothstep(.61-.13*old,.67-.13*old,gNoise(vec2(s*5.3,3.))*.6+gNoise(vec2(s*17.,y*31.))*.4)*(1.-smoothstep(.012,.05+.03*gNoise(vec2(s*9.,1.)),abs(y-.165)))*(1.-fresh);
    by*=mix(1.,gHash(vec2(floor(s*1.7),7.))<.4?1.28:.62,bite*(1.-smoothstep(.06,.2,px)));
  }
  // Each stick ends in an open joint; earth sits in it.
  float gap=ruled(ds,.012+.012*old*q,ps);
  by*=1.-.35*gap-(.12+.12*old)*(1.-smoothstep(.01,.08,abs(ds)))*(1.-smoothstep(.04,.15,px));
  if (gHash(vec2(stick,57.))<.05+.12*old) by*=1.-.55*ruled(ds+.6+.9*q+(gNoise(vec2(y*17.,stick))-.5)*.16,.008,ps);
  // Behind it the cut along the lawn: earth, and grass that leans over. In the gutter: what the rain has left.
  float wild=gNoise(vec2(s*.9,17.))*.6+gNoise(vec2(s*6.1,19.))*.4,back=smoothstep(-py,py,y-(.3-.075*wild*wild*(.5+old))),toe=1.-smoothstep(-py,py,y-.075*washed(n)*(.35+wild));
  vec3 earth=mix(pal[4],pal[8],.3)*EARTH_TONE,grass=mix(pal[0],uRest.rgb,.45)*mix(.7,1.05,gNoise(n*13.))*GRASS_TONE;
  float weed=smoothstep(.6-.14*old,.75-.14*old,gNoise(vec2(floor(cut)*3.7,5.)))*ruled(ds,.03+.05*wild,ps);
  over=mix(earth,grass,max(back*smoothstep(.35,.6,gNoise(n*2.3)),smoothstep(.6,.72,gNoise(vec2(s*1.7,29.)))));
  // The bed in the gutter leans against its foot (washed(): one and the same on both sides of the joint).
  over=mix(over,washedTone(n),toe);
  lay=max(max(back,toe*.85),weed*.8)*close;
#endif
}
/** A drive. v runs from the house (below 0) over the apron (above). tar: of asphalt. */
void wornDrive(vec2 w,vec2 n,float range,bool tar,inout vec3 by,inout vec3 over,inout float lay,inout vec2 tilt){
#ifdef GROUND_LAID
  int code=int(vLaid.b*255.+.5);
  if ((code&3)!=3 || range>240.) return;
  float age=float(code>>2)/63.,seed=floor(vLaid.g*255.+.5),h=max(1.2,vLaid.r*8.),long_=vLaid.a*64.,u=vRun.x,v=vRun.y,s=v+long_;
  float pu=max(.0015,fwidth(u)),pv=max(.0015,fwidth(v)),px=max(pu,pv);
  // A drive is laid anew more often than a walk: any age up to the house's own.
  float old=smoothstep(.05,.7,age*(.35+.9*gHash(vec2(seed,2.)))),close=1.-smoothstep(90.,150.,range);
  bool two=h>2.15;float c=two?h*.5:0.,car=two?abs(abs(u)-c):abs(u),side=two?sign(u):0.;
  float slow=gNoise(vec2(s*.31+seed,side*3.+1.)),blot=gNoise(n*1.7+seed)*.6+gNoise(n*5.1)*.4,on=smoothstep(-.4,.6,-v)*smoothstep(-.5,1.,s);
  float track=exp(-pow((car-.77)/.17,2.)),strip=exp(-pow(car/.4,2.));
  // The apron was poured by the town, in another year.
  float apron=smoothstep(-.5*pv,.5*pv,v);
  if (!tar) {
    vec3 aged=mix(vec3(1.08,1.07,1.04),vec3(.97,.895,.775),old);
    float row=floor(s/3.),col=two?step(0.,u):0.,q=gHash(vec2(row,col+seed*5.)),far=1.-smoothstep(.4,1.2,pv/3.);
    float fresh=step(.93-.05*old,gHash(vec2(row+col*9.,seed+7.)));
    vec3 panel=mix(aged*(1.+(.08+.15*old)*(q-.5)),vec3(1.13),fresh*.85);
    if (range<60.) by*=bared(n,(.06+.3*old)*(1.-smoothstep(40.,60.,range)),.75);
    float town=gHash(vec2(seed,21.));vec3 poured=mix(vec3(1.14,1.125,1.09),vec3(.82,.75,.65),town);
    by*=mix(mix(aged,panel,far),poured,apron);
    tilt+=(vec2(gHash(vec2(row,col+31.)),gHash(vec2(row,col+37.)))-.5)*(.02+.05*old)*far;
    float ds=(s/3.-floor(s/3.+.5))*3.;
    by*=1.-(1.-apron)*(.62*ruled(ds,.012,pv)+(.12+.1*old)*ruled(ds,.1,pv));
    if (two) by*=1.-(1.-apron)*(.55*ruled(u,.011,pu)+.1*ruled(u,.09,pu));
    if (gHash(vec2(row,col+53.))<.05+.3*old && fresh<.5) by*=1.-.6*(1.-apron)*cracked(vec2(u-c*side,(s/3.-row-.5)*3.),n,(q-.5)*2.2,px)*close;
  }
  by*=1.-.5*ruled(v,.02,pv)*close;
  // Wheels keep their two paths clean; between them it drips, and moss and dust stay.
  float use=.55+.45*gHash(vec2(seed,side+4.));
  by*=1.+use*on*(tar?vec3(.42,.4,.37)*track*(.4+.6*old)-vec3(.16)*strip*(.4+.8*slow):vec3(.13,.13,.135)*track-vec3(.27,.28,.295)*strip*(.45+.9*slow))*(.6+.8*blot);
  by*=1.+.16*(blot-.5)*close;
  // Where the engine stands every night, a stride or two from the door.
  if (px<.4) {
    float stood=gHash(vec2(seed,side+6.));
    for (int i=0;i<4;i++) {
      float k=float(i),r=.07+.2*pow(gHash(vec2(seed+k,side+8.)),2.);
      vec2 at=vec2((two?(abs(u)-c)*side:u)-.5*(gHash(vec2(seed+k,side+9.))-.5),s-1.5-2.6*gHash(vec2(seed+k,side+10.))-(k>2.5?3.5:0.));
      float d=length(at)+(gNoise(n*6.+k)-.5)*.13;
      by*=1.-(tar?.45:.58)*step(.25,stood)*stood*(1.-smoothstep(r*.45-px,r+px*.5,d))*(1.-smoothstep(.15,.4,px));
    }
  }
  float in_=edgeAt(w),wild=.3+.7*old;
  if (range<160.) {
    // Coated black by the owner: never quite to the edge, where the old grey stands out a hand wide.
    if (tar) {
      float grey=(1.-smoothstep(-.5*px-.02,.5*px+.02,in_-.07-.12*gNoise(n*1.1+7.)-.03*gNoise(n*8.)))*step(.4,gHash(vec2(seed,17.)));
      by*=1.+.9*grey*(1.-old)*close;
      // Cracked across every few strides, and stopped with a black band.
      float cell=s/5.3+gHash(vec2(seed,19.)),id=floor(cell);
      if (gHash(vec2(id,seed+23.))<.2+.6*old) {
        float d=(fract(cell)-.5)*5.3+(gHash(vec2(id,24.))-.5)*2.+(gNoise(n*.7+id)-.5)*.7+(gNoise(n*4.7)-.5)*.13;bool shut=gHash(vec2(id,seed+25.))<.45;
        by*=1.-(shut?.5:.6)*ruled(d,shut?.05:.013,px)*close;
      }
    } else by*=mix(vec3(1.),vec3(.9,.81,.7),(1.-smoothstep(.02,.2+.3*blot,in_))*close*(.5+.5*old));
    float creep=.01+.1*wild*pow(gNoise(n*.7+seed),2.)+.06*(gNoise(n*8.)-.4)+.035*(gNoise(n*27.)-.5),rim=1.-smoothstep(creep-.5*px-.012,creep+.5*px+.012,in_);
    vec3 earth=mix(pal[4],pal[8],.3)*EARTH_TONE,grass=mix(pal[0],uRest.rgb,.45)*mix(.7,1.05,gNoise(n*13.))*GRASS_TONE;
    float ds=tar?9.:abs((s/3.-floor(s/3.+.5))*3.),sprout=smoothstep(.72-.2*wild,.8-.12*wild,gNoise(vec2(floor(s/3.+.5)*2.3+seed,u*.9)))*(1.-apron);
    float tuft=sprout*ruled(ds,.02+.05*gNoise(n*9.),px);
    over=mix(earth,grass,smoothstep(.3,.6,gNoise(n*3.3+5.)));lay=max(tuft*.8,rim*.9)*(1.-smoothstep(100.,160.,range));
  }
#endif
}
`;
const CALLS={concrete:`
      #ifdef GROUND_CURB
        wornKerb(n,vUv,range,by,over,lay,tilt);
      #else
        wornWalk(w,n,range,by,over,lay,tilt);
      #endif`,driveConcrete:'wornDrive(w,n,range,false,by,over,lay,tilt);',driveAsphalt:'wornDrive(w,n,range,true,by,over,lay,tilt);'};
/** Goes into the ground shader of a kind once its own colours are there. */
export const wornBody=kind=>CALLS[kind]?`
    #if defined(GROUND_LAID) || defined(GROUND_CURB)
    {
      vec3 by=vec3(1.),over=vec3(0.);float lay=0.;vec2 tilt=vec2(0.);
      ${CALLS[kind]}
      // (Not on a kerb's upright: the scan lies flat and would run down it in streaks.)
      #ifdef GROUND_CURB
        bool flat_=vUv.y>.2;
      #else
        const bool flat_=true;
      #endif
      if (lay>.01 && range<40. && flat_) over*=mix(detail(n,0.,0.),vec3(1.),smoothstep(25.,40.,range));
      near=mix(near*by,over,lay);flatColor=mix(flatColor*by,over,lay);slope.xy=slope.xy*(1.-lay)+tilt;
    }
    #endif`:'';
