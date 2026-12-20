// PRIVATE STAND-IN until the creature's own lane is merged: capsules that keep to its contract. Never shipped.
import * as THREE from 'three';
const lerp=(a,b,k)=>a+(b-a)*k,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),ease=k=>k*k*(3-2*k);
const SECONDS={roar:3.2,swipe:2.4,stomp:2.2,tail:2.6,shield:2,stagger:3,topple:3.6,rise:3};

export async function createCreature({scene,height=58}) {
  const object=new THREE.Group(),H=height/58,parts=new Map(),plates=new Map();
  object.visible=false;object.name='stand-in';scene.add(object);
  const skin=new THREE.MeshStandardMaterial({color:0x39443c,roughness:.85}),DEF={head:4,neck:3.4,chest:8,belly:7.4,hips:7,armL:2.6,armR:2.6,foreL:2.4,foreR:2.4,thighL:4.2,thighR:4.2,shinL:3,shinR:3,tail0:4,tail1:3,tail2:2};
  const cyl=new THREE.CylinderGeometry(1,1,1,14,1,true),ball=new THREE.SphereGeometry(1,16,12);
  for (const part in DEF) {const g=new THREE.Group(),c=new THREE.Mesh(cyl,skin),a=new THREE.Mesh(ball,skin),b=new THREE.Mesh(ball,skin);for (const m of [c,a,b]) {m.castShadow=m.receiveShadow=true;g.add(m);}parts.set(part,{g,c,a,b});object.add(g);}
  const weak={chest:{r:4.6},throat:{r:3},kneeL:{r:3.6},kneeR:{r:3.6},back:{r:5.4}};
  for (const id in weak) {const m=new THREE.Mesh(ball,new THREE.MeshStandardMaterial({color:0x222222,emissive:0xff5a10,emissiveIntensity:0}));plates.set(id,m);object.add(m);weak[id].state='armoured';}
  const at={x:0,y:0,z:0,yaw:0},caps=new Map(),A=new THREE.Vector3(),B=new THREE.Vector3(),Y=new THREE.Vector3(0,1,0);
  let phase=0,act=null,t=0,T=1,opts={},ground=()=>0,speed=0,fell=0,fellYaw=0,flinch=0,said=false,foot=0,look=null;
  const api={object,height,reach:30*H,stride:12*H,at,mouth:{x:0,y:0,z:0,dx:0,dy:0,dz:1},hurt:0,firing:false,
    place(x,z,yaw) {Object.assign(at,{x,z,yaw,y:ground(x,z)});object.visible=true;pose();},
    update(dt,to) {
      if (to) {
        const d=Math.hypot(to.x-at.x,to.z-at.z);
        speed=d/Math.max(dt,1e-3);ground=to.ground ?? ground;look=to.look ?? null;
        Object.assign(at,{x:to.x,z:to.z,yaw:to.yaw});
        at.y=lerp(at.y,ground(at.x,at.z),Math.min(1,dt*3));
        phase+=d/(api.stride);
      }
      flinch=Math.max(0,flinch-dt*1.5);
      if (act) {
        t+=dt;
        if (act==='swipe' || act==='tail') for (let k=0;k<5;k++) {const u=.42+k*.05;if (t/T>=u && (t-dt)/T<u) {const s=(opts.side ?? 1),a=at.yaw+s*lerp(1.2,-.9,k/4)*-1,r=act==='tail'?32*H:26*H;api.onStrike?.({part:'hand',x:at.x+Math.sin(a)*r,y:at.y+(act==='tail'?6:24)*H,z:at.z+Math.cos(a)*r,r:5*H,dx:Math.cos(a)*s,dz:-Math.sin(a)*s,force:1});}}
        if (act==='stomp' && !said && t/T>.55) {said=true;step(1.8);}
        api.firing=act==='breath' && t>(opts.inhale ?? 2.4) && t<T-.3;
        if (act==='topple') {
          const k=clamp((t-.5)/(T-.5),0,1);fell=k*k;
          if (k>=1 && !said) {said=true;api.onLand?.({x:at.x+Math.sin(fellYaw)*29*H,z:at.z+Math.cos(fellYaw)*29*H,yaw:fellYaw,length:60*H,width:18*H});}
        }
        if (t>=T && act!=='topple') {act=null;api.firing=false;}
      }
      const f=Math.floor(phase);
      if (f!==foot) {foot=f;if (speed>.5) step(1);}
      pose();
    },
    act(name,o={}) {
      if (act==='topple') return false;
      act=name;opts=o;t=0;said=false;
      T=name==='breath'?(o.inhale ?? 2.4)+(o.seconds ?? 2.5):name==='reel'?40:SECONDS[name] ?? 2;
      if (name==='topple') fellYaw=o.yaw ?? at.yaw;
      return true;
    },
    stop() {if (act!=='topple') act=null;api.firing=false;},
    get action() {return act;},get progress() {return act?Math.min(1,t/T):0;},
    volumes:()=>[...caps.values()],
    weak:()=>Object.entries(weak).map(([id,w])=>({id,...w})),
    setWeak(id,state) {weak[id].state=state;plates.get(id).material.emissiveIntensity=state==='open'?3:state==='broken'?.8:0;},
    hit() {flinch=1;},
    programs:()=>[],reset() {act=null;fell=0;phase=0;foot=0;api.firing=false;api.hurt=0;for (const id in weak) api.setWeak(id,'armoured');},dispose() {scene.remove(object);},
  };
  function step(force) {const side=foot%2?1:-1;api.onStep?.({side:side>0?'R':'L',x:at.x+Math.cos(at.yaw)*side*-6*H,y:at.y,z:at.z-Math.sin(at.yaw)*side*-6*H,force});}
  const W=new THREE.Vector3(),FALL=new THREE.Quaternion();
  function put(part,a,b) {
    const p=parts.get(part),r=DEF[part]*H;
    A.set(...a).multiplyScalar(H);B.set(...b).multiplyScalar(H);
    for (const v of [A,B]) {v.applyAxisAngle(Y,at.yaw).applyQuaternion(FALL);v.x+=at.x;v.y+=at.y;v.z+=at.z;}
    caps.set(part,{part,ax:A.x,ay:A.y,az:A.z,bx:B.x,by:B.y,bz:B.z,r});
    p.a.position.copy(A);p.a.scale.setScalar(r);p.b.position.copy(B);p.b.scale.setScalar(r);
    p.c.position.copy(A).add(B).multiplyScalar(.5);p.c.scale.set(r,A.distanceTo(B),r);p.c.quaternion.setFromUnitVectors(Y,W.copy(B).sub(A).normalize());
  }
  function spot(id,p,n) {
    A.set(...p).multiplyScalar(H).applyAxisAngle(Y,at.yaw).applyQuaternion(FALL);W.set(...n).applyAxisAngle(Y,at.yaw).applyQuaternion(FALL);
    Object.assign(weak[id],{x:A.x+at.x,y:A.y+at.y,z:A.z+at.z,nx:W.x,ny:W.y,nz:W.z});
    plates.get(id).position.set(weak[id].x,weak[id].y,weak[id].z);plates.get(id).scale.setScalar(weak[id].r*H*.8);
  }
  function pose() {
    FALL.setFromAxisAngle(W.set(Math.cos(fellYaw),0,-Math.sin(fellYaw)),fell*Math.PI/2*.97);
    const walk=act?0:1,c=Math.sin(phase*Math.PI)*walk,k=act?Math.min(1,t/T):0,sway=act==='reel'?Math.sin(t*1.3)*3:0,lean=3-flinch*5-(act==='stagger'?Math.sin(k*Math.PI)*8:0)+(act==='breath'?-3:0),s=act==='stagger'?(opts.side ?? 0)*Math.sin(k*Math.PI)*6:sway;
    const hip=[0,25,0],chest=[s*.6,40,lean*.8],head=[s,53,lean+5];
    put('hips',[-3,25,0],[3,25,0]);put('belly',hip,[s*.3,33,lean*.4]);put('chest',[s*.4-3,38,lean*.6],[s*.6+3,41,lean*.8]);put('neck',[s*.8,46,lean+1],head);put('head',head,[s,53,lean+11]);
    for (const [n,x,f] of [['L',-6,c],['R',6,-c]]) {const knee=[x,14+Math.max(0,f)*3,4+f*6],ft=[x,3+Math.max(0,f*walk)*2,f*9];put('thigh'+n,[x*.8,24,0],knee);put('shin'+n,knee,ft);spot('knee'+n,[knee[0],knee[1],knee[2]+3.4],[0,0,1]);}
    const sw=act==='swipe'?Math.sin(clamp((k-.2)/.6,0,1)*Math.PI):0;
    for (const [n,x] of [['L',-9],['R',9]]) {const on=act==='swipe' && (opts.side ?? 1)*x>0,el=[x*1.5,32+(on?8*sw:0),4+(on?8*sw:0)],ha=[x*1.5-(on?x*1.6*sw:0),23+(on?8*sw:0),9+(on?16*sw:0)];put('arm'+n,[chest[0]+x,42,chest[2]],el);put('fore'+n,el,ha);}
    put('tail0',[0,23,-5],[0,15,-14]);put('tail1',[0,15,-14],[3*c,8,-24]);put('tail2',[3*c,8,-24],[7*c,4,-35]);
    spot('chest',[chest[0],chest[1]-1,chest[2]+7],[0,.1,1]);spot('throat',[s,48,lean+6],[0,-.2,1]);spot('back',[chest[0],chest[1],chest[2]-7],[0,.1,-1]);
    A.set(s,53,lean+15).multiplyScalar(H).applyAxisAngle(Y,at.yaw);
    Object.assign(api.mouth,{x:A.x+at.x,y:A.y+at.y,z:A.z+at.z});
    const g=opts.target;
    if (g && act==='breath') {const dx=g.x-api.mouth.x,dy=g.y-api.mouth.y,dz=g.z-api.mouth.z,l=Math.hypot(dx,dy,dz) || 1;Object.assign(api.mouth,{dx:dx/l,dy:dy/l,dz:dz/l});}
  }
  return api;
}
