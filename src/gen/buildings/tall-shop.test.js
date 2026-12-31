import test from 'node:test';
import assert from 'node:assert/strict';
import {tallShops,namedOnly} from './tall-shop.js';

const side=(o={})=>({len:12,party:0,width:12,street:{d:12,weight:1,score:1},green:0,nx:0,nz:1,...o});
const shop=(f={},o={},run=1,party=0)=>({kind:'pad',b:{id:'a',kind:'',name:''},biz:null,...o,
  f:{area:240,wid:14,height:5,levels:0,year:0,kind:'',x:0,z:0,zone:{},lot:{parking:0},...f},
  face:{run,chain:[],sides:[side({len:20,party}),side(),side({len:20}),side({street:null})]}});
const seen=(flat,eave,ridge)=>({good:true,flat,eave,ridge}),after=r=>{tallShops([r].flat());return [r].flat()[0].kind;};

test('a shop with room for a second floor is no box of one storey',()=>{
  assert.equal(after(shop({height:9,seen:seen(true,9,9)},{kind:'retail'},4,18)),'mainstreet');
  assert.equal(after(shop({height:6.6,levels:2},{kind:'strip'},2,18)),'mainstreet');
  assert.equal(after(shop({height:8.4,seen:seen(false,5.6,8.4)})),'house');
  assert.equal(after(shop({height:10,seen:seen(true,10,10),zone:{commercial:true}})),'office');
  assert.equal(after(shop({height:9,area:480,seen:seen(true,9,9)})),'apartment');
  const old=[0,20,40].map(x=>({...shop({x}),kind:'mainstreet'}));
  assert.equal(after([shop({height:10,seen:seen(true,10,10)}),...old]),'mainstreet');
});

test('low shops, big stores and chains keep their kind, however high their parapet',()=>{
  for (const r of [shop(),shop({height:7.8,seen:seen(true,7.8,7.8)}),shop({height:9,levels:1}),shop({height:9,area:1800}),shop({height:9,zone:{industrial:true}}),
    shop({height:9},{biz:{fuel:true}}),shop({height:9},{biz:{anchor:{brand:'mcdonalds'}}}),shop({height:9,kind:'supermarket'}),shop({height:8.4,area:500,seen:seen(false,4,8.4)})]) assert.equal(after(r),'pad');
});

test('the name the map has for a building is the name of its shop where no record lies in it',()=>{
  assert.equal(namedOnly(shop({},{b:{id:'a',kind:'retail',name:'Corner Books'}})).anchor.text,'Corner Books');
  assert.equal(namedOnly(shop({},{b:{id:'a',kind:'retail',name:'Chipotle'}})).anchor.brand,'chipotle');
  assert.equal(namedOnly(shop({},{b:{id:'a',kind:'retail',name:'Mill Plaza'}})),null);
  assert.equal(namedOnly(shop()),null);
  assert.equal(namedOnly(shop({},{biz:{tenants:[]},b:{id:'a',kind:'retail',name:'Corner Books'}})),null);
});
