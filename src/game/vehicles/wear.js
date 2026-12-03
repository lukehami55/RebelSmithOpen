// What a vehicle's body goes through: crushed ends and sides, soot, rust, blown glass. GLSL shared
// by the fleet and the player's car. wear = front, rear, side (+left), burn; edge = z and x, -1..1 over the body.
export const WEAR_VERTEX=/* glsl */`
vec3 wearCrush(vec3 p,vec2 e,vec4 w) {
  if (dot(w,w)<1e-6) return p;
  float n1=sin(p.x*6.3+p.y*9.1+p.z*2.2)*.6+sin(p.x*13.7-p.y*5.3+p.z*7.9)*.4;
  float n2=sin(p.x*8.9-p.z*6.1+p.y*3.7)*.6+sin(p.y*15.1+p.x*11.3)*.4;
  float f=w.x*smoothstep(.42,1.,e.x),r=w.y*smoothstep(.42,1.,-e.x);
  float s=abs(w.z)*smoothstep(.5,1.,e.y*sign(w.z))*(1.-e.x*e.x*.8);
  p.z+=-f*(.36+.17*n1)+r*(.33+.15*n1);
  p.y+=(f+r)*(.075*n2-.045);
  p.x+=-sign(w.z)*s*(.17+.07*n1)+(f+r)*.05*n2;
  p+=w.w*vec3(.018*n2,.022*n1-.04*smoothstep(.2,.0,abs(e.x))*smoothstep(1.,1.5,p.y),.02*n1);
  return p;
}
`;
export const WEAR_FRAGMENT=/* glsl */`
float wearHash(vec3 p) {p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float wearNoise(vec3 p) {
  vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(mix(wearHash(i),wearHash(i+vec3(1,0,0)),f.x),mix(wearHash(i+vec3(0,1,0)),wearHash(i+vec3(1,1,0)),f.x),f.y),
    mix(mix(wearHash(i+vec3(0,0,1)),wearHash(i+vec3(1,0,1)),f.x),mix(wearHash(i+vec3(0,1,1)),wearHash(i+vec3(1,1,1)),f.x),f.y),f.z);
}
// Bare metal where it is crushed, then soot, grey ash and rust where it burned.
void wearSurface(vec3 p,vec2 e,vec4 w,bool glass,inout vec3 c,inout float rough,inout float metal) {
  float n=wearNoise(p*5.3),fine=wearNoise(p*23.);
  float hurt=clamp(w.x*smoothstep(.3,.95,e.x)+w.y*smoothstep(.3,.95,-e.x)+abs(w.z)*smoothstep(.4,1.,e.y*sign(w.z)),0.,1.);
  float scratch=smoothstep(.95-hurt*.5,1.,n*.6+fine*.4+hurt*.25);
  if (!glass) {
    c=mix(c,vec3(.17,.165,.16)*(.6+.6*fine),scratch*.85);
    c*=1.-.35*hurt*smoothstep(.4,.8,n);
    rough=mix(rough,.6,hurt*.6);
  } else if (hurt>.25) {
    float web=smoothstep(.78,.9,wearNoise(p*vec3(31.,31.,31.))+.25*hurt);
    c=mix(c,vec3(.32,.34,.35),web*.8);rough=mix(rough,.55,web);
  }
  if (w.w>.001) {
    float b=smoothstep(.0,.65,w.w+(n-.5)*.5);
    // Bare steel that has been red hot: dull brown running into grey over whole panels, black low down and where smoke lay.
    float broad=wearNoise(p*vec3(.9,1.3,.7)+7.),streak=wearNoise(p*vec3(6.,1.2,6.));
    vec3 burnt=mix(vec3(.082,.046,.03),vec3(.118,.11,.102),smoothstep(.15,.85,broad))*(.82+.2*fine+.16*streak);
    burnt=mix(burnt,vec3(.016,.0155,.015),clamp(.62*smoothstep(1.05,.2,p.y)+.3*(n-.35),0.,.85));
    c=mix(c,glass?vec3(.004):burnt,b);
    rough=mix(rough,.95,b);metal*=1.-b;
  }
}
`;
