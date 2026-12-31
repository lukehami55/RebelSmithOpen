import test from 'node:test';
import assert from 'node:assert/strict';
import {publicUse} from './public-house.js';
import {planBuildings} from './plan.js';
import {generateBuildings} from './index.js';
import {regionAt} from '../../core/region.js';

const ring=[[0,0],[20,0],[20,14],[0,14]];
const rec=(o={},f={},b={})=>({kind:'house',b:{kind:'',name:'',box:[0,0,20,14],...b},reg:{ring},face:{sides:[]},
  f:{area:280,len:20,wid:14,height:4.6,levels:0,zone:{},near:{},lot:{parking:0},...f},...o});
const pin=(name,category,o={})=>({id:name,name,category,confidence:.95,x:10,z:7,...o});

test('the office of a complex, a lodge and a shop are told by the record within their walls',()=>{
  assert.equal(publicUse(rec(),[pin('Oak Bend','apartment_complex')]).use,'clubhouse');
  assert.equal(publicUse(rec({kind:'townhouse'}),[pin('Elks Lodge','social_or_community_service')]).use,'hall');
  assert.equal(publicUse(rec({},{seen:{good:true,flat:true,eave:4.2}}),[pin('Corner Freeze','ice_cream_shop')]).kind,'pad');
  assert.equal(publicUse(rec({},{},{name:'Elm Clubhouse'}),[]).kind,'civic');
});

test('a home stays a home',()=>{
  const flat={seen:{good:true,flat:true,eave:4.2}},living={zone:{residential:true},...flat};
  // A firm at its owner's address, a doubtful record, one outside the walls, one that is only a pin in a pitched house with a lawn.
  assert.equal(publicUse(rec({},living),[pin('Corner Freeze','ice_cream_shop')]),null);
  assert.equal(publicUse(rec({},flat),[pin('Corner Freeze','ice_cream_shop',{confidence:.8})]),null);
  assert.equal(publicUse(rec({},flat),[pin('Corner Freeze','ice_cream_shop',{x:30})]),null);
  assert.equal(publicUse(rec(),[pin('Corner Freeze','ice_cream_shop')]),null);
  assert.equal(publicUse(rec({},{height:10,zone:{commercial:true}}),[pin('Attic Gifts','gift_shop')]),null);
  assert.equal(publicUse(rec({},{area:480,height:10,seen:{good:true,flat:false,eave:5.5}}),[pin('Clear Glass','auto_glass_service')]),null);
  assert.equal(publicUse(rec({},flat),[pin('Bright Mobile Laundry','laundry')]),null);
  assert.equal(publicUse(rec({},flat),[pin('J. Doe Pllc','restaurant')]),null);
  assert.equal(publicUse(rec({},flat,{kind:'detached'}),[pin('Corner Freeze','ice_cream_shop')]),null);
  assert.equal(publicUse(rec({},{...flat,near:{touching:1}}),[pin('Corner Freeze','ice_cream_shop')]),null);
  assert.equal(publicUse(rec(),[]),null);
});

test('a society, an undertaker or a shop in an old house leaves it a house',()=>{
  const lot={parking:.3},low={good:true,flat:false,eave:3.2,ridge:4.8},steep={good:true,flat:false,eave:3.2,ridge:7},winged={good:true,flat:true,eave:3.7,ridge:10};
  assert.equal(publicUse(rec({},{lot,seen:low}),[pin('Hill And Son','funeral_service')]).use,'hall');
  assert.equal(publicUse(rec({},{lot,seen:low}),[pin('Corner Wines','wine_shop')]).use,'shop');
  for (const seen of [steep,winged]) for (const p of [pin('Hill And Son','funeral_service'),pin('Corner Wines','wine_shop')]) assert.equal(publicUse(rec({},{lot,seen}),[p]),null);
  assert.equal(publicUse(rec({},{lot,height:10}),[pin('Hill And Son','funeral_service')]),null);
  // No car park, no street at its door, a lawn; a record of the borough and no more; an office in one of the homes of a park.
  assert.equal(publicUse(rec(),[pin('Helping Hands','social_or_community_service')]),null);
  assert.equal(publicUse(rec({},{lot}),[pin('Borough Of','community_and_government')]),null);
  assert.equal(publicUse(rec(),[pin('Vista Estates','mobile_home_park')]),null);
});

test('a long block of two floors without a shop on record is no row of shops',()=>{
  const long=[[0,0],[42,0],[42,12],[0,12]],block=(f={},b={},o={})=>({...rec({kind:'strip',...o},{area:504,len:42,wid:12,height:7.4,...f},{box:[0,0,42,12],...b}),reg:{ring:long},face:{sides:[{green:1}]},...o});
  assert.equal(publicUse(block(),[]).kind,'apartment');
  for (const r of [block({height:5}),block({wid:18}),block({zone:{retail:true}}),block({zone:{commercial:true}}),block({},{kind:'retail'}),block({},{name:'Mill Plaza'}),block({},{},{biz:{tenants:[{text:'A'}]}})]) assert.equal(publicUse(r,[]),null);
  assert.equal(publicUse(block(),[pin('Corner Freeze','ice_cream_shop')]),null);
  assert.equal(publicUse(block({},{},{face:{sides:[{green:.2}]}}),[]),null,'a freight shed on gravel');
});

const zero={};
for (const k of ['paths','rails','water','streams','woods','land','zones','parking','pitches','pools','playgrounds','farmland','wetland','sand','golf','crossings','stops','signals','treeRows','landmarks','trees']) zero[k]=[];
const way=(id,cls,a,b)=>({id,cls,service:'',points:[a,b],box:[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0],b[0]),Math.max(a[1],b[1])],bridge:false,level:0});
/** Six attached shops, 8.6 m high, on a street whose middle is `off` m away, with `lot` mapped as a car park. */
function row(off,lot,height=8.6) {
  const buildings=Array.from({length:6},(_,k)=>({id:'s'+k,outer:[[k*9-27,-28],[k*9-18,-28],[k*9-18,0],[k*9-27,0]],holes:[],box:[k*9-27,-28,k*9-18,0],area:252,part:false,height,minHeight:0,levels:0,kind:'retail'}));
  const [a,b]=lot,parking={id:'lot',kind:'parking',outer:[[-60,a],[60,a],[60,b],[-60,b]],holes:[],box:[-60,a,60,b],area:120*(b-a)},in_=(x,z)=>x>-60 && x<60 && z>a && z<b;
  return {key:'0,0',tx:0,tz:0,bounds:[-128,-128,128,128],padded:[-192,-192,192,192],origin:{},seed:1,region:regionAt(41,-88),surfaceAt:(x,z)=>buildings.some(q=>x>q.box[0] && x<q.box[2] && z>q.box[1] && z<q.box[3])?'building':in_(x,z)?'parking':z>0 && z<4?'sidewalk':Math.abs(z-off)<5?'road':'ground',
    imagery:null,lidar:null,rawHeight:()=>100,height:()=>100,vectors:{...zero,parking:[parking],buildings,nearBuildings:buildings,addresses:[],places:[],roads:[way('r','secondary',[-160,off],[160,off])]}};
}
test('stalls at the kerb of a main street are not the car park of its shops; a real lot before a row is',()=>{
  const street=row(15,[4,10]),d=planBuildings(street);
  for (const p of d.buildings) {assert.equal(p.kind,'mainstreet');assert.ok(p.massing.storeys>=2,`${p.massing.storeys} storeys at 8.6 m`);}
  assert.deepEqual(generateBuildings(street).meta.errors,[]);
  assert.ok(planBuildings(row(38,[4,32],7.4)).buildings.every(p=>p.kind!=='mainstreet'));
});
test('a shop keeps its sign when its pin lies on the walk before the door, and a building its own name',()=>{
  const street=row(15,[4,10]);
  street.vectors.places=[{id:'x',name:'Corner Bakery',brand:'',category:'bakery',kinds:['bakery'],confidence:.95,x:-4.5,z:4.4}];
  street.vectors.buildings[0].name='Harlan Block';
  const signs=generateBuildings(street).meta.signs.map(s=>[s.id,s.text]);
  assert.ok(signs.some(([id,t])=>id==='b:s2' && t==='Corner Bakery'),JSON.stringify(signs));
  assert.ok(signs.some(([id,t])=>id==='b:s0' && t==='Harlan Block'),JSON.stringify(signs));
  assert.equal(new Set(signs.map(([,t])=>t)).size,2,'no other name');
});
