import test from 'node:test';
import assert from 'node:assert/strict';
import {bestWay,centred,carryOn,chooseStands,inTheWay,isNew,panesOf,roadOf,thickest} from './block.js';
import {createRide,follower,frameOf,openWay} from './ride.js';
import {createHighlights,worthOf} from './replay.js';
import {pointedShot} from './pointer.js';
import {readShot} from '../shot.js';

const road=roadOf([[0,0,0],[0,0,60],[10,0,120]]);
const stand=(s,eye)=>({s,eye,rx:1,rz:0,p:road.at(s)});

test('a road answers for any place along it',()=>{
  assert.ok(Math.abs(road.length-(60+Math.hypot(10,60)))<1e-9);
  assert.deepEqual([road.at(30).x,road.at(30).z,road.at(-5).z],[0,30,0]);
  assert.ok(road.at(999).z===120);
});
test('a lane is carried on by the straightest way and never round in a ring',()=>{
  const a={id:1,points:[[0,0,0],[0,0,50]],next:[{id:2},{id:3}]},b={id:2,points:[[0,0,50],[0,0,100]],next:[{id:1}]},c={id:3,points:[[0,0,50],[50,0,50]],next:[]};
  const way=carryOn([a,b,c],a);
  assert.equal(way.at(-1)[2],100);
  assert.ok(way.length<=8);
});
test('stands are apart, near enough to drive between, and none of them poor',()=>{
  const at=(s,worth,...ids)=>({s,worth,ids:new Set(ids)});
  const out=chooseStands([at(40,9,1,2,3),at(48,8.8,1,2,3),at(75,6,3,4,5),at(95,2,8,9),at(300,8,6,7)]);
  assert.deepEqual(out.map(o=>o.s),[40,75]);
  assert.deepEqual(chooseStands([]),[]);
});
test('the picture holds what matters and stays still when it already does',()=>{
  const e={x:0,y:9,z:0},rest={x:20,y:4,z:0},at=(a,w=1)=>({x:Math.sin(a)*20,y:4,z:Math.cos(a)*20,w}),middle=Math.PI/2;
  const calm=frameOf(e,middle,rest,[]),small=frameOf(e,middle,rest,[at(middle+.2)]);
  assert.ok(Math.abs(calm.yaw-middle)<1e-9 && Math.abs(small.yaw-middle)<1e-9);
  const left=frameOf(e,middle,rest,[at(middle+.9)]);
  assert.ok(Math.abs(left.yaw-(middle+.5))<.01,'just far enough to hold it');
  const both=frameOf(e,middle,rest,[at(middle+.8),at(middle-.8,9)]);
  assert.ok(both.yaw<middle-.3,'too wide for one picture: the heavier side');
});
test('a follower settles without passing its goal by much, and keeps to its speed',()=>{
  const f=follower(0,2.1);
  let top=0,most=0,was=0;
  for (let i=0;i<600;i++) {const v=f.step(1,1/60,.5);top=Math.max(top,v);most=Math.max(most,(v-was)*60);was=v;}
  assert.ok(Math.abs(f.value-1)<.01 && top<1.1 && most<=.501);
});
test('the engine drives to its next stand and the bucket never jumps',()=>{
  const ride=createRide({road,stands:[stand(10,{x:3,y:9.5,z:10}),stand(52,{x:3,y:12,z:52})],still:true});
  let was={...ride.eye},yaw=ride.yaw,worst=0,turn=0,arrived=0,t=0;
  ride.go(1);
  for (;t<60 && !arrived;t+=1/60) {
    if (ride.update(1/60,null)) arrived=t;
    worst=Math.max(worst,Math.hypot(ride.eye.x-was.x,ride.eye.y-was.y,ride.eye.z-was.z)*60);turn=Math.max(turn,Math.abs(ride.yaw-yaw)*60);
    was={...ride.eye};yaw=ride.yaw;
  }
  assert.ok(arrived>6 && arrived<22,`${arrived}`);
  assert.equal(ride.at,1);
  assert.ok(Math.abs(ride.eye.y-12)<.01 && worst<10 && turn<=1.11,`${worst} ${turn}`);
});
test('on the way it looks along the street and not at the wall beside it, forward and in reverse',()=>{
  const from=stand(10,{x:3,y:9.5,z:10}),to=stand(55,{x:3,y:9.5,z:55});
  for (const first of [0,1]) {
    const ride=createRide({road,stands:[from,to],first,still:true});
    ride.go(1-first);
    let rolling=0,aside=0;
    for (let t=0;t<60 && ride.mode!=='up';t+=1/60) {
      const z=ride.eye.z;
      ride.update(1/60,{points:[{x:40,y:4,z:32,w:1}]});
      if (ride.mode==='drive' && (rolling+=1/60)>4) aside=Math.max(aside,Math.abs(Math.atan2(Math.sin(ride.yaw),Math.cos(ride.yaw)*Math.sign(ride.eye.z-z))));
    }
    assert.ok(rolling>6 && aside<.8,`${first} ${rolling} ${aside}`);
  }
});
test('the best save is the one told again, and only of a home that stands',()=>{
  const blaze={seats:[{fire:.5}]},h=createHighlights(blaze),lost={lost:true},kept={lost:false};
  h.note({worth:9,unit:lost});h.note({worth:4,unit:kept});h.note({worth:6,unit:kept});
  assert.equal(h.clip.worth,6);
  assert.ok(worthOf({killed:1,cooled:.8,embers:0},{harm:.7,last:true})>worthOf({killed:1,cooled:.8,embers:0}));
  assert.deepEqual(h.still(),[.5]);
});
test('a throw by mouse is an ordinary tracker message',()=>{
  const soft=readShot(pointedShot(.3,.6,0)),hard=readShot(pointedShot(.3,.6,1));
  assert.ok(soft && hard && hard.speed>soft.speed*3);
  assert.equal(soft.x,.3);
});
test('the way to look takes in the most, and homes far off the side are left out of it',()=>{
  const row=[-.9,-.8,0,.1,.2].map(yaw=>({yaw,worth:1}));
  const all=bestWay(row,0);
  assert.ok(row.every(s=>Math.abs(s.yaw-all)<=.67),'one picture holds all five');
  assert.ok(bestWay([...row,{yaw:1.3,worth:7}],0)>.6);
  assert.equal(bestWay([],1.2),1.2);
});
test('in open country the engine goes where homes stand together, a road beside them first',()=>{
  const at=(x,z,way=true)=>({x,z,way});
  const to=thickest([at(10,0),at(200,0),at(215,10),at(220,-12),at(900,0),at(905,3),at(907,8),at(910,0)]);
  assert.equal(to.n,3);assert.ok(Math.abs(to.x-211)<2);
  assert.ok(thickest([at(60,0,false),at(90,0)]).n===2);
  assert.ok(thickest([at(0,60,false),at(0,-90)]).z===-90,'the one by the road');
  assert.equal(thickest([]),null);
});
test('windows a wall shader draws are read back where it draws them',()=>{
  // A wall 12 m long and 9 m high, three bays and three floors, running along x at z=2.
  const mesh={index:[0,1,2,0,2,3],position:[5,1,2, 17,1,2, 17,10,2, 5,10,2],uv:[0,0, 3,0, 3,9, 0,9],extra:{aFacade:{array:[0,1,2,3].flatMap(()=>[3,9,4,0])}}};
  const both=[0,1].map(tri=>panesOf({mesh,tri}));
  assert.equal(both[0].length,9);
  assert.deepEqual(both[0].map(p=>[p.x,p.z]),both[1].map(p=>[p.x,p.z]));
  assert.ok(Math.abs(both[0][0].x-7)<1e-9 && Math.abs(both[0][0].y-2.56)<1e-9 && Math.abs(both[0][4].x-11)<1e-9);
  assert.equal(panesOf({mesh,tri:0},5).length,3,'no higher than asked');
  mesh.extra.aFacade.array=[0,1,2,3].flatMap(()=>[3,9,4,6*256]);
  assert.equal(panesOf({mesh,tri:0}).length,0,'a parking deck has no rooms');
});

test('on the move the bucket looks along the open street or at a fire in plain sight, and never at a wall',()=>{
  const ways=(list)=>list.map(([yaw,free,fire=0])=>({yaw,free,fire}));
  const street=ways([[-.9,8],[-.3,30],[0,55],[.45,11],[.9,6]]);
  assert.equal(openWay(street,{along:0,to:.9}).yaw,0,'the homes ahead are behind a wall');
  assert.equal(openWay(ways([[-.9,8],[-.3,30,.9],[0,55],[.45,11]]),{along:0,to:.9}).yaw,-.3,'a fire that shows');
  assert.equal(openWay(ways([[0,55],[.15,56]]),{along:0,to:0,was:0}).yaw,0,'it does not hunt');
});
test('the ladder goes on up once for the last act, smoothly',()=>{
  const at=stand(10,{x:8,y:9,z:10}),ride=createRide({road,stands:[{...at,over:{x:10,y:15,z:10}}]});
  assert.ok(ride.rise() && !ride.rise());
  let was=ride.eye.y,most=0;
  for (let t=0;t<9;t+=1/60) {ride.update(1/60);most=Math.max(most,Math.abs(ride.eye.y-was));was=ride.eye.y;}
  assert.ok(Math.abs(ride.eye.y-15)<.4 && most<.06,`${ride.eye.y} ${most}`);
  assert.ok(!createRide({road,stands:[at]}).rise(),'nowhere to go');
});

test('only the few trees that hide most are taken away, and two in a row count together',()=>{
  const many=(n,...over)=>Array.from({length:n},()=>({over:new Set(over),size:1}));
  assert.deepEqual(inTheWay([...many(6,'cypress'),...many(1,'birch'),...many(9)]).map(t=>t.tree),['cypress']);
  assert.deepEqual(inTheWay(many(6,'front','back')).map(t=>t.tree).sort(),['back','front']);
  assert.equal(inTheWay(many(40,'a').concat(many(40,'b'),many(40,'c'),many(40,'d'))).length,3);
  assert.deepEqual(inTheWay([]),[]);
});

test('the ladder waits until the eye has turned to the open street, but not for ever',()=>{
  const start=()=>{const r=createRide({road,stands:[stand(10,{x:3,y:9.5,z:10}),stand(52,{x:3,y:12,z:52})],still:true});r.go(1);return r;},down=open=>{const ride=start();let t=0;while (ride.lift===1 && t<9) {ride.update(1/60,null,open(ride));t+=1/60;}return {t,off:Math.abs(Math.atan2(Math.sin(open(ride).yaw-ride.yaw),Math.cos(open(ride).yaw-ride.yaw)))};};
  const round=down(()=>({yaw:0,pitch:0}));
  assert.ok(round.t>.5 && round.t<3 && round.off<.55,`${round.t} ${round.off}`);
  assert.ok(down(r=>({yaw:r.yaw+2,pitch:0})).t<3.5);
  assert.ok(down(r=>({yaw:r.yaw,pitch:0})).t<.6);
});
test('parts that share one map id are one building to save, a building beside them another',()=>{
  const ring=[[0,0],[9,0],[9,9]],beside=[[20,0],[29,0],[29,9]],first={id:'b:1',ring},homes=[];
  for (const s of [{ring},{ring:beside},{ring}]) if (isNew(homes,first,s)) homes.push({b:first});
  assert.equal(homes.length,1);
  assert.ok(isNew(homes,{id:'b:2',ring:beside},{ring:beside}));
});
test('the view turns to the middle of what burns, as far as none of it is cut off',()=>{
  const list=[{yaw:0,worth:1},{yaw:.4,worth:3}];
  assert.ok(Math.abs(centred(list,0,.58)-.3)<1e-9);
  assert.ok(Math.abs(centred([{yaw:-.5,worth:1},{yaw:.5,worth:9}],0,.58)-.08)<1e-9,'the far one stays in');
  assert.equal(centred([],.7),.7);
  assert.ok(Math.abs(centred([{yaw:3.1,worth:1},{yaw:-3.1,worth:1}],Math.PI,.58)-Math.PI)<1e-6,'across the seam');
});
