import test from 'node:test';
import assert from 'node:assert/strict';
import {joinWall,leaveRows,readStreetWall,reopen,shopSide} from './street-wall.js';
import {joinStreet} from './blockface.js';
import {markStorage} from './special.js';
import {goesRound} from './corner-shop.js';
import {tradeOf} from './trades.js';

/** A building w m wide, its front in the middle at x, d m from the centre line (z=0) of a street; way 1: south of it, -1: north. */
function lot(x,o={},f={},trade=1) {
  const {w=10,d=12,way=1,deep=24,weight=1.15,cross=null,...rest}=o,wall=(x,z,nx,nz,len,street)=>({x,z,nx,nz,len,width:len,party:0,lot:false,green:0,street});
  return {kind:'mainstreet',b:{part:false,id:`${x}/${way}`,kind:'',name:''},biz:null,...rest,
    f:{area:w*deep,len:deep,wid:w,x,z:way*(d+deep/2),kind:'',parts:false,year:0,levels:0,height:7,zone:{},seen:{good:true,flat:true},near:{gap:1,houses:0},lot:{parking:0},fill:1,...f},reg:{frame:{angle:0},ring:[[x-w/2,way*d],[x+w/2,way*d],[x+w/2,way*(d+deep)],[x-w/2,way*(d+deep)]]},
    face:{trade,run:1,chain:[],sides:[wall(x,way*d,0,-way,w,{d,weight,cls:'primary',score:1}),wall(x+w/2,way*(d+deep/2),1,0,deep,cross),wall(x,way*(d+deep),0,way,w,null),wall(x-w/2,way*(d+deep/2),-1,0,deep,null)]}};
}
/** Shops on both sides, 12 m from axis to axis, with a place left open at x=0. */
const street=(n=4)=>[1,-1].flatMap(way=>Array.from({length:2*n+1},(_,i)=>(i-n)*12).filter(x=>x || way<0).map(x=>lot(x,{way})));
const among=(o,f,trade,n)=>{const r=lot(0,{kind:'house',...o},f,trade);joinWall([r,...street(n)]);return r.kind;};

test('what stands in the wall of a shopping street is a shop, whatever it was taken for',()=>{
  for (const kind of ['house','townhouse','apartment','civic','office','pad','retail','warehouse']) assert.equal(among({kind}),'mainstreet',kind);
  // The map's word for what is sold there, a gap to the neighbours, the shade of the trees and a car park next door do not keep it out.
  assert.equal(among({kind:'civic'},{kind:'medical'}),'mainstreet');
  assert.equal(among({kind:'house'},{},0),'mainstreet');
  assert.equal(among({kind:'office'},{lot:{parking:.3},zone:{residential:true}}),'mainstreet');
  assert.equal(among({kind:'civic',biz:{anchor:{brand:'pharmacy'}}}),'mainstreet');
});

test('homes, set back or pitched or in their own zone, and buildings of a use of their own stay',()=>{
  assert.equal(among({},{},1,1),'house','too few shops about it');
  assert.equal(among({d:19},{},1),'house','a front yard before it');
  assert.equal(among({},{seen:{good:true,flat:false}},.4),'house');
  assert.equal(among({},{zone:{residential:true}},.4),'house');
  assert.equal(among({},{near:{gap:12}},0),'house');
  for (const kind of ['church','school','courthouse','post_office','library','garage','industrial']) assert.equal(among({kind:'civic'},{kind}),'civic',kind);
  for (const o of [{campus:{on:true}},{wharf:'working'},{biz:{fuel:true}}]) assert.equal(among({kind:'pad',...o}),'pad');
  assert.equal(among({kind:'office'},{height:30}),'office');
});

test('a theatre among shops is one of them under any roof, a small or low room of that name is not',()=>{
  const hall=(f,b='Bijou Theatre',near={gap:0})=>among({kind:'civic',b:{part:false,id:'h',kind:'entertainment',name:b}},{kind:'entertainment',area:600,len:40,height:12,seen:{good:true,flat:false},near,...f},0);
  assert.equal(hall({}),'mainstreet');
  assert.equal(hall({area:200,len:20}),'civic');
  assert.equal(hall({height:5}),'civic');
  assert.equal(hall({},'Bijou Hall'),'civic');
  assert.equal(hall({},'Bijou Theatre',{gap:12}),'civic','by itself under a gable');
  // With a lane beside it, where a shop would be left alone.
  const lane={near:{gap:3},seen:{good:true,flat:true}};
  assert.equal(hall(lane),'mainstreet');
  assert.equal(hall(lane,'Bijou Hall'),'civic');
});

test('a building that touches nothing stays what it was; one wall to wall or close beside another joins',()=>{
  const at=(gap,o={},f={})=>among({kind:'pad',...o},{near:{gap,houses:0},...f});
  for (const gap of [2,3.3,12,40]) assert.equal(at(gap),'pad',`${gap} m`);
  for (const gap of [0,.4,1.4]) assert.equal(at(gap),'mainstreet',`${gap} m`);
  // Under a pitched roof, or with cars about it, only wall to wall.
  const pitched={seen:{good:true,flat:false}};
  assert.equal(at(1,{},pitched),'pad');
  assert.equal(at(1,{kind:'retail'},{seen:null}),'retail');
  assert.equal(at(1,{kind:'office'},{lot:{parking:.4}}),'office');
  assert.equal(at(0,{kind:'retail'},pitched),'mainstreet');
});

test('a large or high block that shares no wall is no shop of the row, unless something is sold there for certain',()=>{
  const at=(f,run=1,trade=0)=>{const r=lot(0,{kind:'office'},{near:{gap:1,houses:0},...f},trade);r.face.run=run;joinWall([r,...street()]);return r.kind;};
  assert.equal(at({}),'mainstreet');
  assert.equal(at({area:1800}),'office');
  assert.equal(at({height:13.2}),'office');
  assert.equal(at({levels:3}),'office');
  assert.equal(at({area:1800,height:13.2},3),'mainstreet','wall to wall with others');
  assert.equal(at({area:1800,height:13.2},1,1),'mainstreet','shops in it');
});

test('a chain keeps the building of its kit, also wall to wall in a row; a trade without one is a front of the row',()=>{
  const at=(brand,gap)=>among({kind:'pad',biz:{anchor:{brand}}},{near:{gap,houses:0}});
  for (const brand of ['papajohns','starbucks','subway']) for (const gap of [0,1,3.3]) assert.equal(at(brand,gap),'pad',`${brand} ${gap}`);
  assert.equal(at('pharmacy',0),'mainstreet');
});

test('what left the rows with a business in it gets the windows of a shop, a public building does not',()=>{
  const of=(category,o={},f={})=>{const r={left:true,kind:'civic',f:{kind:'',area:400,...f},biz:{tenants:[{place:{category,confidence:.9}}]},...o};reopen(r);return r.kind;};
  assert.equal(of('dance_studio'),'pad');
  assert.equal(of('dance_studio',{kind:'office'},{area:700}),'retail');
  for (const c of ['fire_station','police_station','post_office','library','theatre_venue','medical_clinic']) assert.equal(of(c),'civic',c);
  assert.equal(of('dance_studio',{left:false}),'civic');
  assert.equal(of('dance_studio',{biz:null}),'civic');
  assert.equal(of('dance_studio',{},{kind:'courthouse'}),'civic');
});

test('a low business by itself is no row of shops; an old block, one in a row or in a shopping street is',()=>{
  const alone=(o,f,was='pad',others=[],run=1)=>{const r=lot(0,{weight:.92,...o},{height:5,near:{gap:40,houses:0},...f});r.face.run=run;leaveRows([r,...others],new Map([[r,was]]));return r;};
  assert.equal(alone().kind,'pad');
  assert.equal(alone().front,null);
  assert.equal(alone({},{height:9.5}).kind,'mainstreet','two storeys at the walk');
  assert.equal(alone({},{height:0,levels:2}).kind,'mainstreet');
  assert.equal(alone({},{height:0}).kind,'mainstreet','nobody measured it');
  assert.equal(alone({d:19},{height:9.5}).kind,'pad','set back');
  assert.equal(alone({},{height:9.5,seen:{good:true,flat:false}},'office').kind,'office','pitched');
  assert.equal(alone({},{},'pad',[],2).kind,'mainstreet','it touches another');
  assert.equal(alone({},{near:{gap:2,houses:0}}).kind,'mainstreet','close beside another');
  const back=n=>Array.from({length:n},(_,i)=>lot(i*12,{way:-1,d:26}));
  assert.equal(alone({},{},'pad',back(2)).kind,'pad');
  assert.equal(alone({},{},'pad',back(3)).kind,'mainstreet','shops round the corner');
  assert.equal(alone({},{},'pad',street(5)).kind,'mainstreet','among shops');
  assert.equal(alone({weight:1.15}).kind,'mainstreet','at the walk of a main road');
  assert.equal(alone({weight:1.15,d:18}).kind,'pad','a forecourt before it');
  assert.equal(alone({weight:1.15,w:7}).kind,'pad','the end of a shed');
  // What it was before the rows were settled comes back; a kind that only rows have becomes a shop on its lot, a large one a store.
  assert.equal(alone({},{},'office').kind,'office');
  assert.equal(alone({},{},'mainstreet').kind,'pad');
  assert.equal(alone({w:30},{},'mainstreet').kind,'retail');
  assert.equal(alone({},{},'house').kind,'pad');
  assert.equal(alone({},{seen:{good:true,flat:false}},'house').kind,'house');
});

test('a street of homes with a shop or two is no shopping street, on either side of it',()=>{
  const homes=[1,-1].flatMap(way=>[-4,-3,-2,-1,0,1,2,3,4].map(i=>lot(i*12,{way,kind:'rowhouse'},{},0)));
  homes[1].kind=homes[12].kind='mainstreet';joinWall(homes);
  assert.equal(homes.filter(r=>r.kind==='mainstreet').length,2);
  // Shops over the way do not make shops of the homes on this side.
  const facing=[1,-1].flatMap(way=>[-4,-3,-2,-1,0,1,2,3,4].map(i=>lot(i*12,{way,kind:way>0?'rowhouse':'mainstreet'},{},way>0?0:1)));
  joinWall(facing);
  assert.ok(facing.slice(0,9).every(r=>r.kind==='rowhouse'));
});

test('the first pass speaks for the second, and then it ends; the order of the records does not matter',()=>{
  const row=()=>[lot(0,{kind:'house'},{},.5),lot(12,{kind:'office'},{},.6),...street(4).filter(r=>r.f.x!==12 || r.f.z<0)],a=row(),b=row();
  joinStreet(a);joinStreet(b.reverse());
  assert.deepEqual(a.map(r=>r.kind),b.reverse().map(r=>r.kind));
  assert.equal(a[0].kind,'mainstreet');assert.equal(a[0].front,0);assert.equal(a[0].zero,true);
});

test('on a corner of two such streets the shops go on round it',()=>{
  const cross={d:10,weight:.92,cls:'residential',score:1},r=lot(0,{cross}),x=5+10;
  const side=[1,-1].flatMap(way=>[-1,1,2,3,4].map(i=>{const q=lot(0),z=24+i*12;q.b.id=`s${way}${i}`;Object.assign(q.face.sides[0],{x:x-way*10,z,nx:way,nz:0,street:{d:10,weight:.92,cls:'residential',score:1}});return q;}));
  readStreetWall([r,...side,...street()]);
  const s=r.face.sides[1],p={b:{kind:'',name:''},biz:null,massing:{storeys:2},seed:7},wide={...r.face.sides[0],width:14};
  assert.ok(shopSide(s));
  assert.ok(goesRound(p,{...s,side:1},wide));
  // One business in a narrow old block has its glass in front and brick down the side; two businesses, or one floor, are another matter.
  assert.ok(!goesRound(p,{...s,side:1},r.face.sides[0]));
  assert.ok(goesRound({...p,biz:{tenants:[{},{}]}},{...s,side:1},r.face.sides[0]));
  assert.ok(goesRound({...p,massing:{storeys:1}},{...s,side:1},r.face.sides[0]));
  assert.ok(!goesRound(p,{...s,lined:null,side:1},r.face.sides[0]));
});

test('deep shops wall to wall are no rows of rented units, though such a firm is near',()=>{
  const row=party=>[-10,0,10].map(x=>{const r=lot(x,{kind:'retail',deep:40},{height:4,fill:1});r.face.run=3;for (const i of [1,3]) r.face.sides[i].party=party;return r;}),firm=[{category:'self_storage_facility',kinds:[],name:'Units',x:60,z:20}];
  const shops=row(38),units=row(0);
  markStorage(shops,firm);markStorage(units,firm);
  assert.ok(shops.every(r=>r.kind==='retail' && !r.storage));
  assert.ok(units.every(r=>r.kind==='warehouse' && r.storage));
});

test('the low bank is not made of a tall one; a low one among shops is a bank to look at, no row of shop windows',()=>{
  const bank=(o={},height=5.5)=>tradeOf({b:{kind:'',name:''},kind:'office',f:{area:600,height},massing:{storeys:1},biz:{tenants:[{place:{category:'bank',kinds:['bank'],confidence:.9}}]},...o});
  assert.equal(bank(),'bank');
  assert.equal(bank({massing:{storeys:4}},16),'');
  assert.equal(bank({},12),'');
  assert.equal(bank({kind:'mainstreet'}),'bank');
  assert.equal(bank({kind:'mainstreet',massing:{storeys:3}},10.9),'');
});

test('one business that fills a building by itself keeps it; close beside another or wall to wall it is a front of the row',()=>{
  const biz=(category,n=1,o={})=>{const t={text:'x',brand:'',place:{id:'x',name:'First of Somewhere',category,kinds:[],confidence:.95},...o};return {anchor:null,tenants:Array(n).fill(t)};};
  const at=(b,gap,kind='pad')=>among({kind,biz:b},{near:{gap,houses:0}});
  for (const c of ['bank','credit_union','dentist','medical_clinic','post_office']) {
    assert.equal(at(biz(c),12),'pad',c);
    assert.equal(at(biz(c),0),'mainstreet',c+' wall to wall');
    assert.equal(at(biz(c),1),'mainstreet',c+' close beside another');
  }
  assert.equal(at(biz('bank',2),1),'mainstreet','two firms in it');
  for (const c of ['gift_shop','cafe','restaurant','hair_salon']) assert.equal(at(biz(c),1),'mainstreet',c);
  const weak=biz('dentist');weak.tenants[0].place.confidence=.5;
  assert.equal(at(weak,1),'mainstreet','an unsure record');
});
