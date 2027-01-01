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
test('a narrow raised middle of a public hall is a part of its own',()=>{
  const cells=()=>hall((x,z)=>x>55 && x<64?118:110),parts=massParts(b,reg,{ground:100,tree:.5,cells:cells()},inside,0,true);
  assert.equal(massParts(b,reg,{ground:100,tree:.5,cells:cells()},inside),null);
  const top=parts.solids.filter(s=>s.y1>17);
  assert.ok(top.length===1 && top[0].area>350 && top[0].area<800,JSON.stringify(parts.solids.map(s=>[s.y1,s.area])));
});
test('a hall that is its own mirror image in outline and survey is cut so, one with a single high wing is not',()=>{
  // The survey of the right wing ends a cell early on a third of its depth.
  const even=massParts(b,reg,{ground:100,cells:hall((x,z)=>x<32 || x>(z<24?90:87)?118+(x<32?.4:0):108)},inside,0,true).solids;
  const span=s=>[Math.min(...s.ring.map(p=>p[0])),Math.max(...s.ring.map(p=>p[0]))];
  assert.equal(even.length,3);
  for (const s of even) {
    const [x0,x1]=span(s);
    assert.ok(even.some(q=>{const [a,b]=span(q);return Math.abs(a-(120-x1))<.15 && Math.abs(b-(120-x0))<.15 && Math.abs(q.y1-s.y1)<.01;}),`${x0} ${x1} ${s.y1}`);
  }
  const one=massParts(b,reg,{ground:100,cells:hall(x=>x<30?118:108)},inside,0,true).solids;
  assert.equal(one.length,2);
  assert.ok(one.find(s=>s.y1>17).area<2100);
});
test('a tower in the front wall of a hall stands, one a cell wide or in the middle of the roof is no tower',()=>{
  const cut=tall=>massParts(b,reg,{ground:100,tree:.1,cells:hall((x,z)=>tall(x,z)?124:112)},inside,0,true);
  const parts=cut((x,z)=>x>54 && x<63 && z>51).solids.filter(s=>s.y1>20);
  assert.ok(parts.length===1 && parts[0].area>40 && parts[0].area<110,JSON.stringify(parts.map(s=>s.area)));
  assert.equal(cut((x,z)=>x>57 && x<60 && z>51),null);
  assert.equal(cut((x,z)=>x>54 && x<63 && z>30 && z<39),null);
});
test('trees that hang over the wall of a hall are no tower, a level top beside trees is one',()=>{
  const cut=high=>massParts(b,reg,{ground:100,tree:.2,cells:hall((x,z)=>x>54 && x<66 && z>51?high(Math.floor(x/3)+Math.floor(z/3)):112)},inside,0,true);
  const top=m=>m?Math.max(...m.solids.map(s=>s.y1)):0;
  assert.ok(top(cut(()=>124))>24);
  // Heights from 5 to 16 m over the roof, no two cells alike.
  for (const by of [[117,121,125,128],[118,122,126,119]]) assert.ok(top(cut(k=>by[k%4]))<16,`${top(cut(k=>by[k%4]))}`);
});
