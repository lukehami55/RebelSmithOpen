import test from 'node:test';
import assert from 'node:assert/strict';
import {NearDetail} from './near.js';
import {foldNear} from '../core/fold.js';

function detail(x,n=900) { // n quads in a row
  const p=[],nor=[],col=[],ix=[];
  for (let k=0;k<n;k++) {
    const b=p.length/3,a=x+k%50*.5;
    p.push(a,0,0,a+.5,0,0,a+.5,1,0,a,1,0);
    for (let i=0;i<4;i++) {nor.push(0,0,32767);col.push(9,9,9);}
    ix.push(b,b+1,b+2,b,b+2,b+3);
  }
  return {material:'bldgDetail',fade:[70,110],position:new Float32Array(p),normal:new Int16Array(nor),color:new Uint8Array(col),index:new Uint16Array(ix),bounds:[x,0,0,x+25,1,0],parts:[{id:'a',start:0,count:ix.length/2},{id:'b',start:ix.length/2,count:ix.length/2}]};
}
function setup() {
  const made=[],world={tiles:new Map(),destroyed:new Set(),quick:false,mesh(packet) {
    const m={userData:{packet},visible:false,frustumCulled:true,geometry:{gone:false,range:[0,Infinity],setDrawRange(a,b) {this.range=[a,b];},dispose() {this.gone=true;}}};
    made.push(m);
    return m;
  }};
  const near=new NearDetail(world),packets=[detail(600)];
  foldNear(packets);
  const tile={key:'2,0',tx:2,tz:0,packets,source:{},group:{children:[],add(m) {this.children.push(m);},remove(m) {this.children.splice(this.children.indexOf(m),1);}}};
  tile.fading=near.entries(tile);
  world.tiles.set(tile.key,tile);
  return {near,world,tile,packet:packets[0],made,at:x=>near.update(x,0,{x,y:0,z:0})};
}

test('detail comes out before it can be seen, unseen, and is put away well after',()=>{
  const {tile,packet,made,at}=setup(),full=900*6;
  at(0);
  assert.equal(made.length,0);
  at(400); // 200 m off, fades out at 110
  assert.equal(packet.index.length,full);
  assert.deepEqual(made[0].geometry.range,[0,0],'sent to the card, nothing drawn');
  at(420);
  assert.deepEqual([made[0].geometry.range[1],made[0].visible],[Infinity,false]);
  at(560);
  assert.equal(made[0].visible,true);
  at(300);
  assert.equal(tile.group.children.length,1,'not put away at once');
  at(100);
  assert.deepEqual([tile.group.children.length,packet.index.length,made[0].geometry.gone],[0,0,true]);
  at(560);
  assert.equal(made[1].visible,true);
});
test('looked at only when the eye may have crossed a bound, each packet stands as if looked at every frame',()=>{
  const a=setup(),b=setup(),{near}=b;
  let x=0,looks=0,seed=7;
  const random=()=>(seed=seed*16807%2147483647)/2147483647,{bounds}=b.packet;
  Object.defineProperty(b.packet,'bounds',{get() {looks++;return bounds;}});
  for (let k=0;k<3000;k++) {
    x+=(random()-.45)*(k%200<4?300:3);
    if (x>1200) x=0;
    if (k%500===250) {for (const s of [a,b]) for (const m of s.tile.group.children) m.visible=false;near.again(b.tile);}
    a.near.again(a.tile);a.at(x);b.at(x);
    assert.deepEqual([b.made.length,b.tile.group.children.length,b.tile.group.children[0]?.visible,b.tile.out],[a.made.length,a.tile.group.children.length,a.tile.group.children[0]?.visible,a.tile.out],'frame '+k);
  }
  assert.ok(looks<700,looks+' looks in 3000 frames');
});
test('what a tile still waits for from its worker is left alone',()=>{
  const {tile,at}=setup(),rest=tile.rest={trim:true,lanes:true};
  for (const x of [0,400,560,100]) at(x);
  assert.equal(tile.rest,rest);
  assert.deepEqual(rest,{trim:true,lanes:true});
  const {tile:whole,near,at:go}=setup();
  for (const x of [0,400,560,100]) go(x);
  near.again(whole);
  assert.ok(!('rest' in whole),'a tile that came whole waits for nothing');
});
test('what was destroyed meanwhile does not come back, and what was changed stays out',()=>{
  const {near,world,packet,at}=setup(),told=[];
  near.hooks.add((t,p)=>told.push(p));
  world.destroyed.add('a');
  at(500);
  assert.equal(packet.index[1],packet.index[0]);
  assert.notEqual(packet.index[900*3+1],packet.index[900*3]);
  assert.deepEqual(told,[packet]);
  at(0);
  assert.ok(packet.index.length>0);
});
