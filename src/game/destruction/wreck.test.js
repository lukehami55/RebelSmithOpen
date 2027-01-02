import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {buildMound} from './walls.js';
import {PLAIN,createWreck} from './wreck.js';
import {layoutOf} from '../../render/warm.js';
import {formOf} from '../../world/destruction.js';
import {fold,tuck} from '../../core/fold.js';
import {createHeap} from './heap.js';
import {members,panels} from './panels.js';
import {STUFF,loosePiece} from './stuff.js';
import {rng} from '../../core/rng.js';

const sheet=(w,h,x=0)=>({material:'bldgWall',stride:3,layout:[{name:'position',size:3,type:Float32Array}],count:6,data:new Float32Array([x,0,0,x+w,0,0,x+w,h,0,x,0,0,x+w,h,0,x,h,0])});
const area=c=>c.tris.reduce((s,[,[a,b,d]])=>{const u=[b[0]-a[0],b[1]-a[1]],v=[d[0]-a[0],d[1]-a[1]];return s+Math.abs(u[0]*v[1]-u[1]*v[0])/2;},0);

test('a wall breaks into panels that make up the wall again, none of them a needle',()=>{
  const list=panels([sheet(9,5)],{cell:1.5,seed:3}),total=list.reduce((s,c)=>s+area(c),0);
  assert.ok(Math.abs(total-45)<.05,'area kept: '+total);
  assert.ok(list.length>=12 && list.length<=40,'panels: '+list.length);
  for (const c of list) assert.ok(c.half[0]<1.9,'no panel longer than its cell: '+c.half[0]);
  const thin=list.filter(c=>c.half[1]/c.half[0]<.12).length;
  assert.ok(thin<=list.length*.12,'slivers: '+thin);
});
test('a twelve metre trim board is cut across, never left as one swinging rod',()=>{
  for (const c of panels([sheet(12,.15)],{cell:1.4,seed:1})) assert.ok(c.half[0]<1.6,String(c.half[0]));
  for (const c of members([sheet(12,.15)],{longest:2.4})) assert.ok(c.half[0]<1.9,String(c.half[0]));
});
test('debris heaps up to its angle of repose and no steeper, and keeps its volume',()=>{
  const h=createHeap();
  for (let k=0;k<200;k++) h.add(0,0,.1);
  let volume=0,steep=0;
  for (let i=-40;i<40;i++) for (let j=-40;j<40;j++) {
    const x=(i+.5)*h.cell,z=(j+.5)*h.cell,d=h.depth(x,z);
    volume+=d*h.cell*h.cell;
    steep=Math.max(steep,(d-h.depth(x+h.cell,z))/h.cell);
  }
  assert.ok(Math.abs(volume-20)<.6,'volume '+volume);
  assert.ok(steep<1.1 && h.depth(0,0)>1,'slope '+steep+' top '+h.depth(0,0));
  const [x]=h.roll(.3,0,()=>0);
  assert.ok(Math.abs(x)>=.3,'what lands on the slope does not climb');
});
test('every material has loose stuff with thickness and a sensible spread of sizes',()=>{
  for (const m of Object.keys(STUFF)) {
    const random=rng(7),list=Array.from({length:200},()=>loosePiece(m,random,{wall:[.5,.4,.3],roof:[.2,.2,.2]}));
    assert.ok(list.every(p=>p.half.every(v=>v>0) && p.half[0]<1.4 && p.boxes.length && p.boxes.every(b=>b.every((v,i)=>i===6?v.length===3:Number.isFinite(v)))),m);
    const small=list.filter(p=>p.half[0]<.3).length;
    assert.ok(small>30 && small<198,m+' small '+small);
  }
});

test('overlapping falls keep distinct poses and shadows until baked, even beyond one whole page',()=>{
  const wreck=createWreck(new THREE.Scene(),{heap:createHeap()}),base=new THREE.MeshStandardMaterial();
  const piece={material:'wall',stride:6,layout:['position','normal'].map(name=>({name,size:3,type:Float32Array}))};
  const triangle=[[0,3,0,0,1,0],[1,3,0,0,1,0],[0,3,1,0,1,0]];
  const panel={c:[0,3,0],half:[.5,.5,.05],axes:[[1,0,0],[0,0,1],[0,1,0]],tris:[[piece,triangle]]};
  const add=(n,x)=>wreck.add(Array(n).fill(panel),{materialFor:()=>base,ground:()=>0,random:rng(7),
    move:()=>({x,z:0,start:0,vy:0,spin:0,bulk:0})});
  const map=m=>{
    const shader={uniforms:{},vertexShader:'',fragmentShader:''};
    m.onBeforeCompile(shader);
    return shader.uniforms.uPieces.value;
  };
  const a=add(8192,8),b=add(17000,19),c=add(1,27);
  assert.deepEqual([a.count,b.count,c.count],[8192,17000,1]);
  const texture=h=>map(h.meshes[0].material),overflow=texture(b);
  assert.notEqual(texture(a),overflow);
  assert.equal(texture(c),overflow);
  let disposed=0;
  overflow.addEventListener('dispose',()=>disposed++);
  for (const [h,x] of [[a,8],[b,19],[c,27]]) {
    assert.equal(map(h.meshes[0].customDepthMaterial),texture(h));
    assert.equal(texture(h).image.data[h.at*24+4],x);
    assert.equal(h.meshes[0].geometry.attributes.aPiece.array.at(-1),h.at+h.count-1);
  }
  c.remove();c.remove();
  assert.equal(disposed,0);
  for (let i=0;i<200 && !b.baked;i++) wreck.update(3);
  assert.equal(disposed,1);
  for (const [h,x] of [[a,8],[b,19]]) {
    assert.ok(h.baked);
    assert.equal(h.meshes[0].geometry.attributes.position.getX(0),x);
  }
  wreck.reset();
  assert.equal(add(1,4).at,0);
  wreck.dispose();base.dispose();
});

test('only immutable ruins release their arrays on upload, retaining bounds and draw counts',()=>{
  const wreck=createWreck(new THREE.Scene(),{heap:createHeap()}),ruin=new THREE.MeshStandardMaterial();
  const hit=x=>wreck.add([],{extra:3,where:()=>[x,4,0],ground:()=>0,random:rng(31),ruin,
    move:()=>({x,z:0,start:0,vy:0,spin:0})});
  const attrs=g=>[...Object.values(g.attributes),g.index].filter(Boolean);
  const a=hit(4),mesh=a.meshes[0];
  for (const v of attrs(mesh.geometry)) {
    v.onUploadCallback();
    assert.ok(v.array,'the bake needs the moving vertices');
  }
  for (let i=0;i<100 && !a.baked;i++) wreck.update(1);
  assert.ok(a.baked);
  const g=mesh.geometry;
  assert.ok(g.index.count>0);
  for (const v of attrs(g)) {
    const count=v.count;
    assert.ok(v.array && count>0);
    v.onUploadCallback();
    assert.equal(v.array,null);
    assert.equal(v.count,count);
  }
  assert.ok(g.boundingSphere.radius>0 && !g.boundingBox.isEmpty());
  const b=hit(5);
  for (let i=0;i<100 && !b.baked;i++) wreck.update(1);
  assert.ok(b.baked);
  assert.equal(mesh.geometry,g);
  wreck.reset();
  assert.equal(wreck.vertices,0);
  wreck.dispose();ruin.dispose();
});

test('rising mounds keep their geometry bounds after the first shadow or colour upload',()=>{
  const {mesh}=buildMound({ring:[[0,0],[4,0],[4,3],[0,3]],base:0,depth:()=>1,ground:()=>0,top:1},new THREE.MeshStandardMaterial());
  const g=mesh.geometry;
  for (const a of Object.values(g.attributes)) {
    assert.ok(a.array);
    a.onUploadCallback();
    assert.equal(a.array,null);
  }
  assert.ok(g.attributes.position.count && g.boundingSphere.radius>0 && !g.boundingBox.isEmpty());
  mesh.material.dispose();g.dispose();
});
test('what a wall was built on stays behind it and under its slope while it stands: nothing shows through a ridge, a corner or its top',()=>{
  const gable={material:'bldgWall',stride:3,layout:[{name:'position',size:3,type:Float32Array}],count:9,data:new Float32Array([0,0,0,8,0,0,8,3,0, 0,0,0,8,3,0,0,3,0, 0,3,0,8,3,0,4,8,0])};
  for (const kind of ['wood','brick','concrete','metal','glass']) {
    const wreck=createWreck(new THREE.Scene(),{heap:createHeap()}),base=new THREE.MeshStandardMaterial(),ruin=new THREE.MeshStandardMaterial(),random=rng(9),h=wreck.add(panels([gable],{cell:1.5,seed:4}),{materialFor:()=>base,ruin,ground:()=>0,random,core:wreck.core[kind],move:c=>({x:c.c[0],z:c.c[2],start:9,vy:0,spin:0})});
    const p=h.meshes.find(m=>m.name==='fallen stuff').geometry.attributes.position;
    let out=0;
    for (let i=0;i<p.count;i++) {const x=p.getX(i),y=p.getY(i),top=y>3?3+5*(1-Math.abs(x-4)/4):8;out=Math.max(out,-x,x-8,-y,y-top,p.getZ(i));}
    assert.ok(out<.035,kind+' reaches out by '+out);
  }
});
test('a roof with an underside of its own has no rafters standing out of either face',()=>{
  const slab=[[0,0],[8,0],[8,6],[0,0],[8,6],[0,6]],data=[];
  for (const [x,z] of [...slab].reverse()) data.push(x,5,z);
  for (const [x,z] of slab) data.push(x,4.9,z);
  const wreck=createWreck(new THREE.Scene(),{heap:createHeap()}),base=new THREE.MeshStandardMaterial(),ruin=new THREE.MeshStandardMaterial();
  const h=wreck.add(panels([{material:'bldgRoof',stride:3,layout:[{name:'position',size:3,type:Float32Array}],count:12,data:new Float32Array(data)}],{cell:1.5,seed:4}),{materialFor:()=>base,ruin,ground:()=>0,random:rng(9),core:wreck.core.wood,move:c=>({x:c.c[0],z:c.c[2],start:9,vy:0,spin:0})});
  const p=h.meshes.find(m=>m.name==='fallen stuff').geometry.attributes.position;
  let top=-9,low=9;
  for (let i=0;i<p.count;i++) {top=Math.max(top,p.getY(i));low=Math.min(low,p.getY(i));}
  assert.ok(top<5.001 && low>4.899,`from ${low} to ${top}`);
});
test('rafters follow the pitch of their own roof, whatever it is',()=>{
  for (const deg of [14,26,34,45,56]) {
    const k=Math.tan(deg*Math.PI/180),data=[];
    for (const [x,z] of [[0,6],[8,6],[8,0],[0,6],[8,0],[0,0]]) data.push(x,z*k,z);
    const wreck=createWreck(new THREE.Scene(),{heap:createHeap()}),base=new THREE.MeshStandardMaterial(),ruin=new THREE.MeshStandardMaterial();
    const h=wreck.add(panels([{material:'bldgRoof',stride:3,layout:[{name:'position',size:3,type:Float32Array}],count:6,data:new Float32Array(data)}],{cell:1.5,seed:4}),{materialFor:()=>base,ruin,ground:()=>0,random:rng(9),core:wreck.core.wood,move:c=>({x:c.c[0],z:c.c[2],start:9,vy:0,spin:0})});
    const p=h.meshes.find(m=>m.name==='fallen stuff').geometry.attributes.position;
    let over=-9,under=9;
    for (let i=0;i<p.count;i++) {const d=(p.getY(i)-p.getZ(i)*k)*Math.cos(Math.atan(k));over=Math.max(over,d);under=Math.min(under,d);}
    assert.ok(over<.002 && under<-.15 && under>-.25,`${deg} degrees: from ${under} to ${over}`);
  }
});

test('the stand-ins drawn before play have the numbers the fallen pieces will have, also of close detail still folded',()=>{
  const wreck=createWreck(new THREE.Scene(),{heap:createHeap()}),base=new THREE.MeshStandardMaterial(),ruin=new THREE.MeshStandardMaterial();ruin.userData.inner=true;
  const quads=600,n=quads*4,packet={material:'bldgTrim',position:new Float32Array(n*3),normal:new Int8Array(n*3).fill(9),color:new Uint8Array(n*4),colorSize:4,extra:{aFinish:{array:new Float32Array(n*2),itemSize:2,normalized:false}},index:new Uint32Array(quads*6)};
  for (let q=0;q<quads;q++) {for (let k=0;k<4;k++) packet.position.set([q%5+(k===1||k===2),k>>1,0],(q*4+k)*3);packet.index.set([0,1,2,0,2,3].map(k=>k+q*4),q*6);}
  const form=formOf(packet),f=fold(packet);
  assert.ok(f);tuck(packet,f);
  assert.deepEqual(formOf(packet),form);assert.deepEqual(formOf({position:new Float32Array(0)}).map(a=>a.name),['position']);
  const tri=[0,1,2].map(k=>[k===1?1:0,3,k===2?1:0,0,127,0,9,9,9,255,0,0]),piece={material:'bldgWall',stride:12,layout:form};
  const h=wreck.add([{c:[0,3,0],half:[.5,.5,.05],axes:[[1,0,0],[0,0,1],[0,1,0]],tris:[[piece,tri]]}],{materialFor:()=>base,ruin,ground:()=>0,random:rng(7),extra:3,where:()=>[0,3,0],stuff:'wood',move:c=>({x:c.c[0],z:c.c[2],start:0,vy:0,spin:0})});
  const kind=m=>[m.material.customProgramCacheKey(),m.customDepthMaterial?.customProgramCacheKey(),layoutOf(m.geometry)].join(),made=new Set(wreck.warmers([[base,form],ruin]).map(kind));
  assert.equal(h.meshes.length,2);
  for (const m of h.meshes) assert.ok(made.has(kind(m)),kind(m));
  for (let i=0;i<4000 && !h.baked;i++) wreck.update(.05);
  assert.ok(h.baked);
  for (const m of h.meshes) {assert.ok(made.has(kind(m)),kind(m));assert.ok(!m.geometry.attributes.aPiece);}
  assert.equal(PLAIN.length,3);
});
test('a piece whose own look is not linked yet is drawn plain in its place, its own is asked for at once, and it is not laid down for good before that',()=>{
  const linked=new Set(),asked=[],scene=new THREE.Scene(),base=new THREE.MeshStandardMaterial({color:0x808080}),ruin=new THREE.MeshStandardMaterial({vertexColors:true}),
    wreck=createWreck(scene,{heap:createHeap(),isReady:m=>linked.has(m),ask:some=>asked.push(...some)});
  const wall={material:'bldgWall',stride:6,layout:[{name:'position',size:3,type:Float32Array},{name:'normal',size:3,normalized:true,type:Int8Array}],count:6,data:new Float32Array([0,0,0,0,0,127, 4,0,0,0,0,127, 4,3,0,0,0,127, 0,0,0,0,0,127, 4,3,0,0,0,127, 0,3,0,0,0,127])};
  const blow=()=>wreck.add(panels([wall],{cell:1.5,seed:4}),{materialFor:()=>base,ruin,ground:()=>0,random:rng(3),extra:2,where:()=>[2,1,0],move:c=>({x:c.c[0],z:c.c[2]+1,start:0,vy:0,spin:0})});
  const h=blow(),own=h.meshes.find(m=>m.userData.base===base),shown=()=>wreck.group.children.filter(m=>m.visible),plain=()=>shown().find(m=>/plain/.test(m.name));
  assert.ok(!own.visible && plain());
  assert.deepEqual(asked,[own],'the stuff of ruins is always linked');
  const g=plain().geometry;
  assert.equal(g.attributes.position,own.geometry.attributes.position);assert.equal(g.attributes.aPiece,own.geometry.attributes.aPiece);
  assert.deepEqual([g.attributes.color.itemSize,g.attributes.color.normalized,g.attributes.color.count],[3,true,own.geometry.attributes.position.count]);
  assert.ok(g.attributes.color.array.every(v=>v>20 && v<120));
  assert.equal(plain().customDepthMaterial,own.customDepthMaterial);
  for (let i=0;i<100;i++) wreck.update(1);
  assert.ok(!h.baked && plain(),'it waits');
  linked.add(own);wreck.update(.1);
  assert.ok(own.visible && !plain());
  for (let i=0;i<100 && !h.baked;i++) wreck.update(1);
  assert.ok(h.baked);
  // One that goes before its look has come leaves nothing behind.
  const k=blow();assert.ok(plain());k.remove();assert.ok(!plain());
  wreck.dispose();base.dispose();ruin.dispose();
});
