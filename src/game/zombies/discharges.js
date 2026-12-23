import * as THREE from 'three';

// Reuse a small pool. Both views get the actual targets of the host's chain,
// even if their display poses have since moved out of range.
export function createDischarges(scene,audio) {
  const material={transparent:true,depthWrite:false,blending:THREE.AdditiveBlending};
  const pool=[],sphere=new THREE.SphereGeometry(1,24,12);
  const group=new THREE.Group();
  scene.add(group);
  let cursor=0;
  function create() {
    const wave=new THREE.Mesh(sphere,new THREE.ShaderMaterial({...material,
      uniforms:{opacity:{value:0}},
      vertexShader:`
        varying float rim;
        void main(){
          vec4 view=modelViewMatrix*vec4(position,1.);
          rim=1.-clamp(dot(normalize(normalMatrix*normal),normalize(-view.xyz)),0.,1.);
          gl_Position=projectionMatrix*view;
        }`,
      fragmentShader:`
        uniform float opacity;
        varying float rim;
        void main(){
          gl_FragColor=vec4(3.,.46,.075,opacity*(.12+pow(max(0.,rim),3.)*2.));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    }));
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(2*3*12*2*3),3));
    const bolt=new THREE.LineSegments(geometry,new THREE.LineBasicMaterial({...material,color:0x6adcff}));
    bolt.frustumCulled=false;
    wave.visible=bolt.visible=false;
    group.add(wave,bolt);
    return {wave,bolt,age:0};
  }
  function trigger(e,enemies) {
    const {gun,links}=e.burst;
    const part=pool[cursor] ??= create();
    cursor=(cursor+1)%4;
    const {wave,bolt}=part;
    part.age=0;
    wave.visible=gun===2;bolt.visible=!wave.visible;
    wave.position.set(e.x,e.y+1.12,e.z);
    audio.play(wave.visible?'thump':'zap',{x:e.x,y:e.y+1,z:e.z,gain:.68,rate:wave.visible?.7:1.3});
    if (wave.visible) return;
    const pos=bolt.geometry.attributes.position;
    let n=0;
    for (const id of links.length?links:[e.id]) {
      const to=enemies.find(a=>a.id===id);
      if (!to) continue;
      for (let strand=0;strand<3;strand++) {
        let x=e.x,y=e.y+1.35,z=e.z;
        for (let i=1;i<=12;i++) {
          const t=i/12,width=Math.sin(t*Math.PI)*.45;
          const scatter=()=>width*(Math.random()-.5);
          pos.setXYZ(n++,x,y,z);
          x=e.x+(to.x-e.x)*t+scatter();
          y=e.y+1.35+(to.y-e.y-(e===to?1.18:.37))*t+scatter();
          z=e.z+(to.z-e.z)*t+scatter();
          pos.setXYZ(n++,x,y,z);
        }
      }
    }
    bolt.geometry.setDrawRange(0,n);pos.needsUpdate=true;
  }
  return {
    trigger,
    update(dt) {
      for (const p of pool) {
        const {wave,bolt}=p;
        p.age+=dt;
        if (wave.visible) {
          const t=Math.min(1,p.age/.31);
          wave.scale.setScalar(.12+3.38*(1-(1-t)**2));
          wave.material.uniforms.opacity.value=.76*(1-t)**2;
          wave.visible=t<1;
        }
        if (bolt.visible) {
          bolt.material.opacity=Math.max(0,1-p.age/.2);
          bolt.visible=p.age<.2;
        }
      }
    },
    dispose() {
      scene.remove(group);sphere.dispose();
      for (const {wave,bolt} of pool) {bolt.geometry.dispose();bolt.material.dispose();wave.material.dispose();}
    },
  };
}
