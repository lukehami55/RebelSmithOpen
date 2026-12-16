import * as THREE from 'three';
import {MAX_ACTIVE} from './survival.js';

// The sun's shadows fade at twilight. Ground each figure with a soft contact
// patch, oriented along the ground normal. One instanced draw for the group.
function contactShadows(scene,world) {
  const plane=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2);
  const material=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
    vertexShader:`
      varying vec2 local;
      void main() {
        local=uv*2.-1.;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 local;
      void main() {
        float d=dot(local,local);
        gl_FragColor=vec4(.012,.008,.016,.49*pow(max(0.,1.-d),2.6));
        #include <colorspace_fragment>
      }`
  });
  const mesh=new THREE.InstancedMesh(plane,material,MAX_ACTIVE+2);
  mesh.frustumCulled=false;mesh.count=0;
  const transform=new THREE.Object3D(),up=new THREE.Vector3(0,1,0),normal=new THREE.Vector3();
  scene.add(mesh);
  function add(p) {
    if (p.grounded===false || p.swimming) return;
    const g=world.groundAt(p.x,p.z,p.y+.45);
    if (!g || Math.abs(g.y-p.y)>.35 || g.surface==='water') return;
    const k=p.downed || 0,yaw=p.yaw || 0;
    normal.set(g.nx || 0,g.ny || 1,g.nz || 0).normalize();
    const shift=(p.forward?.31:-.31)*k;
    transform.position.set(p.x+shift*Math.sin(yaw),g.y+.024,p.z+shift*Math.cos(yaw));
    transform.quaternion.setFromUnitVectors(up,normal);
    transform.rotateY(yaw);
    transform.scale.set(1.32+.25*k,1,1.04+1.86*k);
    if (p.vanish) transform.scale.multiplyScalar(1-p.vanish);
    transform.updateMatrix();
    mesh.setMatrixAt(mesh.count++,transform.matrix);
  }
  return {
    draw(models,local) {
      mesh.count=0;
      for (const p of models.values()) add(p);
      add(local);
      mesh.instanceMatrix.needsUpdate=true;
    },
    dispose() {scene.remove(mesh);mesh.dispose();plane.dispose();material.dispose();},
  };
}

// A camera-relative volume with world-space drift. The outer fade masks the
// wrap, even when turning around. Depth testing keeps ash behind cover.
export function createAtmosphere(scene,world) {
  const shadows=contactShadows(scene,world);
  const geometry=new THREE.BufferGeometry(),coords=new Float32Array(840*3);
  for (let i=0;i<coords.length;i++) coords[i]=Math.random();
  geometry.setAttribute('position',new THREE.BufferAttribute(coords,3));
  const clock={value:0},gust={value:0};
  const material=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{clock,gust},
    vertexShader:`
      uniform float clock;
      uniform float gust;
      varying float alpha;
      varying float heat;
      void main(){
        float seed=position.x*216.;
        vec3 span=vec3(30.,12.,30.);
        vec3 drift=vec3(.52*clock+.55*sin(clock+seed),-.27*clock+.2*sin(clock*1.8+seed),.15*clock);
        vec3 offset=mod(position*span+drift-cameraPosition,span)-.5*span;
        float d=length(offset);
        heat=smoothstep(.82-.79*gust,1.-.53*gust,position.z);
        alpha=(1.-smoothstep(10.,15.,d))*smoothstep(.5,1.9,d)
          *(1.-smoothstep(4.,6.,abs(offset.y)))*(.36+.19*sin(seed+clock*2.));
        gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*offset,1.);
        gl_PointSize=clamp((8.+10.*position.y+6.*gust)/max(.1,d),1.,5.);
      }`,
    fragmentShader:`
      varying float alpha;
      varying float heat;
      void main(){
        float a=1.-smoothstep(.09,.5,length(gl_PointCoord-.5));
        gl_FragColor=vec4(mix(vec3(.64,.65,.62),vec3(2.,.46,.1),heat),a*alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const ash=new THREE.Points(geometry,material);
  ash.frustumCulled=false;
  scene.add(ash);
  return {
    update(dt,models,local,red=false) {
      gust.value+=(Number(red)-gust.value)*(1-Math.exp(-dt*1.5));
      clock.value+=dt*(1+gust.value*.8);
      shadows.draw(models,local);
    },
    dispose() {shadows.dispose();scene.remove(ash);geometry.dispose();material.dispose();},
  };
}
