// Metres. Cylinders start at y, boxes are centred, sheet fronts face +z.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export const C={steel:'#849196',galv:'#a7b0ae',edge:'#c7ccca',dark:'#344044',black:'#20282b',
  wood:'#866344',red:'#bf3028',yellow:'#e2ae2e',blue:'#214879',green:'#275d48',glass:'#98b8b7',
  lens:'#e9e6d5',concrete:'#a09e93',rubber:'#252728',iron:'#555550'};
export function tint(geometry,color,code=0) {
  const g=geometry.index?geometry.toNonIndexed():geometry,n=g.attributes.position.count;
  const c=new THREE.Color(color),rgb=new Float32Array(3*n),uv=new Float32Array(2*n);
  for (let i=0;i<n;i++) {c.toArray(rgb,i*3);uv[2*i]=-1;uv[2*i+1]=code;}
  g.setAttribute('uv',new THREE.BufferAttribute(uv,2));
  g.setAttribute('color',new THREE.BufferAttribute(rgb,3));return g;
}
export function at(g,x=0,y=0,z=0,rx=0,ry=0,rz=0) {
  return g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),new THREE.Vector3(1,1,1)));
}
export const box=(w,h,d,c,x=0,y=0,z=0,ry=0,code=0)=>at(tint(new THREE.BoxGeometry(w,h,d),c,code),x,y,z,0,ry);
// Extrusions let into other pieces. Keep only the visible faces, including in the shadow pass.
export function section(w,h,d,c,x,y,z,faces='rlfb',ry=0) {
  const g=new THREE.BoxGeometry(w,h,d),ix=g.index.array,keep=[];
  for (const face of faces) {
    const i='rludfb'.indexOf(face)*6;
    keep.push(...ix.subarray(i,i+6));
  }
  g.setIndex(keep);
  return at(tint(g,c),x,y,z,0,ry);
}
export const inset=(w,h,c,x,y,z,ry=0,code=0)=>at(tint(new THREE.PlaneGeometry(w,h),c,code),x,y,z,0,ry);
export const cyl=(r0,r1,h,c,x=0,y=0,z=0,n=8,code=0,open=false)=>at(tint(new THREE.CylinderGeometry(r1,r0,h,n,1,open),c,code),x,y+h/2,z);
export function rod(a,b,r0,c,n=6,r1=r0,open=true,code=0) {
  const u=new THREE.Vector3(...a),v=new THREE.Vector3(...b),axis=v.clone().sub(u);
  const g=tint(new THREE.CylinderGeometry(r1,r0,axis.length(),n,1,open),c,code);
  return g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),axis.normalize())).translate(...u.lerp(v,.5).toArray());
}
export function tube(points,r,c,steps=6,sides=6) {
  return tint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),steps,r,sides),c);
}
export function merge(parts) {
  const g=mergeGeometries(parts.flat());g.computeBoundingSphere();return g;
}
// Fold a punched or stamped outline into a shallow solid. End faces and folded edges have distinct normals.
export function slab(outline,depth,color,x=0,y=0,z=0) {
  const points=outline.map(([x,y])=>new THREE.Vector2(x,y));
  if (THREE.ShapeUtils.isClockWise(points)) points.reverse();
  const pos=[];
  const vertex=(i,d)=>pos.push(points[i].x,points[i].y,d);
  for (const [a,b,c] of THREE.ShapeUtils.triangulateShape(points,[])) {
    vertex(a,depth/2);vertex(b,depth/2);vertex(c,depth/2);
    vertex(c,-depth/2);vertex(b,-depth/2);vertex(a,-depth/2);
  }
  for (let a=0;a<points.length;a++) {
    const b=(a+1)%points.length;
    vertex(a,-depth/2);vertex(b,-depth/2);vertex(b,depth/2);
    vertex(a,-depth/2);vertex(b,depth/2);vertex(a,depth/2);
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.computeVertexNormals();return tint(g,color).translate(x,y,z);
}
export function clipped(w,h,r) {
  const x=w/2,y=h/2;
  return [[-x+r,-y],[x-r,-y],[x,-y+r],[x,y-r],[x-r,y],[-x+r,y],[-x,y-r],[-x,-y+r]];
}
// A ring can specify the finish of the band leading up to it. No caps between bands.
export function turned(rings,c,n=8,code=0,ends='both') {
  const parts=[];
  for (let i=1;i<rings.length;i++) {
    const [r0,y0]=rings[i-1],[r1,y1]=rings[i];
    const wall=new THREE.LatheGeometry([new THREE.Vector2(r0,y0),new THREE.Vector2(r1,y1)],n);
    // A two-point LatheGeometry leaves the last row at the profile's
    // length. Give both ends equal normal weight before interpolation.
    wall.normalizeNormals();
    parts.push(tint(wall,rings[i][2] ?? c,code));
  }
  for (const [i,angle] of [[0,Math.PI/2],[rings.length-1,-Math.PI/2]]) {
    if (ends==='open' || (ends==='top' && i===0)) continue;
    const [r,y,finish=c]=rings[i];parts.push(tint(new THREE.CircleGeometry(r,n,angle),finish,code).rotateX(angle).translate(0,y,0));
  }
  return merge(parts);
}
export const disc=(r,c,x,y,z,n=10,code=0)=>tint(new THREE.CircleGeometry(r,n),c,code).translate(x,y,z);
