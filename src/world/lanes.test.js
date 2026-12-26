import test from 'node:test';
import assert from 'node:assert/strict';
import {World} from './world.js';

function bare() {
  const w=Object.create(World.prototype);
  return Object.assign(w,{tiles:new Map(),openLanes:new Map(),joints:new Map(),ends:new Map(),linked:0,network:{lanes:[],links:[],walks:[],byId:new Map(),version:0},tileAt:()=>null});
}
const tile=(key,lanes,links=[],walks=[])=>({key,meta:{lanes,links,walks}});
const lane=id=>({id,points:[[0,0,1],[10,0,1]],speed:10});

test('links join lanes whichever tile comes first, and let go when one leaves',()=>{
  const a=()=>tile('a',[lane('1')],[{id:'1>2',from:'1',to:'2',points:[[10,0,1],[12,0,1]]}]),b=()=>tile('b',[lane('2')]);
  for (const order of [[a,b],[b,a]]) {
    const w=bare(),made=order.map(f=>f());
    made.forEach(t=>w.mergeLanes(t));
    const {byId}=w.network;
    assert.deepEqual(byId.get('1').next,['1>2']);
    assert.deepEqual(byId.get('1>2').next,['2']);
    const second=made.find(t=>t.key==='b');
    w.unmergeLanes(second);
    assert.deepEqual(byId.get('1>2').next,[]);
    w.mergeLanes(b());
    assert.deepEqual(byId.get('1>2').next,['2']);
    w.unmergeLanes(made.find(t=>t.key==='a'));
    assert.equal(byId.size,1);
    assert.equal(w.joints.size,0);
  }
});

test('as tiles come and go every link stands as if all links were gone through',()=>{
  const w=bare(),here=new Map();
  let seed=5;
  const random=n=>Math.floor((seed=seed*16807%2147483647)/2147483647*n),N=12;
  // Lane k lies in tile k, and links lead from it to lanes of other tiles; some lie in two tiles at once.
  const links=k=>[1,3,5].map(d=>({id:`${k}>${(k+d)%N}`,from:String(k),to:String((k+d)%N),points:[[0,0,1],[1,0,1]]}));
  const make=k=>tile('t'+k,[lane(String(k))],[...links(k),...links((k+1)%N).slice(0,1)]);
  for (let step=0;step<400;step++) {
    const k=random(N);
    if (here.has(k)) {w.unmergeLanes(here.get(k));here.delete(k);} else {const t=make(k);w.mergeLanes(t);here.set(k,t);}
    const {byId}=w.network,joints=[...byId.values()].filter(l=>l.from).map(l=>l.id).sort();
    assert.deepEqual([...w.joints.keys()].sort(),joints);
    for (const l of byId.values()) {
      const want=l.from?byId.has(l.to)?[l.to]:[]:[...w.joints.values()].filter(j=>j.from===l.id).map(j=>j.id);
      assert.deepEqual([...l.next].sort(),want.sort(),`${l.id} at step ${step}`);
    }
  }
  for (const t of here.values()) w.unmergeLanes(t);
  assert.equal(w.ends.size,0);
});

test('walks and unsettled heights leave with their tile',()=>{
  const w=bare(),t=tile('a',[{id:'x',points:[[0,0],[5,0]],speed:5}],[],[[[0,0],[4,0]],[[1,1]]]);
  w.mergeLanes(t);
  assert.equal(w.network.walks.length,1);
  assert.equal([...w.openLanes.values()].reduce((n,s)=>n+s.size,0),2);
  w.unmergeLanes(t);
  assert.equal(w.network.walks.length,0);
  assert.equal(w.openLanes.size,0);
});

test('a tile from the shelf merges as it did the first time',()=>{
  const w=bare(),t=tile('a',[{id:'q',points:[[1,2,7],[3,4,8]],speed:5}]);
  w.mergeLanes(t);
  const first=JSON.stringify(w.network.byId.get('q').points);
  w.unmergeLanes(t);
  w.mergeLanes(t);
  assert.equal(JSON.stringify(w.network.byId.get('q').points),first);
  assert.deepEqual(w.network.byId.get('q').points[0],[1,7,2]);
});
