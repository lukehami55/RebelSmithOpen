import test from 'node:test';
import assert from 'node:assert/strict';
import {frame} from './poly.js';
import {driveFront,shopDoor} from './frontage.js';
import {chooseDoor,chooseGarage} from './houseplan.js';
import {ringEdges} from './flat.js';
import {bigBoxWall,mainFront} from './retail.js';
import {Sink} from './mesh.js';

const rect=[[0,0],[20,0],[20,10],[0,10]];
const hint={strong:true,edge:.8,house:5.2,street:5.2,length:12,road:{cls:'residential'}};
const run={u0:0,v0:10,ru:1,rv:0,nu:0,nv:1,len:20,reach:10};

test('the fitted drive sets the bay centre and leaves the adjacent entry free on a rotated house',()=>{
  for (const angle of [0,.6,2.7]) {
    const f=frame(251,13,angle),[dirX,dirZ]=f.dir(0,1),[x,z]=f.world(2,12);
    const h={...hint,x,z,dirX,dirZ,points:[f.world(8,12),f.world(8,24)]};
    const o={tile:{},f,area:200,drives:[],random:()=>.5,hint:h};
    const g=chooseGarage([run],o),d=chooseDoor([run],g,o);
    assert.ok(Math.abs(g.s-8)<1e-6);
    assert.ok(Math.abs(g.s-d.s)>g.w/2+1);
    assert.equal(driveFront({frame:f,ring:rect.map(q=>f.world(...q))},0,h),1);
  }
});

test('alleys, side passages and faint strips do not turn the front',()=>{
  const reg={frame:frame(0,0,0),ring:rect},h={...hint,dirX:0,dirZ:1,points:[[8,12],[8,24]]};
  assert.equal(driveFront(reg,0,{...h,road:{cls:'service',service:'alley'}}),0);
  assert.equal(driveFront(reg,0,{...h,points:[[21,12],[21,24]]}),0);
  assert.equal(driveFront(reg,0,{...h,strong:false}),0);
  assert.equal(driveFront(reg,3,h),3);
});

test('a narrow drive leaves room for a door on a short facade, even with no elevation or imagery',()=>{
  const r={...run,len:7},h={...hint,house:2.8,street:3.3,dirX:0,dirZ:1,points:[[3.5,12],[3.5,24]]};
  const o={tile:{},f:frame(0,0,0),area:180,drives:[],random:()=>.5,hint:h};
  const g=chooseGarage([r],o);
  assert.deepEqual(g.doors,[2.74]);
  assert.ok(chooseDoor([r],g,o));
  assert.ok(chooseGarage([run],{...o,hint:{strong:false}}).s>2);
});

test('only a path ending toward a shop wall can move the entrance and its walk',()=>{
  const p={kind:'pad',front:1,reg:{frame:frame(0,0,0),ring:rect}};
  const paths=[{points:[[2,11],[8,11]]},{points:[[6,10],[6,19]],bridge:true},{points:[[19,10],[19,17]]}];
  assert.equal(shopDoor(p,paths).x,10);
  const d=shopDoor(p,[...paths,{points:[[14,18],[14,11]]}]);
  assert.deepEqual([d.x,d.z,d.s,...d.path],[14,10,14,14,11]);
});

test('the rendered shop doorway and the opening between the portal colliders meet the path',()=>{
  const p={kind:'bigbox',b:{name:''},front:1,reg:{frame:frame(0,0,0),ring:rect}};
  p.door=shopDoor(p,[{points:[[14,11],[14,18]]}]);
  const sink=new Sink(),e=mainFront(ringEdges(rect,p)),paint=[.5,.5,.5];
  sink.own('shop');
  const pal={wall:paint,upper:paint,accent:paint,coping:paint,frame:paint,code:1};
  bigBoxWall(sink,p,e,{main:true,pal,seed:0,floor:0,top:8,random:()=>0});
  assert.deepEqual([sink.panes[0],sink.panes[2]],[p.door.x,p.door.z]);
  const [left,right]=sink.colliders;
  assert.ok(Math.max(...left.ring.map(q=>q[0]))<p.door.x-1);
  assert.ok(Math.min(...right.ring.map(q=>q[0]))>p.door.x+1);
});
