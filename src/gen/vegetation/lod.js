// Draws all resident vegetation. Distance alone decides what is drawn: ranges are
// fixed, buffers grow instead of capping, and the shader thins every model (glsl.js vegGrown).
// Impostors are static per tile; only the close tiers are refilled, in every frame in which the eye, the year or a plant changed.
import * as THREE from 'three';
import {STRIDE} from '../../core/packets.js';
import {measureAmbient} from './ambient.js';
import {FAR_KIND} from './far-trees.js';
import {Felling,treePlace} from './felling.js';
import {TREES} from './species.js';
import {FAINTER,shrubWhole,TREE_REFERENCE} from './glsl.js';
import {withModel} from './grove.js';
import {leafOn} from './season.js';
import {hashPoint} from '../../core/rng.js';
import {mapAt,onlyInto,reaches} from '../../render/cascades.js';
import {tell} from '../../render/casters.js';

const CELL=32,squareOf=(i,j)=>i*1000003+j;
const BUCKETS=24;
/** Bare twigs are laid over everything solid, water and marks on the ground too, before smoke, light and fire. */
const TWIGS_LAST=3.7;
/** With more of its leaves than this a tree hides its twigs: none are sent. On a far quad they are hidden sooner. */
const SHED=.7,SHED_FAR=.45;

// Prototype attributes are shared by many instanced geometries: detach them before
// disposing one, or three deletes GL buffers the others still use.
function release(geometry) {
  for (const key of Object.keys(geometry.attributes)) if (!geometry.getAttribute(key).isInterleavedBufferAttribute && !geometry.getAttribute(key).isInstancedBufferAttribute) geometry.deleteAttribute(key);
  geometry.setIndex(null);
  geometry.dispose();
}

/** Rows of a tile's trees from the n-th on. */
function rowsFrom(g,buffer,which,n) {
  ['iPlace','iScale','iTint'].forEach((k,i)=>g.setAttribute(k,new THREE.InterleavedBufferAttribute(buffer,4,n*STRIDE+i*4)));
  g.setAttribute('iForm',new THREE.InterleavedBufferAttribute(which,1,n));
}

const row=new Float32Array(STRIDE);
/** Growable instanced mesh fed from packet rows. */
class Pool {
  constructor(parent,geometry,material,{shadow=null,into=0,prepass=null,order=2,name=''}={}) {
    this.base=geometry;
    this.count=0;
    this.mesh=new THREE.Mesh(new THREE.InstancedBufferGeometry(),material);
    Object.assign(this.mesh,{frustumCulled:false,matrixAutoUpdate:false,visible:false,name,castShadow:!!shadow,receiveShadow:!shadow,renderOrder:order});
    if (prepass) {
      this.first=new THREE.Mesh(this.mesh.geometry,prepass);
      Object.assign(this.first,{frustumCulled:false,matrixAutoUpdate:false,visible:false,name:name+':depth',renderOrder:1});
      parent.add(this.first);
    }
    this.allocate(128);
    if (shadow) {
      // Present only in shadow maps: the main pass draws no instances of it.
      this.mesh.customDepthMaterial=shadow;
      // One map's own list (cast): the finest is drawn every frame and reaches forty metres, the next rests.
      onlyInto(this.mesh,into);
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
  }
  /** A row at another size. */
  pushAt(source,o,size) {
    if (size===1) {this.push(source,o);return;}
    for (let k=0;k<STRIDE;k++) row[k]=source[o+k];
    row[4]*=size;row[5]*=size;row[6]*=size;
    this.push(row,0);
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
    this.mesh.visible=this.count>0 && this.base.index?.count!==0;
    if (this.first) this.first.visible=this.mesh.visible;
    g.instanceCount=visibleInMain?this.count:0;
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
    this.group=tell(new THREE.Group());
    this.group.name='vegetation';
    this.group.matrixAutoUpdate=false;
    scene.add(this.group);
    // What only bare trees are drawn of: in the scene from the first day that has any (season).
    this.bare=new THREE.Group();
    this.bare.name='vegetation bare';this.bare.matrixAutoUpdate=false;
    this.tiles=new Map();
    this.owed=[];
    // The year as the shaders had it last, for how many pictures, and the day the tiles are in order for (follow()).
    this.last={};this.still=0;this.day=null;this.loose=new Set();
    this.late=new Set();
    this.arriving=new Map();
    this.cells=[];
    // Of each: x, y, z and the square of the distance past which nothing of it is drawn or casts. Ten thousand cells are looked over every
    // frame, and nearly all are too far: one array instead of as many objects.
    this.places=new Float64Array(0);this.placed=null;
    // The numbers of those that can come into reach before the eye has gone CELL metres from where they were picked out: see near().
    this.close=[];this.closeAt=new THREE.Vector3(Infinity);
    // Counts what is done to the plants (changed()), and what the rows in the pools were last chosen for.
    this.edits=0;this.chosen={edits:-1,numbers:new Float64Array(37)};
    // The cells whose bushes stand in the middle shadow map, and where the first two maps lay when their lists were made (cast()).
    this.shady=[];this.casts=[{edits:-1,at:[NaN,NaN,NaN,NaN]},{edits:-1,at:[NaN,NaN,NaN,NaN]}];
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
        const name=`veg:${form.models?'grown':form.name}:${t.name}`,pool=new Pool(this.group,t.geometry,t.material,{prepass:t.prepass,name});
        // Trees with not a leaf on: wood alone, a quarter of the model, and no pass for its depth first. Twigs: of those that have lost any.
        if (t.bark) {
          // (Of bushes no wood stands apart: such a pool has not a corner to draw, and is not drawn: flush.)
          pool.bark=new Pool(this.bare,t.bark.geometry,t.bark.material,{name:name+':bark'});
          pool.twigs=new Pool(this.bare,t.twigs.geometry,t.twigs.material,{order:TWIGS_LAST+.01,name:name+':twigs'});
        }
        return pool;
      }));
      this.kinds[form.name]={form,reach:last.range.w,pools:drawn.get(form.tiers),
        shadow:shadows && form.shadow?cast.get(form.shadow) ?? [0,1].map(into=>new Pool(this.group,form.shadow.geometry,last.material,{shadow:form.shadow.depth,into,name:`veg:${form.models?'grown':form.name}:shadow${into || ''}`})):null};
      if (this.kinds[form.name].shadow) cast.set(form.shadow,this.kinds[form.name].shadow);
    }
    this.pools=[...drawn.values()].flat().flatMap(p=>p.bark?[p,p.bark,p.twigs]:[p]);
    this.casters=[...cast.values()].flat();
    this.quad=new THREE.PlaneGeometry(1,1);
    this.stats={cells:0,instances:0,ms:0};
    this.felling=new Felling(this);
  }

  /**
   * Which individual of a grown form stands at a place, and always the same one: {model, layer of its impostor}. The first time one is
   * asked for, its impostor is owed (bakeOwed); the atlas has room for all there are.
   */
  modelFor(form,x,z) {
    const {models}=form,want=models[hashPoint(Math.round(x*20),Math.round(z*20),311)%models.length];
    // Bushes are models at every distance.
    if (form.group!=='shrub' && !this.layers.has(want)) {
      this.layers.set(want,this.prototypes.impostor.atlas.used+this.owed.length);
      this.owed.push(want);
    }
    return want;
  }
  bakeOwed() {
    if (this.owed.length) this.prototypes.impostor.bake(this.owed.splice(0));
  }
  /** The row at o as drawn: a grown tree's yaw says which individual it is. -> impostor layer */
  settle(form,data,o) {
    if (!form.models) return this.prototypes.impostor.index[form.name];
    const model=this.modelFor(form,data[o],data[o+2]);
    data[o+3]=withModel(data[o+3],model);
    return this.layers.get(model);
  }

  /** packets: InstancePacket[] from generateVegetation for one tile. Unknown kinds are ignored. */
  addTile(key,packets) {
    this.removeTile(key);
    // Tens of thousands of plants in a wood: they are copied a packet at a time and then only pointed at.
    const cells=new Map(),order=[],near=[],distant=[];
    for (const {kind:named,count:sent,data:rows} of packets) {
      const data=rows.slice(0,sent*STRIDE);
      let count=sent;
      if (named===FAR_KIND) {
        const layers=new Uint8Array(count);
        for (let i=0,o=0;i<count;i++,o+=STRIDE) layers[i]=this.settle(this.kinds[TREES[data[o+7]]].form,data,o);
        distant.push({layers,data,count});
        continue;
      }
      const kind=named.replace(/^veg:/,''),k=this.kinds[kind];
      if (!k) continue;
      if (this.felling.gone.length) {
        count=0;
        for (let i=0,o=0;i<sent;i++,o+=STRIDE) if (!this.felling.isGone(data[o],data[o+2])) data.copyWithin(STRIDE*count++,o,o+STRIDE);
      }
      const {tint,group,models}=k.form,layers=group==='tree'?new Uint8Array(count):null;
      let own=cells.get(kind),cell=null;
      if (!own) cells.set(kind,own=new Map());
      for (let i=0,o=0;i<count;i++,o+=STRIDE) {
        const square=squareOf(Math.floor(data[o]/CELL),Math.floor(data[o+2]/CELL));
        if (cell?.square!==square && !(cell=own.get(square))) {own.set(square,cell={kind:k,rows:[],square});order.push(cell);}
        if (tint) for (let c=0;c<3;c++) data[o+8+c]*=tint[c];
        cell.rows.push(data,o);
        if (layers) layers[i]=this.settle(k.form,data,o);
        else if (models) this.settle(k.form,data,o);
      }
      if (layers && count) near.push({layers,data,count});
    }
    this.bakeOwed();
    const list=[];
    for (const {kind,rows,square} of order) {
      const count=rows.length/2,data=new Float32Array(count*STRIDE),{form}=kind;
      let w=Infinity,n=Infinity,low=Infinity,e=-Infinity,s=-Infinity,top=-Infinity,stretch=0;
      for (let i=0;i<count;i++) {
        const from=rows[i*2],o=rows[i*2+1],to=i*STRIDE;
        for (let q=0;q<STRIDE;q++) data[to+q]=from[o+q];
        const x=data[to],y=data[to+1],z=data[to+2],h=form.height*data[to+5],out=h*.8+2;
        w=Math.min(w,x-out);e=Math.max(e,x+out);n=Math.min(n,z-out);s=Math.max(s,z+out);low=Math.min(low,y-1);top=Math.max(top,y+(h+1));
        stretch=Math.max(stretch,this.stretch(form,data[to+5]));
      }
      const x=(w+e)/2,y=(low+top)/2,z=(n+s)/2;
      list.push({tile:key,kind,data,count,x,y,z,r:Math.hypot(e-x,top-y,s-z),reach:kind.reach*stretch,square,serial:this.serial++});
    }
    this.cells.push(...list);
    this.changed();
    for (const c of list) {const all=this.squares.get(c.square);if (all) all.push(c);else this.squares.set(c.square,[c]);}
    const meshes=[];
    if (near.length) meshes.push(this.impostors(key,near,this.prototypes.impostor.material));
    if (distant.length) meshes.push(this.impostors(key,distant,this.prototypes.impostor.farMaterial));
    this.tiles.set(key,{meshes});
  }

  /** Everything that puts plants in, takes them out or alters their rows says so here: while the eye rests, nothing else is looked at. */
  changed() {this.edits++;}

  stretch(form,scaleY) {return Math.min(1.3,Math.max(.5,form.height*scaleY/form.reference));}

  /** Adapter for render/instancer.js `external`: {'veg:': lod.external()} */
  external() {
    return {lod:this,add:(key,packet)=>{
      const list=this.arriving.get(key);
      if (list) list.push(packet);else this.arriving.set(key,[packet]);
    },remove:key=>{this.arriving.delete(key);this.removeTile(key);}};
  }

  /** lists: [{layers (which impostor each is), data (rows), count}] */
  impostors(key,lists,material) {
    const count=lists.reduce((n,l)=>n+l.count,0),g=new THREE.InstancedBufferGeometry();
    let {data,layers:index}=lists[0];
    if (lists.length>1 || data.length!==count*STRIDE) {
      data=new Float32Array(count*STRIDE);index=new Uint8Array(count);
      let at=0;
      for (const l of lists) {data.set(l.data.subarray(0,l.count*STRIDE),at*STRIDE);index.set(l.layers.subarray(0,l.count),at);at+=l.count;}
    }
    const forms=this.prototypes.impostor.atlas?.forms;
    let pad=12,x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity;
    for (let i=0,o=0;i<count;i++,o+=STRIDE) {
      const x=data[o],z=data[o+2],extent=forms?.[index[i]];
      let low=data[o+1],high=low+40;
      if (extent) {
        const h=extent.x*data[o+5]*.5,r=extent.y*Math.max(data[o+4],data[o+6])*1.04;
        // Any camera or sun angle. The card's half height is at most
        // hypot(h,r), its half width at most r.
        pad=Math.max(pad,Math.sqrt(h*h+2*r*r));
        low+=h;high=low;
      }
      x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z);y0=Math.min(y0,low);y1=Math.max(y1,high);
    }
    const box=new THREE.Box3(new THREE.Vector3(x0,y0,z0),new THREE.Vector3(x1,y1,z1));
    g.setIndex(this.quad.index);
    g.setAttribute('position',this.quad.getAttribute('position'));
    g.setAttribute('normal',this.quad.getAttribute('normal'));
    g.setAttribute('uv',this.quad.getAttribute('uv'));
    const buffer=new THREE.InstancedInterleavedBuffer(data,STRIDE,1);
    const which=new THREE.InstancedInterleavedBuffer(index,1,1);
    rowsFrom(g,buffer,which,0);
    g.instanceCount=count;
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
      const own=new THREE.InstancedBufferGeometry(),twigs=mesh.twigs=new THREE.Mesh(own,twigMaterial);
      own.setIndex(g.index);
      for (const k of ['position','normal','uv']) own.setAttribute(k,g.getAttribute(k));
      own.boundingBox=g.boundingBox;own.boundingSphere=g.boundingSphere;
      Object.assign(twigs,{matrixAutoUpdate:false,visible:false,renderOrder:TWIGS_LAST,name:`veg:twigs:${key}`});
      this.bare.add(twigs);
      // The shadow maps have every tree of the tile, the picture those with leaves on (part()).
      mesh.leafy=count;
      mesh.onBeforeShadow=()=>{g.instanceCount=count;};
      mesh.onBeforeRender=()=>{g.instanceCount=mesh.leafy;};
      mesh.blank=()=>!mesh.leafy; // render/together.js
      this.part(mesh,this.day);
    }
    return mesh;
  }
  /** Puts a tile's trees in order: in full leaf, part of it down, bare. The leaves are drawn of the first two, the twigs of the last two, and
   *  of a tile that has none of a sort nothing. day: the state of the year (season.js leafOn), null: it is moving, all are in both. */
  part(mesh,day) {
    const {iPlace:{data:buffer},iForm:{data:which}}=mesh.geometry.attributes,{array:rows}=buffer,{array:index}=which,count=index.length;
    let full=0,shed=0;
    if (day) {
      const forms=this.prototypes.impostor.atlas.forms,sort=new Uint8Array(count);
      for (let i=0,o=0;i<count;i++,o+=STRIDE) {const f=forms[index[i]],on=leafOn(rows[o+11],TREE_REFERENCE*f.x*rows[o+5]/f.z,day);sort[i]=on>=SHED_FAR?0:on>0?1:2;if (!sort[i]) full++;else if (sort[i]===2) shed++;}
      if (full<count && shed<count && sort.some((v,i)=>i && v<sort[i-1])) {
        const from=rows.slice(),was=index.slice(),at=[0,full,count-shed];
        for (let i=0;i<count;i++) {const to=at[sort[i]]++;index[to]=was[i];rows.set(from.subarray(i*STRIDE,(i+1)*STRIDE),to*STRIDE);}
        // The whole of it, whatever else is asked of it before it is sent.
        buffer.clearUpdateRanges();buffer.addUpdateRange(0,rows.length);
        buffer.needsUpdate=which.needsUpdate=true;
      }
    }
    mesh.leafy=count-shed;
    if (day) this.loose.delete(mesh);else this.loose.add(mesh);
    const {geometry}=mesh.twigs;
    rowsFrom(geometry,buffer,which,full);
    geometry.instanceCount=count-full;
  }
  /** What day it is, once the slider has come to rest; the tiles are put in order for it a few at a time. */
  follow(uniforms) {
    const autumn=uniforms.uAutumn.value,leaf=uniforms.uLeaf.value,bloom=uniforms.uBloom.value,{last}=this;
    if (last.autumn!==autumn || last.leaf!==leaf || last.bloom!==bloom) {
      this.last={autumn,leaf,bloom};this.still=0;
      if (this.day) {
        this.day=null;
        for (const {meshes} of this.tiles.values()) for (const m of meshes) if (m.twigs) this.part(m,null);
      }
      return;
    }
    if (this.still<20 && ++this.still<20) return;
    this.day=last;
    let left=6;
    for (const mesh of this.loose) {if (!left--) return;this.part(mesh,last);}
  }
  /** Trees may be bare from now on: what they are drawn of joins the scene, to be made ready with the rest of it. */
  season() {if (!this.bare.parent) this.group.add(this.bare);}

  removeTile(key) {
    const tile=this.tiles.get(key);
    if (!tile) return;
    for (const mesh of tile.meshes) {
      this.group.remove(mesh);
      if (mesh.twigs) {this.bare.remove(mesh.twigs);release(mesh.twigs.geometry);this.loose.delete(mesh);}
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
    this.changed();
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
    if (bare || this.day) this.follow(uniforms);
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
      if (mesh.twigs) mesh.twigs.visible=bare && mesh.twigs.geometry.instanceCount>0 && d-radius<=horizon.y;
      mesh.visible=mesh.castShadow || (far?(d+radius>=horizon.x || this.late.has(key)) && d-radius<=limit.y:d-radius<=horizon.y);
    }
    uniforms.uTime.value=time%3600;
    this.cast(eye);
    if (!this.moved(camera,uniforms)) {
      // The rows are what they were. The passes over the pools may have been left halfway by whoever drew last.
      for (const p of this.pools) p.flush(true);
      for (const p of this.casters) p.flush(false);
      this.stats.ms=performance.now()-started;
      return;
    }
    this.matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    this.frustum.setFromProjectionMatrix(this.matrix,camera.coordinateSystem,camera.reversedDepth);
    const {sphere,frustum,buckets}=this;
    for (const p of this.pools) p.count=0;
    for (const b of buckets) b.length=0;
    let instances=0,seen=0;
    const now=bare && {autumn:uniforms.uAutumn.value,leaf:uniforms.uLeaf.value,bloom:uniforms.uBloom.value};
    const {x:ex,y:ey,z:ez}=eye,{cells}=this,places=this.place();
    for (const i of this.near(places,eye)) {
      const o=i*4,dx=places[o]-ex,dy=places[o+1]-ey,dz=places[o+2]-ez,d2=dx*dx+dy*dy+dz*dz;
      if (d2>places[o+3]) continue;
      const c=cells[i],far=Math.sqrt(d2)-c.r;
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
        const on=now && pools[0].bark?leafOn(data[o+11],form.height*data[o+5],now):1;
        const s=form.height*data[o+5]/form.reference,away=Math.sqrt(dx*dx+dy*dy+dz*dz),near=away/(s<.5?.5:s>1.3?1.3:s);
        // How much of a grown one is drawn goes by the metres to it, a tall one's a little stretched (glsl.js vegReach); where its impostor stands
        // alone, by its size.
        const d=form.models?away/(s<1?1:s>1.3?1.3:s):near;
        if (near>=tiers[tiers.length-1].range.w) continue;
        for (let t=0;t<tiers.length;t++) {
          const r=tiers[t].range;
          // Stretches of one model meet end to end (r.x===r.y); two models overlap and cross-fade.
          if (d>=r.x && (d<r.w || r.x<r.y && d===r.w)) {
            (on<=0?pools[t].bark:pools[t]).push(data,o);
            if (on<SHED) pools[t].twigs.push(data,o);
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

  /** Has the eye, the year or any plant changed since the rows in the pools were chosen? Asked once a frame: it notes how things are. */
  moved(camera,{uAutumn,uLeaf,uBloom}) {
    const {chosen,edits}=this,{numbers}=chosen,view=camera.matrixWorld.elements,lens=camera.projectionMatrix.elements;
    let same=chosen.edits===edits;
    chosen.edits=edits;
    const is=(i,v)=>{if (numbers[i]!==v) {numbers[i]=v;same=false;}};
    for (let i=0;i<16;i++) {is(i,view[i]);is(16+i,lens[i]);}
    is(32,camera.coordinateSystem);is(33,camera.reversedDepth?1:0);
    is(34,uAutumn?.value ?? 0);is(35,uLeaf?.value ?? 1);is(36,uBloom?.value ?? 0);
    return !same;
  }
  /** The cells worth looking at from here, in their order: those that can come into reach within CELL metres of where the list was made. */
  near(places,eye) {
    if (this.closeAt.distanceToSquared(eye)<=CELL*CELL) return this.close;
    const {close,cells}=this,{x,y,z}=eye;
    let n=0;
    for (let i=0,o=0;i<cells.length;i++,o+=4) {
      const dx=places[o]-x,dy=places[o+1]-y,dz=places[o+2]-z,far=Math.sqrt(places[o+3])+CELL+.01;
      if (dx*dx+dy*dy+dz*dz<=far*far) close[n++]=i;
    }
    close.length=n;
    this.closeAt.copy(eye);
    return close;
  }
  place() {
    const {cells}=this;
    // Tiles come and go as whole lists: the list and its length tell.
    if (this.placed===cells && this.placedCount===cells.length) return this.places;
    if (this.places.length<cells.length*4) this.places=new Float64Array(cells.length*6);
    const p=this.places;
    cells.forEach((c,i)=>{const most=c.reach+c.r;p[i*4]=c.x;p[i*4+1]=c.y;p[i*4+2]=c.z;p[i*4+3]=most*most*1.000001;});
    this.placed=cells;this.placedCount=cells.length;
    this.closeAt.x=Infinity;
    return p;
  }
  /**
   * Which bushes stand in the first two shadow maps, each map with its own list, made anew when that map moves or a plant changes. The middle map
   * rests between its steps, and a bush whose size went by the metres to the eye in every frame stood in it at the size of the last step: its shade
   * grew and shrank in jerks. So all of them stand in that map whole as far as it answers, and where it hands over to the widest, which has none,
   * their shade goes softly (chunks.js). Toward a low sun a map reaches much further along the ground: there they shrink with the metres, so slowly that a step
   * of the map is less than a dot of the picture. By the metres along the ground, whatever the height of the eye.
   */
  cast(eye) {
    if (!this.shadows || !this.casters.length) return;
    const {casts,shady}=this;
    if (this.stale(casts[1],1)) {
      shady.length=0;
      for (const c of this.cells) {
        if (!c.kind.shadow) continue;
        const dx=c.x-eye.x,dz=c.z-eye.z,most=shrubWhole(3)*FAINTER+c.r;
        if (dx*dx+dz*dz<most*most && reaches(1,c.x,c.y,c.z,c.r)) shady.push(c);
      }
      this.castInto(1,shady,eye);
      casts[0].edits=-1;
    }
    // (The finest lies within the middle one.)
    if (this.stale(casts[0],0)) this.castInto(0,shady,eye);
  }
  /** Has map k moved, or a plant changed, since `last`? It is noted. */
  stale(last,k) {
    const now=mapAt(k);
    let same=last.edits===this.edits;
    last.edits=this.edits;
    for (let i=0;i<4;i++) if (last.at[i]!==now[i]) {last.at[i]=now[i];same=false;}
    return !same;
  }
  castInto(k,cells,eye) {
    for (const {shadow} of Object.values(this.kinds)) if (shadow) shadow[k].count=0;
    for (const c of cells) {
      if (k===0 && !reaches(0,c.x,c.y,c.z,c.r)) continue;
      const {data,count,kind:{shadow,form:{height}}}=c,pool=shadow[k];
      for (let i=0,o=0;i<count;i++,o+=STRIDE) {
        const x=data[o],y=data[o+1],z=data[o+2],h=height*data[o+5];
        if (!(h>0) || !reaches(k,x,y+h/2,z,h*.8+2)) continue;
        const whole=shrubWhole(h),far=Math.sqrt((x-eye.x)*(x-eye.x)+(z-eye.z)*(z-eye.z))/whole;
        if (far<FAINTER) pool.pushAt(data,o,far<=1?1:(FAINTER-far)/(FAINTER-1));
      }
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
  resetFelled() {this.changed();this.felling.gone.length=0;if (this.felling.stumps) {this.felling.stumps.count=this.felling.next=0;this.felling.stumps.visible=false;}}

  dispose() {
    this.felling.dispose();
    for (const key of [...this.tiles.keys()]) this.removeTile(key);
    for (const p of [...this.pools,...this.casters]) release(p.mesh.geometry);
    this.quad.dispose();
    this.group.removeFromParent();
  }
}
