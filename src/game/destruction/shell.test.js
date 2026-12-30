// A damaged building stays in the picture until its pieces take its place: its patches are read first and taken away after.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createShells} from './shell.js';
import {blocks,index,makeCells,solidsOf} from './cells.js';
import {rimsOf,sheet} from './interior.js';
import {rng} from '../../core/rng.js';

test('what is left of a building can be lifted while it still stands, and goes only when told',()=>{
  const extras=new Map(),shells=createShells({solids:{addExtra:(key,body)=>extras.set(key,body),removeExtra:key=>extras.delete(key)}}),group=new THREE.Group(),tile={key:'0,0',group},source=new THREE.Mesh(new THREE.BufferGeometry(),new THREE.MeshBasicMaterial());
  source.userData.packet={material:'bldgWall'};group.add(source);
  const piece={material:'bldgWall',stride:3,layout:[{name:'position',size:3,type:Float32Array}],count:6,data:new Float32Array([0,0,0,2,0,0,2,2,0,0,0,0,2,2,0,0,2,0])};
  const p=shells.patchFor(tile,'b:1',source,piece);
  p.append(piece);
  const shown=()=>{let n=0;group.traverse(o=>{if (/^patch/.test(o.name)) n+=o.geometry.drawRange.count/3;});return n;};
  assert.equal(shown(),2);
  const left=shells.left(tile,'b:1');
  assert.equal(left[0].count,6);
  assert.equal(shown(),2,'lifting it takes nothing away');
  shells.hush(tile,'b:1',true);
  assert.equal(p.body.count,0,'the ground is read through it');
  shells.hush(tile,'b:1',false);
  assert.ok(p.body.count>0 && shown()===2,'and it is solid again');
  shells.drop(tile,'b:1');
  assert.equal(shown(),0);
  assert.equal(shells.left(tile,'b:1').length,0);
});

test('when two bays beside each other are gone nothing of the edge between them is left',()=>{
  const shells=createShells({solids:{addExtra() {}}}),group=new THREE.Group(),tile={key:'0,0',group},random=rng(4);
  const ring=[[0,0],[36,0],[36,20],[0,20]],S=makeCells({ring,base:0,roof:40,floors:11,material:'concrete',bodies:[{ring,y0:-1,y1:40}],seed:9});
  const inside=sheet(),tone=[.5,.5,.5];
  for (const z of [.3,19.7]) inside.quad([0,0,z],[36,0,z],[36,40,z],[0,40,z],tone);
  for (let k=1;k<11;k++) inside.quad([0,k*S.h,0],[0,k*S.h,20],[36,k*S.h,20],[36,k*S.h,0],tone,0,.3);
  const patch=shells.patchFor(tile,'b:1',null,inside.piece(),{name:'ruin',material:new THREE.MeshBasicMaterial()});
  patch.append(inside.piece());
  const go=(i0,i1,k0,k1)=>{
    const cells=[];for (let k=k0;k<=k1;k++) for (let j=0;j<S.nv;j++) for (let i=i0;i<=i1;i++) cells.push(index(S,i,j,k));
    const cut=shells.cut(tile,'b:1',blocks(S,cells).flatMap(q=>solidsOf(S,q)));
    cut.apply();
    const rims=rimsOf(cut.rims,'concrete',random).piece();
    assert.ok(i0!==1 || rims.count>0,'there are broken edges');
    patch.append(rims);
  };
  go(1,1,2,10);go(0,0,5,10);go(0,0,2,4);go(2,2,2,10);
  const left=shells.left(tile,'b:1'),far=[];
  for (const p of left) for (let v=0;v<p.count;v++) {const x=p.data[v*p.stride],y=p.data[v*p.stride+1];if (y>2*S.h+1.2 && x<3*S.du-1.6) far.push([x,y]);}
  assert.equal(far.length,0,JSON.stringify(far.slice(0,3)));
});

test('blocks of bays that go in one blow have no broken edge between them',()=>{
  const shells=createShells({solids:{addExtra() {}}}),group=new THREE.Group(),tile={key:'0,0',group};
  const ring=[[0,0],[36,0],[36,20],[0,20]],S=makeCells({ring,base:0,roof:40,floors:11,material:'concrete',bodies:[{ring,y0:-1,y1:40}],seed:9}),inside=sheet();
  inside.quad([0,0,.3],[36,0,.3],[36,40,.3],[0,40,.3],[.5,.5,.5]);
  const patch=shells.patchFor(tile,'b:1',null,inside.piece(),{name:'ruin',material:new THREE.MeshBasicMaterial()});
  patch.append(inside.piece());
  const cells=[];for (let k=2;k<=8;k++) for (let j=0;j<S.nv;j++) for (let i=1;i<=3;i++) if (i!==2 || k>3) cells.push(index(S,i,j,k));
  const list=blocks(S,cells),cut=shells.cut(tile,'b:1',list.flatMap(q=>solidsOf(S,q,{ragged:false})));
  assert.ok(list.length>1 && cut.rims.length>3);
  for (const x of [2*S.du,3*S.du]) for (const e of cut.rims) assert.ok(!(Math.abs(e[0]-x)<.8 && Math.abs(e[3]-x)<.8 && Math.min(e[1],e[4])>4*S.h+.3 && Math.max(e[1],e[4])<9*S.h-.5),'an edge up the middle of the breach');
});
