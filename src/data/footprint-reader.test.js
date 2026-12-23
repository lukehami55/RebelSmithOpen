import test from 'node:test';
import assert from 'node:assert/strict';
import {footprintReader,selectBuildings} from './building-footprints.js';

test('a duplicate can contribute a wall tint only to the matching volume',()=>{
  const origin={centerLat:0,centerLon:0,mPerDegLat:1,mPerDegLon:1};
  const item=(id,x,w,tags={})=>({type:3,id,tags,geom:[{outer:[[0,x],[0,x+w],[-10,x+w],[-10,x]],holes:[]}]});
  const get=(fallback,tags={},parts=[])=>{
    const a={building:[item('a',0,20,tags)],building_part:parts};
    const q=selectBuildings([a],[{building:[fallback]}],[-5,-5,26,15],origin);
    assert.equal(q.buildings.length,1);
    assert.equal(q.buildings[0].source,'Overture');
    return q.buildings[0];
  };
  const b=item('b',.2,20,{colour:'#d3c2b0'});
  assert.equal(get(b).facadeColor,'#d3c2b0');
  assert.equal(get(b,{facade_color:'#b4a995'}).facadeColor,'#b4a995');
  const wing=item('wing',0,10,{colour:'beige',render_height:19});
  assert.equal(get(wing).facadeColor,'');
  const part=item('p',0,10,{height:20,building_id:'a'});
  const block=get(wing,{has_parts:true},[part]);
  assert.equal(block.facadeColor,'');
  assert.equal(block.parts[0].facadeColor,'#f5f5dc');
  assert.equal(get(item('loft',0,20,{colour:'gray',render_min_height:12})).facadeColor,'');
  assert.equal(get(item('tall',0,20,{colour:'gray',render_height:65}),{height:12}).facadeColor,'');
  assert.equal(get(item('bad',0,20,{colour:'not-a-color'})).facadeColor,'');
});

test('separate outlines under one record are separate buildings, wherever they are seen from',()=>{
  const origin={centerLat:40,centerLon:-90,mPerDegLat:111000,mPerDegLon:85000},at=(x,z)=>[40-z/111000,-90+x/85000];
  const block=(x,z,d=10)=>({outer:[at(x,z),at(x+d,z),at(x+d,z+d),at(x,z+d)],holes:[]});
  const item=(id,geom,tags={})=>({type:3,id,tags,geom});
  const tiles=[{building:[item('estate',[block(0,0),block(30,0),block(60,0)]),item('house',[block(0,40)])],building_part:[]}];
  const read=bounds=>new Map(selectBuildings(tiles,[],bounds,origin,{touching:true}).buildings.map(b=>[Math.round(b.box[0])+','+Math.round(b.box[1]),b]));
  const all=read([-5,-5,100,100]),one=read([55,-5,100,30]);
  assert.equal(new Set([...all.values()].map(b=>b.id)).size,4);
  assert.equal(all.get('0,40').id,'house');
  assert.ok([...all.values()].filter(b=>b.family==='estate').length===3 && all.get('30,0').id.startsWith('estate~'));
  assert.equal(one.get('60,0').id,all.get('60,0').id,'a tile that sees one block alone knows it by the same name');
  // The two pieces of an outline cut by the edge of a map tile are one building, and one with parts keeps the name they use.
  const cut=[{building:[item('hall',[block(0,0,20)])]},{building:[item('hall',[{outer:[at(15,0),at(40,0),at(40,20),at(15,20)],holes:[]}])]}];
  const hall=selectBuildings(cut,[],[-5,-5,100,100],origin).buildings;
  assert.deepEqual(hall.map(b=>[b.id,Math.round(b.area)]),[['hall',800]]);
  const parts=[item('tower',[block(2,2,5)],{building_id:'school',height:20})];
  const school=selectBuildings([{building:[item('school',[block(0,0,20),block(50,0)],{has_parts:true})],building_part:parts}],[],[-5,-5,100,100],origin).buildings;
  assert.equal(school.find(b=>b.parts).id,'school');
  assert.equal(school.length,2);
  assert.notEqual(school[0].id,school[1].id);
});

test('ownership and surroundings share projections but select independent building records',()=>{
  const origin={centerLat:0,centerLon:0,mPerDegLat:1,mPerDegLon:1},read=footprintReader(origin);
  const square=(x,d)=>[[-2,x],[-2,x+d],[-2-d,x+d],[-2-d,x]];
  const item=(id,x)=>({type:3,id,tags:{facade_color:'#bA3',roof_color:'#15c'},geom:[{outer:square(x,10),holes:[square(x+2,2)]}]});
  const tiles=[{building:[item(1,2),item(2,19)]}],own=[0,0,20,20],near=[-5,-5,40,40];
  const owned=selectBuildings(tiles,[],own,origin,{read});
  const halo=selectBuildings(tiles,[],near,origin,{read,touching:true});
  assert.deepEqual(owned,selectBuildings(tiles,[],own,origin));
  assert.deepEqual(halo,selectBuildings(tiles,[],near,origin,{touching:true}));
  assert.equal(owned.returned,1);
  assert.equal(halo.returned,2);
  assert.equal(owned.buildings[0].facadeColor,'#bbAA33');
  assert.equal(owned.buildings[0].roofColor,'#1155cc');
  assert.equal(owned.buildings[0].outer,read(tiles[0].building[0].geom[0]).outer);
  assert.equal(owned.buildings[0].holes,halo.buildings[0].holes);
  owned.buildings[0].kind='retail';
  assert.notEqual(halo.buildings[0].kind,'retail');
});
