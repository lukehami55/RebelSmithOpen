import test from 'node:test';
import assert from 'node:assert/strict';
import {ATLAS_SIZE,COL,ROW,ICON,WORD,emblemIds,printMark,markLayout,hasMark} from './emblems.js';
import {recipeById} from './catalogue.js';
import {siteSign,signSize} from './pieces.js';
import {Face,band} from './fit.js';
import {Sink} from '../buildings/mesh.js';
import {pumpRoof} from '../buildings/plan.js';
import {rectangle} from '../../catalogue/existing/sample-site.js';
import {STRIDE} from '../../core/packets.js';

test('all 25 chain marks fit their reserved plate and use one instanced kind',()=>{
  const sink=new Sink();
  assert.equal(emblemIds.length,25);
  assert.ok(COL*2<=ATLAS_SIZE && Math.ceil(emblemIds.length/2)*ROW<=ATLAS_SIZE);
  assert.ok(ICON+WORD+15<=COL && ICON+10<=ROW);
  assert.ok(!hasMark('coffee') && !hasMark('fuel') && !hasMark('constructor'));
  for (const [i,id] of emblemIds.entries()) {
    const text=recipeById(id).text,layout=markLayout(id,text);
    const q=new Face({}).place(text,[band(0,12,3,5)],{layout,h:.94});
    assert.ok(q.k>=.6 && q.k<=1.2);
    printMark(sink,(s,y,o)=>[o,y,-s],id,q.s,q.y,.22,q.k);
    const data=sink.kinds.get('bldgEmblem');
    for (let j=data.length-STRIDE;j>=0 && data[j+7]===i;j-=STRIDE) {
      assert.ok(Math.abs(data[j+3]-Math.PI/2)<1e-6);
      assert.ok(Math.abs(-data[j+2]-q.s)+data[j+4]/2<=q.plate.hw);
      assert.ok(data[j+5]/2<=q.plate.hi);
    }
  }
  const packets=sink.output().instances;
  assert.equal(packets.length,1);
  assert.equal(packets[0].count,49);
  assert.equal(new Set(Array.from(packets[0].data).filter((_,i)=>i%STRIDE===7)).size,25);
});

test('a full size arches pylon has both faces, within the claimed height',()=>{
  const lines=[{text:"McDonald's",brand:'mcdonalds'}],size=signSize('pylon',lines);
  const sink=new Sink();
  siteSign(sink,{x:1,z:2,ground:0,dir:[1,0]},'pylon',lines);
  const packet=sink.output().instances[0];
  assert.equal(packet.count,4);
  assert.ok(size.top>7 && size.top<9);
  assert.ok(Math.abs(Math.cos(packet.data[3]-packet.data[2*STRIDE+3])+1)<1e-6);
  for (let j=0;j<packet.data.length;j+=STRIDE) {
    assert.ok(packet.data[j+1]+packet.data[j+5]/2<=size.top);
    assert.ok(packet.data[j+1]-packet.data[j+5]/2>=size.base);
  }
});

test('an untagged fuel roof needs a separate matching station and access at both ends',()=>{
  const name='Kwik Trip',b={...rectangle(32,12),kind:'commercial',name};
  const record={b,kind:'warehouse',reg:{ring:b.outer}};
  const places=[{name,brand:name,category:'gas_station',confidence:.99,x:0,z:25}];
  const roads=[-20,20].map(x=>({cls:'service',points:[[x,-8],[x,8]]}));
  assert.equal(pumpRoof(record,{places,roads}),true);
  assert.equal(pumpRoof(record,{places,roads:roads.slice(1)}),false);
  assert.equal(pumpRoof(record,{places:[{...places[0],z:1}],roads}),false);
  assert.equal(pumpRoof(record,{places:[{...places[0],name:'Shell'}],roads}),false);
  assert.equal(pumpRoof({...record,b:{...b,height:7}},{places,roads}),false);
});