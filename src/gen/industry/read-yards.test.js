import test from 'node:test';
import assert from 'node:assert/strict';
import {readYards,yardFences} from './read-yards.js';
import {runFence} from '../recreation/fence.js';

const rect=(x0,z0,x1,z1,o)=>({outer:[[x0,z0],[x1,z0],[x1,z1],[x0,z1]],holes:[],box:[x0,z0,x1,z1],area:(x1-x0)*(z1-z0),...o});
function yard(things,{zone='industrial',green=0,gone=false}={}) {
  const bounds=[0,0,256,256],cols=352,rows=352,car=new Uint8Array(cols*rows),tall=new Uint8Array(cols*rows),bare=new Uint8Array(cols*rows).fill(3);
  for (const [x0,z0,x1,z1,high] of things) for (let z=z0;z<z1;z++) for (let x=x0;x<x1;x++) (high?tall:car)[(z+48)*cols+x+48]=2;
  return {bounds,origin:{world:[0,0]},rawHeight:()=>0,imagery:{ndvi:()=>green,color:(x,z)=>!gone && things.some(([a,b,c,d])=>x>=a && x<c && z>=b && z<d)?[60,58,50]:[150,150,148]},lidar:{stats:{density:3},vehicles:{bounds:[-48,-48,304,304],step:1,cols,rows,car,tall,bare}},
    vectors:{zones:[rect(0,0,256,256,{kind:zone})],sites:[],nearBuildings:[rect(60,60,110,90,{id:'hall',kind:'warehouse'})],parking:[rect(120,60,150,90,{})],roads:[],rails:[],water:[],pitches:[],places:[]}};
}
test('goods beside a hall become stacks of their size, a container a container',()=>{
  const out=readYards(yard([[62,100,70,106,true],[75,100,81,102,true],[85,100,86,101,false]]));
  assert.ok(out.some(p=>p.key==='container' && Math.abs(p.x-78)<.6 && p.l===6.06),JSON.stringify(out.map(p=>[p.key,p.x,p.l])));
  assert.ok(out.filter(p=>p.key!=='container').every(p=>p.x>61 && p.x<71 && p.z>99 && p.z<107));
  assert.ok(out.length>1);
});
test('no goods on a mapped lot, on grass, in a shopping street, or where a car stands',()=>{
  assert.deepEqual(readYards(yard([[125,65,133,70,false]])),[]);
  assert.deepEqual(readYards(yard([[62,100,70,106,true]],{green:.4})),[]);
  const shops=yard([[62,130,70,136,true]],{zone:'retail'});assert.deepEqual(readYards(shops),[]);
  assert.deepEqual(readYards(yard([[62,100,67,102,false]])),[]);
  // Cars side by side on a lot nobody mapped, and goods the photograph no longer has.
  assert.deepEqual(readYards(yard([[62,100,82,105,false]])),[]);
  assert.deepEqual(readYards(yard([[62,100,70,106,true]],{gone:true})),[]);
});
test('a yard of many goods is fenced, open to its hall',()=>{
  const t=yard([[62,100,72,106,true],[80,100,90,106,true],[95,100,105,106,true]]),[f,...more]=yardFences(t,readYards(t),runFence);
  assert.equal(more.length,0);
  assert.ok(f.spans.length>20 && f.spans.every(({a})=>!(a[0]>60 && a[0]<110 && a[1]>60 && a[1]<90)));
});
