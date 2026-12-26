import test from 'node:test';
import assert from 'node:assert/strict';
import {finishOf} from './finishes.js';
import {districtStyle,WALL,rgb} from './style.js';

function plan(kind,building,biome='midwest',seed=12) {
  const region={biome},district=districtStyle(8,3,region,'mid');
  return {kind,b:{kind:building,id:'block'},district,model:district.models[0],reg:{box:[0,0,24,18]},front:1,
    f:{area:432,region,seed,fix:[5,9],near:{count:3},zone:{},lot:{}},massing:{height:6,storeys:1}};
}

test('a mapped public wall takes priority without changing the roof or the house palette',()=>{
  for (const kind of ['post_office','library']) {
    const p=plan('civic',kind),a=finishOf(p);
    assert.deepEqual(a,finishOf({...p,owned:false,random:()=>.02}));
    const mapped=finishOf({...p,b:{...p.b,facadeMaterial:'stone',facadeColor:'#c5c1aa'}});
    assert.equal(mapped.finish.code,WALL.stone);
    assert.deepEqual(mapped.finish.roof,a.finish.roof);
    assert.deepEqual(a.style,finishOf({...p,b:{...p.b,kind:'civic'}}).style);
  }
});

test('regional finishes vary across branches, while a campus keeps the same seed',()=>{
  const colours=new Set();
  for (let i=0;i<48;i++) {
    const p=plan('civic','library','midwest',i*1931);
    const {finish}=finishOf(p);
    assert.equal(finish.code,WALL.brick);
    assert.deepEqual(finish,finishOf({...p,b:{id:'other wing'},branch:'library'}).finish);
    colours.add(finish.colour);
  }
  assert.ok(colours.size>=5);
});

test('a small detached chapel can have white boards without a pale roof',()=>{
  const p=plan('church','church','south');
  p.worship={top:'cross'};
  const a=finishOf(p).finish;
  assert.equal(a.church.code,WALL.lap);
  assert.ok(a.church.colour.every(x=>x>.6));
  assert.deepEqual(a.church,finishOf({...p,seen:rgb('#404040')}).finish.church);
  const mapped=finishOf({...p,b:{...p.b,facadeMaterial:'brick'}}).finish;
  assert.equal(mapped.church.code,WALL.brick);
  assert.equal(finishOf({...p,b:{kind:'cathedral'}}).finish.church.code,WALL.stone);
});

test('a low sunny clinic needs measured pitch for a stone foot, with an explicit finish taking precedence',()=>{
  const p={...plan('civic','medical_clinic','florida'),clinic:true};
  assert.equal(finishOf(p).finish.skirt,undefined);
  p.obs={good:true,flat:true,eave:4};
  assert.equal(finishOf(p).finish.skirt,undefined);
  p.obs.flat=false;
  const {finish}=finishOf(p);
  assert.equal(finish.code,WALL.stucco);
  assert.ok(finish.skirt);
  assert.ok(finishOf({...plan('civic','medical_clinic','southeast'),clinic:true,obs:p.obs}).finish.skirt);
  assert.equal(finishOf({...p,obs:{...p.obs,eave:10}}).finish.skirt,undefined);
  assert.equal(finishOf({...p,b:{...p.b,facadeMaterial:'brick'}}).finish.skirt,undefined);
});

test('an office keeps its glazing grid and explicit finish, and a named hotel is not a motel',()=>{
  const p=plan('office','office');
  const glass=finishOf({...p,b:{...p.b,facadeMaterial:'glass'}}).finish;
  assert.equal(glass.style,3);
  const stone=finishOf({...p,b:{...p.b,facadeMaterial:'stone'}}).finish;
  assert.equal(stone.clad,3);
  const hotel=plan('hotel','hotel');
  assert.deepEqual(finishOf(hotel),finishOf({...hotel,brand:'known'}));
});

test('a high spire by itself does not change the sanctuary masonry',()=>{
  const p=plan('church','church','northeast');
  p.f.area=950;
  p.worship={top:'cross'};
  const a=finishOf(p).finish.church;
  p.obs={good:true,ground:10,peaks:[{y:31}]};
  assert.equal(a.code,WALL.brick);
  assert.deepEqual(finishOf(p).finish.church,a);
});
