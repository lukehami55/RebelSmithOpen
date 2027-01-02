import * as THREE from 'three';
import {compute,scheduleEvidence} from '../data/evidence-work.js';
import {sharedRead} from '../data/requests.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {corridor,etaOf,reachAside} from './arrival.js';
import {blockOf,chooseWorker,etaTo,nextSheet,overfull,restAfter,scoutSquares,setSched,wantedTiles,worstJob} from './scheduler.js';
import {tooLate} from '../data/hurry.js';
import {breathe,Turns} from './turns.js';
import {World} from './world.js';
import {StreamStats,coverage} from './stream-stats.js';
import {createLedger} from './ledger.js';
import {Group} from 'three';
import {Reveal} from './reveal.js';
import {NearDetail} from './near.js';
import {Stages} from './stages.js';
import {Shelf} from './anchors.js';
import {Horizon} from './horizon.js';
import {lookOf} from './entry.js';
import {Breaker,Health,NetQueue,laneOf,failed} from '../data/net-queue.js';

const still={x:128,z:128,vx:0,vz:0},east={x:128,z:128,vx:58,vz:0};
const order=player=>wantedTiles(player,640,4).list.map(t=>t.key);

test('a loop past the packet shelf restores changed objects before the first reveal',()=>{
  const ledger=createLedger(),seen=[];
  const w=Object.assign(Object.create(World.prototype),{
    epoch:1,region:{},quick:true,failed:new Map(),pending:new Map(),wantedAt:new Map(),tiles:new Map(),
    destroyed:new Set(),restorers:new Set(),listeners:new Set(),spill:new Map(),root:new Group(),
    joints:new Map(),ends:new Map(),linked:0,openLanes:new Map(),network:{byId:new Map(),walks:[],version:0},stream:new StreamStats(),
    shelf:new Shelf({bytes:50000,count:1}),ground:{release(){}},
    instancer:{add(key,packets,tile) {seen.push([key,packets[0].data[4],!!tile.colliders[0].gone]);},remove(){}},
  });
  w.reveal=new Reveal(w);w.near=new NearDetail(w);w.stages=new Stages(w);
  const off=w.onRestore(tile=>ledger.reapply(tile,{hide:(p,i)=>p.data.fill(0,i+4,i+7)}));
  const visit=tx=>{
    const key=tx+',0',x=tx*256+128;
    w.pending.set(key,{at:0,worker:-1});
    w.install({key,epoch:1,tx,tz:0,bounds:[x-128,0,x+128,256],cover:{size:1,data:new Uint8Array(4)},meta:{},meshes:[],
      instances:[{kind:'cone',count:1,data:Float32Array.of(x,0,80,0,1,1,1,0,0,0,0,1)}],
      colliders:[{kind:'cone',type:'cylinder',x,z:80,y0:0,y1:1,r:.3}]});
    w.drain(still,0);
    return w.tiles.get(key);
  };
  const home=visit(0);
  ledger.collider(home,home.colliders[0]);
  ledger.row(home,'cone',home.instances[0].data);
  w.drop(home.key);
  w.drop(visit(4).key);
  assert.ok(!w.shelf.has(home.key));
  visit(0);
  assert.deepEqual(seen,[['0,0',1,false],['4,0',1,false],['0,0',0,true]]);
  off();
  assert.equal(w.restorers.size,0);
});

test('a pending scout frees the worker, then waits its turn again without losing the result',async()=>{
  const turns=new Turns(),a={tx:0,tz:0},b={tx:1,tz:0},reply=Promise.withResolvers();
  await turns.take(a);
  const other=turns.take(b),read=turns.read(a,reply.promise,()=>{});
  await other;
  assert.equal(turns.running,b);
  reply.resolve(17);
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(turns.running,b);
  assert.equal(turns.ready.length,1);
  turns.give(b);
  assert.equal(await read,17);
  assert.equal(turns.running,a);
  const next=turns.take(b);
  assert.equal(await turns.read(a,Promise.resolve(23),()=>{}),23);
  assert.equal(turns.running,a);
  turns.give(a);
  await next;
  turns.give(b);
});

test('the loading queue drains in stable priority order while play separates listeners',()=>{
  const log=[],queue=[2,1,-1,0].map(tx=>({key:String(tx),tx,tz:0,trace:{here:[]}}));
  const w=Object.assign(Object.create(World.prototype),{queue,tiles:new Map(),listeners:[(_,t)=>log.push('add '+t.key)],
    install(t) {log.push(t.key);this.fresh=t;this.tiles.set(t.key,t);}});
  w.drain(still,0);
  assert.deepEqual(log,['0']);
  w.drain(still,Infinity);
  assert.deepEqual(log,['0','add 0','1','add 1','-1','add -1','2','add 2']);
});

test('first control, installed coverage, unresolved lanes and later frames are separate',()=>{
  const stream=new StreamStats(),world=Object.assign(Object.create(World.prototype),{
    focus:[128,128],radius:300,tiles:new Map(),network:{lanes:[{points:[[128,1,128],[178,NaN,128]]}]}});
  world.tiles.set('0,0',{index:{},shown:true});
  stream.start(world,100,6100);
  for (const key of world.needed(...world.focus)) world.tiles.set(key,{index:{},shown:true});
  world.network.lanes[0].points[1][1]=4;
  stream.start(world,100,9000);
  assert.deepEqual(coverage(world),{groundRadius:300,roadRadius:300});
  stream.frame(9100,9101);stream.frame(9117,9121);
  stream.active=false;stream.frame(9135,9138);
  stream.active=true;stream.frame(30000,30003);
  const r=stream.report();
  assert.equal(r.firstControlMs,6000);
  assert.deepEqual(r.atControl,{groundRadius:128,roadRadius:50});
  assert.deepEqual([r.frames,r.frameP95,r.worldP95],[1,17,4]);
});

test('long frames retain bounded workload samples for the frame that actually stalled',()=>{
  const stream=new StreamStats(),renderer={info:{programs:[],render:{calls:123,triangles:999}},domElement:{width:800,height:600}};
  stream.firstControlMs=1;stream.startTime=100;
  for (let k=0;k<42;k++) {
    stream.frame(100+60*k,100+60*k+k,renderer);
    renderer.info.programs.push({});
  }
  const {stalls,over50}=stream.report();
  assert.equal(over50,41);
  assert.equal(stalls.length,32);
  assert.deepEqual(stalls.at(-1),{ms:2460,frameMs:60,worldMs:40,programsAdded:1,triangles:999,calls:123,pixels:480000});
});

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

test('while the player waits the nearest tiles get a worker each, handed on once, and only before their sources are here',()=>{
  const job=(key,worker,gap,stage='fetch')=>({key,worker,gap,stage,at:0}),moved=new Set();
  const jobs=[job('a',0,0),job('b',0,40),job('c',0,300),job('d',1,90),job('e',2,120)];
  const next=(list=jobs,n=3)=>{const o=overfull(list,n,moved);return o && [o.job.key,o.worker];};
  assert.deepEqual(next(),['b',2],'before one further off, which waits behind it there');
  assert.deepEqual(next(jobs,4),['b',3],'to the one with nothing');
  jobs[1].worker=2;moved.add('b');
  assert.equal(next(),null,'the three nearest have one each');
  assert.deepEqual(next(jobs,4),['e',3]);
  jobs[4].stage='evidence';
  assert.equal(next(jobs,4),null);
  assert.deepEqual(next(jobs,5),['c',3]);
  const late=[job('a',0,0,'build'),job('b',0,40,'evidence'),job('c',1,90,'build')];
  assert.equal(next(late,2),null,'no worker without work');
  assert.deepEqual(overfull(late,3,moved),{job:late[1],worker:2,race:true},'it lies behind one that is being built');
  assert.equal(overfull(late,3,new Set(['race b'])),null,'once');
  late[0].stage='evidence';
  assert.equal(overfull(late,3,moved),null);
  assert.equal(chooseWorker(4,4,[0,1,2],new Map([[blockOf(4,4),1]]),3),1);
  assert.equal(chooseWorker(4,4,[0,1,2],new Map([[blockOf(4,4),1]]),3,0),0,'then neighbours need not go to one worker');
});

test('a tile two workers have goes to the one that begins to build it first',()=>{
  const told=[[],[]],workers=told.map(t=>({postMessage:m=>t.push(`${m.type} ${m.key}`)}));
  const begin=()=>{
    told.forEach(t=>{t.length=0;});
    const w=Object.assign(Object.create(World.prototype),{workers,leaving:[],pending:new Map(),failed:new Map(),decodes:[],lags:[],queue:[],epoch:1,mend:{},stages:{receive:()=>false}});
    w.pending.set('1,1',{key:'1,1',tx:1,tz:1,worker:0,stage:'evidence',at:0});
    w.handOn(w.pending.get('1,1'),1,0,true);
    assert.deepEqual(told,[[],['load 1,1']]);
    return w;
  };
  const say=(w,k,type,stage)=>w.receive({type,stage,key:'1,1',epoch:1},workers[k]),now=w=>{const p=w.pending.get('1,1');return [p.worker,p.stage,w.leaving.length];};
  let w=begin();
  say(w,1,'stage','evidence');say(w,1,'stage','build');
  assert.deepEqual(now(w),[1,'build',0]);
  assert.deepEqual(told,[['cancel 1,1'],['load 1,1']]);
  w=begin();
  say(w,1,'stage','fetch');say(w,0,'stage','build');
  assert.deepEqual(now(w),[0,'build',0]);
  assert.deepEqual(told,[[],['load 1,1','cancel 1,1']]);
  w=begin();
  say(w,1,'failed');
  assert.deepEqual(now(w),[0,'evidence',0],'the first still has it');
  assert.equal(w.failed.size,0);
  w=begin();
  say(w,0,'failed');
  assert.deepEqual(now(w),[1,'sent',0]);
  w=begin();
  say(w,1,'tile');
  assert.deepEqual(told[0],['cancel 1,1'],'found ready made');
  assert.equal(w.queue.length,1);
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

test('while the player waits, the tiles they wait for have the line and the workers to themselves until they are made',()=>{
  const sent=[],w=Object.assign(Object.create(World.prototype),{
    radius:640,latency:7,anchors:[],tiles:new Map(),pending:new Map(),failed:new Map(),wantedAt:new Map(),homes:new Map(),
    workers:[{postMessage:m=>m.type==='load' && sent.push(m)},{postMessage:m=>m.type==='load' && sent.push(m)}],depth:3,queue:[],shelf:{take(){}},scout(){},
    quick:true,cancel(p){this.pending.delete(p.key);},
  });
  w.plan(still);
  assert.equal(sent.length,6,'nothing is known of the first view yet');
  const [kept]=sent;
  w.awaited=new Set([kept.key,'2,1']);
  w.plan(still);
  assert.deepEqual([...w.pending.keys()].sort(),[kept.key,'2,1'].sort());
  for (const p of w.pending.values()) p.stage='evidence';
  w.plan(still);
  assert.equal(w.pending.size,2,'they are being made: every core is theirs');
  for (const p of w.pending.values()) p.stage='done';
  w.plan(still);
  assert.equal(w.pending.size,6,'they are made: the others may ask');
  w.pending.clear();
  w.failed.set(kept.key,{count:2,at:performance.now()});w.failed.set('2,1',{count:2,at:performance.now()});
  w.plan(still);
  assert.equal(w.pending.size,6,'a tile that fails holds nobody up');
});

test('far country behind a first view waits until the player is in; what stands in for tiles does not',()=>{
  const sent=[],world={quick:true,look:lookOf({x:128,z:128,yaw:2},60,1.6),distance:Array.from({length:60},()=>({postMessage:m=>m.type==='horizon' && sent.push(m.key)}))};
  const h=Object.assign(Object.create(Horizon.prototype),{
    world,patches:new Map(),pending:new Map(),failed:new Map(),failedAt:new Map(),unseen:new Set(),sketches:new Map(),queue:[],origin:[0,0],paintCover(){},
  });
  h.update(128,128);
  const shown=h.shown(128,128,world.look),all=new Set([...h.needed(128,128,3000),...h.needed(128,128,14000,1)]);
  assert.ok(shown.size<all.size*.6,`${shown.size} of ${all.size}`);
  assert.deepEqual([...new Set(sent)].filter(k=>!shown.has(k)),[]);
  assert.ok([...h.needed(128,128,300)].every(k=>shown.has(k)),'also behind them');
  // They may start some way from the address the rings lie about: nothing is waited for that is not asked for.
  const start=lookOf({x:300,z:-90,yaw:2.4},60,1.6);
  assert.ok([...h.shown(128,128,start)].every(k=>all.has(k)));
  assert.ok([...h.needed(300,-90,300)].every(k=>h.shown(128,128,start).has(k)));
});

test('a tile handed on keeps its photographs under way: the first worker lets go only once the second has asked, and says no more of it',()=>{
  const sent=[[],[]],workers=[0,1].map(i=>({postMessage:m=>sent[i].push(m.type+' '+m.key)}));
  const world=Object.assign(Object.create(World.prototype),{
    radius:300,latency:0,anchors:[],reserved:null,beyond:new Set(),wantedAt:new Map(),failed:new Map(),tiles:new Map(),pending:new Map(),lags:[],decodes:[],stages:{receive:()=>false},
    workers,depth:3,queue:[],shelf:{take(){}},scout(){},homes:new Map(),origin:{},epoch:1,quick:true,look:null,cancels:[],idles:0,leaving:[],
    awaited:new Set(['0,0','1,0']),stats(){},
  });
  for (const [key,tx] of [['0,0',0],['1,0',1]]) world.pending.set(key,{key,tx,tz:0,gap:tx*128,worker:0,at:performance.now(),stage:'fetch'});
  const player={x:128,z:128,vx:0,vz:0};
  world.plan(player);
  assert.deepEqual(sent,[[],['load 1,0']]);
  world.receive({type:'stage',epoch:1,key:'1,0',stage:'evidence'},workers[0]);
  assert.equal(world.pending.get('1,0').stage,'sent','not what the first has come to');
  world.receive({type:'failed',epoch:1,key:'0,1',message:''},workers[0]);
  world.plan(player);
  assert.deepEqual(sent,[[],['load 1,0']]);
  world.leaving[0].at-=6000;
  world.plan(player);
  assert.deepEqual(sent,[['cancel 1,0'],['load 1,0']]);
  // Made by the first in that moment after all: the other stops, and one packet is put in.
  world.leaving.push({key:'1,0',worker:0,at:performance.now()});
  world.receive({type:'tile',epoch:1,key:'1,0'},workers[0]);
  assert.deepEqual(sent[1],['load 1,0','cancel 1,0']);
  assert.equal(world.queue.length,1);
});

test('horizon workers can refill during loading without asking again for queued patches',()=>{
  const sent=[],world={quick:true,distance:[{postMessage:m=>m.type==='horizon' && sent.push(m)}]};
  const h=Object.assign(Object.create(Horizon.prototype),{
    world,patches:new Map(),pending:new Map(),failed:new Map(),failedAt:new Map(),unseen:new Set(),sketches:new Map(),queue:[],origin:[0,0],paintCover(){},
    install({key}){this.pending.delete(key);this.patches.set(key,{level:0,px:0,pz:0});},
  });
  h.update(128,128);
  assert.equal(sent.length,4);
  h.queue.push(...sent.slice(0,2));
  h.update(128,128);
  assert.equal(sent.length,6);
  assert.equal(new Set(sent.map(m=>m.key)).size,6);
  assert.equal(h.queue.length,0,'nobody watches yet: as many are put in as the frame allows');
  h.world.quick=false;
  h.queue.push(...sent.slice(2,4));
  h.update(128,128);
  assert.equal(h.queue.length,1,'in play one a frame');
});

test('behind the loading screen idle tile workers make distant patches too; busy ones, and any in play, do not',()=>{
  const sent=[[],[],[]],port=k=>({postMessage:m=>m.type==='horizon' && sent[k].push(m)});
  const world={quick:true,distance:[port(0)],workers:[port(1),port(2)],pending:new Map([['0,0',{key:'0,0',worker:0}]]),queue:[]};
  const h=Object.assign(Object.create(Horizon.prototype),{
    world,patches:new Map(),pending:new Map(),failed:new Map(),failedAt:new Map(),unseen:new Set(),sketches:new Map(),queue:[],origin:[0,0],paintCover(){},
  });
  h.update(128,128);
  assert.deepEqual(sent.map(m=>m.length),[4,0,2],'the first tile worker has a tile in hand');
  assert.equal(new Set(sent.flat().map(m=>m.key)).size,6);
  world.queue.push({key:'0,0'});
  h.update(128,128);
  assert.deepEqual(sent.map(m=>m.length),[4,2,2],'its tile is made and only waits to be put in');
  h.pending.clear();
  world.quick=false;world.queue.length=0;world.pending.clear();
  h.update(128,128);
  assert.deepEqual(sent.map(m=>m.length),[8,2,2],'in play the far workers alone');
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

test('at half time a worker rests after a piece as long as the piece took, and is called back at once',async()=>{
  let now=1000,alarm=null;
  const turns=new Turns({clock:()=>now,alarm:(f,ms)=>{alarm={f,at:now+ms};return 1;}}),a={tx:0,tz:0},b={tx:1,tz:0};
  turns.ease(true);
  await turns.take(a);
  turns.take(b);
  now+=30;
  turns.give(a);
  assert.equal(turns.running,null);
  assert.equal(alarm.at,now+30);
  now+=30;alarm.f();
  assert.equal(turns.running,b);
  now+=5000;
  const back=turns.pause(b);
  await breathe();await breathe();
  assert.equal(turns.running,null);
  assert.equal(alarm.at,now+1000,'a long piece is not paid for with a longer rest than a second');
  turns.ease(false);
  await back;
  assert.equal(turns.running,b);
  turns.give(b);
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

test('a flight deadline reaches pending worker turns and shared survey requests, then expires',async()=>{
  const player={...still,deadlines:new Map([['10,0',.2]])};
  const turns=new Turns(),busy={tx:0,tz:0},near={tx:2,tz:0},landing={tx:10,tz:0};
  turns.player=player;
  await turns.take(busy);
  const first=turns.take(near),second=turns.take(landing);
  turns.give(busy);
  assert.equal(turns.running,landing);
  turns.give(landing);await Promise.all([first,second]);turns.give(near);
  const q=new NetQueue(()=>{}),photo=at(4096,512),job={wants:[{geo:photo,rank:1}]};
  q.player=player;q.origin=origin;
  const old=q.score(job);
  for (let i=0;i<50;i++) q.hint(photo,at(2560,0));
  assert.equal(q.score(job),1.2);
  assert.equal([...q.hints.values()][0].length,1);
  q.player=still;
  assert.ok(q.score(job)>1.2 && q.score(job)<old);
});

test('a survey sheet inherits the earliest flight deadline across all its tiles, excluding padding',()=>{
  const q=new NetQueue(()=>{});
  q.origin=origin;
  const sheet=[-93+(2048-32)/78800,45-(1024+32)/111000,-93+(3072+32)/78800,45+32/111000];
  const deadlines=new Map([['7,0',0],['8,0',.4],['11,3',.2]]);
  q.player={...still,deadlines};
  assert.equal(q.need(sheet),.2);
  const many=new Map(deadlines);
  for (let i=0;i<30;i++) many.set(`${i},-1`,.1);
  q.player={...still,deadlines:many};
  assert.equal(q.need(sheet),.2);
  q.player={...still,deadlines,waited:true};
  assert.equal(q.need(sheet),0,'while someone waits, its apron counts: the tile beside it is not made without it');
  q.player=still;
  assert.ok(q.need(sheet)>.4);
});

test('while the player waits, the far country about them goes before the points of their tiles, a shore it is read for with it',()=>{
  const q=new NetQueue(()=>{}),at=(x,z,d=100)=>[-93+(x-d)/78800,45-(z+d)/111000,-93+(x+d)/78800,45-(z-d)/111000];
  q.origin=origin;
  const look=lookOf({x:128,z:128,yaw:0},60,1.6),job=(geo,rank)=>({wants:[{geo,rank}]}),points=job(at(128,300),2),behind=job(at(128,-400),-12),shore=job(at(128,-3000),-12),far=job(at(128,-5000),14);
  q.player={...still,look,waited:true,deadlines:new Map([['0,1',-38]])};
  assert.ok(q.score(behind)<q.score(points) && !q.forFar(behind));
  assert.ok(q.score(shore)>q.score(points) && q.forFar(shore) && q.forFar(far));
  q.hint(shore.wants[0].geo,behind.wants[0].geo);
  assert.ok(q.score(shore)<q.score(points) && !q.forFar(shore));
  q.player={...still,look,deadlines:q.player.deadlines};
  assert.ok(q.score(behind)>q.score(points),'they are in: what lies behind them waits');
});

test('a 500 mile route bounds scheduler history and reopens the starting area',()=>{
  // Exercise the real planner with immediate, empty responses instead of
  // making tens of thousands of requests to live survey services.
  const w=Object.assign(Object.create(World.prototype),{
    radius:640,latency:7,anchors:[],tiles:new Map(),pending:new Map(),failed:new Map(),wantedAt:new Map(),homes:new Map(),
    workers:Array.from({length:4},()=>({postMessage(){}})),depth:3,queue:[],shelf:{take(){}},
    scouted:new Set(),sheets:new Set(),scouts:[{postMessage(){}}],drop(k){this.tiles.delete(k);}
  });
  const visit=(x,vx)=>{
    const player={x,z:128,vx,vz:0};
    w.scoutAt=-Infinity;w.scouting=w.sheeting=0;
    w.plan(player);
    for (const [key,t] of w.pending) {
      w.tiles.set(key,{...t,degraded:[]});
      w.wantedAt.delete(key);
    }
    w.pending.clear();
    assert.ok(w.tiles.size<200 && w.wantedAt.size<150);
    assert.ok(w.homes.size<=256 && w.scouted.size<=256 && w.sheets.size<=128);
  };
  for (let i=0;i<=3150;i++) visit(128+i*256,i%8?58:0);
  assert.equal(w.tiles.has('0,0'),false);
  assert.equal(w.scouted.has('0,0'),false);
  visit(128,0);
  assert.ok(w.tiles.has('0,0') && w.scouted.has('0,0'));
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
test('the pieces of the street map go by two names of their bucket, each piece always by the same',async()=>{
  const {byName,laneLimit}=await import('../data/net-queue.js'),{overtureUrl}=await import('../data/sources.js');
  const url=overtureUrl('2026-12-16.0','base'),hosts={},range=i=>`bytes=${i*7919}-${i*7919+16383}`;
  for (let i=0;i<600;i++) {
    const named=byName(url,range(i));
    assert.equal(named,byName(url,range(i)));assert.equal(new URL(named).pathname,new URL(url).pathname);
    hosts[new URL(named).host]=(hosts[new URL(named).host] ?? 0)+1;
  }
  assert.deepEqual(Object.keys(hosts).sort(),['overturemaps-extras-us-west-2.s3.amazonaws.com','overturemaps-extras-us-west-2.s3.us-west-2.amazonaws.com']);
  assert.ok(Object.values(hosts).every(n=>n>240),JSON.stringify(hosts));
  assert.equal(laneLimit('prd-tnm.s3.amazonaws.com'),6);
  assert.equal(byName('https://example.org/a',range(1)),'https://example.org/a');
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

test('a photograph is given up by the time left to its ground, at any speed',()=>{
  const box=gap=>[128+gap,0,384+gap,256],at=(vx,more)=>({x:128,z:128,vx,vz:0,...more}),late=(gap,vx,now,more)=>tooLate(box(gap),0,{now,from:0,who:at(vx,more)});
  // Twelve seconds of way are left to make the tile in, in town, on a fast road and faster still.
  for (const v of [14,26,40]) {assert.ok(late(v*10,v,7000),`${v} m/s`);assert.ok(!late(v*10,v,5000));assert.ok(!late(Math.max(300,v*14),v,60000));}
  // Slowly nearing the next tile it has longer, but not for ever.
  assert.ok(!late(200,5,10000));
  assert.ok(late(200,5,16000));
  // Who stands still waits for what is beside them, not for what they stand on, unless the loading screen is up.
  assert.ok(!late(30,0,60000));
  assert.ok(late(-100,0,7000));
  assert.ok(!late(-100,0,60000,{waited:true}));
  // Heights are given up only at speed, as ever.
  assert.ok(!tooLate(box(50),0,{now:9000,who:at(14)}));
});

test('on a bend the country round the bend comes first',()=>{
  const bend={...east,turn:.14},right=etaTo(3,3,bend),left=etaTo(3,-3,bend);
  assert.ok(right+5<left,`${right} ${left}`);
  const list=wantedTiles({...bend},640,4).list.map(t=>t.key);
  assert.ok(list.indexOf('3,2')<list.indexOf('3,-2') || !list.includes('3,-2'));
  assert.ok(Math.abs(etaTo(3,2,{...east})-etaTo(3,-2,{...east}))<.5);
});

test('who would rather have the resting service waits out its first short rest, never the longer ones',()=>{
  let now=0;
  const refused=[],queue=new NetQueue(()=>{},{now:()=>now,refuse:j=>refused.push(j.name),later:()=>1});
  const lane=queue.lane('x.org'),job=name=>({name,host:'x.org',elsewhere:3000,wants:[{geo:null,rank:0}]});
  for (let i=0;i<6;i++) lane.breaker.bad(now);
  queue.add(job('hiccup'));
  assert.deepEqual(refused,[]);
  now=2100;lane.waiting.length=0;lane.breaker.bad(now);
  queue.add(job('outage'));
  assert.deepEqual(refused,['outage']);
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

test('a shared decode inherits its nearest active client and never holds a turn for I/O',async()=>{
  const turns=new Turns(),busy={},ran=[],pending=new Map(),gate=Promise.withResolvers();
  const client=tx=>{
    const c=new AbortController();
    scheduleEvidence(c.signal,turns,{tx,tz:0});
    return c;
  };
  const first=client(8),next=client(0),middle=client(3);
  const read=c=>sharedRead(pending,'map',c.signal,async signal=>{
    await gate.promise;
    return compute(signal,()=>ran.push('map'));
  });
  const a=read(first);
  await turns.take(busy);
  const b=compute(middle.signal,()=>ran.push('laser'));
  gate.resolve();
  await Promise.resolve();
  await Promise.resolve();
  assert.equal(turns.ready.length,2);
  const c=read(next);
  first.abort();
  await assert.rejects(a);
  turns.give(busy);
  await Promise.all([b,c]);
  assert.deepEqual(ran,['map','laser']);
  assert.equal(turns.running,null);
});

test('a cancelled or throwing evidence step leaves the next tile runnable',async()=>{
  const turns=new Turns(),busy={},c=new AbortController();
  scheduleEvidence(c.signal,turns,{tx:1,tz:0});
  await turns.take(busy);
  const queued=compute(c.signal,()=>assert.fail('cancelled work'));
  c.abort();
  await assert.rejects(queued);
  turns.give(busy);
  const live=new AbortController();
  scheduleEvidence(live.signal,turns,{tx:2,tz:0});
  await assert.rejects(compute(live.signal,()=>{throw Error('invalid file');}),/invalid file/);
  assert.equal(await compute(live.signal,()=>42),42);
  assert.equal(turns.running,null);
});

test('both scouts follow the same ETA order with one owner per source',()=>{
  for (const player of [east,{...east,vx:-58},{...east,road:[[128,128],[128,1400]]}]) {
    const sent=[[],[]],scouts=sent.map(log=>({postMessage:m=>log.push(m)}));
    const w=Object.assign(Object.create(World.prototype),{radius:640,scoutAt:0,scouts,pending:new Map(),scouted:new Set(),scouting:0});
    w.scout(player,500);
    assert.ok(sent[0].every(m=>m.part==='photos') && sent[1].every(m=>m.part==='land'));
    const coords=list=>list.map(({bx,bz})=>[bx,bz]);
    assert.deepEqual(coords(sent[0]),coords(sent[1]));
    const eta=sent[0].map(({bx,bz})=>etaOf([bx*512,bz*512,(bx+1)*512,(bz+1)*512],player));
    assert.ok(eta.length>5);
    assert.deepEqual(eta,[...eta].sort((a,b)=>a-b));
  }
});

test('cancelling a paused decode wakes a tile already waiting to build',async()=>{
  const turns=new Turns(),c=new AbortController(),decode={tx:0,tz:0,signal:c.signal},build={tx:1,tz:0};
  await turns.take(decode);
  const next=turns.take(build),paused=turns.pause(decode);
  c.abort();
  await assert.rejects(paused);
  assert.equal(turns.running,build);
  await next;
  turns.give(build);
});
test('while the player waits, the shelved files of all services share one line, soonest first; the rest are not held',()=>{
  const sent=[],queue=new NetQueue(j=>sent.push(j.name)),origin={centerLat:40,centerLon:-88,mPerDegLat:111000,mPerDegLon:85000};
  const job=(name,host,m)=>({name,host,wants:[{geo:[-88+m/85000,40,-88+m/85000,40],rank:0}]});
  queue.origin=origin;queue.share.at=3;
  queue.tell({x:0,z:0,vx:0,vz:0,waited:true});
  const far=[900,800,700,600,500].map(m=>job(`far${m}`,'s3-us-west-2.amazonaws.com',m)),near=[10,20].map(m=>job(`near${m}`,'prd-tnm.s3.amazonaws.com',m));
  for (const j of far) queue.add(j);
  for (const j of near) queue.add(j);
  queue.add(job('photo','imagery.geoplatform.gov/x',5));
  assert.deepEqual(sent,['far900','far800','far700','photo']);
  queue.done(far[0]);queue.done(far[1]);queue.done(far[2]);
  assert.deepEqual(sent.slice(4),['near10','near20','far500']);
  // In: every lane has its own connections again.
  queue.tell({x:0,z:0,vx:0,vz:0});
  assert.equal(sent.at(-1),'far600');
  for (let i=0;i<9;i++) queue.share.came(5e5,200);
  assert.equal(queue.share.at,12);
  for (let i=0;i<99;i++) queue.share.came(5e5,4000);
  assert.equal(queue.share.at,8);
});
test('the line is idle only when next to nothing is under way and no file waits',()=>{
  const queue=new NetQueue(()=>{}),job=host=>({host,wants:[{geo:null,rank:0}]}),jobs=Array.from({length:4},()=>job('a.amazonaws.com'));
  assert.ok(queue.idle);
  for (const j of jobs.slice(0,3)) queue.add(j);
  queue.add(job('elevation.nationalmap.gov'));
  assert.ok(queue.idle,'a slow service leaves the line to others');
  queue.add(jobs[3]);
  assert.ok(!queue.idle);
  queue.done(jobs[0]);
  assert.ok(queue.idle);
});
test('while the player waits photographs are asked for all at once, heights twice as many, and one owed for long once more',()=>{
  const sent=[],queue=new NetQueue(j=>sent.push(j)),job=(rank,host='imagery.geoplatform.gov/NAIP')=>({host,wants:[{geo:null,rank}]});
  for (let i=0;i<38;i++) queue.add(job(0));
  assert.equal(sent.length,6);
  assert.ok(!queue.twice(sent[0]) && !queue.keeps(sent[0]),'not while playing');
  queue.tell({x:0,z:0,vx:0,vz:0,waited:true});
  assert.equal(sent.length,36);
  assert.ok(!queue.twice(sent[0]),'others are still waiting for their first turn');
  for (const j of sent.slice(0,2)) queue.done(j);
  assert.equal(sent.length,38);
  assert.ok(queue.twice(sent[5]));
  queue.add(job(5));queue.add(job(5));
  assert.equal(queue.lane(sent[0].host).waiting.length,2);
  assert.ok(queue.twice(sent[5]),'one wanted sooner than those in line goes before them');
  assert.ok(!queue.twice(job(100)),'nobody waits for this one');
  queue.lane(sent[0].host).second=16;
  assert.ok(!queue.twice(sent[5]),'so many repeats at a time');
  assert.ok(queue.keeps(sent[5]),'one under way is seen through');
  const drawn=sent.length,heights='elevation.nationalmap.gov/3DEP';
  for (let i=0;i<14;i++) queue.add(job(0,heights));
  assert.equal(sent.length-drawn,2*queue.lane(heights).limit);
  assert.ok(!queue.keeps(sent.at(-1)));
});
test('a patch that comes into the picture is there bit by bit, and covers the far ring once it is there whole',()=>{
  const p={key:'0:3,-2',level:0,px:3,pz:-2,coming:1000},h=Object.assign(Object.create(Horizon.prototype),{patches:new Map([[p.key,p]]),arriving:[p],uniforms:{coming:{value:Array.from({length:4},()=>new THREE.Vector4())}}});
  h.come(1450);
  assert.deepEqual(h.uniforms.coming.value[0].toArray(),[3,-2,1024,.5]);
  h.come(1950);
  assert.deepEqual([h.arriving.length,p.coming,h.dirty,h.uniforms.coming.value[0].z],[0,0,true,0]);
});

test('on the way down into the car a finished tile far off waits, one close by or half put in does not',()=>{
  const at=(tx,tz)=>({tx,tz}),put=(w,x=0,z=0)=>World.prototype.putOff.call(w,x,z),far=at(3,0),near=at(1,0);
  assert.equal(put({hushed:true,fresh:null,queue:[far]}),true);
  assert.equal(put({hushed:true,fresh:null,queue:[far,near]}),false);
  assert.equal(put({hushed:true,fresh:{},queue:[far]}),false);
  assert.equal(put({hushed:false,fresh:null,queue:[far]}),false);
});
test('a question given up after a moment says nothing about its service; one that was given time does',()=>{
  const late=new DOMException('late','TimeoutError');
  assert.equal(failed(late,3500),false);
  assert.equal(failed(late,12000),true);
  assert.equal(failed(new TypeError('no line'),3500),true);
});
