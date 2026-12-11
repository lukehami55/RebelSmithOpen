import test from 'node:test';
import assert from 'node:assert/strict';
import {createLaneIndex} from './lanes.js';
import {axleAt,aheadAt} from './path.js';
import {drive,indexCars,mustWait,held} from './driver.js';
import {signalState} from './signals.js';

const lane=(id,x,end,next=[],z=0)=>({id,points:[[x,0,z],[end,0,z]],speed:18,next,control:'none'});
const link=(id,x,end,to)=>({...lane(id,x,end,[to]),junction:id,turn:'s'});
const make=(lane,s,v=15)=>({id:1,lane,s,v,style:1,len:5,wait:0,stopped:0,latT:0,think:100,mode:'drive',next:lane.nextLanes[0]});
const random=()=>.5;

test('both axles cross a tile offset and repeated empty links at continuous speed',()=>{
  const index=createLaneIndex();
  index.refresh({lanes:[lane('a',0,50,['j']),link('j',50,50,'k'),link('k',50,50,'b'),lane('b',50,150,[],1.8)]});
  for (const dist of [1,4,11]) {
    let last,rate=0;
    for (let step=0;step<=120;step++) {
      const x=25+step*.5,s=x-50,a=index.byId.get('a');
      const car=s<0?make(a,x):{...make(index.byId.get('b'),s),prev:index.byId.get('k'),back:[index.byId.get('k'),index.byId.get('j'),a]};
      const p=axleAt(car,dist,index,{});
      assert.ok(Math.abs(p.x-(x-dist))<1e-7);
      assert.ok(p.z>=-1e-8 && p.z<=1.8+1e-8);
      if (last) {
        const v=(p.z-last.z)*30;
        assert.ok(Math.abs(v-rate)*30<3,'bounded lateral acceleration');
        rate=v;
      }
      last=p;
    }
    assert.equal(last.z,1.8);
  }
});

test('a mid-lane entry keeps the rear on the path the front actually drove',()=>{
  const index=createLaneIndex();
  index.refresh({lanes:[{...link('join',0,20,'road'),entry:20},lane('road',0,90)]});
  const c=make(index.byId.get('join'),19);
  assert.equal(aheadAt(c,3,index,{}).id,'road');
  const p={};aheadAt(c,3,index,p);assert.equal(p.x,22);
  drive(c,.1,index,0,random);
  assert.equal(c.lane.id,'road');
  assert.ok(Math.abs(axleAt(c,4,index,p).x-(c.s-4))<1e-6);
});

test('duplicated terminal vertices do not flatten the tangent or poison the pose',()=>{
  const index=createLaneIndex();
  const a=lane('a',0,20,['b']),b=lane('b',20,50);
  a.points.push([20,0,0]);b.points.unshift([20,0,0]);
  index.refresh({lanes:[a,b]});
  const car=make(index.byId.get('a'),20);
  for (const d of [0,1,2,3,4]) {
    const p=axleAt(car,d,index,{});
    assert.ok(Math.abs(p.x-20+d)<1e-6 && p.dx===1 && p.z===0);
  }
});

test('an empty cycle terminates for both the driver and obstacle lookahead',()=>{
  const index=createLaneIndex();
  index.refresh({lanes:[link('a',0,0,'b'),link('b',0,0,'a')]});
  const car=make(index.byId.get('a'),0);
  assert.equal(aheadAt(car,1,index,{}),null);
  drive(car,.1,index,0,random);
  assert.ok(car.done && !car.v);
});

test('a turn across a short median is chosen before the first connector and kept through the second',()=>{
  const index=createLaneIndex();
  index.refresh({lanes:[lane('approach',0,130,['cross']),link('cross',130,144,'median'),
    lane('median',144,145,['straight','left']),link('straight',145,160,'exit'),
    {...link('left',145,152,'exit'),turn:'l',speed:5},lane('exit',160,300)]});
  const c=make(index.byId.get('approach'),40,17);
  drive(c,1/30,index,0,()=>.999);
  assert.equal(c.plan.next.id,'left');
  for (let step=0;step<600 && c.lane.id!=='left';step++) drive(c,1/30,index,step/30,()=>0);
  assert.equal(c.lane.id,'left');
  assert.ok(c.v<6,'brakes before turning');
});

test('far decisions integrate speed over the decision interval and pose over one frame',()=>{
  const index=createLaneIndex();
  index.refresh({lanes:[lane('a',0,150)]});
  const c=make(index.byId.get('a'),50);
  drive(c,4/30,index,0,random,{gap:1,v:0},1,1/30);
  assert.ok(c.v<15 && Math.abs(c.s-50-c.v/30)<1e-8);
});

test('a short red approach is visible through an empty connector, then releases on green',()=>{
  const index=createLaneIndex(),signal={node:'light',phase:0};
  index.refresh({lanes:[lane('a',0,120,['j']),link('j',120,120,'b'),
    {...lane('b',120,130,['cross']),control:'signal',signal,stopAt:4},link('cross',130,150,'out'),lane('out',150,300)]});
  const c=make(index.byId.get('a'),55,17);
  const time=state=>Array.from({length:43},(_,i)=>i).find(t=>signalState('light',0,t)===state);
  for (let i=0;i<450;i++) {
    drive(c,1/30,index,time('red'),random);
    assert.ok(c.lane.id==='a' || c.lane.id==='b' && c.s<=4);
  }
  assert.ok(c.lane.id==='b' && c.s>3.5 && c.v<.1);
  for (let i=0;i<90;i++) drive(c,1/30,index,time('green'),random);
  assert.equal(c.lane.id,'cross');
});

test('a yield approach still gives way to moving cross traffic after a long wait',()=>{
  const index=createLaneIndex();
  index.refresh({lanes:[{...lane('a',0,50,['j']),control:'yield',stopAt:48},lane('b',0,50,['k']),
    link('j',50,70,'exit'),{...link('k',50,70,'exit'),junction:'j'},lane('exit',70,150)]});
  const me=make(index.byId.get('a'),48,0),through=make(index.byId.get('b'),35,15);
  Object.assign(me,{stopped:20,wait:20,clearAhead:true});through.id=2;
  indexCars([me,through]);
  assert.equal(mustWait(me,me.next,index,0),true);
  assert.equal(held.by,through);
  assert.equal(mustWait(through,through.next,index,0),false);
  indexCars([me]);
  assert.equal(mustWait(me,me.next,index,0),false);
});
