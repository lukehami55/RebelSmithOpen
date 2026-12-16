// Streams distant patches and hides them wherever a finished tile stands. The
// coverage map is read in the shader, so hand-over happens per tile, at range.
import * as THREE from 'three';
import {PATCH,blocks} from '../gen/horizon.js';
import {coverTexture,shedTexture} from '../render/textures.js';
import {seasonal} from '../render/season-shade.js';
import {env} from '../render/environment.js';
import {BUILDING_HASH,WINDOW_LIGHT} from '../gen/buildings/shaders/common.js';
import {groundProgram} from '../render/ground-materials.js';
import {TILE} from './world.js';
import {etaOf,gapToBox} from './arrival.js';
import {installingKeys,restAfter} from './scheduler.js';

import {CELLS,END,START,HIDE,SCREEN_DOOR,fadeBuildings,ownerCode,tileShare} from './horizon-fade.js';

const RINGS=[END,14000],HOME=[2400,6000],HOUSE_END=4800;
const layerKey=key=>key.startsWith('city:') || key.startsWith('houses:');
// (perf audit) ?celled=0: every far triangle drawn and the hidden ones thrown away in the shader, as before.
const CELLED=typeof location==='undefined' || new URLSearchParams(location.search).get('celled')!=='0';
// A pitched roof or a service wall has no bays. Filter the grid to its
// average glass fraction as the projected width of a window drops below a pixel.
const SHELL_WINDOWS=/* glsl */`
  diffuseColor.a=1.;
  if (vGrid.z>.5) {
    bool home=vGrid.z>1.5;
    vec2 size=home?vec2(.4,.46):vec2(.7,.56);
    vec2 w=max(fwidth(vGrid.xy),vec2(.0001));
    vec2 d=abs(fract(vGrid.xy)-.5);
    vec2 coverage=clamp((size*.5-d)/w+.5,0.,1.);
    coverage=mix(coverage,size,smoothstep(vec2(.35),vec2(.9),w));
    float pane=coverage.x*coverage.y;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.07,.085,.11),pane);
    if (uNight>.02) {
      vec2 room=floor(vGrid.xy)+floor(vFar.xz*.05);
      vec3 light=suiteLight(bHash(floor(room*vec2(.33,1.))),bHash(vec2(room.y,5.)),home);
      float distant=smoothstep(.4,1.1,max(w.x,w.y));
      vec3 mean=roomLamp(.5,home)*mix(.05,.45,tenantLight(.5,home));
      totalEmissiveRadiance+=mix(light,mean,distant)*pane*.18*uNight;
    }
  }`;
// After dark: windows on the distant blocks and lamplight along the distant streets. Both settle to their mean before a cell
// falls under a pixel, so nothing sparkles.
const FAR_WINDOWS=/* glsl */`
  if (uNight>.02) {
    vec3 gx=dFdx(vFar),gy=dFdy(vFar),n=normalize(cross(gx,gy));
    if (abs(n.y)<.3) {
      vec2 at=vec2(dot(vFar.xz,normalize(vec2(-n.z,n.x))),vFar.y)/vec2(3.4,3.1),id=floor(at),f=fract(at),px=fwidth(at);
      vec2 room=floor(id*vec2(.33,1.))+floor(vFar.xz*.02);
      float pane=step(.22,f.x)*step(f.x,.72)*step(.3,f.y)*step(f.y,.8);
      #ifdef HOUSE_INSTANCES
        const bool home=true;
      #else
        const bool home=false;
      #endif
      vec3 lit=suiteLight(bHash(room),bHash(vec2(room.y,5.)),home);
      // Average the schedule over four tenant groups below one pixel.
      vec3 mean=vec3(0.);
      for (int i=0;i<4;i++) {
        float tenant=(float(i)+.5)*.25;
        mean+=suiteLight(tenant,.9,home)*mix(.35,.71,tenantLight(tenant,home))*.25;
      }
      totalEmissiveRadiance+=mix(lit*pane,mean*.25,smoothstep(.4,1.1,max(px.x,px.y)))*.18*uNight;
    }
  }`;
const FAR_LAMPS=/* glsl */`
  if (uNight>.02) {
    vec2 at=vFar.xz/37.,id=floor(at);
    vec2 o=fract(sin(vec2(dot(id,vec2(127.1,311.7)),dot(id,vec2(269.5,183.3))))*43758.5453);
    float d=distance(at,id+.25+o*.5)*37.,px=max(length(dFdx(vFar.xz)),length(dFdy(vFar.xz)));
    float pool=exp(-d*d/110.)*.9+exp(-d*d/9.)*1.6;
    totalEmissiveRadiance+=vec3(1.,.72,.42)*mix(pool,.26,smoothstep(6.,24.,px))*.075*uNight;
  }`;

export class Horizon {
  constructor({scene,world,ground,water,trees=null}) {
    Object.assign(this,{scene,world,ground,water,trees});
    this.patches=new Map();
    this.pending=new Map(); // patch key -> worker
    this.failed=new Map();
    this.failedAt=new Map();
    this.queue=[];
    this.uncelled=false; // tools: every cell drawn (set dirty after changing it)
    this.root=new THREE.Group();
    this.root.matrixAutoUpdate=false;
    scene.add(this.root);
    // R: finished ground, G: patch arrival, B: finished building share, A: outer ground available.
    this.cover=new Uint8Array(CELLS*CELLS*4);
    this.coverTexture=new THREE.DataTexture(this.cover,CELLS,CELLS,THREE.RGBAFormat);
    this.coverTexture.magFilter=this.coverTexture.minFilter=THREE.NearestFilter;
    this.uniforms={finished:{value:this.coverTexture},coverOrigin:{value:new THREE.Vector2()},horizonEye:{value:new THREE.Vector2()}};
    for (const [name,m] of Object.entries(world.materials)) if (name.startsWith('bldg') && !name.startsWith('bldgProp')) fadeBuildings(m,this.uniforms);
    this.origin=[0,0];
    this.shared=[0,1].map(level=>({ribbon:this.plain(level,'shade'),block:this.plain(level,'color'),bridge:this.plain(level,'color',true),water:this.still(level)}));
    world.onTile(()=>{this.dirty=true;});
    world.onHorizon=data=>this.queue.push(data);
    world.distant=this;
  }
  open() {
    for (const key of [...this.patches.keys()]) this.drop(key);
    this.pending.clear();
    this.scenery=false;
    this.failed.clear();
    this.failedAt.clear();
    this.queue.length=0;
  }
  hide(program,level,whole=false,land=false) {
    Object.assign(program.uniforms,this.uniforms);
    program.vertexShader=program.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vFar;')
      .replace('#include <worldpos_vertex>','#include <worldpos_vertex>\n#ifdef USE_INSTANCING\nvFar=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;\n#else\nvFar=(modelMatrix*vec4(transformed,1.)).xyz;\n#endif');
    program.fragmentShader=program.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vFar;uniform sampler2D finished;uniform vec2 coverOrigin,horizonEye;')
      .replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>${HIDE(level,whole,land)}`);
  }
  /** whole: hidden tile by tile by its index alone, never cut at their line, and dark after dark. */
  plain(level,attribute,whole=false,arrival={value:1}) {
    const shell=!level && !whole && attribute==='color';
    const material=new THREE.MeshLambertMaterial({vertexColors:attribute==='color',side:attribute==='shade'?THREE.DoubleSide:THREE.FrontSide,polygonOffset:attribute==='shade',polygonOffsetFactor:-1,polygonOffsetUnits:-2});
    material.onBeforeCompile=p=>{
      if (shell) {
        p.vertexShader=p.vertexShader.replace('#include <common>',`#include <common>
          varying vec3 vFar,vGrid;`).replace('#include <worldpos_vertex>',`#include <worldpos_vertex>
          vFar=(modelMatrix*vec4(transformed,1.)).xyz;
          float code=floor(color.a*255.+.5),home=step(128.,code);
          vGrid=vec3(dot(vFar.xz,vec2(-normal.z,normal.x))/mix(3.4,4.,home),
                     mod(code,128.)-1.,step(.5,code)+home);`);
        p.fragmentShader=p.fragmentShader.replace('#include <common>',`#include <common>
          varying vec3 vFar,vGrid;`);
      } else this.hide(p,level,whole);
      if (level && !whole && attribute==='color') {
        p.uniforms.uArrival=arrival;
        p.fragmentShader=p.fragmentShader.replace('#include <common>',`#include <common>
          uniform float uArrival;`).replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
          float visibleShare=uArrival;
          #ifdef HOUSE_INSTANCES
            visibleShare*=1.-smoothstep(3600.,${HOUSE_END}.,distance(horizonEye,vFar.xz));
          #endif
          if (${SCREEN_DOOR}>=visibleShare) discard;`);
      }
      p.uniforms.uNight=whole?{value:0}:env.uNight;
      p.uniforms.uHour=env.uHour;
      p.fragmentShader=p.fragmentShader.replace('#include <common>',`#include <common>
        uniform float uNight;
        ${attribute==='shade'?'':BUILDING_HASH+WINDOW_LIGHT}`).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>\n${attribute==='shade'?FAR_LAMPS:shell?SHELL_WINDOWS:FAR_WINDOWS}`);
      if (attribute!=='shade') return;
      p.vertexShader=p.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 shade;varying vec3 vShade;').replace('#include <begin_vertex>','#include <begin_vertex>\nvShade=shade;');
      p.fragmentShader=p.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vShade;').replace('#include <map_fragment>','diffuseColor.rgb=vShade;');
    };
    seasonal(material,attribute==='shade'?'road':whole?'thing':'roof');
    material.customProgramCacheKey=()=>`far:${attribute}:${level}:${whole}`;
    if (shell) fadeBuildings(material,this.uniforms,'vFar');
    return material;
  }
  still(level) {
    const material=this.water.userData.far(),base=material.onBeforeCompile;
    material.onBeforeCompile=(p,r)=>{base(p,r);this.hide(p,level);};
    material.customProgramCacheKey=()=>`far:water:${level}`;
    return material;
  }
  terrain(level,texture,[w,n,e,s]) {
    const material=new THREE.MeshLambertMaterial();
    const own={...this.ground.uniforms,cover:{value:texture},coverBox:{value:new THREE.Vector4(w,n,1/(e-w),1/(s-n))}};
    material.onBeforeCompile=p=>{Object.assign(p.uniforms,own);groundProgram(p,'ground');this.hide(p,level,false,true);};
    // The far country turns white with the near: same cover, same noise (render/season-shade.js).
    seasonal(material,'land');
    material.customProgramCacheKey=()=>`far:ground:${level}`;
    return material;
  }
  /** Height of the far terrain, or null where no patch has arrived. */
  heightAt(x,z) {
    for (const level of [0,1]) {
      const size=PATCH[level],p=this.patches.get(`${level}:${Math.floor(x/size)},${Math.floor(z/size)}`);
      if (!p) continue;
      const {side,heights}=p.ground,u=Math.min(side-1.0001,(x-p.bounds[0])/size*(side-1)),v=Math.min(side-1.0001,(z-p.bounds[1])/size*(side-1)),i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,o=j*side+i;
      return (heights[o]*(1-a)+heights[o+1]*a)*(1-b)+(heights[o+side]*(1-a)+heights[o+side+1]*a)*b;
    }
    return null;
  }
  /** What stands in a tile that is not made yet: the distant buildings, as drawn. */
  collidersIn(tx,tz) {
    const size=PATCH[0]/TILE,patch=this.patches.get(`0:${Math.floor(tx/size)},${Math.floor(tz/size)}`);
    if (!patch) return [];
    const list=patch.solids.get(`${tx},${tz}`);
    return list?list.colliders ??=prisms(list.solid):[];
  }
  /** Keys of near-ring patches within a distance. */
  needed(x,z,radius) {
    const keys=new Set(),size=PATCH[0];
    for (let pz=Math.floor((z-radius)/size);pz<=Math.floor((z+radius)/size);pz++) for (let px=Math.floor((x-radius)/size);px<=Math.floor((x+radius)/size);px++) {
      if (Math.hypot(Math.max(px*size-x,0,x-(px+1)*size),Math.max(pz*size-z,0,z-(pz+1)*size))<=radius) keys.add(`0:${px},${pz}`);
    }
    return keys;
  }
  /** vx,vz: travel in metres per second; patches ahead come first. */
  update(x,z,vx=0,vz=0) {
    const wanted=[],now=performance.now(),player={x,z,vx,vz};
    for (const [key,at] of this.failedAt) {
      if (now-at<45000 || this.pending.has(key)) continue;
      const [kind,coords]=key.split(':'),level=layerKey(key)?1:Number(kind),[px,pz]=coords.split(',').map(Number),size=PATCH[level];
      if (gapToBox(x,z,[px*size,pz*size,(px+1)*size,(pz+1)*size])>RINGS[level]+size) {
        this.failed.delete(key);this.failedAt.delete(key);
      }
    }
    RINGS.forEach((radius,level)=>{
      const size=PATCH[level];
      for (let pz=Math.floor((z-radius)/size);pz<=Math.floor((z+radius)/size);pz++) for (let px=Math.floor((x-radius)/size);px<=Math.floor((x+radius)/size);px++) {
        const box=[px*size,pz*size,(px+1)*size,(pz+1)*size],gap=gapToBox(x,z,box),key=`${level}:${px},${pz}`;
        if (gap>radius || this.patches.has(key) || this.pending.has(key)) continue;
        const fails=this.failed.get(key) ?? 0;
        if (fails && now-(this.failedAt.get(key) ?? 0)<restAfter(fails)) continue;
        // The near ring is the ground under a fast flight until its tiles are made; the far ring is scenery.
        wanted.push({key,level,px,pz,order:etaOf(box,player)+(level?25:0)});
      }
    });
    // Keep both map overlays out of startup, even when an outer ground
    // patch wins the ETA sort. Once unlocked, flight need not stop to refill.
    if (!this.scenery && !this.world.quick && !wanted.some(q=>!q.level) &&
        ![...this.pending.keys()].some(k=>k.startsWith('0:')) &&
        [...this.needed(x,z,END)].every(k=>this.patches.has(k))) this.scenery=true;
    if (this.scenery) for (const p of this.patches.values()) if (p.level && !p.rest) {
      const gap=gapToBox(x,z,p.bounds);
      for (const layer of ['city','houses']) {
        if (p[layer]) {
          p[layer].arrival.value=Math.min(1,(now-p[layer].born)/500);
          continue;
        }
        if (gap>(layer==='houses'?HOUSE_END+800:RINGS[1])) continue;
        const key=`${layer}:${p.px},${p.pz}`,fails=this.failed.get(key) ?? 0;
        if (this.pending.has(key) || fails && now-this.failedAt.get(key)<restAfter(fails)) continue;
        wanted.push({key,level:1,px:p.px,pz:p.pz,layer,ground:p.ground.heights,order:etaOf(p.bounds,player)+40});
      }
    }
    wanted.sort((a,b)=>a.order-b.order);
    const loads=this.world.distance.map(()=>0),depth=4;
    const installing=installingKeys(this.queue,this.world.quick,depth*loads.length);
    for (const [key,w] of this.pending) if (!installing?.has(key)) loads[w]++;
    let extras=0;
    for (const key of this.pending.keys()) if (layerKey(key)) extras++;
    while (wanted.length) {
      const worker=loads.indexOf(Math.min(...loads)),next=wanted.shift();
      if (loads[worker]>=depth) break;
      if (next.layer) {if (extras>=loads.length) continue;extras++;}
      loads[worker]++;
      this.pending.set(next.key,worker);
      this.world.distance[worker].postMessage({type:'horizon',key:next.key,level:next.level,px:next.px,pz:next.pz,layer:next.layer,ground:next.ground,origin:this.world.origin,epoch:this.world.epoch,allow:(this.failed.get(next.key) ?? 0)>=(this.world.wire?.down?.length?1:3)});
    }
    // About a place the player left behind (world.anchors) the far country stays, undrawn, until they come back.
    for (const [key,p] of this.patches) {
      const size=PATCH[p.level],box=[p.px*size,p.pz*size,(p.px+1)*size,(p.pz+1)*size],gap=gapToBox(x,z,box);
      if (gap>RINGS[p.level]+size) {
        if (this.world.anchors?.some(a=>gapToBox(a.x,a.z,box)<=HOME[p.level])) {if (!p.rest) {p.rest=true;p.group.visible=false;this.dirty=true;}}
        else this.drop(key);
      } else if (p.rest && gap<=RINGS[p.level]) {p.rest=false;p.group.visible=true;this.dirty=true;}
    }
    if (this.queue.length) this.install(this.queue.shift());
    const ox=Math.floor(x/TILE)-CELLS/2,oz=Math.floor(z/TILE)-CELLS/2;
    this.uniforms?.horizonEye.value.set(x,z);
    let changed=false;
    for (const p of this.patches.values()) if (!p.level && !p.rest && p.bounds) {
      const far=this.patches.get(`1:${Math.floor(p.px/4)},${Math.floor(p.pz/4)}`);
      const ready=far && !far.rest;
      // When the outer ground is late, keep the horizon intact until it can take over.
      const arriving=ready && !this.world.quick?Math.min(1,(now-p.born)/400):1;
      const share=Math.max(1,Math.round(255*arriving)),[w,n,e,s]=p.bounds;
      const closed=share===255 && Math.hypot(Math.max(x-w,e-x),Math.max(z-n,s-z))<=START;
      if (share!==p.share) {p.share=share;changed=true;}
      if (closed!==p.closed) {p.closed=closed;this.dirty=true;}
    }
    for (const t of this.world.tiles?.values() ?? []) {
      const patch=this.patches.get(`0:${Math.floor(t.tx/4)},${Math.floor(t.tz/4)}`);
      const gap=gapToBox(x,z,t.bounds);
      const blend=patch && !patch.rest && !this.world.quick;
      if (!t.shown) t.firstShown=null;
      else t.firstShown??=blend?now:-Infinity;
      const share=!t.shown?0:!blend?255:Math.round(255*Math.min(tileShare(gap,this.world.radius),(now-t.firstShown)/350));
      if (t.share!==share) {
        if ((t.share===255)!==(share===255)) this.dirty=true;
        t.share=share;changed=true;
        if (t.source?.landShare) t.source.landShare.value=share/255;
      }
    }
    if (this.dirty || ox!==this.origin[0] || oz!==this.origin[1]) this.paintCover(ox,oz);
    else if (changed) this.paintCover(ox,oz,true);
  }
  paintCover(ox,oz,maskOnly=false) {
    this.dirty=false;
    this.origin=[ox,oz];
    this.cover.fill(0);
    const mark=(c,r,k,v=255)=>{if (c>=0 && r>=0 && c<CELLS && r<CELLS) this.cover[(r*CELLS+c)*4+k]=v;};
    for (const t of this.world.tiles.values()) if (t.shown) {mark(t.tx-ox,t.tz-oz,0);mark(t.tx-ox,t.tz-oz,2,t.share);}
    for (const p of this.patches.values()) if (!p.rest && !p.level) {
      const outer=this.patches.get(`1:${Math.floor(p.px/4)},${Math.floor(p.pz/4)}`);
      for (let j=0;j<4;j++) for (let i=0;i<4;i++) {
        const c=p.px*4+i-ox,r=p.pz*4+j-oz;
        mark(c,r,1,p.share);
        if (outer && !outer.rest) mark(c,r,3);
      }
    }
    this.coverTexture.needsUpdate=true;
    this.uniforms.coverOrigin.value.set(ox*TILE,oz*TILE);
    if (maskOnly) return;
    // A near-ring cell hides under a shown tile, a far-ring cell under a near-ring patch (as HIDE draws them).
    const hidden=key=>{if (key[1]===':') {const q=this.patches.get(key);return Boolean(q?.closed && !q.rest);}return Boolean(this.world.tiles.get(key)?.shown);};
    for (const p of this.patches.values()) if (!p.rest && p.houses?.mesh) {
      trimHouses(p.houses,(ox+CELLS/2+.5)*TILE,(oz+CELLS/2+.5)*TILE,this.patches);
    }
    for (const p of this.patches.values()) if (!p.rest) for (const part of p.parts) {
      if (part.cells) {
        const open=this.uncelled?part.cells:part.cells.filter(c=>part.land?this.world.tiles.get(c.key)?.share!==255:!hidden(c.key)),shown=open.map(c=>c.key).join(' ');
        if (shown===part.shown) continue;
        part.shown=shown;
        const g=part.mesh.geometry;
        g.clearGroups();
        if (part.mixed) g.addGroup(0,part.mixed,0);
        for (const c of open) {const last=g.groups.at(-1);if (last && last.start+last.count===c.start) last.count+=c.count;else g.addGroup(c.start,c.count,0);}
        part.mesh.visible=g.groups.length>0;
        continue;
      }
      const open=part.ranges.filter(r=>part.shell?this.world.tiles.get(r.key)?.share!==255:!hidden(r.key)),shown=open.map(r=>r.key).join(' ');
      if (shown===part.shown) continue;
      part.shown=shown;
      part.mesh.visible=open.length>0;
      const index=part.mesh.geometry.index;
      let at=0;
      for (const r of open) {
        for (let k=0;k<r.count;k++) index.array[at++]=r.start+k;
      }
      part.mesh.geometry.setDrawRange(0,at);
      index.needsUpdate=true;
    }
  }
  install(data) {
    if (data.epoch!==this.world.epoch) return;
    this.pending.delete(data.key);
    if (data.error) {this.lastError=data.error;this.failed.set(data.key,(this.failed.get(data.key) ?? 0)+1);this.failedAt.set(data.key,performance.now());return;}
    this.failed.delete(data.key);
    this.failedAt.delete(data.key);
    if (data.patch.layer) {
      const parent=this.patches.get('1:'+data.key.split(':')[1]);
      if (parent) this.addScenery(parent,data.patch);
      return;
    }
    // Whoever wants the patch as it came (the arriving model) has it before the card takes its arrays.
    this.onPatch?.(data.patch);
    const {level,terrain,ribbons,water,blocks,bridges=[],cover,bounds,trees}=data.patch,group=new THREE.Group(),shared=this.shared[level];
    group.matrixAutoUpdate=false;
    const add=(part,material,attributes={})=>{
      if (!part.index.length) return null;
      const g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.BufferAttribute(part.position,3));
      for (const [name,[array,size]] of Object.entries(attributes)) g.setAttribute(name,new THREE.BufferAttribute(array,size,array instanceof Uint8Array));
      g.setIndex(new THREE.BufferAttribute(part.index,1));
      if (part.normal) g.setAttribute('normal',new THREE.BufferAttribute(part.normal,4,true));
      else g.computeVertexNormals();
      shed(g);
      const mesh=new THREE.Mesh(g,material);
      mesh.matrixAutoUpdate=false;
      group.add(mesh);
      return mesh;
    };
    const texture=shedTexture(coverTexture(cover.data,cover.size));
    const own=this.terrain(level,texture,bounds);
    const ground=add(terrain,own);
    if (ground) ground.renderOrder=4+level;
    const lanes=add(ribbons,shared.ribbon,{shade:[ribbons.shade,3]});
    const sheet=add(water,shared.water,{aTone:[water.tone,4]});
    const parts=this.blockParts(group,level,[[shared.block,blocks],[shared.bridge,bridges]]);
    // Ground, streets and water by the cell that hides them (gen/horizon.js byCell): only the open cells are drawn (paintCover).
    for (const [part,mesh] of [[terrain,ground],[ribbons,lanes],[water,sheet]]) if (mesh && part?.cells?.length && CELLED) {
      mesh.material=[mesh.material];
      mesh.geometry.addGroup(0,part.index.length,0); // all of it, as before, until paintCover has looked
      const cells=[];
      for (let k=0;k<part.cells.length;k+=4) cells.push({key:level?`0:${part.cells[k]},${part.cells[k+1]}`:`${part.cells[k]},${part.cells[k+1]}`,start:part.cells[k+2],count:part.cells[k+3]});
      parts.push({mesh,cells,land:!level && part===terrain,mixed:part.mixed,shown:null});
    }
    const [px,pz]=data.key.split(':')[1].split(',').map(Number);
    this.patches.set(data.key,{key:data.key,level,px,pz,group,texture,own,bounds,parts,born:performance.now(),solids:new Map(level?[]:blocks.map(b=>[`${b.tx},${b.tz}`,{solid:b.solid}])),ground:{heights:heightsOf(terrain.position,[73,65][level]),side:[73,65][level]}});
    if (trees?.length) this.trees?.addTile(data.key,trees);
    this.root.add(group);
    this.dirty=true;
    // Linked as it comes (render/prepare.js), not at its first draw.
    this.onInstall?.(group);
  }
  blockParts(group,level,batches) {
    const shared=this.shared[level];
    // Buildings share one mesh per 512 m; its index leaves out tiles that are finished.
    const groups=new Map();
    for (const [material,pieces] of batches) for (const b of pieces) {
      const k=level?'city':`${Math.floor(b.tx/2)},${Math.floor(b.tz/2)}`+(material===shared.bridge?' span':'');
      if (!groups.has(k)) groups.set(k,{material,list:[]});
      groups.get(k).list.push(b);
    }
    return [...groups.values()].map(({material,list})=>{
      const total=list.reduce((n,b)=>n+b.position.length/3,0),position=new Float32Array(total*3),normal=new Int8Array(total*4),color=new Uint8Array(total*4),ranges=[];
      const shell=!level && material===shared.block,owner=shell?new Int16Array(total):null;
      let at=0;
      for (const b of list) {
        const n=b.position.length/3;
        position.set(b.position,at*3);normal.set(b.normal,at*4);color.set(b.color,at*4);
        ranges.push({key:level?`0:${Math.floor(b.tx/4)},${Math.floor(b.tz/4)}`:`${b.tx},${b.tz}`,start:at,count:n});
        if (owner) owner.fill(-ownerCode(b.tx,b.tz),at,at+n);
        at+=n;
      }
      const g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.BufferAttribute(position,3));
      g.setAttribute('normal',new THREE.BufferAttribute(normal,4,true));
      g.setAttribute('color',new THREE.BufferAttribute(color,4,true));
      if (owner) g.setAttribute('aOwner',new THREE.BufferAttribute(owner,1));
      // The index changes as tiles arrive: it stays.
      shed(g).setIndex(new THREE.BufferAttribute(new Uint32Array(total),1));
      const mesh=new THREE.Mesh(g,material);
      mesh.matrixAutoUpdate=false;
      group.add(mesh);
      return {mesh,ranges,shell,shown:null};
    });
  }
  addScenery(parent,{layer,houses,blocks}) {
    const arrival={value:0},entry=parent[layer]={born:performance.now(),arrival};
    if (!(houses?.length || blocks?.length)) return;
    const material=entry.material=this.plain(1,'color',false,arrival);
    const group=new THREE.Group();
    group.matrixAutoUpdate=false;
    if (houses) {
      material.defines.HOUSE_INSTANCES=1;
      entry.mesh=houseInstances(houses,material);
      entry.all=entry.mesh.instanceMatrix.array.slice();
      group.add(entry.mesh);
      this.dirty=true;
    } else {
      parent.parts.push(...this.blockParts(group,1,[[material,blocks]]));
      this.dirty=true;
    }
    parent.group.add(group);
    this.onInstall?.(group);
  }
  /** Hidden stand-ins for every look a patch can carry, drawn as the patches draw them (4-wide normals and colours), so that
   *  their programs are linked with the place, before play, and never first met in flight. */
  standIns() {
    const g=new THREE.BufferGeometry(),set=(name,size,T=Float32Array,n=false)=>g.setAttribute(name,new THREE.BufferAttribute(new T(3*size),size,n));
    set('position',3);set('aOwner',1,Int16Array);set('normal',4,Int8Array,true);set('color',4,Uint8Array,true);set('shade',3);set('aTone',4);
    g.setIndex([0,1,2]);g.boundingSphere=new THREE.Sphere(new THREE.Vector3(),0);
    const group=new THREE.Group();
    group.name='far looks';group.visible=false;
    // The terrain's cover is an array texture, as a patch's is (a 2D one here would be bound to two targets).
    const cover=coverTexture(new Uint8Array(8),1);
    for (const level of [0,1]) for (const m of [...Object.values(this.shared[level]),this.terrain(level,cover,[0,0,1,1])]) {
      const mesh=new THREE.Mesh(g,m);
      Object.assign(mesh,{frustumCulled:false,matrixAutoUpdate:false});
      group.add(mesh);
    }
    const houses=this.plain(1,'color');
    houses.defines.HOUSE_INSTANCES=1;
    group.add(houseInstances(new Float32Array([0,0,0,1,0,1,1,1]),houses));
    return group;
  }
  drop(key) {
    const p=this.patches.get(key);
    if (!p) return;
    this.patches.delete(key);
    this.root.remove(p.group);
    p.group.traverse(o=>o.geometry?.dispose());
    p.houses?.mesh?.dispose();
    p.houses?.material?.dispose();
    p.city?.material?.dispose();
    p.own.dispose();
    p.texture.dispose();
    this.trees?.removeTile(key);
    this.dirty=true;
  }
}

/** Arrays the card holds are let go of here: far country is never asked for its triangles. */
function shed(g) {
  g.computeBoundingSphere();
  for (const a of [...Object.values(g.attributes),...(g.index?[g.index]:[])]) a.onUpload(gone);
  return g;
}
function gone() {this.array=null;}
function heightsOf(position,side) {
  const out=new Float32Array(side*side);
  for (let k=0;k<out.length;k++) out[k]=position[k*3+1];
  return out;
}

const CORNERS=[[-1,-1],[1,-1],[1,1],[-1,1]];
function prisms(solid) {
  const out=[];
  for (let i=0;i<solid.length;i+=8) {
    const [cx,cz,ax,az,hu,hv,y0,y1]=solid.subarray(i,i+8),ring=CORNERS.map(([s,t])=>[cx+s*hu*ax-t*hv*az,cz+s*hu*az+t*hv*ax]);
    const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]);
    out.push({type:'prism',ring,y0,y1,kind:'building',provisional:true,box:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)]});
  }
  return out;
}

// One gable mesh per patch. Instances carry only position, bearing and scale
// from the footprint, with the same roof/wall palette as the closer blocks.
function houseInstances(data,material) {
  const [unit]=blocks([{outer:[[-6,-5],[6,-5],[6,5],[-6,5]],box:[-6,-5,6,5],area:120,height:6}],()=>0);
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(unit.position,3));
  g.setAttribute('normal',new THREE.BufferAttribute(unit.normal,4,true));
  g.setAttribute('color',new THREE.BufferAttribute(unit.color,4,true));
  const mesh=new THREE.InstancedMesh(g,material,data.length/8),m=new THREE.Matrix4();
  for (let i=0;i<data.length;i+=8) {
    const x=data[i],y=data[i+1],z=data[i+2],a=data[i+3],b=data[i+4],u=data[i+5],v=data[i+6],h=data[i+7];
    m.set(a*u/6,0,-b*v/5,x, 0,h/6,0,y, b*u/6,0,a*v/5,z, 0,0,0,1);
    mesh.setMatrixAt(i/8,m);
  }
  mesh.computeBoundingSphere();
  mesh.matrixAutoUpdate=false;
  return mesh;
}

// Resubmit only on entering a new eye tile or when coverage changes. Leave
// room for the full half-diagonal of the eye tile and the longest half-roof.
// The fragment mask still owns the actual transition at either end.
function trimHouses(entry,x,z,patches) {
  const {mesh,all}=entry,matrices=mesh.instanceMatrix;
  let n=0,changed=false;
  const inside=(START-208)**2,outside=(HOUSE_END+208)**2;
  for (let i=0;i<all.length;i+=16) {
    const u=all[i+12],v=all[i+14],d=(u-x)**2+(v-z)**2;
    if (d>outside) continue;
    if (d<inside) {
      const near=patches.get(`0:${Math.floor(u/PATCH[0])},${Math.floor(v/PATCH[0])}`);
      if (near?.share===255 && !near.rest) continue;
    }
    if (matrices.array[n+12]!==u || matrices.array[n+14]!==v) {
      matrices.array.set(all.subarray(i,i+16),n);
      changed=true;
    }
    n+=16;
  }
  if (changed) matrices.needsUpdate=true;
  mesh.count=n/16;
  mesh.visible=n>0;
}
