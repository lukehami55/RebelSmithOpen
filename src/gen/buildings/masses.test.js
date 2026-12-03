import test from 'node:test';
import assert from 'node:assert/strict';
import {cutMasses,massParts} from './masses.js';
import {area,inside} from './poly.js';

const frame={cx:0,cz:0,angle:0,local:(x,z)=>[x,z],world:(u,v)=>[u,v]};
const hall=height=>{
  const cols=40,rows=20,step=3,y=new Float32Array(cols*rows);
  for (let j=0;j<rows;j++) for (let i=0;i<cols;i++) y[j*cols+i]=height((i+.5)*step,(j+.5)*step);
  return {x0:0,z0:0,step,cols,rows,y};
};
const ring=[[0,0],[120,0],[120,60],[0,60]],reg={ring,local:ring,box:[0,0,120,60],frame},b={outer:ring,holes:[],area:7200,box:[0,0,120,60]};

test('a tower on a low block becomes two masses that fill the outline',()=>{
  const m=massParts(b,reg,{ground:100,cells:hall((x,z)=>x<40 && z<36?130:107)},inside);
  assert.ok(m && m.solids.length===2);
  assert.ok(Math.abs(m.solids.reduce((t,s)=>t+Math.abs(area(s.ring)),0)-7200)<60);
  const tall=m.solids.find(s=>s.y1>20);
  assert.ok(Math.abs(tall.area-40*36)<220,`${tall.area}`);
  assert.ok(Math.abs(tall.y1-30.55)<.6);
});
test('one level is left to the plain kits, and unseen roofs are not guessed at',()=>{
  assert.equal(massParts(b,reg,{ground:100,cells:hall(()=>108)},inside),null);
  assert.equal(massParts(b,reg,{ground:100,cells:hall((x)=>x>30?NaN:108)},inside),null);
});
test('cuts prefer the walls of the outline',()=>{
  const list=[];
  for (let u=1;u<60;u+=2) for (let v=1;v<40;v+=2) list.push({u,v,y:u<30?12:5});
  const cuts=cutMasses(list,[0,0,60,40],2,{u:[30.4],v:[]});
  assert.ok(cuts.some(c=>Math.abs(c.rect[2]-30.4)<.1));
});
