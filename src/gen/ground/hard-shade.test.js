import test from 'node:test';
import assert from 'node:assert/strict';
import {groundGlow} from '../../data/lidar/glow.js';
import {crownsBeside,dropShaded,laserTurf,shaded} from './hard-shade.js';

/** Points two to a metre over 80 m: x<20 a street, the rest lawn; every other flight line sees all of it half as strong. */
function survey({street=100,lawn=300,crowned=()=>false,roofed=()=>false}={}) {
  const p={n:0,x:[],z:[],hag:[],nr:[],it:[],line:[]};
  for (let z=.25;z<80;z+=.5) for (let x=.25;x<80;x+=.5) {
    const line=(z*2|0)%2,s=(x<20?street:lawn)*(line?.5:1);
    p.x.push(x);p.z.push(z);p.hag.push(roofed(x,z)?4:0);p.nr.push(crowned(x,z)?3:1);p.it.push(crowned(x,z)?s*.2:s);p.line.push(line);p.n++;
  }
  return p;
}
const box=[0,0,80,80],cells={cols:40,rows:40,bounds:box},street=o=>o%40<10,lawn=o=>o%40>=30;

test('two flight lines are set to one scale, and what came through a crown is not counted',()=>{
  const g=groundGlow(survey({crowned:x=>x>50 && x<54}),box,()=>false);
  assert.equal(g.cols,40);
  assert.ok(Math.abs(g.mean[5*40+5]-100)<=1 && Math.abs(g.mean[5*40+20]-300)<=1);
  assert.equal(g.seen[5*40+26],0);
  assert.equal(groundGlow({n:0},box,()=>false),null);
});
test('ground nobody mapped is set between the streets and the lawn of the same tile',()=>{
  const at=laserTurf(groundGlow(survey(),box,()=>false),cells,street,lawn);
  assert.ok(Math.abs(at(20,10)-1)<.05);assert.ok(Math.abs(at(4,10))<.05);
});
test('where the survey does not tell street from lawn it says nothing',()=>{
  // Concrete streets: as strong as the lawn, whose own cells differ more than that.
  const g=groundGlow(survey({street:290}),box,()=>false);
  for (let o=0;o<1600;o++) if (lawn(o)) g.mean[o]+=o%7*20-60;
  assert.ok(Number.isNaN(laserTurf(g,cells,street,lawn)(20,10)));
  assert.ok(Number.isNaN(laserTurf(null,cells,street,lawn)(20,10)));
  assert.ok(Number.isNaN(laserTurf(groundGlow(survey(),box,()=>false),cells,()=>false,lawn)(20,10)));
});
test('what is as strong as turf and no brighter is lawn; brick and concrete are brighter',()=>{
  const cell={lawn:.9,street:.7,crown:true,loose:false};
  assert.equal(shaded({...cell,turf:1}),1);assert.equal(shaded({...cell,turf:.3}),0);assert.equal(shaded({...cell,turf:1,lawn:1.4}),0);assert.equal(shaded({...cell,turf:1,town:.5}),0);
  // Without the laser: dark beside a tall crown, or stone and earth there.
  assert.equal(shaded({...cell,turf:NaN,street:.6}),1);assert.equal(shaded({...cell,turf:NaN,street:.6,crown:false}),0);
  assert.ok(shaded({...cell,turf:NaN,street:.9,loose:true})>.5);
});
test('a stretch is lawn or paving as a whole, and never where the country round it is bare',()=>{
  const cell=o=>o,yard=o=>o%40>=12 && o%40<20 && o>=400 && o<1000;
  const run=(turf,veg,trees=()=>false)=>{const kept=new Uint8Array(1600),read={known:()=>true,at:(i,f)=>f.fill(0),veg:o=>yard(o)?.1:trees(o)?.8:veg,lawn:()=>.9,street:o=>yard(o)?.7:1};for (let o=0;o<1600;o++) kept[o]=yard(o)?1:0;
    dropShaded(kept,cells,{read,cell,open:()=>true,sure:()=>false,crown:Object.assign((c,r)=>yard(r*40+c),{under:(c,r)=>trees(r*40+c)}),turf});return kept.reduce((a,b)=>a+b,0);};
  assert.equal(run(()=>1,.8),0);
  // Desert: nothing green about it but its trees. A drive with grassy edges stays whole.
  assert.equal(run(()=>1,0),120);assert.equal(run(()=>1,0,o=>o%40<9),120);assert.equal(run(c=>c<14?1:.2,.8),120);
});
test('a crown shades what lies north of it, not what lies south',()=>{
  const at=crownsBeside(cells,null,[{x:40,z:40,radius:4}]);
  assert.ok(at(20,14));assert.ok(!at(20,30));assert.ok(!at(2,14));
  const n=80,high=new Uint8Array(n*n);
  for (let z=36;z<44;z++) for (let x=36;x<44;x++) high[z*n+x]=1;
  const seen=crownsBeside(cells,{bounds:box,cols:n,rows:n,high});
  assert.ok(seen(20,14));assert.ok(!seen(20,30));
  assert.ok(!crownsBeside(cells,null)(20,20));
});
