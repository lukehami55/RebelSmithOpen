import test from 'node:test';
import assert from 'node:assert/strict';
import {corridor,etaOf,reachAside} from './arrival.js';
import {blockOf,chooseWorker,etaTo,nextSheet,restAfter,scoutSquares,setSched,wantedTiles,worstJob} from './scheduler.js';
import {tooLate} from '../data/hurry.js';
import {Turns} from './turns.js';
import {World} from './world.js';
import {Horizon} from './horizon.js';
import {Breaker,Health,NetQueue,laneOf} from '../data/net-queue.js';

const still={x:128,z:128,vx:0,vz:0},east={x:128,z:128,vx:58,vz:0};
const order=player=>wantedTiles(player,640,4).list.map(t=>t.key);

test('standing still the nearest tiles come first and the whole disc is wanted',()=>{
  const {list,beyond}=wantedTiles(still,640,4);
  assert.equal(list[0].key,'0,0');
  assert.equal(beyond.size,0);
  for (let i=1;i<list.length;i++) assert.ok(list[i].gap>=list[i-1].gap-1e-6);
  assert.ok(list.some(t=>t.key==='-2,-2'));
});

test('on the move the road ahead comes before what lies beside and behind',()=>{
  const list=order(east),at=key=>list.indexOf(key);
  assert.equal(list[0],'0,0');
  assert.ok(at('3,0')<at('0,2'),'four tiles ahead beats two to the side');
  assert.ok(at('1,0')<at('-1,0'),'ahead beats behind');
  assert.ok(at('4,0')>0,'a corridor beyond the disc');
  assert.equal(at('0,-3'),-1,'the rim of the disc is left alone at this speed');
  assert.ok(list.includes('-1,0'),'what was just passed is still wanted');
});

test('a reversal reorders at once',()=>{
  const back=order({...east,vx:-58});
  assert.ok(back.indexOf('-1,0')<back.indexOf('1,0'));
});

test('time to reach falls with approach and is finite everywhere',()=>{
  const tile=[1024,0,1280,256];
  let last=Infinity;
  for (let x=0;x<1024;x+=64) {const t=etaOf(tile,{x,z:128,vx:58,vz:0});assert.ok(t<=last);last=t;}
  assert.ok(etaOf(tile,{x:5000,z:128,vx:58,vz:0})<1000);
  assert.ok(etaTo(0,0,east)===0);
});

test('the band narrows and the corridor lengthens with speed',()=>{
  assert.equal(reachAside(640,10),640);
  assert.equal(reachAside(640,58),400);
  assert.equal(corridor(2,5),0);
  assert.ok(corridor(58,8)>corridor(20,8));
  assert.ok(corridor(300,60)<=1800);
});

test('work goes to the least busy worker, and home when that costs nothing',()=>{
  const homes=new Map([[blockOf(4,4),2]]);
  assert.equal(chooseWorker(4,4,[0,0,0],homes,3),2);
  assert.equal(chooseWorker(4,4,[0,0,1],homes,3),2);
  assert.equal(chooseWorker(4,4,[0,1,2],homes,3),0);
  assert.equal(chooseWorker(4,4,[3,3,3],homes,3),-1);
});

test('during loading a worker can start the next batch while finished tiles await installation',()=>{
  const sent=[],w=Object.assign(Object.create(World.prototype),{
    radius:640,latency:7,anchors:[],tiles:new Map(),pending:new Map(),failed:new Map(),wantedAt:new Map(),homes:new Map(),
    workers:[{postMessage:m=>sent.push(m)}],depth:2,queue:[],shelf:{take(){}},scout(){},
  });
  w.plan(still);
  assert.equal(sent.length,2);
  const finish=job=>{w.pending.get(job.key).stage='build';w.queue.push(job);};
  finish(sent[0]);
  w.plan(still);
  assert.equal(sent.length,2,'normal play still waits for installation');
  w.quick=true;
  w.plan(still);
  assert.equal(sent.length,3,'only the finished job frees a slot');
  finish(sent[1]);
  w.plan(still);
  finish(sent[2]);
  w.plan(still);
  assert.equal(sent.length,4,'at most one extra batch can wait');
  assert.equal(new Set(sent.map(m=>m.key)).size,4,'queued tiles are never requested twice');
  assert.equal(w.pending.size,4);
  assert.ok(sent.every(m=>!m.allow));
});

test('horizon workers can refill during loading without asking again for queued patches',()=>{
  const sent=[],world={quick:true,distance:[{postMessage:m=>sent.push(m)}]};
  const h=Object.assign(Object.create(Horizon.prototype),{
    world,patches:new Map(),pending:new Map(),failed:new Map(),queue:[],origin:[0,0],paintCover(){},
    install({key}){this.pending.delete(key);this.patches.set(key,{level:0,px:0,pz:0});},
  });
  h.update(128,128);
  assert.equal(sent.length,4);
  h.queue.push(...sent.slice(0,2));
  h.update(128,128);
  assert.equal(sent.length,6);
  assert.equal(new Set(sent.map(m=>m.key)).size,6);
  assert.equal(h.queue.length,1,'installation still takes one patch per frame');
});

test('only far work that is still waiting is given up',()=>{
  const jobs=[{key:'9,0',tx:9,tz:0,stage:'build'},{key:'-4,0',tx:-4,tz:0,stage:'fetch'},{key:'1,0',tx:1,tz:0,stage:'fetch'}];
  assert.equal(worstJob(jobs,east,0).key,'-4,0');
  assert.equal(worstJob([jobs[2]],east,0),null);
});

test('a failed tile rests longer each time, and is never given up',()=>{
  assert.ok(restAfter(1)<restAfter(2) && restAfter(2)<restAfter(3));
  assert.ok(Number.isFinite(restAfter(50)));
});

test('computing follows the player, one tile at a time',async()=>{
  const turns=new Turns(),ran=[],job=(tx,tz)=>({tx,tz});
  turns.player=east;
  const a=job(0,9),b=job(0,0),c=job(1,0);
  await turns.take(a);
  const waits=[turns.take(c),turns.take(b)].map((p,i)=>p.then(()=>{ran.push(i?'b':'c');turns.give(i?b:c);}));
  turns.give(a);
  await Promise.all(waits);
  assert.deepEqual(ran,['b','c']);
});

test('a tile called off while it waits leaves the line',async()=>{
  const turns=new Turns(),controller=new AbortController(),a={tx:0,tz:0},b={tx:1,tz:0,signal:controller.signal};
  await turns.take(a);
  const waiting=turns.take(b);
  controller.abort();
  await assert.rejects(waiting);
  assert.equal(turns.ready.length,0);
  turns.give(a);
});

const origin={centerLat:45,centerLon:-93,mPerDegLat:111000,mPerDegLon:78800};
const at=(x,z)=>[-93+x/78800,45-(z+256)/111000,-93+(x+256)/78800,45-z/111000];
test('requests leave in the order their ground is reached',()=>{
  const sent=[],queue=new NetQueue(job=>sent.push(job.name));
  queue.origin=origin;queue.player=east;
  const lane=queue.lane('s3.amazonaws.com');
  lane.limit=1;
  const job=(name,x,z,rank=0)=>({name,host:'s3.amazonaws.com',wants:[{geo:at(x,z),rank}]});
  const first=job('first',0,0);
  queue.add(first);
  queue.add(job('behind',-600,0));queue.add(job('far ahead',1500,0));queue.add(job('ahead',300,0));
  queue.player={...east,vx:-58};
  const done=[first];
  for (let i=0;i<3;i++) queue.done(done.at(-1));
  assert.deepEqual(sent,['first','behind','ahead','far ahead']);
});
test('a request wanted by two tiles counts for the sooner one',()=>{
  const queue=new NetQueue(()=>{});
  queue.origin=origin;queue.player=east;
  const far={wants:[{geo:at(2000,0),rank:0}]},both={wants:[{geo:at(2000,0),rank:0},{geo:at(300,0),rank:0}]};
  assert.ok(queue.score(both)<queue.score(far));
});

test('a service that answers nothing rests, longer each time, and one success clears it',()=>{
  const b=new Breaker({after:3,first:1000,most:5000});
  b.bad(0);b.bad(0);
  assert.ok(!b.resting(1));
  b.bad(0);b.bad(5);
  assert.ok(b.resting(900) && !b.resting(1001),'failures already under way do not lengthen the rest');
  b.bad(1001);
  assert.ok(b.resting(2900));
  b.ok();
  assert.ok(!b.resting(2900));
});
test('a service that refuses now and then is never rested',()=>{
  const b=new Breaker();
  for (let i=0;i<200;i++) {if (i%3) b.ok();else b.bad(i);assert.ok(!b.resting(i));}
});
test('a service is down when asked for long without one answer; slow and fitful ones are not',()=>{
  const h=new Health();
  for (let t=15000;t<24000;t+=2000) h.bad(t,t-15000);
  assert.ok(!h.down(24000));
  h.bad(26000,11000);
  assert.ok(h.down(26000) && h.due(26000) && !h.due(27000) && h.due(33000));
  h.ok(34000);
  assert.ok(!h.down(34000));
  h.bad(40000,20000);h.bad(41000,21000);h.bad(42000,22000);h.bad(43000,23000);
  assert.ok(!h.down(44000),'asked before the last answer');
  assert.ok(h.down(60000) && !h.down(300000));
});
test('what waits for a service that is down is told at once, and one goes to see',()=>{
  let now=40000;
  const sent=[],refused=[],queue=new NetQueue(j=>sent.push(j.name),{now:()=>now,refuse:j=>refused.push(j.name)}),lane=queue.lane('x.org'),job=name=>({name,host:'x.org',wants:[{geo:null,rank:0}]});
  for (let i=0;i<4;i++) lane.health.bad(39000,0);
  queue.add(job('looks'));queue.add(job('told'));
  assert.deepEqual([sent,refused],[['looks'],['told']]);
});
test('sister services on one host wait in lines of their own',()=>{
  const base='https://imagery.nationalmap.gov/arcgis/rest/services/';
  assert.notEqual(laneOf(base+'USGSNAIPImagery/ImageServer/exportImage?a=1'),laneOf(base+'USGSNAIPPlus/ImageServer/exportImage?a=1'));
  assert.equal(laneOf('https://tiles.overturemaps.org/x.pmtiles'),'tiles.overturemaps.org');
});

test('sources are sent for well beyond the tiles, along the way',()=>{
  const rest=scoutSquares(still,640),fast=scoutSquares(east,640);
  assert.ok(rest.every(s=>Math.abs(s.bx)<4 && Math.abs(s.bz)<4));
  assert.ok(fast.some(s=>s.bx===3 && s.bz===0) && !fast.some(s=>s.bx===-4));
  for (let i=1;i<fast.length;i++) assert.ok(fast[i].eta>=fast[i-1].eta);
});

test('far ground wanted for a near tile is fetched as the near tile is',()=>{
  const queue=new NetQueue(()=>{});
  queue.origin=origin;queue.player=east;
  const far={wants:[{geo:at(2600,900),rank:0}]},before=queue.score(far);
  queue.hint(at(2600,900),at(300,0));
  assert.ok(queue.score(far)<before && queue.score(far)<5);
});

test('at speed a source is given up shortly before its ground is reached, and never at rest',()=>{
  const ahead=[512,0,1024,512],far=[2560,0,3072,512];
  assert.ok(tooLate(ahead,0,{now:9000,who:east}));
  assert.ok(!tooLate(ahead,0,{now:3000,who:east}));
  assert.ok(!tooLate(far,0,{now:9000,who:east}));
  assert.ok(!tooLate(ahead,0,{now:60000,who:still}));
});

test('on a bend the country round the bend comes first',()=>{
  const bend={...east,turn:.14},right=etaTo(3,3,bend),left=etaTo(3,-3,bend);
  assert.ok(right+5<left,`${right} ${left}`);
  const list=wantedTiles({...bend},640,4).list.map(t=>t.key);
  assert.ok(list.indexOf('3,2')<list.indexOf('3,-2') || !list.includes('3,-2'));
  assert.ok(Math.abs(etaTo(3,2,{...east})-etaTo(3,-2,{...east}))<.5);
});

test('a resting service holds its line, lets go whoever can ask elsewhere, and is tried with one request',()=>{
  let now=0,alarm=null;
  const sent=[],refused=[],queue=new NetQueue(j=>sent.push(j.name),{now:()=>now,refuse:j=>refused.push(j.name),later:f=>{alarm=f;return 1;}});
  const lane=queue.lane('x.org'),job=(name,elsewhere)=>({name,host:'x.org',elsewhere,wants:[{geo:null,rank:0}]});
  for (let i=0;i<6;i++) lane.breaker.bad(now);
  queue.add(job('waits'));queue.add(job('waits too'));queue.add(job('goes',true));
  assert.deepEqual([sent,refused],[[],['goes']]);
  lane.limit=1;
  now=2100;alarm();
  assert.deepEqual(sent,['waits']);
  lane.breaker.ok();
  queue.done({host:'x.org'});
  assert.deepEqual(sent,['waits','waits too']);
});

test('by default (the published policy) the row beside the way comes before the way far ahead',()=>{
  const drone={x:128,z:128,vx:58,vz:0},{list}=wantedTiles(drone,640,8),at=key=>list.findIndex(t=>t.key===key);
  assert.ok(at('2,1')>=0 && at('2,1')<at('5,0'),'a side tile near by before a way tile far ahead');
});

test('pass 4 policy (?sched=p4): at freeway speed the way ahead comes before the country beside it, and nothing passed is asked for',()=>{
  setSched(['p4']);
  try {p4();} finally {setSched(['pub']);}
});
function p4() {
  const car={x:128,z:128,vx:40,vz:0},{list}=wantedTiles(car,640,8),at=key=>list.findIndex(t=>t.key===key);
  const way=list.filter(t=>t.way),side=list.filter(t=>!t.way);
  assert.ok(way.length && side.length);
  assert.ok(at('5,0')<at('1,2'),'a way tile far ahead before a side tile near by');
  assert.equal(at('-3,0'),-1,'behind');
  assert.ok(at('-1,0')>=0,'the tile just left');
  // On foot nothing is put off for being beside the way.
  const walk=wantedTiles({x:128,z:128,vx:1.5,vz:0},640,8).list;
  assert.ok(walk.findIndex(t=>t.key==='0,1')<walk.findIndex(t=>t.key==='3,0'));
}

test('a job beside the way gives its place to one on it at speed, never one being built',()=>{
  const car={x:128,z:128,vx:40,vz:0};
  const jobs=[{key:'1,2',tx:1,tz:2,stage:'fetch',worker:0,way:false},{key:'2,-2',tx:2,tz:-2,stage:'build',worker:1,way:false},{key:'3,0',tx:3,tz:0,stage:'fetch',worker:1,way:true}];
  assert.equal(worstJob(jobs,car,30,12,true).key,'1,2');
  assert.equal(worstJob(jobs.slice(1),car,30,12,true),null);
});

test('standing, elevation sheets are read nearest first, each once, none past the reach',()=>{
  const asked=new Set(),order=[];
  for (let s;(s=nextSheet(still,1740,asked));) {asked.add(s.key);order.push(s.key);}
  assert.equal(order[0],'0,0');
  assert.equal(new Set(order).size,order.length);
  assert.ok(order.length>=9 && order.length<=25);
  assert.equal(nextSheet(still,1740,asked),null);
});
