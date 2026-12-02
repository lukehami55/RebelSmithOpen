// Quadcopter: thrust vectoring by tilt, drag, hover trim, sphere collision, model and rotors.
import * as THREE from 'three';
import {clamp,damp,dampAngle,smoothstep} from './core/math.js';
import {discOverlap} from './physics/shapes.js';

const R=.42,CRUISE=24,BOOST=58,CLIMB=11;
const hit={depth:0,nx:0,nz:0,px:0,pz:0};

/** Pure flight. */
export function createFlight(world) {
  const s={x:0,y:10,z:0,vx:0,vy:0,vz:0,yaw:0,pitch:0,roll:0,bump:0,ax:0,az:0,boosting:false,spin:0,holding:false,time:0};
  function place(x,y,z,yaw) {Object.assign(s,{x,y,z,vx:0,vy:0,vz:0,yaw,pitch:0,roll:0});}
  function update(dt,input,yaw,{hover=false}={}) {
    if (!(world.ready?.(s.x,s.z) ?? true)) {s.holding=true;s.vx*=.9;s.vz*=.9;s.vy*=.9;return;}
    s.holding=false;
    s.time+=dt;
    const n=Math.max(1,Math.ceil(dt*120));
    for (let i=0;i<n;i++) sub(dt/n,input,yaw,hover);
  }
  function sub(dt,input,yaw,hover) {
    s.boosting=!!input.boost && !hover;
    const top=s.boosting?BOOST:CRUISE;
    let mx=hover?0:input.moveX || 0,my=hover?0:input.moveY || 0;
    const l=Math.hypot(mx,my);
    if (l>1) {mx/=l;my/=l;}
    const fx=Math.sin(yaw),fz=Math.cos(yaw);
    const wx=(fx*my-fz*mx)*top,wz=(fz*my+fx*mx)*top,wy=(hover?0:input.rise || 0)*CLIMB*(s.boosting?1.6:1);
    // The controller asks for an acceleration; tilt lags behind it, which gives the weight.
    const max=s.boosting?26:15,k=l>.05?1.5:2.1;
    let ax=(wx-s.vx)*k,az=(wz-s.vz)*k;
    const al=Math.hypot(ax,az);
    if (al>max) {ax*=max/al;az*=max/al;}
    s.ax=damp(s.ax,ax,7.5,dt);s.az=damp(s.az,az,7.5,dt);
    const wind=.14+.1*smoothstep(2,12,Math.hypot(s.vx,s.vz));
    s.vx+=(s.ax+Math.sin(s.time*.7+s.x*.02)*wind)*dt;s.vz+=(s.az+Math.cos(s.time*.9+s.z*.02)*wind)*dt;
    s.vy+=(clamp((wy-s.vy)*3.6,-16,13)+Math.sin(s.time*1.9)*.12)*dt;
    s.x+=s.vx*dt;s.y+=s.vy*dt;s.z+=s.vz*dt;
    s.yaw=dampAngle(s.yaw,yaw,6,dt);
    const c=Math.cos(s.yaw),sn=Math.sin(s.yaw),along=s.ax*sn+s.az*c,side=-s.ax*c+s.az*sn;
    const cruise=(s.vx*sn+s.vz*c)/top,drift=(-s.vx*c+s.vz*sn)/top;
    s.pitch=damp(s.pitch,clamp(along*.028+cruise*.17,-.5,.5),9,dt);
    s.roll=damp(s.roll,clamp(side*.028+drift*.15,-.5,.5),9,dt);
    collide(dt);
  }
  function bounce(nx,ny,nz,depth) {
    s.x+=nx*depth;s.y+=ny*depth;s.z+=nz*depth;
    const vn=s.vx*nx+s.vy*ny+s.vz*nz;
    if (vn<0) {
      s.bump=Math.max(s.bump,-vn);
      const k=-vn*1.35;
      s.vx+=nx*k;s.vy+=ny*k;s.vz+=nz*k;
      s.vx*=.96;s.vz*=.96;
    }
  }
  function collide() {
    for (const c of world.colliders(s.x,s.z,R+1) ?? []) {
      if (c.gone || s.y-R>c.y1 || s.y+R<c.y0) continue;
      if (!discOverlap(c,s.x,s.z,R,hit)) continue;
      const overTop=c.y1-(s.y-R),under=s.y+R-c.y0;
      // Leave by the cheapest face: side, roof or underside.
      if (overTop<hit.depth && overTop<.8) bounce(0,1,0,overTop);
      else if (under<hit.depth && under<.8) bounce(0,-1,0,under);
      else bounce(hit.nx,0,hit.nz,hit.depth);
    }
    const g=world.groundAt(s.x,s.z,s.y+.5);
    if (g && s.y-R*.7<g.y) bounce(g.nx,g.ny,g.nz,g.y-(s.y-R*.7));
  }
  return {state:s,place,update};
}

export function createDrone({scene,world,assets}) {
  const flight=createFlight(world),s=flight.state,group=new THREE.Group(),tilt=new THREE.Group();
  group.name='Drone';group.rotation.order='YXZ';
  group.add(tilt);scene.add(group);
  let mixer=null;
  const props=[];
  assets.load('drone-cesium.glb').then(gltf=>{
    if (!gltf) return;
    const model=gltf.scene,box=new THREE.Box3().setFromObject(model),size=box.getSize(new THREE.Vector3()),c=box.getCenter(new THREE.Vector3()),k=1.35/Math.max(size.x,size.z);
    model.scale.setScalar(k);
    model.position.copy(c).multiplyScalar(-k);
    model.traverse(o=>{if (o.isMesh) {o.castShadow=o.receiveShadow=true;o.material.envMapIntensity=.8;}if (/^Prop/i.test(o.name)) props.push(o);});
    const disc=new THREE.CircleGeometry(.245/k,28).rotateX(-Math.PI/2),mat=new THREE.MeshBasicMaterial({color:0x8f9a9c,transparent:true,opacity:.085,depthWrite:false,side:THREE.DoubleSide});
    for (const p of props) {
      const m=new THREE.Mesh(disc,mat);
      p.geometry?.computeBoundingBox();
      m.position.y=p.geometry?.boundingBox?.max.y ?? 0;
      p.add(m);
    }
    tilt.add(model);
    if (gltf.animations.length) {mixer=new THREE.AnimationMixer(model);gltf.animations.forEach(a=>mixer.clipAction(a).play());}
  });
  return {
    ...flight,group,
    update(dt,input,yaw,opts) {flight.update(dt,input,yaw,opts);},
    render(dt,active) {
      group.position.set(s.x,s.y,s.z);
      group.rotation.set(s.pitch,s.yaw,s.roll,'YXZ');
      s.spin=damp(s.spin,active?1:0,2,dt);
      if (mixer) mixer.update(dt*(4+s.spin*4+Math.hypot(s.vx,s.vz)*.05)*Math.min(1,s.spin+.0));
    },
    setVisible(v) {group.visible=v;},
    dispose() {scene.remove(group);group.traverse(o=>{if (o.isMesh) {o.geometry.dispose();o.material.dispose();}});},
  };
}
