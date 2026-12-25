// Draws all resident vegetation. Distance alone decides what is drawn: ranges are
// fixed, buffers grow instead of capping, and the shader thins every model (glsl.js vegGrown).
// Impostors are static per tile; only the close tiers are refilled each frame.
import * as THREE from 'three';
import {STRIDE} from '../../core/packets.js';
import {measureAmbient} from './ambient.js';
import {FAR_KIND} from './far-trees.js';
import {Felling,treePlace} from './felling.js';
import {TREES} from './species.js';
import {withModel} from './grove.js';
import {leafOn} from './season.js';
import {hashPoint} from '../../core/rng.js';

const CELL=32,squareOf=(i,j)=>i*1000003+j;
const BUCKETS=24;
const SHRUB_SHADOW=70;
/** Bare twigs are laid over everything solid, water and marks on the ground too, before smoke, light and fire. */
const TWIGS_LAST=3.7;

// Prototype attributes are shared by many instanced geometries: detach them before
// disposing one, or three deletes GL buffers the others still use.
function release(geometry) {
  for (const key of Object.keys(geometry.attributes)) if (!geometry.getAttribute(key).isInterleavedBufferAttribute && !geometry.getAttribute(key).isInstancedBufferAttribute) geometry.deleteAttribute(key);
  geometry.setIndex(null);
  geometry.dispose();
}

/** Growable instanced mesh fed from packet rows. */
class Pool {
  constructor(parent,geometry,material,{shadow=null,prepass=null,twigs=null,bare=null,name=''}={}) {
    this.base=geometry;
    if (twigs) {
      this.twigs=new THREE.Mesh(new THREE.InstancedBufferGeometry(),twigs.material);
      Object.assign(this.twigs,{frustumCulled:false,matrixAutoUpdate:false,visible:false,name:name+':twigs',renderOrder:TWIGS_LAST+.01});
      this.twigIndex=twigs.geometry.index;
      bare.add(this.twigs);
    }
    this.count=0;
    this.mesh=new THREE.Mesh(new THREE.InstancedBufferGeometry(),material);
    Object.assign(this.mesh,{frustumCulled:false,matrixAutoUpdate:false,visible:false,name,castShadow:!!shadow,receiveShadow:!shadow,renderOrder:2});
    if (prepass) {
      this.first=new THREE.Mesh(this.mesh.geometry,prepass);
      Object.assign(this.first,{frustumCulled:false,matrixAutoUpdate:false,visible:false,name:name+':depth',renderOrder:1});
      parent.add(this.first);
    }
    this.allocate(128);
    if (shadow) {
      // Present only in shadow maps: the main pass draws no instances of it.
      this.mesh.customDepthMaterial=shadow;
      this.mesh.onBeforeShadow=()=>{this.mesh.geometry.instanceCount=this.count;};
      this.mesh.onBeforeRender=()=>{this.mesh.geometry.instanceCount=0;};
      this.mesh.blank=()=>true; // render/together.js
    }
    parent.add(this.mesh);
  }
  allocate(capacity) {
    const old=this.data,g=new THREE.InstancedBufferGeometry();
    this.capacity=capacity;
    this.data=new Float32Array(capacity*STRIDE);
    if (old) this.data.set(old);
    for (const key of Object.keys(this.base.attributes)) g.setAttribute(key,this.base.getAttribute(key));
    g.setIndex(this.base.index);
    this.buffer=new THREE.InstancedInterleavedBuffer(this.data,STRIDE,1);
    this.buffer.setUsage(THREE.DynamicDrawUsage);
    // The first bufferData sends capacity, subsequent uploads only the changed span.
    this.buffer.onUpload(function() {this.clearUpdateRanges();});
    this.firstDirty=Infinity;this.endDirty=0;
    g.setAttribute('iPlace',new THREE.InterleavedBufferAttribute(this.buffer,4,0));
    g.setAttribute('iScale',new THREE.InterleavedBufferAttribute(this.buffer,4,4));
    g.setAttribute('iTint',new THREE.InterleavedBufferAttribute(this.buffer,4,8));
    g.instanceCount=0;
    release(this.mesh.geometry);
    this.mesh.geometry=g;
    if (this.first) this.first.geometry=g;
    if (this.twigs) {
      // The same rows, and more of each plant.
      const t=new THREE.InstancedBufferGeometry();
      for (const key of Object.keys(g.attributes)) t.setAttribute(key,g.getAttribute(key));
      t.setIndex(this.twigIndex);t.instanceCount=0;
      release(this.twigs.geometry);
      this.twigs.geometry=t;
    }
  }
  push(source,o) {
    if (this.count===this.capacity) this.allocate(this.capacity*2);
    const d=this.data,q=this.count++*STRIDE;
    // The camera can move without changing a single selected row. Compare the
    // actual floats so a cut tree or a new tile at the same distance still wins.
    let k=0;
    while (k<STRIDE && d[q+k]===source[o+k]) k++;
    if (k===STRIDE) return;
    if (q<this.firstDirty) this.firstDirty=q;
    this.endDirty=q+STRIDE;
    for (;k<STRIDE;k++) d[q+k]=source[o+k];
  }
  flush(visibleInMain) {
    const g=this.mesh.geometry;
    this.mesh.visible=this.count>0;
    if (this.first) this.first.visible=this.mesh.visible;
    g.instanceCount=visibleInMain?this.count:0;
    if (this.twigs) {this.twigs.visible=this.mesh.visible;this.twigs.geometry.instanceCount=g.instanceCount;}
    if (!this.endDirty) return;
    // A shadow pass may have skipped the previous flush. Retain unsent rows,
    // including those past a temporarily shorter visible prefix.
    const pending=this.buffer.updateRanges[0];
    if (pending) {
      const end=Math.max(this.endDirty,pending.start+pending.count);
      pending.start=Math.min(this.firstDirty,pending.start);
      pending.count=end-pending.start;
    } else this.buffer.addUpdateRange(this.firstDirty,this.endDirty-this.firstDirty);
    this.buffer.needsUpdate=true;
    this.firstDirty=Infinity;this.endDirty=0;
  }
}

export class VegetationLod {
  constructor({scene,prototypes,shadows=true,early=false,farShadow=true}) {
    this.prototypes=prototypes;
    this.scene=scene;
    this.shadows=shadows;
    // Far trees (520 m on) reading the sun's shadow maps or not (setFarShadow): past the near maps it changes a few pixels.
    this.farShadow=farShadow;
    this.environment=null;
    this.group=new THREE.Group();
    this.group.name='vegetation';
    this.group.matrixAutoUpdate=false;
    scene.add(this.group);
    // What only bare trees are drawn of: in the scene from the first day that has any (season).
    this.bare=new THREE.Group();
    this.bare.name='vegetation bare';this.bare.matrixAutoUpdate=false;
    this.tiles=new Map();
    this.owed=[];
    this.late=new Set();
    this.arriving=new Map();
    this.cells=[];
    // The same cells by the 32 m square they stand in, each with its number in the order they came: see about().
    this.squares=new Map();
    this.serial=0;
    this.frustum=new THREE.Frustum();
    this.matrix=new THREE.Matrix4();
    this.sphere=new THREE.Sphere();
    this.buckets=Array.from({length:BUCKETS},()=>[]);
    this.setImpostorEarly(early);
    this.kinds={};
    // Forms with the same tiers (the grown trees) are drawn together.
    const drawn=new Map(),cast=new Map(),layers=prototypes.impostor.layers ??= new Map();
    this.layers=layers;
    for (const form of Object.values(prototypes.forms)) {
      const last=form.tiers.at(-1);
      if (!drawn.has(form.tiers)) drawn.set(form.tiers,form.tiers.map(t=>{
        const name=`veg:${form.models?'grown':form.name}:${t.name}`,pool=new Pool(this.group,t.geometry,t.material,{prepass:t.prepass,twigs:t.twigs,bare:this.bare,name});
        // Trees with not a leaf on: wood alone, a quarter of the model, and no pass for its depth first.
        if (t.bark) pool.bark=new Pool(this.bare,t.bark.geometry,t.bark.material,{twigs:t.twigs,bare:this.bare,name:name+':bark'});
        return pool;
      }));
      this.kinds[form.name]={form,reach:last.range.w,pools:drawn.get(form.tiers),
        shadow:shadows && form.shadow?cast.get(form.shadow) ?? new Pool(this.group,form.shadow.geometry,last.material,{shadow:form.shadow.depth,name:`veg:${form.models?'grown':form.name}:shadow`}):null};
      if (this.kinds[form.name].shadow) cast.set(form.shadow,this.kinds[form.name].shadow);
    }
    this.pools=[...drawn.values()].flat().flatMap(p=>p.bark?[p,p.bark]:[p]);
    this.casters=[...cast.values()];
    this.quad=new THREE.PlaneGeometry(1,1);
    this.stats={cells:0,instances:0,ms:0};
    this.felling=new Felling(this);
  }

  /**
   * Which individual of a grown form stands at a place, and always the same one: {model, layer of its impostor}. The first time one is
   * asked for, its impostor is owed (bakeOwed). Where the atlas is as good as full (each form not met yet keeps a place) one that is there stands in.
   */
  modelFor(form,x,z) {
    const {atlas}=this.prototypes.impostor,{models}=form,want=models[hashPoint(Math.round(x*20),Math.round(z*20),311)%models.length];
    // Bushes are models at every distance.
    if (form.group==='shrub') return want;
    if (!this.layers.has(want)) {
      const had=models.filter(m=>this.layers.has(m)),spare=Object.values(this.prototypes.forms).filter(f=>f.models && f!==form && !f.models.some(m=>this.layers.has(m))).length;
      if (had.length && atlas.used+this.owed.length+spare>=atlas.room) return had[hashPoint(Math.round(x*20),Math.round(z*20),313)%had.length];
      this.layers.set(want,atlas.used+this.owed.length);
      this.owed.push(want);
    }
    return want;
  }
  bakeOwed() {
    if (this.owed.length) this.prototypes.impostor.bake(this.owed.splice(0));
  }
  /** Row as drawn: a grown tree's yaw says which individual it is. -> impostor layer */
  settle(form,row) {
    if (!form.models) return this.prototypes.impostor.index[form.name];
    const model=this.modelFor(form,row[0],row[2]);
    row[3]=withModel(row[3],model);
    return this.layers.get(model);
  }

  /** packets: InstancePacket[] from generateVegetation for one tile. Unknown kinds are ignored. */
  addTile(key,packets) {
    this.removeTile(key);
    const cells=new Map(),trees=[],distant=[];
    for (const {kind:named,count,data} of packets) {
      if (named===FAR_KIND) {
        for (let i=0;i<count;i++) {const row=data.slice(i*STRIDE,i*STRIDE+STRIDE);distant.push([this.settle(this.kinds[TREES[row[7]]].form,row),row]);}
        continue;
      }
      const kind=named.replace(/^veg:/,''),k=this.kinds[kind];
      if (!k) continue;
      const tint=k.form.tint;
      for (let i=0;i<count;i++) {
        const o=i*STRIDE,id=`${kind}:${Math.floor(data[o]/CELL)},${Math.floor(data[o+2]/CELL)}`;
        let cell=cells.get(id);
        if (!cell) cells.set(id,cell={kind:k,rows:[],square:squareOf(Math.floor(data[o]/CELL),Math.floor(data[o+2]/CELL))});
        const row=data.slice(o,o+STRIDE);
        if (this.felling.gone.length && this.felling.isGone(row[0],row[2])) continue;
        if (tint) for (let c=0;c<3;c++) row[8+c]*=tint[c];
        cell.rows.push(row);
        if (k.form.group==='tree') trees.push([this.settle(k.form,row),row]);
        else if (k.form.models) this.settle(k.form,row);
      }
    }
    this.bakeOwed();
    const list=[];
    for (const {kind,rows,square} of cells.values()) {
      const data=new Float32Array(rows.length*STRIDE);
      const box=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
      let tall=0,stretch=0;
      rows.forEach((row,i)=>{
        data.set(row,i*STRIDE);
        const h=kind.form.height*row[5],w=h*.8+2;
        for (let a=0;a<3;a++) {box[a]=Math.min(box[a],row[a]-(a===1?1:w));box[a+3]=Math.max(box[a+3],row[a]+(a===1?h+1:w));}
        tall=Math.max(tall,h);
        stretch=Math.max(stretch,this.stretch(kind.form,row[5]));
      });
      const x=(box[0]+box[3])/2,y=(box[1]+box[4])/2,z=(box[2]+box[5])/2;
      list.push({tile:key,kind,data,count:rows.length,x,y,z,r:Math.hypot(box[3]-x,box[4]-y,box[5]-z),reach:kind.reach*stretch,square,serial:this.serial++});
    }
    this.cells.push(...list);
    for (const c of list) {const all=this.squares.get(c.square);if (all) all.push(c);else this.squares.set(c.square,[c]);}
    const meshes=[];
    if (trees.length) meshes.push(this.impostors(key,trees,this.prototypes.impostor.material));
    if (distant.length) meshes.push(this.impostors(key,distant,this.prototypes.impostor.farMaterial));
    this.tiles.set(key,{meshes});
  }

  stretch(form,scaleY) {return Math.min(1.3,Math.max(.5,form.height*scaleY/form.reference));}

  /** Adapter for render/instancer.js `external`: {'veg:': lod.external()} */
  external() {
    return {lod:this,add:(key,packet)=>{
      const list=this.arriving.get(key);
      if (list) list.push(packet);else this.arriving.set(key,[packet]);
    },remove:key=>{this.arriving.delete(key);this.removeTile(key);}};
  }

  impostors(key,trees,material) {
    const g=new THREE.InstancedBufferGeometry(),data=new Float32Array(trees.length*STRIDE),index=new Uint8Array(trees.length);
    const box=new THREE.Box3(),p=new THREE.Vector3();
    let pad=12;
    trees.forEach(([form,row],i)=>{
      data.set(row,i*STRIDE);
      index[i]=form;
      const extent=this.prototypes.impostor.atlas?.forms[form];
      if (extent) {
        const h=extent.x*row[5]*.5,r=extent.y*Math.max(row[4],row[6])*1.04;
        // Any camera or sun angle. The card's half height is at most
        // hypot(h,r), its half width at most r.
        pad=Math.max(pad,Math.sqrt(h*h+2*r*r));
        box.expandByPoint(p.set(row[0],row[1]+h,row[2]));
        return;
      }
      box.expandByPoint(p.set(row[0],row[1],row[2]));
      box.expandByPoint(p.set(row[0],row[1]+40,row[2]));
    });
    g.setIndex(this.quad.index);
    g.setAttribute('position',this.quad.getAttribute('position'));
    g.setAttribute('normal',this.quad.getAttribute('normal'));
    g.setAttribute('uv',this.quad.getAttribute('uv'));
    const buffer=new THREE.InstancedInterleavedBuffer(data,STRIDE,1);
    g.setAttribute('iPlace',new THREE.InterleavedBufferAttribute(buffer,4,0));
    g.setAttribute('iScale',new THREE.InterleavedBufferAttribute(buffer,4,4));
    g.setAttribute('iTint',new THREE.InterleavedBufferAttribute(buffer,4,8));
    g.setAttribute('iForm',new THREE.InstancedBufferAttribute(index,1));
    g.instanceCount=trees.length;
    g.boundingBox=box.expandByScalar(pad);
    g.boundingSphere=box.getBoundingSphere(new THREE.Sphere());
    const mesh=new THREE.Mesh(g,material);
    // Opaque, alpha-to-coverage crowns write depth only for covered samples.
    // Put nearby crowns ahead of the expensive ground finish so the GPU can
    // skip the hidden soil. Keep distant cards behind the town and near hills.
    const near=material===this.prototypes.impostor.material;
    Object.assign(mesh,{matrixAutoUpdate:false,receiveShadow:near || this.farShadow,castShadow:this.shadows && near,
      renderOrder:near?-1:3,name:`veg:impostor:${key}`});
    mesh.customDepthMaterial=this.prototypes.impostor.shadow;
    this.group.add(mesh);
    const {twigMaterial}=this.prototypes.impostor;
    if (near && twigMaterial) {
      const twigs=mesh.twigs=new THREE.Mesh(g,twigMaterial);
      Object.assign(twigs,{matrixAutoUpdate:false,visible:false,renderOrder:TWIGS_LAST,name:`veg:twigs:${key}`});
      this.bare.add(twigs);
    }
    return mesh;
  }
  /** Trees may be bare from now on: what they are drawn of joins the scene, to be made ready with the rest of it. */
  season() {if (!this.bare.parent) this.group.add(this.bare);}

  removeTile(key) {
    const tile=this.tiles.get(key);
    if (!tile) return;
    for (const mesh of tile.meshes) {
      this.group.remove(mesh);
      if (mesh.twigs) this.bare.remove(mesh.twigs);
      release(mesh.geometry);
    }
    this.tiles.delete(key);
    const kept=[];
    for (const c of this.cells) {
      if (c.tile!==key) {kept.push(c);continue;}
      const all=this.squares.get(c.square);
      all.splice(all.indexOf(c),1);
      if (!all.length) this.squares.delete(c.square);
    }
    this.cells=kept;
  }

  /** The cells that can hold a plant within `reach` metres of a point, in the order they came. Fires ask this for each burning thing. */
  about(x,z,reach) {
    const out=[],r=reach+.01,x1=Math.floor((x+r)/CELL),z1=Math.floor((z+r)/CELL);
    for (let i=Math.floor((x-r)/CELL);i<=x1;i++) for (let j=Math.floor((z-r)/CELL);j<=z1;j++) {
      const all=this.squares.get(squareOf(i,j));
      if (all) out.push(...all);
    }
    return out.sort((a,b)=>a.serial-b.serial);
  }

  /** Impostors leave pixels their nearest frame has empty before reading it (on), or read every pixel (off). A few hundred pixels differ. */
  setImpostorEarly(on) {
    this.early=Boolean(on);
    for (const m of [this.prototypes.impostor.material,this.prototypes.impostor.farMaterial]) {
      const d={...m.defines};
      if (this.early) d.VEG_EARLY='';else delete d.VEG_EARLY;
      m.defines=d;
      m.needsUpdate=true;
    }
  }
  /** Far trees read the sun's shadow maps (on, as published) or are lit unshadowed (off). */
  setFarShadow(on) {
    this.farShadow=Boolean(on);
    const far=this.prototypes.impostor.farMaterial;
    for (const tile of this.tiles.values()) for (const mesh of tile.meshes) if (mesh.material===far) mesh.receiveShadow=this.farShadow;
  }
  /** Trees fade out between start and end metres. Tiles must be installed beyond `end` to arrive unseen. */
  setHorizon(start,end) {this.prototypes.uniforms.uHorizon.value.set(start,end);}
  /** Far trees (farTrees packets) appear where near trees leave and fade out between start and end metres. */
  setFarLimit(start,end) {this.prototypes.uniforms.uFarLimit.value.set(start,end);}
  /** Which tiles are shown: a texture with a cell per tile (red: shown), the world place of its corner and the metres it covers. Where one
   *  is not, the far trees stand at any distance. */
  setShown(texture,corner,span) {
    const {uShown,uShownAt,uShownSpan}=this.prototypes.impostor.farMaterial.userData.uniforms ?? {};
    if (uShown) {uShown.value=texture;uShownAt.value=corner;uShownSpan.value=span;}
  }
  /** keys: far patches with a tile that is not shown. */
  setLate(keys) {this.late=keys;}
  /** Direction toward the sun: tree shadows are cast by cards that face it. */
  setSun(direction) {this.prototypes.uniforms.uSun.value.copy(direction).normalize();}
  /** Called by update() whenever scene.environment or its intensity changes. */
  measureSky() {
    const {scene,prototypes:{renderer,uniforms}}=this;
    this.environment=scene.environment;this.intensity=scene.environmentIntensity;
    if (scene.environment) measureAmbient(renderer,scene,uniforms);
  }

  /** Call once per frame with the rendering camera, before rendering. `time` in seconds drives wind only. */
  update(camera,time=0) {
    for (const [key,packets] of this.arriving) this.addTile(key,packets);
    this.arriving.clear();
    if (this.scene.environment!==this.environment || this.scene.environmentIntensity!==this.intensity) this.measureSky();
    const started=performance.now(),{uniforms}=this.prototypes,eye=uniforms.uEye.value;
    camera.updateMatrixWorld();
    eye.setFromMatrixPosition(camera.matrixWorld);
    // The shader fades by horizontal root distance. A patch whose
    // complete footprint is beyond either end contributes no pixels.
    const bare=uniforms.uLeaf?.value<1;
    if (bare) this.season();
    {
      const {renderer}=this.prototypes;
      if (renderer && uniforms.uPixel) uniforms.uPixel.value=2/(camera.projectionMatrix.elements[5]*renderer.getDrawingBufferSize(this.drawn ??=new THREE.Vector2()).y);
    }
    this.bare.visible=bare;
    const horizon=uniforms.uHorizon?.value,limit=uniforms.uFarLimit?.value;
    if (horizon && limit) for (const [key,tile] of this.tiles) for (const mesh of tile.meshes) {
      const far=mesh.material===this.prototypes.impostor.farMaterial;
      const {center,radius}=mesh.geometry.boundingSphere;
      const dx=center.x-eye.x,dz=center.z-eye.z,d=Math.sqrt(dx*dx+dz*dz);
      // Near trees can still cast into a visible cascade.
      if (mesh.twigs) mesh.twigs.visible=bare && d-radius<=horizon.y;
      mesh.visible=mesh.castShadow || (far?(d+radius>=horizon.x || this.late.has(key)) && d-radius<=limit.y:d-radius<=horizon.y);
    }
    uniforms.uTime.value=time%3600;
    this.matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    this.frustum.setFromProjectionMatrix(this.matrix,camera.coordinateSystem,camera.reversedDepth);
    const {sphere,frustum,buckets}=this;
    for (const p of this.pools) p.count=0;
    for (const p of this.casters) p.count=0;
    for (const b of buckets) b.length=0;
    let instances=0,seen=0;
    const now=bare && {autumn:uniforms.uAutumn.value,leaf:uniforms.uLeaf.value,bloom:uniforms.uBloom.value};
    for (const c of this.cells) {
      const dx=c.x-eye.x,dy=c.y-eye.y,dz=c.z-eye.z,far=Math.sqrt(dx*dx+dy*dy+dz*dz)-c.r;
      if (c.kind.shadow && far<SHRUB_SHADOW) this.castFrom(c,eye);
      if (far>c.reach) continue;
      sphere.center.set(c.x,c.y,c.z);
      sphere.radius=c.r;
      if (!frustum.intersectsSphere(sphere)) continue;
      buckets[Math.min(BUCKETS-1,Math.max(0,far/14|0))].push(c);
    }
    // Nearest cells first: their leaves hide what would otherwise be shaded behind.
    for (const bucket of buckets) for (const c of bucket) {
      const {data,count,kind:{form,pools}}=c,tiers=form.tiers;
      seen++;
      for (let i=0,o=0;i<count;i++,o+=STRIDE) {
        const dx=data[o]-eye.x,dy=data[o+1]-eye.y,dz=data[o+2]-eye.z;
        const shed=now && pools[0].bark && leafOn(data[o+11],form.height*data[o+5],now)<=0;
        const s=form.height*data[o+5]/form.reference,d=Math.sqrt(dx*dx+dy*dy+dz*dz)/(s<.5?.5:s>1.3?1.3:s);
        for (let t=0;t<tiers.length;t++) {
          const r=tiers[t].range;
          // Stretches of one model meet end to end (r.x===r.y); two models overlap and cross-fade.
          if (d>=r.x && (d<r.w || r.x<r.y && d===r.w)) {
            (shed?pools[t].bark:pools[t]).push(data,o);
            instances++;
          }
        }
      }
    }
    for (const p of this.pools) p.flush(true);
    for (const p of this.casters) p.flush(false);
    this.stats.cells=seen;
    this.stats.instances=instances;
    this.stats.ms=performance.now()-started;
  }

  castFrom(c,eye) {
    const {data,count,kind}=c;
    for (let i=0,o=0;i<count;i++,o+=STRIDE) {
      const dx=data[o]-eye.x,dy=data[o+1]-eye.y,dz=data[o+2]-eye.z;
      if (dx*dx+dy*dy+dz*dz<SHRUB_SHADOW*SHRUB_SHADOW) kind.shadow.push(data,o);
    }
  }

  /** Removes the tree named 't:<x>,<z>' (its collider's id) from view. True if one stood there. */
  hide(id) {
    const at=treePlace(id),hit=at && this.felling.find(at[0],at[1],.2);
    if (hit) this.felling.erase(hit);
    return Boolean(hit);
  }
  /**
   * Cuts the nearest tree within a metre: {species,height,radius,trunk,matrix,tint,object} or null. `object` (a
   * THREE.Group at the foot, not yet in a scene) may be tipped over; call object.userData.dispose() when done.
   */
  fell(x,z,options) {return this.felling.fell(x,z,options);}
  takeShrub(x,z,reach) {return this.felling.takeShrub(x,z,reach);}
  shrubs(x,z,reach) {return this.felling.shrubs(x,z,reach);}
  /** Forget what was felled (a new place was opened). */
  resetFelled() {this.felling.gone.length=0;if (this.felling.stumps) {this.felling.stumps.count=this.felling.next=0;this.felling.stumps.visible=false;}}

  dispose() {
    this.felling.dispose();
    for (const key of [...this.tiles.keys()]) this.removeTile(key);
    for (const p of [...this.pools,...this.casters]) {release(p.mesh.geometry);if (p.twigs) release(p.twigs.geometry);}
    this.quad.dispose();
    this.group.removeFromParent();
  }
}
