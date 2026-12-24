// Windows without their glass: the teeth the frame still holds, and behind them the room, worked out on the ray through the
// opening (as gen/buildings/shaders do for whole windows). One instanced draw for all of them; none is drawn before the first breaks.
import * as THREE from 'three';

const VERTEX=/* glsl */`
{vec3 ax=instanceMatrix[0].xyz,ay=instanceMatrix[1].xyz,az=instanceMatrix[2].xyz,to=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz-cameraPosition;
vHalf=vec2(length(ax),length(ay))*.5;ax=normalize(ax);ay=normalize(ay);az=normalize(az);
vP=position.xy*2.*vHalf;vPane=vec4(aPane.xy,aPane.w,1.-smoothstep(uCap*.8,uCap-1.,uHead-aPane.z));vRoom=aRoom;vEye=vec3(dot(to,ax),dot(to,ay),dot(to,az));}
#include <project_vertex>
{vec4 nearer=projectionMatrix*vec4(mvPosition.xyz*max(.6,1.-.12/max(length(mvPosition.xyz),.5)),1.);if (nearer.w>0.) gl_Position.z=nearer.z/nearer.w*gl_Position.w;}`;
const COMMON=/* glsl */`#include <common>
varying vec2 vP;varying vec3 vEye;flat varying vec2 vHalf;flat varying vec4 vPane,vRoom; // flat: a seed that wavers in its last digit is noise once it is hashed
float paneHash(vec2 p) {return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
// How far the glass still held by one side of the frame reaches in, at t metres along it: long teeth and short, none like the next.
float teeth(float t,float side) {
  float x=t/.13+side*9.,i=floor(x),f=x-i;
  vec2 k=vec2(side*3.1,vPane.x*61.);
  float a=paneHash(vec2(i,0.)+k),b=paneHash(vec2(i+1.,0.)+k);
  a=mod(i,2.)<.5?.03+.34*a*a:.008+.04*a;b=mod(i+1.,2.)<.5?.03+.34*b*b:.008+.04*b;
  return mix(a,b,f)*(.45+1.5*paneHash(vec2(side,vPane.x*17.)));
}`;
const COLOUR=/* glsl */`#include <color_fragment>
{
  float home=vPane.z,seed=vPane.x;
  vec3 V=normalize(vEye);V.z=min(V.z,-.05);
  vec2 slope=V.xy/-V.z,p=vP+slope*vPane.y;
  if (abs(p.x)>vHalf.x || abs(p.y)>vHalf.y) discard; // the wall's own thickness
  vec2 a=p+vHalf,b=vHalf-p;
  float px=max(fwidth(vP.x),fwidth(vP.y)),d=min(min(a.x-teeth(a.y,1.),b.x-teeth(a.y,2.)),min(a.y-teeth(a.x,3.)*.8,b.y-teeth(a.x,4.)));
  float gone=smoothstep(-px*.5-.002,px*.5+.002,d),edge=(1.-smoothstep(.004,.012+px,abs(d)))*smoothstep(.05,.012,px);
  // The room: its sides, floor and ceiling where the ray meets them.
  float deep=(home>.5?3.4:4.6)+2.*paneHash(vec2(seed,2.));
  vec3 rd=V+vec3(1e-5),lo=vec3(vRoom.x,vRoom.z,-deep),hi=vec3(vRoom.y,vRoom.w,0.),ro=vec3(clamp(p,lo.xy+.001,hi.xy-.001),0.),t3=(mix(lo,hi,step(vec3(0.),rd))-ro)/rd;
  float t=min(min(t3.x,t3.y),t3.z);
  vec3 hit=ro+rd*t;
  float tone=paneHash(vec2(floor(vRoom.z*7.)+floor(seed*31.),5.)),grain=paneHash(floor(hit.xz*9.));
  vec3 wall=mix(vec3(.6,.56,.48),vec3(.5,.54,.58),tone),col;
  float day=.13+.6*exp(hit.z*.55);
  if (t==t3.y) {
    if (rd.y>0.) { // the ceiling: plaster, or tiles in a grid, some of them down
      vec2 g=hit.xz/.6,cell=floor(g),f=abs(fract(g)-.5);
      float line=smoothstep(.45,.485,max(f.x,f.y))*smoothstep(.12,.03,px*(1.-hit.z*.2)),down=step(.86,paneHash(cell+seed));
      col=home>.5?vec3(.52):mix(vec3(.5)*(1.-.45*line),vec3(.05),down);
    } else col=mix(vec3(.2,.165,.13),vec3(.24,.24,.25),step(.4,tone))*(.8+.4*grain)+.3*step(.965-.05*exp(hit.z),grain); // the floor, with the glass on it
  } else {
    col=wall*(.92+.08*step(.12,hit.y-lo.y));
    if (t==t3.z) { // the far wall: a door, and what stands against it
      float door=step(abs(hit.x-mix(lo.x,hi.x,.3+.4*seed)),.45)*step(hit.y-lo.y,2.05),low=step(hit.y-lo.y,.5+.9*paneHash(vec2(floor(hit.x*1.1+seed*9.),3.)));
      col=mix(mix(col,wall*vec3(.42,.34,.27),low*.8),vec3(.07,.065,.06),door);
    }
  }
  float corner=min(min(hit.x-lo.x,hi.x-hit.x),min(hit.y-lo.y,hi.y-hit.y));
  col*=day*(.72+.28*smoothstep(0.,.5,t==t3.z?corner:-hit.z));
  // What hung at the window: torn, blown in, to one side or both; a blind left askew.
  float has=paneHash(vec2(seed,8.));
  vec2 c=p+slope*(.1+.05*sin(p.y*3.+seed*40.));
  if (has>.42) {
    float side=has>.7?c.x-vRoom.x:vRoom.y-c.x,at=min(c.x+vHalf.x,vHalf.x-c.x),from=has>.78?at:has>.6?c.x+vHalf.x:vHalf.x-c.x;
    float wide=vHalf.x*(.24+.3*paneHash(vec2(seed,4.)))*(1.+.28*sin(c.y*2.6+seed*20.)+.12*sin(c.y*7.+seed*9.)),hem=-vHalf.y*(1.-1.3*pow(paneHash(vec2(seed,6.)),2.))+.1*sin(c.x*23.+seed*50.);
    if (from<wide && c.y>hem && home>.5) col=mix(vec3(.52,.49,.44),vec3(.36,.39,.43),paneHash(vec2(seed,1.)))*(.33+.13*sin(c.x*52.+2.*sin(c.y*3.)))*(.8+.2*c.y/vHalf.y);
    else if (home<.5) {
      float drop=vHalf.y*(1.-1.5*paneHash(vec2(seed,3.)))+(c.x/vHalf.x)*(paneHash(vec2(seed,9.))-.5)*.8;
      if (c.y>drop) {float slat=fract(c.y/.05+c.x*.3);col=mix(col,vec3(.42,.41,.39)*.42,(.55+.45*step(.42,slat))*step(paneHash(vec2(floor(c.y/.05),seed)),.86));}
    }
  }
  if (p.y>vRoom.w) col=vec3(.13,.125,.12)*(.35+.65*smoothstep(vRoom.w+.16,vRoom.w+.18,p.y)); // over the ceiling: the edge of the floor above
  col*=1.-.35*smoothstep(.35,0.,min(b.y,min(a.x,b.x))+.12);
  diffuseColor=vec4(mix(vec3(.5,.57,.6),col,gone),max(gone,edge*.55)*vPane.w);
  if (diffuseColor.a<.01) discard;
}`;

export function createPanes(scene,{detail=1}={}) {
  const cap=Math.max(24,Math.round(260*detail)),g=new THREE.PlaneGeometry(1,1),aPane=new THREE.InstancedBufferAttribute(new Float32Array(cap*4),4),aRoom=new THREE.InstancedBufferAttribute(new Float32Array(cap*4),4),uHead={value:0},uCap={value:cap};
  g.setAttribute('aPane',aPane);g.setAttribute('aRoom',aRoom);
  const material=new THREE.MeshLambertMaterial({transparent:true,depthWrite:false});
  material.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{uHead,uCap});
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aPane,aRoom;uniform float uHead,uCap;varying vec2 vP;varying vec3 vEye;flat varying vec2 vHalf;flat varying vec4 vPane,vRoom;').replace('#include <project_vertex>',VERTEX);
    s.fragmentShader=s.fragmentShader.replace('#include <common>',COMMON).replace('#include <color_fragment>',COLOUR);
  };
  material.customProgramCacheKey=()=>'game-pane-2';
  const mesh=new THREE.InstancedMesh(g,material,cap),places=new Float32Array(cap*3);
  Object.assign(mesh,{count:0,visible:false,frustumCulled:false,renderOrder:2,receiveShadow:true,name:'panes'});
  scene.add(mesh);
  const m=new THREE.Matrix4(),X=new THREE.Vector3(),Y=new THREE.Vector3(),Z=new THREE.Vector3();
  let n=0;
  return {
    /** A pane of w by h about (x,y,z) in a wall that faces (nx,nz). room: [left,right,floor,ceiling] of what is behind, in metres from its middle; reveal: how deep the glass sat. */
    add(x,y,z,nx,nz,w,h,{room=[-w*.5-.8,w*.5+.8,-h*.5-.8,h*.5+.4],reveal=.05,home=true,seed=Math.random()}={}) {
      const i=n++%cap;
      Z.set(nx,0,nz).normalize();X.set(Z.z,0,-Z.x);Y.set(0,1,0);
      m.makeBasis(X.multiplyScalar(w),Y.multiplyScalar(h),Z).setPosition(x+nx*.012,y,z+nz*.012);
      mesh.setMatrixAt(i,m);places.set([x,y,z],i*3);
      aPane.array.set([seed,reveal,n,home?1:0],i*4);aRoom.array.set(room,i*4);
      uHead.value=n;mesh.count=Math.min(n,cap);mesh.visible=true;
      mesh.instanceMatrix.needsUpdate=aPane.needsUpdate=aRoom.needsUpdate=true;
    },
    /** Take away those whose wall is gone; all of them without a test. */
    clear(test=null) {
      if (!test) {n=0;mesh.count=0;mesh.visible=false;uHead.value=0;return;}
      let any=false;
      for (let i=0;i<mesh.count;i++) if (places[i*3+1]>-1e5 && test(places[i*3],places[i*3+1],places[i*3+2])) {m.makeScale(0,0,0);mesh.setMatrixAt(i,m);places[i*3+1]=-1e6;any=true;}
      if (any) mesh.instanceMatrix.needsUpdate=true;
    },
    get shown() {let k=0;for (let i=0;i<mesh.count;i++) if (places[i*3+1]>-1e5) k++;return k;},
    dispose() {scene.remove(mesh);mesh.dispose();g.dispose();material.dispose();},
  };
}
