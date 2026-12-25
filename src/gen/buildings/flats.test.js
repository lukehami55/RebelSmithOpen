import test from 'node:test';
import assert from 'node:assert/strict';
import {flatLook,flatBays,flatRelief} from './flats.js';
import {homeTower} from './finishes.js';
import {rng} from '../../core/rng.js';

const home=(year,o={})=>flatLook({f:{fix:[o.x ?? 0,o.z ?? 0],seed:o.seed ?? 5,len:o.len ?? 48,wid:o.wid ?? 18},built:{year,key:'k'+(o.key ?? 1)},district:{group:o.group ?? 'midwest'},massing:{storeys:o.storeys ?? 3}});
const many=(year,o={})=>Array.from({length:200},(_,key)=>home(year,{...o,key}).type);

test('buildings of one complex are of one kind, and the kinds keep to their years',()=>{
  for (let k=0;k<20;k++) assert.equal(home(1972,{key:k,seed:1}).type,home(1972,{key:k,seed:99,x:20,z:30}).type);
  assert.ok(many(1925).every(t=>t==='walkup'));
  assert.ok(!many(1990).some(t=>/walkup|block|garden/.test(t)));
  assert.ok(many(2015,{storeys:5}).filter(t=>t==='urban').length>120);
  assert.ok(many(1968,{group:'california',storeys:2,wid:11}).filter(t=>t==='gallery').length>many(1968,{storeys:2,wid:11}).filter(t=>t==='gallery').length*3);
});

test('the rooms of a wall fill it in order without lying over each other, with a hall where the walk ends',()=>{
  for (const year of [1925,1955,1972,1990,2015]) for (let key=0;key<12;key++) for (const len of [6,13,24,48,83]) for (const at of [null,len*.31]) {
    const look=home(year,{key,storeys:year>2000?5:3}),bays=flatBays(look,len,{at});
    let last=0;
    for (const b of bays) {assert.ok(b.s-b.w/2>=last-.02 && b.s+b.w/2<=len+.02,`${look.type} ${len} ${b.kind}`);last=b.s+b.w/2;}
    if (at!==null && look.type!=='gallery' && len>12) assert.ok(bays.some(b=>b.kind==='hall' && Math.abs(b.s-at)<1.6),look.type);
    for (const q of flatRelief(look,bays,len)) assert.ok(q.s1>q.s0 && !bays.some(b=>b.kind==='hall' && b.s>q.s0 && b.s<q.s1));
  }
});
test('towers people live in keep to their years: no balconies on a pre-war one, no curtain wall before 2004',()=>{
  for (let k=1;k<60;k++) {
    const draw=year=>homeTower({f:{year},district:{group:'northeast'}},60,rng(k));
    assert.equal(draw(1926).style,0);
    for (const y of [1952,1970,1995]) assert.notEqual(draw(y).style,3);
    assert.deepEqual(draw(2015),draw(2015));
  }
});
