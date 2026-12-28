// Every window, door and shopfront is one quad. The fragment follows the view ray
// back to a recessed plane (real reveal, sun shadow of the wall on the glass) and
// into a room box behind it. Interior mapping after jeantimex/tokyo (MIT).
import {surfaceMaterial,SUN_LOCAL,WINDOW_LIGHT,SHOP_LIGHT,REVEAL} from './common.js';
import {LOCAL_SKY} from '../../../render/local-sky.js';
import {PANES,PANE_STREET} from '../../../render/panes.js';

// Directional daylight is shared by sash glass, canted returns and transoms.
export const GLASS_OUTSIDE=/* glsl */`
${LOCAL_SKY}${PANES?PANE_STREET:''}
vec3 glassOutside(vec3 ray,vec2 lateral,float elevation) {
${PANES?`  vec4 street0=paneStreet(ray,elevation);
  vec3 radiance=vec3(.12,.18,.23)*(1.-.98*uNight),farTint=street0.rgb;
  #ifdef ENVMAP_TYPE_CUBE_UV
  radiance=textureCubeUV(envMap,envMapRotation*normalize(vec3(ray.x,mix(max(ray.y,.08),ray.y,street0.a),ray.z)),.10).rgb*envMapIntensity;
  #endif
`:`  vec2 horizon=normalize(ray.xz+lateral+vec2(.00001));
  float mass=bNoise(horizon*12.),leaf=bNoise(horizon*57.);
  float crown=.012+.155*mass+.041*(leaf-.5);
  float y=ray.y+elevation;
  // A broken band at the horizon, then the sky probe's own ground
  // (including snow) under it. Keep some reflected light in low panes.
  float canopy=(1.-smoothstep(crown-.018,crown+.018,y))*smoothstep(-.19,-.035,y);
  vec3 radiance=vec3(.12,.18,.23)*(1.-.98*uNight);
  #ifdef ENVMAP_TYPE_CUBE_UV
  radiance=textureCubeUV(envMap,envMapRotation*ray,.10).rgb*envMapIntensity;
  #endif
  vec3 farTint=mix(vec3(1.),vec3(.27,.32,.32)*(.65+.7*leaf),canopy);
`}  float closePane=1.-smoothstep(27.,63.,distance(cameraPosition,vWPos));
  if (closePane>.001 && localBox.w>0.) {
    vec2 hit=localBlock(vWPos+gN*.6,ray)${PANES?'*vec2(1.,.5)':''};
    vec3 street=radiance*min(farTint,localTint(hit));
    #if NUM_RECT_AREA_LIGHTS > 9
    // The house across the way as it is lit now, not a darker sky (render/bounce-field.js).
    if (streetLit()) {
      streetLight(vec3(0.),-vViewPosition,(viewMatrix*vec4(gN,0.)).xyz);
      street=mix(street,streetAbout.rgb*RECIPROCAL_PI*mix(vec3(1.1),vec3(.34,.46,.24),hit.y),.85*max(hit.x,hit.y));
    }
    #endif
    return mix(radiance*farTint,street,closePane);
  }
  return radiance*farTint;
}
`;

const PARS=/* glsl */`
varying vec2 vUV2;
varying vec4 vOpen;
varying vec2 vCase;
float roomCoverage;vec3 roomDay;
uniform float uTime;
${SUN_LOCAL}
${REVEAL}
${WINDOW_LIGHT}
${SHOP_LIGHT}
${GLASS_OUTSIDE}
// Bars of half width t centred on k equal divisions of [0,1].
float bars(float x,float n,float t,float w) {
  float q=x*n,s=(q-floor(q+.5))/n;
  return step(.5,q)*step(q,n-.5)*bBand(s,-t,t,w);
}
float rim(vec2 p,vec2 a,vec2 b,float t,float px) {
  float e=min(min(p.x-a.x,b.x-p.x),min(p.y-a.y,b.y-p.y));
  return step(0.,e)*(1.-clamp((e-t)/px+.5,0.,1.));
}
// Raised panel: returns bevel normal in xy and edge shade in z.
vec3 raised(vec2 p,vec2 a,vec2 b,float t,float px) {
  vec2 dl=p-a,dh=b-p;
  float e=min(min(dl.x,dl.y),min(dh.x,dh.y));
  if (e<0.) return vec3(0.);
  float k=1.-smoothstep(t*.6,t+px,e),edge=1.-smoothstep(0.,t*.35+px,e);
  vec2 n=e==dl.x?vec2(-1.,0.):e==dh.x?vec2(1.,0.):e==dl.y?vec2(0.,-1.):vec2(0.,1.);
  return vec3(n*k,edge);
}
`;

const SURFACE=/* glsl */`
{
  roomCoverage=0.;roomDay=vec3(0.);
  float w=vOpen.x,h=vOpen.y,depth=vOpen.w;
  float pk=floor(vOpen.z+.5),code=floor(pk/256.),seedI=pk-code*256.,seed=seedI/255.;
  float style=mod(code,32.),muntin=floor(code/32.);
  float closeUp=1.-smoothstep(38.,96.,distance(vWPos,cameraPosition));
  bool windowStyle=style<5.5 || style==17.;
  bool entry=style==6. || style==7. || style==16.;
  vec2 p0=vUV2;
  float px=max(max(fwidth(p0.x),fwidth(p0.y)),1e-4);
  float out0=min(min(p0.x,w-p0.x),min(p0.y,h-p0.y));
  if (vCase.y>0. && out0<0.) {
    // Painted casing or masonry sill.
    float kind=floor(vCase.y*.5),pc=floor(vCase.x+.5);
    vec3 cc=vec3(floor(pc/65536.),floor(mod(pc,65536.)/256.),mod(pc,256.))/255.;
    float underHead=bBand(p0.y,h-.007,h+.014,px);
    float leg=min(abs(p0.x),abs(p0.x-w));
    diffuseColor.rgb=${PANES?'painted(cc*cc)':'cc*cc'}*(.95+.08*bNoise(p0*2.))*(1.-.35*underHead-.23*bBand(leg,0.,.014,px));
    float lip=bBand(p0.y,-.022,0.,px),drip=bBand(p0.y,-.085,-.062,px);
    diffuseColor.rgb*=1.+.12*lip-.25*drip;
    gNm.y=.36*lip-.18*drip;
    if (kind==0. && closeUp>0.) {
      float jamb=max(-p0.x,p0.x-w),width=vCase.y;
      float bead=bBand(jamb,width-.020,width-.013,px)*step(0.,p0.y)*step(p0.y,h);
      diffuseColor.rgb*=1.-.13*bead*closeUp;
    }
    gRough=kind<.5?.58:.92;
  } else {
  vec3 V=normalize(vWPos-cameraPosition);
  vec3 rd=vec3(dot(V,gT),dot(V,gB),dot(V,gN));
  rd.z=min(rd.z,-.04);
  vec3 frameTone=${PANES?'painted(vTone)':'vTone'};
  // Follow the ray into the reveal.
  float near=1.-smoothstep(.02,.12,px);
  float d=(depth+(windowStyle?.035:0.)*closeUp)*near;
  vec2 p=p0+rd.xy/(-rd.z)*d;
  bool jamb=d>1e-4 && (p.x<0. || p.y<0. || p.x>w || p.y>h);
  vec3 sun=sunLocal();
  float glass=0.;
  vec3 tone=frameTone;
  float rough=.5;
  vec2 nrm=vec2(0.),paneIndex=vec2(0.);
  float shade=1.;
  bool deepRoom=false,dark=false;
  if (jamb) {
    gRough=.7;
    if (entry && depth>.3 && vCase.y>0.) {
      // The sides of a recessed door are panelled and painted like its frame, not like its leaf.
      float pc=floor(vCase.x+.5);
      vec3 cc=vec3(floor(pc/65536.),floor(mod(pc,65536.)/256.),mod(pc,256.))/255.;
      diffuseColor.rgb=${PANES?'painted(cc*cc)':'cc*cc'};
    }
    shadeReveal(diffuseColor.rgb,p0,p,vec2(0.),vec2(w,h));
  } else {
    p=clamp(p,vec2(0.),vec2(w,h));
    vec2 q=p/vec2(w,h);
    float f=0.,fr=.045;
    vec2 wq=vec2(px)/vec2(w,h);
    float sashLine=0.;
    if (style<5.5 || style>16.5 && style<17.5) {                               // windows
      f=rim(p,vec2(0.),vec2(w,h),fr,px);
      float mun=0.,mx=2.,my=2.;
      float m2=.014;
      vec2 divisions=vec2(1.);
      if (style<.5) {                                            // double hung
        float mid=bBand(q.y,.5-.022/h,.5+.026/h,wq.y);
        f=max(f,mid);
        sashLine=bBand(q.y,.5-.05/h,.5-.022/h,wq.y)*.5;
        mx=w>.85?3.:2.;my=2.;
        divisions=muntin>.5?vec2(mx,4.):vec2(1.,2.);
        float half2=fract(q.y*2.);
        mun=max(bars(q.x,mx,m2/w,wq.x),1.-clamp((abs(half2-.5)*.5-m2/h)/wq.y+.5,0.,1.));
      } else if (style<1.5) {                                    // mulled pair
        f=max(f,bBand(q.x,.5-.05/w,.5+.05/w,wq.x));
        f=max(f,bBand(q.y,.5-.022/h,.5+.026/h,wq.y));
        sashLine=bBand(q.y,.5-.05/h,.5-.022/h,wq.y)*.5;
        divisions=muntin>.5?vec2(4.):vec2(2.);
        mun=max(bars(q.x,4.,m2/w,wq.x),1.-clamp((abs(fract(q.y*2.)-.5)*.5-m2/h)/wq.y+.5,0.,1.));
      } else if (style<2.5) {                                    // picture with flankers
        float a=.24;
        f=max(f,max(bBand(q.x,a-.045/w,a+.045/w,wq.x),bBand(q.x,1.-a-.045/w,1.-a+.045/w,wq.x)));
        float outer=step(q.x,a)+step(1.-a,q.x);
        f=max(f,outer*bBand(q.y,.5-.022/h,.5+.026/h,wq.y));
        float ax=q.x<a?q.x/a:q.x>1.-a?(q.x-1.+a)/a:(q.x-a)/(1.-2.*a);
        float nx=outer>.5?2.:4.,ow=outer>.5?a:1.-2.*a;
        paneIndex=vec2(q.x<a?0.:q.x>1.-a?8.:3.,0.);
        paneIndex+=floor(vec2(ax,q.y)*(muntin>.5?vec2(nx,4.):vec2(1.,outer>.5?2.:1.)));
        mun=max(bars(ax,nx,m2/(w*ow),wq.x/ow),outer>.5?1.-clamp((abs(fract(q.y*2.)-.5)*.5-m2/h)/wq.y+.5,0.,1.):bars(q.y,4.,m2/h,wq.y));
      } else if (style<3.5) {                                    // slider
        f=max(f,bBand(q.x,.5-.03/w,.5+.03/w,wq.x));
        sashLine=bBand(q.x,.5+.03/w,.5+.055/w,wq.x)*.5;
        divisions=muntin>.5?vec2(4.,2.):vec2(2.,1.);
        mun=max(bars(q.x,4.,m2/w,wq.x),bars(q.y,2.,m2/h,wq.y));
      } else if (style<4.5) {                                    // small fixed
        divisions=vec2(muntin>.5?2.:1.);
        mun=max(bars(q.x,2.,m2/w,wq.x),bars(q.y,2.,m2/h,wq.y));
      } else if (style<5.5) {                                    // patio slider
        f=max(f,rim(p,vec2(0.),vec2(w,h),.075,px));
        f=max(f,bBand(q.x,.5-.05/w,.5+.05/w,wq.x));
        divisions=vec2(2.,1.);
        mun=0.;
        deepRoom=true;
      } else {                                                   // casements
        f=max(f,bBand(q.x,.5-.055/w,.5+.055/w,wq.x));
        divisions=muntin>.5?vec2(4.,3.):vec2(2.,1.);
        mun=max(bars(q.x,4.,m2/w,wq.x),bars(q.y,3.,m2/h,wq.y));
      }
      paneIndex+=floor(q*divisions);
      // The inner sash sits behind its stop. Its bevel and the rubber glazing bead
      // follow the rail, including a narrow shadow below the meeting rail.
      float edgeDist=min(min(p.x,w-p.x),min(p.y,h-p.y));
      float sash=rim(p,vec2(0.),vec2(w,h),fr+.028,px);
      float bead=bBand(edgeDist,fr+.023,fr+.032,px);
      f=mix(f,max(f,sash),closeUp);
      glass=1.-max(f,muntin*mun*.95);
      tone*=1.-closeUp*(.17*bBand(edgeDist,fr-.004,fr+.007,px)+.48*bead);
      nrm.y+=closeUp*.32*bBand(p.y,.5*h-.025,.5*h-.012,px)*step(style,1.);
      shade=1.-sashLine*(1.-smoothstep(.01,.05,px));
      // Frame profile.
      float e=min(min(p.x,w-p.x),min(p.y,h-p.y));
      shade*=1.-.22*bBand(e,fr-.012,fr+.004,px)*(1.-glass);
    } else if (style<7.5 || style>15.5 && style<16.5) {          // entry doors
      vec2 a=vec2(0.),b=vec2(w,h);
      bool sideLight=style>15.5;
      if (sideLight) {
        float lite=min(.565,w*.365);
        float in0=step(w-lite,p.x);
        vec3 tr=vec3(.82);
        float g=in0*(1.-rim(p,vec2(w-lite,.0),vec2(w,h),.06,px))*step(.35,p.y);
        float transomBar=bBand(p.y,h-.32,h-.285,px);
        glass=g*(1.-transomBar);tone=mix(tone,tr,in0);
        float divider=bBand(p.x,w-lite-.032,w-lite+.006,px);
        glass*=1.-divider;
        tone=mix(tone,frameTone*.58,divider*closeUp);
        b.x=w-lite-.04;
      }
      if (p.x<b.x) {
        vec2 dq=(p-a)/(b-a);
        float dw=b.x-a.x;
        vec3 n3=vec3(0.);
        if (style<6.5 || sideLight) {
          // Six panels.
          for (int j=0;j<3;j++) for (int i=0;i<2;i++) {
            float y0=j==0?.12:j==1?.42:.80,y1=j==0?.37:j==1?.76:.93;
            vec2 pa=vec2(a.x+dw*(i==0?.13:.55),h*y0),pb=vec2(a.x+dw*(i==0?.45:.87),h*y1);
            n3+=raised(p,pa,pb,.03,px);
            n3-=raised(p,pa+.035,pb-.035,.014,px)*(.65*closeUp);
            shade*=1.-.16*closeUp*rim(p,pa+.028,pb-.028,.008,px);
          }
        } else {
          vec2 ga=vec2(a.x+dw*.17,h*.46),gb=vec2(b.x-dw*.17,h*.93);
          float g=step(ga.x,p.x)*step(p.x,gb.x)*step(ga.y,p.y)*step(p.y,gb.y);
          float rr=rim(p,ga,gb,.03,px);
          vec2 gq=(p-ga)/(gb-ga);
          if (seed<.5) paneIndex=floor(gq*3.);
          float mb=seed<.5?max(bars(gq.x,3.,.012/(gb.x-ga.x),px/(gb.x-ga.x)),bars(gq.y,3.,.012/(gb.y-ga.y),px/(gb.y-ga.y))):0.;
          glass=max(glass,g*(1.-rr)*(1.-mb));
          n3+=raised(p,vec2(a.x+dw*.15,h*.1),vec2(b.x-dw*.15,h*.38),.035,px);
        }
        // A moulded panel has a field, a recessed groove and a lit bevel.
        tone*=1.-.15*n3.z*closeUp;
        nrm=n3.xy*(.55+.35*closeUp)*near;
        shade*=1.-.28*n3.z*near;
      }
      // Subtle vertical grain in the stiles; horizontal grain on the rails.
      float onRail=1.-step(.065,min(abs(p.y-.79),abs(p.y-1.62)));
      vec2 grain=mix(p,p.yx,onRail)*vec2(170.,2.3);
      tone*=1.+closeUp*(bNoise(grain)-.5)*.065*(1.-smoothstep(.003,.012,px));
      // A glazed storm leaf in front of the painted door.
      // muntin 1: white, a solid panel under the glass or a full light; 2: dark, with the bars of a security door.
      if (muntin>.5 && p0.x<b.x && closeUp>0.) {
        vec2 face=p0;
        bool barred=muntin>1.5;
        float solid=!barred && mod(seedI,3.)<1.?bBand(face.y,0.,.62,px):0.;
        float metal=max(max(rim(face,vec2(0.),vec2(b.x,h),.062,px),solid),
                        bBand(face.y,.86,.93,px)*(mod(seedI,2.)<1.?1.:0.));
        if (barred) metal=max(metal,max(bLine(face.x/.115,.013/.115,px/.115),bBand(abs(face.y-1.02),.13,.147,px))*(1.-smoothstep(.02,.05,px)*.6));
        shade*=1.-.35*rim(face,vec2(.062),vec2(b.x,h)-.062,.03,px)*(1.-solid)*closeUp;
        glass*=1.-metal*closeUp;
        float sheen=.045+.09*pow(1.-clamp(-rd.z,0.,1.),2.);
        tone=mix(tone,vec3(.30,.39,.46),closeUp*sheen*(1.-metal));
        tone=mix(tone,barred?vec3(.03,.028,.026):vec3(.7,.69,.65)*(1.-.12*solid*bBand(face.y,.1,.12,px)),metal*closeUp);
        #ifdef ENVMAP_TYPE_CUBE_UV
        vec3 skyRay=reflect(V,gN);
        gEmissive+=min(textureCubeUV(envMap,envMapRotation*skyRay,.18).rgb,vec3(2.))*envMapIntensity*sheen*closeUp*(1.-metal);
        #endif
        nrm*=1.-metal*closeUp;
      }
      float gap=rim(p,vec2(0.),vec2(w,h),.01,px);
      shade*=1.-.6*gap;
      rough=.42;
    } else if (style<9.5) {                                      // sectional garage door
      // Forms: 0 and 1 short raised panels, 2 long panels, 3 carriage boards, 4 flush with a column of lites.
      float form=muntin;
      if (vCase.y>0.) {
        float pc=floor(vCase.x+.5);
        vec3 cc=vec3(floor(pc/65536.),floor(mod(pc,65536.)/256.),mod(pc,256.))/255.;
        tone=mix(tone,cc*cc,.17*closeUp);
      }
      float rows=4.,y=q.y*rows,row=floor(y),fy=fract(y);
      float cols=form>1.5 && form<2.5?max(1.,floor(w/1.22+.5)):form>2.5 && form<3.5?max(2.,floor(w/1.2+.5)):max(2.,floor(w/.62+.5)),x=q.x*cols,fx=fract(x);
      vec2 cell=vec2(w/cols,h/rows),cp=vec2(fx,fy)*cell;
      float seam=bLine(y,.014/cell.y,px/cell.y);
      bool lites=style>8.5 && row>2.5 && form<3.5 || form>3.5 && p.x>.35 && p.x<.95;
      if (lites) {
        vec2 gl=form>3.5?vec2(p.x-.35,cp.y):cp,gc=form>3.5?vec2(.6,cell.y):cell;
        float g=step(.07,gl.x)*step(gl.x,gc.x-.07)*step(.1,gl.y)*step(gl.y,gc.y-.1);
        float r2=rim(gl,vec2(.07,.1),gc-vec2(.07,.1),.025,px);
        float gasket=rim(gl,vec2(.092,.122),gc-vec2(.092,.122),.013,px);
        float grid=form==3.?bBand(gl.x,gc.x*.5-.012,gc.x*.5+.012,px):0.;
        glass=g*(1.-max(r2,max(gasket,grid)*closeUp));
        tone=mix(tone,vec3(.056,.059,.06),gasket*closeUp);
        shade*=1.-.2*r2*near;
        paneIndex=vec2(floor(x),row);
        dark=true;
      } else if (form>3.5) {
        shade*=1.;
      } else if (form>2.5) {
        float bd=bLine(p.x/.14,.05,px/.14),brace=rim(cp,vec2(0.),cell,.07,px);
        shade*=1.-.3*bd*(1.-brace)*near-.06*brace;
        float leaf=w>3.5?2.:1.;
        float u=fract(q.x*leaf)*w/leaf,side=min(u,w/leaf-u);
        float strap=bBand(side,.065,.43,px)*bBand(fy,.38,.49,px/cell.y)*step(.6,abs(row-1.));
        float pull=bBand(abs(u-.5*w/leaf),.061,.10,px)*bBand(p.y,.79,1.05,px);
        tone=mix(tone,vec3(.026,.024,.022),max(strap,pull)*near);
        shade*=1.-.38*bLine(q.x*leaf*2.,.022*leaf*2./w,px*leaf*2./w);
      } else {
        vec3 n3=raised(cp,vec2(.06,.075),cell-vec2(.06,.075),.032,px);
        nrm=n3.xy*.5*near;
        shade*=1.-.22*n3.z*near;
      }
      shade*=1.-.55*seam*step(.4,y)*step(y,rows-.4);
      shade*=1.-.35*(1.-smoothstep(0.,.05,p.y));
      // Compressible jamb and bottom seal, and the recessed lift grip.
      float jambSeal=bBand(min(p.x,w-p.x),0.,.027,px);
      float bottom=bBand(p.y,0.,.036,px);
      vec2 handle=vec2(p.x-w*.5,p.y-h*.255);
      float grip=bBand(abs(handle.x),0.,.086,px)*bBand(abs(handle.y),0.,.022,px);
      float lowerLip=bBand(abs(handle.x),0.,.077,px)*bBand(handle.y,-.02,-.009,px);
      float gasket=max(max(jambSeal,bottom),grip);
      tone=mix(tone,mix(vec3(.036,.032,.029),vec3(.20),lowerLip),closeUp*gasket);
      rough=.45;
    } else if (style<10.5 || style>17.5) {                       // shopfront and lobby glazing
      float bay=max(1.,floor(w/1.45+.5)),x=q.x*bay;
      paneIndex=vec2(floor(x),step(2.31,p.y)*step(2.75,h));
      float t=.03;
      f=rim(p,vec2(0.),vec2(w,h),.05,px);
      f=max(f,bLine(x,t*2./(w/bay),px/(w/bay))*step(.5,x)*step(x,bay-.5));
      f=max(f,bBand(p.y,.0,.16,px));
      if (h>2.75) f=max(f,bBand(p.y,2.28,2.34,px));
      glass=1.-f;deepRoom=true;rough=.35;
    } else if (style<11.5) {                                     // hollow metal door
      float frame=rim(p,vec2(0.),vec2(w,h),.075,px);
      float edge=rim(p,vec2(.055),vec2(w,h)-.055,.021,px);
      float plate=bBand(p.y,.08,.29,px)*bBand(p.x,.10,w-.10,px);
      float lever=bBand(p.x,w-.36,w-.15,px)*bBand(p.y,.97,1.01,px);
      tone=mix(tone,vec3(.36,.35,.33),max(lever,plate));
      shade*=1.-.33*frame-.55*edge;
      if (seed>.48 && h>1.9) {
        float lite=bBand(abs(p.x-w*.64),0.,.12,px)*bBand(p.y,1.23,1.79,px);
        tone=mix(tone,vec3(.038,.062,.079),lite);
      }
      rough=.45;
    } else if (style<12.5) {                                     // roll-up dock door
      float y=p.y/.076,k=1.-smoothstep(.3,.8,px/.076);
      nrm.y=cos(fract(y)*6.283)*.35*k;
      shade*=1.-.18*k*step(.75,fract(y));
      shade*=1.-.4*rim(p,vec2(0.),vec2(w,h),.03,px);
      if (h>2.6 && w<5. && depth<.5) {
        float edge=min(p.x,w-p.x);
        float channel=max(bBand(edge,0.,.095,px),bBand(p.y,h-.16,h,px));
        float seal=bBand(p.y,0.,.09,px);
        tone=mix(tone,vec3(.046,.05,.055),max(channel,seal));
        float panel=bLine(p.y/.46,.045,px/.46);
        shade*=1.-.35*panel;
        if (seed>.38) {
          float lite=bBand(abs(p.x-w*.5),.24,w*.38,px)*bBand(p.y,1.44,1.78,px);
          tone=mix(tone,vec3(.036,.06,.078),lite);
        }
      }
      // Some grade-level service bays have a folding security grille
      // stacked against the jamb. The vehicle opening remains clear.
      if (h>2.6 && w>2.8 && seed>.57 && closeUp>0.) {
        float edge=min(p.x,w-p.x);
        float gate=bBand(edge,.045,.24,px)*bBand(p.y,.04,h-.14,px);
        float links=max(bLine((p.y+edge*2.)/.34,.095,px*5.),bLine((p.y-edge*2.)/.34,.095,px*5.));
        tone=mix(tone,mix(vec3(.036),vec3(.36,.34,.30),links),gate*closeUp);
      }
      rough=.5;
    } else if (style<13.5) {                                     // punched commercial window
      float n=max(1.,floor(w/1.3+.5));
      paneIndex=vec2(floor(q.x*n),step(.28,q.y)*step(1.5,h));
      f=rim(p,vec2(0.),vec2(w,h),.05,px);
      f=max(f,bars(q.x,n,.025/w,wq.x));
      if (h>1.5) f=max(f,bBand(p.y,h*.28-.022,h*.28+.022,px));
      glass=1.-f;rough=.4;
    } else if (style<14.5) {                                     // glazed double entrance
      f=rim(p,vec2(0.),vec2(w,h),.07,px);
      bool pair=w>1.55;
      float centre=abs(p.x-w*.5);
      if (pair) f=max(f,bBand(centre,0.,.055,px));
      if (w>2.55) f=max(f,bBand(centre,1.02,1.11,px));
      float dh=min(h-.1,2.25);
      paneIndex=vec2(pair?step(.5,q.x):0.,step(dh,p.y));
      f=max(f,bBand(p.y,dh,dh+.07,px));
      f=max(f,bBand(p.y,0.,.2,px));
      float pull=bBand(p.y,.79,1.38,px)*(pair?bBand(centre,.10,.145,px):bBand(p.x,w-.20,w-.15,px));
      tone=mix(tone,vec3(.68,.66,.61),pull);
      f=max(f,pull);
      glass=1.-f;deepRoom=true;rough=.35;
    } else {                                                     // louvers
      float y=p.y/.048,k=1.-smoothstep(.3,.8,px/.048);
      float fl=fract(y);
      float r2=rim(p,vec2(0.),vec2(w,h),.045,px);
      nrm.y=mix(.5,0.,r2)*k;
      shade*=1.-(1.-r2)*mix(.2,step(.6,fl)*.55,k);
      rough=.6;
    }
    // Reveal shadow of the wall on what lies behind it.
    if (depth>.015 && sun.z>.02) {
      vec2 s=p+sun.xy/sun.z*depth;
      float e=min(min(s.x,w-s.x),min(s.y,h-s.y));
      gSun=mix(clamp(e/max(px,.012)+.5,0.,1.),1.-.35*clamp(depth*2.5,0.,.5),1.-near);
    }
    float edge=min(min(p.x,w-p.x),h-p.y);
    gAO=1.-.35*(1.-smoothstep(0.,depth*1.6+.02,edge));
    diffuseColor.rgb=tone*shade;
    gRough=rough;
    gNm=normalize(vec3(nrm,1.));
    if (glass>.001) {
      // Room behind.
      // One room per pane, however wide: its corner names it, the same from everywhere.
      vec3 cq=vWPos-gT*vUV2.x-gB*vUV2.y;cq.xz=cq.xz*uAnchor.xy+uAnchor.zw;
      vec3 corner=floor(cq*2.+.5);
      float id=seedI+mod(corner.x*7.+corner.z*13.+corner.y*5.,977.);
      if (windowStyle || entry || dark) id=seedI+style*83.;
      bool pickup=style==13. && vCase.y<0.;
      bool shop=style==10. || style==14. || style==18. || pickup;
      bool suite=shop && vCase.y<0.;
      float floorY=suite?-max(0.,vCase.x):shop || entry || style>4.5 && style<5.5?0.:-.85;
      float roomH=max(suite?3.15:2.5,h+.6-floorY);
      float packedUnit=suite?floor(-.5-vCase.y):seedI;
      float layoutId=floor(packedUnit/512.),unit=packedUnit-512.*layoutId;
      bool reception=layoutId==1.;
      float trade=shopTrade(unit);
      bool cafe=suite && unit>=256.;
      bool stocked=layoutId==2. || (layoutId==0. && !cafe && trade<.24);
      // One back wall and shade drop across the door, sidelights and
      // transom. Keep the pane-specific id for bow and reflected light.
      float roomId=suite?unit:id;
      float r1=bHash(vec2(roomId,3.1)),r2b=bHash(vec2(roomId,7.7)),r3=bHash(vec2(id,13.3));
      vec3 lo=vec3(-.9-r1,floorY,-(shop?4.25+2.6*r1:3.6+2.*r3)),hi=vec3(w+.9+r2b,floorY+roomH,0.);
      bool deep=px<.07;
      vec3 ro=vec3(p,0.),rdir=rd+vec3(1e-5);
      vec3 t3=(mix(lo,hi,step(vec3(0.),rdir))-ro)/rdir;
      float th=min(min(t3.x,t3.y),t3.z);
      vec3 hit=ro+rdir*th;
      float fall=exp(hit.z*(shop?.12:.36));
      vec3 wallCol=mix(vec3(.62,.58,.5),vec3(.5,.55,.58),r2b);
      vec3 room=wallCol*.16;
      bool commercial=!(windowStyle || entry || dark);
      if (!deep && commercial) fall=.6;
      else if (th==t3.y) room=rdir.y>0.?vec3(.2):mix(vec3(.16,.11,.07),vec3(.13,.125,.12),r1);
      else if (th==t3.z) {
        // A dark suggestion of furniture against the back wall.
        float band=step(hit.y-floorY,.85+.5*step(.5,bHash(vec2(floor(hit.x*1.1),id))));
        room=mix(wallCol*.14,vec3(.07,.06,.055)*(.6+bHash(vec2(floor(hit.x*1.7),id+3.))),band);
        if (style==10. && stocked) {
          float shelf=step(.3,fract((hit.y-floorY)*2.3))*step(hit.y-floorY,1.9)*(1.-smoothstep(.02,.09,px));
          vec2 it=vec2(floor(hit.x*5.1),floor((hit.y-floorY)*2.3));
          room=mix(room,vec3(.06)+.1*bHash(it)+.04*vec3(bHash(it+5.),bHash(it+7.),bHash(it+9.)),shelf*.75);
        }
      }
      room*=.18+.82*fall;
      if (commercial) {
        float distant=smoothstep(.042,.07,px);
        room=mix(room,vec3(.047)+.018*r2b,distant);
        fall=mix(fall,.6,distant);
      }
      if (shop && deep && h>1.25) {
        // Recessed wall, mid-room fixture and display at different depths.
        // Clip each card where the ray meets a side wall or the floor first.
        float aa=max(.006,px*1.7),detail=1.-smoothstep(.041,.07,px);
        vec3 decor=room;
        vec2 slope=rd.xy/(-rd.z);
        if (th==t3.y && rdir.y>0.) {
          float strip=bStripe(-hit.z*.48,.26,.42,aa)*bBand(hit.x,-.25,w+.25,aa);
          decor+=vec3(.9,.79,.59)*strip;
        } else if (th==t3.y && style==14.) {
          decor*=1.-.66*bBand(hit.z,-2.,-.12,aa)*bBand(hit.x,.08,w-.08,aa);
        } else if (th!=t3.y) {
          float along=th==t3.z?hit.x:-hit.z;
          float panel=bStripe(along*.51+.7*r2b,.06,.85,aa)*bBand(hit.y-floorY,1.18,2.41,aa);
          float wash=.36+.64*smoothstep(.95,2.5,hit.y-floorY);
          decor+=panel*mix(vec3(.16,.19,.19),vec3(.31,.18,.09),trade)*wash*(.45+.55*fall)+.022;
        }
        float depthDesk=style==14.?3.25:1.55+1.6*trade;
        if (style==18. || reception || (style==14. && !suite)) {
          // A recessed timber feature wall and a suspended light over the
          // reception desk. Stop both at the first room boundary.
          float depth=3.85;
          vec2 wall=p+slope*depth-vec2(0.,floorY);
          float visible=smoothstep(depth,depth+.15,-hit.z);
          float panel=bBand(wall.x,-.45,w+.45,aa)*bBand(wall.y,.13,2.87,aa);
          float slats=bStripe(wall.x*7.5,.13,.93,aa*7.5);
          vec3 oak=mix(vec3(.041,.022,.014),vec3(.19,.102,.052),slats);
          float wash=bBand(wall.y,2.63,2.72,aa);
          decor=mix(decor,oak*(.61+.64*smoothstep(1.4,2.62,wall.y))+vec3(.74,.61,.42)*wash,panel*visible);
          float span=depthDesk-.25;
          vec2 bar=p+slope*span-vec2(0.,floorY);
          float light=bBand(bar.x,.15,w-.15,aa)*bBand(bar.y,2.27,2.34,aa);
          decor+=vec3(1.,.88,.73)*light*smoothstep(span,span+.16,-hit.z);
        }
        vec2 desk=p+slope*depthDesk-vec2(0.,floorY);
        float mask=smoothstep(depthDesk,depthDesk+.10,-hit.z);
        if (pickup) {
          // Through the sliding sash, shelves against a lit kitchen wall,
          // a stainless pass and a small terminal behind the counter.
          float row=bBand(desk.y,1.09,2.13,aa);
          float pile=bHash(vec2(floor(desk.x*4.),id));
          float stack=bStripe(desk.x*4.,.09,.87,aa*4.)*bBand(desk.y,1.23,1.31+.37*pile,aa);
          float hood=bBand(desk.y,1.86,2.13,aa);
          vec3 steel=mix(vec3(.068,.068,.059),vec3(.28,.29,.27),hood);
          steel+=vec3(.27,.25,.22)*bBand(desk.y,1.17,1.23,aa);
          decor=mix(decor,mix(steel,vec3(.39,.33,.23),stack),row*mask);
          decor+=vec3(.73,.64,.48)*mask*bBand(desk.y,1.81,1.86,aa);
          vec2 till=p+slope*.48;
          float registerMask=bBand(till.x,.09,.54,aa)*bBand(till.y,.0,.39,aa);
          decor=mix(decor,vec3(.012,.021,.026),registerMask*smoothstep(.48,.55,-hit.z));
        } else if (style!=10. || cafe) {
          float left=r1<.5?-.7:.39*w,right=r1<.5?.61*w:w+.7;
          // Keep the entry aisle clear. The service counter starts to
          // one side, beyond the mat, even on a narrow single door.
          if (style==14.) {
            if (r1<.5) right=max(.0,w*.5-.65);
            else left=min(w,w*.5+.65);
          }
          float span=mask*bBand(desk.x,left,right,aa);
          float counter=bBand(desk.y,0.,1.03,aa);
          float screen=bBand(desk.x,.5*(left+right)-.22,.5*(left+right)+.22,aa)*bBand(desk.y,1.03,1.36,aa);
          decor=mix(decor,vec3(.106,.056,.032),span*counter);
          decor=mix(decor,vec3(.018,.025,.028),span*screen);
          decor+=vec3(.32,.28,.21)*span*bBand(desk.y,.955,1.03,aa);
          decor+=vec3(.13,.072,.032)*span*bStripe(desk.x*6.,.13,.88,aa*6.)*bBand(desk.y,.18,.89,aa);
          if (cafe && style==14.) {
            // Backlit menu panels high on the rear wall, behind the till.
            vec2 menu=p+slope*4.45-vec2(0.,floorY);
            float board=bBand(menu.y,1.76,2.46,aa)*bStripe(menu.x,.025,.975,aa)*smoothstep(4.45,4.6,-hit.z);
            float row=bStripe(menu.y*10.,.23,.48,aa*10.)*bStripe(menu.x,.12,.76,aa);
            vec3 strip=mix(vec3(.8,.31,.09),vec3(.09,.48,.45),trade);
            decor=mix(decor,vec3(.025)+row*.34+strip*bBand(menu.y,2.32,2.46,aa),board);
          } else if (cafe) {
            float x=abs(fract(desk.x*.6+trade*.7)-.5);
            float shade=bBand(x,0.,.16-(desk.y-2.)*.31,aa)*bBand(desk.y,2.03,2.24,aa);
            float wire=bBand(x,0.,.009,aa)*bBand(desk.y,2.24,3.35,aa);
            decor=mix(decor,vec3(.024,.019,.014),mask*max(shade,wire));
            decor+=vec3(1.1,.69,.3)*mask*bBand(x,0.,.145,aa)*bBand(desk.y,1.99,2.05,aa);
            // Booth backs at the glass, with a lower table between them.
            // A second depth plane lets them move past the counter as the
            // viewer walks. The entrance and high transoms stay clear.
            if (style==10. && floorY<-.5) {
              vec2 seat=p+slope*.79-vec2(0.,floorY);
              float dx=abs(fract(seat.x*.48+trade)-.5);
              float back=bBand(dx,.38,.5,aa)*bBand(seat.y,.16,1.14,aa);
              float table=bBand(dx,0.,.28,aa)*bBand(seat.y,.7,.81,aa);
              float trim=bBand(seat.y,1.06,1.12,aa);
              vec3 booth=mix(vec3(.09,.034,.016),vec3(.22,.14,.084),max(table,trim));
              decor=mix(decor,booth,max(back,table)*smoothstep(.79,.89,-hit.z));
            }
          }
        } else if (!stocked && layoutId==0. && trade<.58) {
          // A quiet street-facing suite. Frost the lower glass and
          // leave its upper light open to the full depth of the room.
          float frosting=bBand(p.y-floorY,.28,1.23,aa);
          float reveal=bBand(p.y-floorY,1.29,1.34,aa);
          decor=mix(decor,vec3(.23,.25,.245),.67*frosting+.46*reveal);
        } else if (!stocked) {
          // An open display with staggered plinths. One layout per suite.
          float x=abs(fract(desk.x*.66+trade)-.5);
          float high=step(.5,fract(desk.x*.33+trade*.5));
          float top=.48+.29*high;
          float stand=bBand(x,0.,.245,aa)*bBand(desk.y,0.,top,aa);
          float vase=bBand(x,0.,.09+.025*high,aa)*bBand(desk.y,top,top+.41,aa);
          decor=mix(decor,mix(vec3(.28,.24,.20),vec3(.055,.092,.093),vase),mask*max(stand,vase));
        } else {
          float cell=desk.x*.82+r1;
          float shelf=mask*bStripe(cell,.05,.97,aa)*bBand(desk.y,.12,1.74,aa);
          float tint=bHash(floor(vec2(desk.x*4.,desk.y*2.52))+id);
          float goods=bStripe(desk.y*2.52,.08,.49+.43*tint,aa*2.52)*bStripe(desk.x*4.,.09,.97,aa*4.);
          vec3 stock=mix(vec3(.036,.11,.135),vec3(.39,.143,.044),tint);
          stock+=vec3(.21,.19,.14)*bStripe(desk.y*2.52,.22,.38,aa*2.52);
          decor=mix(decor,vec3(.019)+goods*stock,shelf);
          decor+=vec3(.32,.27,.18)*shelf*bStripe(desk.y*2.52,.01,.09,aa*2.52);
          vec2 stand=p+slope*.66-vec2(0.,floorY);
          float base=bBand(stand.x,.14*w,.52*w,aa)*bBand(stand.y,0.,.64,aa);
          float item=bBand(stand.x,.22*w,.39*w,aa)*bBand(stand.y,.64,.95+.43*r1,aa);
          decor=mix(decor,mix(vec3(.25,.22,.18),vec3(.038,.04,.041),item),max(base,item)*smoothstep(.66,.79,-hit.z));
        }
        room=mix(room,decor,detail);
      }
      if (entry) {
        // See the edge of the hall opening through the lite. A jamb behind the
        // glass moves against the sash when the viewer crosses the doorstep.
        float inset=1.2+.6*r2b;
        vec2 hall=p+rd.xy/max(.04,-rd.z)*inset;
        vec2 jamb=vec2(abs(hall.x-(w*.54+.14*(r3-.5)))-.39,hall.y-2.03);
        float edge=max(jamb.x,jamb.y),aa=max(px,.009);
        float outside=smoothstep(-aa,aa,edge),casing=1.-smoothstep(.025-aa,.047+aa,abs(edge));
        vec3 foyer=mix(room*.40,vec3(.065,.054,.041),outside);
        room=mix(room,mix(foyer,vec3(.105,.080,.055),casing),smoothstep(.0,.3,th*(-rd.z)-inset));
      }
      if (dark) room=vec3(.012);
      // Blinds and curtains hang just inside.
      vec2 c=p+rd.xy/(-rd.z)*.07*near;
      float cover=0.;
      vec3 cloth=mix(vec3(.62,.6,.55),vec3(.52,.5,.46),r3);
      if (style==18. && r1<.4) {
        float above=c.y-floorY;
        cover=smoothstep(-px,px,above-(suite?1.61+.85*r2b:h*(.56+.31*r2b)))*.75;
        cloth*=.77+.18*bStripe(above/.06,.12,.84,px/.06);
      } else if (reception && style==18. && r1>.66) {
        // Etched privacy film with one clear reveal above the kick plate.
        cover=bBand(c.y-floorY,.44,1.32,px)*.68;
      }
      bool living=windowStyle && !shop && !dark;
      if (living) {
        // One household buys one kind of blind for most of its windows, and leaves each
        // at its own height. Neighbours differ, so a wall of windows shows who lives where.
        float home=bHash(floor((corner.xz+.25)/18.)+floor((corner.y+.25)/6.)*17.);
        float kind=mix(home,r3,step(.72,r1)),hue=fract(home*37.3),fine=1.-smoothstep(.01,.05,px);
        vec3 pale=mix(vec3(.80,.79,.75),vec3(.71,.65,.53),step(.62,hue));
        if (style<5.5 && style>4.5 && kind<.44) {                // upright slats on a patio door
          float gone=step(.55,r2b)*(.35+.5*r3);
          cover=smoothstep(-px,px,c.x-w*gone)*(.42+.58*bStripe(c.x/.089,.08,.86,px/.089));
          cloth=pale;
        } else if (kind<.36) {                                   // slatted blinds, most of them right down
          float drop=r2b<.52?1.:.22+.7*fract(r2b*9.7),open=step(.6,fract(r2b*23.1));
          float slat=bStripe(c.y/.045,.10,mix(.93,.56,open),px/.045);
          cover=smoothstep(-px,px,c.y-h*(1.-drop))*(.2+.8*slat);
          cloth=mix(pale,vec3(.27,.155,.085),step(.9,hue));      // some are stained wood
        } else if (kind<.54) {                                   // a plain shade on a roller
          float lip=c.y-h*(.72-.72*fract(r2b*5.3)*step(.4,r2b));
          cover=smoothstep(-px,px,lip);
          cloth=pale*(1.-.25*(1.-smoothstep(.02,.03+px,lip)));
        } else if (kind<.86) {                                   // curtains: drawn back, drawn, or a sheer across the pane
          float side=kind>.79?.51:.14+.17*r2b+.02*sin(c.y*2.6);
          float fromEdge=min(c.x,w-c.x)/w,fold=sin(c.x*41.+sin(c.y*1.7)*.8)*fine;
          cover=1.-smoothstep(side-px/w,side+px/w,fromEdge);
          cloth=hue<.5?pale:hue<.66?vec3(.40,.44,.50):hue<.80?vec3(.47,.36,.25):hue<.95?vec3(.21,.24,.31):vec3(.36,.14,.11);
          float sheer=(1.-cover)*step(.66,fract(home*11.9))*(.46+.10*fold);
          cloth=mix(vec3(.80,.80,.78),cloth,cover)*(.84+.16*fold);
          cover=max(cover,sheer);
        }
        // A plant or a row of things on the sill, against the dark of the room.
        float sill=fract(r2b*61.7);
        if (sill<.13 && fine>0. && cover<.9) {
          float along=(c.x/w-.5-.3*(r3-.5))/(.13+.14*r1),lobe=sin(c.x*31.+r3*9.)*.5+sin(c.x*67.)*.3;
          float top=(.17+.20*r1)*(1.-along*along)+.05*lobe,leaf=bBand(c.y,0.,max(top,.0),max(px,.008))*step(abs(along),1.);
          room=mix(room,mix(vec3(.035,.075,.022),vec3(.16,.085,.05),step(c.y,.10))*(.7+.5*bHash(floor(c*36.))),leaf*fine*(1.-cover));
        }
      }
      // One reflected probe sample. Only the frame receives the exterior
      // diffuse light, so a sunlit wall cannot bleach out its shop displays.
      roomCoverage=glass;
      if (glass>.999) gRough=.8;
      vec2 tilt=vec2(bHash(paneIndex+id),bHash(paneIndex+id+37.))-.5;
      vec2 bow=deep?vec2(bNoise(p*1.2+id),bNoise(p*.9+id+31.))-.5:vec2(0.);
      vec2 slopeGlass=tilt*${PANES?'.02+bow*.035':'.023+bow*.02'}*(1.-smoothstep(.03,.07,px));
      vec3 paneNormal=normalize(gN+gT*slopeGlass.x+gB*slopeGlass.y);
      float fresnel=(shop?.115:${PANES?'.13':'.085'})+.84*pow(1.-clamp(-dot(V,paneNormal),0.,1.),5.);
      vec3 radiance=glassOutside(reflect(V,paneNormal),gT.xz*(p.x-w*.5)/18.,(p.y-h*.50)/18.);
      vec3 inside;
      if (!commercial) {
        vec3 daylight=${PANES?'room*.3+vec3(.003,.0035,.0035)':'room*.58+vec3(.009,.013,.016)*(.65+.7*r2b)'};
        roomDay=mix(daylight,cloth*.30,cover)*(1.-.98*uNight);inside=vec3(0.);
        float shift=tenantLight(r3,true);
        float occupied=dark ? 1.-step(1.,mod(seedI,8.)) : mix(step(.95,r2b),step(.48,r2b),shift);
        vec3 warmth=mix(vec3(1.,.54,.26),vec3(1.,.82,.57),r2b);
        vec3 evening=warmth*mix(.045+fall*.14+room*.56,cloth*.38,cover);
        if (living) {
          // Some rooms have only a television on, some a lamp with its shade by the wall.
          float mood=fract(r2b*43.7);
          if (mood<.15) evening=vec3(.42,.56,.88)*mix(.03+fall*.10+room*.3,cloth*.17,cover)
            *(.82+.18*sin(uTime*.7+r3*40.)*sin(uTime*.31+r1*20.));
          else if (mood>.5) {
            float span=1.1+1.6*r1;
            vec2 at=p+rd.xy/max(.05,-rd.z)*span-vec2(w*(.2+.6*r3),floorY+1.32);
            float shade2=bBand(abs(at.x),0.,.19-.22*at.y,max(px,.01))*bBand(at.y,-.13,.15,max(px,.01));
            evening*=.62;
            evening+=warmth*(shade2*.95+.13*exp(-dot(at,at)*2.4))*mix(1.,.3,cover)*smoothstep(span-.1,span+.1,th*(-rd.z)+.2);
          }
        }
        inside+=occupied*duskLight(r3,uNight)*evening*(dark?.48:1.);
      } else {
        vec3 behind=mix(room,cloth*.42,cover);
        // Lobbies keep security light. Shop doors and displays dim together,
        // with a later close for dining and a low overnight display light.
        float shift=tenantLight(shop?trade:r3,shop);
        float lit=shop?shopLight(unit,trade):mix(step(.92,r1),step(.62,r1),shift);
        if (!suite && (style==18. || style==14.)) lit=mix(.38,.93,shift);
        vec3 lamp=mix(vec3(1.,.67,.38),vec3(1.,.92,.82),shop?trade:r2b);
        vec3 glow=lamp*(.023+.94*min(behind,vec3(.79))+.045*fall);
        // By day a room is far darker than the street before it: what a passer-by sees in the glass is the street.
        inside=lit*uNight*glow;roomDay=(.014+behind*(shop?.24:.17))*(1.-uNight);
        // A shop keeps its own lamps on by day.
        if (shop) {inside+=roomDay*.45;roomDay*=.55;}
      }
      float seal=1.-smoothstep(.045,.125+px,min(edge,p.y));
      float recess=(.42+.58*gAO)*(1.-.22*seal)*shade;
      gEmissive+=glass*recess*mix(inside,radiance,fresnel);
      roomDay*=glass*recess*(1.-fresnel);
    }
  }
  }
}
`;
export const openingMaterial=uniforms=>surfaceMaterial('opening',{uniforms,
  options:{polygonOffset:true,polygonOffsetFactor:0,polygonOffsetUnits:-5},
  vertexPars:'attribute vec4 aOpen;\nattribute vec2 aCase;\nvarying vec4 vOpen;\nvarying vec2 vCase;\nvarying vec2 vUV2;\n',
  vertexMain:'vOpen=aOpen;vCase=aCase;vUV2=uv;\n',pars:PARS,surface:SURFACE,
  // What hangs behind a pane is as bright as the light that falls on the pane: next to white in the sun, near black on the shaded side.
  afterLights:`float sashCoverage=1.-roomCoverage;
if (roomCoverage>0.) totalEmissiveRadiance+=roomDay*min(2.2,2.*dot(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse,vec3(1.))/max(dot(diffuseColor.rgb,vec3(1.)),.06));
reflectedLight.directDiffuse*=sashCoverage;reflectedLight.directSpecular*=sashCoverage;
reflectedLight.indirectDiffuse*=sashCoverage;reflectedLight.indirectSpecular*=sashCoverage;`});
