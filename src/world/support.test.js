import test from 'node:test';
import assert from 'node:assert/strict';
import {boxOf,contacts,islands,meets,standing,unsupported} from './support.js';
import {isLand,matterOf,meshMatter,pieceRule} from './matter.js';
import {WALKABLE} from './surface-index.js';
import {fuelOf,heatOn,kindling,strength} from './fire-rules.js';
import {colliderKey,createLedger} from './ledger.js';

test('returning to a changed tile refreshes it and the least recent tile leaves as a unit',()=>{
  const ledger=createLedger({maxTiles:2,maxEntries:5}),a={key:'4,0'},b={key:'5,0'},c={key:'6,0'};
  ledger.tree(a,5,3,'old');
  ledger.building(b,'shed',{ring:[[1,2],[2,4],[3,2]]});
  assert.equal(ledger.entries,5);
  assert.equal(ledger.reapply(a,{}).trees[0][2],'old');
  ledger.row(c,'cone',[1,2,3]);
  assert.equal(ledger.reapply(b,{}),null);
  assert.equal(ledger.tileCount,2);
  assert.equal(ledger.entries,2);
  const packet={material:'tin',index:[0,1,2,0,1,3],position:[0,0,0,1,0,0,1,0,1,0,0,1]};
  for (let i=0;i<100;i++) ledger.triangles(c,packet,[0,1]);
  assert.equal(ledger.entries,4,'repeat edits cost nothing');
  ledger.add(c,[{},{}]);
  assert.equal(ledger.reapply(a,{}),null);
  assert.equal(ledger.entries,5);
  assert.deepEqual(ledger.gone(c.key,packet),[0,1]);
  ledger.clear();
  assert.deepEqual([ledger.entries,ledger.tileCount,ledger.events],[0,0,0]);
});

const box=(x,z,w,d,y0,y1,more={})=>({x,z,ux:1,uz:0,hu:w/2,hv:d/2,y0,y1,reach:2.5,held:false,...more});

test('a deck on four posts, a roof above it and a panel between: all stand, and fall with the posts',()=>{
  const posts=[[-.6,-.6],[.6,-.6],[.6,.6],[-.6,.6]].map(([x,z])=>box(x,z,.12,.12,0,3,{held:true}));
  const nodes=[...posts,box(0,0,1.22,1.22,1.1,1.2),box(0,0,1.8,1.8,2.9,3.6),box(0,.6,1.1,.05,1.2,2.2)],links=contacts(nodes);
  assert.deepEqual(standing(nodes,links),nodes.map(()=>true));
  assert.deepEqual(unsupported(nodes,links,new Set([0,1,2,3])).sort(),[4,5,6]);
  assert.deepEqual(unsupported(nodes,links,new Set([0])),[],'three posts still carry it');
});
test('what never stood does not fall, and a long arm on a slim post tips',()=>{
  const nodes=[box(0,0,.2,.2,0,3,{held:true}),box(9,0,1,1,5,6),box(6,0,12,.3,2.8,3,{reach:2})],links=contacts(nodes);
  assert.deepEqual(unsupported(nodes,links,new Set([0])),[]);
  assert.equal(standing(nodes,links)[2],false);
});
test('boxes turned about the upright meet by their sides, not their shadows',()=>{
  const a=box(0,0,6,.1,0,1),s=Math.SQRT1_2,b={...box(2.4,1.2,6,.1,0,1),ux:s,uz:s};
  a.r=b.r=3;
  assert.equal(meets(a,b),true);
  assert.equal(meets(a,{...box(0,1,6,.1,0,1),r:3}),false);
});
test('triangles that share corners are one island; a box knows its long side',()=>{
  const quad=(x)=>[x,0,0,x+1,0,0,x+1,1,0,x,0,0,x+1,1,0,x,1,0];
  assert.equal(islands(new Float32Array([...quad(0),...quad(5)])).length,2);
  const b=boxOf(new Float32Array([0,0,0,10,0,10,0,1,0,10,1,10]));
  assert.ok(b.hu>7 && b.hv<.01 && Math.abs(Math.abs(b.ux)-Math.SQRT1_2)<.01);
});
test('matter comes from the name first, then the kit, also for kinds never seen',()=>{
  assert.equal(matterOf('play.slideWave','metal'),'plastic');
  assert.equal(matterOf('roof.solarArray','metal'),'glass');
  assert.equal(matterOf('rural.veteranTablet','stone'),'stone');
  assert.equal(matterOf('newkit.thing','wood'),'wood');
  assert.equal(matterOf('newkit.thing'),'steel');
  assert.equal(meshMatter('recBuild','metal',1),'wood');
  assert.ok(isLand('recSurface') && isLand('waterDeep') && !isLand('waterDock') && !isLand('recBuild'));
  // Whatever the ground kit lays is walked on, never thrown.
  for (const m of WALKABLE) assert.ok(isLand(m) || m==='waterDock',m);
});
test('rules follow shape: posts hinge, small things fly, big ones break, light ones give way sooner',()=>{
  assert.equal(pieceRule('newkit.mast','metal',{w:.2,d:.2,h:6}).act,'hinge');
  assert.equal(pieceRule('newkit.box','metal',{w:.4,d:.4,h:.5}).act,'fly');
  const shed=pieceRule('yard.shed','wood',{w:3,d:2,h:2.4}),cart=pieceRule('yard.cart',null,{w:.6,d:.7,h:1.1});
  assert.equal(shed.act,'break');
  assert.ok(shed.parts>1 && shed.hp>cart.hp && shed.car>cart.car);
  assert.equal(pieceRule('lot.bollard',null,{w:.2,d:.2,h:1}).matter,'concrete');
  assert.ok(pieceRule('hydrant','metal',{w:.3,d:.3,h:.8}).jet);
  assert.equal(pieceRule('utility.cover',null,{w:.6,d:.6,h:.02}).act,'none');
});
test('fire grows, burns and ends; heat falls off, runs downwind and upward; wet wood waits',()=>{
  assert.equal(strength(0,30),0);assert.equal(strength(31,30),0);assert.ok(strength(12,30)>.7);
  const f={x:0,y:0,z:0,size:2,k:1},near=heatOn(f,{x:1.6,y:0,z:0,r:.3}),far=heatOn(f,{x:9,y:0,z:0,r:.3});
  assert.ok(near>.2 && far===0);
  assert.ok(heatOn(f,{x:2,y:0,z:0},{x:3,z:0})>heatOn(f,{x:-2,y:0,z:0},{x:3,z:0}));
  assert.ok(heatOn(f,{x:1.6,y:1.5,z:0})>heatOn(f,{x:1.6,y:-1.5,z:0}));
  assert.ok(kindling(.8)<kindling(.3) && kindling(.8,1)>kindling(.8) && kindling(0)===Infinity);
  assert.ok(fuelOf(34,99)<=150 && fuelOf(5,.1)>=7);
});
test('a tile that returns is found as it was left, whatever order its packets come in',()=>{
  const make=flip=>{
    const tris=[[0,0,0,1,0,0,0,1,0],[5,0,0,6,0,0,5,1,0]];
    if (flip) tris.reverse();
    const rows=[[1,0,1,0,1,1,1,0,1,1,1,0],[4,0,4,0,1,1,1,0,1,1,1,0]];
    if (flip) rows.reverse();
    return {key:'0,0',packets:[{material:'recBuild',position:new Float32Array(tris.flat()),index:new Uint16Array([0,1,2,3,4,5]),bounds:[0,0,0,6,1,0]}],
      instances:[{kind:'mailbox',count:2,data:Float32Array.from(rows.flat())}],colliders:[{type:'cylinder',kind:'mailbox',x:4,z:4,r:.1,y0:0,y1:1},{type:'cylinder',kind:'mailbox',x:1,z:1,r:.1,y0:0,y1:1}]};
  };
  const a=make(false),ledger=createLedger();
  ledger.row(a,'mailbox',a.instances[0].data.slice(12,24));
  ledger.triangles(a,a.packets[0],[1]);
  ledger.collider(a,a.colliders[0]);
  const b=make(true),gone=[];
  ledger.reapply(b,{erase:(p,l)=>gone.push(...l),hide:(p,o)=>{p.data[o+4]=p.data[o+5]=p.data[o+6]=0;}});
  assert.deepEqual(gone,[0]);
  assert.equal(b.instances[0].data[5],0);assert.equal(b.instances[0].data[17],1);
  assert.deepEqual(b.colliders.map(c=>Boolean(c.gone)),[true,false]);
  assert.equal(colliderKey(a.colliders[0]),colliderKey(b.colliders[0]));
});
