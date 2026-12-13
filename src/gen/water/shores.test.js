import test from 'node:test';
import assert from 'node:assert/strict';
import {opens,surfOf} from './exposure.js';
import {readShores,shoreClass} from './shore.js';
import {farLevel,farWater} from './far.js';
import {waterField} from './field.js';
import {wetAt} from './around.js';
import {holdStill,stillLevel} from './still.js';
import {makeOf} from './walls.js';
import {CODE} from './kinds.js';
import {boundsOf} from '../recreation/geometry.js';

const sea=-30,land=12;
test('swell reaches a shore only over open, deep sea',()=>{
  assert.equal(opens([land,land,sea,sea,sea,sea,sea,sea,sea,sea,sea,sea]),true); // dunes first, then nothing
  assert.equal(opens([sea,sea,sea,sea,sea,sea,sea,land,sea,sea,sea,sea]),false); // an island
  assert.equal(opens([-2,-2,-2,-2,-3,-3,-3,-4,-4,-5,-5,-5]),false); // a wide shallow sound
  assert.equal(surfOf(0),0);
  assert.equal(surfOf(7),1);
});

const base={kind:'ocean',strip:{v:.05,l:140,warm:.1,bright:0,live:.05,rough:.05},sand:false,marsh:false,wall:false,houses:0,steep:false,h:.4,hard:0,surf:1,fetch:400,bare:8,tall:1};
test('one mapped sea, many shores',()=>{
  assert.equal(shoreClass(base),'beach');
  assert.equal(shoreClass({...base,surf:0,houses:3,fetch:60}),'wall'); // canal homes
  assert.equal(shoreClass({...base,surf:0,hard:.8}),'quay'); // a harbour
  assert.equal(shoreClass({...base,surf:0,strip:{...base.strip,live:.9,v:.8},bare:0,tall:.5}),'marsh');
  assert.equal(shoreClass({...base,kind:'river',strip:{...base.strip,live:.9,v:.8},bare:0}),'wild');
  assert.equal(shoreClass({...base,kind:'lake',bare:14,surf:0,strip:{...base.strip,l:135}}),'bare'); // a drawn-down reservoir
});

test('a quay is concrete; a wall keeps one make along a reach',()=>{
  assert.equal(makeOf('quay',CODE.bay,5,5),'concrete');
  assert.equal(makeOf('wall',CODE.canal,10,10),makeOf('wall',CODE.canal,80,60));
});

test('mapped water works keep their edge across tiles, including the closing side of a polygon',()=>{
  const bank=(padded,works)=>{
    const tile={padded,vectors:{sand:[],wetland:[],nearBuildings:[],works},rawHeight:()=>2};
    return readShores(tile,{distance:x=>x,kindAt:()=>'lake',level:()=>0});
  };
  const quay={kind:'quay',outer:[[1,-60],[14,-60],[14,60],[1,60]],box:[1,-60,14,60]};
  for (const z of [-80,-24]) {
    const shore=bank([-48,z,48,z+104],[quay]);
    assert.equal(shore.name(0,0),'quay');
    assert.equal(shore.sheer(0,0),1);
  }
  const wall=points=>bank([-48,-48,48,48],[{kind:'seawall',points}]);
  assert.equal(wall([[1,-40],[1,40]]).name(0,0),'wall');
  assert.equal(wall([[-30,0],[30,0]]).sheer(0,0),0);
  assert.equal(wall([[12,-40],[12,40]]).sheer(0,0),0);
});

const square=(x0,z0,x1,z1)=>({kind:'ocean',id:'s',outer:[[x0,z0],[x1,z0],[x1,z1],[x0,z1]],holes:[],box:[x0,z0,x1,z1]});
test('far water lies at one level with the ground let down beneath it, and land stays land',()=>{
  const height=x=>x<500?3:-4,out=farWater([square(500,-100,1200,1200)],[0,0,1024,1024],height,{lon:-75,step:4,tone:(p,x,z,o)=>{o[0]=.4;o[1]=.2;o[2]=0;}});
  for (let k=1;k<out.sheet.position.length;k+=3) assert.ok(Math.abs(out.sheet.position[k]-.05)<1e-6);
  assert.ok(out.sink(700,500,-4,15)<-5);
  assert.ok(out.sink(496,500,.02,15)>.05);
  assert.equal(out.sink(300,500,3,15),3);
  assert.ok(Math.max(...out.sheet.position.filter((v,i)=>i%3===0))>1024); // laps its neighbour
});
test('a river far off follows its fall',()=>{
  const cells=[];
  for (let x=0;x<1000;x+=16) cells.push([x,50,100-x*.01]);
  const level=farLevel(cells,'river',-90);
  assert.ok(level.at(50,50)-level.at(950,50)>6);
});

test('the colour of a river is smooth, the same from either side, and never teal',()=>{
  const wet=wetAt([{outer:[[-2000,0],[2000,0],[2000,300],[-2000,300]],holes:[],box:[-2000,0,2000,300]}]);
  // Two flights: blue-green and brown.
  const color=(x,z,o)=>{const c=x<0?[40,78,74]:[84,76,52];o[0]=c[0];o[1]=c[1];o[2]=c[2];return o;},a=waterField(color,wet),b=waterField(color,wet);
  b(900,150,'river');
  let last=null;
  for (let x=-600;x<=600;x+=16) {
    const p=a(x,150,'river',[0,0]).slice(),q=b(x,150,'river',[0,0]);
    assert.deepEqual(p,q.slice());
    assert.ok(p[0]>=1.4);
    if (last) assert.ok(Math.abs(p[0]-last[0])<.09,`step at ${x}`);
    last=p;
  }
});

test('a lake keeps one level where two surveys meet; what disagrees by far is left alone',()=>{
  assert.equal(stillLevel([10,10,10.1,10,10.05,10.1,10]),10);
  assert.equal(stillLevel([10,12,14,16,18,20,22]),null);
  const size=41,values=new Float32Array(size*size).map((v,i)=>i%size<20?100:100.4),ring=[[40,40],[280,40],[280,280],[40,280]];
  holdStill({values,size},[0,0],8,[{outer:ring,holes:[],box:boundsOf(ring),level:100.1}]);
  assert.ok(Math.abs(values[10*size+10]-100.1)<1e-4 && Math.abs(values[10*size+30]-100.1)<1e-4);
  const far=new Float32Array(size*size).fill(90);
  holdStill({values:far,size},[0,0],8,[{outer:ring,holes:[],box:boundsOf(ring),level:100.1}]);
  assert.equal(far[10*size+10],90);
});
