// From the view one arrived by, down to where one stands: the camera's only movement that is not the player's.
import * as THREE from 'three';

const TIME=2.8;
export function createGlide({colliders,ground}) {
  const from=new THREE.Vector3(),q=new THREE.Quaternion(),e=new THREE.Euler(0,0,0,'YXZ');
  let t=1,fov=60;
  const inside=(c,x,z)=>{
    if (c.type!=='prism') return Math.hypot(c.x-x,c.z-z)<c.r+1;
    let v=false;
    for (let i=0,j=c.ring.length-1;i<c.ring.length;j=i++) if ((c.ring[i][1]>z)!==(c.ring[j][1]>z) && x<(c.ring[j][0]-c.ring[i][0])*(z-c.ring[i][1])/(c.ring[j][1]-c.ring[i][1])+c.ring[i][0]) v=!v;
    return v;
  };
  const place=(camera,pose,f)=>{
    camera.position.set(pose.x,pose.y,pose.z);
    camera.quaternion.setFromEuler(e.set(pose.pitch,pose.yaw+Math.PI,0,'YXZ'));
    camera.fov=f;
    camera.updateProjectionMatrix();camera.updateMatrixWorld();
  };
  return {
    /** How far back and up the first view may stand so that nothing solid lies between it and the start. */
    vantage(start) {
      const s=Math.sin(start.yaw),k=Math.cos(start.yaw);
      for (const [back,up] of [[52,27],[52,44],[30,30],[30,60],[12,30],[4,24]]) {
        let clear=true;
        for (let i=1;i<=16 && clear;i++) {
          const f=i/16,x=start.x-s*back*f,z=start.z-k*back*f,y=start.y+3+(up-3)*f;
          if (y<(ground(x,z) ?? -1e9)+2) clear=false;
          for (const c of colliders(x,z,2)) if (c.kind!=='car' && y<c.y1+1.5 && y>c.y0-1 && inside(c,x,z)) {clear=false;break;}
        }
        if (clear) return {back,up};
      }
      return {back:4,up:16};
    },
    begin(pose,f) {
      if (!pose || matchMedia('(prefers-reduced-motion: reduce)').matches) {t=1;return;}
      from.set(pose.x,pose.y,pose.z);
      q.setFromEuler(e.set(pose.pitch,pose.yaw+Math.PI,0,'YXZ'));
      fov=f;t=0;
    },
    stop() {t=1;},
    get on() {return t<1;},
    /** After the game has placed its camera. held: stay at that view. */
    update(dt,camera,held,f) {
      if (held) {place(camera,held,f);return;}
      if (t>=1) return;
      t=Math.min(1,t+Math.min(dt,.05)/TIME);
      const k=t*t*t*(t*(t*6-15)+10);
      camera.position.lerpVectors(from,camera.position,k);
      camera.quaternion.slerpQuaternions(q,camera.quaternion,k);
      camera.fov=fov+(camera.fov-fov)*k;
      camera.updateProjectionMatrix();camera.updateMatrixWorld();
    },
  };
}
