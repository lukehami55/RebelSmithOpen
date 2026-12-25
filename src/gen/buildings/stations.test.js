import test from 'node:test';
import assert from 'node:assert/strict';
import {stationRoofs,roofLikeness} from './stations.js';
import {innkeeps} from './plan.js';
import {inRow,soloTrade,fillShops} from './shop-trades.js';

const box=(id,x,z,w,d,more={})=>{
  const ring=[[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]];
  return {kind:more.kind ?? 'pad',b:{id,kind:more.tag ?? '',name:'',outer:ring,box:[x-w/2,z-d/2,x+w/2,z+d/2],area:w*d,part:false,height:more.height ?? 0},reg:{ring},f:{area:w*d,levels:0,height:more.height ?? 0,near:{touching:0}}};
};
const pin=(x,z,more={})=>({id:'p',name:'Maverik',category:'convenience_store',kinds:[],confidence:.95,x,z,...more});

test('the slim outline beside a station\'s shop is the roof over its pumps, wherever the pin fell',()=>{
  for (const at of [[0,0],[4,30]]) {
    const roof=box('roof',0,0,59,8,{height:5.6}),shop=box('shop',4,30,31,18,{height:7}),other=box('far',90,0,40,8);
    stationRoofs([shop,roof,other],[pin(...at)],[]);
    assert.deepEqual([roof.kind,shop.kind,other.kind],['canopy','pad','pad']);
  }
});
test('a square one is known by the drive that runs under it',()=>{
  const make=()=>[box('roof',0,0,15,12),box('shop',0,26,18,12)];
  const a=make();
  stationRoofs(a,[pin(0,0)],[]);
  assert.equal(a[0].kind,'pad');
  const b=make();
  stationRoofs(b,[pin(0,0)],[{cls:'service',points:[[-30,0],[30,0]]}]);
  assert.deepEqual(b.map(r=>r.kind),['canopy','pad']);
});
test('no roof is made where one is mapped, of a tall or tagged outline, or for another trade',()=>{
  const mapped=[box('r',0,0,20,10,{kind:'canopy'}),box('s',0,24,40,9)];
  stationRoofs(mapped,[pin(0,0)],[]);
  assert.equal(mapped[1].kind,'pad');
  assert.equal(roofLikeness(box('t',0,0,40,9,{height:11}),[]),0);
  assert.equal(roofLikeness(box('t',0,0,40,9,{tag:'house'}),[]),0);
  const cafe=[box('r',0,0,40,8),box('s',0,24,20,12)];
  stationRoofs(cafe,[pin(0,0,{name:'Rosa Cafe',category:'cafe'})],[]);
  assert.equal(cafe[0].kind,'pad');
});
test('rooms let among firms do not make a hotel; an inn with a firm in it stays one',()=>{
  const t=(name,category,confidence=.95,brand='')=>({brand,food:false,place:{name,category,confidence}}),r={b:{name:''}};
  const rooms=t('Grand Rooms','lodging'),firms=[t('A','attorney'),t('B','law_firm')];
  assert.ok(!innkeeps(rooms,r,[rooms,...firms]));
  const inn=t('River Inn','hotel');
  assert.ok(innkeeps(inn,r,[inn,...firms]) && innkeeps(rooms,r,[rooms,firms[0]]));
});
test('a trade is made up only for a unit in a row, or a small shop the map calls one',()=>{
  const f={area:600,len:30,zone:{commercial:true},near:{touching:0},region:{biome:'midwest'}},b={kind:'',name:''};
  assert.equal(soloTrade({id:'a',kind:'pad',f,b}),null);
  assert.equal(soloTrade({id:'a',kind:'bigbox',f:{...f,area:4000},b}),null);
  assert.ok(Array.from({length:20},(_,i)=>soloTrade({id:`s${i}`,kind:'pad',f:{...f,area:160,len:14},b:{kind:'retail',name:''}})).filter(Boolean).length>8);
  assert.ok(inRow({kind:'strip'}) && inRow({kind:'retail',f:{near:{touching:1}}}) && !inRow({kind:'retail',f}));
  const e={i:0,b:[0,0],rx:1,rz:0,nx:0,nz:1,len:30},bays=[{s0:0,s1:15},{s0:15,s1:30}];
  assert.equal(fillShops({id:'a',kind:'retail',f,b},e,bays,new Map()).size,0);
});
