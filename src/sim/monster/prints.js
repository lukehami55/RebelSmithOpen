// The trail it leaves: a print pressed into the street at every step, the road about it broken into plates. Each lies on the ground
// as the ground is there, and the oldest goes when there are more than the town needs to remember.
import * as THREE from 'three';
import {rng} from '../../core/rng.js';

const MOST=56,N=9,SIZE=19; // prints kept; points along a side of each; metres across, cracks and all

/**
 * The print itself, as a lie of the ground: a broad sole and three blunt toes pressed in, the road about them broken into plates that tip
 * toward it, cracks between them. {map,normal}: the road keeps its colour, only its broken edges are darker and its dust lighter.
 */
function picture() {
  const size=512,R=rng(88),r=(a,b)=>a+R()*(b-a),k=size/SIZE,H=new Float32Array(size*size),A=new Float32Array(size*size),T=new Float32Array(size*size);
  const toes=[[-2.2,-3.1,-.4],[0,-4,0],[2.2,-3.1,.4]],cracks=[];
  // Plates: the cells of scattered points, closer together near the sole.
  const seeds=Array.from({length:150},()=>{const a=R()*6.283,d=1.5+7.6*Math.sqrt(R());return [Math.cos(a)*d,Math.sin(a)*d,r(-1,1),r(-1,1),R()];});
  for (let i=0;i<11;i++) {let a=i/11*6.283+r(-.2,.2),x=Math.cos(a)*2.6,y=Math.sin(a)*3.4;const p=[[x,y]];for (let n=0,m=5+R()*6;n<m;n++) {a+=r(-.45,.45);x+=Math.cos(a)*.7;y+=Math.sin(a)*.7;p.push([x,y]);}cracks.push(p);}
  const sole=(x,y)=>{let d=Math.hypot(x/2.7,(y-.9)/3.4)-1;d*=2.8;for (const [tx,ty,a] of toes) {const c=Math.cos(a),s=Math.sin(a),u=(x-tx)*c+(y-ty)*s,v=-(x-tx)*s+(y-ty)*c;d=Math.min(d,(Math.hypot(u/1.1,v/2)-1)*1.2);}return d;}; // metres out of it, below 0 inside
  for (let j=0;j<size;j++) for (let i=0;i<size;i++) {
    const x=(i+.5)/k-SIZE/2,y=(j+.5)/k-SIZE/2,n=j*size+i,d=sole(x,y),out=Math.hypot(x,y);
    let a=1e9,b=1e9,s=null;
    for (const q of seeds) {const e=(q[0]-x)**2+(q[1]-y)**2;if (e<a) {b=a;a=e;s=q;} else if (e<b) b=e;}
    const gap=Math.sqrt(b)-Math.sqrt(a),reach=Math.max(0,1-Math.max(0,d)/3.6),wall=Math.min(1,Math.max(0,-d/.5)),broke=reach*reach;
    // pressed in with a sharp wall, a raised lip about it, and every plate at its own tilt
    H[n]=-.62*wall+.3*Math.max(0,1-Math.abs(d-.45)/.7)+((x-s[0])*s[2]+(y-s[1])*s[3])*.2*broke;
    const seam=Math.max(0,1-gap/(.055+.1*reach))*(reach>.04?1:0);
    H[n]-=seam*.14;
    A[n]=Math.min(1,seam*(.35+.6*reach)+wall*.34+broke*.2+(Math.abs(d)<.16?.5*(1-Math.abs(d)/.16):0))*Math.min(1,Math.max(0,SIZE/2-out)/1.2);
    T[n]=seam>.15?.1:Math.abs(d)<.12?.14:.34+.14*s[4]; // dark in the cracks, dusty grey on the plates
  }
  for (const p of cracks) for (let q=1;q<p.length;q++) for (let t=0;t<1;t+=.04) {
    const x=p[q-1][0]+(p[q][0]-p[q-1][0])*t,y=p[q-1][1]+(p[q][1]-p[q-1][1])*t,w=.13*(1-(q-1+t)/p.length)+.02;
    for (let v=-1;v<=1;v+=.25) for (let u=-1;u<=1;u+=.25) {const i=Math.round((x+u*w+SIZE/2)*k),j=Math.round((y+v*w+SIZE/2)*k),n=j*size+i;if (i<0 || j<0 || i>=size || j>=size || Math.hypot(u,v)>1) continue;A[n]=Math.max(A[n],.8*(1-q/p.length*.6));T[n]=.07;H[n]=Math.min(H[n],-.2);}
  }
  const texture=(fill,srgb)=>{
    const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
    const c=canvas.getContext('2d'),image=c.createImageData(size,size);
    for (let n=0;n<size*size;n++) image.data.set(fill(n),n*4);
    c.putImageData(image,0,0);
    const map=new THREE.CanvasTexture(canvas);map.anisotropy=8;if (srgb) map.colorSpace=THREE.SRGBColorSpace;
    return map;
  };
  const h=(i,j)=>H[Math.max(0,Math.min(size-1,j))*size+Math.max(0,Math.min(size-1,i))];
  return {
    map:texture(n=>{const v=T[n]*255,g=r(.86,1.14);return [v*g,v*g*.985,v*g*.95,A[n]*255];},true),
    normal:texture(n=>{const i=n%size,j=(n-i)/size,x=(h(i-1,j)-h(i+1,j))*k*.5,y=(h(i,j+1)-h(i,j-1))*k*.5,l=Math.hypot(x,y,1);return [(x/l*.5+.5)*255,(y/l*.5+.5)*255,(1/l*.5+.5)*255,255];},false),
  };
}

export function createPrints(scene,groundAt) {
  const verts=N*N,geometry=new THREE.BufferGeometry(),position=new Float32Array(MOST*verts*3),normal=new Float32Array(MOST*verts*3),uv=new Float32Array(MOST*verts*2),index=[];
  for (let p=0;p<MOST;p++) {
    for (let j=0;j<N;j++) for (let i=0;i<N;i++) {uv[(p*verts+j*N+i)*2]=i/(N-1);uv[(p*verts+j*N+i)*2+1]=1-j/(N-1);}
    for (let j=0;j<N-1;j++) for (let i=0;i<N-1;i++) {const a=p*verts+j*N+i;index.push(a,a+N,a+1,a+1,a+N,a+N+1);}
  }
  geometry.setAttribute('position',new THREE.BufferAttribute(position,3));geometry.setAttribute('normal',new THREE.BufferAttribute(normal,3));geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2));
  geometry.setIndex(index);
  const {map,normal:lie}=picture(),material=new THREE.MeshStandardMaterial({map,normalMap:lie,normalScale:new THREE.Vector2(1.5,1.5),roughness:.95,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6});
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
    dispose() {scene.remove(mesh);geometry.dispose();map.dispose();lie.dispose();material.dispose();},
  };
}
