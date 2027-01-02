// Tiles and far patches of one look are drawn one after another without asking three again for each.
//
// A town is a thousand still meshes in a few dozen looks. three walks to each, checks its material, sends its matrices and
// lights, and only then draws: ten times the work of the draw itself, all on the main thread. The meshes of one look differ in
// nothing but their buffers (their corners are in world metres, so even the matrix is the same), and a tile's ground in its
// cover picture besides. So one stand-in per look goes through three, which sets everything as it always did, and in its
// "after" hook the meshes that are in the picture are drawn with what is set, each from the vertex arrays three made for it.
//
// Nothing about the meshes changes. They stay in the scene under their tile, are shown, hidden, cut (drawRange), edited and
// disposed as before, and one whose buffers are new or were changed is drawn by three itself that frame, which sends them.
import * as THREE from 'three';
import {Casters} from './casters.js';
import {leanDraws} from './lean-draws.js';
import {Moving,lays} from './moving.js';
import {Shelves,layoutOf} from './shelves.js';

// (perf audit) ?together=0: every mesh drawn by three, as before.
const ON=typeof location==='undefined' || new URLSearchParams(location.search).get('together')!=='0';
/** Must one look be drawn before another, directly or through others? */
const leads=(a,b,met=new Set())=>{if (a.then.has(b)) return true;met.add(a);for (const o of a.then) if (!met.has(o) && leads(o,b,met)) return true;return false;};
const SHELVES=typeof location==='undefined' || new URLSearchParams(location.search).get('shelves')!=='0'; // ?shelves=0: each from its own buffers
const FLAT=typeof location==='undefined' || new URLSearchParams(location.search).get('flat')!=='0'; // ?flat=0: every shadow map walks the whole scene
const MOVING=typeof location==='undefined' || new URLSearchParams(location.search).get('moving')!=='0'; // ?moving=0: what moves is drawn into the outer shadow maps with the town
const QUIET=40; // pictures a mesh is drawn unchanged before it goes on a shelf
/** A stand-in's corners: three of them, with the attributes of the mesh it stands for, by which three picks the program. None is drawn. */
const dummies=new Map();
function dummyOf(g) {
  let key='';
  for (const name in g.attributes) {const a=g.attributes[name];key+=name+a.itemSize+a.normalized+'|';}
  let d=dummies.get(key);
  if (!d) {
    dummies.set(key,d=new THREE.BufferGeometry());
    for (const name in g.attributes) {const a=g.attributes[name];d.setAttribute(name,new THREE.BufferAttribute(new Float32Array(3*a.itemSize),a.itemSize,a.normalized));}
    d.setIndex(new THREE.BufferAttribute(new Uint16Array(3),1));
    d.setDrawRange(0,0);
  }
  return d;
}
// To look every frame whether any of a thousand meshes' seven buffers was written since costs more than to draw them. So a buffer, and
// the geometry that gives its buffers out, tells the member that holds it.
const tell=o=>{if (o.holder) o.holder.sent=false;};
{
  const buffer=THREE.BufferAttribute.prototype,{set}=Object.getOwnPropertyDescriptor(buffer,'needsUpdate');
  Object.defineProperty(buffer,'needsUpdate',{configurable:true,set(v) {set.call(this,v);tell(this);}});
  for (const name of ['setAttribute','setIndex','deleteAttribute']) {
    const own=THREE.BufferGeometry.prototype[name];
    THREE.BufferGeometry.prototype[name]=function(...a) {tell(this);return own.apply(this,a);};
  }
}
/** Does all of a tile's ground lie so far off that its shader no longer reads the tile's cover (material.own.reach, metres from the eye)? */
export function beyond(own,x,z) {
  const {reach}=own;
  if (reach===undefined) return false;
  const b=own.coverBox.value,dx=Math.max(b.x-x,x-b.x-1/b.z,0),dz=Math.max(b.y-z,z-b.y-1/b.w,0);
  return dx*dx+dz*dz>reach*reach;
}
const EMPTY=new THREE.BufferGeometry(),PLAIN=new THREE.MeshBasicMaterial();

export class Together {
  constructor({renderer,scene}) {
    this.renderer=renderer;
    this.gl=renderer.getContext();
    this.lean=leanDraws(renderer);
    this.looks=new Map();
    this.members=new Map(); // geometry -> member
    this.order=[];              // the looks of the tiles' own grounds, as they are drawn
    this.homes=new Map();       // the groups the members stand in: what else is in them (home())
    this.turn={cover:null,look:null};
    this.frame=0;
    this.on=ON;
    this.root=new THREE.Group();
    this.root.name='together';
    this.root.matrixAutoUpdate=false;
    this.stats={drawn:0,groups:0,asked:0,alone:0};
    this.gone=e=>{if (!this.members.get(e.target)?.releasing) this.leave(e.target);};
    this.shelves=new Shelves(renderer,(m,g)=>this.clean(m,g),()=>this.lean.away());
    this.shelves.on=SHELVES;
    this.shades=new Map(); // a shadow material -> {layouts it was met with, program -> those drawn}
    this.close=0; // from the eye to its near plane
    // Behind the loading screen (render/first-picture.js): bytes of buffers a picture may send at most, the rest waits for the next one;
    // whole: also what lies out of view; only: what the card has already is left out, for nobody sees that picture.
    this.share=Infinity;this.whole=this.only=false;
    this.left=Infinity;this.owed=0;this.wide=[];
    this.flat=new Float64Array(24); // the six planes of the view asked about
    this.keys=new Float64Array(256);this.which=new Int32Array(256); // what gather() sorts by, and whom
    this.open=[]; // the shelves of the look being drawn
    this.casters=new Casters();
    this.casters.on=FLAT;
    this.moving=new Moving(renderer,this.lean);
    lays.on=this.moving.on=MOVING && FLAT;
    this.hook(scene);
  }
  /** The stand-ins are in the scene only while it is drawn: whoever looks through it meets the meshes alone. They come first,
   *  so that a mesh that must go through three is let through before three's walk reaches it. */
  hook(scene) {
    const before=scene.onBeforeRender,after=scene.onAfterRender,{root}=this,shadows=this.renderer.shadowMap;
    scene.onBeforeRender=(...a)=>{
      before.apply(scene,a);
      this.frame++;
      this.left=this.share;this.owed=0;
      this.casting=false;
      this.close=a[2]?.near ?? 0;
      if (this.on) this.shelves.tick();
      if (scene.children[0]!==root) {scene.children.unshift(root);root.parent=scene;}
      if (this.on) for (const h of this.homes.values()) if (this.sort(h)) h.group.children=h.now;
    };
    scene.onAfterRender=(...a)=>{
      if (scene.children[0]===root) {scene.children.shift();root.parent=null;}
      for (const mesh of this.wide.splice(0)) mesh.frustumCulled=true;
      for (const h of this.homes.values()) if (h.group.children===h.now) {h.group.children=h.all;h.now.length=h.loose;}
      after.apply(scene,a);
    };
    // Which walk is asking: the picture's list is kept until it is drawn, after the shadow maps have had theirs.
    if (shadows?.render) {
      const render=shadows.render;
      shadows.render=(lights,scene,camera)=>{
        this.casting=true;
        const {casters}=this;
        try {
          const all=casters.on?casters.of(scene,camera,root.parent===scene?root:null):scene;
          if (casters.on && this.moving.on) this.moving.draw((lights,scene)=>render.call(shadows,lights,scene,camera),lights,casters,scene);
          else render.call(shadows,lights,all,camera);
        } finally {this.casting=false;casters.done();}
        if (casters.on) this.trim(scene,camera);
      };
    }
  }
  /** What only the shadow maps see, and pools with nothing in this picture, are out of three's list of it (blank(camera)): it would work
   *  out where each stands and set the card for it to draw no copies. The shadow maps are drawn when the list is made, and it is drawn next. */
  trim(scene,camera) {
    const list=this.renderer.renderLists?.get(scene,0).opaque;
    if (!list) return;
    let n=0;
    for (let i=0;i<list.length;i++) {const item=list[i];if (!item.object.blank?.(camera)) list[n++]=item;}
    this.stats.blank=list.length-n;
    list.length=n;
  }
  /** A group with members in it. While the scene is drawn it holds only the rest of its children (a ride that turns, a mesh three has
   *  this frame): the walks for the matrices, the picture and each shadow map would pass two thousand meshes with nothing to do there. */
  home(group) {
    const h={group,all:group.children,now:[],loose:0,count:-1,update:group.updateMatrixWorld,changed:()=>{h.count=-1;}};
    this.homes.set(group,h);
    for (const e of ['childadded','childremoved']) group.addEventListener(e,h.changed);
    group.updateMatrixWorld=force=>{
      if (force || group.matrixWorldNeedsUpdate || group.children!==h.all || h.count!==h.all.length) h.update.call(group,force);
      else for (let i=0;i<h.loose;i++) h.now[i].updateMatrixWorld(force);
    };
    return h;
  }
  /** Who of a group's children is not ours, where that may have changed. False: all of them. */
  sort(h) {
    const {children}=h.group;
    if (h.all===children && h.count===children.length) return true;
    h.all=children;h.count=children.length;h.now.length=0;
    for (const o of children) if (this.members.get(o.geometry)?.mesh!==o) h.now.push(o);
    h.loose=h.now.length;
    if (h.loose<h.count) return true;
    this.homes.delete(h.group);h.group.updateMatrixWorld=h.update;
    for (const e of ['childadded','childremoved']) h.group.removeEventListener(e,h.changed);
    return false;
  }
  /** mesh: still, in world metres. Its material may name what it alone holds of its look: own={look,uniforms:{cover,coverBox,coverMarks,coverLush}}. */
  join(mesh) {
    const m=Array.isArray(mesh.material)?mesh.material[0]:mesh.material,g=mesh.geometry,own=m.own ?? null;
    if (Array.isArray(mesh.material) && mesh.material.length>1 || !g.index || m.transparent && !m.lies || mesh.customDepthMaterial || mesh.isInstancedMesh || mesh.isSkinnedMesh) return false;
    const key=[own?own.look:m.id,m.side,g.attributes.color?.itemSize ?? 0,mesh.renderOrder,mesh.castShadow,mesh.receiveShadow].join('|');
    let look=null,turn=0;
    // A tile whose grounds come in another order than the tiles' before it has those that do come again, in a second look.
    do {
      const k=key+'|'+turn++;
      look=this.looks.get(k);
      if (!look) this.looks.set(k,look=this.look(mesh,own));
    } while (own?.uniforms && !this.follow(look,own.uniforms.cover?.value));
    // The far country's arrays are let go of once sent: what is asked of them is kept.
    const member={mesh,geometry:g,look,own:own?{...own.uniforms,reach:own.reach}:null,material:mesh.material,size:g.index.array.BYTES_PER_ELEMENT,buffers:[],dummy:null,arrays:[],alone:0,looked:0,sent:false,z:0,turn:0,quiet:0,shelf:null,start:0,bytes:0,waits:false,shut:false,releasing:false,layout:null};
    const {members}=look,at=members.length*4,{center:c,radius}=g.boundingSphere;
    if (look.balls.length<at+4) {const b=new Float64Array(at*2+64),s=new Uint8Array(b.length/4);b.set(look.balls);look.balls=b;s.set(look.sent);look.sent=s;}
    look.sent[members.length]=0;
    look.balls.set([c.x,c.y,c.z,-radius],at);
    members.push(member);look.lent.push(member);
    this.members.set(g,member);
    g.addEventListener('dispose',this.gone);
    return true;
  }
  /** A tile's own grounds come one after another, and where two of them lie at one depth the one that came later is seen. Few
   *  tiles have every kind, so which goes before which is gathered from all of them. False: other tiles have it before the last one. */
  follow(look,cover) {
    const {turn,order}=this,last=turn.cover===cover?turn.look:null,news=last && last!==look && !last.then.has(look);
    if (news && leads(look,last)) return false;
    turn.cover=cover;turn.look=look;
    const met=order.includes(look);
    if (!met) order.push(look);
    if (news) last.then.add(look);
    if (met && !news) return true;
    // After all that must come before it, else as they came.
    const done=new Set(),put=[];
    const visit=l=>{if (done.has(l)) return;done.add(l);for (const o of order) if (o.then.has(l)) visit(o);put.push(l);};
    order.forEach(visit);
    this.order=put;
    put.forEach((l,i)=>{for (const {proxy} of l.parts) proxy.renderOrder=l.base+.05+i*1e-5;});
    return true;
  }
  leave(geometry) {
    const member=this.members.get(geometry);
    if (!member) return;
    geometry.removeEventListener('dispose',this.gone);
    this.free(member);
    this.members.delete(geometry);
    this.shelves.drop(member);
    const {members,lent,balls,sent}=member.look,i=members.indexOf(member),end=members.length-1,s=lent.indexOf(member);
    members[i]=members[end];members.pop();
    balls.copyWithin(i*4,end*4,end*4+4);sent[i]=sent[end];
    if (s>=0) lent.splice(s,1);
    member.mesh.layers.mask=1;
    const h=this.homes.get(member.mesh.parent);
    if (h) {h.count=-1;if (h.group.children===h.now && !h.now.includes(member.mesh)) h.now.push(member.mesh);}
    // Between two frames nothing points at it; within one it must not be drawn from buffers that are gone.
    for (const part of member.look.parts) for (const list of [part.seen,part.cast]) {const k=list.indexOf(member);if (k>=0) list.splice(k,1);}
  }
  look(like,own) {
    // balls: the members' spheres, end to end, the radius below nought. sent: has the card had it? lent: those three has for a frame.
    const look={parts:[],members:[],balls:new Float64Array(64),sent:new Uint8Array(16),lent:[],free:false,then:new Set(),base:like.renderOrder},{lies}=like.material;
    // Where two faces lie at one depth the later is seen, so the order is three's: by material, and the tiles' own ground, whose
    // materials are the youngest, after the rest, kind by kind (follow()).
    const order=like.renderOrder+(own?.05:0);
    if (!lies) this.part(look,like,order);
    // Just before all else of their turn: skid marks, the shade under a car and the netting of a fence are over the paint. (three goes by
    // the middle of the tile, and has one or the other on top as the head turns.)
    else if (!lies.over) this.part(look,like,like.renderOrder-.05);
    else {this.part(look,like,like.renderOrder-.06,(m,z)=>this.behind(m,z,lies.over));this.part(look,like,like.renderOrder-.04,(m,z)=>!this.behind(m,z,lies.over));}
    return look;
  }
  /** Of two see-through sheets in one tile (paint and wear) three draws the one whose middle is farther first, and which it is
   *  changes the picture where they cross. So paint has two stand-ins, one before the wear and one after it. */
  behind(m,z,other) {
    const children=this.homes.get(m.mesh.parent)?.all ?? m.mesh.parent.children;
    if (m.among!==children.length) {m.among=children.length;m.other=children.find(o=>o.material===other);}
    return m.other?z>this.depth(m.other.geometry.boundingSphere.center):false;
  }
  /** For sorting as three does, by depth after the divide: what is behind the eye (the middle of the tile it stands in) comes after all else. */
  depth(c) {const {normal:n,constant}=this.near;return -1/(n.x*c.x+n.y*c.y+n.z*c.z+constant+this.close);}
  part(look,like,order,takes=null) {
    const proxy=new THREE.Mesh(EMPTY,PLAIN),part={proxy,look,takes,seen:[],cast:[],blend:Boolean(like.material.transparent)};
    look.parts.push(part);
    Object.assign(proxy,{matrixAutoUpdate:false,castShadow:like.castShadow,receiveShadow:like.receiveShadow,renderOrder:order,raycast() {}});
    proxy.intersectsFrustum=frustum=>this.gather(part,frustum);
    // three sets all there is to set, and has nothing to draw.
    proxy.onAfterRender=(r,scene,camera,geometry,material)=>{this.draw(part,part.seen,camera,scene,geometry,material);};
    // The shadow maps are drawn between the picture's list and its drawing: the stand-in must still have its corners then, for three picks a
    // program by them, and without any it links another (no normals: other shadows, and up to a second of standing still).
    proxy.onAfterShadow=(r,o,camera,shadowCamera,geometry,material)=>{this.draw(part,part.cast,shadowCamera,null,geometry,material);};
    this.root.add(proxy);
  }
  /** Meshes that stand in the scene and that the card has not had. */
  get unsent() {
    let n=0;
    for (const {members,sent} of this.looks.values()) for (let i=0;i<members.length;i++) if (!sent[i]) {const {mesh}=members[i],up=mesh.parent;if (mesh.visible && up?.visible && up.parent?.visible) n++;}
    return n;
  }
  /** What of a look a walk of three's will draw. False where there is nothing. */
  gather(part,frustum) {
    const list=this.casting?part.cast:part.seen,{proxy,takes,blend}=part,{look}=part,{members,balls,lent,sent}=look,p=frustum.planes,{on,frame,flat,whole}=this;
    this.near=p[5];
    list.length=0;
    if (!on) {
      if (!look.free) {look.free=true;for (const m of members) m.mesh.layers.mask=1;}
      return false;
    }
    if (look.free) {look.free=false;for (const m of members) m.mesh.layers.mask=0;}
    let w=0,n=0,{keys,which}=this;
    for (let i=0;i<lent.length;i++) {const m=lent[i];if (m.alone===frame) lent[w++]=m;else m.mesh.layers.mask=0;}
    lent.length=w;
    for (let k=0;k<6;k++) {const {normal:n,constant}=p[k];flat[k*4]=n.x;flat[k*4+1]=n.y;flat[k*4+2]=n.z;flat[k*4+3]=constant;}
    for (let i=0;i<members.length;i++) {
      const o=i*4,x=balls[o],y=balls[o+1],cz=balls[o+2],edge=balls[o+3];
      let k=0;
      while (k<24 && !(flat[k]*x+flat[k+1]*y+flat[k+2]*cz+flat[k+3]<edge)) k+=4;
      if (k<24 && (sent[i] || members[i].mesh.frustumCulled && !whole)) continue; // what is not sent yet may be asked for out of view (world/reveal.js)
      const m=members[i],{mesh}=m;
      if (m.alone===frame) continue; // three has it this frame
      const up=mesh.parent;
      if (!mesh.visible || !up || !up.visible || !up.parent || !up.parent.visible) continue;
      const g=mesh.geometry,c=g.boundingSphere.center;
      // Once a render: the shadow passes and the picture draw the same buffers.
      if (m.looked!==frame && !this.clean(m,g)) {
        if (this.left<=0) {this.owed++;continue;}
        if (whole && mesh.frustumCulled) {mesh.frustumCulled=false;this.wide.push(mesh);} // three asks the same question of what it is lent
        if (this.share<Infinity) for (const a of [g.index,...Object.values(g.attributes)]) this.left-=a?.array?.byteLength ?? 0; // (an array that is gone was sent before)
        this.note(m,g);sent[i]=1;
        m.alone=frame;mesh.layers.mask=1;lent.push(m);
        const h=this.homes.get(up) ?? this.home(up);
        if (up.children===h.now && !h.now.includes(mesh)) h.now.push(mesh);
        if (this.casting) this.casters.add(mesh);
        this.stats.alone++;
        continue;
      }
      if (this.only) continue;
      if (m.looked!==frame) {m.looked=frame;if (++m.quiet===QUIET && !Array.isArray(mesh.material)) this.shelves.offer(m);}
      const z=this.depth(c);
      if (takes && !takes(m,z)) continue;
      // As three draws them: nearest first, so that what lies behind is not shaded; what is seen through, farthest first; and the
      // tiles' own ground, of which each has its material, tile by tile (two tiles meet at one depth along their edge).
      if (n===keys.length) {const more=new Float64Array(n*2);more.set(keys);keys=this.keys=more;const turns=new Int32Array(n*2);turns.set(which);which=this.which=turns;}
      keys[n]=blend?-z:m.own?m.material.id ?? m.material[0].id:z;which[n++]=i;
    }
    if (!n) return false;
    this.put(n);
    for (let i=0;i<n;i++) list[i]=members[which[i]];
    const [{mesh:first}]=list;
    proxy.geometry=list[0].dummy ??=dummyOf(first.geometry);
    proxy.material=Array.isArray(first.material)?first.material[0]:first.material;
    return true;
  }
  /** The first n of which, by their keys; those of one key as they came. In numbers alone: a look may have hundreds in view. */
  put(n) {
    const {keys,which}=this;
    for (let i=1;i<n;i++) {
      const key=keys[i];
      if (keys[i-1]<=key) continue;
      let lo=0,hi=i-1;
      while (lo<hi) {const mid=lo+hi>>1;if (keys[mid]>key) hi=mid;else lo=mid+1;}
      const w=which[i];
      if (i-lo>24) {keys.copyWithin(lo+1,lo,i);which.copyWithin(lo+1,lo,i);} else for (let k=i;k>lo;k--) {keys[k]=keys[k-1];which[k]=which[k-1];}
      keys[lo]=key;which[lo]=w;
    }
  }
  /** Is all a mesh holds on the card as it stands? */
  clean(m,g) {
    if (!m.sent || g!==m.geometry || m.mesh.material!==m.material) return false;
    return !m.own || this.picture(m.own.cover.value);
  }
  /** Asked of three once a frame: a tile's dozen grounds have one. */
  picture(texture) {
    if (texture.held===this.frame) return true;
    const p=this.renderer.properties.get(texture);
    if (p.__webglTexture===undefined || p.__version!==texture.version) return false;
    texture.held=this.frame;
    return true;
  }
  /** three draws it this frame and so sends it: from the next it is as it is now. */
  note(m,g) {
    this.shelves.drop(m);
    m.turn++;m.quiet=0;m.shut=false;
    m.sent=true;m.material=m.mesh.material;
    this.free(m);
    m.buffers=[g,g.index,...Object.values(g.attributes)];
    // One that another mesh holds too would tell only one of them: this one stays with three.
    for (const b of m.buffers) if (b.holder && b.holder!==m) m.sent=false;else b.holder=m;
    m.arrays.length=0;m.dummy=null;
  }
  free(m) {for (const b of m.buffers) if (b.holder===m) b.holder=null;m.buffers.length=0;}
  draw(part,list,camera,scene,geometry,material) {
    if (!list.length) return;
    const {gl,renderer,stats,open}=this,{proxy}=part,program=renderer.properties.get(material).currentProgram,render=renderer.info.render;
    const map=list[0].own && program?program.getUniforms().map:null,cover=map?.cover && map.coverBox?map:null,unit=cover?gl.TEXTURE0+cover.cover.cache[0]:0;
    // See-through sheets and the tiles' own grounds keep their turn (two may lie at one depth); the rest go shelf by shelf, the nearest one's first.
    const turns=part.blend || Boolean(list[0].own),at=cover?camera.matrixWorld.elements:null;
    stats.groups++;
    let bare=false;
    for (let i=0;i<list.length;i++) {
      const m=list[i],g=m.geometry,{arrays,shelf}=m;
      if (shelf && this.shelves.use) {
        if (turns && open.length && open[0]!==shelf) this.unload(open,cover,unit,program,at);
        if (!shelf.list.length) open.push(shelf);
        shelf.list.push(m);
        continue;
      }
      if (open.length && turns) {this.unload(open,cover,unit,program,at);bare=true;}
      if (cover && !beyond(m.own,at[12],at[14])) this.dress(cover,m.own,unit);
      let k=0;
      while (k<arrays.length && arrays[k]!==program) k+=2;
      if (k<arrays.length) {gl.bindVertexArray(arrays[k+1]);bare=true;}
      else {
        if (bare) {this.lean.away();bare=false;} // three believes its own are bound still
        // Met for the first time in this program: three makes its arrays, and draws nothing.
        const {count}=g.drawRange;
        g.drawRange.count=0;
        arrays.push(program,this.lean.direct(camera,scene,g,material,proxy,null));
        g.drawRange.count=count;
        stats.asked++;
      }
      const type=m.size===4?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT,{start,count}=g.drawRange,end=Math.min(start+count,g.index.count);
      const parts=Array.isArray(m.mesh.material)?g.groups:null;
      if (!parts) {
        if (end>start) {gl.drawElements(gl.TRIANGLES,end-start,type,start*m.size);render.calls++;render.triangles+=(end-start)/3;stats.drawn++;}
      } else for (let q=0;q<parts.length;q++) {
        const a=Math.max(start,parts[q].start),b=Math.min(end,parts[q].start+parts[q].count);
        if (b>a) {gl.drawElements(gl.TRIANGLES,b-a,type,a*m.size);render.calls++;render.triangles+=(b-a)/3;stats.drawn++;}
      }
    }
    if (open.length) this.unload(open,cover,unit,program,at);
    // As three left it; its own arrays are bound again before it draws (render/lean-draws.js).
    if (cover) this.dress(cover,list[0].own,unit);
    this.lean.away();
    list.length=0;
    if (scene) {proxy.geometry=EMPTY;proxy.material=PLAIN;}
  }
  /** Behind the loading screen, right after three has drawn one of a look (render/warm.js): the same from a shelf, where it will soon lie. */
  shelved(geometry,material) {
    const layout=this.on && this.shelves.on?layoutOf(geometry):null,program=layout && this.renderer.properties.get(material).currentProgram;
    if (!program) return;
    this.shelves.speck(layout,program);
    this.lean.away();
  }
  /** The same after a shadow pass, whose one material has a program for either way its casters are sided, and keeps the one chosen last, by
   *  whomever: every shelf must have been drawn with each of them. geometry: null where what cast it is not ours. */
  shelvedShade(geometry,material) {
    const layout=geometry && this.on && this.shelves.on?layoutOf(geometry):null,{properties,state}=this.renderer;
    let cast=this.shades.get(material);
    if (!cast && layout) this.shades.set(material,cast={layouts:new Set(),drawn:new Map()});
    if (!cast) return;
    if (layout) cast.layouts.add(layout);
    const {programs,currentProgram}=properties.get(material);
    let other=false;
    for (const program of programs?.values() ?? []) {
      let drawn=cast.drawn.get(program);
      if (!drawn) cast.drawn.set(program,drawn=new Set());
      if (drawn.size===cast.layouts.size) continue;
      const wants=Object.keys(program.getAttributes());
      for (const l of cast.layouts) {
        if (drawn.has(l)) continue;
        drawn.add(l);
        if (!wants.every(name=>l.parts.some(p=>p.name===name))) continue; // copies' own
        state.useProgram(program.program);
        this.shelves.speck(l,program);other=true;
      }
    }
    if (other) {state.useProgram(currentProgram.program);this.lean.away();}
  }
  /** What lies on the shelves met so far. Grounds with a cover each are drawn one by one; those too far off for it to be read go together, in their turn. */
  unload(open,cover,unit,program,at) {
    const {gl,stats,shelves}=this,{render}=this.renderer.info;
    for (const shelf of open) {
      const {list}=shelf;
      gl.bindVertexArray(shelves.arrays(shelf,program));
      for (let i=0;i<list.length;i++) {
        const m=list[i],{index,drawRange:{start,count}}=m.geometry,n=Math.min(start+count,index.count)-start;
        if (!(n>0)) continue;
        const near=cover && !beyond(m.own,at[12],at[14]);
        if (near) {render.calls+=shelves.draw(shelf);this.dress(cover,m.own,unit);}
        shelves.put(shelf,m.start+start,n);
        render.triangles+=n/3;stats.drawn++;
        if (near) render.calls+=shelves.draw(shelf);
      }
      render.calls+=shelves.draw(shelf);
      list.length=0;
    }
    open.length=0;
  }
  /** A ground's own cover, by three's own uniforms, so that it knows what they hold. */
  dress(map,own,unit) {
    const {gl,renderer}=this;
    map.coverBox.setValue(gl,own.coverBox.value);
    map.coverMarks?.setValue(gl,own.coverMarks?.value ?? 0);
    if (own.coverLush) map.coverLush?.setValue(gl,own.coverLush.value);
    renderer.state.bindTexture(gl.TEXTURE_2D_ARRAY,renderer.properties.get(own.cover.value).__webglTexture,unit);
  }
}
