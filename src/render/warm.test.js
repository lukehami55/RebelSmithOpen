import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createWeights,drawOnce,layoutOf,speck} from './warm.js';
import {neverWet,otherwise} from './add-light.js';
import {env} from './environment.js';
import {Many,createLedger,createRuns} from '../game/character/many.js';

test('what is drawn as many runs in one call is stood in for by the same kind, not by a plain mesh',()=>{
  const g=new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(new Float32Array(9),3)).setIndex([0,1,2]),material=new THREE.MeshBasicMaterial();
  const ledger=createLedger([4]),scene=new THREE.Scene();
  scene.add(new Many(g,material,createRuns(ledger,ledger.first[0],4)),new THREE.Mesh(g,material));
  let kinds;
  drawOnce(scene,()=>{kinds=scene.children.at(-1).children.map(m=>[Boolean(m.isBatchedMesh),m._multiDrawCount]);});
  assert.deepEqual(kinds,[[true,1],[false,undefined]]);
  assert.equal(scene.children.length,2);
});

test('a few kinds at a time: each once, alone with the lights, and the scene is as it was after each',()=>{
  const g=new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(new Float32Array(9),3)).setIndex([0,1,2]),scene=new THREE.Scene(),town=new THREE.Group(),car=new THREE.Group(),off=new THREE.Group();
  const mats=Array.from({length:7},()=>new THREE.MeshBasicMaterial());
  for (const m of [...mats,...mats]) town.add(new THREE.Mesh(g,m));
  car.add(new THREE.Group().add(new THREE.SpotLight()));off.visible=false;
  scene.add(town,car,off);
  const met=new Set(),drawn=[],sizes=[];
  for (let n;n=drawOnce(scene,()=>{assert.deepEqual([town.visible,car.visible],[false,true]);drawn.push(...scene.children.at(-1).children.map(m=>m.material));},met,3);) sizes.push(n);
  assert.deepEqual(sizes,[3,3,1]);
  assert.deepEqual(new Set(drawn),new Set(mats));assert.equal(drawn.length,7);
  assert.deepEqual([town.visible,car.visible,off.visible,scene.children.length],[true,true,false,3]);
  // Two materials of one program are one kind, unless they are set differently; without a program each is its own.
  const [a,b,c]=[0,1,2].map(()=>new THREE.MeshBasicMaterial()),few=new THREE.Scene();c.side=THREE.DoubleSide;
  few.add(...[a,b,c].map(m=>new THREE.Mesh(g,m)));
  assert.equal(drawOnce(few,()=>{},new Set(),9,()=>({id:7})),2);assert.equal(drawOnce(few,()=>{},new Set(),9,()=>undefined),3);
  // One that comes later is found; one that fails leaves nothing hidden.
  town.add(new THREE.Mesh(g,new THREE.MeshBasicMaterial()));
  assert.throws(()=>drawOnce(scene,()=>{throw new Error('lost');},met,3));
  assert.equal(town.visible,true);
});

test('a driver makes a program ready for each way the numbers lie, the blending of either weather, and the shelf a still mesh goes to',()=>{
  const form=(type,more=[])=>[{name:'position',size:3,normalized:false,type:Float32Array},{name:'normal',size:3,normalized:type!==Float32Array,type},...more],bytes=form(Int8Array),floats=form(Float32Array),odd=form(Int8Array,[{name:'aTag',size:1,normalized:false,type:Float32Array}]);
  const scene=new THREE.Scene(),wall=new THREE.MeshBasicMaterial(),leaf=neverWet(new THREE.MeshBasicMaterial({alphaToCoverage:true})),program={id:3,isReady:()=>true,getAttributes:()=>({position:{},normal:{}})};
  const still=new THREE.Mesh(speck(bytes),wall),shelved=[],together={members:new Map([[still.geometry,{}]]),shelved:(g,m)=>shelved.push([g,m]),shelvedShade:(g,m)=>g && shelved.push([g,m])};
  scene.add(still,new THREE.Mesh(speck(floats),wall),new THREE.Mesh(speck(floats),wall),new THREE.Mesh(speck(floats),leaf));
  assert.notEqual(layoutOf(speck(bytes)),layoutOf(speck(floats)));
  assert.equal(layoutOf(speck(odd),program.getAttributes()),layoutOf(speck(bytes),program.getAttributes()),'what the program does not read makes no difference');
  const met=new Set(),drawn=[],was=env.uWet.value;
  const all=()=>{drawn.length=0;while (drawOnce(scene,()=>{for (const m of scene.children.at(-1).children) {drawn.push([m.material,m.material.blending]);m.onAfterShadow(null,m,null,null,m.geometry,'shade');m.onAfterRender(null,scene,null,m.geometry,m.material);}},met,2,m=>m===leaf?null:program,together)) ;return drawn.length;};
  try {
    env.uWet.value=0;
    assert.equal(all(),3);assert.deepEqual(shelved,[[still.geometry,'shade'],[still.geometry,wall]]);
    assert.equal(all(),0);
    assert.equal(otherwise(all),1);assert.deepEqual(drawn,[[leaf,THREE.CustomBlending]]);assert.equal(leaf.blending,THREE.NormalBlending);
    assert.equal(otherwise(all),0);
    env.uWet.value=1;
    assert.equal(all(),0,'the rain finds nothing new');
    assert.throws(()=>otherwise(()=>{throw new Error('lost');}));assert.equal(leaf.blending,THREE.CustomBlending);
  } finally {env.uWet.value=was;}
});

test('what waits for a program the driver is still linking is passed over and met later; drawn all the same where all goes at once',()=>{
  const scene=new THREE.Scene(),[wall,car]=[0,1].map(()=>new THREE.MeshBasicMaterial()),g=new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(new Float32Array(9),3));
  let linked=false;
  const programs=new Map([[wall,{id:1,isReady:()=>true,getAttributes:()=>({})}],[car,{id:2,isReady:()=>linked,getAttributes:()=>({})}]]),programOf=m=>programs.get(m);let met=new Set();
  scene.add(new THREE.Mesh(g,wall),new THREE.Mesh(g,car));
  const drawn=most=>{let list=[];drawOnce(scene,()=>{list=scene.children.at(-1).children.map(m=>m.material);},met,most,programOf);return list;};
  assert.deepEqual(drawn(9),[wall]);assert.deepEqual(drawn(9),[]);
  linked=true;
  assert.deepEqual(drawn(9),[car]);assert.deepEqual(drawn(9),[]);
  linked=false;met=new Set();
  assert.equal(drawn(Infinity).length,2);
});

test('what may not be drawn yet is passed over, and what was met is known again until it is made of something else',()=>{
  const scene=new THREE.Scene(),g=new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(new Float32Array(9),3)),[a,b]=[0,1].map(()=>new THREE.MeshBasicMaterial()),met=new Set();
  const [one,two]=[a,b].map(m=>new THREE.Mesh(g,m));scene.add(one,two);
  let asked=0;const may=new Set([one]),ready=o=>{asked++;return may.has(o);};
  const drawn=()=>{let list=[];drawOnce(scene,()=>{list=scene.children.at(-1).children.map(m=>m.material);},met,9,null,null,ready);return list;};
  assert.deepEqual(drawn(),[a]);assert.deepEqual(drawn(),[]);assert.equal(asked,3,'the one that was met is not looked at again');
  may.add(two);
  assert.deepEqual(drawn(),[b]);
  one.material=new THREE.MeshBasicMaterial();
  assert.deepEqual(drawn(),[one.material]);
});

test('a turn holds as much as it is told to by how long the programs are: a long one goes alone, one that was drawn before counts for less',()=>{
  const scene=new THREE.Scene(),g=new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(new Float32Array(9),3)),met=new Set();
  const lengths={a:1e5,b:1e5,car:1.6e5,c:.5e5},programs=new Map(),programOf=m=>programs.get(m);
  const add=(name,slow=false)=>{const m=new THREE.MeshBasicMaterial({name});if (slow) m.userData.slowLink=true;programs.set(m,{id:name,name,isReady:()=>true,getAttributes:()=>({position:0})});scene.add(new THREE.Mesh(g,m));return m;};
  const a=add('a');add('b');add('car',true);add('c');
  const weigh=createWeights(programOf,p=>lengths[p.name]),turn=most=>{let l=[];drawOnce(scene,()=>{l=scene.children.at(-1).children.map(m=>m.material.name);},met,most,programOf,null,null,weigh);return l;};
  assert.deepEqual(turn(2.3),['a','b']);
  assert.deepEqual(turn(2.3),['car']);assert.ok(weigh.last<2,'it goes alone, but what the turn cost is laid to its length');
  assert.deepEqual(turn(2.3),['c']);
  assert.deepEqual(turn(2.3),[]);
  const floats=n=>({attributes:{position:new THREE.BufferAttribute(new Float32Array(3*n),3)}}),bytes={attributes:{position:new THREE.BufferAttribute(new Uint8Array(3),3)}};
  weigh({material:a,geometry:floats(1)},true);
  assert.ok(weigh({material:a,geometry:floats(2)})<.2,'the same program over the same kind of numbers is made already');
  assert.ok(weigh({material:a,geometry:bytes})>1,'over others it is another pipeline');
  assert.ok(weigh({material:a,geometry:floats(1)},false,true)>2,'and the still town is drawn from a shelf as well');
  a.transparent=true;assert.ok(weigh({material:a,geometry:floats(1)})>1,'and so is another way of blending');a.transparent=false;
  assert.ok(weigh({material:a,geometry:{attributes:{position:{array:{byteLength:8e6}}}}})>4,'a large shape is weighed too');
});
