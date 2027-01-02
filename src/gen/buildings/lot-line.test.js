import assert from 'node:assert/strict';
import test from 'node:test';
import {clearRuns,clearRows,keptClosed,TALL} from './lot-line.js';

const wall=(len=34)=>({len,i:1,at:(s,o)=>[s,o]}),flat=()=>100;
const house=(x0,x1,height,id='n')=>({id,area:200,height,box:[x0,.1,x1,12],outer:[[x0,.1],[x1,.1],[x1,12],[x0,12]]}),near=(...list)=>()=>list;

test('a tall wall over a low neighbour stands clear from its roof up, and is closed beside one as tall',()=>{
  const size={floor:100,top:130};
  assert.deepEqual(clearRuns(near(house(-5,40,9)),flat,'me',wall(),size),[{s0:0,s1:34,y:109}]);
  assert.equal(clearRuns(near(house(-5,40,29)),flat,'me',wall(),size).length,0);
  // Half beside a low roof, half beside a tower.
  const [q,...more]=clearRuns(near(house(-5,17,9),house(17,40,40,'t')),flat,'me',wall(),size);
  assert.ok(!more.length && q.s0===0 && Math.abs(q.s1-17)<.1);
  // Its own outline and a building of few storeys are left alone.
  assert.equal(clearRuns(near(house(-5,40,29,'me')),flat,'me',wall(),size)[0].y,100);
  assert.equal(clearRuns(near(house(-5,40,5)),flat,'me',wall(),{floor:100,top:100+TALL-.1}).length,0);
});
test('windows stand in whole storeys above the roof beside them',()=>{
  for (const storeys of [5,7,9]) for (const y of [100,104,109,118]) {
    const q=clearRows(y,{floor:100,top:130,storeys});
    assert.ok(q.y0>y && q.y1===128.8 && Number.isInteger(q.rows) && (q.y1-q.y0)/q.rows>2.8 && (q.y1-q.y0)/q.rows<4.7,JSON.stringify(q));
  }
  assert.equal(clearRows(127,{floor:100,top:130,storeys:8}),null);
  // Fewer floors than storeys: the same band with fewer rows in it.
  const many=clearRows(109,{floor:100,top:130,storeys:9}),few=clearRows(109,{floor:100,top:130,storeys:9,floors:7});
  assert.ok(few.y0===many.y0 && few.y1===many.y1 && few.rows<many.rows);
});
test('few sides are kept closed',()=>{
  let n=0;for (let s=0;s<256;s++) for (let i=0;i<8;i++) n+=keptClosed(s,i);
  assert.ok(n/2048>.1 && n/2048<.18);
});
