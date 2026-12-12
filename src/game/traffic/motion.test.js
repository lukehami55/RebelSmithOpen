import test from 'node:test';
import assert from 'node:assert/strict';
import {createLaneIndex} from './lanes.js';
import {drive,indexCars,indicator,lateral,leaderOf} from './driver.js';
import {serviceStop} from './bus.js';
import {createPopulation} from './population.js';

const lane=(id,a,b,z=0,next=[],extra={})=>({id,points:[[a,0,z],[b,0,z]],width:3.6,speed:22,control:'none',next,...extra});
function road(...lanes) {
  const index=createLaneIndex();
  index.refresh({lanes});
  return index;
}
const car=(id,lane,s,v)=>({id,lane,s,v,mode:'drive',y:0,style:1,think:0,wait:0,stopped:0,
  width:2,len:4.8,latT:0,next:lane.nextLanes[0]});
const random=()=>.5;

test('a parked car behind the cab blocks trailer placement only on the same level and in the lane',()=>{
  const index=road(lane('in',0,120)),f={x:34,y:0,z:0,yaw:Math.PI/2,spec:{front:2.3,end:-2.3,width:1.9}};
  const fleet={parkedNear(x,z,r,visit){if (Math.hypot(f.x-x,f.z-z)<r) visit(f);}};
  const population=createPopulation({index,camera:{position:{x:0,z:0}},world:{colliders:()=>[]},fleet,cars:[],SIM:150});
  const fits=()=>population.canStand(index.byId.get('in'),50,true,20);
  assert.equal(fits(),false);
  f.y=3.1;assert.equal(fits(),true);
  f.y=0;f.z=3.4;assert.equal(fits(),true);
});

test('lane change signals first, checks the blind spot again and eases into the destination',()=>{
  const index=road(lane('end',0,220,0,[],{right:'next'}),lane('next',0,300,3.6,['out']),lane('out',300,500,3.6));
  for (const cutIn of [false,true]) {
    const c=car(1,index.byId.get('end'),90,17),other=car(2,index.byId.get('next'),90,17);
    let last=0,changed=0;
    for (let i=0;i<140;i++) {
      other.s=c.s;
      indexCars(cutIn && i>8?[c,other]:[c]);
      drive(c,1/30,index,i/30,random);
      const side=(c.lane.id==='next'?3.6:0)+lateral(c);
      if (i<23) {assert.equal(c.turn,1);assert.equal(side,0);}
      if (side>.001 && !changed) changed=i/30;
      assert.ok(side>=last-1e-6 && side-last<.11);
      last=side;
    }
    if (cutIn) {assert.equal(last,0);assert.equal(c.turn,0);}
    else {assert.ok(changed>=.8);assert.equal(last,3.6);assert.equal(c.turn,0);}
  }
});

test('planned turn and its queue are visible through short connectors',()=>{
  const index=road(lane('in',0,100,0,['seam']),lane('seam',100,100,0,['median'],{junction:'first',turn:'s'}),
    lane('median',100,105,0,['straight','left']),lane('straight',105,160),
    lane('left',105,120,0,[],{turn:'l',junction:'second'}));
  const c=car(1,index.byId.get('in'),85,9),queue=car(2,index.byId.get('left'),6,0);
  c.plan={lane:index.byId.get('median'),next:queue.lane};
  indexCars([c,queue]);
  assert.equal(indicator(c),-1);
  assert.equal(leaderOf(c).who,queue);
  c.plan=null;
  assert.equal(leaderOf(c).who,null);
});

test('two equal speed streams open a gap before the merge in either simulation order',()=>{
  for (const fps of [20,60]) for (const reversed of [false,true]) {
    const index=road(lane('a',0,140,0,['A']),lane('b',0,140,3.6,['B']),
      ...['A','B'].map(id=>lane(id,140,150,0,['exit'],{turn:'s',junction:'join'})),lane('exit',150,500));
    const first=car(1,index.byId.get('a'),50,20),second=car(2,index.byId.get('b'),50,20);
    const cars=reversed?[second,first]:[first,second];
    for (let i=0;i<fps*9;i++) {
      indexCars(cars);
      for (const c of cars) drive(c,1/fps,index,i/fps,random);
      if (second.lane.id==='exit') assert.ok(first.lane.id==='exit' && first.s-second.s>first.len+1);
    }
    assert.equal(second.lane.id,'exit');
  }
});

test('different approach speeds leave room to merge without emergency braking',()=>{
  for (const fps of [15,27,45,90]) for (const delta of [-8,-2,0,3,6]) for (const start of [95,103,107]) {
    const index=road(...[lane('a',0,180,0,['A']),lane('b',0,180,3.6,['B']),
      ...['A','B'].map(id=>lane(id,180,190,0,['exit'],{turn:'s',junction:'join'})),
      lane('exit',190,500)].map(l=>({...l,speed:27})));
    const cars=[car(1,index.byId.get('a'),100,22),car(2,index.byId.get('b'),start,22+delta)];
    for (let i=0;i<fps*9;i++) {
      indexCars(cars);
      for (const c of cars) {
        drive(c,1/fps,index,i/fps,random);
        assert.ok(c.a>-5,`braking ${c.a} at ${fps} fps, speed difference ${delta}, start ${start}`);
      }
      if (cars[0].lane===cars[1].lane) assert.ok(Math.abs(cars[0].s-cars[1].s)>cars[0].len+1);
    }
    assert.ok(cars.every(c=>c.lane.id==='exit'));
  }
});

test('bus stops once at its curb, holds with flashers, then pulls away',()=>{
  for (const fps of [24,60]) {
    const index=road(lane('in',0,45,0,['out']),lane('out',45,300));
    const c=Object.assign(car(1,index.byId.get('in'),5,13),{type:'bus',len:11.6,width:2.55});
    const signs=[[28,-4,0],[32,4,6],[90,4,0]].map(([x,z,y0])=>({x,z,y0,kind:'sign.bus'}));
    let scans=0,still=0;
    const world={colliders(){scans++;return signs;}};
    for (let i=0;i<fps*24;i++) {
      indexCars([c]);
      serviceStop(c,index,world,1/fps);
      drive(c,1/fps,index,i/fps,random);
      if (c.turn===2) {assert.ok(c.v<.2 && c.lane.id==='out' && Math.abs(c.s-45)<.7);still++;}
    }
    assert.ok(still/fps>=2.9 && still/fps<=3.1,`empty stop held ${still/fps}s`);
    assert.ok(c.s>70 && c.turn===0 && scans<50);
  }
});
