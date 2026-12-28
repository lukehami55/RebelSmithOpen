// Streams distant patches and hides them wherever a finished tile stands. The
// coverage map is read in the shader, so hand-over happens per tile, at range.
import * as THREE from 'three';
import {PATCH} from '../gen/horizon.js';
import {coverTexture,shedTexture} from '../render/textures.js';
import {seasonal} from '../render/season-shade.js';
import {BUILDING_HASH,WINDOW_LIGHT} from '../gen/buildings/shaders/common.js';
import {look} from '../core/look.js';
import {env} from '../render/environment.js';
import {farToned,groundProgram,stoneGloss,stonePale} from '../render/ground-materials.js';
import {TILE} from './world.js';
import {etaOf,gapToBox,outOfView} from './arrival.js';
import {STANDIN,sizeInPicture} from './entry.js';
import {inSight,topsOf} from './sight.js';
import {installingKeys,restAfter} from './scheduler.js';

const RINGS=[3000,14000],CELLS=64,HOME=[2400,6000],MELT=900,COMING=4,CALM=60000; // MELT, CALM: ms
/** Has a tile taken the far country's place whole? */
const stands=t=>Boolean(t?.shown && !t.melting);
// (perf audit) ?celled=0: every far triangle drawn and the hidden ones thrown away in the shader, as before.
// ?plain=0: the far patches of a first view are made finely at once, for whoever compares.
const REFINED=typeof location==='undefined' || new URLSearchParams(location.search).get('plain')!=='0';
const CELLED=typeof location==='undefined' || new URLSearchParams(location.search).get('celled')!=='0';
const HIDE=level=>`
  {
    // One pattern for all that comes and goes by the pixel: what takes a place shows exactly where the other has gone.
    float grain=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
    // A patch that came while somebody looked (${COMING} at a time): x, z, its size, how far it is there. The far ring gives way beneath a near one.
    if (coming[0].z>0.) for (int i=0;i<${COMING};i++) if (coming[i].z>0. && all(equal(floor(vFar.xz/coming[i].z),coming[i].xy))) {
      if (coming[i].z==${PATCH[level]}.) {if (grain>=coming[i].w) discard;}
      ${level===1?'else if (grain<coming[i].w) discard;':''}
    }
    vec2 q=(vFar.xz-coverOrigin)/${TILE*CELLS}.;
    if (all(greaterThan(q,vec2(0.))) && all(lessThan(q,vec2(1.)))) {
      vec4 done=texture2D(finished,(floor(q*${CELLS}.)+.5)/${CELLS}.);
      // A tile that had to be put in in full view: what stood for it melts away over it (reveal.js), pixel by pixel.
      if (done.r>grain${level===1?' || done.g>.5':''}) discard;
    }
  }`;

// After dark: windows on the distant blocks and lamplight along the distant streets. Both settle to their mean before a cell
// falls under a pixel, so nothing sparkles.
// ?look=walls: homes have theirs by day too. A house a street off was a plain block, and got its windows when its tile took over.
const DAY=look.has('walls');
const FAR_WINDOWS=/* glsl */`
  if (uNight>.02${DAY?' || diffuseColor.a<.75':''}) {
    vec3 gx=dFdx(vFar),gy=dFdy(vFar),n=normalize(cross(gx,gy));
    if (abs(n.y)<.3) {
      vec2 at=vec2(dot(vFar.xz,normalize(vec2(-n.z,n.x))),vFar.y)/vec2(3.4,3.1),id=floor(at),f=fract(at),px=fwidth(at);
      bool home=diffuseColor.a<.75;
      vec2 room=floor(id*vec2(.33,1.))+floor(vFar.xz*.05);
      float shift=tenantLight(bHash(room),home);
      vec2 size=home?${DAY?'mix(vec2(.34,.39),vec2(.4,.46),smoothstep(0.,.1,uNight))':'vec2(.4,.46)'}:vec2(.7,.56);
      vec2 coverage=clamp((size*.5-abs(f-.5))/max(px,vec2(.0001))+.5,0.,1.);
      coverage=mix(coverage,size,smoothstep(vec2(.35),vec2(.9),px));
      float pane=coverage.x*coverage.y;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.07,.085,.11),pane*${DAY?'(home?1.:uNight)':'uNight'});
      float lit=step(mix(home?.95:.92,home?.48:.62,shift),bHash(id));
      float mean=mix(.05,.45,tenantLight(.5,home));
      vec3 lamp=home?vec3(1.,.68,.415):vec3(1.,.795,.60);
      totalEmissiveRadiance+=lamp*mix(lit,mean,smoothstep(.4,1.1,max(px.x,px.y)))*pane*.18*uNight;
    }
  }
  diffuseColor.a=1.;`;
const FAR_LAMPS=/* glsl */`
  if (uNight>.02) {
    vec2 at=vFar.xz/37.,id=floor(at);
    vec2 o=fract(sin(vec2(dot(id,vec2(127.1,311.7)),dot(id,vec2(269.5,183.3))))*43758.5453);
    float d=distance(at,id+.25+o*.5)*37.,px=max(length(dFdx(vFar.xz)),length(dFdy(vFar.xz)));
    float pool=exp(-d*d/110.)*.9+exp(-d*d/9.)*1.6;
    totalEmissiveRadiance+=vec3(1.,.72,.42)*mix(pool,.26,smoothstep(6.,24.,px))*.075*uNight;
  }`;

/** The shade of far trees and houses: the fourth channel of the third layer of a far patch's cover holds how high things stand there (gen/horizon.js standing), where a tile's says whose
 *  lawn it is and how near the shore. Asked three times up the ray to the sun; a leafless crown lets nearly half of it through. */
function farShade(p) {
  p.fragmentShader=p.fragmentShader.replace('if (shoreD<5.)','if (false)').replace('if (A.x+A.y>.05 && pixel<1.6) {','if (false) {')
    .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
    #if NUM_DIR_LIGHTS > 0
    {
      vec3 toSun=(vec4(directionalLights[0].direction,0.)*viewMatrix).xyz;
      vec2 lean=toSun.xz/max(.16,toSun.y);float shut=0.;
      for (int i=0;i<3;i++) {float up=i==0?2.:i==1?5.5:10.;shut=max(shut,smoothstep(up-1.5,up+1.5,coverAt(vGround.xz+lean*up,2.).a*63.75));}
      reflectedLight.directDiffuse*=1.-shut*mix(.88,.55,seasonDormant());
    }
    #endif`);
}
// The wall under a cell's edge (gen/horizon.js terrain) shows where a pit or quarry is deeper than the coarse heights know. The colour of
// the ground above would run down it in stripes: from a few metres down it is bare rock in uneven beds. Thin slits keep the ground's colour.
const WALL=/* glsl */`
  float wallPx=fwidth(vGround.y);
  if (vWall>.013) {
    float deep=vWall*375.,along=vGround.x+vGround.z;
    float beds=gNoise(vec2(along*.004,vGround.y*.075+gNoise(vec2(along*.021,3.))*.9)),fine=mix(.5,gNoise(vec2(along*.045,vGround.y*.42)),1.-smoothstep(.8,2.6,wallPx));
    vec3 rock=mix(pal[4],pal[5],.2+.7*beds)*(.62+.34*beds+.3*fine);
    diffuseColor.rgb=mix(diffuseColor.rgb,rock,smoothstep(5.,12.,deep));
  }`;

export class Horizon {
  constructor({scene,world,ground,water,trees=null}) {
    Object.assign(this,{scene,world,ground,water,trees});
    this.patches=new Map();
    this.pending=new Map(); // patch key -> worker (the distance workers, then the tile workers)
    this.failed=new Map();
    this.failedAt=new Map();
    this.sketches=new Map(); // near patch key -> null (asked for) or {heights, solids}, until the player is in (gen/horizon.js sketchHorizon)
    this.unseen=new Set(); // asked for behind the first view
    this.queue=[];
    this.uncelled=false; // tools: every cell drawn (set dirty after changing it)
    this.root=new THREE.Group();
    this.root.matrixAutoUpdate=false;
    scene.add(this.root);
    // r: finished 256 m tile; g: finished 1024 m patch (hides the far ring beneath)
    this.cover=new Uint8Array(CELLS*CELLS*4);
    this.coverTexture=new THREE.DataTexture(this.cover,CELLS,CELLS,THREE.RGBAFormat);
    this.coverTexture.magFilter=this.coverTexture.minFilter=THREE.NearestFilter;
    this.uniforms={finished:{value:this.coverTexture},coverOrigin:{value:new THREE.Vector2()},coming:{value:Array.from({length:COMING},()=>new THREE.Vector4())}};
    this.arriving=[]; // patches on their way into the picture
    this.none=new THREE.DataTexture(new Uint8Array(4),1,1,THREE.RGBAFormat);
    this.none.needsUpdate=true;
    this.origin=[0,0];
    trees?.setShown?.(this.coverTexture,this.uniforms.coverOrigin.value,TILE*CELLS);
    this.shared=[0,1].map(level=>({ribbon:this.plain(level,'shade'),block:this.plain(level,'color'),bridge:this.plain(level,'color',true),water:this.still(level)}));
    world.onTile(()=>{this.dirty=true;});
    world.onHorizon=data=>this.queue.push(data);
    world.distant=this;
  }
  open() {
    for (const key of [...this.patches.keys()]) this.drop(key);
    this.pending.clear();
    this.failed.clear();
    this.failedAt.clear();
    this.unseen.clear();
    this.sketches.clear();
    this.queue.length=0;
    this.arriving.length=0;
    this.come();
  }
  hide(program,level) {
    Object.assign(program.uniforms,this.uniforms);
    program.vertexShader=program.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vFar;')
      .replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvFar=(modelMatrix*vec4(transformed,1.)).xyz;');
    program.fragmentShader=program.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vFar;uniform sampler2D finished;uniform vec2 coverOrigin;uniform vec4 coming['+COMING+'];')
      .replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>${HIDE(level)}`);
  }
  /** whole: hidden tile by tile by its index alone, never cut at their line, and dark after dark. */
  plain(level,attribute,whole=false) {
    const material=new THREE.MeshLambertMaterial({vertexColors:attribute==='color',side:attribute==='shade'?THREE.DoubleSide:THREE.FrontSide,polygonOffset:attribute==='shade',polygonOffsetFactor:-1,polygonOffsetUnits:-2});
    material.onBeforeCompile=p=>{
      this.hide(p,level);
      if (attribute==='color') p.uniforms.uHour=env.uHour;
      p.uniforms.uNight=whole?{value:0}:env.uNight;
      if (whole) p.uniforms.finished={value:this.none};
      p.fragmentShader=p.fragmentShader.replace('#include <common>',`#include <common>\nuniform float uNight;\n${attribute==='color'?BUILDING_HASH+WINDOW_LIGHT:''}`).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>\n${attribute==='shade'?FAR_LAMPS:FAR_WINDOWS}`);
      if (attribute!=='shade') return;
      p.uniforms.pal=this.ground?.uniforms.pal ?? {value:null};
      p.vertexShader=p.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 shade;varying vec3 vShade;').replace('#include <begin_vertex>','#include <begin_vertex>\nvShade=shade;');
      p.fragmentShader=p.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vShade;uniform vec3 pal[9];').replace('#include <map_fragment>',`diffuseColor.rgb=vShade;${farToned}`)
        .replace('#include <lights_fragment_end>',stoneGloss('')).replace('#include <opaque_fragment>',`\n#if NUM_RECT_AREA_LIGHTS > 6\n${stonePale('')}\n#endif\n#include <opaque_fragment>`);
    };
    seasonal(material,attribute==='shade'?'road':whole?'thing':'roof');
    material.customProgramCacheKey=()=>`far:${attribute}:${level}`;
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
    material.onBeforeCompile=p=>{Object.assign(p.uniforms,own);groundProgram(p,'ground');this.hide(p,level);if (level===0) farShade(p);else p.fragmentShader=p.fragmentShader.replace('if (shoreD<5.)','if (false)');
      p.vertexShader=p.vertexShader.replace('#include <common>','#include <common>\nvarying float vWall;').replace('#include <begin_vertex>','#include <begin_vertex>\nvWall=1.-length(normal);');
      p.fragmentShader=p.fragmentShader.replace('#include <common>','#include <common>\nvarying float vWall;').replace('#include <color_fragment>',`${WALL}\n#include <color_fragment>`);};
    // The far country turns white with the near: same cover, same noise (render/season-shade.js).
    seasonal(material,'land');
    material.customProgramCacheKey=()=>`far:ground:${level}`;
    material.own={look:`far:ground:${level}`,uniforms:own};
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
  /** The share of a picture in which each tile shows past what stands before it (sight.js). sketch: also by what is only sketched yet. */
  sight(camera,over,sketch=false,columns=undefined) {
    const size=PATCH[0];
    let px=NaN,pz=NaN,ground=null;
    return inSight(camera,(x,z)=>{
      const a=x/size,b=z/size,i=Math.floor(a),j=Math.floor(b);
      if (i!==px || j!==pz) {
        px=i;pz=j;
        const key=`0:${i},${j}`,s=sketch?this.sketches.get(key):null;
        ground=this.patches.get(key)?.ground ?? (s?{heights:s.heights,side:65}:null);
      }
      return ground?ground.heights[Math.round((b-j)*(ground.side-1))*ground.side+Math.round((a-i)*(ground.side-1))]:null;
    },(tx,tz)=>this.topsIn(tx,tz,sketch),over,columns);
  }
  topsIn(tx,tz,sketch=false) {
    const size=PATCH[0]/TILE,key=`0:${Math.floor(tx/size)},${Math.floor(tz/size)}`,list=(this.patches.get(key) ?? (sketch?this.sketches.get(key):null))?.solids.get(`${tx},${tz}`);
    if (list && list.tops===undefined) list.tops=topsOf(tx,tz,list.colliders ??=prisms(list.solid));
    return list?.tops ?? null;
  }
  tallest(tx,tz,sketch) {return this.topsIn(tx,tz,sketch)?.top ?? -Infinity;}
  sketchAt(x,z) {
    const size=PATCH[0],px=Math.floor(x/size),pz=Math.floor(z/size),s=this.sketches.get(`0:${px},${pz}`);
    return s?s.heights[Math.round((z/size-pz)*64)*65+Math.round((x/size-px)*64)]:null;
  }
  sketched({epoch,key,heights,blocks}) {
    if (blocks && epoch===this.world.epoch && this.world.quick) this.sketches.set(key,{heights,solids:new Map(blocks.map(b=>[`${b.tx},${b.tz}`,{solid:b.solid}]))});
  }
  /** Keys of all that a first view shows (entry.js lookOf), and of what stands in for tiles about it; of those asked for about x,z (update). */
  shown(x,z,look) {
    const keys=this.needed(look.x,look.z,STANDIN);
    RINGS.forEach((radius,level)=>{
      const size=PATCH[level];
      for (const key of this.needed(x,z,radius,level)) {
        const [px,pz]=key.slice(2).split(',').map(Number),box=[px*size,pz*size,(px+1)*size,(pz+1)*size];
        if (!outOfView(box,look,gapToBox(look.x,look.z,box))) keys.add(key);
      }
    });
    return keys;
  }
  /** Keys of the patches of a ring within a distance. */
  needed(x,z,radius,level=0) {
    const keys=new Set(),size=PATCH[level];
    for (let pz=Math.floor((z-radius)/size);pz<=Math.floor((z+radius)/size);pz++) for (let px=Math.floor((x-radius)/size);px<=Math.floor((x+radius)/size);px++) {
      if (Math.hypot(Math.max(px*size-x,0,x-(px+1)*size),Math.max(pz*size-z,0,z-(pz+1)*size))<=radius) keys.add(`${level}:${px},${pz}`);
    }
    return keys;
  }
  /** vx,vz: travel in metres per second; patches ahead come first. */
  update(x,z,vx=0,vz=0) {
    let wanted=[];
    const behind=[],now=performance.now(),{look,quick}=this.world,player={x,z,vx,vz,look};
    for (const [key,at] of this.failedAt) {
      if (now-at<45000 || this.pending.has(key)) continue;
      const [level,coords]=key.split(':'),[px,pz]=coords.split(',').map(Number),size=PATCH[level];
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
        // The near ring is the ground under a fast flight until its tiles are made; the far ring is scenery. While the player waits,
        // what lies about them comes first: it says which tiles they will see at all.
        const off=quick && look?gapToBox(look.x,look.z,box):null;
        (off!==null && (level || off>STANDIN) && outOfView(box,look,off)?behind:wanted).push({key,level,px,pz,order:off!==null && !level && off<=STANDIN?off/STANDIN-99:etaOf(box,player)+(level?25:0)});
      }
    });
    wanted.sort((a,b)=>a.order-b.order);
    // Until the player is in, the line and the workers are for what the first view shows. What lies behind them comes after that, before
    // they turn to it; nobody waits for it.
    if (!wanted.length && !this.world.owed && ![...this.pending.keys()].some(k=>!this.unseen.has(k))) {wanted=behind;for (const b of behind) this.unseen.add(b.key);}
    this.world.patching=Boolean(quick && look && [...wanted.map(w=>w.key),...this.pending.keys()].some(k=>!this.unseen.has(k)));
    if (!quick) {this.unseen.clear();this.sketches.clear();}
    else for (const key of this.needed(look?.x ?? x,look?.z ?? z,STANDIN)) if (!this.sketches.has(key) && !this.patches.has(key)) {
      const [px,pz]=key.slice(2).split(',').map(Number),{distance,origin,epoch}=this.world;
      this.sketches.set(key,null);
      distance[this.sketches.size%distance.length].postMessage({type:'sketch',key,px,pz,origin,epoch});
    }
    // Behind the loading screen a tile worker with no tile in hand makes distant patches too, two at a time: the last tiles keep only some
    // of them busy, and the player waits for the near ring as well. In play they are left free for the tiles ahead.
    const {distance,workers=[]}=this.world,crew=quick?[...distance,...workers]:distance,depth=4,most=[...distance.map(()=>depth),...workers.map(()=>2)],loads=crew.map(()=>0);
    if (quick && workers.length) {
      const made=new Set(this.world.queue.map(packet=>packet.key));
      for (const p of this.world.pending.values()) if (p.worker>=0 && !made.has(p.key)) most[distance.length+p.worker]=0;
    }
    const installing=installingKeys(this.queue,quick,depth*crew.length);
    for (const [key,w] of this.pending) if (!installing?.has(key) && w<loads.length) loads[w]++;
    while (wanted.length) {
      let worker=-1;
      for (let i=0;i<loads.length;i++) if (loads[i]<most[i] && (worker<0 || loads[i]<loads[worker])) worker=i;
      if (worker<0) break;
      const next=wanted.shift();
      loads[worker]++;
      this.pending.set(next.key,worker);
      crew[worker].postMessage({type:'horizon',key:next.key,level:next.level,px:next.px,pz:next.pz,origin:this.world.origin,epoch:this.world.epoch,allow:(this.failed.get(next.key) ?? 0)>=(this.world.wire?.down?.length?1:3),plain:quick && !next.level && REFINED});
    }
    if (!quick) this.refine(x,z,now,player);else this.calm=0;
    // About a place the player left behind (world.anchors) the far country stays, undrawn, until they come back.
    for (const [key,p] of this.patches) {
      const size=PATCH[p.level],box=[p.px*size,p.pz*size,(p.px+1)*size,(p.pz+1)*size],gap=gapToBox(x,z,box);
      if (gap>RINGS[p.level]+size) {
        if (this.world.anchors?.some(a=>gapToBox(a.x,a.z,box)<=HOME[p.level])) {if (!p.rest) {p.rest=true;p.group.visible=false;this.dirty=true;}}
        else this.drop(key);
      } else if (p.rest && gap<=RINGS[p.level]) {p.rest=false;p.group.visible=true;this.dirty=true;}
    }
    // Behind the loading screen as much as a frame allows, else one a frame.
    if (this.queue.length) do this.install(this.queue.shift()); while (quick && this.queue.length && performance.now()-now<6);
    if (this.arriving?.length) this.come();
    const ox=Math.floor(x/TILE)-CELLS/2,oz=Math.floor(z/TILE)-CELLS/2;
    if (this.dirty || ox!==this.origin[0] || oz!==this.origin[1]) this.paintCover(ox,oz);
  }
  /**
   * What the player waited for came plain (gen/horizon.js). Once the tiles about them stand, the distance workers make each such patch again as the tiles will judge
   * its houses, yards and trees, one at a time and after all else; it takes the plain one's place only while that is out of the picture or under its tiles, so nobody sees a roof change.
   */
  refine(x,z,now,player) {
    if (now-(this.looked ?? 0)<400) return;
    this.looked=now;
    this.calm||=now;
    const view=this.world.view,plain=view?[...this.patches.values()].filter(p=>p.plain && !p.rest):[];
    if (!plain.length) return;
    view.updateMatrixWorld();
    const covered=p=>{for (let j=0;j<4;j++) for (let i=0;i<4;i++) if (!stands(this.world.tiles.get(`${p.px*4+i},${p.pz*4+j}`))) return false;return true;};
    const hidden=plain.filter(p=>sizeInPicture(view,p.bounds,p.low,p.high+60)<=0 || covered(p));
    // One a turn: putting a patch in costs a frame some of its time.
    const ready=hidden.find(p=>p.better);
    if (ready) {const {better}=ready;this.drop(ready.key);this.install(better);return;}
    if (this.pending.size || this.world.late?.size && now-this.calm<CALM) return;
    const eta=p=>etaOf(p.bounds,player),next=hidden.filter(p=>!p.better && !p.asked && gapToBox(x,z,p.bounds)<=RINGS[0]).sort((a,b)=>eta(a)-eta(b))[0];
    if (!next) return;
    next.asked=true;
    this.pending.set(next.key,0);
    this.world.distance[0].postMessage({type:'horizon',key:next.key,level:0,px:next.px,pz:next.pz,origin:this.world.origin,epoch:this.world.epoch,allow:false});
  }
  /** How far the patches that are coming into the picture are there. */
  come(now=performance.now()) {
    this.arriving=this.arriving.filter(p=>{
      if (this.patches.get(p.key)===p && now-p.coming<MELT) return true;
      p.coming=0;this.dirty=true;
      return false;
    });
    this.uniforms.coming.value.forEach((v,i)=>{const p=this.arriving[i];if (p) v.set(p.px,p.pz,PATCH[p.level],(now-p.coming)/MELT);else v.set(0,0,0,0);});
  }
  paintCover(ox,oz) {
    this.dirty=false;
    this.origin=[ox,oz];
    this.cover.fill(0);
    const mark=(c,r,k,much=1)=>{if (c>=0 && r>=0 && c<CELLS && r<CELLS) this.cover[(r*CELLS+c)*4+k]=Math.round(255*much);};
    for (const t of this.world.tiles.values()) if (t.shown) {
      if (t.melting) {
        const much=(performance.now()-t.melting)/MELT;
        if (much<1) {mark(t.tx-ox,t.tz-oz,0,much);this.dirty=true;continue;}
        t.melting=0;
      }
      mark(t.tx-ox,t.tz-oz,0);
    }
    for (const p of this.patches.values()) if (p.level===0 && !p.rest && !p.coming) for (let j=0;j<4;j++) for (let i=0;i<4;i++) mark(p.px*4+i-ox,p.pz*4+j-oz,1);
    this.coverTexture.needsUpdate=true;
    // Far trees stand in for those of a tile that is late, however near it is.
    this.trees?.setLate?.(new Set([...this.patches.values()].filter(p=>{
      if (p.level) return false;
      for (let j=0;j<4;j++) for (let i=0;i<4;i++) if (!stands(this.world.tiles.get(`${p.px*4+i},${p.pz*4+j}`))) return true;
      return false;
    }).map(p=>p.key)));
    // A near-ring cell hides under a shown tile, a far-ring cell under a near-ring patch (as HIDE draws them).
    const hidden=key=>{if (key[1]===':') {const q=this.patches.get(key);return Boolean(q && !q.rest && !q.coming);}return stands(this.world.tiles.get(key));};
    for (const p of this.patches.values()) if (!p.rest) for (const part of p.parts) {
      if (part.cells) {
        const open=this.uncelled?part.cells:part.cells.filter(c=>!hidden(c.key)),shown=open.map(c=>c.key).join(' ');
        if (shown===part.shown) continue;
        part.shown=shown;
        const g=part.mesh.geometry;
        g.clearGroups();
        if (part.mixed) g.addGroup(0,part.mixed,0);
        for (const c of open) {const last=g.groups.at(-1);if (last && last.start+last.count===c.start) last.count+=c.count;else g.addGroup(c.start,c.count,0);}
        part.mesh.visible=g.groups.length>0;
        continue;
      }
      const open=part.ranges.filter(r=>!stands(this.world.tiles.get(r.key))),shown=open.map(r=>r.key).join(' ');
      if (shown===part.shown) continue;
      part.shown=shown;
      part.mesh.visible=open.length>0;
      const index=part.mesh.geometry.index;
      let at=0;
      for (const r of open) for (let k=0;k<r.count;k++) index.array[at++]=r.start+k;
      part.mesh.geometry.setDrawRange(0,at);
      index.needsUpdate=true;
    }
    this.uniforms.coverOrigin.value.set(ox*TILE,oz*TILE);
  }
  install(data) {
    if (data.epoch!==this.world.epoch) return;
    this.pending.delete(data.key);
    // Made again finely: it waits until nobody looks (refine), and if it could not be made the plain one stays.
    const before=this.patches.get(data.key);
    if (before) {if (!data.error) before.better=data;return;}
    if (data.error) {this.lastError=data.error;this.failed.set(data.key,(this.failed.get(data.key) ?? 0)+1);this.failedAt.set(data.key,performance.now());return;}
    this.failed.delete(data.key);
    this.failedAt.delete(data.key);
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
    // Buildings share one mesh per 512 m; its index leaves out tiles that are finished.
    const groups=new Map();
    for (const [material,pieces] of [[shared.block,blocks],[shared.bridge,bridges]]) for (const b of pieces) {
      const k=`${Math.floor(b.tx/2)},${Math.floor(b.tz/2)}`+(material===shared.bridge?' span':'');
      if (!groups.has(k)) groups.set(k,{material,list:[]});
      groups.get(k).list.push(b);
    }
    const parts=[...groups.values()].map(({material,list})=>{
      const total=list.reduce((n,b)=>n+b.position.length/3,0),position=new Float32Array(total*3),normal=new Int8Array(total*4),color=new Uint8Array(total*4),ranges=[];
      let at=0;
      for (const b of list) {
        const n=b.position.length/3;
        position.set(b.position,at*3);normal.set(b.normal,at*4);color.set(b.color,at*4);
        ranges.push({key:`${b.tx},${b.tz}`,start:at,count:n});
        at+=n;
      }
      const g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.BufferAttribute(position,3));
      g.setAttribute('normal',new THREE.BufferAttribute(normal,4,true));
      g.setAttribute('color',new THREE.BufferAttribute(color,4,true));
      // The index changes as tiles arrive: it stays.
      shed(g).setIndex(new THREE.BufferAttribute(new Uint32Array(total),1));
      const mesh=new THREE.Mesh(g,material);
      mesh.matrixAutoUpdate=false;
      group.add(mesh);
      return {mesh,ranges,shown:null};
    });
    // Ground, streets and water by the cell that hides them (gen/horizon.js byCell): only the open cells are drawn (paintCover).
    for (const [part,mesh] of [[terrain,ground],[ribbons,lanes],[water,sheet]]) if (mesh && part?.cells?.length && CELLED) {
      mesh.material=[mesh.material];
      mesh.geometry.addGroup(0,part.index.length,0); // all of it, as before, until paintCover has looked
      const cells=[];
      for (let k=0;k<part.cells.length;k+=4) cells.push({key:level?`0:${part.cells[k]},${part.cells[k+1]}`:`${part.cells[k]},${part.cells[k+1]}`,start:part.cells[k+2],count:part.cells[k+3]});
      parts.push({mesh,cells,mixed:part.mixed,shown:null});
    }
    const [px,pz]=data.key.split(':')[1].split(',').map(Number);
    this.patches.set(data.key,{key:data.key,level,px,pz,group,texture,own,bounds,parts,solids:new Map(level?[]:blocks.map(b=>[`${b.tx},${b.tz}`,{solid:b.solid}])),ground:{heights:heightsOf(terrain.position,[73,65][level]),side:[73,65][level]},plain:data.patch.plain});
    const patch=this.patches.get(data.key),view=this.world.quick?null:this.world.view;
    patch.low=Infinity;patch.high=-Infinity;
    for (const h of patch.ground.heights) {if (h<patch.low) patch.low=h;if (h>patch.high) patch.high=h;}
    if (view && this.arriving.length<COMING) {
      view.updateMatrixWorld();
      if (sizeInPicture(view,bounds,patch.low,patch.high+60)>0) {patch.coming=performance.now();this.arriving.push(patch);this.come();}
    }
    if (trees?.length) this.trees?.addTile(data.key,trees);
    this.root.add(group);
    if (this.world.together) for (const mesh of group.children) this.world.together.join(mesh);
    this.dirty=true;
    // Linked as it comes (render/prepare.js), not at its first draw.
    this.onInstall?.(group);
  }
  /** Hidden stand-ins for every look a patch can carry, drawn as the patches draw them (4-wide normals and colours), so that
   *  their programs are linked with the place, before play, and never first met in flight. */
  standIns() {
    const g=new THREE.BufferGeometry(),set=(name,size,T=Float32Array,n=false)=>g.setAttribute(name,new THREE.BufferAttribute(new T(3*size),size,n));
    set('position',3);set('normal',4,Int8Array,true);set('color',4,Uint8Array,true);set('shade',3);set('aTone',4);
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
    return group;
  }
  drop(key) {
    const p=this.patches.get(key);
    if (!p) return;
    this.patches.delete(key);
    this.root.remove(p.group);
    p.group.traverse(o=>o.geometry?.dispose());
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
