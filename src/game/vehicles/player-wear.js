// The player's own car as it is used: dents and road dirt. Its panels are fine enough to bend as sheet metal does: broad
// hollows with creases across them, the light turning with the surface. GLSL; needs wear.js (WEAR_VERTEX, wearNoise).
// w = front, rear, side (+left), burn as in wear.js.
export const DENT_VERTEX=/* glsl */`
vec3 dent(vec3 p,vec4 w) {
  if (dot(w,w)<1e-6) return p;
  float burn=wearBurn(w.w),z=p.z/2.32,x=p.x/.98;
  // Long waves only: skins that lie a hand apart move together, and none comes through the other.
  float a=sin(p.x*2.7+p.y*2.1+1.3)*.6+sin(p.x*4.6-p.y*1.7+p.z*1.4)*.4,b=sin(p.z*3.1+p.y*2.4)*.6+sin(p.z*5.2-p.x*2.2+.7)*.4;
  float mid=sin(p.x*8.3+p.y*3.1-1.)*.6+sin(p.y*7.9-p.x*3.7+p.z*2.)*.4,ridge=(z-.76)/.05;
  float f=w.x*smoothstep(.4,1.05,z),r=w.y*smoothstep(.4,1.05,-z),s=abs(w.z)*smoothstep(.45,1.05,x*sign(w.z))*(1.-smoothstep(.2,.95,abs(z)));
  p.z+=-f*(.23+.11*a+.04*mid)+r*(.21+.09*a+.035*mid);
  // A hood pushed back rises in the middle; the bumper under it goes down.
  float up=smoothstep(-.1,.25,p.y);
  p.y+=f*mix(-.03,.075*(1.-x*x*.7),up)*smoothstep(.5,.75,z)*(1.-smoothstep(.85,1.05,z)*.6)+r*mix(-.02,.03,up)+w.x*up*.045*exp(-ridge*ridge)*(.6+.5*a);
  p.x+=-sign(w.z)*s*(.12+.05*b+.02*sin(p.z*7.7+p.y*4.))-(f+r)*.045*p.x;
  p+=burn*vec3(.012*b,.014*a-.04*smoothstep(.2,.0,abs(z))*smoothstep(.45,.6,p.y),.012*a);
  p.y-=.07*smoothstep(.55,.95,burn);
  return p;
}
vec3 dentNormal(vec3 p,vec3 n,vec4 w) {
  if (dot(w,w)<1e-6) return n;
  vec3 t=normalize(abs(n.y)<.9?cross(n,vec3(0.,1.,0.)):cross(n,vec3(1.,0.,0.))),b=cross(n,t),o=dent(p,w);
  vec3 q=cross(dent(p+t*.02,w)-o,dent(p+b*.02,w)-o);
  return dot(q,q)>1e-12?normalize(q)*sign(dot(q,n)+1e-9):n;
}
`;
export const DENT_FRAGMENT=/* glsl */`
float soilFilm=0.;
float dentHurt(vec3 p,vec4 w) {
  float z=p.z/2.32,x=p.x/.98;
  return clamp(w.x*smoothstep(.45,.95,z)+w.y*smoothstep(.45,.95,-z)+abs(w.z)*smoothstep(.55,1.,x*sign(w.z))*(1.-smoothstep(.3,.95,abs(z))),0.,1.);
}
float dentCrease(vec3 p) {float n=wearNoise(p*vec3(3.4,5.2,3.1)+4.);return (1.-smoothstep(.0,.11,abs(n-.5)))+.45*(1.-smoothstep(.0,.09,abs(wearNoise(p*7.3)-.52)));}
`;
/** Creases tilt the shading normal; the paint on them stays as fine as it was. */
export const DENT_NORMAL=/* glsl */`
if (dot(uWear.xyz,uWear.xyz)>1e-5) {
  float hurt=dentHurt(vWearAt,uWear),h=dentCrease(vWearAt)*.011*hurt,hx=dFdx(h),hy=dFdy(h);
  vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);
  if (hurt>.02) {
    vec3 r1=cross(sy,normal),r2=cross(normal,sx);
    float det=dot(sx,r1);
    vec3 grad=sign(det)*(hx*r1+hy*r2);
    normal=normalize(abs(det)*normal-clamp(grad,-abs(det)*.7,abs(det)*.7));
    #ifdef USE_CLEARCOAT
    clearcoatNormal=normalize(mix(clearcoatNormal,normal,.85));
    #endif
  }
}`;
/** Road film: thick on the sills and behind the wheels, thinning upward, thrown up over the tail. After roughness and metalness. */
export const SOIL_FRAGMENT=/* glsl */`
{
  vec3 q=vWearAt;
  float behind=max(smoothstep(.75,.1,abs(q.z-.55)),smoothstep(.55,.05,abs(q.z+2.))),streak=wearNoise(q*vec3(9.,1.6,5.)),fine=wearNoise(q*41.);
  float line=.2+.3*uSoil+.17*behind+.12*(streak-.5),film=(1.-smoothstep(line-.26,line+.2,q.y))*uSoil;
  film=clamp(film*(.72+.4*streak+.2*(fine-.5))+uSoil*uSoil*.09,0.,.82);
  diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.2,.17,.135),vec3(.07,.056,.043),uDamp),film);
  roughnessFactor=mix(roughnessFactor,mix(.9,.5,uDamp),film);metalnessFactor*=1.-film;
  soilFilm=film;
}`;
