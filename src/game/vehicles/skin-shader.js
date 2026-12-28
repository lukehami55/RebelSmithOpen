// GLSL that reads a vehicle's painted skin (skin.js): shut lines, trim, lamps, and windows one can look into. The
// cabin behind the glass is worked out per pixel from a few boxes, so the glass is solid from every side and the
// world never shows through the far shell; what leaves by a far window shows that side's sky.
/** What stands about a car, as its panes and its lacquer mirror it. Wants vDist (metres to the eye), vAt (the point in the car's own axes, up from the road), vFacing
 *  (car to world), uCabinA.x (half its width) and local-sky.js's uniforms. Traffic and the player's own car (player-car.js) read the same street. */
export const STREET_MIRROR=/* glsl */`uniform sampler2D localHeights;uniform vec4 localBox; // what stands about the eye, as heights on a grid (render/local-sky.js)
vec2 skyline=vec2(-1.); // how high it stands that way (rise over run), and whether that is leaves; below nought: not known, aroundOf makes it up
/** The real street that way: three looks at the grid, near, middling and far. */
vec2 skylineOf(vec3 p,vec3 w) {
  vec2 uv=(p.xz-localBox.xz)*localBox.w,edge=abs(uv-.5);
  if (localBox.w==0. || vDist>48. || max(edge.x,edge.y)>.36) return vec2(-1.);
  vec2 on=w.xz/max(.05,length(w.xz)),top=vec2(.05,.6);float run=5.;
  for (int i=0;i<3;i++) {
    vec4 t=textureLod(localHeights,uv+on*(run*localBox.w),1.+float(i)*1.1);
    float rise=(t.r*255./max(.002,t.a)+localBox.y-p.y)/run*smoothstep(.12,.6,t.a);
    if (rise>top.x) top=vec2(rise,t.b/max(.002,t.a));
    run*=2.1;
  }
  return top;
}
/** What stands about a car, seen from it: sky over a line of trees and roofs, the lit street below the eye. slide: moves it on as the car drives. */
vec3 aroundOf(vec3 w,vec3 sky,vec3 lit,float slide) {
  float a=atan(w.x,w.z)+slide,cell=a*3.1,k=floor(cell),h1=fract(sin(k*12.99)*437.58),h2=fract(sin(k*39.35)*217.41);
  // A pane far off shows one spot of it: a house now and a tree the next moment would flicker as the car drives. From there it is the mean of both.
  float near=1.-smoothstep(16.,48.,vDist);h1=mix(.5,h1,near);
  float crown=.13+near*(.05*sin(a*5.+1.3)+.028*sin(a*13.)+.016*sin(a*31.+.7)),roof=.07+.12*h1,house=mix(.5,step(.45,h2),near);
  if (skyline.x>=0.) {
    // Where the street is known its own roofs and crowns stand here, with the made-up twigs and gables on their edge.
    float up=skyline.x/sqrt(1.+skyline.x*skyline.x),real=1.-smoothstep(34.,48.,vDist);house=mix(house,1.-smoothstep(.3,.7,skyline.y),real);
    crown=mix(crown,up*(1.+.16*sin(a*13.)+.09*sin(a*31.+.7)),real);roof=mix(roof,up,real);
  }
  float line=mix(crown,roof,house),soft=mix(.03,.008,house);
  vec3 stand=lit*mix(vec3(.034,.043,.025)*(.8+.3*near*sin(a*47.+w.y*60.)),mix(vec3(.13,.085,.066),vec3(.25,.24,.215),h1)*(.85+near*(.4*step(.5,fract(cell*2.7))*step(fract(w.y*17.),.5)-.1)),house);
  {
    float fine=near*(1.-smoothstep(9.,34.,vDist)*.6),up=w.y/max(.2,sqrt(1.-w.y*w.y)),wide=smoothstep(.30,.36,abs(fract(a*4.3)-.5)),high=smoothstep(.24,.30,abs(fract(up*6.5+.2)-.5));
    vec3 panes=mix(lit*.022,sky*.34,step(.62,fract(sin(floor(a*4.3)*12.7+floor(up*6.5+.2)*37.1)*91.7)))*.8;
    float clump=.5+.5*sin(a*17.+3.*sin(up*9.+a*5.))*sin(up*23.+2.6*sin(a*11.));
    stand=mix(stand,mix(stand*(.45+1.5*clump*clump),mix(panes,stand,max(wide,high)),house),fine);
  }
  vec3 floor_=lit*mix(.5,1.,smoothstep(-.12,-.45,w.y))*(1.-.45*near*smoothstep(.1,.5,sin(a*9.+2.*sin(w.y*21.))))*mix(vec3(.1,.102,.098),vec3(.15,.15,.145),smoothstep(-.02,-.4,w.y)); // asphalt; towards the horizon it is what stands and parks there
  // Sky shows through the tops of the trees, in flecks.
  float fleck=near*(1.-house)*smoothstep(.55,.75,.5+.5*sin(a*61.+4.*sin(w.y*37.))*sin(w.y*83.+3.*sin(a*29.)))*smoothstep(line*.4,line*.95,w.y);
  return mix(mix(floor_,stand,smoothstep(-.03,.0,w.y)),sky,max(fleck,smoothstep(line-soft,line+soft,w.y)));
}
/** How much metal is in a paint: silver and the greys are full of flake, most colours have some, plain white and black hardly any. */
float flakeOf(vec3 c) {
  float hi=max(c.r,max(c.g,c.b)),lo=min(c.r,min(c.g,c.b));
  // The painted shells of parked cars far off have one mixture for all (parked-shell.js): by then they are alike.
  return mix(mix(.24,mix(.10,.62,smoothstep(.012,.05,hi)*(1.-smoothstep(.6,.72,lo))),1.-smoothstep(.12,.4,(hi-lo)/max(hi,.02))),.2,smoothstep(60.,105.,vDist));
}
/** What a painted panel mirrors: the street about the car as aroundOf has it, the car's own shadow lying on the ground beside it. soft: 0 the lacquer, 1 the paint under it. */
vec3 mirrorOf(vec3 to,vec3 sky,vec3 dome,vec3 sunny,vec3 sun,float slide,float soft) {
  float shade=0.;
  if (to.y<-.01 && sun.y>.02) { // where the look meets the ground, and whether the car stands between that and the sun
    vec3 l=to*vFacing,s=sun*vFacing;float t=min(9.,max(.05,vAt.y+.02)/-to.y),reach=uCabinA.x*1.12;vec2 g=vAt.xz+l.xz*t,h=s.xz/max(.12,s.y);
    float side=sign(h.x)*g.x,back=clamp((-reach-side)/max(.05,abs(h.x)),0.,3.);
    shade=(side<-reach?1.-smoothstep(1.1,1.6,back):side<reach?1.:0.)*(1.-smoothstep(2.2,3.4,abs(g.y+h.y*back)));
    shade=max(shade,.75*(1.-smoothstep(0.,.55,abs(g.x)-reach)));
  }
  vec3 lit=dome+sunny,at=aroundOf(to,sky,lit,slide);
  if (to.y<0.) at=mix(at,dome*.055,shade*smoothstep(0.,-.05,to.y));
  if (soft<=0.) return at;
  float line=skyline.x<0.?.16:skyline.x/sqrt(1.+skyline.x*skyline.x);
  vec3 low=mix(lit*mix(vec3(.12,.122,.118),vec3(.17),smoothstep(-.02,-.5,to.y)),dome*.06,shade*.8),mid=lit*vec3(.075,.075,.062);
  return mix(at,mix(mix(low,mid,smoothstep(-.16,.03,to.y)),sky,smoothstep(max(0.,line-.2),line+.2,to.y)),soft);
}
#if NUM_RECT_AREA_LIGHTS > 9
/** The same by night: a row of street lamps, lit panes under them, as bright as the light there is about here says. */
vec3 nightOf(vec3 w,vec3 about,float slide) {
  float near=1.-smoothstep(16.,48.,vDist);
  if (near<=0. || w.y<-.04) return vec3(0.);
  float a=atan(w.x,w.z)+slide,cell=a*2.2,k=floor(cell),h=fract(sin(k*12.99)*437.58),b=a*7.,j=floor(b),g=fract(sin(j*39.35)*217.41);
  vec2 off=vec2((fract(cell)-.5)/2.2*sqrt(max(.05,1.-w.y*w.y)),w.y-.2-.3*h);
  float lamp=exp(-dot(off,off)*2200.)+.05*exp(-dot(off,off)*160.),pane=step(.6,g)*smoothstep(.40,.34,abs(fract(b)-.5))*smoothstep(-.04,0.,w.y)*smoothstep(.15,.13,w.y);
  return about*.3183*near*(lamp*70.*vec3(1.,.86,.66)+pane*(2.+5.*fract(g*17.))*vec3(1.,.9,.74));
}
#endif
`;
export const SKIN_PARS=/* glsl */`
uniform sampler2D uSkin0,uSkin1;
#ifndef INTERIOR
uniform sampler2D uSide;uniform vec4 uSideAt;
#endif
vec3 sideLean=vec3(0.);float sideOn=0.; // which way the surface faces, in the car's own axes, where that is not the mesh's to say
uniform vec4 uBowl;
uniform float uReach;
uniform vec4 uGrille,uLow,uCabinA,uCabinB;
uniform vec3 uSecond,uSeat;
uniform vec4 uArch,uHood,uCrease,uGrip,uPerM;uniform vec3 uRidge;uniform vec2 uFlank;
varying vec2 vSkin;varying vec3 vEye;varying float vWho;
#ifdef INTERIOR
/** How far the skin's picture shifts for what lies so many metres behind the sheet. */
vec2 inwards(float deep) {
  vec3 d=normalize(vAt-vEye);
  return deep*(vSkin.y<.34?vec2(d.z,d.y)/max(.4,abs(d.x))*uPerM.zw:vec2(d.x*sign(vAt.x),d.y)/max(.4,abs(d.z))*uPerM.xy);
}
#endif
float skinRise=0.; // how far the sheet stands out here, metres: read by the light alone (relief)
float skinGlass,skinLamp;vec3 skinGlow;
vec3 paintDome=vec3(-1.),paintSunny,paintSun;float paintSlide,paneOwn=0.;
bool serviceOf(vec3 p) {return p.b>.4 && p.r<.7 && p.b-p.r>.035;} // the light blues and greys of fleet.js fleetPaint, not a white car
float edgeOf(float d,float px) {return smoothstep(-px,px,d);}
float slab(vec3 o,vec3 i,vec3 lo,vec3 hi,inout vec3 n) {
  vec3 a=(lo-o)*i,b=(hi-o)*i,t0=min(a,b),t1=max(a,b);
  float n0=max(max(t0.x,t0.y),t0.z),f=min(min(t1.x,t1.y),t1.z);
  if (f<n0 || n0<.0) return 1e3;
  n=step(vec3(n0),t0)*-sign(i);
  return n0;
}
// How much light a pane lets by: clear at the front seats, privacy glass behind them on tall bodies, film on some others.
float paneOf(float z,float who) {
  float film=fract(abs(who)*23.7),behind=1.-smoothstep(uSeat.z-.22,uSeat.z-.16,z);
  if (uCabinB.w<.5) return .62;
  float front=film<.1?.36:.74,rear=uCabinB.w>1.5?.2:film<.2?.26:.6;
  return mix(front,rear,behind);
}
${STREET_MIRROR}float egg(vec3 p,vec3 d,vec3 at,vec3 s,out vec3 m) {
  vec3 o=(p-at)*s,e=d*s;float A=dot(e,e),B=dot(o,e),D=B*B-A*(dot(o,o)-1.);
  if (D<0.) return 1e3;
  float g=(-B-sqrt(D))/A;
  m=normalize((o+e*g)*s);
  return g>0.?g:1e3;
}
float limb(vec3 p,vec3 d,vec3 a,vec3 b,float r,out vec3 m) {
  vec3 ba=b-a,oa=p-a;float bb=dot(ba,ba),bd=dot(ba,d),bo=dot(ba,oa),A=bb-bd*bd,B=bb*dot(d,oa)-bo*bd,C=bb*dot(oa,oa)-bo*bo-r*r*bb,h=B*B-A*C;
  if (h<0.) return 1e3;
  float t=(-B-sqrt(h))/A,y=bo+t*bd;
  if (y<0. || y>bb) { // the round ends
    vec3 c=y<0.?oa:p-b;B=dot(d,c);h=B*B-dot(c,c)+r*r;
    if (h<0.) return 1e3;
    t=-B-sqrt(h);y=y<0.?0.:bb;
  }
  m=(oa+t*d-ba*y/bb)/r;
  return t>0.?t:1e3;
}
// What lies behind a pane: position and direction in the vehicle's frame, a seed, and the light there is.
vec3 cabinOf(vec3 p,vec3 d,float who,vec3 sky,vec3 lit,float slide) {
  bool works=uCabinB.y<1.5 && uCabinB.w>.5; // a delivery van or a truck: a wall close behind the seats, no panes past the doors
  vec3 i=1./(d+vec3(1e-5)),lo=vec3(-uCabinA.x,uCabinA.y,works?max(uCabinB.x,uSeat.z-.55):uCabinB.x),hi=vec3(uCabinA.x,uCabinA.z,uCabinA.w),n=vec3(0.),q;
  vec3 b1=(lo-p)*i,b2=(hi-p)*i,bm=max(b1,b2);
  float far=max(0.,min(min(bm.x,bm.y),bm.z)),seed=fract(abs(who)*7.13),t=far;
  vec3 at=p+d*far,e=vec3(0.);
  // The far wall: door cards and floor are dark, above the shoulder there is a window again.
  float fabric=seed<.62?.04:seed<.82?.09:.16;
  vec3 cloth=vec3(fabric)*(seed>.8?vec3(1.15,1.,.82):vec3(1.));
  float belt=uCabinB.z;
  vec3 c=cloth*.6;
  bool side=far>=bm.x-1e-4,top=far>=bm.y-1e-4;
  if (top && d.y>0.) c=vec3(.09,.088,.083);
  else if (top) c=vec3(.016);
  else if (works && !side && d.z<0.) c=vec3(.11,.11,.108);
  else if (at.y>belt+.03 && at.y<uCabinA.z-.06) {
    float post=side?smoothstep(.03,.05,abs(fract((at.z-uCabinB.x)/1.05)-.5)*1.05):1.;
    c=aroundOf(vFacing*d,sky,lit,slide)*post*paneOf(at.z,who);
    e=vec3(post);
  }
  // Dash, seats, wheel, whoever drives.
  vec3 hn;float h;
  #define THING(L,H,C) h=slab(p,i,L,H,hn);if (h<t) {t=h;n=hn;c=(C)*(.55+.45*n.y+.12*n.x);e=vec3(0.);}
  float front=uCabinA.w,seat=uSeat.y-.66,x0=uSeat.x,w=min(.25,uCabinA.x*.4);
  THING(vec3(-uCabinA.x,uCabinA.y,uSeat.z+.52),vec3(uCabinA.x,uCabinB.z-.015,front+1.4),vec3(.022))
  float z0=uSeat.z-.14;
  // Backs and head rests are cushions: a roll across the top takes the box's corners away.
  vec3 pad;
  #define ROLL(A,B,R) h=limb(p,d,A,B,R,pad);if (h<t) {t=h;n=pad;c=cloth*(.5+.42*pad.y+.12*abs(pad.x)+.1*pad.z);e=vec3(0.);}
  vec3 c0=c,e0=e; // seats and people fade in as a car comes near
  for (int r=0;r<3;r++) {
    if (float(r)>=uCabinB.y || vDist>95.) break;
    float z=z0-float(r)*.86;
    if (r==0) {
      for (int k=-1;k<2;k+=2) {
        float x=float(k)*x0;
        THING(vec3(x-w,uCabinA.y,z-.05),vec3(x+w,seat,z+.48),cloth)
        THING(vec3(x-w*.92,seat,z-.16),vec3(x+w*.92,seat+.44,z),cloth)
        ROLL(vec3(x-w*.92+.1,seat+.45,z-.08),vec3(x+w*.92-.1,seat+.45,z-.08),.1)
        ROLL(vec3(x-.065,seat+.665,z-.09),vec3(x+.065,seat+.665,z-.09),.082)
      }
    } else {
      THING(vec3(-uCabinA.x*.92,uCabinA.y,z-.05),vec3(uCabinA.x*.92,seat,z+.45),cloth)
      THING(vec3(-uCabinA.x*.9,seat,z-.16),vec3(uCabinA.x*.9,seat+.42,z),cloth)
      ROLL(vec3(-uCabinA.x*.9+.1,seat+.43,z-.08),vec3(uCabinA.x*.9-.1,seat+.43,z-.08),.1)
      if (vDist<45.) for (int k=-1;k<2;k+=2) {float x=float(k)*x0;ROLL(vec3(x-.06,seat+.6,z-.09),vec3(x+.06,seat+.6,z-.09),.07)}
    }
  }
  float shown=1.-smoothstep(68.,95.,vDist);c=mix(c0,c,shown);e=mix(e0,e,shown);
  // Steering wheel: a ring in a leaning plane.
  vec3 wc=uSeat+vec3(0.,-.29,.43),wn=normalize(vec3(0.,.42,-.9));
  float wt=dot(wc-p,wn)/dot(d,wn);
  if (wt>0. && wt<t) {vec3 v=p+d*wt-wc;float rr=length(v);if (abs(rr-.18)<.018 || rr<.05 || rr<.18 && abs(v.x)<.02 && v.y<.0) {t=wt;c=vec3(.016);e=vec3(0.);}}
  c0=c;e0=e;
  if (who>.0 && vDist<70.) {
    for (int k=0;k<2;k++) {
      if (k==1 && fract(who*3.71)>.3) break;
      float x=k==0?x0:-x0;
      float own=fract(who*5.3+float(k)*.37),g;
      vec3 m,skin=mix(vec3(.3,.17,.115),vec3(.06,.032,.021),own*own),cloth_=mix(vec3(.018,.02,.026),vec3(.2,.2,.21),pow(fract(who*17.3+float(k)*.31),3.));
      cloth_*=mix(vec3(1.),vec3(1.1,.95,.85)*vec3(fract(who*11.7)<.5?1.:.8),.5);
      #define PART(G,C) g=G;if (g<t) {t=g;c=(C)*(.3+.34*m.y+.3*abs(m.x)+.24*max(0.,m.z));e=vec3(0.);}
      float lean=(fract(who*41.3+float(k)*.7)-.5)*.06;
      vec3 head=vec3(x+lean,seat+.665,z0+.13);
      PART(egg(p,d,head,vec3(13.2,8.9,10.6),m),m.y>.5 || m.z<-.05 && m.y>-.45?vec3(.022,.016,.012):skin)
      PART(limb(p,d,vec3(x+lean*.7,seat+.44,z0+.06),head-vec3(0.,.05,.02),.056,m),skin*.7)
      PART(egg(p,d,vec3(x,seat+.4,z0+.08),vec3(4.7,8.2,8.6),m),cloth_)
      PART(egg(p,d,vec3(x,seat+.2,z0+.09),vec3(5.7,3.7,7.4),m),cloth_)
      if (k==0 && vDist<22.) for (int a=-1;a<2;a+=2) { // arms to the wheel
        float s=float(a);vec3 elbow=vec3(x+s*.25,seat+.16,z0+.27),hand=uSeat+vec3(s*.15,-.24+.05*s,.4);
        PART(limb(p,d,vec3(x+s*.185,seat+.4,z0+.08),elbow,.05,m),cloth_)
        PART(limb(p,d,elbow,hand,.036,m),fract(who*29.)<.5?skin:cloth_)
      }
    }
  }
  shown=1.-smoothstep(50.,70.,vDist);c=mix(c0,c,shown);e=mix(e0,e,shown);
  // A cabin is a cave with holes: by the windscreen some of the day, behind the front seats little of it.
  vec3 hitAt=p+d*t;
  float day=mix(uCabinB.w>1.5?.09:.19,.36,smoothstep(uSeat.z-.55,uSeat.z+.1,hitAt.z))+.3*smoothstep(uSeat.z+.5,uSeat.z+.8,hitAt.z);
  vec3 light=(sky*.6+lit*.45)*day*.62;
  return mix(c*light,c,e)*paneOf(p.z,who);
}
`;
/** Goes after the body's own colour: diffuse, bodyRough and bodyMetal stand. Needs vBody.a (paint mask), vAt, vLights. */
export const SKIN_FRAGMENT=/* glsl */`
skinGlass=0.;skinLamp=0.;skinGlow=vec3(0.);
if (vSkin.x< -1.5) {
  diffuseColor.rgb=plateFace(vec2(-2.-vSkin.x,vSkin.y),floor(vPlateSeed+.5)/4096.,fwidth(vSkin.x));bodyRough=.45;bodyMetal=0.;
} else if (vSkin.x< -1.05) { // a forged body (forged.js): its panels, lamps and glass are shapes, here is only what they are made of
  float px=clamp(length(fwidth(vAt))*.55,.0011,.05);
  if (vSkin.x> -1.15) { // lacquer, the same as on the painted skins
    bodyRough=mix(.19,.35,age*age);bodyMetal=flakeOf(vPaint)*mix(1.,.7,age);
    vec3 bx=dFdx(vNormal),by=dFdy(vNormal);float bend=sqrt(max(dot(bx,bx),dot(by,by)))/max(length(vec2(length(dFdx(vAt)),length(dFdy(vAt)))),1e-4),fold=smoothstep(70.,190.,bend);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.32,.314,.29),age*age*.09)*(1.-.88*fold);bodyRough=mix(bodyRough,.9,fold);bodyMetal*=1.-fold;
    #ifndef INTERIOR
    // Fewer triangles than the shape has: how the flank leans, its shut lines, mouldings and the edge of the arches come from a picture of the near body.
    if (uSideAt.y>0. && abs(vAt.x)<uSideAt.w+.03) {
      vec3 flat_=normalize(inverseTransformDirection(normalize(vNormal),viewMatrix)*vFacing);float up=vAt.y/2.048;
      float on=smoothstep(.5,.75,flat_.x*sign(vAt.x))*smoothstep(1.,.96,up)*(1.-smoothstep(.0,.05,max(max(vWear.x,vWear.y),vWear.z)));
      if (on>0.) {
        vec3 seen=texture2D(uSide,vec2((vAt.z-uSideAt.z)/6.144+.5,(uSideAt.x+1.-clamp(up,.008,.992))/uSideAt.y)).rgb;
        sideLean=vec3(0.,seen.rg*2.-1.);sideLean.x=sign(vAt.x)*sqrt(max(.04,1.-dot(sideLean.yz,sideLean.yz)));sideOn=on;
        seen.b=mix(1.,seen.b,on);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.014),mix(vPaint,vec3(.32,.314,.29),age*age*.09),seen.b),on);bodyRough=mix(.85,bodyRough,seen.b);bodyMetal*=seen.b;
      }
    } else if (uSideAt.y<0. && abs(vAt.x)<uSideAt.w+.05) {
      // A box-shaped vehicle: all that is on it comes from pictures of the near body, each side of it from its own; its roof takes the colour of the edge it meets.
      vec3 lean=normalize(inverseTransformDirection(normalize(vNormal),viewMatrix)*vFacing),gx=dFdx(vAt),gy=dFdy(vAt);
      // The hood is one sheet falling forward: by its few triangles it would be part roof, part front, with a star of creases between.
      bool hood=lean.y>.5 && vAt.z>uHood.x+.04,roof=hood || lean.y>.93,flank=roof || abs(lean.x)>abs(lean.z);float ahead=step(0.,vAt.z);
      if (hood) {sideOn=1.;sideLean=normalize(vec3(vAt.x*.22,1.,.2));}
      vec2 along=flank?vec2(vAt.z-uSideAt.z,vAt.y-(hood?.12:roof?.07:0.)):vAt.xy,size=vec2(1280.,-uSideAt.y*288.);
      along=clamp(along/.024+vec2(flank?264.:56.,0.),vec2(1.5),vec2(flank?526.5:110.5,142.5));
      vec2 at=vec2(along.x+(flank?528.*step(vAt.x,0.):1168.-112.*ahead),uSideAt.x*288.+144.-along.y)/size;
      vec2 ga=(flank?vec2(gx.z,-gx.y):vec2(gx.x,-gx.y))/.024/size,gb=(flank?vec2(gy.z,-gy.y):vec2(gy.x,-gy.y))/.024/size;
      vec4 coat=textureGrad(uSide,at,ga,gb),more=textureGrad(uSide,at+vec2(0.,144./size.y),ga,gb);
      vec3 dusty=mix(vec3(1.),vec3(.8,.79,.75),age*age*.3);
      diffuseColor.rgb=pow(coat.rgb,vec3(2.2))*dusty+mix(vPaint,vec3(.32,.314,.29),age*age*.09)*coat.a;
      bodyRough=mix(.55,bodyRough,coat.a);bodyMetal*=coat.a;
      if (!roof) {
        sideOn=1.;vec2 n=more.rg*2.-1.;float rest=sqrt(max(.04,1.-dot(n,n)));sideLean=flank?vec3(sign(vAt.x)*rest,n.g,n.r):vec3(n.r,n.g,(ahead*2.-1.)*rest);
        if (more.b>.5 && more.a<.3) {skinGlass=1.;diffuseColor.rgb=vec3(.085);bodyRough=.055+age*age*.05;bodyMetal=1.;}
        else if (more.a>.3) { // a lamp: its colour rides in the glass channel (0 red, .4 amber, .9 white), and what burns is told by that and by where it is
          float kind=more.b/more.a,low=smoothstep(.4,.85,vLamp.x);skinLamp=1.;bodyRough=.12;
          skinGlow+=more.a*(kind>.65?(vAt.z>0.?vec3(1.,.95,.88)*(2.6*vLamp.x*low+.5*smoothstep(.06,.3,vLamp.x)):vec3(1.,.97,.92)*2.2*vReverse)
            :vAt.y>1.9 || flank?vec3(1.,.3*step(.2,kind),.01)*.8*low
            :kind>.2?vec3(1.,.3,.01)*1.7*(vAt.x>0.?vLamp.z:vLamp.w):vec3(1.,.008,.006)*(vTail.x+vTail.y));
        }
      }
    }
    #endif
    if (serviceOf(vPaint) && uSecond.r<0. && abs(vAt.x)>.6) { // a firm's own van or pickup: its stripe where the painted skins have theirs
      float up=clamp((-1.38-vAt.z)/.7,0.,1.),pale=step(vPaint.r,.45),band=-1.;
      if (uSecond.r== -2.) band=min(mix(mix(.065,.135,up),.067,pale)-abs(vAt.y-mix(mix(.995,1.415,up),.96,pale)),min(vAt.z+2.78,1.8-vAt.z));
      else if (uHood.w>.5) band=min(.0575-abs(vAt.y-1.0475),min(vAt.z+uHood.z-.22,1.56-vAt.z));
      if (uSecond.r> -2. || vPaint.r<.62) diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.025,.115,.185),vec3(.83,.85,.8),pale*step(uSecond.r,-2.)),edgeOf(band,px));
    }
    if (uSecond.r>.6) { // a patrol car: its doors and its roof in the other colour, along the seams of the body it is made from
      float doors=min(min(1.085-vAt.z,vAt.z+.97+.26*smoothstep(.58,1.08,vAt.y)),uCrease.x+.17+uCrease.y*vAt.z-vAt.y),roof=vAt.y-1.63;
      diffuseColor.rgb=mix(diffuseColor.rgb,uSecond,max(edgeOf(doors,px)*step(.6,abs(vAt.x)),edgeOf(roof,px)));
    }
    if (vPaint.r>.81 && vPaint.g>.3 && vPaint.b<.04 && uSecond.b<.3 && abs(vAt.x)>.6) { // a taxi's checks along the doors
      float band=edgeOf(min(.0625-abs(vAt.y-floor(uCrease.x*8.-1.)/8.),min(uSeat.z+.75-vAt.z,vAt.z-uSeat.z+1.3)),px),tile=mod(floor(vAt.z*16.)+floor(vAt.y*16.),2.);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.014),band*mix(tile,.5,smoothstep(.008,.03,px)));
    }
  } else if (vSkin.x> -1.24) {
    skinGlass=1.;
    diffuseColor.rgb=vec3(.085);bodyRough=.055+age*age*.05;bodyMetal=1.;
  } else if (vSkin.x> -1.32) { // a grille: a mesh, or thin slats
    float k;
    if (vSkin.y<.5) {vec2 m=vAt.xy/vec2(.046,.034);m=abs(fract(vec2(m.x+m.y,m.x-m.y))-.5)*2.;k=mix(smoothstep(.60-px*25.,.60+px*25.,max(m.x,m.y)),.36,clamp(px/.02,0.,1.));}
    else k=mix(smoothstep(.45-px*40.,.45+px*40.,abs(fract(vAt.y/.038)-.5)*2.),.5,clamp(px/.014,0.,1.));
    diffuseColor.rgb=mix(vec3(.003),vec3(.030,.031,.033),k);bodyRough=mix(.85,.3,k);
    skinRise+=.005*k*clamp(1.5-px/.0016,0.,1.);
  } else if (vSkin.x> -1.4) { // head lamps: a dark case with stepped fins, lenses in it, a strip that burns by day
    skinLamp=1.;bodyRough=.09;bodyMetal=0.;
    float crisp=1.-smoothstep(.002,.008,px),fin=mix(.4,smoothstep(.25,.75,abs(fract(vAt.y*62.+vAt.z*20.)-.5)*2.),crisp);
    if (vSkin.y>1.5) {
      // Before about 2010: a clear cover with a silvered bowl behind it (uBowl: its middle, how wide it is, half the housing's height), found along the
      // line of sight, so that it turns as one walks by; and an amber corner of cut plastic. Both throw the light about in flutes.
      vec3 lean=normalize(inverseTransformDirection(normalize(vNormal),viewMatrix)*vFacing),into=normalize(vAt-vEye);float fine=1.-smoothstep(.0012,.005,px);
      if (vSkin.y>2.5) {
        vec2 cut=vec2(sin(vAt.x*330.+vAt.z*330.),sin(vAt.y*330.));
        sideLean=normalize(lean+vec3(cut.x*.28,cut.y*.24,0.)*fine);sideOn=1.;
        diffuseColor.rgb=vec3(.46,.135,.010)*(.72+.28*mix(0.,cut.x*cut.y,fine)+.3*max(0.,lean.y));bodyMetal=.3;bodyRough=.13;
      } else {
        const float DEEP=.075;vec2 mid=vec2(uBowl.x*sign(vAt.x),uBowl.y),q=vAt.xy;float r2=0.;
        for (int k=0;k<3;k++) {r2=min(1.,dot(q-mid,q-mid)/(uBowl.z*uBowl.z));q=vAt.xy+into.xy*min(DEEP*(1.-r2)/max(-into.z,.2),.16);}
        vec2 g=(q-mid)/uBowl.z;float r=length(g),wall=smoothstep(uBowl.w*.92,uBowl.w*1.02,abs(q.y-mid.y)),lip=smoothstep(.93,1.,r);
        sideLean=normalize(vec3(-2.*DEEP/uBowl.z*g*(1.-lip),1.)+vec3(sin(vAt.x*420.)*.2*fine,wall*(q.y>mid.y?-1.2:1.2),0.));sideOn=1.;
        float bulb=smoothstep(.2+px*4.,.2-px*4.,r),ring=smoothstep(.3,.24,r)*(1.-bulb);
        diffuseColor.rgb=mix(mix(vec3(.62,.63,.65),vec3(.16,.165,.17),max(wall,lip*.8)),mix(vec3(.05),vec3(.7,.72,.74),bulb),max(bulb,ring));
        bodyMetal=mix(.85,.1,max(bulb,ring));bodyRough=mix(.13,.3,wall);
        float low=vLamp.x*smoothstep(.4,.85,vLamp.x);
        skinGlow+=vec3(1.,.93,.82)*low*(1.-.75*wall)*(.7+1.1*(1.-r2)+7.*exp(-r*r*16.));
      }
    }
    else if (vSkin.y<.25) {
      // The far bodies have no strip and no lenses cut into the case: there all of it shines and burns, as bright as those are together.
      float whole=smoothstep(106.,130.,vDist);
      diffuseColor.rgb=mix(mix(vec3(.012),vec3(.075,.077,.082),fin),vec3(.24,.25,.265),whole);bodyMetal=.4*whole;bodyRough=mix(.09,.24,whole);
      skinGlow+=whole*(vec3(.95,.98,1.)*.7*smoothstep(.06,.3,vLamp.x)*mix(1.,.3,smoothstep(.5,.9,vLamp.x))+vec3(1.,.93,.82)*.8*vLamp.x*smoothstep(.4,.85,vLamp.x));
    }
    else if (vSkin.y<.75) { // a lens: .3 at its rim, .7 in its middle; a ball of dark glass in a bright cup
      float r=clamp((.7-vSkin.y)/.4,0.,1.),w=max(fwidth(r),.02),cup=smoothstep(.66-w,.66+w,r);
      diffuseColor.rgb=mix(vec3(.05,.058,.07)+vec3(.12,.14,.17)*smoothstep(.1,.6,r),vec3(.42,.44,.46)*(1.-.45*smoothstep(.9,1.,r)),cup);bodyMetal=mix(.45,.8,cup);bodyRough=mix(.05,.16,cup);
      skinGlow+=vec3(1.,.93,.82)*(1.+7.*exp(-r*r*3.))*vLamp.x*smoothstep(.4,.85,vLamp.x);
    } else {
      diffuseColor.rgb=vec3(.52,.53,.54);
      skinGlow+=vec3(.95,.98,1.)*7.*smoothstep(.06,.3,vLamp.x)*mix(1.,.3,smoothstep(.5,.9,vLamp.x));
    }
  } else { // tail lamps: a bright guide round the edge, a darker fluted field in it
    skinLamp=1.;bodyRough=.1;bodyMetal=.04;
    // Unlit it is dark red glass over a cut reflector. The guide and a shimmer of the field burn with the low beams, the brake in its own half alone.
    float crisp=1.-smoothstep(.002,.009,px),along=vSkin.y/.45,w=max(fwidth(along),.02),guide=step(.5,vSkin.y);
    vec2 cut=abs(fract(vec2(abs(vAt.x)-vAt.z,vAt.y)*42.)-.5)*2.;
    float facet=mix(.5,.22+.78*(1.-max(cut.x,cut.y))+.25*step(cut.x,cut.y)*(1.-cut.y),crisp),wall=(1.-smoothstep(.0,.03+w,abs(along-.5)))*(1.-guide),brake=smoothstep(.5-w,.5+w,along)*(1.-guide);
    diffuseColor.rgb=mix(vec3(.085,.0025,.0035)*(.3+1.1*facet)*(1.+.25*brake)*(1.-.7*wall),vec3(.17,.007,.009),guide);
    skinGlow+=vec3(1.,.008,.006)*(vTail.x*mix(mix(.42,.10+.12*facet,crisp),1.25,guide)+vTail.y*(brake*(.45+.8*facet)+.05+.1*guide))*(1.-.8*wall);
  }
} else if (vSkin.x>=0.) {
  // Stable per instance across all four tiers. Older paint scatters the
  // highlight and loses saturation, with a matching haze on the glass.
  bodyRough=mix(.19,.35,age*age); // lacquer keeps its gloss for ten years and more: cars that matt look like clay
  bodyMetal=flakeOf(vPaint)*mix(1.,.7,age);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.32,.314,.29),age*age*.09);
  vec4 s0=(texture2D(uSkin0,vSkin)*255.-128.)/127.*uReach,s1=(texture2D(uSkin1,vSkin)*255.-128.)/127.*uReach;
  float px=clamp(length(fwidth(vAt))*.55,.0011,uReach*.45);
  bool ahead=vAt.z>0.;
  float marking=edgeOf(s1.a,px);
  if (uSecond.b>.3 && vPaint.r>.7 && vPaint.b<.03) { // a bus in school yellow: three black rails along the side, not the town's band
    float rail=max(edgeOf(.03-abs(vAt.y-1.27),px),max(edgeOf(.03-abs(vAt.y-.95),px),edgeOf(.024-abs(vAt.y-.62),px)));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.012),rail*step(.6,abs(vAt.x)));
  } else if (uSecond.r>=0.) diffuseColor.rgb=mix(diffuseColor.rgb,uSecond,marking);
  else if (uSecond.r== -2.) {
    // Service blue keeps the swept stripe. Teal vans get a straight belt,
    // silver ones blank cargo doors. Private vans can also have a solid rear.
    bool service=serviceOf(vPaint);
    if (vSkin.y<.34 && service) {
      if (vPaint.r<.45) {
        float band=min(.067-abs(vAt.y-.96),min(vAt.z+2.78,1.79-vAt.z));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.83,.85,.8),edgeOf(band,px));
      } else if (vPaint.r<.62) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.025,.115,.185),marking);
    } else if (vSkin.y>.54 && vSkin.x>.5 && vAt.y>1.2 && (service?vPaint.r>.62:fract(age*7.)<.46)) {
      s0.ba=vec2(-uReach);
    }
  }
  else if (marking>0.) {
    if (vPaint.r>.81 && vPaint.g>.3 && vPaint.b<.04) {
      float tile=mod(floor(vAt.z*16.)+floor(vAt.y*16.),2.);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.014),marking*mix(tile,.5,smoothstep(.008,.03,px)));
    } else if (serviceOf(vPaint) && uHood.w>.5) {
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.025,.115,.185),marking);
    }
  }
  // Shut lines: a dark groove with the panel's edge rolling into it.
  float da=abs(s0.r),db=abs(s0.g),g=min(da,db),hw=.0032,groove=(1.-smoothstep(hw,hw+px,g))*min(1.,hw*2.4/px);
  diffuseColor.rgb*=1.-.3*(1.-smoothstep(.0,.013,g))*min(1.,.02/px);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.006),groove*.94);
  bodyRough=mix(bodyRough,.8,groove);bodyMetal*=1.-groove;
  // The shape pressed into the sheet, near the camera only: what the light runs along. The mesh stays as it is.
  float rel=0.;
  #ifdef INTERIOR
  rel=1.-smoothstep(15.,27.,vDist);
  if (rel>0.) {
    bool flankView=vSkin.y<.34,topView=!flankView && vSkin.y<.54;
    float fine=clamp(1.4-px/.0032,0.,1.),soft=px*2.;
    skinRise-=.0042*(1.-smoothstep(.0,.0105+soft,g))*fine; // both panels roll into the gap
    skinRise-=.0035*smoothstep(-.006-soft,.005+soft,s0.b)*fine;  // glass sits in its rubber
    skinRise-=.0032*(1.-smoothstep(.0,.005+soft,abs(s1.r)))*fine; // the gap about a lamp
    if (flankView) {
      vec2 q=(vSkin-uFlank)/uPerM.zw; // where the skin was drawn: the sheet about the wheel is drawn out a little from there
      vec2 a=vec2(q.x-(q.x>0.?uArch.x:uArch.y),q.y-uArch.z);
      float d=length(a)-uArch.w,up=smoothstep(-.12,.05,a.y);
      if (vAt.z>0. || uArch.y>-50.) skinRise+=(.0065*(1.-smoothstep(.012-soft,.03+soft,d))+.015*(1.-smoothstep(.02,.16,d)))*up; // a rolled lip on a swelling
      // The shoulder: a sharp line one looks along, drawn in below the windows; lower down the door is scooped above the sill.
      float along=smoothstep(uCrease.w-.03,uCrease.w+.3,uHood.y-vAt.z)*smoothstep(-.03,.3,vAt.z+uHood.z),y=vAt.y-uCrease.x-uCrease.y*vAt.z;
      float away=smoothstep(.0,.13,d);
      float round_=sqrt(y*y+soft*soft+.000009);
      skinRise+=uCrease.z*1.25*exp((y-round_)*4.5-(y+round_)*15.)*along*mix(.35,1.,away);
      float low=vAt.y-uGrip.w-.05*vAt.z*sign(uCrease.y+.001);
      skinRise-=.013*exp(-low*low*130.)*(low<0.?1.:exp(-low*5.))*away*along;
      // A cup behind each handle.
      for (int k=0;k<2;k++) {
        float z=k==0?uGrip.x:uGrip.y;if (z<-50.) continue;
        vec2 h=vec2(vAt.z-z,vAt.y-uGrip.z-uCrease.y*(z-uGrip.x))*vec2(9.5,24.);
        float e=length(h);
        skinRise-=.013*(1.-smoothstep(.45,1.,e))*fine;
        diffuseColor.rgb*=1.-.42*(1.-smoothstep(.5,1.02,e));
      }
    } else if (topView && vAt.z>uHood.x+.05) {
      // The hood: raised between two lines that draw together towards the grille, and rolling off at its sides.
      float t=clamp((vAt.z-uHood.x)/(uHood.y-uHood.x),0.,1.),x=abs(vAt.x)-mix(uRidge.x,uRidge.y,t);
      skinRise+=uRidge.z*(1.-smoothstep(-.03,.085,x))*smoothstep(1.02,.8,t);
    }
    skinRise*=mix(1.,.0,edgeOf(s0.b-.03,px));

  }
  #endif
  if (vSkin.y>.54 && vAt.y<uCrease.x) {
    skinRise-=.012*smoothstep(-.003-px,.016+px,s0.a)*rel; // the mouth and the plate's hollow are set in
  }
  if (vAt.z>0. && vAt.y<uCrease.x && uGrille.w>.5 && uLow.w>.5) { // by place on the car, not by sheet, so it runs on across the corner
    // Today's nose is folded: a bar stands out under the mouth, a fin runs from the lamp down to the corner, and the sheet falls away behind it.
    float bar=(vAt.y-uGrille.x+.085)/.075,x=abs(vAt.x)/uGrille.z,fin=x-mix(.86,.66,clamp((vAt.y-uGrille.x+.3)/.42,0.,1.)),low=smoothstep(uCrease.x-.12,uCrease.x-.3,vAt.y);
    skinRise+=(.016*exp(-bar*bar)*(1.-smoothstep(.55,.72,x))*smoothstep(uHood.y-.45,uHood.y-.25,vAt.z)+.020*(fin<0.?exp(fin*9.):exp(-fin*24.))*low)*rel;
  }
  float trim=edgeOf(s0.a,px),glass=edgeOf(s0.b,px),lamp=edgeOf(s1.r,px),amber=edgeOf(s1.g,px),bright=vSkin.y<.34?edgeOf(min(s1.b,.0065-abs(s0.a-.0035)),px)*min(1.,.0095/px):edgeOf(s1.b,px);
  if (uSecond.r== -3. && !ahead && vSkin.y>.34) {
    // A high-sill hatch with a black tailgate garnish or a narrower chrome
    // strip, following the tail lamps without covering either light mask.
    float finish=fract(age*11.);
    if (finish<.4) {
      glass*=edgeOf(vAt.z-uSecond.b-.075,px);
      trim=max(trim,edgeOf(min(.075-abs(vAt.y-uSecond.g+.067),uGrille.z*.78-abs(vAt.x)),px));
    } else if (finish>.72 && lamp==0.) {
      bright=max(bright,edgeOf(min(.018-abs(vAt.y-uSecond.g+.042),uGrille.z*.48-abs(vAt.x)),px));
    }
  }
  vec3 tc=vec3(.013+.018*age);float tr=.48+.27*age,tm=0.;
  if (vSkin.y>.54 && vSkin.x<.49 && uGrille.w>.5) { // the grille's own bars
    float in_=step(uGrille.x,vAt.y)*step(vAt.y,uGrille.y),f=px/.052,k;
    // A shallow grille has finer bars.
    float pitch=uGrille.y-uGrille.x<.15?.03:.052,bars=abs(fract((vAt.y-uGrille.x)/pitch)-.5)*2.;f=px/pitch;
    if (uGrille.w<2.5 && uGrille.w>1.5) {vec2 m=vec2(vAt.x,vAt.y)/.034;m=abs(fract(vec2(m.x+m.y,m.x-m.y))-.5)*2.;k=smoothstep(.62-px*25.,.62+px*25.,max(m.x,m.y));k=mix(k,.35,clamp(px/.02,0.,1.));}
    else k=mix(smoothstep(.52-f*2.,.52+f*2.,bars),.42,clamp(f*1.6-.4,0.,1.));
    vec3 bar=uGrille.w>2.5?vec3(.42):vec3(.045);
    // Lower down, thin slats across the intake under it.
    float low=step(uLow.x,vAt.y)*step(vAt.y,uLow.y)*step(abs(vAt.x),uLow.z)*(1.-in_),slat=abs(fract((vAt.y-uLow.x)/.034)-.5)*2.;
    k=mix(k,mix(smoothstep(.6-px*40.,.6+px*40.,slat),.3,clamp(px/.012,0.,1.)),low);in_=max(in_,low);
    tc=mix(vec3(.004),mix(bar,vec3(.03),low),k*in_);tr=mix(.8,uGrille.w>2.5?.25:.35,k*in_);tm=uGrille.w>2.5?k*in_*.8*(1.-low):0.;
    skinRise+=.0035*k*in_*trim*rel*clamp(1.5-px/.0016,0.,1.);
  }
  diffuseColor.rgb=mix(diffuseColor.rgb,tc,trim);bodyRough=mix(bodyRough,tr,trim);bodyMetal=mix(bodyMetal,tm,trim);
  float chrome=bright*(1.-lamp);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.6,.62,.64),chrome);bodyRough=mix(bodyRough,.2,chrome);bodyMetal=mix(bodyMetal,.92,chrome);
  // Lamps.
  float lampB=s1.b,lampR=s1.r,dayG=s0.g,lit=bright,wall=1.;vec2 facing=vec2(0.);
  #ifdef INTERIOR
  if (rel>0. && lamp>0.) { // bulbs and bowls stand in the depth of the housing, behind the clear cover
    vec2 in_=inwards(1.);
    vec4 far=(textureLod(uSkin1,vSkin+in_*(ahead?.05:.016),0.)*255.-128.)/127.*uReach;
    float up=(textureLod(uSkin1,vSkin+in_*.05+vec2(0.,.0026),0.).b*255.-128.)/127.*uReach-far.b,out_=(textureLod(uSkin1,vSkin+in_*.05+vec2(.0026,0.),0.).b*255.-128.)/127.*uReach-far.b;
    dayG=mix(dayG,(textureLod(uSkin0,vSkin+in_*.012,0.).g*255.-128.)/127.*uReach,rel);
    lampR=mix(lampR,far.r,rel);wall=mix(1.,smoothstep(-.012,.02,far.r),rel);
    if (ahead && vSkin.y>.54) {lampB=mix(lampB,far.b,rel);lit=edgeOf(lampB,px);facing=normalize(vec2(out_,up)+1e-5)*rel;}
  }
  #endif
  float bulb=lit*lamp,ring=smoothstep(.0,.022,lampB),turnOn=vAt.x>0.?vLamp.z:vLamp.w;
  // Today: small lenses in a dark case and a strip that burns by day. Before about 2010: clear glass over silvered bowls.
  float older=step(uLow.w,-.5),strip=ahead && uLow.w>.5?edgeOf(dayG,px)*lamp:0.,bowl=older*(.7+.16*sin(vAt.x*430.)*(1.-smoothstep(.001,.004,px))+.5*(vAt.y-uGrille.y+.04));
  vec3 lens=ahead?mix(mix(vec3(.028,.029,.032),vec3(.16,.167,.177)*bowl,older),vec3(.5,.52,.55),bulb*(.35+.65*ring)):vec3(.15,.005,.006);
  #ifdef INTERIOR
  if (ahead && lamp>0. && rel>0.) {
    // Modern: a black case with stepped fins, a chromed ring about each round lens. Older: silvered bowls, fluted, brightest where they turn to the sky.
    float fin=smoothstep(.25,.75,abs(fract(vAt.y*62.+vAt.z*20.)-.5)*2.),rimB=1.-smoothstep(.0025,.0055,abs(lampB-.002));
    vec3 case_=mix(mix(vec3(.014),vec3(.055,.056,.06),fin)*wall+vec3(.035)*(1.-wall),vec3(.2,.21,.22)*(.55+.6*fin)*mix(.5,1.,wall),older);
    vec3 ball=mix(vec3(.05,.058,.07)+vec3(.42,.46,.5)*smoothstep(.1,.9,-facing.y)*(1.-ring*.7)+.2*pow(ring,4.),vec3(.34,.35,.36)+vec3(.42)*smoothstep(-.6,.9,facing.y)*(1.-.6*ring),older);
    lens=mix(lens,mix(mix(case_,ball,bulb),vec3(.62,.64,.66),rimB*(.4+.5*step(older,.5))),rel);
  }
  #endif
  lens=mix(lens,vec3(.46,.47,.48),strip*.8);
  float rearLight=1.;
  if (!ahead && lamp>0.) {
    // The existing signed distance follows both the back and wraparound
    // faces. Keep a dark gasket outside a narrow light guide. Subpixel
    // lenses converge to the original signal strength at distance.
    float nearLens=1.-smoothstep(.009,.028,px);
    float rim=smoothstep(.003-px,.013+px,lampR);
    float guide=1.-smoothstep(.004,.013+px,abs(lampR-.021));
    if (uSecond.r== -3.) {
      // Pair the hatch garnish with a horizontal guide or tightly inset
      // perimeter. Only redistribute light inside the common signal mask.
      float finish=fract(age*11.);
      if (finish<.4) guide=1.-smoothstep(.008,.022+px,abs(vAt.y-uSecond.g+.045));
      else if (finish>.72) guide=1.-smoothstep(.004,.013+px,abs(lampR-.014));
    }
    float flute=(1.-smoothstep(.002,.009,px))*(abs(fract(vAt.y*46.)-.5)-.25);
    lens*=mix(.87,(.42+.48*rim+.16*guide+flute),nearLens);
    rearLight=mix(1.,(.14+.49*rim+.61*guide)*(1.+flute),nearLens);
  }
  lens=mix(lens,ahead?lens:vec3(.6,.6,.62),bulb*(ahead?0.:1.));
  diffuseColor.rgb=mix(diffuseColor.rgb,lens,lamp);
  bodyRough=mix(bodyRough,.1,lamp);bodyMetal=mix(bodyMetal,ahead?max(.25*bulb,.4*older):.04,lamp);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55,.17,.02),amber*lamp);
  float beam=uLow.w>.5?vLamp.x*smoothstep(.4,.85,vLamp.x):vLamp.x;
  skinGlow+=vec3(.95,.98,1.)*strip*7.*smoothstep(.06,.3,vLamp.x)*mix(1.,.3,smoothstep(.5,.9,vLamp.x));
  skinGlow+=ahead?vec3(1.,.93,.82)*5.*beam*bulb*(.25+.75*ring)+vec3(1.,.93,.82)*.12*beam*lamp*step(.34,vSkin.y):vec3(1.,.008,.006)*(vTail.x+vTail.y)*lamp*(1.-bulb)*(1.-amber)*rearLight;
  skinGlow+=ahead?vec3(0.):vec3(1.,.97,.92)*2.2*vReverse*bulb;
  skinGlow=mix(skinGlow,vec3(1.,.3,.01)*(1.7*turnOn+(vSkin.y<.34?.4*vLamp.x*smoothstep(.4,.85,vLamp.x):0.)),amber*lamp);
  skinGlass=glass;skinLamp=lamp;
  if (glass>.001) {
    // Two faces of glass throw back a tenth of what stands before them; what is seen through them is added below (SKIN_EMISSIVE).
    vec3 pane=vec3(.085);
    diffuseColor.rgb=mix(diffuseColor.rgb,pane,glass);bodyRough=mix(bodyRough,.055+age*age*.05,glass);bodyMetal=mix(bodyMetal,1.,glass);
  }
}
`;
/** In the emissive chunk, where the sky's light can be read. */
export const SKIN_EMISSIVE=/* glsl */`
#if defined(USE_ENVMAP) && defined(ENVMAP_TYPE_CUBE_UV)
{ // The clear lacquer over the paint: a sharp, thin mirror of the sky, strongest where one looks along the panel. Dirt, dents and snow dull it.
  float coat=vBody.a*(1.-skinGlass)*(1.-skinLamp)*(1.-smoothstep(.37,.58,roughnessFactor))*(1.-smoothstep(45.,80.,vDist));
  if (coat>.01 || vBody.a*(1.-skinGlass)*(1.-skinLamp)>.01 && vDist<150.) {
    vec3 v=normalize(vViewPosition);float f=1.-clamp(dot(normal,v),0.,1.);f=(.045+.85*f*f*f*f*f)*coat;
    vec3 to=inverseTransformDirection(reflect(-v,normal),viewMatrix);
    diffuseColor.rgb*=1.-f;
    // Low down a panel does not see the bright rim of the sky but what stands along the street.
    vec3 seen=textureCubeUV(envMap,envMapRotation*to,.09).rgb*envMapIntensity;
    #if NUM_RECT_AREA_LIGHTS > 9
    if (streetLit()) {streetLight(vec3(0.),-vViewPosition,normal);vec3 here=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;seen=streetSeen(seen,reflect(-v,normal),.05)+nightOf(to,streetAbout.rgb,(here.x+here.z)*.031);}
    else
    #endif
    {
      vec3 dome=textureCubeUV(envMap,envMapRotation*vec3(0.,1.,0.),1.).rgb*envMapIntensity,sunny=vec3(0.),sun=vec3(0.),here=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
      #if NUM_DIR_LIGHTS > 0
      sun=inverseTransformDirection(directionalLights[0].direction,viewMatrix);sunny=directionalLights[0].color*max(0.,sun.y)*.318;
      #endif
      float slide=(here.x+here.z)*.031;skyline=skylineOf(here,to);seen=mirrorOf(to,seen,dome,sunny,sun,slide,0.);
      paintDome=dome;paintSunny=sunny;paintSun=sun;paintSlide=slide;
    }
    totalEmissiveRadiance+=seen*f;
  }
}
#endif
#if defined(USE_ENVMAP) && defined(ENVMAP_TYPE_CUBE_UV)
if (skinGlass>.001) {
  // A pane gives two pictures at once: what it mirrors, and the cabin and the street beyond through it.
  float whole=skinGlass*(1.-smoothstep(.2,.5,wearBurn(vWear.w)));
  vec3 v=normalize(vViewPosition),away=reflect(-v,normal),to=inverseTransformDirection(away,viewMatrix),w=inverseTransformDirection(-v,viewMatrix),d=normalize(w*vFacing);
  vec3 here=cameraPosition+w*length(vViewPosition);float slide=(here.x+here.z)*.031;
  vec3 dome=textureCubeUV(envMap,envMapRotation*vec3(0.,1.,0.),1.).rgb*envMapIntensity,lit=dome;
  #if NUM_DIR_LIGHTS > 0
  lit+=directionalLights[0].color*max(0.,inverseTransformDirection(directionalLights[0].direction,viewMatrix).y)*.318;
  #endif
  vec3 clear=textureCubeUV(envMap,envMapRotation*to,.05).rgb*envMapIntensity;skyline=skylineOf(here,to);vec3 seen=aroundOf(to,clear,lit,slide);skyline.x=-1.;
  #if NUM_RECT_AREA_LIGHTS > 9
  bool night=streetLit();if (night) {streetLight(vec3(0.),-vViewPosition,normal);seen=nightOf(to,streetAbout.rgb,slide);}
  #endif
  vec3 share=EnvironmentBRDF(normal,v,vec3(.085),1.,.055);
  vec3 through=textureCubeUV(envMap,envMapRotation*normalize(w+vec3(0.,.2,0.)),.4).rgb*envMapIntensity;
  vec3 room=cabinOf(vAt+d*.01,d,vWho,through,lit,slide+1.7);
  #if NUM_RECT_AREA_LIGHTS > 9
  if (!night)
  #endif
  paneOwn=whole; // the standard light would lay the open sky over the pane: it is kept out (material.js), what stands there is in here
  totalEmissiveRadiance+=(seen*share+room*(1.-share))*whole;
}
#endif
`;
