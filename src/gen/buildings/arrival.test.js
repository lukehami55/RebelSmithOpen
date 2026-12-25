import test from 'node:test';
import assert from 'node:assert/strict';
import {arrival,arrivalOf} from './arrival.js';
import {frame} from './poly.js';
import {Sink} from './mesh.js';

const ring=[[-30,-20],[30,-20],[30,20],[-30,20]],make=(kind,tag,area)=>({id:'a',kind,seed:3,owned:true,b:{id:'a',kind:tag,area,box:[-30,-20,30,20]},f:{area},lots:[0,.5,0,0],front:1,reg:{ring,local:ring,frame:frame(0,0,0),box:[-30,-20,30,20]},finish:{colour:[.4,.3,.25]}});
const tile=(at,other=[])=>({height:()=>0,surfaceAt:at,vectors:{buildings:other}});
const drive=(x,z)=>Math.abs(x)<30 && Math.abs(z)<20?'building':z>20?'driveway':'road';

test('a hotel gets its covered drive where cars can pull up, never over a road, near and far alike',()=>{
  const p=make('hotel','hotel',2400),a=arrivalOf(p,tile(drive));
  assert.ok(a && a.e.nz>.9,'on the side of the drive');
  assert.equal(arrivalOf(p,tile(()=>'road')),null);
  assert.equal(arrivalOf(make('hotel','hotel',600),tile(drive)),null);
  const near=new Sink(),far=new Sink();arrival(near,p,tile(drive));arrival(far,p,tile(drive),true);
  const reach=sink=>Math.max(...sink.output().meshes.map(m=>m.bounds[5]));
  assert.ok(Math.abs(reach(near)-reach(far))<.6);
});

test('a hospital has one emergency entrance, on its largest building',()=>{
  const p=make('civic','hospital',6000);
  assert.equal(arrivalOf(p,tile(drive)).kind,'ward');
  assert.equal(arrivalOf(p,tile(drive,[{id:'b',kind:'hospital',area:9000,box:[80,0,160,60]}])),null);
  assert.equal(arrivalOf(make('civic','school',6000),tile(drive)),null);
});
