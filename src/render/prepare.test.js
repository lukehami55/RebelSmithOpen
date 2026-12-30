import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {prepare,prepared,prepareLoading,prepareState,prepareTick,prepareWith,framed,linkedOf,withoutUnlinked} from './prepare.js';

test('while loading, no more programs are linked at a time than asked for, each is questioned once it is linked, and all get made',()=>{
  const programs=[],scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(),made=new Set();
  const compile=root=>root.traverse(o=>{
    for (const m of [o.material].flat()) {
      if (made.has(m)) continue;
      made.add(m);
      programs.push({program:{},linked:false,asked:0,isReady() {return this.linked;},getUniforms() {assert.ok(this.linked);this.asked++;},getAttributes() {}});
    }
  });
  const renderer={info:{programs},getContext:()=>({}),getRenderTarget:()=>null,setRenderTarget() {},compile};
  const geometry=new THREE.BoxGeometry();
  for (let i=0;i<9;i++) scene.add(new THREE.Mesh(geometry,new THREE.MeshLambertMaterial()));
  // Two that look the same still each get a program of their own ready.
  assert.equal(prepareLoading(2,1e9,5000),0,'nothing to link before a world is known');
  prepareWith({renderer,compileOnly:compile},scene,camera);
  assert.equal(prepareLoading(2,1e9,5000),2);
  assert.equal(programs.length,2);
  assert.equal(prepareLoading(2,1e9,5010),2);
  assert.equal(programs.length,2,'the driver has not finished either');
  programs[0].linked=true;
  assert.equal(prepareLoading(2,1e9,5020),2);
  assert.equal(programs.length,3);
  assert.deepEqual(programs.map(p=>p.asked),[1,0,0]);
  for (let k=0;k<20;k++) {for (const p of programs) p.linked=true;prepareLoading(2,1e9,5030+k);}
  assert.equal(made.size,9);
  assert.equal(prepareLoading(2,1e9,5100),0);
  assert.ok(programs.every(p=>p.asked===1));
  // What comes later is found, and at the end everything that is left goes at once.
  for (let i=0;i<5;i++) scene.add(new THREE.Mesh(geometry,new THREE.MeshLambertMaterial()));
  assert.equal(prepareLoading(1e9,1e9,7000),5);
  for (const p of programs) p.linked=true;
  assert.equal(prepareLoading(1e9,1e9,7010),0);
  geometry.dispose();
});

test('the passes of the frame are linked first, no more at a time than asked for, and loading is not done before they are',()=>{
  const programs=[],asked=[],scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera();
  let left=5,drawn=0;
  const make=()=>programs.push({program:{},linked:false,isReady() {return this.linked;},getUniforms() {},getAttributes() {}});
  const renderer={info:{programs},getContext:()=>({}),getRenderTarget:()=>null,setRenderTarget() {},compile() {}};
  const view={renderer,compileOnly:root=>root.traverse(()=>{drawn++;}),passes(most) {asked.push(most);const n=Math.min(left,most);left-=n;for (let k=0;k<n;k++) make();return n;}};
  prepareWith(view,scene,camera);
  assert.equal(prepareLoading(2,1e9,90000),2);
  assert.equal(drawn,0);
  prepareLoading(2,1e9,90001);
  assert.deepEqual(asked,[2],'the driver is at work on two');
  let k=0;
  for (;k<20;k++) {for (const p of programs) p.linked=true;if (!prepareLoading(2,1e9,90002+k)) break;}
  assert.equal(left,0);assert.equal(programs.length,5);assert.ok(k<6);
  prepareLoading(2,1e9,90050);
  assert.equal(asked.at(-1)>0,true);
  assert.ok(asked.length<=5,'and never looked for again');
});

test('a program made with the page is asked its first question behind the loading screen too, once',()=>{
  const program=linked=>({program:{},linked,asked:0,isReady() {return this.linked;},getUniforms() {this.asked++;},getAttributes() {}}),programs=[program(false),program(true)];
  const renderer={info:{programs},getContext:()=>({}),getRenderTarget:()=>null,setRenderTarget() {},compile() {}};
  prepareWith({renderer,compileOnly() {}},new THREE.Scene(),new THREE.PerspectiveCamera());
  for (let k=0;k<4;k++) assert.ok(prepareLoading(3,1e9,95000+k)>0,'one is not linked yet');
  assert.deepEqual(programs.map(p=>p.asked),[0,1]);
  programs[0].linked=true;
  for (let k=0;k<4;k++) prepareLoading(3,1e9,95010+k);
  assert.deepEqual(programs.map(p=>p.asked),[1,1]);assert.equal(prepareLoading(3,1e9,95020),0);
});

test('what is about to be shown is ready when its programs are linked and answered and its materials have what they fetch',()=>{
  const programs=[],scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(),made=new Set();
  const compile=root=>root.traverse(o=>{
    if (made.has(o.material)) return;
    made.add(o.material);
    programs.push({program:{},linked:false,asked:0,isReady() {return this.linked;},getUniforms() {assert.ok(this.linked);this.asked++;},getAttributes() {}});
  });
  let idle=false,now=1e5;
  const gl={SIGNALED:1,SYNC_STATUS:2,SYNC_GPU_COMMANDS_COMPLETE:3,fenceSync:()=>({}),deleteSync() {},flush() {},getSyncParameter:()=>idle?1:0};
  const renderer={info:{programs},getContext:()=>gl,getRenderTarget:()=>null,setRenderTarget() {},compile};
  prepareWith({renderer,compileOnly:compile},scene,camera);
  const frame=()=>{prepareTick(now+=16);scene.onAfterRender();};
  const geometry=new THREE.BoxGeometry(),mesh=(material,packet={})=>{const m=new THREE.Mesh(geometry,material);m.userData.packet=packet;scene.add(m);return m;};
  const first=mesh(new THREE.MeshPhongMaterial({flatShading:true})),later=mesh(new THREE.MeshPhongMaterial({flatShading:true}));
  assert.equal(prepared([first]),false,'nobody has looked at it yet');
  prepare([first]);
  assert.equal(prepared([first]),false,'still in line');
  frame();
  assert.equal(programs.length,1);
  assert.equal(prepared([first]),false,'not linked');
  programs[0].linked=true;
  frame();
  assert.equal(programs[0].asked,0,'the card is busy');
  assert.equal(prepared([first]),false);
  idle=true;frame();
  assert.equal(programs[0].asked,1);
  assert.equal(prepared([first]),true);
  // The same look again has nothing to wait for, once it has been in line.
  prepare([later]);frame();
  assert.equal(prepared([first,later]),true);
  // Close detail that is not out yet keeps nobody waiting.
  assert.equal(prepared([first,mesh(new THREE.MeshToonMaterial(),{fade:[1,2]})]),true);
  // A card that is never idle is asked all the same after a second.
  idle=false;
  const other=mesh(new THREE.MeshStandardMaterial());
  prepare([other]);frame();programs[1].linked=true;frame();
  assert.equal(prepared([other]),false);
  now+=1100;frame();
  assert.equal(programs[1].asked,1);
  assert.equal(prepared([other]),true);
  // One that somebody else had made is asked as well, before its first draw.
  const elsewhere=new THREE.Mesh(geometry,new THREE.MeshNormalMaterial());
  compile(elsewhere);programs[2].linked=true;
  frame();idle=true;frame();
  assert.equal(programs[2].asked,1);
  // What a material fetches for itself is asked for with the first question.
  let asks=0;
  first.material.needs=r=>{assert.equal(r,renderer);return asks++>1;};
  assert.deepEqual([prepared([first]),prepared([first]),prepared([first])],[false,false,true]);
  geometry.dispose();
});

test('a program that takes the driver long is begun before all others and takes nobody\'s turn; it is waited for, and until it is there nothing is drawn with it',()=>{
  const programs=[],scene=new THREE.Scene(),made=new Set(),order=[];
  const compile=root=>root.traverse(o=>{
    if (made.has(o.material)) return;
    made.add(o.material);order.push(o.material.name);
    programs.push({program:{},name:o.material.name,linked:false,asked:0,isReady() {return this.linked;},getUniforms() {assert.ok(this.linked);this.asked++;},getAttributes() {}});
  });
  const renderer={info:{programs},getContext:()=>({deleteSync() {},getSyncParameter:()=>0,fenceSync:()=>null,flush() {}}),getRenderTarget:()=>null,setRenderTarget() {},compile},geometry=new THREE.BoxGeometry();
  const add=(name,long)=>{const m=new THREE.MeshLambertMaterial({name});if (long) m.userData.slowLink=true;const o=new THREE.Mesh(geometry,m);scene.add(o);return o;};
  const car=add('car',true);add('van',true);
  for (const n of ['a','b','c']) add(n);
  prepareWith({renderer,compileOnly:compile},scene,new THREE.PerspectiveCamera());
  assert.equal(prepareLoading(2,1e9,200000),4,'two long ones and two others');
  assert.deepEqual([order.slice(0,2).sort(),order.length],[['car','van'],4]);
  assert.equal(prepareState().lone,2);
  for (let k=0;k<4;k++) {for (const p of programs) p.linked=!/car|van/.test(p.name);prepareLoading(2,1e9,200001+k);}
  assert.equal(order.length,5);
  assert.equal(prepareLoading(2,1e9,200010),2,'only the long ones are left');
  let seen=null;
  assert.equal(withoutUnlinked(()=>{seen=scene.children.filter(o=>o.visible).length;return 7;}),7);
  assert.equal(seen,3);assert.ok(car.visible);
  for (const p of programs) p.linked=true;
  assert.equal(prepareLoading(2,1e9,200020),0);
  assert.equal(prepareState().lone,0);assert.ok(programs.every(p=>p.asked===1));
  withoutUnlinked(()=>{seen=scene.children.filter(o=>o.visible).length;});
  assert.equal(seen,5);
  // What was still in line when play began is not forgotten.
  const late=add('late',true);late.material.side=THREE.DoubleSide;
  prepare([late]);assert.equal(prepareState().waiting,1);
  prepareTick(200030);
  assert.ok(made.has(late.material));assert.equal(prepareState().waiting,0);
  geometry.dispose();
});

test('while others are still being linked it is told what can be drawn already: with its own programs linked, its shadow\'s too, and the frame\'s passes',()=>{
  const programs=[],scene=new THREE.Scene(),of=new Map(),make=name=>{const p={program:{},name,linked:false,isReady() {return this.linked;},getUniforms() {},getAttributes() {}};programs.push(p);return p;};
  const compile=root=>root.traverse(o=>{if (!of.has(o.material)) of.set(o.material,{currentProgram:make(o.material.name || 'shade')});});
  const renderer={info:{programs},properties:{get:m=>of.get(m) ?? {}},getContext:()=>({deleteSync() {},getSyncParameter:()=>0,fenceSync:()=>null,flush() {}}),getRenderTarget:()=>null,setRenderTarget() {},compile};
  let passes=1;
  const add=(name,cast=false)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshPhongMaterial({name}));o.castShadow=cast;scene.add(o);return o;};
  const plain=add('plain'),caster=add('caster',true),depth=caster.customDepthMaterial=new THREE.MeshDepthMaterial();
  prepareWith({renderer,compileOnly:compile,passes:()=>passes?(passes--,make('pass'),1):0},scene,new THREE.PerspectiveCamera());
  prepareLoading(9,1e9,300000);prepareLoading(9,1e9,300001);
  assert.ok(!framed() && !linkedOf(plain) && !linkedOf(caster));
  const link=name=>{for (const p of programs) if (p.name===name) p.linked=true;};
  link('pass');prepareLoading(9,1e9,300002);
  assert.ok(framed());
  link('plain');link('caster');
  assert.ok(linkedOf(plain));assert.ok(!linkedOf(caster),'its shadow is not linked');
  of.get(depth).currentProgram.linked=true;
  assert.ok(linkedOf(caster));
  // Made of something else: in line again, and not to be drawn before it has been seen to.
  caster.material=new THREE.MeshPhongMaterial({name:'new'});prepare([scene]);
  assert.ok(!linkedOf(caster) && linkedOf(plain));
  assert.ok(!linkedOf(new THREE.Mesh()));
});
