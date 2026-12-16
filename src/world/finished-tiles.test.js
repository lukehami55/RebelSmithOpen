import test from 'node:test';
import assert from 'node:assert/strict';
import {packetKey,completePacket} from './finished-tiles.js';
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
