import test from 'node:test';
import assert from 'node:assert/strict';
import 'fake-indexeddb/auto';
import {packetKey,completePacket,homeKeys,PacketCache} from './finished-tiles.js';
import {patches,serveWrites,tiles,WRITE_BUDGET} from './tile-store.js';
import {frameOf} from '../data/frame.js';

test('packets are private to a generator, data release, local frame, tile and generator settings',()=>{
  const {origin}=frameOf(41,-91);
  const key=(v='abc',r='v1',o=origin,k='0,1',settings={})=>packetKey(v,r,o,k,settings);
  assert.equal(key(),key('abc','v1',{...origin,name:'other label'}));
  for (const variant of [key('def'),key('abc','v2'),key('abc','v1',{...origin,centerLon:0}),
    key('abc','v1',origin,'1,0'),...['streets','roadlook','markets'].map(k=>key('abc','v1',origin,'0,1',{[k]:true}))])
    assert.notEqual(variant,key());
});

test('degraded, unstamped, staged or partially generated tiles do not persist',()=>{
  const good={degraded:[],lacks:[],meta:{timing:{},surveys:{photos:[{source:'naip',stamp:'123'}]}}};
  assert.equal(completePacket(good),true);
  for (const patch of [{staged:true},{degraded:['elevation']},{lacks:['missing']},
    {meta:{...good.meta,timing:{buildingsError:'failed'}}},{meta:{timing:{},surveys:{photos:[{source:'naip'}]}}}])
    assert.equal(completePacket({...good,...patch}),false);
});

function fixture(t) {
  const writer=new PacketCache(),sent=[],{origin}=frameOf(41,-91);
  const previous=globalThis.postMessage;
  globalThis.postMessage=(packet,transfer=[])=>sent.push(structuredClone(packet,{transfer}));
  t.after(()=>{if (previous) globalThis.postMessage=previous;else delete globalThis.postMessage;});
  function deliver(key,player={vx:0,vz:0},patch={}) {
    const data=new Uint8Array([7,8]);
    const packet={key,data,degraded:[],lacks:[],meta:{timing:{},surveys:{photos:[{source:'naip',stamp:'1'}]}},...patch};
    writer.deliver({},'release',origin,{},packet,[data.buffer],player);
    return data.byteLength;
  }
  return {writer,sent,origin,deliver};
}

test('delivery precedes the writer handoff, and the page cannot change the stored original',async t=>{
  const {writer,sent,origin,deliver}=fixture(t);
  const {port1,port2}=new MessageChannel();
  t.after(()=>{port1.close();port2.close();});
  serveWrites(port2);
  writer.attach(port1);
  let delivered;
  const post=port1.postMessage.bind(port1);
  port1.postMessage=(entry,transfer)=>{
    delivered=sent.length;
    if (delivered) sent[0].data[0]=99;
    post(entry,transfer);
  };
  const ack=new Promise(done=>port1.addEventListener('message',e=>{if (e.data.done) done();}));
  assert.equal(deliver('0,0'),0);
  assert.equal(delivered,1);
  assert.equal(writer.pending,1e6+2);
  await ack;
  assert.equal(writer.pending,0);
  const key=packetKey('','release',origin,'0,0',{});
  assert.ok(writer.keys.has(key));
  const record=await tiles.get(key);
  assert.deepEqual([...record.packet.data],[7,8]);
});

test('a slow writer, travel at speed and incomplete tiles never hold up transfer',t=>{
  const {writer,sent,deliver}=fixture(t),writes=[];
  const port={postMessage(entry,transfer){writes.push(structuredClone(entry,{transfer}));}};
  assert.equal(deliver('0,0'),0);
  writer.attach(port);
  deliver('1,0');
  deliver('2,0');
  assert.equal(writer.pending,2e6+4);
  writer.pending=WRITE_BUDGET;
  assert.equal(deliver('busy'),0);
  port.onmessage({data:{done:1e6+2}});
  assert.equal(deliver('3,0',{vx:0,vz:-58}),0);
  deliver('4,0',{vx:68,vz:0});
  deliver('5,0',undefined,{staged:true});
  deliver('6,0');
  assert.deepEqual(writes.map(e=>e.packet.key),['1,0','2,0','6,0']);
  assert.equal(sent.length,8);
  assert.ok(sent.every(packet=>packet.data[0]===7));
});

test('a failed handoff cannot report a failure after delivery or prevent the next tile',t=>{
  const {writer,sent,deliver}=fixture(t);
  writer.attach({postMessage(){throw Error('closed');}});
  assert.equal(deliver('0,0'),2);
  assert.equal(writer.port,null);
  deliver('1,0');
  assert.deepEqual(sent.map(packet=>packet.key),['0,0','1,0']);
});

test('at speed only one spare write can be pending and a full store stops further offers',t=>{
  const {writer,deliver}=fixture(t),writes=[],fast={vx:0,vz:80};
  const port={postMessage(entry,transfer){writes.push(structuredClone(entry,{transfer}));}};
  writer.attach(port);
  deliver('1,0',fast);
  deliver('2,0',fast);
  port.onmessage({data:{done:writes[0].size}});
  port.onmessage({data:{full:true}});
  assert.equal(deliver('3,0',fast),0);
  deliver('4,0');
  assert.deepEqual(writes.map(w=>[w.packet.key,w.spare]),[['1,0',true],['4,0',false]]);
});

test('writer notifications cannot unblock another sender or grow the key list without bound',t=>{
  const {writer}=fixture(t),port={};
  writer.attach(port);
  writer.pending=1e6+2;
  port.onmessage({data:{keys:['old']}});
  port.onmessage({data:{key:'new',done:false}});
  assert.equal(writer.pending,1e6+2);
  assert.deepEqual([...writer.keys],['old','new']);
  for (let i=0;i<2*(tiles.count+patches.count);i++) port.onmessage({data:{key:String(i)}});
  assert.equal(writer.keys,null);
});

test('the ground about the address is named to the writer once a visit, before its first tile',t=>{
  const {writer,origin}=fixture(t),sent=[];
  writer.attach({postMessage:m=>sent.push(m)});
  const home={x:-300,z:700},options={home},packet=key=>({key,data:1,degraded:[],lacks:[],meta:{timing:{},surveys:{photos:[{source:'naip',stamp:'1'}]}}});
  for (const key of ['-2,2','-1,2']) writer.deliver({},'release',origin,options,packet(key),[],{vx:0,vz:0});
  assert.deepEqual(sent.map(m=>Boolean(m.about)),[true,false,false]);
  assert.ok(sent[0].about.includes(sent[1].key));
  assert.equal(new Set(sent[0].about).size,sent[0].about.length);
  // A tile is home if any of it lies within the reach, and none beyond.
  const keys=homeKeys('v','r',origin,{x:128,z:128},{},300);
  assert.ok(keys.includes(packetKey('v','r',origin,'1,1',{})) && !keys.includes(packetKey('v','r',origin,'3,0',{})));
  writer.deliver({},'release',origin,{home:{x:5000,z:0}},packet('19,0'),[],{vx:0,vz:0});
  assert.equal(sent.filter(m=>m.about).length,2);
});
