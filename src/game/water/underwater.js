// The view from under the surface: water closes in with distance and dims with depth, the surface is a
// moving window of sky overhead, specks drift past. Nothing here exists until the eye goes under.
//   const under=createUnderwater({scene,camera,world,audio}); under.update(dt) after the camera is placed
import * as THREE from 'three';
import {env} from '../../render/environment.js';
import {eyeUnder} from '../../gen/water/bed-material.js';
import {carried} from '../../render/light-field.js';

const REACH=70,SPECKS=150,BOX=9;
// Body colour (linear) and how fast it closes in, per metre.
const LOOK={pool:[[.06,.30,.36],.045],ocean:[[.015,.13,.17],.085],bay:[[.03,.12,.11],.13],lake:[[.040,.095,.070],.15],pond:[[.055,.085,.040],.22],river:[[.060,.085,.050],.2],stream:[[.06,.09,.06],.2],canal:[[.05,.075,.045],.24],basin:[[.06,.08,.05],.24]};

const SURFACE={
  vertexShader:`varying vec3 vAt;void main(){vec4 p=modelMatrix*vec4(position,1.);vAt=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
  fragmentShader:`
    uniform float uTime,uLevel,uThick;uniform vec3 uBody,uSky,uSun,uSunColor;varying vec3 vAt;
    vec2 wave(vec2 p){
      vec2 s=vec2(0.);
      s+=vec2(1.,.3)*cos(dot(p,vec2(1.,.3))*1.1+uTime*1.3)*.10;
      s+=vec2(-.5,1.)*cos(dot(p,vec2(-.5,1.))*1.9-uTime*1.7)*.07;
      s+=vec2(.8,-.7)*cos(dot(p,vec2(.8,-.7))*3.7+uTime*2.6)*.06;
      s+=vec2(.2,1.)*cos(dot(p,vec2(.2,1.))*6.1+uTime*3.4)*.045;
      s+=vec2(-1.,-.2)*cos(dot(p,vec2(-1.,-.2))*9.3-uTime*4.1)*.03;
      return s;
    }
    void main(){
      vec3 view=vAt-cameraPosition;float d=length(view);view/=d;
      vec2 s=wave(vAt.xz);
      vec3 n=normalize(vec3(-s.x,1.,-s.y));
      float up=dot(view,n);
      // Beyond the critical angle the surface mirrors the water below.
      float open=smoothstep(.60,.74,up);
      vec3 sky=uSky*(.75+.5*smoothstep(.66,1.,up));
      vec3 bent=normalize(view+vec3(s.x,0.,s.y)*.9+vec3(0.,.25,0.));
      sky+=uSunColor*pow(max(0.,dot(bent,uSun)),48.)*3.2;
      vec3 c=mix(uBody*1.5+uBody*s.x*2.,sky,open);
      float fog=1.-exp(-d*uThick);
      gl_FragColor=vec4(mix(c,uBody,fog),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`};

export function createUnderwater({scene,camera,world,audio}) {
  let parts=null,saved=null,shown=false,lastY=0,ambient=null;
  const body=new THREE.Color(),tint=new THREE.Color(),sky=new THREE.Color();
  function build() {
    const dome=new THREE.Mesh(new THREE.SphereGeometry(REACH,24,16),new THREE.MeshBasicMaterial({side:THREE.BackSide,fog:false,transparent:true,depthWrite:false}));
    const surface=new THREE.Mesh(new THREE.CircleGeometry(REACH,48).rotateX(Math.PI/2),new THREE.ShaderMaterial({...SURFACE,side:THREE.DoubleSide,uniforms:{uTime:env.uTime,uLevel:{value:0},uThick:{value:.1},uBody:{value:new THREE.Color()},uSky:{value:new THREE.Color()},uSun:env.uSun,uSunColor:env.uSunColor}}));
    const g=new THREE.BufferGeometry(),p=new Float32Array(SPECKS*3);
    for (let i=0;i<p.length;i++) p[i]=(Math.sin(i*127.1)*43758.5453%1)*BOX;
    g.setAttribute('position',new THREE.BufferAttribute(p,3));
    const specks=new THREE.Points(g,new THREE.PointsMaterial({color:'#cfd8c8',size:.022,transparent:true,opacity:.35,depthWrite:false,fog:false}));
    dome.renderOrder=-3;surface.renderOrder=-2;specks.renderOrder=4;
    for (const m of [dome,surface,specks]) {m.frustumCulled=false;m.visible=false;m.castShadow=m.receiveShadow=false;scene.add(m);}
    parts={dome,surface,specks};
  }
  function update(dt,kindHint=null) {
    const c=camera.position,w=world.waterAt?.(c.x,c.z),deep=w && c.y<w.y && c.y>w.y-w.depth-.6?w.y-c.y:0;
    const on=deep>.07;
    audio?.setUnder?.(on?1:0);
    eyeUnder.value=on?1:0;
    if (!on) {
      if (shown) {
        shown=false;
        for (const m of Object.values(parts)) m.visible=false;
        scene.fog.color.copy(saved.color);scene.fog.density=saved.density;
        ambient?.color.copy(saved.ambient);
        carried[0].copy(saved.high[0]);carried[1].copy(saved.high[1]);
        saved=null;
      }
      return 0;
    }
    if (!parts) build();
    if (!shown) {
      shown=true;lastY=c.y;
      ambient=null;
      scene.traverse(o=>{if (o.isAmbientLight) ambient ??=o;});
      saved={color:scene.fog.color.clone(),density:scene.fog.density,ambient:ambient?.color.clone(),high:[carried[0].clone(),carried[1].clone()]};
      for (const m of Object.values(parts)) m.visible=true;
    } else if (!scene.fog.color.equals(tint)) {saved.color.copy(scene.fog.color);if (ambient) saved.ambient.copy(ambient.color);saved.high[0].copy(carried[0]);saved.high[1].copy(carried[1]);} // the hour changed meanwhile
    const [rgb,thick]=LOOK[kindHint ?? w.kind] ?? LOOK.lake,day=1-.93*env.uNight.value;
    const dim=day*(w.kind==='pool'?1:Math.exp(-deep*.16));
    body.setRGB(rgb[0]*dim,rgb[1]*dim,rgb[2]*dim);
    sky.copy(saved.color).multiplyScalar(.9);
    tint.copy(body);
    scene.fog.color.copy(tint);scene.fog.density=thick;
    ambient?.color.copy(tint);
    // The haze looking up (chunks.js hazeOver) is the sky above the horizon in air; in water it is the water too.
    carried[0].copy(tint);carried[1].copy(tint);
    const {dome,surface,specks}=parts,u=surface.material.uniforms;
    dome.material.color.copy(body);dome.position.copy(c);
    surface.position.set(c.x,w.y-.045,c.z); // just under the drawn surface, so it is the one seen
    u.uThick.value=thick;u.uBody.value.copy(body);u.uSky.value.copy(sky).lerp(body,.25);
    // Specks stay in the water; the box of them wraps round the eye.
    const p=specks.geometry.attributes.position,a=p.array;
    for (let i=0;i<a.length;i+=3) {
      a[i+1]+=dt*.02*(1+i%7*.1);
      for (let j=0;j<3;j++) {const o=j===0?c.x:j===1?c.y:c.z;let d=a[i+j]-o;d-=Math.round(d/(BOX))*BOX;a[i+j]=o+d;}
      if (a[i+1]>w.y-.05) a[i+1]-=BOX*.6;
    }
    p.needsUpdate=true;
    specks.material.opacity=.32*dim+.03;
    void lastY;
    return deep;
  }
  return {update,get on() {return shown;},dispose() {if (parts) for (const m of Object.values(parts)) {scene.remove(m);m.geometry.dispose();m.material.dispose();}}};
}
