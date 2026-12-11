import test from 'node:test';
import assert from 'node:assert/strict';
import {driveImage,fitRows,rowRead} from './row-fit.js';
import {curvedStretches} from './arcs.js';
import {edgeRows,wallRows} from './edges.js';
import {paintLot} from './paint.js';

const frame=t=>({x:t,z:0,ux:1,uz:0,nx:0,nz:1}),base={L:128,ndvi:-.12};
const sample=(value,plant=()=>false)=>({
  blocks:new Map([['0,0',{key:'test'}]]),
  color(x,z,out=[0,0,0]) {out.fill(value(x,z));return out;},
  ndvi:(x,z)=>plant(x,z) ? .45 : base.ndvi,
});
const dist=(x,p)=>Math.abs(x-p*Math.round(x/p));
const fit=im=>fitRows(rowRead(frame,0,54,im,base),frame);

test('drive caches distinguish repeat surveys from the same imagery server',()=>{
  const im=sample(()=>110),key=()=>driveImage([40,50,90,100],im).signature;
  const block=im.blocks.get('0,0');
  Object.assign(block,{source:'naip',survey:'summer',stamp:'one'});
  const first=key();
  block.stamp='two';
  assert.notEqual(key(),first);
});

test('a blank apron or a single shadow does not establish a row',()=>{
  assert.deepEqual(fit(sample(()=>128)),[]);
  assert.deepEqual(fit(sample((x,z)=>Math.abs(z)<2 && x<8?60:128)),[]);
});

test('paint and parked cars recover both hands of an angled row and its phase',()=>{
  for (const angle of [0,-30,30,45]) {
    const a=angle*Math.PI/180,pitch=2.76/Math.cos(a);
    const im=sample((x,z)=>{
      if (Math.abs(z)>2.5) return 128;
      const d=dist(x-z*Math.tan(a)-1.3,pitch);
      if (d<.31*pitch) return 60;
      return d>pitch/2-.23?158:128;
    });
    const [r]=fit(im);
    assert.equal(r.angle,angle);
    assert.ok(r.stalls.length>9);
    for (const p of r.stalls) {
      assert.ok(dist(p.x-1.3,pitch)<.28);
      assert.ok(Math.abs(p.pitch-pitch)<.05);
      assert.ok(Math.abs(Math.hypot(p.fx,p.fz)-1)<1e-6);
      assert.ok(p.depth<=6.1);
    }
  }
});

test('a planted separator breaks two otherwise continuous runs',()=>{
  const im=sample((x,z)=>Math.abs(z)<2.5 && dist(x,2.76)<.91?215:128,x=>x>23 && x<29);
  const rows=fit(im);
  assert.equal(rows.length,2);
  assert.ok(rows[0].stalls.at(-1).x<23 && rows[1].stalls[0].x>29);
});

test('curvature requires a sustained turn, not a corner or a reversing wiggle',()=>{
  assert.equal(curvedStretches([[0,0],[20,0],[40,8]]).length,1);
  assert.deepEqual(curvedStretches([[0,0],[20,0],[20,25]]),[]);
  assert.deepEqual(curvedStretches([[0,0],[20,0],[40,1],[60,0]]),[]);
});

test('same drive, same photo blocks, same stalls across a tile boundary',()=>{
  const im=sample((x,z)=>Math.abs(z-106.5)<2.4 && dist(x,2.76)<.9?80:128);
  const road={id:'seam',box:[210,100,310,100],points:[[210,100],[310,100]],cls:'service'};
  const left=edgeRows([road],[0,0,256,256],()=>false,im);
  assert.ok(left.some(f=>f.rows.some(r=>r.stalls.length>20)));
  assert.deepEqual(left,edgeRows([road],[256,0,512,256],()=>false,im));
  assert.equal(driveImage(road.box,im).color(520,110),null);
  assert.equal(driveImage([480,90,520,110],im),null);
  assert.deepEqual(edgeRows([road],road.box,()=>false,null),[]);
  assert.deepEqual(wallRows([],[],road.box,()=>false,null),[]);
});

test('an occupied band against a wall needs a parallel service drive',()=>{
  const im=sample((x,z)=>Math.abs(z-104)<2.4 && dist(x,2.76)<.9?65:128);
  const b={id:3,box:[80,65,160,100],outer:[[80,65],[160,65],[160,100],[80,100]]};
  const road={id:'wall',box:[80,110,160,110],points:[[80,110],[160,110]],cls:'service'};
  assert.deepEqual(wallRows([b],[],b.box,()=>false,im),[]);
  const rows=wallRows([b],[road],b.box,()=>false,im);
  assert.ok(rows.length);
  assert.ok(rows[0].rows[0].stalls.every(p=>p.fz<-.99));
});

test('parallel bays get transverse end bars',()=>{
  const marks=[];
  paintLot({polygon:(o,x,z,ring)=>marks.push(ring)},[{kind:'parallel',x:0,z:0,fx:1,fz:0,pitch:2.3,depth:6}]);
  assert.equal(marks.length,2);
  assert.ok(marks.every(q=>Math.abs(q[0][0]-q[1][0])<.11));
});
