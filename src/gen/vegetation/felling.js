// Trees the player brings down. VegetationLod hands over the standing tree: it vanishes
// from every tier at once and, if asked, comes back as one free object to topple, with
// a stump left behind. Main thread.
import * as THREE from 'three';
import {STRIDE} from '../../core/packets.js';
import {createFoliageMaterial} from './materials.js';
import {FORM_SIZE} from './species.js';
import {gainOf} from './calibration.js';

const REACH=.45,STUMPS=96;

/** 't:<x*20>,<z*20>' -> [x,z] */
export function treePlace(id) {
  const m=/^t:(-?\d+),(-?\d+)$/.exec(id);
  return m?[m[1]/20,m[2]/20]:null;
}

export class Felling {
  constructor(lod) {
    this.lod=lod;
    this.gone=[];            // [x,z] of felled trees: a tile that returns stays without them
    this.materials=new Map();
    this.stumps=null;
  }

  /** The standing tree nearest a point: {cell,o,row} or null. */
  find(x,z,reach=REACH) {
    let best=null,d=reach;
    for (const cell of this.lod.cells) {
      if (cell.kind.form.group!=='tree' || Math.hypot(cell.x-x,cell.z-z)>cell.r+reach) continue;
      for (let i=0,o=0;i<cell.count;i++,o+=STRIDE) {
        if (!cell.data[o+5]) continue;
        const q=Math.hypot(cell.data[o]-x,cell.data[o+2]-z);
        if (q<d) {d=q;best={cell,o,row:cell.data.slice(o,o+STRIDE)};}
      }
    }
    return best;
  }

  /** Takes a tree out of every tier and the shadow map. */
  erase({cell,o,row}) {
    for (let k=4;k<7;k++) cell.data[o+k]=0;
    for (const mesh of this.lod.tiles.get(cell.tile)?.meshes ?? []) {
      const buffer=mesh.geometry.getAttribute('iPlace')?.data;
      if (!buffer) continue;
      const d=buffer.array;
      for (let q=0;q<d.length;q+=STRIDE) if (Math.abs(d[q]-row[0])<.01 && Math.abs(d[q+2]-row[2])<.01) {
        for (let k=4;k<7;k++) d[q+k]=0;
        buffer.addUpdateRange(q,STRIDE);
        buffer.needsUpdate=true;
      }
    }
    this.gone.push([row[0],row[2]]);
  }

  isGone(x,z) {return this.gone.some(([a,b])=>Math.abs(a-x)<.05 && Math.abs(b-z)<.05);}

  /** One free tree standing where `row` stood: rotate `object` about its foot to topple it. */
  object(form,row) {
    const tier=form.tiers[0],g=new THREE.InstancedBufferGeometry(),data=row.slice();
    data[0]=data[1]=data[2]=0;
    for (const key of ['position','normal','uv','vegData']) g.setAttribute(key,tier.geometry.getAttribute(key));
    g.setIndex(tier.geometry.index);
    const buffer=new THREE.InstancedInterleavedBuffer(data,STRIDE,1);
    g.setAttribute('iPlace',new THREE.InterleavedBufferAttribute(buffer,4,0));
    g.setAttribute('iScale',new THREE.InterleavedBufferAttribute(buffer,4,4));
    g.setAttribute('iTint',new THREE.InterleavedBufferAttribute(buffer,4,8));
    g.instanceCount=1;
    if (!this.materials.has(form.name)) {
      const {textures,uniforms}=this.lod.prototypes;
      this.materials.set(form.name,createFoliageMaterial({textures,uniforms,size:new THREE.Vector2(form.height,form.reference),range:new THREE.Vector4(0,0,0,0),wind:false,gain:gainOf(form.name,'near')}));
    }
    const mesh=new THREE.Mesh(g,this.materials.get(form.name)),group=new THREE.Group();
    mesh.frustumCulled=false;
    mesh.receiveShadow=true;
    group.position.set(row[0],row[1],row[2]);
    group.add(mesh);
    group.userData.dispose=()=>{
      for (const key of ['position','normal','uv','vegData']) g.deleteAttribute(key);
      g.setIndex(null);g.dispose();group.removeFromParent();
    };
    return group;
  }

  stump(row,radius,height) {
    if (!this.stumps) {
      const side=new THREE.CylinderGeometry(1,1.5,1,11,1,true).toNonIndexed(),top=new THREE.CircleGeometry(1,11).rotateX(-Math.PI/2).translate(0,.5,0).toNonIndexed();
      const join=(name,n)=>{const a=new Float32Array(side.getAttribute(name).array.length+top.getAttribute(name).array.length);a.set(side.getAttribute(name).array);a.set(top.getAttribute(name).array,side.getAttribute(name).array.length);return new THREE.BufferAttribute(a,n);};
      const g=new THREE.BufferGeometry(),count=side.getAttribute('position').count,total=count+top.getAttribute('position').count,color=new Float32Array(total*3);
      for (let i=0;i<total;i++) color.set(i<count?[.11,.09,.07]:[.46,.34,.2],i*3);
      g.setAttribute('position',join('position',3));g.setAttribute('normal',join('normal',3));g.setAttribute('color',new THREE.BufferAttribute(color,3));
      side.dispose();top.dispose();
      this.stumps=new THREE.InstancedMesh(g,new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}),STUMPS);
      Object.assign(this.stumps,{count:0,frustumCulled:false,castShadow:true,receiveShadow:true,name:'veg:stumps'});
      this.lod.group.add(this.stumps);
      this.next=0;
    }
    const m=new THREE.Matrix4().makeScale(radius,height,radius);
    m.setPosition(row[0],row[1]+height*.5-.06,row[2]);
    this.stumps.setMatrixAt(this.next%STUMPS,m);
    this.next++;
    this.stumps.count=Math.min(STUMPS,this.next);
    this.stumps.instanceMatrix.needsUpdate=true;
  }

  /** -> {species,form,height,radius,trunk,matrix,object} or null. `object` is not yet in the scene. */
  fell(x,z,{stump=true,object=true,reach=1}={}) {
    const hit=this.find(x,z,reach);
    if (!hit) return null;
    const {row,cell:{kind:{form}}}=hit,[H,R]=FORM_SIZE[form.name],height=H*row[5],radius=R*(row[4]+row[6])/2;
    const trunk=Math.max(.07,Math.min(.75,height*.0155*(.6+.2*(row[4]+row[6])))),high=Math.min(.55,.22+trunk*.7);
    this.erase(hit);
    if (stump) this.stump(row,trunk*1.05,high);
    const matrix=new THREE.Matrix4().compose(new THREE.Vector3(row[0],row[1],row[2]),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),row[3]),new THREE.Vector3(row[4],row[5],row[6]));
    return {species:form.name,form:form.name,height,radius,trunk,matrix,tint:[row[8],row[9],row[10]],object:object?this.object(form,row):null};
  }

  dispose() {
    for (const m of this.materials.values()) m.dispose();
    this.stumps?.geometry.dispose();
    this.stumps?.material.dispose();
  }
}
