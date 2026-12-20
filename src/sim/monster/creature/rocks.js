// Stone that breaks off it: a fixed pool, thrown, falling, bouncing a little, lying a while and sinking away out of mind.
import * as THREE from 'three';

const MOST=72,G=9.81,LIES=14;
const q=new THREE.Quaternion(),spin=new THREE.Quaternion(),m=new THREE.Matrix4(),s=new THREE.Vector3(),axis=new THREE.Vector3();

export function createRocks(geometry,material) {
  const mesh=new THREE.InstancedMesh(geometry,material,MOST),list=[];
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  Object.assign(mesh,{castShadow:true,receiveShadow:true,frustumCulled:false,count:0,visible:false,name:'creature.rocks'});
  return {
    mesh,
    throw(at,size,vx,vy,vz) {
      if (list.length>=MOST) list.shift();
      axis.set(Math.random()-.5,Math.random()-.5,Math.random()-.5).normalize();
      list.push({x:at.x,y:at.y,z:at.z,vx,vy,vz,size:size*(.7+Math.random()*.6),flat:.55+Math.random()*.5,q:new THREE.Quaternion().setFromAxisAngle(axis,Math.random()*6),axis:axis.clone(),w:(1+Math.random()*2.5)/Math.sqrt(size),t:0,still:false});
    },
    clear() {list.length=0;mesh.count=0;mesh.visible=false;},
    update(dt,ground) {
      for (let i=list.length-1;i>=0;i--) {
        const r=list[i];
        r.t+=dt;
        if (r.t>LIES+r.size) {list.splice(i,1);continue;}
        if (!r.still) {
          r.vy-=G*dt;
          r.x+=r.vx*dt;r.y+=r.vy*dt;r.z+=r.vz*dt;
          r.q.premultiply(spin.setFromAxisAngle(r.axis,r.w*dt));
          const floor=ground(r.x,r.z)+r.size*.42;
          if (r.y<floor && r.vy<0) {
            r.y=floor;
            if (r.vy>-3) r.still=true;
            r.vy*=-.22;r.vx*=.45;r.vz*=.45;r.w*=.5;
          }
        }
        const sink=Math.max(0,r.t-LIES)*.9;
        m.compose(axis.set(r.x,r.y-sink,r.z),q.copy(r.q),s.set(r.size,r.size*r.flat,r.size));
        mesh.setMatrixAt(i,m);
      }
      if (mesh.count!==list.length) mesh.count=list.length;
      mesh.visible=list.length>0;
      if (list.length) mesh.instanceMatrix.needsUpdate=true;
    },
  };
}
