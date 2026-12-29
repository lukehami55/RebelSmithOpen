import test from 'node:test';
import assert from 'node:assert/strict';
import {skywayOfPath,skywayOfOutline,planSkyways,heightsOf,SKY} from './skyways.js';

const rect=(id,x0,z0,x1,z1,o={})=>({id,outer:[[x0,z0],[x1,z0],[x1,z1],[x0,z1]],holes:[],box:[x0,z0,x1,z1],area:(x1-x0)*(z1-z0),solid:true,kind:'',...o});
const A=rect('a',-40,-20,-10,20),B=rect('b',10,-20,40,20),road={id:'r',cls:'tertiary',points:[[0,-80],[0,80]],box:[0,-80,0,80],bridge:false,level:0};
const walk=(points,o={})=>({id:'w',cls:'footway',bridge:true,level:1,points,...o});

test('a bridge walk from one building into another is a skyway; one that comes down to the street is not',()=>{
  const q=skywayOfPath(walk([[-14,0],[14,0]]),[A,B]);
  assert.ok(q && q.s1-q.s0>18 && q.s1-q.s0<22 && q.from==='a' && q.to==='b');
  assert.equal(skywayOfPath(walk([[-14,0],[14,0],[14,40],[14,60]]),[A,B]),null);
  assert.equal(skywayOfPath(walk([[-5,0],[5,0]]),[A,B]),null);
  assert.equal(skywayOfPath(walk([[-14,0],[14,0]],{bridge:false}),[A,B]),null);
});

test('a narrow outline drawn across a street from wall to wall is a skyway, not a building',()=>{
  const s=rect('s',-10.3,-2,10.3,2);
  const q=skywayOfOutline(s,[A,B,s],[road]);
  assert.ok(q && Math.abs(q.width-4)<.01);
  assert.equal(skywayOfOutline(rect('s2',-10.3,-2,10.3,2),[A,B],[]),null);
  assert.equal(skywayOfOutline(rect('k',-12,-8,12,8),[A,B],[road]),null);
  const tile={vectors:{paths:[],roads:[road],buildings:[A,B,s],nearBuildings:[A,B,s],built:[A,B,{...s}]}};
  const list=planSkyways(tile);
  assert.equal(list.length,1);
  assert.ok(!tile.vectors.buildings.some(b=>b.id==='s') && tile.vectors.built.find(b=>b.id==='s').solid===false);
});

test('a narrow outline between two halls is a link bridge where a walk runs right through under it',()=>{
  const s=rect('s',-10.3,-2,10.3,2),foot=points=>({id:'f',cls:'footway',bridge:false,level:0,points});
  assert.ok(skywayOfOutline(s,[A,B,s],[],[foot([[0,-40],[0,40]])]));
  // One that ends inside leads to a door; one along it passes by; a low roof is a covered walk.
  assert.equal(skywayOfOutline(s,[A,B,s],[],[foot([[0,-40],[0,0]])]),null);
  assert.equal(skywayOfOutline(s,[A,B,s],[],[foot([[-9,-4],[9,-4]])]),null);
  assert.equal(skywayOfOutline({...s,height:3.4},[A,B,s],[],[foot([[0,-40],[0,40]])]),null);
});

test('a skyway clears a truck on the street under it',()=>{
  const h=heightsOf({points:[[-11,0],[11,0]],level:1,top:0},{height:(x)=>100+x*.05,lidar:null});
  assert.ok(h.floor-SKY.deck>=100+11*.05+SKY.clear-1e-9 && h.roof-h.floor>3);
});
