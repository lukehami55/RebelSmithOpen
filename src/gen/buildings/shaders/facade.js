// Mid- and high-rise walls: bays fitted per wall, windows and rooms in the fragment.
// Interior mapping and the fitted window grid follow jeantimex/tokyo (MIT); the
// window families, cladding and relief here are our own.
// uv: x = bay coordinate (integers at bay edges), y = metres above the facade base.
// aFacade: floor height, facade height, bay width (m), style*256+seed.
// Styles: 0 punched (residential), 1 punched pair (office), 2 ribbon, 3 curtain wall,
// 4 vertical piers with glass, 5 loft (big industrial sash), 6 parking deck, 7 hotel with grille,
// 8 balcony door, 9 glazed walkway, 10 stadium concourse, 11 classroom window wall over a coloured panel,
// 12 groups of tall sashes under a stone lintel, 13 strips of windows and panels between piers, 14 narrow windows in twos,
// 15 narrow strips of one window and dark panels. Add 16 for brick, 32 for panel, 48 for concrete/stone walls (0 = stucco/EIFS), 64 for round heads (12 only).
import {BRICK,LAPS,MOTTLE,surfaceMaterial,SUN_LOCAL,WINDOW_LIGHT,REVEAL,WEATHERING} from './common.js';

const PARS=/* glsl */`
varying vec2 vUV2;
varying vec4 vFac;
${SUN_LOCAL}
${REVEAL}
${WEATHERING}${MOTTLE}${LAPS?BRICK:''}
${WINDOW_LIGHT}
// How far outside a window with a round head a point lies, metres; r: left, right, sill, top.
float bArch(vec2 q,vec4 r) {float w=(r.y-r.x)*.5;return length(vec2(q.x-r.x-w,max(0.,q.y-r.w+w)))-w;}
`;
const SURFACE=/* glsl */`
{
  float floorH=vFac.x,height=vFac.y,bay=vFac.z;
  float pk=floor(vFac.w+.5),code=floor(pk/256.),sid=pk-code*256.,seed=sid/255.;
  bool arched=code>63.5;if (arched) code-=64.;
  float clad=floor(code/16.),style=code-clad*16.;
  float u=vUV2.x,v=vUV2.y;
  // Two windows to a bay, drawn close together: each has half of it.
  bool twin=style>13.5 && style<14.5,slots=style>14.5,sash=style>11.5 && style<12.5;
  if (twin) {u*=2.;bay*=.5;}
  vec2 st=vec2(u*bay,v);
  vec2 fw=max(fwidth(st),vec2(1e-4));
  float px=max(fw.x,fw.y);
  // Wall surface.
  vec3 wall=painted(vTone);
  float large=bNoise(st*.11+seed*57.)*.6+bNoise(st*.5+seed*31.)*.4;
  float tone=1.;
  gRough=.85;
  if (clad>.5 && clad<1.5) {
    // The same eight-inch module as the solid wall. Keep the joint readable
    // between windows, then fade the brick variation by two pixels a course.
${LAPS?`    float mj,sunk;
    wall=brickwork(st,fw,wall,seed,mj,sunk);gSun*=1.-.85*sunk;
`:`    vec2 size=vec2(.213,.0762),q=st/size;
    q.x+=.5*mod(floor(q.y),2.);
    float keep=1.-smoothstep(.19,.5,max(fw.y/size.y,fw.x/size.x)),m=max(bLine(q.x,.05,fw.x*1.4/size.x),bLine(q.y,.14,fw.y*1.4/size.y));
    tone*=1.+(bHash(floor(q)+seed)-.5)*.5*keep;
    wall=mix(wall,vec3(.46,.435,.39),m*.79);
`}    tone*=brickMottle(st,px,seed);
    gRough=.92;
  } else if (clad>1.5 && clad<2.5) {
    vec2 q=st/vec2(max(1.2,bay),floorH);
    float m=max(bLine(q.x,.014,fw.x/max(1.2,bay)),bLine(q.y,.012,fw.y/floorH));
    tone*=1.-m*.4;
    tone*=1.+(bHash(floor(q)+seed*3.)-.5)*.06;
    gRough=.5;gMetal=.1;
  } else if (clad>2.5) {
    vec2 q=st/vec2(bay*.5,floorH*.5);
    float m=max(bLine(q.x,.012,fw.x/(bay*.5)),bLine(q.y,.014,fw.y/(floorH*.5)));
    float seat=bLine(q.y-.017,.022,fw.y/(floorH*.5));
    tone*=1.-m*.38+seat*.095;
    tone*=1.+(bHash(floor(q)+seed*3.)-.5)*.105+(bNoise(st*2.)-.5)*.075;
    gRough=.8;
  }
  float streak=bNoise(vec2(st.x*1.7,v*.08+seed*40.));
  // Negative rows are also used for uninterrupted dressed stone.
  tone*=wallWeather(large,streak,abs(v),height-v,px);
  tone*=1.-.14*(1.-smoothstep(0.,.28,height-v));
  diffuseColor.rgb=wall*tone;

  float fy0=v/floorH,row=floor(fy0),col=floor(u);
  float rows=floor(height/floorH+.02);
  float fx=fract(u),fy=fract(fy0);
  // Window rectangle in metres within one bay.
  vec4 r=vec4(.22*bay,.78*bay,.85,2.25);
  float reveal=.14;
  float mullions=1.;
  bool glassSpandrel=false;
  if (style<.5) {r=vec4(bay*.5-.62,bay*.5+.62,.82,2.3);if (bay>3.4) {r.x=bay*.5-.95;r.y=bay*.5+.95;mullions=2.;}}
  else if (style<1.5) {r=vec4(bay*.14,bay*.86,.86,min(2.65,floorH-.5));mullions=max(1.,floor(bay*.72/1.2+.5));reveal=.18;}
  else if (style<2.5) {r=vec4(-.01,bay+.01,.92,min(2.75,floorH-.55));mullions=max(1.,floor(bay/1.5+.5));reveal=.1;}
  else if (style<3.5) {r=vec4(0.,bay,0.,floorH);mullions=1.;reveal=.0;glassSpandrel=true;}
  else if (style<4.5) {r=vec4(.2,bay-.2,0.,floorH);mullions=max(1.,floor((bay-.4)/1.4+.5));reveal=.28;glassSpandrel=true;}
  else if (style<5.5) {r=vec4(bay*.09,bay*.91,.75,floorH-.45);mullions=max(2.,floor(bay/1.1+.5));reveal=.2;}
  else if (style<6.5) {r=vec4(.16,bay-.16,1.08,floorH-.55);reveal=0.;}
  else if (style<7.5) {r=vec4(bay*.5-.85,bay*.5+.85,.62,2.2);mullions=2.;}
  else if (twin) {float edge=mod(floor(u),2.)>.5?.24:bay-1.1;r=vec4(edge,edge+.86,.72,min(2.42,floorH-.45));mullions=1.;reveal=.16;}
  else if (style>12.5) {float half_=slots?.56:.86;r=vec4(bay*.5-half_,bay*.5+half_,.8,min(2.4,floorH-.42));mullions=half_>.6?2.:1.;reveal=.16;}
  else if (style>11.5) {float n=clamp(floor((bay-.75)/.9+.05),1.,3.),w=n>1.?min(n*.51,bay*.5-.32):.6;r=vec4(bay*.5-w,bay*.5+w,.76,floorH-.56);mullions=n;reveal=.2;}
  else if (style>10.5) {r=vec4(bay*.06,bay*.94,.2,min(2.95,floorH-.45));mullions=max(1.,floor(bay*.88/1.3+.5));reveal=.12;}
  else if (style==10.) {r=vec4(.34,bay-.34,row<.5?.16:1.04,floorH-.62);reveal=0.;}
  else {r=vec4(bay*.5-.95,bay*.5+.95,.03,2.25);mullions=2.;}
  r.w=min(r.w,floorH-.12);
  float valid=step(0.,v)*step(row,rows-.5);
  vec2 pm=vec2(fx*bay,fy*floorH);
  bool ribbon=style>1.5 && style<2.5,homely=style<.5 || style>6.5 && style<10.5 || style>12.5;
  if (style>6.5 && style<7.5) {
    // An inn's windows stand in strips of a second tone from the ground to the eaves, a louvre for the room's own unit under each.
    float strip=bBand(pm.x,bay*.5-1.12,bay*.5+1.12,fw.x)*valid*step(.24,fract(seed*4.9));
    diffuseColor.rgb*=mix(1.,mix(.58,.82,fract(seed*6.7)),strip);
    float grille=bBand(pm.x,r.x,r.y,fw.x)*bBand(pm.y,.1,.5,fw.y)*valid;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.23,.225,.21)*(1.-.45*bStripe(pm.y/.07,.45,.95,fw.y/.07)),grille);
  } else if (style>12.5 && !twin) {
    // Between the windows of a strip a panel of another stuff runs from floor to floor.
    float strip=bBand(pm.x,r.x,r.y,fw.x)*valid;
    vec3 fill=slots?mix(vec3(.10,.11,.12),vec3(.19,.22,.25),fract(seed*6.1)):fract(seed*6.1)<.4?vec3(.42,.40,.35):fract(seed*6.1)<.7?vec3(.13,.14,.145):vec3(.17,.23,.25);
    diffuseColor.rgb=mix(diffuseColor.rgb,fill*(.9+.1*tone),strip);
  } else if (style>11.5 && !twin) {
    // A flat arch of dressed stone over the group, a sill under it.
    float span=bBand(pm.x,r.x-.16,r.y+.16,fw.x)*valid,stone=(arched?0.:bBand(pm.y,r.w,r.w+.27,fw.y))+bBand(pm.y,r.z-.17,r.z,fw.y);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.5,.465,.4)*(.6+.4*tone),clamp(stone*span+(arched && pm.y>r.w-(r.y-r.x)*.5?bBand(bArch(pm,r),0.,.27,px)*valid:0.),0.,1.)*.9);
  } else if (style>.5 && style<2.5 && clad>.5 && fract(seed*2.9)<.62) {
    // A pale course of cast stone at every floor, a second one under the sills where the windows run in bands.
    float belt=bBand(pm.y,0.,.26,fw.y)+(ribbon?bBand(pm.y,r.z-.2,r.z,fw.y):0.);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.5,.47,.41)*(.55+.45*tone),clamp(belt,0.,1.)*valid*.82);
  }
  if (clad>.5 && clad<1.5 && !ribbon && !glassSpandrel && (style<1.5 || twin || style>10.5 && style<11.5)) {
    // Bricks stand on end over the opening, and lie on edge under it.
    float over=bBand(pm.y,r.w,r.w+.21,fw.y)*bBand(pm.x,r.x-.11,r.y+.11,fw.x)*valid;
    diffuseColor.rgb*=1.-over*(.15+.16*(bLine(pm.x/.076,.2,fw.x/.076)-.2));
  }
  if (reveal>.01 && !glassSpandrel && r.z>.15 && valid>.5 && pm.y<r.z+fw.y) {
    // Sill drip edge, contact underneath and runoff at the two ends.
    float below=r.z-pm.y;
    float sill=ribbon?1.:bBand(pm.x,r.x-.065,r.y+.065,fw.x);
    float lip=bBand(below,0.,.058,fw.y),under=bBand(below,.058,.155,fw.y);
    float endDist=min(abs(pm.x-r.x),abs(pm.x-r.y));
    float run=ribbon?0.:(1.-smoothstep(.02,.16+fw.x,endDist))*bBand(below,.10,.76,fw.y)*(.14/max(.14,fw.x));
    diffuseColor.rgb*=1.+sill*(.2*lip-.34*under)-run*.15*streak;
    gAO=1.-.16*sill*under;
  }
  // Pixel filtered coverage of the opening.
  float inside=bBand(pm.x,r.x,r.y,fw.x)*bBand(pm.y,r.z,r.w,fw.y)*valid;
  if (ribbon) inside=bBand(pm.y,r.z,r.w,fw.y)*valid;
  if (arched) inside*=clamp(.5-bArch(pm,r)/px,0.,1.);
  if (glassSpandrel) inside=(style>3.5?bBand(pm.x,r.x,r.y,fw.x):1.)*valid;
  float far=smoothstep(.12,.45,px/min(bay,floorH)*1.6);
  vec3 V=normalize(vWPos-cameraPosition);
  vec3 rd=vec3(dot(V,gT),dot(V,gB),min(dot(V,gN),-.05));
  vec3 sun=sunLocal();
  if (style==9.) {
    // Look through a single corridor instead of projecting a separate room
    // and blinds into every pane. Stop the sightline at the ceiling.
    vec2 slope=rd.xy/(-rd.z);
    vec2 rear=st+slope*(sid*.1);
    float open=bBand(rear.y,.94,floorH-.55,fw.y);
    float farBar=bLine(rear.x/bay,.07/bay,fw.x/bay);
    float post=bLine(u,.07/bay,fw.x/bay);
    float rail=bBand(v+.16*slope.y,1.12,1.19,fw.y);
    float frame=max(post,rail);
    float light=bBand(v+slope.y*.55,floorH-.71,floorH-.62,fw.y)*(1.-frame);
    diffuseColor.rgb=mix(vTone*.64,vec3(.034,.039,.043),frame);
    gRough=mix(.09,.38,frame);
    gF0=mix(.13,.04,frame);
    gEmissive=(1.-frame)*open*(1.-farBar*.83)*vec3(.19,.28,.32)*(1.-.88*uNight)
      +light*vec3(1.,.86,.63)*(.16+.76*uNight)+vec3(.07,.064,.05)*uNight*(1.-frame);
  } else if (style==10.) {
    // Recessed circulation deck. Project a second line of columns behind
    // the outer piers, disappearing under the soffit as the viewer approaches.
    vec2 rear=pm+rd.xy/(-rd.z)*2.6;
    float colBack=bLine(rear.x/bay,.65/bay,fw.x/bay);
    float voidBack=bBand(rear.y,.05,floorH-.8,fw.y)*(1.-colBack*.68);
    float rail=bBand(pm.y,1.,1.08,fw.y)*step(.5,row);
    float opening=inside*(1.-rail);
    diffuseColor.rgb=mix(diffuseColor.rgb,vTone*(.24-.18*voidBack),opening);
    gAO=1.-opening*.48;
    gEmissive=opening*uNight*vec3(.17,.15,.11)*(.2+.8*voidBack);
  } else if (style>5.5 && style<6.5) {
    // Open deck: spandrel walls, dark slots, cars' roofs lost in shade, columns at bay lines.
    float slot=inside;
    float back=.05+.05*bNoise(vec2(st.x*.7,row*3.));
    float slab=bBand(pm.y,0.,.3,fw.y);
    diffuseColor.rgb=mix(diffuseColor.rgb*(1.-slab*.12),vec3(back)*vec3(1.,.98,.94),slot*.93);
    gAO=1.-.35*slot;
    gRough=.92;
    gEmissive=slot*uNight*vec3(.35,.33,.28)*.4;
  } else if (inside>.001) {
    bool home=homely;
    float suite=floor(col/(home?2.:style<1.5?3.:6.));
    float tenant=bHash(vec2(suite+sid,row+53.));
    // The same two-bay room must have the same blinds on both sides of
    // its central mullion. Occupancy still follows the whole suite.
    float roomCol=style>1.5 && style<4.5?floor(col*.5)*2.:col;
    vec2 room=vec2(roomCol+mod(sid,61.)*17.,row+mod(sid,53.)*13.);
    float d=reveal*(1.-smoothstep(.035,.13,px));
    vec2 p=pm+rd.xy/(-rd.z)*d;
    vec2 lo=r.xz,hi=r.yw;
    if (ribbon) {lo.x=-1e3;hi.x=1e3;}
    bool jamb=d>.001 && (p.x<lo.x || p.x>hi.x || (!glassSpandrel && (p.y<lo.y || p.y>hi.y)) || arched && bArch(p,r)>0.);
    float gsun=1.;
    if (reveal>.01 && sun.z>.02) {
      vec2 s=pm+rd.xy/(-rd.z)*d+sun.xy/sun.z*reveal;
      float e=min(s.x-lo.x,hi.x-s.x);
      if (!glassSpandrel) e=min(e,min(s.y-lo.y,hi.y-s.y));
      gsun=mix(clamp(e/max(px,.02)+.5,0.,1.),.75,smoothstep(.09,.26,px));
    }
    if (jamb) {
      if (glassSpandrel) {lo.y=-1e3;hi.y=1e3;}
      shadeReveal(diffuseColor.rgb,pm,p,lo,hi);
    } else {
      p=clamp(p,lo,hi);
      vec2 span=hi-lo;
      if (ribbon) {lo.x=0.;span.x=bay;p.x=clamp(p.x,0.,bay);}
      float mx=(p.x-lo.x)/span.x*mullions;
      float frame=0.;
      float ft=sash?.075:.035;
      if (style>2.5 && style<3.5) {
        frame=max(bLine(u,.07/bay,fw.x/bay),bLine(fy0,.07/floorH,fw.y/floorH));
        frame=max(frame,bBand(pm.y,.94,1.,fw.y));
      } else {
        float e=min(p.y-lo.y,hi.y-p.y);
        if (!ribbon) e=min(e,min(p.x-lo.x,hi.x-p.x));
        if (arched) e=min(e,-bArch(p,r));
        frame=1.-clamp((e-(sash?.08:.055))/max(px,1e-4)+.5,0.,1.);
        float bar=bLine(mx,ft*2.*mullions/span.x,fw.x*mullions/span.x);
        frame=max(frame,ribbon?bar:bar*step(.4,mx)*step(mx,mullions-.4));
        if (style>4.5 && style<5.5) {float my=(p.y-lo.y)/span.y*4.;frame=max(frame,bLine(my,.1,fw.y*4./span.y));}
        if (homely) frame=max(frame,style>7.5?0.:bBand(p.y,lo.y+span.y*.5-.025,lo.y+span.y*.5+.025,fw.y));
        // Sashes meet at the middle; wide posts part one from the next.
        if (sash) frame=max(frame,bBand(p.y,lo.y+span.y*.52,lo.y+span.y*.52+.07,fw.y));
      }
      float spandrel=0.;
      if (glassSpandrel) spandrel=style>3.5?bBand(pm.y,0.,.85,fw.y)+bBand(pm.y,floorH-.35,floorH+1.,fw.y):bBand(pm.y,-1.,.94,fw.y)+0.*pm.x;
      if (style>10.5 && style<11.5) {spandrel=1.-smoothstep(1.02-fw.y,1.02+fw.y,pm.y);frame=max(frame,bBand(pm.y,.98,1.06,fw.y));}
      spandrel=clamp(spandrel,0.,1.);
      float glass=inside*(1.-frame);
      // Room box.
      float roomW=style>1.5 && style<4.5?bay*2.:bay;
      float ux=style>1.5 && style<4.5?fract(u*.5)*2.*bay:pm.x;
      // A curtain wall extends above the suspended ceiling. Start just
      // inside it so upward rays cannot hit the room *behind* the eye.
      vec3 ro=vec3(ux,min(pm.y,floorH-.351),0.),rdir=rd+vec3(1e-5);
      vec3 b0=vec3(0.,0.,-4.3-tenant*2.4),b1=vec3(roomW,floorH-.35,0.);
      vec3 t3=(mix(b0,b1,step(vec3(0.),rdir))-ro)/rdir;
      float th=min(min(t3.x,t3.y),t3.z);
      vec3 hit=ro+rdir*th;
      float fall=exp(hit.z*.28);
      float r1=bHash(room),r2=bHash(room+7.7),r3=bHash(room+3.1);
      vec3 wc=mix(vec3(.6,.56,.48),vec3(.5,.54,.58),r1);
      vec3 inr=wc*.15;
      if (th==t3.y) {
        // Recessed ceiling panels repeat into the room, visible in parallax.
        vec2 cell=abs(fract(hit.xz*vec2(.82,.55))-.5);
        float panel=(1.-smoothstep(.18,.23+px,max(cell.x,cell.y)))*(1.-far);
        inr=rdir.y>0.?vec3(.182+.17*panel):vec3(.10,.095,.09);
      }
      else if (th==t3.z) inr=mix(wc*.14,vec3(.06),step(hit.y,.8+.4*step(.5,bHash(vec2(floor(hit.x*1.3),row)))));
      inr*=.2+.8*fall;
      float blindOn=homely?step(.45,r2):step(.62,r2);
      float drop=blindOn*(homely?mix(.25,1.,r3):mix(.1,.55,r3));
      float wy=(pm.y-lo.y)/max(.1,span.y);
      vec3 cloth=mix(vec3(.6,.58,.53),vec3(.48,.49,.5),r1);
      float blind=smoothstep(1.-drop-fw.y/span.y,1.-drop+fw.y/span.y,wy)*blindOn*(1.-spandrel);
      inr=mix(inr,cloth*(.28+.12*wy),blind);
      inr=mix(inr,vec3(.085),far);
      vec3 glassTint=style>1.5 && style<4.5?mix(vec3(.55,.68,.74),mix(vec3(.6,.66,.66),vec3(.5,.6,.72),step(.6,fract(seed*7.3))),fract(seed*3.7)):vec3(.95,1.,.98);
      vec3 frameCol=twin || fract(seed*3.3)<.55?vec3(.045,.045,.045):vec3(.42,.42,.41);
      if (style<.5 || sash) frameCol=fract(seed*5.1)<(sash?.82:.6)?vec3(.66,.65,.62):vec3(.09,.08,.07);
      vec3 spCol=mix(vec3(.03,.04,.045),vTone*.35,fract(seed*11.)*.6);
      if (style>10.5 && style<11.5) {float k=fract(seed*8.3);spCol=k<.3?vec3(.07,.19,.21):k<.5?vec3(.07,.13,.27):k<.75?vec3(.5,.46,.37):vec3(.2,.21,.21);}
      inr=mix(inr,spCol,spandrel);
      vec3 paneCol=inr*glassTint*(.77+.19*r1);
      diffuseColor.rgb=mix(diffuseColor.rgb,frameCol,inside*frame);
      diffuseColor.rgb=mix(diffuseColor.rgb,paneCol,glass);
      gRough=mix(gRough,.4,inside*frame);
      gRough=mix(gRough,mix(.067+.042*r1,.17,far),glass);
      // Coated glass mirrors more of the sky than clear glass.
      float f0=style>1.5 && style<4.5?mix(.16,.34,fract(seed*9.1)):.085;
      // One plane of coated glass catches the sky, even across suites.
      gF0=mix(.04,f0*(.92+.17*smoothstep(-.15,.7,V.y)),glass);
      gSun=mix(gSun,gsun,inside);
      float lintel=glassSpandrel?0.:1.-smoothstep(.03,.20+reveal,hi.y-p.y);
      float jambEdge=ribbon?0.:1.-smoothstep(.035,.12+reveal,min(p.x-lo.x,hi.x-p.x));
      float recess=1.-step(.01,reveal)*max(.32*lintel,.22*jambEdge);
      gAO=mix(gAO,recess,inside);
      vec2 pane=vec2(floor(mx)+col*7.,row+seed*91.);
      // A slight bow inside the glazing gasket. Reuse the weather fields
      // already sampled on this wall in place of two more texture reads.
      vec2 tilt=(vec2(bHash(pane),bHash(pane+5.))-.5)*.026+(vec2(large,streak)-.5)*.012;
      vec2 bend=vec2(fract(mx),wy)-.5;
      tilt+=bend*(.01+.06*dot(bend,bend));
      gNm=normalize(mix(vec3(0.,0.,1.),vec3(tilt*(1.-far*.6),1.),glass));
      // Give adjacent rooms a suite and a common schedule. A small
      // overnight shift stays in contiguous rooms on a few floors.
      float shift=tenantLight(tenant,home);
      float floorUse=bHash(vec2(row*3.+sid,5.));
      float occupied=home?step(.39,tenant):step(.29,floorUse)*step(.12,tenant);
      float late=home?step(.957,tenant):step(.65,floorUse)*step(.78,tenant);
      float lit=mix(late*.68,occupied,shift)*(home?duskLight(tenant,uNight):uNight)*(1.-spandrel)*mix(.66,1.,r2);
      vec3 lamp=home?mix(vec3(1.,.62,.32),vec3(1.,.85,.62),tenant):mix(vec3(1.,.84,.62),vec3(.88,.94,.92),step(.7,tenant));
      gEmissive=glass*lit*lamp*(.065+.14*fall+inr*.45)*(1.-.45*blind)*recess;
      // A trace of transmitted daylight when the glass reflects dark ground.
      float skyFill=1.-smoothstep(-.18,.16,V.y);
      gEmissive+=glass*(1.-uNight)*(1.-spandrel)*recess*skyFill*vec3(.011,.015,.018)*(.65+.7*r1);
    }
  }
}
`;
export const facadeMaterial=uniforms=>surfaceMaterial('facade',{uniforms,
  vertexPars:'attribute vec4 aFacade;\nvarying vec4 vFac;\nvarying vec2 vUV2;\n',
  vertexMain:'vFac=aFacade;vUV2=uv;\n',pars:PARS,surface:SURFACE});
