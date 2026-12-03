// Streams tiles around the player, installs their packets and answers physics
// and navigation queries. Tiles arrive complete, beyond the visible limit.
import * as THREE from 'three';
import {coverTexture} from '../render/textures.js';
import {sampleSurface} from './surface-index.js';
import {createWaterQuery} from './water-query.js';

export const TILE=256;
const GROUND=new Set(['ground','street','deck','lot','driveAsphalt','driveConcrete','sidewalk','gutter','curb','trail','bed','concrete','ballast']);

// What the player feels underfoot, from the material drawn there.
const SURFACE={street:'road',deck:'road',gutter:'road',lot:'parking',driveAsphalt:'driveway',driveConcrete:'driveway',trail:'path',bed:'water',bedDeep:'water',poolShell:'water',waterDock:'path',curb:'sidewalk',recSurface:'sidewalk'};

// Courts, infields and turf by the pattern code their surface carries (recreation/palette.js).
const FINISH={6:'dirt',7:'dirt',9:'sand',10:'grass',11:'grass',12:'gravel',13:'deck',15:'grass',16:'grass',17:'grass'};

// Hit points of things that can be knocked down.
const TOUGHNESS={'sign.stop':30,'sign.street':30,'sign.speed':30,'sign.bus':30,mailbox:25,hydrant:60,'lamp.residential':90,bin:20,bench:40};

const ORDER={water:1,waterDeep:1,recPaint:1,paint:2,recFabric:2};

export class World {
  /** options: {scene, renderer, ground (materials), materials (other), instancer, radius} */
  constructor(options) {
    Object.assign(this,options);
    this.tiles=new Map();
    this.pending=new Map();
    this.failed=new Map();
    this.listeners=new Set();
    this.epoch=0;
    this.latency=7;
    this.root=new THREE.Group();
    this.root.matrixAutoUpdate=false;
    this.scene.add(this.root);
    this.network={lanes:[],links:[],walks:[],byId:new Map(),version:0};
    // One worker per 512 m block, so neighbours share caches.
    const spawn=()=>{
      const worker=new Worker(new URL('./worker.js',import.meta.url),{type:'module'});
      worker.onmessage=({data})=>this.receive(data);
      worker.onerror=event=>console.error('World worker:',event.message);
      return worker;
    };
    this.workers=Array.from({length:Math.max(2,Math.min(4,(navigator.hardwareConcurrency || 4)-3))},spawn);
    this.distance=spawn();
    this.queue=[];
    this.castersDirty=false;
    this.water=createWaterQuery(this);
    this.destroyed=new Set(); // ids of things the player has brought down
    this.told=null;
    this.spill=new Map(); // tile key -> colliders of other tiles that reach into it
  }

  open(origin) {
    this.origin=origin;
    this.epoch++;
    this.region=null;
    const assetBase=new URL(`${import.meta.env.BASE_URL}assets/`,document.baseURI).href;
    for (const worker of [...this.workers,this.distance]) worker.postMessage({type:'reset',assetBase});
    for (const key of [...this.tiles.keys()]) this.drop(key);
    this.pending.clear();
    this.failed.clear();
    this.queue.length=0;
    this.destroyed.clear();
  }

  workerFor(tx,tz) {
    const n=this.workers.length,b=Math.floor(tx/2)+Math.floor(tz/2)*2;
    return this.workers[((b%n)+n)%n];
  }

  onTile(callback) {this.listeners.add(callback);return ()=>this.listeners.delete(callback);}

  /** Request tiles nearest first, leaning along the direction of travel. */
  update(x,z,vx=0,vz=0) {
    this.focus=[x,z];
    if (!this.told || Math.hypot(x-this.told[0],z-this.told[1])>40) {
      this.told=[x,z];
      for (const worker of this.workers) worker.postMessage({type:'focus',x,z});
    }
    // The disc around the player, plus a corridor as long as the services are slow:
    // a tile must be finished before it comes within the visible detail range.
    const r=this.radius,keep=r+TILE*1.2,speed=Math.hypot(vx,vz),reach=speed>3?Math.min(1500,speed*(this.latency+3)):0;
    const ux=speed>3?vx/speed:0,uz=speed>3?vz/speed:0;
    const wanted=[],span=r+reach;
    const c0=Math.floor((x-span)/TILE),c1=Math.floor((x+span)/TILE),r0=Math.floor((z-span)/TILE),r1=Math.floor((z+span)/TILE);
    const corridor=new Set();
    for (let tz=r0;tz<=r1;tz++) for (let tx=c0;tx<=c1;tx++) {
      const gap=gapTo(x,z,tx,tz),dx=(tx+.5)*TILE-x,dz=(tz+.5)*TILE-z,along=dx*ux+dz*uz,across=Math.abs(dx*uz-dz*ux);
      const ahead=reach>0 && along>0 && along<r+reach && across<r+TILE*.3;
      if (gap>r && !ahead) continue;
      const key=`${tx},${tz}`;
      if (gap>r) corridor.add(key);
      if (this.tiles.has(key) || this.pending.has(key)) continue;
      const fail=this.failed.get(key);
      if (fail && (fail.count>3 || performance.now()-fail.at<4000*fail.count)) continue;
      // Soonest needed first: time to reach it, then plain distance.
      const lateral=across*.8,order=speed>3?(along>0?along*.55+lateral:gap*1.6+300):gap;
      wanted.push({key,tx,tz,order});
    }
    wanted.sort((a,b)=>a.order-b.order);
    // A tile that is wanted sooner takes the place of one under way far off.
    if (wanted.length && this.pending.size>=this.workers.length*5) {
      let worst=null;
      for (const p of this.pending.values()) {
        const gap=gapTo(x,z,p.tx,p.tz);
        if (!worst || gap>worst.gap) worst={p,gap};
      }
      if (worst.gap>gapTo(x,z,wanted[0].tx,wanted[0].tz)+TILE*1.5) {
        this.pending.delete(worst.p.key);
        this.workerFor(worst.p.tx,worst.p.tz).postMessage({type:'cancel',key:worst.p.key});
      }
    }
    while (wanted.length && this.pending.size<this.workers.length*5) {
      const next=wanted.shift();
      next.at=performance.now();
      this.pending.set(next.key,next);
      this.workerFor(next.tx,next.tz).postMessage({type:'load',key:next.key,tx:next.tx,tz:next.tz,origin:this.origin,epoch:this.epoch});
    }
    for (const [key,tile] of this.tiles) if (gapTo(x,z,tile.tx,tile.tz)>keep && !corridor.has(key)) this.drop(key);
    for (const [key,p] of this.pending) if (gapTo(x,z,p.tx,p.tz)>keep && !corridor.has(key)) {this.pending.delete(key);this.workerFor(p.tx,p.tz).postMessage({type:'cancel',key});}
    const eye=this.eye ?? {x,y:0,z};
    for (const tile of this.tiles.values()) {
      if (!tile.fading.length) continue;
      const gap=gapTo(x,z,tile.tx,tile.tz);
      for (const mesh of tile.fading) {
        const {fade,bounds:b}=mesh.userData.packet;
        mesh.visible=gap<fade[1] && Math.hypot(Math.max(b[0]-eye.x,0,eye.x-b[3]),Math.max(b[1]-eye.y,0,eye.y-b[4]),Math.max(b[2]-eye.z,0,eye.z-b[5]))<fade[1];
      }
    }
    // Install at most one tile per frame, nearest first.
    if (this.queue.length) {
      this.queue.sort((a,b)=>gapTo(x,z,a.tx,a.tz)-gapTo(x,z,b.tx,b.tz));
      this.install(this.queue.shift());
    }
  }

  receive(data) {
    if (data.epoch!==this.epoch) return;
    if (data.type==='horizon') {this.onHorizon?.(data);return;}
    if (data.type==='failed') {
      this.pending.delete(data.key);
      const fail=this.failed.get(data.key) ?? {count:0};
      this.failed.set(data.key,{count:fail.count+1,at:performance.now(),message:data.message});
      if (fail.count>2) console.warn('Tile failed',data.key,data.message);
      return;
    }
    if (data.type==='tile') this.queue.push(data);
  }

  install(data) {
    const job=this.pending.get(data.key);
    if (!job) return;
    this.pending.delete(data.key);
    // How long a tile takes here and now; the corridor is sized from it.
    this.latency+=(Math.min(20,(performance.now()-job.at)/1000)-this.latency)*.12;
    this.failed.delete(data.key);
    if (this.focus) (this.arrivals ??=[]).push(Math.round(gapTo(this.focus[0],this.focus[1],data.tx,data.tz)));
    if (!this.region) {this.region=data.region;this.ground.setRegion(data.region.biome);}
    const source={key:data.key,bounds:data.cover.bounds,cover:coverTexture(data.cover.data,data.cover.size)};
    const group=new THREE.Group();
    group.matrixAutoUpdate=false;
    for (const packet of data.meshes) {
      const mesh=this.mesh(packet,source);
      if (mesh) group.add(mesh);
    }
    // Additive close detail has dithered away by fade[1]; skip it beyond that.
    const fading=group.children.filter(m=>m.userData.packet.fade);
    const tile={...data,packets:data.meshes,group,source,fading};
    for (const id of this.destroyed) this.raze(tile,id);
    this.tiles.set(data.key,tile);
    this.spillOver(tile,true);
    this.root.add(group);
    this.instancer?.add(data.key,data.instances,tile);
    this.mergeLanes(tile);
    this.castersDirty=true;
    for (const f of this.listeners) f('add',tile);
  }

  mesh(packet,source) {
    const material=packet.material==='paint'?this.ground.paint:GROUND.has(packet.material)?this.ground.get(packet.material,source):this.materials[packet.material];
    if (!material) {
      this.missing ??=new Set();
      if (!this.missing.has(packet.material)) {this.missing.add(packet.material);console.warn('No material for',packet.material);}
      return null;
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.BufferAttribute(packet.position,3));
    if (packet.normal) g.setAttribute('normal',new THREE.BufferAttribute(packet.normal,3,packet.normal instanceof Int16Array || packet.normal instanceof Int8Array));
    if (packet.uv) g.setAttribute('uv',new THREE.BufferAttribute(packet.uv,2));
    if (packet.color) g.setAttribute('color',new THREE.BufferAttribute(packet.color,packet.colorSize ?? 3,!(packet.color instanceof Float32Array)));
    for (const [name,a] of Object.entries(packet.extra ?? {})) g.setAttribute(name,new THREE.BufferAttribute(a.array,a.itemSize,Boolean(a.normalized)));
    g.setIndex(new THREE.BufferAttribute(packet.index,1));
    const [x0,y0,z0,x1,y1,z1]=packet.bounds;
    g.boundingBox=new THREE.Box3(new THREE.Vector3(x0,y0,z0),new THREE.Vector3(x1,y1,z1));
    g.boundingSphere=g.boundingBox.getBoundingSphere(new THREE.Sphere());
    const mesh=new THREE.Mesh(g,material);
    mesh.castShadow=Boolean(packet.castShadow);
    mesh.receiveShadow=packet.receiveShadow!==false;
    mesh.matrixAutoUpdate=false;
    mesh.userData.lod=packet.lod;
    mesh.userData.packet=packet;
    mesh.renderOrder=ORDER[packet.material] ?? 0;
    return mesh;
  }

  drop(key) {
    const tile=this.tiles.get(key);
    if (!tile) return;
    this.tiles.delete(key);
    this.spillOver(tile,false);
    this.root.remove(tile.group);
    tile.group.traverse(o=>o.geometry?.dispose());
    this.instancer?.remove(key);
    this.unmergeLanes(tile);
    for (const f of this.listeners) f('remove',tile);
    this.ground.release(tile.source);
    tile.source.cover.dispose();
  }

  mergeLanes(tile) {
    const {lanes=[],links=[]}=tile.meta;
    const {byId}=this.network;
    for (const lane of [...lanes,...links]) {
      lane.points=lane.points.map(([x,z,y])=>[x,y ?? NaN,z]);
      lane.next ??=[];
      lane.control ??='none';
      lane.tile=tile.key;
      byId.set(lane.id,lane);
    }
    // Links may arrive before or after the lanes they join.
    for (const lane of byId.values()) if (lane.from) {
      const from=byId.get(lane.from);
      if (from && !from.next.includes(lane.id)) from.next.push(lane.id);
      lane.next=byId.has(lane.to)?[lane.to]:[];
    }
    tile.walks=(tile.meta.walks ?? []).map(line=>({points:line.map(([x,z])=>[x,NaN,z])}));
    this.network.walks=[...this.tiles.values()].flatMap(t=>t.walks ?? []).filter(q=>q.points.length>1);
    this.network.lanes=[...byId.values()];
    this.network.version++;
    // Heights come from whichever tile covers each point; only a bridge's own lanes use its deck.
    for (const lane of [...this.network.lanes,...this.network.walks]) for (const p of lane.points) if (Number.isNaN(p[1])) {
      const tileAt=this.tileAt(p[0],p[2]),hit=tileAt && sampleSurface(tileAt,p[0],p[2],Infinity,.6,lane.level?null:'deck');
      if (hit) p[1]=hit.y;
    }
  }

  unmergeLanes(tile) {
    const {byId}=this.network;
    for (const [id,lane] of byId) if (lane.tile===tile.key) byId.delete(id);
    for (const lane of byId.values()) lane.next=lane.next.filter(id=>byId.has(id));
    this.network.walks=[...this.tiles.values()].flatMap(t=>t.walks ?? []);
    this.network.lanes=[...byId.values()];
    this.network.version++;
  }

  /** Keys of every tile that belongs around a point. */
  needed(x,z) {
    const keys=new Set(),r=this.radius;
    for (let tz=Math.floor((z-r)/TILE);tz<=Math.floor((z+r)/TILE);tz++) for (let tx=Math.floor((x-r)/TILE);tx<=Math.floor((x+r)/TILE);tx++) if (gapTo(x,z,tx,tz)<=r) keys.add(`${tx},${tz}`);
    return keys;
  }

  /** Water here: {y, depth, kind, flowX, flowZ, pool} or null. */
  waterAt(x,z) {return this.water.waterAt(x,z);}
  tileAt(x,z) {return this.tiles.get(`${Math.floor(x/TILE)},${Math.floor(z/TILE)}`) ?? null;}
  /** Something to stand on is known here, whether or not its tile is finished. */
  ready(x,z) {return Boolean(this.tileAt(x,z) || this.distant?.heightAt(x,z)!=null);}
  groundAt(x,z,yHint) {
    const tile=this.tileAt(x,z);
    if (!tile) return this.distantGround(x,z);
    const hit=sampleSurface(tile,x,z,yHint);
    if (hit) hit.surface=FINISH[Math.round(hit.finish)] ?? SURFACE[hit.surface] ?? hit.surface;
    return hit;
  }
  /** The far terrain, where the tile is still being made. */
  distantGround(x,z) {
    const y=this.distant?.heightAt(x,z);
    if (y==null) return null;
    const a=this.distant.heightAt(x+4,z) ?? y,b=this.distant.heightAt(x,z+4) ?? y,l=Math.hypot(a-y,4,b-y);
    return {y,nx:(y-a)/l,ny:4/l,nz:(y-b)/l,surface:'ground',provisional:true};
  }

  /** Takes a destructible thing out of the world: its triangles, colliders and fittings. */
  destroy(id) {
    if (!id || this.destroyed.has(id)) return false;
    this.destroyed.add(id);
    let hit=false;
    for (const tile of this.tiles.values()) hit=this.raze(tile,id) || hit;
    // A felled tree may already be falling: hiding what is gone changes nothing.
    if (id.startsWith('t:')) hit=this.plants?.hide(id) || hit;
    this.castersDirty=true;
    return hit;
  }
  raze(tile,id) {
    if (!tile.parts) {
      tile.parts=new Map();
      const add=(key,item)=>{if (!tile.parts.has(key)) tile.parts.set(key,[]);tile.parts.get(key).push(item);};
      for (const packet of tile.packets) for (const p of packet.parts ?? []) add(p.id,{packet,start:p.start,count:p.count});
      for (const collider of tile.colliders) if (collider.id) add(collider.id,{collider});
    }
    const list=tile.parts.get(id);
    if (!list) return false;
    const meshes=new Map(tile.group.children.map(m=>[m.userData.packet,m]));
    for (const {packet,start,count,collider} of list) {
      if (collider) {
        collider.gone=true;
        if (collider.type==='prism') this.instancer?.hideWithin(tile.key,collider);
        continue;
      }
      packet.index.fill(packet.index[start],start,start+count);
      const attribute=meshes.get(packet)?.geometry.index;
      if (attribute) {attribute.addUpdateRange(start,count);attribute.needsUpdate=true;}
    }
    return true;
  }

  /** What grows at a point: {tint:[r,g,b] linear, class} in the grass kit's classes, or null off open ground. */
  coverAt(x,z) {
    const tile=this.tileAt(x,z);
    if (!tile) return null;
    return this.ground.coverAt(tile.cover,x,z,this.region?.arid);
  }

  /** Colliders that overhang their tile are known to every tile they reach. */
  spillOver(tile,add) {
    const [w,n,e,s]=tile.bounds;
    tile.over ??=tile.colliders.filter(c=>{const b=c.box ??=boxOf(c);return b[0]<w || b[1]<n || b[2]>e || b[3]>s;});
    for (const c of tile.over) for (let tz=Math.floor(c.box[1]/TILE);tz<=Math.floor(c.box[3]/TILE);tz++) for (let tx=Math.floor(c.box[0]/TILE);tx<=Math.floor(c.box[2]/TILE);tx++) {
      if (tx===tile.tx && tz===tile.tz) continue;
      const key=`${tx},${tz}`,set=this.spill.get(key);
      if (add) {if (set) set.add(c);else this.spill.set(key,new Set([c]));}
      else if (set) {set.delete(c);if (!set.size) this.spill.delete(key);}
    }
  }
  colliders(x,z,r) {
    const out=[];
    for (let tz=Math.floor((z-r)/TILE);tz<=Math.floor((z+r)/TILE);tz++) for (let tx=Math.floor((x-r)/TILE);tx<=Math.floor((x+r)/TILE);tx++) {
      const tile=this.tiles.get(`${tx},${tz}`);
      for (const c of this.spill.get(`${tx},${tz}`) ?? []) if (c.box[0]<x+r && c.box[2]>x-r && c.box[1]<z+r && c.box[3]>z-r && !out.includes(c)) out.push(c);
      if (!tile) continue;
      tile.grid ??=colliderGrid(tile.colliders,tile.bounds);
      const [w,n]=tile.bounds;
      for (let j=Math.max(0,Math.floor((z-r-n)/16)-1);j<=Math.min(15,Math.floor((z+r-n)/16)+1);j++)
        for (let i=Math.max(0,Math.floor((x-r-w)/16)-1);i<=Math.min(15,Math.floor((x+r-w)/16)+1);i++)
          for (const c of tile.grid[j*16+i]) if (!out.includes(c) && c.box[0]<x+r && c.box[2]>x-r && c.box[1]<z+r && c.box[3]>z-r) out.push(c);
    }
    return out;
  }

  /** A hit that may destroy something. Props and parked cars fall; buildings and trees hold. */
  damage(hit) {
    const c=hit.collider;
    if (!c || c.gone || !(c.kind in TOUGHNESS)) return false;
    c.health=(c.health ?? TOUGHNESS[c.kind])-(hit.amount ?? 1);
    if (c.health>0) return false;
    c.gone=true;
    if (c.instance) this.instancer?.hide(c.instance.kind,c.x,c.z);
    return true;
  }

  mapData() {
    return {water:[...this.tiles.values()].flatMap(t=>t.map.water),buildings:[...this.tiles.values()].flatMap(t=>t.map.buildings),lanes:this.network.lanes};
  }

  stats() {
    const timing={};
    for (const t of this.tiles.values()) for (const [k,v] of Object.entries(t.meta.timing)) (timing[k] ??=[]).push(v);
    return {tiles:this.tiles.size,pending:this.pending.size,failed:[...this.failed].map(([k,f])=>[k,f.message]),
      timing:Object.fromEntries(Object.entries(timing).map(([k,v])=>[k,typeof v[0]==='number'?Math.round(v.reduce((a,b)=>a+b,0)/v.length):v.slice(0,2)])),
      lanes:this.network.lanes.length};
  }
}

function gapTo(x,z,tx,tz) {
  return Math.hypot(Math.max(tx*TILE-x,0,x-(tx+1)*TILE),Math.max(tz*TILE-z,0,z-(tz+1)*TILE));
}
const boxOf=c=>c.type==='cylinder'?[c.x-c.r,c.z-c.r,c.x+c.r,c.z+c.r]:c.ring.reduce((b,[x,z])=>[Math.min(b[0],x),Math.min(b[1],z),Math.max(b[2],x),Math.max(b[3],z)],[Infinity,Infinity,-Infinity,-Infinity]);
function colliderGrid(colliders,[w,n]) {
  const grid=Array.from({length:256},()=>[]);
  for (const c of colliders) {
    c.box ??=boxOf(c);
    const clamp=v=>Math.max(0,Math.min(15,Math.floor(v/16)));
    for (let j=clamp(c.box[1]-n);j<=clamp(c.box[3]-n);j++) for (let i=clamp(c.box[0]-w);i<=clamp(c.box[2]-w);i++) grid[j*16+i].push(c);
  }
  return grid;
}
