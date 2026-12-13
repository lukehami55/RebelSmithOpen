// Main thread. A small modelling vocabulary for kit prototypes: merged geometry with
// position, normal, color (linear) and uv=(palette slot, finish class).
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

/** Finish classes understood by the piece material. */
export const MATTE=0,METAL=1,PLASTIC=2,WOOD=3,CLOTH=4,STONE=5,DARK=6,LAMP=7,FLAG=8;

const V=p=>new THREE.Vector3(...p);
const UP=new THREE.Vector3(0,1,0);
const paintOf=p=>typeof p==='string'?{c:p}:p;

export class Model {
  constructor() {this.parts=[];}

  /** paint: '#hex' or {c:'#hex', s:slot 1..6, m:finish class}. */
  add(geometry,paint) {
    const {c='#ffffff',s=0,m=MATTE}=paintOf(paint),colour=new THREE.Color(c),n=geometry.attributes.position.count;
    const color=new Float32Array(n*3),uv=new Float32Array(n*2);
    for (let i=0;i<n;i++) {color[i*3]=colour.r;color[i*3+1]=colour.g;color[i*3+2]=colour.b;uv[i*2]=s;uv[i*2+1]=m;}
    for (const k of Object.keys(geometry.attributes)) if (k!=='position' && k!=='normal') geometry.deleteAttribute(k);
    if (!geometry.attributes.normal) geometry.computeVertexNormals();
    geometry.setAttribute('color',new THREE.BufferAttribute(color,3));
    geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2));
    if (!geometry.index) geometry.setIndex([...Array(n).keys()]);
    this.parts.push(geometry);
    return this;
  }
  place(geometry,x=0,y=0,z=0,rx=0,ry=0,rz=0) {
    return geometry.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),new THREE.Vector3(1,1,1)));
  }
  box(w,h,d,x,y,z,paint,{rx=0,ry=0,rz=0}={}) {return this.add(this.place(new THREE.BoxGeometry(w,h,d),x,y,z,rx,ry,rz),paint);}
  /** Printed or recessed detail. Four corners per mark, counter-clockwise from outside. */
  faces(quads,paint) {
    const g=new THREE.BufferGeometry(),points=[],index=[];
    for (const quad of quads) {
      const k=points.length/3;
      for (const p of quad) points.push(...p);
      index.push(k,k+1,k+2,k,k+2,k+3);
    }
    g.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
    g.setIndex(index);
    return this.add(g,paint);
  }
  /** Upright cylinder from y to y+h. */
  post(x,y,z,h,r,paint,n=8,top=r) {return this.add(this.place(new THREE.CylinderGeometry(top,r,h,n),x,y+h/2,z),paint);}
  disc(x,y,z,r,paint,n=20) {return this.add(this.place(new THREE.CircleGeometry(r,n),x,y,z,-Math.PI/2),paint);}
  ball(x,y,z,r,paint,n=8,m=6,sy=1) {
    const g=new THREE.SphereGeometry(r,n,m);
    g.scale(1,sy,1);
    return this.add(this.place(g,x,y,z),paint);
  }
  /** Round bar between two points. */
  bar(a,b,r,paint,n=6,cap=false) {
    const u=V(a),v=V(b),d=v.clone().sub(u),l=d.length(),g=new THREE.CylinderGeometry(r,r,l,n,1,!cap);
    g.applyMatrix4(new THREE.Matrix4().compose(u.add(v).multiplyScalar(.5),new THREE.Quaternion().setFromUnitVectors(UP,d.divideScalar(l)),new THREE.Vector3(1,1,1)));
    return this.add(g,paint);
  }
  /** Rectangular bar between two points. */
  beam(a,b,w,h,paint) {
    const u=V(a),v=V(b),d=v.clone().sub(u),l=d.length(),z=d.clone().divideScalar(l);
    const x=new THREE.Vector3().crossVectors(UP,z);
    if (x.lengthSq()<1e-6) x.set(1,0,0);
    x.normalize();
    const y=new THREE.Vector3().crossVectors(z,x),g=new THREE.BoxGeometry(w,h,l);
    g.applyMatrix4(new THREE.Matrix4().makeBasis(x,y,z).setPosition(u.add(v).multiplyScalar(.5)));
    return this.add(g,paint);
  }
  tube(points,r,paint,{n=6,steps=points.length*3,closed=false}={}) {
    return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(V),closed),steps,r,n,closed),paint);
  }
  torus(x,y,z,R,r,paint,{n=6,m=20,flat=true}={}) {return this.add(this.place(new THREE.TorusGeometry(R,r,n,m),x,y,z,flat?Math.PI/2:0),paint);}
  lathe(profile,paint,n=16,x=0,y=0,z=0) {return this.add(this.place(new THREE.LatheGeometry(profile.map(p=>new THREE.Vector2(...p)),n),x,y,z),paint);}
  /** Outline in the xy plane pushed along z, centred on z. */
  plate(outline,depth,x,y,z,paint,{holes=[],ry=0,rx=0}={}) {
    const shape=new THREE.Shape(outline.map(p=>new THREE.Vector2(...p)));
    for (const h of holes) shape.holes.push(new THREE.Path(h.map(p=>new THREE.Vector2(...p))));
    const g=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:8});
    g.translate(0,0,-depth/2);
    return this.add(this.place(g,x,y,z,rx,ry),paint);
  }
  /** Grid of points [row][column] with two faces. Optionally close the exposed ends. */
  sheet(rows,thickness,paint,{inner=null,ends=false}={}) {
    const R=rows.length,C=rows[0].length;
    const at=(i,j)=>V(rows[Math.max(0,Math.min(R-1,i))][Math.max(0,Math.min(C-1,j))]);
    const normal=(i,j)=>{
      const a=at(i+1,j).sub(at(i-1,j)),b=at(i,j+1).sub(at(i,j-1));
      const n=new THREE.Vector3().crossVectors(b,a);
      // A row or column pinched to a point borrows its neighbour's slope.
      if (n.lengthSq()<1e-9) {const k=i<R/2?i+1:i-1;n.crossVectors(at(k,j+1).sub(at(k,j-1)),at(k+1,j).sub(at(k-1,j)));}
      return n.normalize();
    };
    const normals=rows.map((row,i)=>row.map((_,j)=>normal(i,j)));
    const face=(flip)=>{
      const p=[],n=[],idx=[];
      for (let i=0;i<R;i++) for (let j=0;j<C;j++) {
        const q=normals[i][j],o=at(i,j);
        if (flip) o.addScaledVector(q,-thickness);
        p.push(o.x,o.y,o.z);
        n.push(...(flip?[-q.x,-q.y,-q.z]:[q.x,q.y,q.z]));
      }
      for (let i=0;i+1<R;i++) for (let j=0;j+1<C;j++) {
        const a=i*C+j,b=a+1,c=a+C,d=c+1;
        idx.push(...(flip?[a,c,b,b,c,d]:[a,b,c,b,d,c]));
      }
      const g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
      g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));
      g.setIndex(idx);
      return g;
    };
    this.add(face(false),inner ?? paint);
    this.add(face(true),paint);
    if (ends) {
      const quads=[];
      for (const i of [0,R-1]) {
        const lip=rows[i].map((_,j)=>at(i,j).addScaledVector(normals[i][j],-thickness).toArray());
        for (let j=0;j<C-1;j++) {
          const q=[rows[i][j+1],rows[i][j],lip[j],lip[j+1]];
          quads.push(i===0?q:q.reverse());
        }
      }
      this.faces(quads,paint);
    }
    return this;
  }
  build() {
    const g=mergeGeometries(this.parts);
    g.computeBoundingSphere();
    this.parts=[];
    return g;
  }
}

export const triangles=g=>(g.index?g.index.count:g.attributes.position.count)/3;
