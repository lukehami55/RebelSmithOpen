// The giant. The game says where it goes and what it does; here it is drawn, walks, strikes, bleeds embers and falls.
// The model is made by tools/creature. Distances within are those of a creature 58 m tall; `height` scales all of it.
import * as THREE from 'three';
import {createAssets} from '../../../game/assets.js';
import {prepare} from '../../../render/prepare.js';
import {Rig,clamp,smooth} from './rig.js';
import {createMotion} from './motion.js';
import {DRY,SCARS,WEAK,createCreatureMaterial,tickMaterial} from './material.js';
import {createGrain} from './grain.js';
import {createRocks} from './rocks.js';

export const REACH=27,STRIDE=13;
const TALL=58,LIT=.62; // how hot a wound stays
// What a shot can meet: name, bone and place at either end, radius.
const BODY=[
  ['head','head',0,49.3,14.3,'head',0,47.7,22.9,3.95],['neck','neck1',0,44.2,3.8,'head',0,48.1,12.7,5.9],['chest','chest',0,42.8,.6,'chest',0,36.6,1.8,9.9],
  ['belly','spine2',0,34,-.2,'spine1',0,28,-.4,9.3],['hips','hips',4.2,23.2,-3,'hips',-4.2,23.2,-3,7.8],
  ...[['L',1],['R',-1]].flatMap(([m,s])=>[['arm'+m,'arm'+m,s*11.4,40.6,3.5,'arm'+m,s*16.6,31.9,1.6,3.8],['arm'+m,'fore'+m,s*17.1,31,1.8,'hand'+m,s*20.8,18.6,7.8,3],
    ['thigh'+m,'thigh'+m,s*7.1,21.6,-2.2,'thigh'+m,s*9.2,13.6,2,4.9],['shin'+m,'shin'+m,s*9.3,12.2,2.2,'foot'+m,s*9.3,2.4,0,3.5]]),
  ...[[0,21.8,-8,6.3],[0,18.6,-13,5.4],[0,15,-17.8,4.6],[0,11.6,-22.6,3.9],[0,8.6,-27.6,3.2],[0,6.2,-32.8,2.6],[0,4.4,-38.2,2.1],[0,3.2,-43.6,1.6],[0,1.8,-53.6,1]].slice(0,-1).map((a,k,l)=>{
    const b=[[0,18.6,-13],[0,15,-17.8],[0,11.6,-22.6],[0,8.6,-27.6],[0,6.2,-32.8],[0,4.4,-38.2],[0,3.2,-43.6],[0,1.8,-53.6]][k];
    return ['tail'+k,'tail'+k,a[0],a[1],a[2],'tail'+k,...b,a[3]];
  }),
];
const COVER={chest:['coverChestL','coverChestR'],throat:['coverThroatL','coverThroatR'],kneeL:['coverKneeL'],kneeR:['coverKneeR'],back:['coverBackL','coverBackR']};
// How each plate swings aside when its place opens: degrees about up, across and ahead, and how far it lifts.
const SWING={coverChestL:[0,46,0,0,.2,.9],coverThroatL:[14,40,0,0,0,.4],coverKneeL:[-64,0,0,0,.6,1.1],coverBackL:[0,-44,0,.2,.2,-.8]};

/** The pictures' format depends on the card; without the game's own renderer a moment's context answers. */
function probe() {
  const gl=document.createElement('canvas').getContext('webgl2'),has=gl?new Set(gl.getSupportedExtensions()):new Set();
  gl?.getExtension('WEBGL_lose_context')?.loseContext();
  return {extensions:{has:name=>has.has(name)}};
}

export async function createCreature({scene,base='',quality='high',height=TALL,renderer=null}) {
  const assets=createAssets(renderer ?? probe(),{base:base+'assets/game/'}),gltf=await assets.load('creature.glb');
  assets.dispose();
  if (!gltf) throw new Error('the creature did not load');
  const object=new THREE.Group(),K=height/TALL;
  object.name='creature';object.visible=false;object.scale.setScalar(K);
  const levels=[0,1,2].map(k=>gltf.scene.getObjectByName('level'+k)),lump=gltf.scene.getObjectByName('rock'),source=levels[0].material;
  for (const t of [source.map,source.normalMap,source.roughnessMap]) if (t) t.anisotropy=quality==='low'?2:8;
  const grain=createGrain(quality==='low'?2:8),material=createCreatureMaterial(source,{grain}),loose=createCreatureMaterial(source,{still:true,grain}),look=material.userData.uniforms;
  const skeleton=levels[0].skeleton,bones=skeleton.bones,root=bones.find(b=>b.name==='root');
  root.updateWorldMatrix(true,true);
  const p=new THREE.Vector3(),rig=new Rig(bones.map(b=>({name:b.name,parent:b.parent?.isBone?b.parent.name:null,at:b.getWorldPosition(p).toArray()})));
  object.add(root);
  const sphere=new THREE.Sphere(new THREE.Vector3(0,28,-12),52);
  // one mesh: its levels of detail are stretches of one list of triangles over the same vertices
  const body=levels[0],lists=levels.map(l=>l.geometry.index),index=new Uint32Array(lists.reduce((n,l)=>n+l.count,0)),ranges=[];
  let start=0;
  for (const l of lists) {index.set(l.array,start);ranges.push([start,l.count]);start+=l.count;}
  body.geometry.setIndex(new THREE.BufferAttribute(index,1));
  body.material=material;
  Object.assign(body,{castShadow:true,receiveShadow:true,name:'creature.body'});
  body.removeFromParent();body.position.set(0,0,0);
  body.boundingSphere=body.geometry.boundingSphere=sphere;
  object.add(body);
  const rocks=createRocks(lump.geometry,loose);
  source.dispose();
  scene.add(object,rocks.mesh);

  const api={
    object,height,reach:REACH*K,stride:STRIDE*K,/** [left,right] 0..1: how far it draws an arm in before its chest, for want of room. */tight:[0,0],at:{x:0,y:0,z:0,yaw:0},hurt:0,fill:0,sea:DRY,/** Metres it still stands under the ground it comes out of. */sink:0,mouth:{x:0,y:0,z:0,dx:0,dy:0,dz:1},
    onStep:null,onStrike:null,onLand:null,
    place(x,z,yaw) {
      rocks.clear();
      motion.place(x/K,z/K,yaw,ground);
      motion.origin.y-=api.sink/K;
      object.visible=true;
      after(1/60);
    },
    update(dt,{x,z,yaw,ground:under,look:watched=null}) {
      if (under) floor=under;
      if (!(dt>0)) return;
      // long frames are walked through in short ones
      const n=Math.max(1,Math.ceil(Math.min(dt,.25)/.034)),h=Math.min(dt,.25)/n;
      const want={x:x/K,z:z/K,yaw,look:watched && {x:watched.x/K,y:watched.y/K,z:watched.z/K}};
      motion.hurt=clamp(api.hurt,0,1);motion.tight=api.tight;
      for (let i=1;i<=n;i++) {
        const t=i/n;
        motion.update(h,n===1?want:{...want,x:last.x+(want.x-last.x)*t,z:last.z+(want.z-last.z)*t});
      }
      last.x=want.x;last.z=want.z;
      motion.origin.y-=api.sink/K; // worked out anew from the ground every time
      after(dt);
    },
    act(name,opts={}) {
      if (!object.visible) return false;
      const o={...opts};
      if (opts.target) {const t=opts.target;o.target={get x() {return t.x/K;},get y() {return t.y/K;},get z() {return t.z/K;}};}
      return motion.start(name,o);
    },
    stop() {motion.stop();},
    get action() {return motion.action;},
    get progress() {return motion.progress;},
    /** Only while fire leaves its mouth. */
    get firing() {return motion.stream>.4;},
    volumes() {
      BODY.forEach((b,i)=>{
        const v=capsules[i];
        rig.carry(p,b[1],b[2],b[3],b[4]).add(motion.origin).multiplyScalar(K);v.ax=p.x;v.ay=p.y;v.az=p.z;
        rig.carry(p,b[5],b[6],b[7],b[8]).add(motion.origin).multiplyScalar(K);v.bx=p.x;v.by=p.y;v.bz=p.z;
      });
      return capsules;
    },
    weak() {
      WEAK.forEach((w,i)=>{
        const v=places[i];
        rig.carry(p,w.bone,...w.at).add(motion.origin).multiplyScalar(K);v.x=p.x;v.y=p.y;v.z=p.z;
        rig.way(p,w.bone,...w.way).normalize();v.nx=p.x;v.ny=p.y;v.nz=p.z;
      });
      return places;
    },
    setWeak(id,state) {
      const i=WEAK.findIndex(w=>w.id===id),v=places[i];
      if (!v || v.state===state) return;
      if (state==='broken' && v.state!=='broken') shed(i);
      v.state=state;
    },
    hit({part='chest',x,y,z,dx=0,dy=0,dz=0,strength=1}) {
      const l=Math.hypot(dx,dy,dz) || 1,s=Math.sin(api.at.yaw),c=Math.cos(api.at.yaw),ox=x-api.at.x,oz=z-api.at.z;
      // how far off its middle line the blow lands turns it
      const lever=clamp(((ox*c-oz*s)*(dx*s+dz*c)-(ox*s+oz*c)*(dx*c-dz*s))/l/(10*K),-1.5,1.5);
      motion.flinch(part,dx/l,dy/l,dz/l,strength,lever);
      const bone=boneOf(part,p.set(x,y,z).divideScalar(K).sub(motion.origin));
      rig.bindOf(p,bone,p);
      const k=scar++%SCARS;
      look.uScar.value[k].set(p.x,p.y,p.z,1.6+2.2*Math.sqrt(clamp(strength,.1,3)));
      look.uScarLook.value[k].set(.9,1.5);
      wounds[k]={bone,x:p.x,y:p.y,z:p.z,size:strength};
      const n=Math.round(clamp(3+strength*7,3,16));
      for (let i=0;i<n;i++) chip({x,y,z},.25+Math.random()*.55*Math.sqrt(strength),-dx/l*7*Math.random()+(Math.random()-.5)*12,4+Math.random()*9,-dz/l*7*Math.random()+(Math.random()-.5)*12);
    },
    /** Where it was struck last, the newest first, as it stands now: {x,y,z,size}. */
    wounds(most=4) {
      const out=[];
      for (let i=1;i<=Math.min(most,SCARS);i++) {const w=wounds[(scar-i+SCARS*2)%SCARS];if (w) {const q=rig.carry(new THREE.Vector3(),w.bone,w.x,w.y,w.z).add(motion.origin).multiplyScalar(K);out.push({x:q.x,y:q.y,z:q.z,size:w.size});}}
      return out;
    },
    /** Links every program (and, given the stage's view, uses each once) while nobody is looking. */
    programs(view=null) {
      prepare([object,rocks.mesh]);
      return view?.warm?view.warm():Promise.resolve();
    },
    reset() {
      motion.stop();rocks.clear();scar=0;api.hurt=0;api.fill=0;api.sea=DRY;api.sink=0;api.tight=[0,0];wounds.length=0;
      for (const v of look.uScarLook.value) v.set(0,0);
      places.forEach((v,i)=>{v.state='armoured';open[i]=0;gone[i]=0;});
      motion.place(last.x,last.z,api.at.yaw,ground);
      after(1/60);
    },
    dispose() {
      scene.remove(object,rocks.mesh);
      for (const t of [material.map,material.normalMap,material.roughnessMap,material.aoMap]) t?.dispose();
      material.dispose();loose.dispose();grain.dispose();
      body.geometry.dispose();lump.geometry.dispose();rocks.mesh.dispose();skeleton.dispose();
    },
  };
  const wounds=[];
  let floor=()=>0,scar=0,time=0,ember=.3,far=0;
  const last={x:0,z:0},ground=(x,z)=>{const y=floor(x*K,z*K);return (Number.isFinite(y)?y:api.at.y)/K;};
  const motion=createMotion(rig,{
    step:e=>api.onStep?.({side:e.side,x:e.x*K,y:e.y*K,z:e.z*K,force:e.force}),
    strike:e=>api.onStrike?.({...e,x:e.x*K,y:e.y*K,z:e.z*K,r:e.r*K}),
    land:e=>api.onLand?.({x:e.x*K,z:e.z*K,yaw:e.yaw,length:e.length*K,width:e.width*K}),
  });
  const capsules=BODY.map(b=>({part:b[0],ax:0,ay:0,az:0,bx:0,by:0,bz:0,r:b[9]*K}));
  const places=WEAK.map(w=>({id:w.id,x:0,y:0,z:0,r:w.r*K,nx:0,ny:0,nz:1,state:'armoured'})),open=[0,0,0,0,0],gone=[0,0,0,0,0];
  const e=new THREE.Euler(0,0,0,'YZX');
  const chip=(at,size,vx,vy,vz)=>rocks.throw(at,size*K,vx*K,vy*K,vz*K);

  function boneOf(part,at) {
    let best='chest',near=1e9;
    for (const b of BODY) if (b[0]===part) for (const k of [1,5]) {const d=rig.p[rig.index[b[k]]].distanceTo(at);if (d<near) {near=d;best=b[k];}}
    return best;
  }
  function shed(i) {
    gone[i]=1e-4;
    const w=WEAK[i];
    rig.carry(p,w.bone,...w.at).add(motion.origin).multiplyScalar(K);
    const n=new THREE.Vector3();rig.way(n,w.bone,...w.way);
    for (let k=0;k<14;k++) chip({x:p.x+(Math.random()-.5)*w.r*2*K,y:p.y+(Math.random()-.5)*w.r*2*K,z:p.z+(Math.random()-.5)*w.r*2*K},.5+Math.random()*1.1,n.x*(4+Math.random()*8)+(Math.random()-.5)*7,2+Math.random()*8,n.z*(4+Math.random()*8)+(Math.random()-.5)*7);
  }

  /** What follows from the pose: plates, glow, places, and what the card is told. */
  function after(dt) {
    time+=dt;
    const at=motion.at,o=motion.origin;
    Object.assign(api.at,{x:at.x*K,y:at.y*K,z:at.z*K,yaw:at.yaw});
    const k=1-Math.exp(-dt*2.6);
    WEAK.forEach((w,i)=>{
      const state=places[i].state;
      open[i]+=((state==='armoured'?0:1)-open[i])*k;
      if (state==='broken') gone[i]=1;else gone[i]=0;
      const flicker=.85+.15*Math.sin(time*7.3+i*2)*Math.sin(time*3.1+i);
      look.uOpen.value[i].set(state==='broken'?.62*flicker:ember+(1.25*flicker-ember)*open[i],open[i]*flicker*(state==='broken'?.3:1));
      for (const name of COVER[w.id]) {
        const b=rig.index[name],m=name.endsWith('R')?-1:1,a=SWING[name.slice(0,-1)+'L'],q=open[i]*(1+.04*Math.sin(time*5+i));
        rig.local[b].setFromEuler(e.set(a[0]*q*Math.PI/180,a[1]*q*m*Math.PI/180,a[2]*q*m*Math.PI/180));
        rig.shift[b].set(a[3]*q*m,a[4]*q,a[5]*q);
        rig.scale[b].setScalar(gone[i]?.001:1);
        rig.one(b);
      }
    });
    ember+=(.26+api.hurt*.46-ember)*(1-Math.exp(-dt*1.5));
    for (const v of look.uScarLook.value) if (v.y>LIT) v.y=Math.max(LIT,v.y-dt*.22); // it goes on glowing
    look.uFill.value=api.fill;look.uSea.value.x=api.sea;
    const stream=motion.stream;
    tickMaterial(look,time,ember,stream<0?-stream*.8:stream*1.2);
    tickMaterial(loose.userData.uniforms,time,.5,0);
    rocks.update(dt,(x,z)=>ground(x/K,z/K)*K);
    rig.carry(p,'head',0,46,23.4);
    Object.assign(api.mouth,{x:(p.x+o.x)*K,y:(p.y+o.y)*K,z:(p.z+o.z)*K});
    rig.way(p,'head',0,-.16,1).normalize();
    Object.assign(api.mouth,{dx:p.x,dy:p.y,dz:p.z});
    // the bones
    object.position.copy(o).multiplyScalar(K);
    bones.forEach((b,i)=>{b.position.copy(rig.offset[i]).add(rig.shift[i]);b.quaternion.copy(rig.local[i]);b.scale.copy(rig.scale[i]);});
    sphere.center.copy(rig.p[rig.index.spine1]).add(rig.p[rig.index.tail3]).multiplyScalar(.5);
    sphere.radius=50;
    level();
  }
  /** Coarser triangles only where the difference is under half a pixel, or lost in a shadow map's texels. */
  const show=k=>body.geometry.setDrawRange(...ranges[k]);
  let shown=0;
  function level() {shown=far>1150*K?2:far>250*K?1:0;show(shown);}
  body.onBeforeRender=(r,s,camera)=>{
    if (camera.isPerspectiveCamera) far=camera.position.distanceTo(object.position)/camera.projectionMatrix.elements[5]*1.73*Math.min(1,1440/r.domElement.height);
  };
  body.onBeforeShadow=(r,o,camera,from)=>{const wide=from.right-from.left;show(Math.max(shown,wide>700*K?2:wide>200*K?1:0));};
  body.onAfterShadow=()=>show(shown);
  return api;
}
