import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {towerFinish} from './finishes.js';
import {unplanned} from './far-face.js';
import {glassOdds,skinOfColour} from './tower-skin.js';
import {WALLS} from './palette.js';
import {COATED} from './shaders/coated.js';

const tower=(id,height,area,{b={},f={},...rest}={})=>({kind:'tower',era:'new',built:{year:2029,replaced:true},b:{id,...b},f:{area,wid:Math.sqrt(area),near:{},zone:{},lot:{},year:0,region:{lat:39,lon:-84},...f},massing:{height},district:{group:'midwest'},...rest});
const share=(n,make,is)=>Array.from({length:n},(_,i)=>is(towerFinish(make('t'+i)))).filter(Boolean).length/n;
const glass=f=>f.style===3;

test('glass all over is the exception, and hangs on height, plate and the year on the building itself',()=>{
  const high=share(600,id=>tower(id,180,2400),glass),less=share(600,id=>tower(id,115,2400),glass),mid=share(600,id=>tower(id,70,2400),glass),slim=share(600,id=>tower(id,180,700),glass);
  assert.ok(high>.58 && high<.78,`${high}`);
  assert.ok(less<.25 && mid<.13 && mid<less,`${less} ${mid}`);
  assert.ok(slim<high*.5,`${slim}`);
  const dated=year=>share(400,id=>tower(id,90,1800,{f:{year}}),glass);
  assert.equal(dated(1928),0);
  assert.ok(dated(1970)<.3 && dated(2012)>.58,`${dated(1970)} ${dated(2012)}`);
  const flats=year=>share(400,id=>tower(id,90,900,{b:{kind:'apartments'},f:{year}}),glass);
  assert.ok(flats(0)<.12 && flats(2015)>.4,`${flats(0)} ${flats(2015)}`);
  assert.ok(glassOdds({height:40,area:2000,lot:true})>glassOdds({height:40,area:2000}),'an office among its cars');
});

test('the years of the homes near by say nothing about a tower',()=>{
  for (let i=0;i<60;i++) {
    const a=towerFinish(tower('t'+i,120,2400)),b=towerFinish(tower('t'+i,120,2400,{era:'old',built:{year:1931,replaced:false}}));
    assert.deepEqual([a.style,a.clad,a.colour],[b.style,b.clad,b.colour]);
  }
});

test('what the map states comes before the odds',()=>{
  assert.deepEqual(['#CAC3BB','#766B67','#EDEAC5','#CACABB','#5a81a0','#476B6B','#000000','#8B4513','#FFA500','','beige'].map(skinOfColour),['stone','stone','stone','stone','glass','glass','glass','brick','brick',null,null]);
  for (let i=0;i<60;i++) {
    const pale=towerFinish(tower('t'+i,140,2400,{b:{facadeColor:'#CAC3BB'}}));
    assert.notEqual(pale.style,3);assert.ok(Math.min(...pale.colour)>.35,'pale stays pale');
    assert.equal(towerFinish(tower('t'+i,140,2400,{b:{facadeColor:'#476B6B'}})).style,3);
    assert.equal(towerFinish(tower('t'+i,60,900,{b:{facadeMaterial:'glass'}})).style,3);
    assert.ok([1,2,4].includes(towerFinish(tower('t'+i,140,2400,{b:{facadeMaterial:'glass',facadeColor:'#D2B48C'}})).style),'glass the colour of stone is a grid of stone');
    for (const facadeColor of ['#A9A9A9','#4E402C']) assert.equal(towerFinish(tower('t'+i,140,2400,{b:{facadeMaterial:'glass',facadeColor}})).style,3);
    assert.notEqual(towerFinish(tower('t'+i,140,2400,{b:{facadeMaterial:'stone'}})).style,3);
  }
});

test('a tower keeps its wall, and its neighbours seldom wear the same',()=>{
  const seen=new Map();
  for (let i=0;i<300;i++) {
    const f=towerFinish(tower('t'+i,120,2400));
    assert.deepEqual(f,towerFinish(tower('t'+i,120,2400)));
    const key=f.style+f.colour.join();seen.set(key,(seen.get(key) ?? 0)+1);
  }
  assert.ok(Math.max(...seen.values())/300<.1,'no look is a tenth of a town');
  const panes=new Set(Array.from({length:300},(_,i)=>towerFinish(tower('t'+i,140,2400))).filter(glass).map(f=>WALLS.glass.indexOf(f.colour)));
  assert.equal(panes.size,WALLS.glass.length,'every family of glass');
});

test('a block nobody has planned is guessed by the same rule',()=>{
  const b={id:'q',kind:'office',height:140,area:2400,box:[0,0,49,49],facadeColor:'#CAC3BB'};
  assert.ok(Math.min(...unplanned(b).wall)>.3);
});

test('near walls and far blocks mirror the sky by one rule, in the tone of the pane',()=>{
  const near=readFileSync(new URL('./shaders/facade.js',import.meta.url),'utf8'),far=readFileSync(new URL('../../world/horizon.js',import.meta.url),'utf8');
  for (const text of [near,far]) for (const name of ['COATED','coatGain(','coatTint(']) assert.ok(text.includes(name),name);
  assert.ok(/float coatGain/.test(COATED) && /vec3 coatTint/.test(COATED));
});
