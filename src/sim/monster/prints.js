// The trail it leaves: a print pressed into the street at every step, with the cracks that ran out of it. Each lies on the ground
// as the ground is there, and the oldest goes when there are more than the town needs to remember.
import * as THREE from 'three';
import {rng} from '../../core/rng.js';

const MOST=56,N=9,SIZE=19; // prints kept; points along a side of each; metres across, cracks and all

/** The print itself: a broad sole with three blunt toes, its broken edge, and cracks. alpha where the road is darker, light where it is raised. */
function picture() {
  const size=512,canvas=document.createElement('canvas'),R=rng(88);
  canvas.width=canvas.height=size;
  const c=canvas.getContext('2d'),k=size/SIZE,r=(a,b)=>a+R()*(b-a);
  c.translate(size/2,size/2);c.scale(k,k);
  c.lineCap=c.lineJoin='round';
  // Cracks first: they run out from under the sole, fork, and thin away.
  function crack(x,y,a,w,l) {
    while (l>0 && w>.02) {
      const d=r(.35,.8),nx=x+Math.cos(a)*d,ny=y+Math.sin(a)*d;
      c.strokeStyle='rgba(160,156,148,.3)';c.lineWidth=w*2.2;c.beginPath();c.moveTo(x+.05,y-.06);c.lineTo(nx+.05,ny-.06);c.stroke();
      c.strokeStyle='rgba(10,10,11,.92)';c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(nx,ny);c.stroke();
      if (R()<.2) crack(nx,ny,a+r(.4,.95)*(R()<.5?-1:1),w*.6,l*.55);
      x=nx;y=ny;a+=r(-.42,.42);w*=.9;l-=d;
    }
  }
  for (let i=0;i<19;i++) {const a=i/19*6.283+r(-.14,.14);crack(Math.cos(a)*2.4,Math.sin(a)*3,a,r(.12,.26),r(3,6.6));}
  const shape=grow=>{
    c.beginPath();
    c.ellipse(0,.8,2.5+grow,3.2+grow,0,0,6.283);c.closePath();
    for (const [x,y,a] of [[-2.1,-2.7,-.38],[0,-3.5,0],[2.1,-2.7,.38]]) {c.moveTo(x+1.1+grow,y);c.ellipse(x,y,1.05+grow,1.9+grow,a,0,6.283);}
  };
  // The broken rim thrown up round it, then the floor of it, deepest at the near edge.
  c.fillStyle='rgba(150,146,138,.5)';shape(.62);c.fill();
  c.fillStyle='rgba(70,68,66,.75)';shape(.3);c.fill();
  c.fillStyle='rgba(16,16,17,.95)';shape(0);c.fill();
  c.save();shape(0);c.clip();
  for (let i=0;i<260;i++) {const v=r(26,74)|0;c.fillStyle=`rgba(${v},${v-1},${v-4},${r(.2,.7)})`;const x=r(-3.6,3.6),y=r(-5.6,4.4),s=r(.12,.5);c.beginPath();for (let q=0;q<5;q++) c.lineTo(x+Math.cos(q*1.256+i)*s*r(.6,1),y+Math.sin(q*1.256+i)*s*r(.6,1));c.fill();}
  c.restore();
  for (let i=0;i<110;i++) {const a=R()*6.283,d=r(3.4,6.5),v=r(70,135)|0;c.fillStyle=`rgba(${v},${v-2},${v-7},.75)`;const s=r(.05,.22);c.fillRect(Math.cos(a)*d*.9,Math.sin(a)*d*1.1,s,s*r(.5,1));}
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;
  return map;
}

export function createPrints(scene,groundAt) {
  const verts=N*N,geometry=new THREE.BufferGeometry(),position=new Float32Array(MOST*verts*3),normal=new Float32Array(MOST*verts*3),uv=new Float32Array(MOST*verts*2),index=[];
  for (let p=0;p<MOST;p++) {
    for (let j=0;j<N;j++) for (let i=0;i<N;i++) {uv[(p*verts+j*N+i)*2]=i/(N-1);uv[(p*verts+j*N+i)*2+1]=1-j/(N-1);}
    for (let j=0;j<N-1;j++) for (let i=0;i<N-1;i++) {const a=p*verts+j*N+i;index.push(a,a+N,a+1,a+1,a+N,a+N+1);}
  }
  geometry.setAttribute('position',new THREE.BufferAttribute(position,3));geometry.setAttribute('normal',new THREE.BufferAttribute(normal,3));geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2));
  geometry.setIndex(index);
  const material=new THREE.MeshStandardMaterial({map:picture(),roughness:.95,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6});
  const mesh=new THREE.Mesh(geometry,material);
  Object.assign(mesh,{name:'footprints',frustumCulled:false,receiveShadow:true,renderOrder:2,visible:true});
  scene.add(mesh);
  let n=0;
  function upload(p) {for (const a of [geometry.attributes.position,geometry.attributes.normal]) {a.addUpdateRange(p*verts*3,verts*3);a.needsUpdate=true;}}
  return {
    add(x,z,yaw,force=1,hard=true) {
      const p=n++%MOST,s=Math.sin(yaw),c=Math.cos(yaw),size=SIZE*(hard?1:.8)*Math.min(1.25,force)/(N-1),middle=groundAt(x,z)?.y;
      if (middle===undefined) return;
      for (let j=0;j<N;j++) for (let i=0;i<N;i++) {
        const a=(i-(N-1)/2)*size,b=((N-1)/2-j)*size,px=x-c*a+s*b,pz=z+s*a+c*b,g=groundAt(px,pz),o=(p*verts+j*N+i)*3;
        // A wall or a bank beside it does not carry the print up with it.
        const y=g && Math.abs(g.y-middle)<2.2?g.y:middle;
        position[o]=px;position[o+1]=y+.06;position[o+2]=pz;normal[o]=g?.nx ?? 0;normal[o+1]=g?.ny ?? 1;normal[o+2]=g?.nz ?? 0;
      }
      upload(p);
    },
    clear() {position.fill(0);n=0;geometry.attributes.position.clearUpdateRanges();geometry.attributes.position.needsUpdate=true;},
    dispose() {scene.remove(mesh);geometry.dispose();material.map.dispose();material.dispose();},
  };
}
