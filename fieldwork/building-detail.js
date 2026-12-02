import {BufferAttribute,BufferGeometry,Mesh} from '../vendor/three.module.js';

export class WindowBuffer {
  positions=[];
  colors=[];
  indices=[];
  glazing=[];

  quad(a,b,c,d,color,glazing=false) {
    const start=this.positions.length/3;
    this.positions.push(a[0],a[1],a[2],b[0],b[1],b[2],c[0],c[1],c[2],d[0],d[1],d[2]);
    const append=tint=>this.colors.push(Math.round(tint.r*65535),Math.round(tint.g*65535),Math.round(tint.b*65535));
    if (Array.isArray(color)) for (const tint of color) append(tint);
    else for (let i=0;i<4;i++) append(color);
    this.indices.push(start,start+1,start+2,start,start+2,start+3);
    if (glazing) this.glazing.push(start,start+1,start+2,start,start+2,start+3);
  }

  mesh(material) {
    const {positions,colors,indices,glazing}=this;
    const geometry=new BufferGeometry();
    const data=positions.length/3>65535?Uint32Array:Uint16Array;
    // Both ranges use these same glazing vertices at their exact locations.
    const index=new data(indices.length+glazing.length);
    index.set(indices);
    index.set(glazing,indices.length);
    geometry.setAttribute('position',new BufferAttribute(new Float32Array(positions),3));
    geometry.setAttribute('color',new BufferAttribute(new Uint16Array(colors),3,true));
    // Compute each face normal from the full range only. The coarse range
    // references the already lit panes and adds no extra faces to the normals.
    geometry.setIndex(new BufferAttribute(index.subarray(0,indices.length),1));
    geometry.computeVertexNormals();
    geometry.setIndex(new BufferAttribute(index,1));
    geometry.setDrawRange(0,indices.length);
    geometry.computeBoundingBox();
    const {array:normal}=geometry.attributes.normal;
    const packed=new Int16Array(normal.length);
    for (let i=0;i<packed.length;i++) packed[i]=Math.round(normal[i]*32767);
    geometry.setAttribute('normal',new BufferAttribute(packed,3,true));
    const mesh=new Mesh(geometry,material);
    mesh.userData.windowDetail={near:indices.length,far:glazing.length,full:true};
    return mesh;
  }
}

export function setWindowDetail(mesh,position,loadFactor) {
  const state=mesh.userData.windowDetail;
  const threshold=100+25*loadFactor+(state.full?20:0);
  const full=mesh.geometry.boundingBox.distanceToPoint(position)<=threshold;
  if (full===state.full) return false;
  state.full=full;
  mesh.geometry.setDrawRange(full?0:state.near,full?state.near:state.far);
  return true;
}
