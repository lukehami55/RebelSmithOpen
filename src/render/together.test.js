import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {Together} from './together.js';

/** Enough of three's renderer to see what is asked of it: it makes vertex arrays, remembers which is bound, and logs draws. */
function stage() {
  const log=[],props=new Map(),program={getUniforms:()=>({map}),getAttributes:()=>({position:{location:0,type:35665}})};
  let bound='none',three='none',made=0,shelf=0;
  const map={coverBox:{setValue:(gl,v)=>log.push(['box',v])},cover:{cache:[3]}};
  const gl={TRIANGLES:4,INT:5124,UNSIGNED_INT:5125,UNSIGNED_SHORT:5123,VERTEX_ARRAY_BINDING:1,TEXTURE0:100,TEXTURE_2D_ARRAY:7,
    deleteVertexArray() {},createBuffer:()=>({}),deleteBuffer() {},bindBuffer() {},bufferData() {},bufferSubData() {},enableVertexAttribArray() {},vertexAttribPointer() {},createVertexArray:()=>`shelf ${++shelf}`,
    getExtension:()=>({multiDrawElementsWEBGL:(mode,counts,a,type,starts,b,n)=>log.push(['multi',bound,[...counts].slice(0,n),[...starts].slice(0,n)])}),
    bindVertexArray(v) {bound=v;},getParameter:()=>bound,drawElements:(mode,n,type,at)=>log.push(['draw',bound,n,at])};
  const properties={get(o) {if (!props.has(o)) props.set(o,{});return props.get(o);}};
  const renderer={getContext:()=>gl,properties,info:{render:{calls:0,triangles:0,frame:0},update() {}},shadowMap:{render(lights,scene) {
      walk(scene,o=>{const m=[o.material].flat()[0],g=o.geometry;log.push(['shadow']);o.onBeforeShadow(renderer,o,camera,camera,g,m,null);renderer.renderBufferDirect(camera,null,g,m,o,null);o.onAfterShadow(renderer,o,camera,camera,g,m,null);log.push(['lit']);},'castShadow');
    }},
    state:{bindTexture:(t,texture,unit)=>log.push(['cover',texture,unit])},
    renderBufferDirect(camera,scene,g,material) {
      properties.get(material).currentProgram=program;
      const p=properties.get(g);
      p.array??=`array ${++made}`;
      assert.equal(bound,three,'three finds its own arrays bound');
      bound=three=p.array;
      if (g.drawRange.count) log.push(['three',g.name]);
    }};
  const scene=new THREE.Scene(),root=new THREE.Group(),camera=new THREE.PerspectiveCamera(60,1,.1,1000);
  scene.add(root);
  const together=new Together({renderer,scene});
  renderer.lean.on=false; // here only its keeping of the arrays (lean-draws.test.js)
  camera.updateMatrixWorld();
  const frustum=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  function walk(o,visit,only=null) {
    if (!o.visible) return;
    if (o.isMesh && o.layers.mask && (!only || o[only]) && (!o.frustumCulled || o.intersectsFrustum(frustum))) visit(o);
    for (const c of o.children) walk(c,visit,only);
  }
  /** One frame as three goes about it: the picture is looked for, the shadow map is drawn, then the picture. */
  function render() {
    log.length=0;
    const list=[];
    renderer.info.render.frame++;
    scene.onBeforeRender(renderer,scene,camera);
    walk(scene,o=>list.push([o,o.geometry,[o.material].flat()[0]]));
    renderer.shadowMap.render([],scene,camera);
    list.sort((a,b)=>a[0].renderOrder-b[0].renderOrder);
    for (const [o,g,m] of list) if (o.layers.mask) {assert.ok(o.geometry.attributes.position,'three looks at the corners of what it draws when it picks a program');o.onBeforeRender(renderer,scene,camera,g,m,null);renderer.renderBufferDirect(camera,scene,g,m,o,null);o.onAfterRender(renderer,scene,camera,g,m,null);}
    scene.onAfterRender(renderer,scene,camera);
    return log.slice();
  }
  return {renderer,scene,root,together,render,properties,log,camera};
}
const material=()=>new THREE.MeshLambertMaterial();
function tile(s,name,z,m,{cast=false}={}) {
  const g=new THREE.BufferGeometry(),mesh=new THREE.Mesh(g,m),group=new THREE.Group();
  g.name=name;
  g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([0,0,z,1,0,z,0,1,z]),3));
  g.setIndex(new THREE.BufferAttribute(new Uint16Array([0,1,2]),1));
  g.computeBoundingSphere();
  mesh.castShadow=cast;
  group.add(mesh);s.root.add(group);
  assert.ok(s.together.join(mesh));
  return mesh;
}
const drawn=log=>log.filter(l=>l[0]==='draw').length,byThree=log=>log.filter(l=>l[0]==='three').map(l=>l[1]);

test('a buffer that two meshes hold keeps both with three, and one that went with its mesh can be held again',()=>{
  const s=stage(),m=material(),a=tile(s,'a',-10,m),b=tile(s,'b',-20,m);
  b.geometry.setAttribute('position',a.geometry.attributes.position);
  s.render();assert.deepEqual(byThree(s.render()),['b']);
  a.geometry.attributes.position.needsUpdate=true;
  assert.deepEqual(byThree(s.render()).sort(),['a','b']);
  a.parent.remove(a);a.geometry.dispose();
  s.render();assert.deepEqual(byThree(s.render()),[]);
  b.geometry.attributes.position.needsUpdate=true;
  assert.deepEqual(byThree(s.render()),['b']);
});

test('three draws a mesh once, to send it; from then on one stand-in draws all of a look, nearest first',()=>{
  const s=stage(),m=material(),far=tile(s,'far',-90,m),near=tile(s,'near',-10,m);
  assert.deepEqual(byThree(s.render()),['far','near']);
  let log=s.render();
  assert.deepEqual(byThree(log),[]);
  assert.equal(drawn(log),2);
  log=s.render();
  assert.deepEqual(log.map(l=>l[1]),[s.properties.get(near.geometry).array,s.properties.get(far.geometry).array]);
  assert.ok(!s.scene.children.includes(s.together.root),'nobody else meets the stand-ins');
});

test('what is hidden, out of the picture or has nothing to show is not drawn, and comes back',()=>{
  const s=stage(),m=material(),a=tile(s,'a',-10,m),b=tile(s,'b',-20,m),c=tile(s,'c',30,m);
  s.render();s.render();
  a.visible=false;b.parent.visible=false;
  assert.equal(drawn(s.render()),0);
  assert.equal(c.layers.mask,0,'behind the eye: neither sent nor drawn');
  a.visible=true;a.geometry.setDrawRange(0,0);b.parent.visible=true;
  assert.equal(drawn(s.render()),1);
  a.geometry.setDrawRange(0,Infinity);
  assert.equal(drawn(s.render()),2);
  a.parent.remove(a);
  assert.equal(drawn(s.render()),1);
});

test('casters go into the shadow map by themselves, and the picture still has all it found before them',()=>{
  const s=stage(),m=material();
  tile(s,'a',-10,m,{cast:true});tile(s,'b',-20,m,{cast:true});tile(s,'c',-15,m);
  let log=s.render();
  assert.deepEqual(byThree(log),['a','b','a','b','c']);
  log=s.render();
  const end=log.findIndex(l=>l[0]==='lit');
  assert.deepEqual([drawn(log.slice(0,end)),drawn(log.slice(end)),byThree(log).length],[2,3,0]);
});

test('an edit goes through three for a frame, and a mesh that is disposed of is forgotten',()=>{
  const s=stage(),m=material(),a=tile(s,'a',-10,m),b=tile(s,'b',-20,m);
  s.render();s.render();
  a.geometry.index.needsUpdate=true;
  let log=s.render();
  assert.deepEqual(byThree(log),['a']);assert.equal(drawn(log),1);
  log=s.render();
  assert.deepEqual(byThree(log),[]);assert.equal(drawn(log),2);
  b.geometry.setAttribute('position',b.geometry.attributes.position.clone());
  assert.deepEqual(byThree(s.render()),['b'],'another buffer, the same version');
  a.geometry.dispose();
  s.render();
  assert.equal(drawn(s.render()),1);
  assert.equal(s.together.members.size,1);
});

test('a tile ground is drawn under its own cover, and three finds its first one set again',()=>{
  const s=stage(),ground=name=>{
    const m=material(),texture={version:1};
    m.own={look:'ground.street',uniforms:{cover:{value:texture},coverBox:{value:`box ${name}`}}};
    s.properties.get(texture).__webglTexture=`cover ${name}`;s.properties.get(texture).__version=1;
    return m;
  };
  tile(s,'a',-10,ground('a'));tile(s,'b',-20,ground('b'));
  assert.equal(s.together.looks.size,1);
  s.render();s.render();
  const log=s.render();
  assert.equal(drawn(log),2);
  assert.deepEqual(log.filter(l=>l[0]==='cover'),[['cover','cover a',103],['cover','cover b',103],['cover','cover a',103]]);
  assert.deepEqual(log.filter(l=>l[0]==='box').map(l=>l[1]),['box a','box b','box a']);
});

test('grounds too far off to read their cover go in one draw, in their turn, and near ones each under its own',()=>{
  const s=stage(),ground=(name,z)=>{
    const m=material(),texture={version:1};
    m.own={look:'ground.drive',reach:50,uniforms:{cover:{value:texture},coverBox:{value:{x:0,y:z,z:1/10,w:1/10,name}}}};
    s.properties.get(texture).__webglTexture=`cover ${name}`;s.properties.get(texture).__version=1;
    return m;
  };
  for (const [name,z] of [['a',-20],['b',-100],['c',-200],['d',-30],['e',-300]]) tile(s,name,z,ground(name,z));
  s.together.shelves.least=0;
  for (let i=0;i<400;i++) s.render();
  const log=s.render(),covers=log.filter(l=>l[0]==='cover').map(l=>l[1]),draws=log.filter(l=>l[0]==='multi' || l[0]==='draw');
  assert.deepEqual(covers,['cover a','cover d','cover a'],'only the near ones; three finds its first again');
  assert.deepEqual(draws.map(l=>l[0]==='multi'?l[2].length:1),[1,2,1,1],'a, then b and c, d, e');
  s.camera.position.z=-95;s.camera.updateMatrixWorld();
  assert.ok(s.render().some(l=>l[0]==='cover' && l[1]==='cover b'),'who comes near one draws it under its own cover');
});

test('cells of a far patch: only the open ranges are drawn',()=>{
  const s=stage(),m=material(),a=tile(s,'a',-10,m);
  a.geometry.setIndex(new THREE.BufferAttribute(new Uint32Array(12),1));
  a.geometry.dispose();
  a.material=[m];a.geometry.addGroup(0,3,0);a.geometry.addGroup(6,6,0);
  s.together.join(a);
  s.render();s.render();
  assert.deepEqual(s.render().map(l=>l.slice(2)),[[3,0],[6,24]]);
});

test('switched off, three has every mesh again',()=>{
  const s=stage(),m=material();
  tile(s,'a',-10,m);tile(s,'b',-20,m);
  s.render();s.render();
  s.together.on=false;
  assert.deepEqual(byThree(s.render()),['a','b']);
  s.together.on=true;
  assert.equal(drawn(s.render()),2);
});

test('paint goes before or after the wear of its own tile, whichever lies farther, as three sorts them',()=>{
  const s=stage(),wear=material(),paint=material();
  for (const m of [wear,paint]) m.transparent=true;
  wear.lies={over:null};paint.lies={over:wear};
  const pair=(name,zPaint,zWear)=>{const p=tile(s,name+' paint',zPaint,paint),w=tile(s,name+' wear',zWear,wear);p.parent.add(w);};
  pair('a',-10,-12);pair('b',-22,-20);pair('c',-31,-30);
  s.render();s.render();
  const names=new Map([...s.together.members.keys()].map(g=>[s.properties.get(g).array,g.name]));
  assert.deepEqual(s.render().map(l=>names.get(l[1])),['c paint','b paint','c wear','b wear','a wear','a paint']);
});

test("a tile's grounds are drawn in the order the tiles have them, also where a tile lacks some",()=>{
  const s=stage(),ground=(kind,texture)=>{const m=material();m.own={look:'ground.'+kind,uniforms:{cover:{value:texture},coverBox:{value:0}}};return m;};
  let z=-10;
  const town=(name,kinds)=>{const texture={version:1};Object.assign(s.properties.get(texture),{__webglTexture:name,__version:1});for (const k of kinds) tile(s,k,z--,ground(k,texture));};
  town('a',['street','walk']);town('b',['lot','walk','curb']);town('c',['street','lot']);town('d',['curb','street']); // d has another order
  s.render();s.render();
  const names=new Map([...s.together.members.keys()].map(g=>[s.properties.get(g).array,g.name]));
  const seen=s.render().filter(l=>l[0]==='draw').map(l=>names.get(l[1]));
  assert.deepEqual([...new Set(seen)],['street','lot','walk','curb']);
  assert.equal(seen.length,9);
  assert.equal(seen.at(-1),'street','a tile of another order keeps its own');
});

test('what has stood still for a while is drawn from its shelf, in one call, and what changes leaves it',()=>{
  const s=stage(),m=material(),a=tile(s,'a',-10,m),b=tile(s,'b',-20,m),c=tile(s,'c',-30,m);
  s.together.shelves.least=1;
  for (let k=0;k<200;k++) s.render();
  assert.deepEqual(s.render(),[['multi','shelf 1',[3,3,3],[0,12,24]]]);
  b.visible=false;c.geometry.setDrawRange(0,0);
  assert.deepEqual(s.render(),[['draw','shelf 1',3,0]]);
  b.visible=true;c.geometry.setDrawRange(0,Infinity);
  b.geometry.index.needsUpdate=true;
  assert.deepEqual(byThree(s.render()),['b']);
  assert.deepEqual(s.render().map(l=>l[0]).sort(),['draw','multi']);
  a.parent.remove(a);a.geometry.dispose();
  assert.deepEqual(s.render().map(l=>l[0]),['draw','draw']);
});

test('three walks past the rest of a tile only, and each tile is whole again after the picture',()=>{
  const s=stage(),m=material(),a=tile(s,'a',-10,m),group=a.parent,ride=new THREE.Object3D();
  group.add(ride);
  let seen=null;
  s.scene.add(Object.defineProperty(new THREE.Object3D(),'visible',{get() {seen=[...group.children];return true;}}));
  s.render();
  assert.deepEqual(group.children,[a,ride]);
  s.render();
  assert.deepEqual(seen,[ride]);
  assert.deepEqual(group.children,[a,ride]);
  // What turns in a tile still turns.
  ride.position.x=4;
  s.scene.updateMatrixWorld();
  assert.equal(ride.matrixWorld.elements[12],4);
  // Swapped for another, as many as before.
  const other=new THREE.Object3D();
  group.remove(ride);group.add(other);
  s.render();
  assert.deepEqual(seen,[other]);
  // Changed: three has it again for one picture.
  a.geometry.index.needsUpdate=true;
  assert.deepEqual(byThree(s.render()),['a']);
  assert.deepEqual(group.children,[a,other]);
  assert.deepEqual(byThree(s.render()),[]);
  // Off: nothing is taken out.
  s.together.on=false;
  s.render();
  assert.deepEqual(seen,[a,other]);
  // Gone: the group is as any other.
  s.together.on=true;
  a.geometry.dispose();
  s.render();
  assert.deepEqual(seen,[a,other]);
  assert.equal(s.together.homes.size,0);
});

test('what has nothing in this picture is out of the list three draws, once the shadow maps have had it',()=>{
  const s=stage(),mesh=(name,o={})=>Object.assign(new THREE.Mesh(),{name},o),opaque=[mesh('a'),mesh('stand-in',{blank:()=>true}),mesh('pool',{blank:c=>c===s.camera}),mesh('b')].map(object=>({object}));
  s.renderer.renderLists={get:(scene,depth)=>{assert.ok(scene===s.scene && depth===0);return {opaque};}};
  s.renderer.shadowMap.render([],s.scene,s.camera);
  assert.deepEqual(opaque.map(i=>i.object.name),['a','b']);
});

test('behind the loading screen a picture sends its share and no more, what is out of view too, until nothing is owed',()=>{
  const s=stage(),m=material();
  for (let k=0;k<4;k++) tile(s,'t'+k,-10-k,m);
  tile(s,'behind',30,m); // behind the eye
  Object.assign(s.together,{share:1,whole:true}); // one mesh passes any share
  const met=[];
  for (let k=0;k<5;k++) {const l=byThree(s.render());assert.equal(l.length,1);met.push(...l);assert.equal(s.together.owed>0,k<4);}
  assert.deepEqual(met.sort(),['behind','t0','t1','t2','t3']);
  Object.assign(s.together,{share:Infinity,whole:false});
  const l=s.render();assert.equal(drawn(l),4);assert.equal(byThree(l).length,0);
});
test('only: what the card has already is not drawn in a picture nobody sees, and is there again after it',()=>{
  const s=stage(),m=material();tile(s,'a',-10,m);s.render();
  s.together.only=true;assert.equal(drawn(s.render()),0);
  s.together.only=false;assert.equal(drawn(s.render()),1);
});
test('an array that was let go once the card had it weighs nothing and stops no picture',()=>{
  const s=stage(),m=material(),mesh=tile(s,'a',-10,m),g=(mesh?.isMesh?mesh:s.scene.getObjectByName('a')).geometry;
  Object.values(g.attributes)[0].array=null;
  s.together.share=1;
  assert.deepEqual(byThree(s.render()),['a']);
});

test('while loading every kind of shelf is drawn with each program the one shadow material may have, whichever comes first',()=>{
  const {together,renderer}=stage(),shade=new THREE.MeshDepthMaterial(),drawn=[],used=[];
  const geometry=(...names)=>{const g=new THREE.BufferGeometry().setIndex([0,1,2]);for (const n of names) g.setAttribute(n,new THREE.BufferAttribute(new Float32Array(9),3));return g;};
  const program=(name,...wants)=>({name,program:name,getAttributes:()=>Object.fromEntries(wants.map(w=>[w,{location:0}]))}),front=program('front','position'),both=program('both','position'),copies=program('copies','position','instanceMatrix');
  renderer.state.useProgram=p=>used.push(p);
  together.shelves.speck=(l,p)=>drawn.push(p.name+l.parts.length);
  const p=renderer.properties.get(shade),wall=geometry('position','normal'),roof=geometry('position','normal','color');
  Object.assign(p,{programs:new Map([['a',front]]),currentProgram:front});
  together.shelvedShade(null,shade);assert.deepEqual(drawn,[],'nothing of ours yet');
  together.shelvedShade(wall,shade);together.shelvedShade(wall,shade);
  assert.deepEqual(drawn,['front2']);
  p.programs.set('c',copies);p.programs.set('b',both);p.currentProgram=copies;
  together.shelvedShade(null,shade);
  assert.deepEqual(drawn,['front2','both2']);assert.equal(used.at(-1),'copies','three goes on with its own');
  p.currentProgram=both;together.shelvedShade(roof,shade);
  assert.deepEqual(drawn,['front2','both2','front3','both3']);
  together.shelvedShade(roof,shade);together.shelvedShade(null,new THREE.MeshDepthMaterial());
  assert.equal(drawn.length,4);
});
