import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene} from 'three';
import {createPeople} from '../people.js';
import {clearTrip,visitors,createVisits,visitStep} from './visits.js';
import {serviceStop} from '../traffic/bus.js';
import {assemble} from '../../gen/recreation/assemble.js';

const flat={y:0,ny:1,surface:'path'};
const row=(kind,x,z,yaw=0)=>({kind,count:1,data:Float32Array.of(x,0,z,yaw,1,1,1,0,1,1,1,0)});

test('a passing walker can rest or browse then resume the original heading without crossing a gap',()=>{
  for (const use of ['shop','bench','shelter']) {
    const tile=use==='shop'?{meta:{buildings:{frontage:[{kind:'retail',door:{x:25,z:0,dirX:0,dirZ:1}}]}}}:{instances:[row(use==='bench'?'bench':'site.shelter',25,0)]};
    const path={length:62},p={id:1,x:25,y:0,z:4,t:10,s:17,pace:1.3,speed:1,side:.1,dir:-1,path,yaw:0,state:'walk'};
    const world={source:{tiles:new Map([['t',tile]])},groundAt:(x,z)=>z>2 && z<3?null:flat,colliders:()=>[]};
    const v=createVisits({world,traffic:{cars:[]},people:[p],measure:()=>({length:4}),R:()=>0});
    v.survey(0,0,17,false,{season:{tempC:21},uWet:{value:0},uSnow:{value:0}},[]);
    assert.equal(v.detour(p),false);
    p.t=20;world.groundAt=()=>flat;
    assert.ok(v.detour(p),use);
    let paused=false;
    for (let i=0;i<600 && p.state==='visit';i++) {
      visitStep(p,1/30,null,[p]);
      if (p.visit?.stage==='pause' && (use!=='bench' || p.seated)) paused=true;
    }
    assert.ok(paused);assert.equal(p.state,'walk');assert.equal(p.path,path);
    assert.equal(p.s,17);assert.equal(p.dir,-1);assert.equal(p.side,.1);
  }
});
function visit(tile,h=17,density=1) {
  const world={source:{tiles:new Map([['t',tile]])},groundAt:()=>flat,colliders:()=>tile.colliders ?? []};
  const crowd=createPeople({scene:new Scene(),camera:{position:{x:0,y:2,z:0}},assets:{load:async()=>null},density,hour:()=>h,
    world,traffic:{index:{nearby:()=>[],list:[]},cars:[],visible:()=>true}});
  crowd.update(1/30,{vehicles:[]});
  return {crowd,world};
}

test('season, hour, shelter, school rush and weather change trip demand',()=>{
  assert.ok(visitors('beach',12,true,24,0,0)>visitors('beach',12,true,4,0,0));
  assert.ok(visitors('bench',12,true,24,1,0)<visitors('shelter',12,true,24,1,0));
  assert.ok(visitors('school',8,false,15,0,0)>visitors('school',8,true,15,0,0));
  assert.equal(visitors('stop',2,false,15,0,0),0);
});

test('assembled recreation furniture supports seated rests, conversations, outings and returns without traffic lanes',()=>{
  const pieces=[
    ...['site.bench','site.bench','site.picnicTable','site.table','site.shelter','sport.hoop','play.deck'].map((kind,i)=>
      ({kind,x:18+i*16,z:20,yaw:i*.57,dy:kind==='play.deck'?1.6:0,box:kind==='site.bench'?[.91,.32]:[1,1],open:kind==='site.shelter'})),
  ];
  const tile=assemble([{kind:'park',pieces,paint:[],fences:[]}],{bounds:[0,0,256,256],height:()=>0});
  tile.meta.water={spots:[{type:'beach',x:22,y:0,z:66,nx:0,nz:1}]};
  tile.meta.walks=[[[56,36],[56,48]],[[56,36],[68,36]],[[56,36],[44,36]]];
  const {crowd}=visit(tile,17,1.6);
  const seen=new Set(),stages=new Set();
  let sit=0,talk=0;
  for (let i=0;i<30*55;i++) {
    crowd.update(1/30,{vehicles:[]});
    for (const p of crowd.people) {
      const v=p.visit;
      assert.ok(v && Number.isFinite(p.x+p.y+p.z+p.yaw+p.anim[0]));
      seen.add(v.site.use);stages.add(v.stage);
      if (p.clip==='talk') talk++;
      if (p.clip==='sit' && p.fade===1) {
        assert.ok(Math.hypot(p.x-v.seat.x,p.z-v.seat.z)<.14);
        sit++;
      }
      if (v.site.use==='beach') assert.ok(p.z<64);
    }
  }
  for (const use of ['bench','table','picnic','shelter','field','play','beach','junction']) assert.ok(seen.has(use),use);
  assert.ok(sit && talk && stages.size===3);
  assert.equal(crowd.onRoad().length,0);
  crowd.dispose();
});

test('shop queues remain beside their entrance and avoid adjacent doors and obstructions',()=>{
  const door={x:29,z:10,dirX:0,dirZ:1,width:2.8};
  const {crowd}=visit({meta:{buildings:{frontage:[{kind:'retail',door}]}}},12,2);
  assert.ok(crowd.people.length);
  for (let i=0;i<1500;i++) {
    crowd.update(1/30,{vehicles:[]});
    for (const p of crowd.people) assert.ok(Math.abs(p.x-door.x)>door.width/2+.5);
  }
  crowd.dispose();
  const from={x:22,z:10},to={x:34,z:10},world={groundAt:()=>flat,colliders:()=>[]};
  assert.equal(clearTrip(world,from,to,0,[door]),false);
  world.colliders=()=>[{type:'cylinder',x:29,z:10,y0:0,y1:1,r:.09}];
  assert.equal(clearTrip(world,from,to,0),false);
  world.colliders=()=>[];
  for (const g of [{y:.9},{surface:'road'},{surface:'water'},{surface:'driveway'}]) {
    world.groundAt=x=>Math.abs(x-28)<1?{...flat,...g}:flat;
    assert.equal(clearTrip(world,from,to,0),false);
  }
});

test('a bus only collects its own queue and stays until staggered boarding completes',()=>{
  const stops=[24,56,91,125].map(x=>({type:'cylinder',kind:'sign.bus',x,z:4,y0:-.3,y1:1.2,r:.1}));
  const tile={colliders:stops,instances:stops.map(s=>row(s.kind,s.x,s.z,Math.PI))};
  const {crowd,world}=visit(tile,8,1.6);
  const pairs=stops.map(sign=>({sign,queue:crowd.people.filter(p=>p.visit.site.x===sign.x)}));
  const {sign,queue}=pairs.find(q=>q.queue.length>=2);
  const lane={id:1,length:150},index={rebuilt:1,byId:new Map([[1,lane]]),at:(l,s,o)=>Object.assign(o,{x:s,y:0,z:0,dx:1,dz:0})};
  const car={s:sign.x,lane,v:0,width:2.6,stop:{lane,s:sign.x,sign,dwell:0}};
  let calls=0;
  const board=e=>{calls++;return crowd.busBoard(e);};
  for (let i=0;i<360 && car.stop;i++) {
    serviceStop(car,index,world,1/30,board);
    crowd.update(1/30,{vehicles:[]});
    if (i===12) {
      assert.ok(queue[0].speed>0 && queue[1].speed===0);
      assert.equal(crowd.busBoard({sign,x:sign.x-1.4,y:0,z:1.55,max:3}),0);
    }
    if (i===Math.ceil((4+1.4*(queue.length-1))*30)) assert.ok(queue.every(p=>!crowd.people.includes(p)));
  }
  assert.equal(calls,1);
  assert.equal(car.boarded,queue.length);
  assert.ok(crowd.people.length && crowd.people.every(p=>p.visit.site.x!==sign.x));
  crowd.dispose();
});

test('parking trips walk both directions at human speed and release their bodies',()=>{
  const {crowd}=visit({},12,0);
  for (const [x,tx] of [[1,14],[14,1]]) {
    crowd.parkWalk({x,y:0,z:0,tx,tz:2});
    const [p]=crowd.people;
    for (let i=0;i<12*30 && crowd.people.length;i++) {
      const before=p.x;
      crowd.update(1/30,{vehicles:[]});
      assert.ok(Math.abs(before-p.x)<.06);
    }
    assert.ok(Math.abs(tx-p.x)<.16 && !crowd.people.length);
  }
  crowd.dispose();
});

test('in play the reckoning of who walks where is spread over frames, and comes to the same crowd',t=>{
  let now=0;
  t.mock.method(performance,'now',()=>now);
  // Forty walks among shops; asking what stands beside one takes 2 ms.
  const walks=Array.from({length:40},(_,k)=>({points:[[-80,0,k*4-80],[80,0,k*4-80]]}));
  const doors=Array.from({length:30},(_,k)=>({kind:'retail',door:{x:k*5-75,z:(k%8)*20-80}}));
  const town=slow=>{
    const world={network:{walks},source:{tiles:new Map([['t',{meta:{buildings:{frontage:doors}}}]])},groundAt:()=>flat,colliders:(x,z,r)=>{if (slow && r===45) now+=2;return [];}};
    const camera={position:{x:0,y:2,z:0}},crowd=createPeople({scene:new Scene(),camera,assets:{load:async()=>null},hour:()=>12,
      world,traffic:{index:{nearby:()=>[],list:[],nearest:()=>null},cars:[],visible:()=>false}});
    return {crowd,camera,step() {const a=now;crowd.update(1/30,{vehicles:[]});return now-a;}};
  };
  const one=town(true),other=town(false);
  assert.ok(one.step()>=80,'before play, all at once');
  other.step();
  let worst=0;
  for (let k=0;k<400;k++) {
    // On to new ground: every walk's surroundings are asked again.
    if (k===5) one.camera.position.x=other.camera.position.x=120;
    worst=Math.max(worst,one.step());other.step();
  }
  assert.ok(worst<=2,`${worst} ms in one frame`);
  assert.ok(one.crowd.people.length>0 && Math.abs(one.crowd.people.length-other.crowd.people.length)<=2,`${one.crowd.people.length} against ${other.crowd.people.length}`);
  one.crowd.dispose();other.crowd.dispose();
});
