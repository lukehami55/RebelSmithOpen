// The helicopter the player goes up in: a light utility machine as long as a bus is, its cabin open on both sides. Made here, of
// sections along its length. Its own way ahead is +z, its left +x, up +y; it stands on its skids at y 0. Metres.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

/** Where the eye is of someone who sits in it, and of someone who leans out of its left door: left, up, ahead. */
export const SEAT=[.5,1.72,-.12],LEAN=[1.62,1.66,-.12];
/** Metres its blades reach, and how high they turn. */
export const ROTOR=5.25,MAST=3.42;
/** The opening in its side: from z to z, from y to y. */
const DOOR={back:-.95,front:.75,low:.80,high:2.22};
const LIME=[.42,.92,.02],GRAPHITE=[.052,.057,.064],BLACK=[.018,.019,.021],GREY=[.16,.165,.17],SEATS=[.055,.05,.045];

// Its sections: z, the height of the middle, half its breadth, half its height, how square it is.
const SHAPE=[[3.06,1.14,.03,.03,2],[2.98,1.15,.30,.22,2.1],[2.76,1.18,.56,.43,2.2],[2.36,1.26,.80,.66,2.4],[1.9,1.36,.95,.84,2.7],[1.44,1.43,1.03,.95,3],[1.34,1.44,1.04,.965,3.1],[.86,1.45,1.06,.98,3.3],[.75,1.45,1.06,.98,3.3],[-.1,1.45,1.06,.98,3.3],[-.95,1.45,1.06,.98,3.3],[-1.07,1.45,1.055,.98,3.3],[-1.62,1.47,1.0,.95,3],
  [-2.2,1.58,.84,.79,2.7],[-2.8,1.74,.60,.55,2.4],[-3.4,1.86,.41,.385,2.2],[-4.4,1.95,.30,.29,2],[-6,2.07,.225,.225,2],[-7.6,2.19,.15,.16,2],[-7.74,2.2,.03,.03,2]];
const ROWS=[-1,-.985,-.93,-.82,-.663,-.45,-.2,.05,.3,.55,.786,.88,.955,.99,1];

const paint=(g,[r,gr,b])=>{const n=g.attributes.position.count,c=new Float32Array(n*3);for (let i=0;i<n;i++) c.set([r,gr,b],i*3);g.setAttribute('color',new THREE.BufferAttribute(c,3));g.deleteAttribute('uv');return g.index?g.toNonIndexed():g;};
const box=(w,h,d,x,y,z,c)=>paint(new THREE.BoxGeometry(w,h,d).translate(x,y,z),c);
const tube=(points,r,c,n=24)=>paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),n,r,8),c);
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
  // Inside: the lining, the floor, the wall behind the front seats, a bench, the panel, the frame of the door and a handle to hold.
  const W=.075,frame=[];
  for (const s of [1,-1]) {
    const x=s*1.02;
    frame.push(box(W,DOOR.high-DOOR.low,.05,x,(DOOR.high+DOOR.low)/2,DOOR.front+.02,BLACK),box(W,DOOR.high-DOOR.low,.05,x,(DOOR.high+DOOR.low)/2,DOOR.back-.02,BLACK),box(W+.03,.05,1.76,x,DOOR.low-.02,-.1,GREY),box(W+.05,.06,1.76,x-s*.03,DOOR.high+.02,-.1,BLACK));
    frame.push(tube([[s*.93,1.12,.68],[s*.9,1.16,.61],[s*.9,1.66,.61],[s*.93,1.7,.68]],.016,LIME,20));
  }
  const cabin=new THREE.Mesh(join([paint(inner,BLACK),box(1.82,.06,2.75,0,.755,-.05,GREY),box(1.36,.06,.62,0,.755,1.6,GREY),...[0,1,2,3,4,5].map(k=>box(1.9,.012,.03,0,.79,-.85+k*.3,BLACK)),
    box(1.84,.86,.05,0,1.21,.84,BLACK),...[1,-1].flatMap(s=>[box(.5,.72,.1,s*.46,1.5,.93,SEATS),box(.28,.2,.09,s*.46,1.96,.93,SEATS),box(.5,.12,.5,s*.46,1.12,1.2,SEATS)]),
    box(1.7,.14,.5,0,1.14,-1.3,SEATS),box(1.7,.72,.12,0,1.56,-1.56,SEATS),box(1.7,.3,.42,0,.93,-1.32,BLACK),
    box(1.3,.42,.16,0,1.24,2.16,BLACK),box(1.36,.05,.36,0,1.47,2.1,BLACK),box(.3,.5,.9,0,1.0,1.55,BLACK),...frame]),
    new THREE.MeshStandardMaterial({vertexColors:true,metalness:.1,roughness:.78,side:THREE.DoubleSide}));
  const screens=new THREE.Mesh(join([-.42,-.14,.14,.42].map((x,i)=>box(.22,.17,.01,x,1.28,2.075,i%2?[.05,.16,.2]:[.06,.2,.05]))),new THREE.MeshBasicMaterial({vertexColors:true}));
  const panes=new THREE.Mesh(paint(glass,[.012,.017,.02]),new THREE.MeshStandardMaterial({vertexColors:true,metalness:.65,roughness:.06,transparent:true,opacity:.8,envMapIntensity:1.35,side:THREE.DoubleSide,depthWrite:false}));
  // The blades turn too fast to be seen but as a grey round with darker streaks in it.
  const uniforms={uTurn:{value:0},uDay:{value:1},uShow:{value:1}},blur=(blades,near)=>new THREE.ShaderMaterial({uniforms,transparent:true,depthWrite:false,side:THREE.DoubleSide,
    vertexShader:'varying vec2 vP;void main(){vP=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 vP;uniform float uTurn,uDay,uShow;void main(){
      float d=length(vP),a=atan(vP.y,vP.x);if(d>1.)discard;
      float k=cos((a-uTurn*${near?'1.7':'1.'})*${(blades/2).toFixed(1)});k=pow(k*k,${near?'3.':'22.'});
      float edge=smoothstep(1.,.985,d),root=smoothstep(.03,.12,d);
      float alpha=(.075+${near?'.16':'.34'}*k)*edge*root+smoothstep(.955,.97,d)*edge*.07;
      gl_FragColor=vec4(mix(vec3(.03,.032,.035),vec3(.5,.62,.05),smoothstep(.955,.965,d)*.5)*uDay,alpha*uShow);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`});
  const main=new THREE.Mesh(new THREE.PlaneGeometry(ROTOR*2,ROTOR*2).rotateX(-Math.PI/2).translate(0,MAST+.08,-.1),blur(4,false)),tail=new THREE.Mesh(new THREE.PlaneGeometry(1.7,1.7).rotateY(Math.PI/2).translate(.37,2.32,-7.45),blur(2,true));
  main.renderOrder=tail.renderOrder=3;panes.renderOrder=2;
  Object.assign(shell,{castShadow:true,receiveShadow:true});Object.assign(cabin,{castShadow:true,receiveShadow:true});
  object.add(shell,cabin,screens,panes,main,tail);
  for (const o of object.children) o.frustumCulled=false;
  scene.add(object);
  let rate=0,want=0;
  const v=new THREE.Vector3();
  return {
    object,
    place({x,y,z,yaw,bank=0,nose=0}) {object.position.set(x,y,z);object.rotation.set(nose,yaw,-bank);object.updateMatrixWorld();},
    /** A place in it as it stands and leans now, in the world. */
    at([l,u,f],out={}) {v.set(l,u,f).applyMatrix4(object.matrixWorld);return Object.assign(out,{x:v.x,y:v.y,z:v.z});},
    show(on) {object.visible=on;uniforms.uShow.value=1;},
    /** Its blades leave the picture's upper edge without a jump. */
    fade(k) {uniforms.uShow.value=k;},get shown() {return object.visible;},
    /** 0: its engine idles … 1: it flies. */
    power(k,now=false) {want=k;if (now) rate=k;},
    update(dt,day=1) {rate+=(want-rate)*Math.min(1,dt*.8);uniforms.uTurn.value=(uniforms.uTurn.value+dt*(13+16*rate))%(Math.PI*2*10);uniforms.uDay.value=day;},
    dispose() {scene.remove(object);for (const o of object.children) {o.geometry.dispose();o.material.dispose();}},
  };
}
