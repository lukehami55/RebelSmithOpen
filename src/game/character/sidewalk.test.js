import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene} from 'three';
import {createPeople} from '../people.js';
import {createWalker} from '../walker.js';
import {createTransit} from '../transit.js';
import {STRIDE} from './crowd.js';

const flat={y:0,nx:0,ny:1,nz:0,surface:'sidewalk'};
const wall={type:'prism',kind:'building',ring:[[3,-2],[22,-2],[22,0],[3,0]],y0:-.3,y1:1};
function walkAt(z,cs=[],groundAt=()=>flat,canCross) {
  let calls=0;
  const world={colliders(){calls++;return cs;},groundAt};
  const crowd=createPeople({scene:new Scene(),camera:{position:{x:1,y:2,z:1}},assets:{load:async()=>null},density:0,
    world,traffic:{index:{nearby:()=>[],list:[]},visible:()=>true,canCross}});
  const p=crowd.eject(0,0,z,Math.PI/2,-5,0);
  Object.assign(p,{path:{points:[[0,0,z],[45,0,z]],cum:[0,45],length:45},speed:1.4,scale:1,pace:1.4,
    dir:1,side:0,phase:0,state:'walk',gait:'walk',s:0,fear:0});
  return {crowd,p,calls:()=>calls};
}

test('a walker passes the garage wall with shoulder clearance and cadence follows actual travel',()=>{
  for (const fps of [20,60]) {
    const {crowd,p,calls}=walkAt(.24,[wall]);
    let distance=0,min=Infinity;
    for (let i=0;i<fps*12;i++) {
      const x=p.x,z=p.z;
      crowd.update(1/fps,{vehicles:[]});
      distance+=Math.hypot(p.x-x,p.z-z);
      if (p.x>3) min=Math.min(min,p.z);
    }
    assert.ok(min>=.5 && p.x>14,`clearance ${min}, progress ${p.x}`);
    assert.ok(Math.abs(p.phase*STRIDE.walk-distance)<.02);
    assert.ok(calls()<30,`local queries ${calls()}`);
    crowd.dispose();
  }
});

test('a dead end turns the walker back, an overhead deck does not',()=>{
  for (const y0 of [0,3]) {
    const {crowd,p}=walkAt(-1,[{...wall,y0,y1:y0+2}]);
    let far=0;
    for (let i=0;i<100;i++) {
      crowd.update(1/30,{vehicles:[]});
      far=Math.max(far,p.x);
    }
    if (y0===0) assert.ok(far<=2.5 && p.dir===-1 && p.x<far-.7,`${far}, ${p.x}, ${p.dir}`);
    else assert.ok(p.x>4);
    crowd.dispose();
  }
});

test('wait at the curb for a fast car, then remain visible to traffic throughout the crossing',()=>{
  const {crowd,p}=walkAt(0,[],x=>x<3 || x>9?flat:{...flat,surface:'road'});
  const v={x:4,y:0,z:-10,vx:0,vz:10,width:2,length:4,yaw:0};
  for (let i=0;i<120;i++) crowd.update(1/30,{vehicles:[v]});
  assert.ok(p.curb && p.x<3 && p.speed<.1,`curb ${p.x}`);
  for (let i=0;i<200;i++) {
    crowd.update(1/30,{vehicles:[]});
    if (p.x>3 && p.x<9) assert.ok(crowd.onRoad().includes(p));
  }
  assert.ok(p.x>9 && !crowd.onRoad().includes(p));
  crowd.dispose();
});

test('a driver who gets out makes for the verge and stands there; the frightened never run onto the road',()=>{
  const road=(x,z)=>Math.abs(z)<6?{...flat,surface:'road'}:flat;
  const world={colliders:()=>[],groundAt:road},crowd=createPeople({scene:new Scene(),camera:{position:{x:1,y:2,z:1}},assets:{load:async()=>null},density:0,
    world,traffic:{index:{nearby:()=>[],list:[]},visible:()=>true}});
  const p=crowd.eject(0,0,1,Math.PI/2,-4,1);
  let on=0;
  for (let i=0;i<600;i++) {crowd.update(1/30,{vehicles:[]});if (Math.abs(p.z)<6) on++;}
  assert.ok(on/30<5,`${on/30} s on the road`);
  assert.ok(Math.abs(p.z)>6 && Math.abs(p.z)<9 && p.state==='watch' && p.speed<.1,JSON.stringify([p.z,p.state]));
  // Something behind them that drives them toward the road.
  crowd.scare(p.x,p.z+Math.sign(p.z)*5,30);
  for (let i=0;i<600;i++) {crowd.update(1/30,{vehicles:[]});assert.ok(Math.abs(p.z)>=5.6,`${p.z}`);}
  crowd.dispose();
});

test('a road nobody walks over turns them round at the curb',()=>{
  const {crowd,p}=walkAt(0,[],x=>x<5 || x>9?flat:{...flat,surface:'road'},()=>null);
  p.x=p.s=2;
  for (let i=0;i<60;i++) {crowd.update(1/30,{vehicles:[]});assert.ok(p.x<5);}
  assert.equal(p.dir,-1);
  crowd.dispose();
});

test('followers wait behind a closed crossing without stepping around the queue',()=>{
  let green=false;
  const {crowd,p}=walkAt(0,[],x=>x<5 || x>9?flat:{...flat,surface:'road'},()=>green);
  const q=crowd.eject(-2,0,0,Math.PI/2,-5,0);
  Object.assign(q,{path:p.path,s:0,x:0,speed:1.4,pace:1.4,dir:1,side:0,state:'walk',fear:0});
  p.x=p.s=2;
  for (let i=0;i<180;i++) crowd.update(1/30,{vehicles:[]});
  assert.ok(p.curb && q.waiting && p.x-q.x>.7 && Math.abs(q.z)<.45,JSON.stringify([p.x,q.x,q.z]));
  assert.equal(crowd.onRoad().length,0);
  green=true;
  for (let i=0;i<270;i++) crowd.update(1/30,{vehicles:[]});
  assert.ok(q.x>9 && p.x>9 && !q.waiting);
  crowd.dispose();
});

test('a short mapped path mostly on asphalt can cross a lane but cannot follow it',()=>{
  for (const across of [true,false]) {
    const world={network:{walks:[{points:[[18,0,0],[52,0,0]]}]},colliders:()=>[],
      groundAt:x=>x>26 && x<44?{...flat,surface:'road'}:flat};
    const index={nearby:()=>[],list:[],nearest:()=>({lane:{density:50},dx:across?0:1,dz:across?1:0})};
    const crowd=createPeople({world,scene:new Scene(),camera:{position:{x:0,y:2,z:0}},assets:{load:async()=>null},
      traffic:{index,cars:[],visible:()=>true}});
    crowd.update(1/30,{vehicles:[]});
    assert.equal(crowd.people.length,across?1:0);
    assert.ok(crowd.people.every(p=>!p.onRoad));
    crowd.dispose();
  }
});

test('a signal call holds intent on red, a turning van clears before restart, and red never strands a crossing walker',()=>{
  let allowed=false,requested=0;
  const {crowd,p}=walkAt(0,[],x=>x<3 || x>10?flat:{...flat,surface:'road'},(x,z,dx,dz,length,speed)=>{
    requested++;
    assert.ok(Math.abs(dx-1)<.001 && Math.abs(dz)<.001 && x+length>10 && speed===p.pace);
    return allowed;
  });
  const tick=(frames,vehicles=[])=>{for (let i=0;i<frames;i++) crowd.update(1/30,{vehicles});};
  tick(90);
  assert.ok(requested>0 && p.curb && p.speed===0 && !crowd.onRoad().includes(p));
  const stopped=p.x;
  allowed=true;
  const van={x:4,y:0,z:-3,vx:0,vz:1.6,width:2,length:6,yaw:0};
  tick(45,[van]);
  assert.ok(p.crossing && crowd.onRoad().includes(p) && p.x===stopped && p.yaw+p.gaze[0]+p.gaze[2]>2,'looks at the van, with the head more than the feet');
  van.z=2.6;
  tick(18,[van]);
  assert.equal(p.x,stopped,'rear bumper still in the way');
  van.z=5;
  tick(6,[van]);assert.equal(p.x,stopped);
  tick(60,[van]);assert.ok(p.x>3 && p.x<10 && p.onRoad);
  allowed=false;
  tick(160);assert.ok(p.x>10 && !crowd.onRoad().includes(p));
  crowd.dispose();
});

test('boarding walks round the bumper before seating and aborts cleanly if the vehicle moves away',()=>{
  const world={groundAt:()=>flat,colliders:()=>[]};
  for (const abort of [true,false]) {
    const walker=createWalker(world),v={heading:()=>0,state:{x:0,y:0,z:0,speed:0},spec:{width:2}};
    walker.place(0,-3.5);
    const garage={doorSpot:(_,out)=>Object.assign(out,{x:1.48,y:0,z:0})},events=[];
    const transit=createTransit({walker,garage,world,character:{facing:0},audio:{play(){}},events:{emit:e=>events.push(e)}});
    transit.enter(v,{look:()=>{assert.equal(walker.state.doorFacing,-Math.PI/2);events.push('look');},seated:()=>events.push('seat'),lost:()=>events.push('lost')});
    for (let i=0;i<300 && transit.busy;i++) {
      if (abort && i===25) v.state.speed=6;
      const {x,z}=walker.state;
      transit.update(1/60);
      walker.update(1/60,{},0);
      assert.ok(Math.hypot(x-walker.state.x,z-walker.state.z)<.06);
      if (walker.state.z>-2.5) assert.ok(walker.state.x>1.2);
    }
    assert.deepEqual(events,abort?['lost']:['look','seat','boarded']);
    assert.ok(walker.state.phase>0 && !transit.busy && !walker.approach && !v.door && walker.state.doorFacing==null);
  }
});

test('a blocked door approach times out on the near side of a wall',()=>{
  const world={groundAt:()=>flat,colliders:()=>[wall]},walker=createWalker(world);
  walker.place(1,-1);
  const v={heading:()=>0,state:{x:2,y:0,z:-1,speed:0},spec:{width:2}};
  const garage={doorSpot:(_,out)=>Object.assign(out,{x:3.48,y:0,z:-1})};
  const transit=createTransit({walker,garage,world,character:{facing:0},audio:{play(){}}});
  let lost=false;
  transit.enter(v,{look:()=>assert.fail('camera left before the door was reached'),lost:()=>{lost=true;}});
  for (let i=0;i<150 && transit.busy;i++) {
    transit.update(1/30);walker.update(1/30,{},0);
    assert.ok(walker.state.x<=2.701);
  }
  assert.ok(lost && !transit.busy && !walker.approach);
});
