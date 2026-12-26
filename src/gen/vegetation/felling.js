// Trees the player brings down. VegetationLod hands over the standing tree: it vanishes
// from every tier at once and, if asked, comes back as one free object to topple, with
// a stump left behind. Main thread.
import * as THREE from 'three';
import {STRIDE} from '../../core/packets.js';
import {createFoliageMaterial} from './materials.js';
import {FORM_SIZE} from './species.js';
import {gainOf} from './calibration.js';
import {modelOf,withModel} from './grove.js';
import {LIMB} from './hem.js';
import {note,noting} from '../../world/undo.js';

const REACH=.45,STUMPS=96;

// Fire in a crown: it climbs from below, leaves brown, glow at the edge and are gone, and what is left standing is
// charred trunk and branches. uBurn 0 green .. 1 bare, uEmber how brightly the edge still glows.
const CELLS=`
varying vec3 vBurnAt;
uniform vec2 uBurn;
float burnHash(vec3 p) {p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float burnNoise(vec3 p) {
  vec3 i=floor(p),f=p-i;f=f*f*(3.-2.*f);
  float a=mix(mix(burnHash(i),burnHash(i+vec3(1.,0.,0.)),f.x),mix(burnHash(i+vec3(0.,1.,0.)),burnHash(i+vec3(1.,1.,0.)),f.x),f.y);
  float b=mix(mix(burnHash(i+vec3(0.,0.,1.)),burnHash(i+vec3(1.,0.,1.)),f.x),mix(burnHash(i+vec3(0.,1.,1.)),burnHash(i+1.),f.x),f.y);
  return mix(a,b,f.z);
}
`;
function burning(material,burn) {
  const before=material.onBeforeCompile,key=material.customProgramCacheKey;
  material.onBeforeCompile=(shader,renderer)=>{
    before(shader,renderer);
    shader.uniforms.uBurn=burn;
    shader.vertexShader=shader.vertexShader.replace('varying vec4 vLeaf;','varying vec4 vLeaf;\nvarying vec3 vBurnAt;').replace('vLeaf=vec4(iTint','vBurnAt=vec3(position.x*iScale.x,position.y/uSize.x,position.z*iScale.z);\nvLeaf=vec4(iTint');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\n'+CELLS)
      .replace('vegLeaf=vLeaf.a*(1.-vegTwig);',`vegLeaf=vLeaf.a*(1.-vegTwig);
float burnN=burnNoise(vec3(vBurnAt.x,vBurnAt.y*9.,vBurnAt.z)*1.15)*.6+burnNoise(vec3(vBurnAt.x,vBurnAt.y*9.,vBurnAt.z)*4.3)*.4;
float burnFront=uBurn.x*1.75-.12-vBurnAt.y*.55;
float burnGap=burnN*.85+.08-burnFront;
if (vegLeaf>.5 && burnGap<0. && burnN<.93) discard;
float burnEdge=vegLeaf*smoothstep(.16,.0,burnGap)*step(.001,uBurn.x);`)
      .replace('vegThrough=diffuseColor.rgb',`diffuseColor.rgb=vegLeaf>.5?mix(mix(diffuseColor.rgb,vec3(.2,.12,.045)*(.7+.6*burnN),smoothstep(1.05,.5,burnGap)*step(.001,uBurn.x)),vec3(.03,.02,.012),smoothstep(.42,.06,burnGap)*step(.001,uBurn.x)):mix(diffuseColor.rgb,vec3(.016,.0145,.0135)*(.6+.9*burnN),.94*smoothstep(0.,.5,uBurn.x*1.5-vBurnAt.y*.3+(burnN-.5)*.35));
vegThrough=diffuseColor.rgb`)
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.2,.26,.03)*(burnEdge*burnEdge*.75+(1.-vegLeaf)*smoothstep(.64,.82,burnN)*smoothstep(.2,.7,uBurn.x)*.16)*uBurn.y;');
  };
  material.customProgramCacheKey=()=>key()+'|burn';
  return material;
}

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
    if (lod.prototypes?.forms && lod.group) for (const g of this.warmers()) lod.group.add(g);
  }

  /** The standing tree nearest a point: {cell,o,row} or null. */
  find(x,z,reach=REACH,group='tree') {
    let best=null,d=reach;
    for (const cell of this.lod.about(x,z,reach)) {
      if (cell.kind.form.group!==group || Math.hypot(cell.x-x,cell.z-z)>cell.r+reach) continue;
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
    // Looked for again when it is put back: the rows of a tile change places with the season (lod.js part).
    const size=(a,b,c)=>{
      for (const mesh of this.lod.tiles.get(cell.tile)?.meshes ?? []) {
        const buffer=mesh.geometry.getAttribute('iPlace')?.data;
        if (!buffer) continue;
        const d=buffer.array;
        for (let q=0;q<d.length;q+=STRIDE) if (Math.abs(d[q]-row[0])<.01 && Math.abs(d[q+2]-row[2])<.01) {
          d[q+4]=a;d[q+5]=b;d[q+6]=c;
          buffer.addUpdateRange(q,STRIDE);
          buffer.needsUpdate=true;
        }
      }
    };
    for (let k=4;k<7;k++) cell.data[o+k]=0;
    size(0,0,0);
    this.lod.changed();
    this.gone.push([row[0],row[2]]);
    if (noting()) note({run:()=>{
      for (let k=4;k<7;k++) cell.data[o+k]=row[k];
      size(row[4],row[5],row[6]);
      this.lod.changed();
      for (const mesh of this.lod.tiles.get(cell.tile)?.meshes ?? []) if (mesh.twigs) this.lod.loose.add(mesh);
    }});
  }

  isGone(x,z) {return this.gone.some(([a,b])=>Math.abs(a-x)<.05 && Math.abs(b-z)<.05);}

  /** A shrub, hedge or bed plant leaves the ground: {name,row,height,radius} or null. It stays gone. */
  takeShrub(x,z,reach=REACH) {
    const hit=this.find(x,z,reach,'shrub');
    if (!hit) return null;
    const [H,R]=FORM_SIZE[hit.cell.kind.form.name] ?? [1,.5];
    this.erase(hit);
    return {name:hit.cell.kind.form.name,row:hit.row,height:H*hit.row[5],radius:R*(hit.row[4]+hit.row[6])/2};
  }
  /** Shrubs near a point: [{x,y,z,height,radius}]. */
  shrubs(x,z,reach) {
    const out=[];
    for (const cell of this.lod.about(x,z,reach)) {
      if (cell.kind.form.group!=='shrub' || Math.hypot(cell.x-x,cell.z-z)>cell.r+reach) continue;
      const [H,R]=FORM_SIZE[cell.kind.form.name] ?? [1,.5];
      for (let i=0,o=0;i<cell.count;i++,o+=STRIDE) if (cell.data[o+5] && Math.hypot(cell.data[o]-x,cell.data[o+2]-z)<reach) out.push({name:cell.kind.form.name,x:cell.data[o],y:cell.data[o+1],z:cell.data[o+2],height:H*cell.data[o+5],radius:R*(cell.data[o+4]+cell.data[o+6])/2,tint:[cell.data[o+8],cell.data[o+9],cell.data[o+10]]});
    }
    return out;
  }

  /** One free tree standing where `row` stood: rotate `object` about its foot to topple it. */
  object(form,row,{burn=null,far=false}={}) {
    const tier=(far && form.tiers.find(t=>t.name==='far')) || form.tiers[0],g=new THREE.InstancedBufferGeometry(),data=row.slice();
    data[0]=data[1]=data[2]=0;
    // A row made up for a form (sim/sandbox/rehearse.js) names no individual of it.
    // On its way down no other crown closes it in.
    if (data[7]>=LIMB) data[7]%=LIMB;
    if (form.models && !form.models.includes(modelOf(data[3]))) data[3]=withModel(data[3],form.models[0]);
    const own=Object.keys(tier.geometry.attributes);
    for (const key of own) g.setAttribute(key,tier.geometry.getAttribute(key));
    g.setIndex(tier.geometry.index);
    const buffer=new THREE.InstancedInterleavedBuffer(data,STRIDE,1);
    g.setAttribute('iPlace',new THREE.InterleavedBufferAttribute(buffer,4,0));
    g.setAttribute('iScale',new THREE.InterleavedBufferAttribute(buffer,4,4));
    g.setAttribute('iTint',new THREE.InterleavedBufferAttribute(buffer,4,8));
    g.instanceCount=1;
    const {textures,uniforms}=this.lod.prototypes,kind=form.models?'grown':form.name;
    const make=()=>createFoliageMaterial({textures,uniforms,size:new THREE.Vector2(form.height,form.reference),range:new THREE.Vector4(0,0,0,0),wind:false,gain:gainOf(form.name,'near'),grove:form.grove});
    if (!burn && !this.materials.has(kind)) this.materials.set(kind,make());
    const material=burn?burning(make(),burn):this.materials.get(kind);
    const mesh=new THREE.Mesh(g,material),group=new THREE.Group();
    mesh.frustumCulled=false;
    mesh.receiveShadow=true;
    group.position.set(row[0],row[1],row[2]);
    group.add(mesh);
    // Bare, its twigs are drawn apart (glsl.js BARE_SHARE); in a fire they go first.
    let sticks=null;
    if (tier.twigs && uniforms.uLeaf?.value<1 && !burn) {
      const key=kind+':twigs';
      if (!this.materials.has(key)) this.materials.set(key,createFoliageMaterial({textures,uniforms,size:new THREE.Vector2(form.height,form.reference),range:new THREE.Vector4(0,0,0,0),wind:false,grove:form.grove,twigs:true}));
      sticks=new THREE.Mesh(g,this.materials.get(key));sticks.frustumCulled=false;sticks.renderOrder=3.7;group.add(sticks);
    }
    group.userData.dispose=()=>{
      for (const key of own) g.deleteAttribute(key);
      g.setIndex(null);g.dispose();group.removeFromParent();
      if (burn) material.dispose();
    };
    return group;
  }

  /** Hidden stand-ins of what a fall or a fire draws (stumps, a burning crown), so its programs are made before play. */
  warmers() {
    this.stumpMesh();
    // The grown trees and the other plants are drawn by programs of their own.
    const able=Object.values(this.lod.prototypes.forms).filter(f=>f.tiers?.[0]?.geometry && FORM_SIZE[f.name]);
    return [able.find(f=>f.models),able.find(f=>!f.models)].filter(Boolean).map(form=>{
      const row=new Float32Array(STRIDE);row[4]=row[5]=row[6]=1e-4;
      const g=this.object(form,row,{burn:{value:new THREE.Vector2(0,0)}});
      g.visible=false;
      return g;
    });
  }

  stumpMesh() {
    if (!this.stumps) {
      const side=new THREE.CylinderGeometry(1,1.5,1,11,1,true).toNonIndexed(),top=new THREE.CircleGeometry(1,11).rotateX(-Math.PI/2).translate(0,.5,0).toNonIndexed();
      const join=(name,n)=>{const a=new Float32Array(side.getAttribute(name).array.length+top.getAttribute(name).array.length);a.set(side.getAttribute(name).array);a.set(top.getAttribute(name).array,side.getAttribute(name).array.length);return new THREE.BufferAttribute(a,n);};
      const g=new THREE.BufferGeometry(),count=side.getAttribute('position').count,total=count+top.getAttribute('position').count,color=new Float32Array(total*3);
      for (let i=0;i<total;i++) color.set(i<count?[.11,.09,.07]:[.46,.34,.2],i*3);
      g.setAttribute('position',join('position',3));g.setAttribute('normal',join('normal',3));g.setAttribute('color',new THREE.BufferAttribute(color,3));
      side.dispose();top.dispose();
      this.stumps=new THREE.InstancedMesh(g,new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}),STUMPS);
      Object.assign(this.stumps,{count:0,visible:false,frustumCulled:false,castShadow:true,receiveShadow:true,name:'veg:stumps'});
      this.lod.group.add(this.stumps);
      this.next=0;
    }
    return this.stumps;
  }

  stump(row,radius,height) {
    this.stumpMesh();
    const m=new THREE.Matrix4().makeScale(radius,height,radius);
    m.setPosition(row[0],row[1]+height*.5-.06,row[2]);
    this.stumps.setMatrixAt(this.next%STUMPS,m);
    this.next++;
    this.stumps.count=Math.min(STUMPS,this.next);
    this.stumps.visible=true;
    this.stumps.instanceMatrix.needsUpdate=true;
  }

  /** -> {species,form,height,radius,trunk,matrix,object} or null. `object` is not yet in the scene. */
  fell(x,z,{stump=true,object=true,reach=1,burn=null,far=false}={}) {
    const hit=this.find(x,z,reach);
    if (!hit) return null;
    const {row,cell:{kind:{form}}}=hit,[H,R]=FORM_SIZE[form.name],height=H*row[5],radius=R*(row[4]+row[6])/2;
    const trunk=Math.max(.07,Math.min(.75,height*.0155*(.6+.2*(row[4]+row[6])))),high=Math.min(.55,.22+trunk*.7);
    this.erase(hit);
    if (stump) this.stump(row,trunk*1.05,high);
    const matrix=new THREE.Matrix4().compose(new THREE.Vector3(row[0],row[1],row[2]),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),row[3]),new THREE.Vector3(row[4],row[5],row[6]));
    return {species:form.name,form:form.name,height,radius,trunk,matrix,tint:[row[8],row[9],row[10]],object:object?this.object(form,row,{burn,far}):null,row};
  }

  dispose() {
    for (const m of this.materials.values()) m.dispose();
    this.stumps?.dispose();
    this.stumps?.geometry.dispose();
    this.stumps?.material.dispose();
  }
}
