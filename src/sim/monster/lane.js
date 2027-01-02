// Where it would fall, told by the town itself and not by signs: the shadow of a giant on its face lies over street, park and roofs, and the
// houses under it are lit in a deep red that breathes. Where it may fall the ground about the shadow is lit green, and no house is lit.
// Everything lies in the town as light does: what stands before it hides it.
import * as THREE from 'three';

const N=34,M=17,WIDE=17,LONG=72,BACK=5; // cells along it and across it; how far it is laid to either side, ahead and behind, metres
const GOOD=[.22,1,.12],BAD=[1,.09,.04];

export function createLane(scene,topAt) {
  const geometry=new THREE.BufferGeometry(),count=(N+1)*(M+1),position=new Float32Array(count*3),uv=new Float32Array(count*2),index=[];
  for (let j=0;j<=N;j++) for (let i=0;i<=M;i++) {uv[(j*(M+1)+i)*2]=(i/M*2-1)*WIDE;uv[(j*(M+1)+i)*2+1]=j/N*(LONG+BACK)-BACK;}
  for (let j=0;j<N;j++) for (let i=0;i<M;i++) {const a=j*(M+1)+i;index.push(a,a+M+1,a+1,a+1,a+M+1,a+M+2);}
  geometry.setAttribute('position',new THREE.BufferAttribute(position,3));geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2));geometry.setIndex(index);
  const uniforms={uTime:{value:0},uTone:{value:new THREE.Color()},uShow:{value:0},uShape:{value:0},uHit:{value:new THREE.Vector3()}};
  // Drawn a little toward the eye, so that it lies on the street and the walls and not in them.
  const near='p.xyz*=max(.9,1.-1.6/max(length(p.xyz),1.));';
  const mesh=new THREE.Mesh(geometry,new THREE.ShaderMaterial({uniforms,transparent:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-8,polygonOffsetUnits:-8,
    vertexShader:`varying vec2 vQ;varying vec3 vP;void main(){vQ=uv;vP=position;vec4 p=modelViewMatrix*vec4(position,1.);${near}gl_Position=projectionMatrix*p;}`,
    // A giant lying on its face: legs, hips, shoulders with the arms thrown out, head.
    fragmentShader:`varying vec2 vQ;varying vec3 vP;uniform float uTime;uniform vec3 uTone;uniform float uShow,uShape;
    float limb(vec2 p,vec2 a,vec2 b,float r){vec2 d=b-a;float t=clamp(dot(p-a,d)/dot(d,d),0.,1.);return length(p-a-d*t)-r;}
    void main(){
      // Only what lies: from a street to a roof the cloth would hang down the wall.
      vec3 n=normalize(cross(dFdx(vP),dFdy(vP)));if(abs(n.y)<.42)discard;
      vec2 q=vec2(abs(vQ.x),vQ.y);
      float d=min(min(limb(q,vec2(4.5,2.),vec2(3.5,25.),3.),limb(q,vec2(1.,25.),vec2(1.5,44.),6.2)),min(limb(q,vec2(6.,43.),vec2(10.4,52.),2.5),limb(q,vec2(0.,44.),vec2(0.,58.),4.1)));
      if(uShape>.5) // one that flies: tail behind it, body, neck and head, its wings half open
        d=min(min(limb(q,vec2(0.,6.),vec2(0.,34.),1.1+1.5*smoothstep(8.,34.,q.y)),limb(q,vec2(0.,35.),vec2(0.,47.),4.6)),min(limb(q,vec2(0.,47.),vec2(0.,63.),2.3),min(limb(q,vec2(3.,45.),vec2(12.4,49.),2.),max(limb(q,vec2(9.,46.),vec2(11.8,28.),3.1),-limb(q,vec2(13.,33.),vec2(6.,20.),2.4)))));
      // Its shadow is soft at the edge, and round it the ground takes the light on.
      float body=1.-smoothstep(-1.6,.9,d),breath=.82+.18*sin(uTime*2.6),end=smoothstep(${WIDE.toFixed(1)},${(WIDE-4).toFixed(1)},q.x)*smoothstep(${LONG.toFixed(1)},${(LONG-7).toFixed(1)},q.y)*smoothstep(-${BACK.toFixed(1)},0.,q.y);
      float light=(exp(-max(d,0.)*.42)*.62+.1*exp(-abs(d-.7)*1.6))*breath*end*(1.-body);
      float a=max(body*.74,light);
      gl_FragColor=vec4(mix(uTone,uTone*.02,body/max(body+light,1e-4)),a*uShow);
      if(gl_FragColor.a<.004)discard;
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`}));
  Object.assign(mesh,{name:'where it falls',frustumCulled:false,visible:false,renderOrder:5});
  // What stands under it, its walls and its roof as if a red lamp were turned on it: brightest where it would be struck, and far off no more
  // than a breath of it, so that it stays the house it is.
  const doom=new THREE.Mesh(new THREE.BufferGeometry(),new THREE.ShaderMaterial({uniforms,transparent:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4,
    vertexShader:`varying vec3 vP;void main(){vP=position;vec4 p=modelViewMatrix*vec4(position,1.);${near}gl_Position=projectionMatrix*p;}`,
    fragmentShader:`varying vec3 vP;uniform float uTime;uniform float uShow;uniform vec3 uHit;
    void main(){
      float near=exp(-dot(vP-uHit,vP-uHit)/1100.);
      gl_FragColor=vec4(vec3(1.,.055,.02)*(.7+.3*near),(.13+.37*near)*(.8+.2*sin(uTime*2.6))*uShow);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`}));
  Object.assign(doom,{name:'what it would strike',frustumCulled:false,renderOrder:6,visible:false});
  doom.geometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(9),3));
  scene.add(mesh,doom);
  /** list: [{ring,base,height}]. */
  function redden(list) {
    const P=[];
    for (const {ring,base,height} of list) {
      const y0=base-1,y1=base+height+.35;
      for (let i=0,j=ring.length-1;i<ring.length;j=i++) {
        const [ax,az]=ring[j],[bx,bz]=ring[i];
        for (const [x,z,k] of [[ax,az,0],[bx,bz,0],[ax,az,1],[ax,az,1],[bx,bz,0],[bx,bz,1]]) P.push(x,k?y1:y0,z);
      }
      const flat=ring.map(([x,z])=>new THREE.Vector2(x,z));
      for (const t of THREE.ShapeUtils.triangulateShape(flat,[])) for (const i of t) P.push(ring[i][0],y1,ring[i][1]);
    }
    doom.geometry.dispose();
    doom.geometry=new THREE.BufferGeometry();
    doom.geometry.setAttribute('position',new THREE.Float32BufferAttribute(P,3));
    doom.visible=P.length>0;
  }
  // shown: the way that counts; drawn: the one still to be seen, for one goes before the next comes.
  let lanes=[],shown=-1,drawn=-1,want=0;
  function* drape({x,z},lane) {
    const s=Math.sin(lane.yaw),c=Math.cos(lane.yaw),p=lane.points=new Float32Array(count*3);
    lane.hit=[x+s*42,z+c*42];
    for (let j=0;j<=N;j++) {
      for (let i=0;i<=M;i++) {
        const a=(i/M*2-1)*WIDE,b=j/N*(LONG+BACK)-BACK,px=x+s*b-c*a,pz=z+c*b+s*a,o=(j*(M+1)+i)*3;
        p[o]=px;p[o+1]=(topAt(px,pz)?.y ?? 0)+.5;p[o+2]=pz;
      }
      yield;
    }
  }
  function draw() {
    const l=lanes[drawn=shown];
    position.set(l.points);geometry.attributes.position.needsUpdate=true;uniforms.uTone.value.setRGB(...(l.good?GOOD:BAD));redden(l.good?[]:l.struck ?? []);uniforms.uHit.value.set(l.hit[0],(l.struck?.[0]?.base ?? topAt(...l.hit)?.y ?? 0)+12,l.hit[1]);
    uniforms.uShow.value=0;uniforms.uTime.value=0;want=1;mesh.visible=true;
  }
  return {
    /** Whose shape lies there: 'giant' or 'flyer'. */
    shape(kind) {uniforms.uShape.value=kind==='flyer'?1:0;},
    /** Lays the ways out, a few rows at a time. lanes: round.js lanesOf, judged. */
    *lay(at,list) {
      lanes=list;
      for (const l of list) yield* drape(at,l);
    },
    show(i) {
      if (!lanes[i]?.points) return;
      shown=i;
      if (drawn!==i) {if (drawn<0 || !mesh.visible) draw();else want=0;}
    },
    hide() {want=0;shown=-1;},
    clear() {want=0;shown=drawn=-1;lanes=[];uniforms.uShow.value=0;mesh.visible=doom.visible=false;},
    /** Is one of them shown? */
    get shown() {return shown>=0;},
    get good() {return lanes[shown]?.good ?? true;},
    /** Whether what is to be protected lies under the way that is shown. */
    get kept() {return Boolean(lanes[shown]?.kept);},
    /** Buildings under the way that is shown; undefined when none is. */
    get under() {return lanes[shown]?.under;},
    update(dt) {
      uniforms.uTime.value+=dt;
      const u=uniforms.uShow;
      u.value+=(want-u.value)*Math.min(1,dt*(want?5:9));
      if (!want && u.value<.012) {if (shown>=0 && shown!==drawn) draw();else {mesh.visible=doom.visible=false;drawn=-1;}}
      else if (!want && shown>=0 && shown===drawn) want=1; // back to it before it was gone
    },
    rehearse(on) {mesh.visible=doom.visible=on;},
  };
}
