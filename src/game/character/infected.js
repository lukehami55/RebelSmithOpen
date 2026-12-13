import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

// Coordinates relative to the baked hat and pack anchors. Each assembly is
// instanced across all five rigs; no separate meshes for individual fittings.
export function pieces() {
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
    // A fractured pane on one side, a deep-set amber glint behind the other.
    if(s>0) {
      for(const [dx,dy,angle] of [[-.008,.001,-.32],[.002,-.013,.96],[.009,.002,-.86]])
        pad(0xb1a88a,x+dx,-.058+dy,.142,.002,.023,.002,0,.18,angle);
    } else {
      add(new T.SphereGeometry(.009,10,6).scale(1,.69,.5),0xff6b13,x,-.063,.141);
    }
    add(new T.TorusGeometry(.036,.0024,5,20),metal,x,-.057,.136,0,s*.19);
    pad(metal,s*.09,-.083,.08,.017,.026,.033,-s*.12);
    for(const h of [-.073,-.123]) pad(rubber,s*.089,h,.034,.013,.02,.151,-s*.07);
  }
  for(let j=0;j<6;j++) add(new T.CylinderGeometry(.039,.039,.012,16),
    j%2?metal:rubber,-.021,-.135-.002*j,.151+j*.009,1.37,-.14);
  add(new T.CylinderGeometry(.034,.034,.012,18),rubber,-.022,-.147,.206,1.37,-.14);
  for(let j=-2;j<=2;j++) pad(metal,-.023,-.148+.009*j,.214+.002*j,.052-.003*j*j,.002,.002,0,-.14);
  return parts;
}

// A lost recovery crew. Broken harness, inspection tag, rolled blanket and
// two trailing webbing ends follow the baked chest rather than world axes.
export function salvageRig() {
  const {pad,add,parts}=pieces();
  const canvas=0x463d32,edge=0x261f1b,leather=0x734330,tape=0xc2ad79,brass=0xa5814c;
  pad(edge,0,.136,.062,.325,.38,.186,.08);
  pad(canvas,0,.156,-.014,.293,.317,.114,.09);
  pad(leather,.009,.119,-.074,.249,.172,.061,.12,0,-.055);
  for(const s of [-1,1]) {
    // The loops run over each shoulder, narrowing across the chest.
    const strap=new T.CatmullRomCurve3([[.11,-.013,.019],[.126,.248,.052],[.132,.319,.182],
      [.139,.296,.279],[.125,.216,.343],[.093,.105,.377],[.125,-.024,.338],[.156,-.072,.225],[.129,-.048,.069]]
      .map(([x,y,z])=>new T.Vector3(x*s,y,z)),true);
    for(const [dx,tint,r] of [[0,canvas,.017],[-.018,edge,.006],[.018,edge,.006]]) {
      add(new T.TubeGeometry(strap,22,r,6,true),tint,dx,0,0);
    }
    pad(tape,s*.129,.225,.359,.033,.077,.009,-.3,0,-s*.28);
    pad(brass,s*.103,.136,.388,.051,.052,.015,-.11,0,-s*.27);
    pad(edge,s*.103,.136,.397,.031,.033,.005,-.11,0,-s*.27);
    pad(leather,s*.12,.017,.374,.027,s>0?.18:.106,.01,.19,0,s*.2);
    pad(edge,s*.088,.152,-.106,.023,.279,.012,.09);
    pad(brass,s*.088,.094,-.12,.031,.032,.013);
  }
  add(new T.CylinderGeometry(.061,.061,.374,18),0x595238,0,.298,-.006,.11,0,1.48);
  for(const s of [-1,1]) add(new T.CylinderGeometry(.064,.064,.025,18),edge,s*.093,.29+s*.01,-.006,.11,0,1.48);
  pad(edge,-.063,.069,.386,.08,.103,.015,.03,0,-.23);
  pad(0xc9bd98,-.063,.066,.396,.069,.081,.007,.03,0,-.23);
  for(let i=0;i<3;i++) pad(canvas,-.064-i*.003,.068-i*.013,.401,.044,.004,.002,0,0,-.23);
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
  if(role>2.5) {
    float seam=abs(p.x+.007*sin(p.y*24.));
    float placket=1.-smoothstep(.007,.016,seam);
    float piping=1.-smoothstep(.008,.014,abs(p.y+.527+.04*p.x+.012*noise));
    cloth=mix(cloth,vec3(.19,.078,.041)*(.55+noise),.78);
    cloth*=1.-.62*placket;
    cloth+=vec3(.34,.24,.13)*piping*smoothstep(.24,.54,grain);
  }
  cloth*=.66+.22*noise+.23*grain;
  cloth*=1.-.26*pow(.5+.5*sin(88.*p.y+5.*mud+3.*sin(21.*p.x)),4.);
  cloth=mix(cloth,vec3(.057,.015,.009),bruise*.88);
  base=mix(skin,cloth,vFabric);
  base=mix(base,vec3(.022,.009,.006),raw);
  if(vRot.w<0.) {
    float band=min(abs(p.y+.512),abs(p.y+1.41));
    vec3 soot=mix(vec3(.028,.025,.021),vec3(.24,.078,.025),smoothstep(.32,.76,mud));
    vec3 stripe=mix(vec3(.68,.59,.32),vec3(.25,.082,.018),smoothstep(.013,.02,band));
    base=mix(soot,stripe,(1.-smoothstep(.037,.042,band))*smoothstep(.22,.62,stain));
    base*=.54+.66*grain;
  }
  float face=smoothstep(.13,.18,p.z)*(1.-smoothstep(.073,.108,abs(p.x)));
  vec2 offset=vec2(abs(p.x)-.032,p.y+.122+.09*(abs(p.x)-.032));
  float eye=length(offset*vec2(.88,1.69));
  float socket=1.-smoothstep(.013,.049,eye);
  float mouthY=p.y+.19+.003*sin(99.*p.x)+.008*(mud-.5);
  float mouth=length(vec2(p.x,1.71*mouthY));
  float jaw=(1.-smoothstep(.029,.05,mouth))*face;
  float teeth=smoothstep(.2,.35,fract((p.x+.1)*112.))*(1.-smoothstep(.003,.009,abs(abs(mouthY)-.011)))*smoothstep(.14,.48,noise);
  float hollow=1.-smoothstep(.01,.041,length(vec2(abs(p.x)-.047,p.y+.163)));
  float cracks=smoothstep(.7,.87,noise)*smoothstep(.39,.68,grain);
  float brow=1.-smoothstep(.005,.017,abs(offset.y-.016-.19*offset.x));
  float veins=(1.-smoothstep(.005,.057,abs(noise-.48)))*smoothstep(.24,.73,mud);
  base*=1.-face*clamp(.93*socket+.54*hollow+.41*cracks+.26*brow+.49*veins,0.,.97);
  base=mix(base,vec3(.013,.004,.003)+teeth*vec3(.28,.222,.13)*(.5+noise),jaw);
  ember=face*(1.-smoothstep(.003,.011,eye)+.049*socket)*(.84+.16*noise);
  diffuseColor.rgb=base;
  rotGloss=mix(.78,.39,raw+socket*.18)-.4*reflective;
`;
