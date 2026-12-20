// Birds that go up where the ground shakes. One draw for all of them: the wings beat in the shader, the flock wheels away together.
import * as THREE from 'three';

const MOST=90;

export function createBirds(scene) {
  const g=new THREE.InstancedBufferGeometry();
  // Body and two wings of two joints, a metre and a bit across. aWing: how far out on the wing a corner is, signed.
  const p=[[0,0,.42],[.07,0,-.1],[0,0,-.36],[0,0,.42],[0,0,-.36],[-.07,0,-.1]],w=[];
  for (const s of [-1,1]) p.push([.04*s,0,.16],[.34*s,0,.14],[.05*s,0,-.12],[.34*s,0,.14],[.32*s,0,-.1],[.05*s,0,-.12],[.34*s,0,.14],[.74*s,0,-.06],[.32*s,0,-.1]);
  for (const v of p) w.push(v[0]);
  g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(p.flat()),3));g.setAttribute('aWing',new THREE.BufferAttribute(new Float32Array(w),1));
  const place=new THREE.InstancedBufferAttribute(new Float32Array(MOST*4),4),way=new THREE.InstancedBufferAttribute(new Float32Array(MOST*4),4);
  place.setUsage(THREE.DynamicDrawUsage);way.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('aPlace',place);g.setAttribute('aWay',way);g.instanceCount=0;
  const uniforms={uTime:{value:0}};
  const mesh=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms,side:THREE.DoubleSide,
    vertexShader:`attribute float aWing;attribute vec4 aPlace,aWay;uniform float uTime;varying float vLit;
    void main(){float beat=sin(uTime*(13.+aWay.w*5.)+aWay.w*40.),m=abs(aWing);vec3 q=position*1.25;q.y+=beat*(m*.75+max(0.,m-.34)*.9);q.x*=1.-.18*abs(beat);
      float s=sin(aWay.x),c=cos(aWay.x);q=vec3(q.x*c+q.z*s,q.y+q.z*aWay.y,q.z*c-q.x*s);vLit=.5+.5*beat*sign(aWing);gl_Position=projectionMatrix*viewMatrix*vec4(aPlace.xyz+q*aPlace.w,1.);}`,
    fragmentShader:'varying float vLit;void main(){gl_FragColor=vec4(mix(vec3(.012,.013,.016),vec3(.05,.052,.06),vLit),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}));
  Object.assign(mesh,{name:'birds',frustumCulled:false,visible:false});
  scene.add(mesh);
  const list=[],R=Math.random;
  return {
    /** Some go up about a place, away from (fx,fz). */
    rise(x,y,z,n,away=0,spread=16) {
      for (let k=0;k<n && list.length<MOST;k++) {
        const a=R()*6.283,d=R()*spread,yaw=away+(R()-.5)*1.3;
        list.push({x:x+Math.cos(a)*d,y:y+R()*3,z:z+Math.sin(a)*d,yaw,turn:(R()-.5)*.22,v:9+R()*5,up:5+R()*4,age:-R()*1.4,life:9+R()*6,seed:R(),size:.85+R()*.45});
      }
    },
    update(dt) {
      uniforms.uTime.value+=dt;
      let n=0;
      for (let i=list.length-1;i>=0;i--) {
        const b=list[i];
        b.age+=dt;
        if (b.age>b.life) {list.splice(i,1);continue;}
        if (b.age<0) continue;
        const go=Math.min(1,b.age*1.6),rise=b.up*Math.exp(-b.age*.22)*go;
        b.yaw+=b.turn*dt;b.x+=Math.sin(b.yaw)*b.v*go*dt;b.z+=Math.cos(b.yaw)*b.v*go*dt;b.y+=rise*dt;
        const fade=Math.min(1,b.age*4,(b.life-b.age)*.8);
        place.array.set([b.x,b.y,b.z,b.size*fade],n*4);way.array.set([b.yaw,rise/b.v*.8,0,b.seed],n*4);n++;
      }
      g.instanceCount=n;mesh.visible=n>0;
      if (n) place.needsUpdate=way.needsUpdate=true;
    },
    clear() {list.length=0;mesh.visible=false;},
  };
}
