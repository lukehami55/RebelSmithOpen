import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

// Coordinates relative to the baked hat and pack anchors. Each assembly is
// instanced across all five rigs; no separate meshes for individual fittings.
function pieces() {
  const parts=[];
  function add(g,tint,x,y,z,rx=0,ry=0,rz=0) {
    const shape=g.index?g.toNonIndexed():g;
    shape.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z);
    const rgb=new T.Color(tint),colors=new Float32Array(shape.attributes.position.count*3);
    for(let i=0;i<colors.length;i+=3) rgb.toArray(colors,i);
    shape.setAttribute('color',new T.BufferAttribute(colors,3));
    parts.push(shape);
  }
  function pad(c,x,y,z,w,h,d,...angles) {
    add(new RoundedBoxGeometry(w,h,d,1,.005),c,x,y,z,...angles);
  }
  return {add,pad,parts};
}

export function workHelmet() {
  const {add,pad,parts}=pieces();
  const shell=0xb46d1a,edge=0x65391a,tape=0xd4ceab;
  add(new T.SphereGeometry(1,24,9,0,Math.PI*2,0,1.62).scale(.118,.11,.147),shell,0,-.007,0);
  add(new T.CylinderGeometry(.122,.133,.018,28).scale(1,1,1.27),edge,0,-.013,.009);
  add(new T.CylinderGeometry(.133,.134,.007,28).scale(1,1,1.31),shell,0,-.017,.01);
  for(const x of [-.043,0,.043]) {
    const r=x?.1:.112;
    add(new T.SphereGeometry(1,14,7,0,Math.PI*2,0,1.52).scale(.013,r,.135),edge,x,0,0);
  }
  for(const s of [-1,1]) {
    pad(tape,s*.093,.009,.079,.055,.017,.009,0,s*.97);
    pad(0x322d27,s*.108,-.045,.002,.026,.061,.042,.27);
    pad(edge,s*.112,-.04,.001,.028,.045,.037,.27);
  }
  return parts;
}

export function breathingMask() {
  const {add,pad,parts}=pieces();
  const rubber=0x232825,lens=0x879888,metal=0x756952;
  add(new T.SphereGeometry(1,18,12).scale(.095,.084,.076),rubber,0,-.119,.084);
  for(const s of [-1,1]) {
    const x=s*.042;
    for(const [r,z,c] of [[.044,.119,rubber],[.037,.124,metal],[.033,.13,0x29352e]]) {
      add(new T.CylinderGeometry(r,r,.019,18),c,x,-.057,z,Math.PI/2,s*.19);
    }
    pad(lens,x,-.043,.141,.031,.004,.003,0,0,.27);
    for(const h of [-.073,-.123]) pad(rubber,s*.089,h,.034,.013,.02,.151,-s*.07);
  }
  for(let j=0;j<6;j++) add(new T.CylinderGeometry(.039,.039,.012,16),
    j%2?metal:rubber,-.021,-.135-.002*j,.151+j*.009,1.37,-.14);
  add(new T.CylinderGeometry(.034,.034,.012,18),rubber,-.022,-.147,.206,1.37,-.14);
  for(let j=-2;j<=2;j++) pad(metal,-.023,-.148+.009*j,.214+.002*j,.052-.003*j*j,.002,.002,0,-.14);
  return parts;
}

export function tornCollar() {
  const {add,pad,parts}=pieces();
  const olive=0x57503d;
  for(let i=0;i<4;i++) {
    add(new T.TorusGeometry(.128+i*.011,.029,7,24).scale(1,.89,1),i%2?0x37382c:olive,
      0,.321-.023*i,.229,1.57,.05*i,.13-i*.08);
  }
  for(const s of [-1,1]) {
    pad(olive,s*.142,.221,.232,.093,.108,.221,-.13,0,-s*.26);
    pad(0xb3ae88,s*.145,.256,.237,.026,.068,.231,-.13,0,-s*.26);
  }
  pad(0x303628,.044,.11,.031,.256,.285,.13,.16,0,.15);
  pad(olive,.04,.141,-.039,.233,.137,.055,.16,0,.15);
  for(const x of [-.026,.114]) pad(0x191d17,x,.111,-.068,.034,.141,.022,.16,0,.15);
  return parts;
}

// Continuous bind-space variation keeps the marks attached during an attack.
export const INFECTED_PARS=/* glsl */`
float mottling(vec3 p) {
  vec3 i=floor(p),u=fract(p);
  u=u*u*(3.-2.*u);
  vec4 v=dot(i,vec3(1.,37.,83.))+vec4(0.,1.,37.,38.);
  vec4 a=fract(v*.1031),b=fract((v+83.)*.1031);
  a*=a+33.33;b*=b+33.33;
  vec4 f=mix(fract(a*(a+a)),fract(b*(b+b)),u.z);
  return mix(mix(f.x,f.y,u.x),mix(f.z,f.w,u.x),u.y);
}
`;

export const INFECTED_SKIN=/* glsl */`
  vec3 p=vRot.xyz;
  float id=abs(vRot.w),role=mod(id,4.);
  vec3 q=p+fract(id*.3819)*23.;
  float mud=mottling(q*13.);
  float noise=mottling(q*53.);
  float grain=mottling(q*227.);
  vec3 base=diffuseColor.rgb;
  float grey=dot(base,vec3(.26,.64,.1));
  float stain=.61*mud+.26*noise+.13*grain;
  float bruise=smoothstep(.51,.72,stain);
  float raw=smoothstep(.72,.87,stain);
  vec3 skin=mix(base,vec3(.79,.87,.69)*grey,.77);
  skin=mix(skin,vec3(.094,.032,.027),bruise*.76);
  skin*=.67+.44*grain;
  vec3 cloth=base*.63+vec3(.018,.019,.017);
  float reflective=0.;
  if(role<1.5 && p.y>-.73 && abs(p.x)<.24) {
    float front=step(.118,p.z);
    float x=abs(p.x+.009*(noise-.5));
    float hem=smoothstep(-.73,-.68,p.y+noise*.034);
    float neck=smoothstep(.015,.033,x+(p.y+.5)*-.38);
    float vest=hem*mix(1.,neck,front)*(1.-smoothstep(.163,.213,x));
    float stripe=min(abs(x-.099),abs(p.y+.572));
    float tape=(1.-smoothstep(.015,.021,stripe))*smoothstep(.25,.43,grain+.28*mud);
    vec3 dye=role<.5?vec3(.052,.109,.113):vec3(.55,.119,.024);
    cloth=mix(cloth,mix(dye,vec3(.61,.62,.49),tape),vest*.94);
    reflective=tape*vest;
  }
  cloth*=.66+.22*noise+.23*grain;
  cloth*=1.-.26*pow(.5+.5*sin(88.*p.y+5.*mud+3.*sin(21.*p.x)),4.);
  cloth=mix(cloth,vec3(.057,.015,.009),bruise*.88);
  base=mix(skin,cloth,vFabric);
  base=mix(base,vec3(.022,.009,.006),raw);
  if(vRot.w<0.) base=mix(base,vec3(.085,.025,.012),.48);
  float face=smoothstep(.13,.18,p.z)*(1.-smoothstep(.073,.108,abs(p.x)));
  vec2 offset=vec2(abs(p.x)-.032,p.y+.122+.09*(abs(p.x)-.032));
  float eye=length(offset*vec2(.88,1.69));
  float socket=1.-smoothstep(.013,.049,eye);
  float mouthY=p.y+.19+.003*sin(99.*p.x)+.008*(mud-.5);
  float mouth=length(vec2(p.x,1.71*mouthY));
  float jaw=(1.-smoothstep(.029,.05,mouth))*face;
  float teeth=smoothstep(.2,.35,fract((p.x+.1)*112.))*(1.-smoothstep(.004,.011,abs(abs(mouthY)-.012)));
  base*=1.-.93*face*socket;
  base=mix(base,vec3(.013,.004,.003)+teeth*vec3(.28,.222,.13)*(.5+noise),jaw);
  ember=face*(1.-smoothstep(.003,.01,eye)+.032*socket);
  diffuseColor.rgb=base;
  rotGloss=mix(.78,.39,raw+socket*.18)-.4*reflective;
`;
