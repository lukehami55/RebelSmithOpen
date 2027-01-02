import test from 'node:test';
import assert from 'node:assert/strict';
import {driveImage,fitRows,rowRead} from './row-fit.js';
import {curvedStretches} from './arcs.js';
import {edgeRows,wallRows} from './edges.js';
import {lotsAbout} from './whole.js';
import {paintLot} from './paint.js';
import {backFittedRows} from './backing.js';
import {fitCaps} from './lay-grid.js';
import {collide,corners} from './stalls.js';
import {areaOf,intersect,rectRegion} from '../clip.js';

const none=()=>lotsAbout({},[0,0,0,0],0);
const frame=t=>({x:t,z:0,ux:1,uz:0,nx:0,nz:1}),base={L:128,ndvi:-.12};

test('a row cap closes only the unoccupied half of a double row',()=>{
  const bed={x:0,z:0,fx:0,fz:1,width:2.6,depth:11,ring:[[-1.3,-5.5],[1.3,-5.5],[1.3,5.5],[-1.3,5.5]]};
  assert.deepEqual(fitCaps([bed],()=>true),[bed]);
  assert.deepEqual(fitCaps([bed],()=>false),[]);
  for (const side of [-1,1]) {
    const bay=corners({x:0,z:side*2.75,fx:0,fz:1,ux:1,uz:0,pitch:2.7,depth:5.5});
    const kept=fitCaps([bed],ring=>!collide(ring,bay));
    assert.equal(kept.length,1);
    assert.equal(kept[0].z,-side*2.75);
    assert.ok(!collide(kept[0].ring,bay));
  }
});
const sample=(value,plant=()=>false)=>({
  blocks:new Map([['0,0',{key:'test'}]]),
  color(x,z,out=[0,0,0]) {out.fill(value(x,z));return out;},
  ndvi:(x,z)=>plant(x,z) ? .45 : base.ndvi,
});
const dist=(x,p)=>Math.abs(x-p*Math.round(x/p));
const fit=im=>fitRows(rowRead(frame,0,54,im,base),frame);

test('shade-obscured row gets pavement up to its heads without covering a path or closing the planting gap',()=>{
  // Independently simplified boundaries miss by 18 mm.
  const aisle=rectRegion([0,0,24,6]),ground=rectRegion([0,6.018,24,15]),walk=rectRegion([0,11,24,13]);
  const row=x=>({aisle:'curve',stalls:[0,1,2].map(k=>({x:x+2.8*k,z:9,fx:0,fz:1,ux:1,uz:0,depth:5.6,pitch:2.8}))});
  const regions={ground,lots:aisle,pavement:aisle,curbed:aisle,walk,trail:[],footprints:[]};
  backFittedRows(regions,{plan:{rows:[row(2),row(16)]}});
  for (const surface of [regions.pavement,regions.curbed,regions.lots]) {
    assert.equal(surface.length,1,'no internal curb across the mouths');
    assert.equal(areaOf(intersect(surface,rectRegion([1,7,8,10]))),21);
    assert.equal(areaOf(intersect(surface,rectRegion([10,7,14,10]))),0);
    assert.equal(areaOf(intersect(surface,walk)),0);
  }
});

test('the radial bank closes a shallow sawtooth only over continuous existing pavement',()=>{
  const row={arc:true,head:1,aisle:'curve',stalls:[0,1,2].map(k=>({
    x:2.8*k,z:0,fx:0,fz:1,ux:1,uz:0,depth:5.4,pitch:2.88,
  }))};
  const join=left=>{
    const aisle=rectRegion([left,-6,9,.4]),ground=rectRegion([-6,.4,9,5]);
    const regions={ground,lots:aisle,pavement:aisle,curbed:aisle,walk:[],trail:[],footprints:[]};
    backFittedRows(regions,{plan:{rows:[row]}});
    return areaOf(intersect(regions.curbed,rectRegion([-2.4,.65,-2.1,1.2])));
  };
  assert.ok(join(-4)>.16);
  assert.equal(join(-1.5),0);
  row.inset=true;
  assert.equal(join(-4),0);
});

test('a shaded row stops at the last visible car and never bridges a blocked approach',()=>{
  function end({pair=true,far=true,blocked=false,rear=false}={}) {
    const road={id:'shade'+[pair,far,blocked,rear],box:[50,100,120,100],points:[[50,100],[120,100]],cls:'service'};
    const im=sample((x,z)=>{
      if (blocked && x>89 && x<94 && z<103 && z>100) return 60;
      if (Math.abs(z-106.5)>2.45) return 128;
      if (x<78) return dist(x,2.76)<.9?65:128;
      if (Math.abs(x-82.8)<1 || pair && Math.abs(x-85.56)<1) return 210;
      if (rear && Math.abs(x-99.36)<1 && z<105) return x<99.36?75:155;
      return far && Math.abs(x-96.6)<1?168:100;
    },(x,z)=>x>=78 && z>103);
    return edgeRows([road],road.box,none,im)[0].rows[0].stalls.at(-1).x;
  }
  assert.ok(Math.abs(end()-96.6)<.1);
  assert.ok(Math.abs(end({rear:true})-99.36)<.1);
  assert.ok(Math.abs(end({rear:true,far:false})-85.56)<.1);
  assert.ok(Math.abs(end({far:false})-85.56)<.1);
  assert.ok(Math.abs(end({blocked:true})-85.56)<.1);
  assert.ok(end({pair:false})<78);
});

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
  const left=edgeRows([road],[0,0,256,256],none,im);
  assert.ok(left.some(f=>f.rows.some(r=>r.stalls.length>20)));
  assert.deepEqual(left,edgeRows([road],[256,0,512,256],none,im));
  // A mapped lot over the same drive has rows of its own: what was read without it is not what stands for it, whichever tile comes first.
  const lot={id:'l',box:[200,90,320,125],outer:[[200,90],[320,90],[320,125],[200,125]],holes:[]},about=(box,reach)=>lotsAbout({parkingFar:[lot]},box,reach);
  assert.deepEqual(edgeRows([road],road.box,about,im).filter(f=>f.rows.some(r=>r.stalls.some(p=>p.z>100))),[]);
  assert.deepEqual(left,edgeRows([road],road.box,none,im));
  assert.equal(driveImage(road.box,im).color(520,110),null);
  assert.equal(driveImage([480,90,520,110],im),null);
  assert.deepEqual(edgeRows([road],road.box,none,null),[]);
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
