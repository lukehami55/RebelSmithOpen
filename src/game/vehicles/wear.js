// What a vehicle's body goes through: crushed ends and sides, panels torn off, glass gone, paint that blisters, burns off
// and leaves bare and rusting steel, a body sunk on burnt tyres. GLSL shared by the fleet and the player's car.
// wear = front, rear, side (+left), burn; edge = z and x, -1..1 over the body. The burn carries, in its whole part, which
// panels are off: w.w = burn (0..1) + 2*bits (1 bonnet, 2 boot, 4 left front door, 8 right front door, 16 left rear, 32 right
// rear, 64 windscreen) + 256*dust (0..31: what blasts have laid on it, see dust.js). Pack with packWear() and withDust() in JS.
export const PARTS={bonnet:1,boot:2,leftFront:4,rightFront:8,leftRear:16,rightRear:32,screen:64};
export const packWear=(burn,bits=0)=>Math.min(1,Math.max(0,burn))+2*bits;
export const burnOf=w=>w-2*Math.floor(w/2);
export const dustOf=w=>Math.floor(w/256)/31;
export const withDust=(w,k)=>w%256+256*Math.round(31*Math.min(1,Math.max(0,k)));
/** The burn and the panels of `to`, with the dust that lies on `w`. */
export const withBurn=(w,to)=>w-w%256+to%256;
// Read back with a hair of slack: a whole number comes through a varying a little under itself.
const UNPACK=/* glsl */`
vec3 wearParts(float w) {float d=floor((w+.02)/256.);w=max(0.,w-256.*d);float b=floor((w+.02)*.5);return vec3(max(0.,w-2.*b),b,d/31.);}
float wearBurn(float w) {return wearParts(w).x;}
`;
export const WEAR_VERTEX=/* glsl */`${UNPACK}vec3 wearCrush(vec3 p,vec2 e,vec4 w) {
  if (dot(w,w)<1e-6) return p;
  float burn=wearBurn(w.w);
  float n1=sin(p.x*6.3+p.y*9.1+p.z*2.2)*.6+sin(p.x*13.7-p.y*5.3+p.z*7.9)*.4;
  float n2=sin(p.x*8.9-p.z*6.1+p.y*3.7)*.6+sin(p.y*15.1+p.x*11.3)*.4;
  // Crumple: folds across the crushed end, deeper where the blow came.
  float fold=sin(p.z*17.+n2*2.)*.5+.5;
  float f=w.x*smoothstep(.42,1.,e.x),r=w.y*smoothstep(.42,1.,-e.x);
  float s=abs(w.z)*smoothstep(.5,1.,e.y*sign(w.z))*(1.-e.x*e.x*.8);
  p.z+=-f*(.36+.17*n1)+r*(.33+.15*n1);
  p.y+=(f+r)*(.075*n2-.045)+(f+r)*fold*.05;
  p.x+=-sign(w.z)*s*(.17+.07*n1+.05*fold)+(f+r)*.05*n2;
  // Burnt: the roof sags, panels warp, the body sits down on its rims.
  p+=burn*vec3(.018*n2,.022*n1-.04*smoothstep(.2,.0,abs(e.x))*smoothstep(1.,1.5,p.y),.02*n1);
  p.y-=.07*smoothstep(.55,.95,burn);
  return p;
}
`;
export const WEAR_FRAGMENT=/* glsl */`${UNPACK}float wearHash(vec3 p) {p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float wearNoise(vec3 p) {
  vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(mix(wearHash(i),wearHash(i+vec3(1,0,0)),f.x),mix(wearHash(i+vec3(0,1,0)),wearHash(i+vec3(1,1,0)),f.x),f.y),
    mix(mix(wearHash(i+vec3(0,0,1)),wearHash(i+vec3(1,0,1)),f.x),mix(wearHash(i+vec3(0,1,1)),wearHash(i+vec3(1,1,1)),f.x),f.y),f.z);
}
bool wearBit(float bits,float b) {return mod(floor(bits/b),2.)>.5;}
// Dust: thick on what looks up, streaked down the sides, thin on upright glass; it takes the shine with the colour.
void wearDust(vec3 p,vec3 face,float dust,bool glass,inout vec3 c,inout float rough,inout float metal) {
  float n=wearNoise(p*3.1),fine=wearNoise(p*19.),streak=wearNoise(p*vec3(9.,1.3,9.));
  float up=smoothstep(-.2,.85,face.y),lie=dust*(up*1.15+(1.-up)*(.3+.35*streak))*(.72+.4*n)+dust*(fine-.5)*.28;
  lie=clamp(lie,0.,.94)*(glass?.8:1.);
  c=mix(c,mix(vec3(.27,.245,.21),vec3(.37,.35,.315),n),lie);rough=mix(rough,.95,min(1.,lie*1.5));metal*=1.-lie;
}
// Bare metal where it is crushed; soot, blistered paint, bare steel tempered and rusting where it burned; dark holes where
// a panel or the glass is gone.
void wearSurface(vec3 p,vec2 e,vec4 w,bool glass,inout vec3 c,inout float rough,inout float metal) {
  vec3 parts=wearParts(w.w);
  float burn=parts.x,bits=parts.y;
  float n=wearNoise(p*5.3),fine=wearNoise(p*23.);
  vec3 face=normalize(cross(dFdx(p),dFdy(p)));
  float hurt=clamp(w.x*smoothstep(.3,.95,e.x)+w.y*smoothstep(.3,.95,-e.x)+abs(w.z)*smoothstep(.4,1.,e.y*sign(w.z)),0.,1.);
  float scratch=smoothstep(.95-hurt*.5,1.,n*.6+fine*.4+hurt*.25);
  if (bits>.5) { // a panel that came off: what was behind it
    float up=abs(face.y),side=abs(face.x);
    bool bonnet=wearBit(bits,1.) && e.x>.36 && up>.55 && !glass;
    bool boot=wearBit(bits,2.) && e.x<-.5 && up>.55 && !glass;
    float zone=e.x>.05?(e.y>0.?4.:8.):(e.y>0.?16.:32.);
    bool door=wearBit(bits,zone) && abs(e.x)<.5 && side>.65 && abs(e.y)>.82;
    bool screen=wearBit(bits,64.) && glass;
    if (bonnet || boot || door || screen) {
      float block=smoothstep(.45,.7,wearNoise(p*vec3(3.1,6.,3.1)));
      c=door || screen?mix(vec3(.018,.017,.016),vec3(.09,.08,.07),block*(1.-burn)):mix(vec3(.02,.02,.021),vec3(.1,.1,.105),block)*(1.-.6*burn);
      rough=.85;metal=door?0.:.4*block*(1.-burn);
      return;
    }
  }
  if (!glass) {
    c=mix(c,vec3(.17,.165,.16)*(.6+.6*fine),scratch*.85);
    c*=1.-.35*hurt*smoothstep(.4,.8,n);
    rough=mix(rough,.6,hurt*.6);
  } else if (hurt>.25 || burn>.3) {
    float web=smoothstep(.78,.9,wearNoise(p*vec3(31.,31.,31.))+.25*hurt+.4*burn);
    c=mix(c,vec3(.32,.34,.35),web*.8);rough=mix(rough,.55,web);
  }
  if (burn>.001) {
    // Fire goes from the engine and the cabin outward and from below up: where it has been longest, it is furthest on.
    float heat=burn*(1.15-.25*abs(e.x+.15))+(n-.5)*.45+.15*smoothstep(1.4,.4,p.y);
    float soot=smoothstep(.0,.35,heat),blister=smoothstep(.2,.45,heat)*(1.-smoothstep(.45,.7,heat)),bare=smoothstep(.42,.75,heat),rust=smoothstep(.72,1.05,heat);
    float broad=wearNoise(p*vec3(.9,1.3,.7)+7.),streak=wearNoise(p*vec3(6.,1.2,6.));
    // Paint first darkens and bubbles, then is gone: steel blued and straw at the edge of the bare patch, then dull brown and grey.
    c*=1.-.55*soot*smoothstep(.2,.9,1.-p.y*.5);
    c=mix(c,c*.45+vec3(.03,.025,.02),blister*smoothstep(.55,.75,fine));
    vec3 steel=mix(vec3(.21,.2,.19),vec3(.13,.115,.1),broad)*(.85+.2*streak);
    vec3 temper=mix(vec3(.2,.15,.07),vec3(.07,.08,.12),smoothstep(.45,.65,heat));
    steel=mix(temper,steel,smoothstep(.5,.62,heat));
    vec3 brown=mix(vec3(.082,.046,.03),vec3(.118,.11,.102),smoothstep(.15,.85,broad))*(.82+.2*fine+.16*streak);
    steel=mix(steel,brown,rust);
    steel=mix(steel,vec3(.016,.0155,.015),clamp(.6*smoothstep(1.05,.2,p.y)+.3*(n-.35),0.,.8)*soot);
    c=glass?mix(c,vec3(.004),soot):mix(c,steel,bare);
    rough=mix(rough,.95,max(bare,soot*.6));metal*=1.-max(bare,soot*.8);
  }
  if (parts.z>.01) wearDust(p,face,parts.z*(1.-.88*burn),glass,c,rough,metal);
}
`;
