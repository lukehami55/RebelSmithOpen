// The helicopter the player goes up in: a light utility machine as long as a bus is, its cabin open on both sides. Made here, of
// sections along its length. Its own way ahead is +z, its left +x, up +y; it stands on its skids at y 0. Metres.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {cabinMaterial,doorRing,fittings,pilot} from './cabin.js';

/** Where the eye is of someone who sits in it, and of someone who leans out of its left door: left, up, ahead. */
export const SEAT=[.5,1.72,-.12],LEAN=[1.62,1.66,-.12];
/** Where the player sits through the fight, about: ship.js puts the eye where the door frames the picture. */
export const WATCH=[-.02,1.5,-.02];
/** Metres its blades reach, and how high they turn. */
export const ROTOR=5.25,MAST=3.42;
/** The opening in its side: from z to z, from y to y. */
const DOOR={back:-.95,front:.75,low:.80,high:2.22};
const LIME=[.42,.92,.02],GRAPHITE=[.052,.057,.064],BLACK=[.018,.019,.021],GREY=[.16,.165,.17],SEATS=[.085,.078,.066],LINING=[.125,.13,.124];

// Its sections: z, the height of the middle, half its breadth, half its height, how square it is.
const SHAPE=[[3.06,1.14,.03,.03,2],[2.98,1.15,.30,.22,2.1],[2.76,1.18,.56,.43,2.2],[2.36,1.26,.80,.66,2.4],[1.9,1.36,.95,.84,2.7],[1.44,1.43,1.03,.95,3],[1.34,1.44,1.04,.965,3.1],[.86,1.45,1.06,.98,3.3],[.75,1.45,1.06,.98,3.3],[-.1,1.45,1.06,.98,3.3],[-.95,1.45,1.06,.98,3.3],[-1.07,1.45,1.055,.98,3.3],[-1.62,1.47,1.0,.95,3],
  [-2.2,1.58,.84,.79,2.7],[-2.8,1.74,.60,.55,2.4],[-3.4,1.86,.41,.385,2.2],[-4.4,1.95,.30,.29,2],[-6,2.07,.225,.225,2],[-7.6,2.19,.15,.16,2],[-7.74,2.2,.03,.03,2]];
const ROWS=[-1,-.985,-.93,-.82,-.663,-.45,-.2,.05,.3,.55,.786,.88,.955,.99,1];

const RED=1.93,GREEN=1.838; // how high the lamps by the door sit
const paint=(g,[r,gr,b])=>{const n=g.attributes.position.count,c=new Float32Array(n*3);for (let i=0;i<n;i++) c.set([r,gr,b],i*3);g.setAttribute('color',new THREE.BufferAttribute(c,3));g.deleteAttribute('uv');return g.index?g.toNonIndexed():g;};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const box=(w,h,d,x,y,z,c)=>paint(new THREE.BoxGeometry(w,h,d).translate(x,y,z),c);
const tube=(points,r,c,n=24,m=8)=>paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),n,r,m),c);
const join=list=>{const g=mergeGeometries(list);for (const q of list) q.dispose();return g;};

/** A skin over sections: every point of it, and which of its panels are what (kind(i along,row,side) -> name or null for none). */
function loft(shape,rows,kind,{grow=0,flip=false}={}) {
  const P=[],W=rows.length*2-2,index={};
  for (const [z,cy,w,h,n] of shape) {
    const half=rows.map(v=>[(w+grow)*(1-Math.abs(v)**n)**(1/n),cy+(h+grow)*v]);
    for (const [x,y] of half) P.push(x,y,z);
    for (let k=rows.length-2;k>0;k--) P.push(-half[k][0],half[k][1],z);
  }
  const all=[];
  for (let i=0;i<shape.length-1;i++) for (let j=0;j<W;j++) {
    const side=j<rows.length-1?1:-1,row=side>0?j:W-1-j,a=i*W+j,b=i*W+(j+1)%W,c=a+W,d=b+W,tri=flip?[a,b,c,b,d,c]:[a,c,b,b,c,d],name=kind(i,row,side);
    all.push(...tri);
    if (name) (index[name] ??= []).push(...tri);
  }
  const whole=new THREE.BufferGeometry();
  whole.setAttribute('position',new THREE.Float32BufferAttribute(P,3));whole.setIndex(all);whole.computeVertexNormals();
  return Object.fromEntries(Object.entries(index).map(([name,list])=>{const g=new THREE.BufferGeometry();g.setAttribute('position',whole.attributes.position);g.setAttribute('normal',whole.attributes.normal);g.setIndex(list);return [name,g.toNonIndexed()];}));
}
const at=z=>SHAPE.findIndex(s=>s[0]===z);
/** How far out its skin is at a height, where its door is. */
export function skinAt(y) {const [,cy,w,h,n]=SHAPE[at(-.1)];return w*(1-Math.min(1,Math.abs((y-cy)/h))**n)**(1/n);}
function panel(i,row,side) {
  const from=SHAPE[i][0],to=SHAPE[i+1][0],lo=ROWS[row],hi=ROWS[row+1];
  if (from<=DOOR.front && to>=DOOR.back && lo>=-.663 && hi<=.786) return null;
  if (from<=2.76 && to>=1.44 && lo>=.05 && hi<=.955) return 'glass';
  if (from===1.34 && to===.86 && lo>=-.2 && hi<=.786) return 'glass';
  if (from===-1.07 && to===-1.62 && lo>=.05 && hi<=.786) return 'glass';
  return 'body';
}
/** A stripe along its side, a finger's breadth over the skin. */
function stripe() {
  const rows=[-1,-.56,-.47,1],strips=[];
  for (const [a,b] of [[2.98,.75],[-.95,-7.6]]) {
    const {band}=loft(SHAPE.slice(at(a),at(b)+1),rows,(i,row)=>row===1?'band':null,{grow:.006});
    strips.push(paint(band,LIME));
  }
  return strips;
}

export function createHelicopter(scene) {
  const object=new THREE.Group();
  object.name='helicopter';object.visible=false;object.rotation.order='YXZ';
  const {body,glass}=loft(SHAPE,ROWS,panel),inner=loft(SHAPE.slice(1,at(-2.2)+1),ROWS,(i,row,side)=>panel(i+1,row,side)==='body'?'lining':null,{grow:-.045,flip:true}).lining;
  // The engine on its back, and what carries the blades.
  const back=[[1.16,2.42,.02,.02,2],[1.05,2.46,.30,.10,2.3],[.55,2.55,.48,.26,2.6],[-.2,2.62,.55,.37,2.8],[-1.2,2.62,.55,.38,2.8],[-2,2.52,.46,.33,2.6],[-2.7,2.34,.27,.24,2.2],[-3.1,2.24,.05,.05,2]],{hump}=loft(back,ROWS,()=>'hump');
  const fin=new THREE.Shape([[-6.55,2.2],[-7.35,2.28],[-8.12,3.72],[-7.62,3.76],[-6.95,2.75]].map(p=>new THREE.Vector2(...p))),low=new THREE.Shape([[-6.9,2.05],[-7.5,2.12],[-7.82,1.42],[-7.5,1.38]].map(p=>new THREE.Vector2(...p)));
  const flat=(shape,w)=>paint(new THREE.ExtrudeGeometry(shape,{depth:w,bevelEnabled:true,bevelSize:.02,bevelThickness:.02,bevelSegments:1}).translate(0,0,-w/2).rotateY(-Math.PI/2),GRAPHITE);
  const legs=[];
  for (const side of [1,-1]) {
    legs.push(tube([[side*1.16,.3,2.62],[side*1.16,.1,2.42],[side*1.16,.05,2.1],[side*1.16,.05,0],[side*1.16,.05,-2]],.05,BLACK,40));
    for (const z of [1.35,-1.2]) legs.push(tube([[side*.42,.52,z],[side*.8,.46,z],[side*1.08,.24,z],[side*1.16,.06,z]],.042,BLACK));
    legs.push(box(.26,.03,.9,side*1.24,.36,-.1,BLACK),box(.04,.3,.05,side*1.17,.22,.25,BLACK),box(.04,.3,.05,side*1.17,.22,-.45,BLACK)); // the step
  }
  const shell=new THREE.Mesh(join([paint(body,GRAPHITE),paint(hump,GRAPHITE),...stripe(),flat(fin,.07),flat(low,.06),box(1.9,.045,.42,0,2.1,-6.25,GRAPHITE),box(.045,.42,.5,.95,2.14,-6.27,LIME),box(.045,.42,.5,-.95,2.14,-6.27,LIME),
    paint(new THREE.CylinderGeometry(.07,.09,.62,12).translate(0,3.12,-.1),BLACK),paint(new THREE.CylinderGeometry(.21,.21,.13,16).translate(0,MAST,-.1),BLACK),
    ...[1,-1].map(s=>paint(new THREE.CylinderGeometry(.11,.13,.55,14,1,true).rotateX(Math.PI/2).rotateY(s*.5).translate(s*.42,2.66,-2.05),BLACK)),
    paint(new THREE.CylinderGeometry(.05,.05,.3,10).rotateZ(Math.PI/2).translate(.2,2.32,-7.45),BLACK),...legs]),
    new THREE.MeshStandardMaterial({vertexColors:true,metalness:.42,roughness:.33,envMapIntensity:1.1}));
  const inner_=cabinMaterial({door:DOOR,skin:skinAt});
  // Inside: the lining, the floor, the wall behind the front seats, a bench, the panel, the frame of the door and a handle to hold.
  const frame=[];
  for (const s of [1,-1]) {
    frame.push(...doorRing({side:s,skin:skinAt,...DOOR}));
    frame.push(box(.10,.03,1.62,s*.93,.795,-.1,GREY),tube([[s*.80,DOOR.high+.05,-1.16],[s*.862,DOOR.high+.062,-1.1],[s*.862,DOOR.high+.062,.88],[s*.80,DOOR.high+.05,.94]],.042,[.05,.052,.05],40,16));
    // The handle by the post: worn metal, a grip of rubber on it, bolted on by two feet.
    frame.push(tube([[s*.955,1.10,.815],[s*.90,1.115,.80],[s*.866,1.17,.795],[s*.866,1.21,.795],[s*.866,1.3,.795],[s*.866,1.4,.795],[s*.866,1.5,.795],[s*.866,1.59,.795],[s*.866,1.63,.795],[s*.90,1.685,.80],[s*.95,1.70,.815]],.0125,[.36,.35,.32],48,14),tube([[s*.866,1.235,.795],[s*.866,1.4,.795],[s*.866,1.565,.795]],.0215,[.03,.03,.032],24,14));
    for (const y of [1.10,1.70]) frame.push(paint(new THREE.CylinderGeometry(.03,.03,.012,18).rotateZ(Math.PI/2).translate(s*.945,y,.812),[.3,.3,.29]));
  }
  const cabin=new THREE.Mesh(join([paint(inner,LINING),box(1.82,.06,2.75,0,.755,-.05,GREY),box(1.36,.06,.62,0,.755,1.6,GREY),...[0,1,2,3,4,5].map(k=>box(1.9,.012,.03,0,.79,-.85+k*.3,BLACK)),
    box(1.84,.86,.05,0,1.21,.84,[.15,.155,.15]),...[1,-1].flatMap(s=>[box(.5,.72,.1,s*.46,1.5,.93,SEATS),box(.28,.2,.09,s*.46,1.96,.93,SEATS),box(.5,.12,.5,s*.46,1.12,1.2,SEATS)]),
    box(1.7,.14,.5,0,1.14,-1.3,SEATS),box(1.7,.72,.12,0,1.56,-1.56,SEATS),box(1.7,.3,.42,0,.93,-1.32,BLACK),
    ...fittings(),...pilot(),box(1.3,.42,.16,0,1.24,2.16,BLACK),box(1.36,.05,.36,0,1.47,2.1,BLACK),box(.3,.5,.9,0,1.0,1.55,BLACK),...frame]),
    inner_.material);
  const screens=new THREE.Mesh(join([-.42,-.14,.14,.42].map((x,i)=>box(.22,.17,.01,x,1.28,2.075,i%2?[.05,.16,.2]:[.06,.2,.05]))),new THREE.MeshBasicMaterial({vertexColors:true}));
  const panes=new THREE.Mesh(paint(glass,[.012,.017,.02]),new THREE.MeshStandardMaterial({vertexColors:true,metalness:.65,roughness:.06,transparent:true,opacity:.8,envMapIntensity:1.35,side:THREE.DoubleSide,depthWrite:false}));
  // The blades turn too fast to be seen but as a grey round with darker streaks in it.
  const uniforms={uTurn:{value:0},uDay:{value:1}},blur=(blades,near)=>new THREE.ShaderMaterial({uniforms,transparent:true,depthWrite:false,side:THREE.DoubleSide,
    vertexShader:`varying vec2 vP;varying float vUnder;void main(){vP=uv*2.-1.;vec3 q=position;${near?'':'float r=length(vP);q.y+=.34*r*r;'}
      // From under it, inside the cabin, it is less of a disc and more of a shimmer.
      vUnder=smoothstep(5.5,2.6,distance(cameraPosition,(modelMatrix*vec4(0.,2.5,-.1,1.)).xyz));gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);}`,
    fragmentShader:`varying vec2 vP;varying float vUnder;uniform float uTurn,uDay;void main(){
      float d=length(vP),a=atan(vP.y,vP.x);if(d>1.)discard;
      float k=cos((a-uTurn*${near?'1.7':'1.'})*${(blades/2).toFixed(1)});k=pow(k*k,${near?'3.':'22.'});
      float edge=smoothstep(1.,.985,d),root=smoothstep(.03,.12,d);
      float alpha=(.075+${near?'.16':'.34'}*k)*edge*root+smoothstep(.955,.97,d)*edge*.07;
      gl_FragColor=vec4(mix(vec3(.03,.032,.035),vec3(.5,.62,.05),smoothstep(.955,.965,d)*.5)*uDay,alpha*mix(1.,.62,vUnder));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`});
  const main=new THREE.Mesh(new THREE.PlaneGeometry(ROTOR*2,ROTOR*2,28,28).rotateX(-Math.PI/2).translate(0,MAST+.08,-.1),blur(4,false)),tail=new THREE.Mesh(new THREE.PlaneGeometry(1.7,1.7).rotateY(Math.PI/2).translate(.37,2.32,-7.45),blur(2,true));
  main.renderOrder=tail.renderOrder=3;panes.renderOrder=2;
  Object.assign(shell,{castShadow:true,receiveShadow:true});Object.assign(cabin,{castShadow:true,receiveShadow:false});
  // What moves in it: a strap that hangs by the door, and the two lamps beside it as every jump door has them: red over green, wait and go. The red
  // one flashes when something is coming.
  const strap=new THREE.Mesh(join([tube([[-.018,0,0],[-.03,-.09,0],[-.016,-.165,0],[.016,-.165,0],[.03,-.09,0],[.018,0,0]].map(([z,y])=>[0,y,z]),.0075,[.30,.27,.2],28),box(.02,.026,.05,0,.002,0,BLACK)]),inner_.material);
  strap.position.set(.845,DOOR.high-.015,.69);
  const glow=new THREE.MeshBasicMaterial({color:0x2a0502}),bulb=new THREE.SphereGeometry(.033,22,14).scale(.6,1,1),lamp=new THREE.Mesh(bulb.clone().translate(.905,RED,.735),glow),leaf=new THREE.MeshBasicMaterial({color:0x011204}),lampGo=new THREE.Mesh(bulb.translate(.905,GREEN,.735),leaf);
  const ring=y=>paint(new THREE.TorusGeometry(.036,.007,10,26).rotateY(Math.PI/2).translate(.905,y,.735),[.3,.3,.29]);
  lamp.add(new THREE.Mesh(join([ring(RED),ring(GREEN),box(.012,RED-GREEN+.1,.092,.914,(RED+GREEN)/2,.735,BLACK)]),inner_.material));
  // Its light in the air about it.
  const halo=new THREE.Mesh(new THREE.PlaneGeometry(.62,.62),new THREE.ShaderMaterial({uniforms:{uOn:{value:0},uTone:{value:new THREE.Color(1,.05,.018)}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:'varying vec2 vP;void main(){vP=uv*2.-1.;vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);p.xyz*=.93;gl_Position=projectionMatrix*(p+vec4(position.xy,0.,0.));}',
    fragmentShader:`varying vec2 vP;uniform float uOn;uniform vec3 uTone;void main(){float d=length(vP),k=max(0.,1.-d);gl_FragColor=vec4(uTone*uOn*(k*k*k*.32+exp(-d*d*42.)*.9),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`}));
  halo.position.set(.88,RED,.735);halo.renderOrder=9;
  object.add(shell,cabin,screens,panes,main,tail,strap,lamp,lampGo,halo);
  object.traverse(o=>{o.frustumCulled=false;});
  scene.add(object);
  let rate=0,want=0,clock=0,swing=0,swingV=0,warn=0,sign=null,stop=0,go_=0,leant=0,shade=1,shaded=1;
  const v=new THREE.Vector3(),m=new THREE.Matrix4();
  return {
    object,
    place({x,y,z,yaw,bank=0,nose=0}) {object.position.set(x,y,z);object.rotation.set(nose,yaw,-bank);object.updateMatrixWorld();},
    /** About the player's eye: as pose says it lies, with the seat where the eye is (ship.js). */
    about(eye,{l,u,f,yaw,nose,bank}) {object.rotation.set(nose,yaw,-bank);object.position.set(0,0,0);object.updateMatrixWorld();v.set(l,u,f).applyMatrix4(object.matrixWorld);object.position.set(eye.x-v.x,eye.y-v.y,eye.z-v.z);object.updateMatrixWorld();},
    /** A place in it as it stands and leans now, in the world. */
    at([l,u,f],out={}) {v.set(l,u,f).applyMatrix4(object.matrixWorld);return Object.assign(out,{x:v.x,y:v.y,z:v.z});},
    show(on) {object.visible=on;},get shown() {return object.visible;},
    /** It throws a shadow on the town: where one can see it. */
    casts(on) {shell.castShadow=cabin.castShadow=on;},
    /** The lamp by the door: on while something is on its way. */
    warn(on) {warn=on?1:0;},
    /** The same two while a throw decides something: false red, wait; true green, go; null neither. */
    signal(go) {sign=go;},
    /** k 0…1: how much of the sun gets to it past the houses. */
    sunlit(k) {shade=k;},
    /** 0: its engine idles … 1: it flies. */
    power(k,now=false) {want=k;if (now) rate=k;},
    update(dt,day=1,sun=null) {
      clock+=dt;shaded+=(shade-shaded)*Math.min(1,dt*2.2);
      // The sun in its own measures wanders through the cabin as it turns; the blades pass over it as a slow, faint breath.
      if (sun) inner_.sun.value.copy(sun).transformDirection(m.copy(object.matrixWorld).invert());
      inner_.lit.value=shaded*(1-.07*rate*(.5+.5*Math.sin(clock*5.1)));
      // The strap hangs down whatever the ship does.
      const lean=object.rotation.x;swingV+=(-(swing+lean)*46-swingV*1.7-(lean-leant)/Math.max(dt,.004)*1.2)*dt;swing+=swingV*dt;leant=lean;strap.rotation.x=clamp(swing,-1,1)+Math.sin(clock*23)*.012*rate;
      const on=warn?(.5+.5*Math.cos(clock*11))**1.4:0;stop+=((sign===false && !warn?1:0)-stop)*Math.min(1,dt*9);go_+=((sign===true && !warn?1:0)-go_)*Math.min(1,dt*9);
      const red=Math.max(on,stop),h=halo.material.uniforms;
      glow.color.setRGB(.05+2.3*red,.008+.012*red,.004+.006*red);leaf.color.setRGB(.006+.02*go_,.055+2*go_,.02+.09*go_);
      // One of them shines at a time, and the light on what is about it is that one's.
      if (go_>red) {h.uTone.value.setRGB(.03,1,.09);halo.position.y=GREEN;} else {h.uTone.value.setRGB(1,.05,.018);halo.position.y=RED;}
      h.uOn.value=Math.max(red,go_*.8);inner_.warn.value.set(go_>red?.03:1,go_>red?.8:.035,go_>red?.07:.012).multiplyScalar(Math.max(red,go_)*.62);inner_.lampAt.value=go_>red?GREEN:RED;rate+=(want-rate)*Math.min(1,dt*.8);uniforms.uTurn.value=(uniforms.uTurn.value+dt*(13+16*rate))%(Math.PI*2*10);uniforms.uDay.value=day;},
    dispose() {scene.remove(object);object.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});},
  };
}
