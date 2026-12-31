import test from 'node:test';
import assert from 'node:assert/strict';
import {buildForm} from '../vegetation/forms.js';
import {cropTag,cdlCrop} from '../../data/crop-tags.js';
import {readFields,stripes,pivotCircle} from './read-field.js';
import {farmObjects} from './read-farm.js';
import {readCemetery,stoneGrid} from './read-cemetery.js';
import {aircraft,readAir} from './read-air.js';
import {area,at,inside,owns,rect} from './layout.js';
import {planPivot,planField} from './plan-field.js';
import {planAir} from './plan-air.js';
import {readShore} from './read-shore.js';
import {planRural,generateRural} from './index.js';
import {createRuralPrototypes} from './pieces.js';
import {rural} from '../../catalogue/rural.js';
import {sownYearly} from '../farm/sown.js';
import {CLASS,fieldFinish} from '../ground/cover.js';

const shape=(w,l)=>area(rect(0,0,0,w,l));
const tile=(sites=[],im=null,bounds=[-128,-128,128,128])=>({vectors:{sites},bounds,padded:bounds,imagery:im,rawHeight:(x,z)=>8+x*.005+z*.01,height:(x,z)=>8+x*.005+z*.01,surfaceAt:()=> 'ground',region:{}});
const photo=(l,ndvi=.35)=>({color:(x,z)=>{const v=l(x,z);return [v,v,v];},ndvi:()=>ndvi});
const site=(kind,w,l,raw={})=>({...shape(w,l),id:'example',kind,type:'area',cls:kind,raw});
test('CDL identifies grapes, triticale and orchards and rejects developed land',()=>{
  assert.equal(cdlCrop(69),'vineyard');assert.equal(cdlCrop(205),'grain');assert.equal(cdlCrop(75),'orchard');assert.equal(cdlCrop(122),null);
  assert.equal(cropTag({class:'farmland'},{crop:'soybeans'}),'soybean');assert.equal(cropTag({class:'cemetery'}),null);
});
test('rotated canopy rows have a measurable period, isolated boundaries and flat turf do not',()=>{
  const yaw=.54,L=(x,z)=>116+40*Math.cos((x*Math.cos(yaw)-z*Math.sin(yaw))*2*Math.PI/4);
  const p=stripes(L,0,0,0,2,8);assert.ok(p.confidence>.85);assert.ok(Math.abs(p.yaw-yaw)<.09);assert.equal(p.across,4);
  assert.equal(stripes(()=>105,0,0,.4,2,6).across,null);assert.equal(stripes(x=>x>0?160:60,0,0,0,2,8).across,null);
});
test('full and three-quarter circles build a continuous apparatus and a rectangular field has none',()=>{
  const arc=Array.from({length:53},(_,i)=>[40+145*Math.cos(i/52*Math.PI*1.5),-3+145*Math.sin(i/52*Math.PI*1.5)]);
  const c=pivotCircle([...arc,[40,-3]]);assert.ok(c);assert.ok(Math.abs(c.r-145)<.01);
  assert.equal(pivotCircle(rect(0,0,.77,300,470)),null);
  const r=planPivot({...c,id:'x',shape:area([...arc,[40,-3]])});assert.equal(r.pieces.filter(p=>p.kind==='rural.pivotSpan').length,3);assert.equal(r.pieces.at(-1).kind,'rural.endGun');
});
test('a tilled field uses stable rows, observes holes, and adjacent owners keep different centres',()=>{
  const p=site('farm',260,230,{crop:'corn'});p.holes=[rect(0,0,0,20,32)];
  const o={id:p.id,shape:p,box:p.box,crop:'corn',yaw:0,across:.76,along:4,growth:1};
  const t=tile(),r=planField(o,t);assert.ok(r.pieces.length>6);
  assert.ok(r.pieces.every(q=>!owns([-10,-16,10,16],q.x,q.z)));
  for (const sign of [-1,1]) {
    const box=sign<0?[-130,-115,0,115]:[0,-115,130,115],half=planField({...o,box},t);
    assert.deepEqual(half.pieces,r.pieces.filter(p=>owns(box,p.x,p.z)));
  }
});
test('an interior farm tile fills the whole parcel within the row bundle budget',()=>{
  const t=tile(),o={id:'parcel',shape:shape(600,600),box:t.bounds,crop:'corn',yaw:0,across:.76,growth:1};
  const r=planField(o,t),size=r.pieces[0].foot[1]/.98;
  assert.ok(r.pieces.length>=1250 && r.pieces.length<=1450);
  const rows=new Map();
  for (const p of r.pieces) {if (!rows.has(p.x)) rows.set(p.x,[]);rows.get(p.x).push(p.z);}
  for (const zs of rows.values()) {
    zs.sort((a,b)=>a-b);assert.ok(zs[0]<-118 && zs.at(-1)>118);
    for (let j=1;j<zs.length;j++) assert.ok(Math.abs(zs[j]-zs[j-1]-size)<1e-7);
  }
  for (const k of ['corn','grain','soybean','sorghum','vineyard','hay','cotton','vegetable']) {
    const {near,far}=buildForm(k);assert.ok(near.triangles>=250 && near.triangles<=640,k);
    assert.ok(far.triangles>=20 && far.triangles<=80,k);
  }
});
test('surveys on opposite sides of a USDA parcel share one row bearing',()=>{
  const field={...shape(600,540),id:'csb-field',csb:true,kind:'farm',cls:'grain'};
  const im=photo((x,z)=>125+35*Math.cos((x<0?x:z)*1.7));
  const bearings=[[-256,-256,0,0],[0,0,256,256]].map(box=>{
    const t=tile([],im,box);t.cropBoundaries=[field];
    return new Set(readFields(t).out.map(o=>o.yaw));
  });
  assert.equal(bearings[0].size,1);assert.deepEqual(bearings[0],bearings[1]);
});
test('repeated white dots support a burial grid; featureless turf and a single stripe do not',()=>{
  const grid=(x,z)=>Math.hypot(x-Math.round(x/2.1)*2.1,z-Math.round(z/2.8)*2.8)<.41?210:84;
  const g=stoneGrid(grid,0,0);assert.ok(g.confidence>.4);assert.ok(g.cross>.3);assert.equal(g.bright,1);
  const cemetery=site('cemetery',80,80);cemetery.raw={cemetery:'military'};
  const dim=(x,z)=>Math.hypot(x-Math.round(x/2.1)*2.1,z-Math.round(z/2.8)*2.8)<.55?122:72;
  const plots=readCemetery(tile([cemetery],photo(dim)),cemetery);assert.ok(plots.some(p=>p.veteran));
  assert.equal(stoneGrid(()=>120,0,0).confidence,0);assert.equal(stoneGrid(x=>Math.abs(x)<1?180:84,0,0).confidence,0);
});
test('a bright cross on an apron qualifies, a marking stripe, roof rectangle and plain apron do not',()=>{
  const p=site('air',60,60),base=80;
  for (const [L,hit] of [[(x,z)=>Math.abs(x)<.7 && Math.abs(z)<4.1 || Math.abs(z)<.8 && Math.abs(x)<4.5,true],[(x,z)=>Math.abs(x)<1 && Math.abs(z)<20,false],[(x,z)=>Math.abs(x)<5 && Math.abs(z)<5,false],[()=>false,false]]) {
    const t=tile([],photo((x,z)=>L(x,z)?210:base,.02),[-25,-25,25,25]);
    const planes=aircraft(t,p);assert.equal(planes.length>0,hit);
    if (hit) assert.deepEqual(planes,[...aircraft({...t,bounds:[-25,-25,0,25]},p),...aircraft({...t,bounds:[0,-25,25,25]},p)]);
  }
});
test('an airliner silhouette requires a large apron, and an empty gate supplies no aircraft',()=>{
  const large=site('air',220,220),small=site('air',65,65),t=tile([],photo((x,z)=>Math.abs(x)<1.5 && Math.abs(z)<17 || Math.abs(z)<1.5 && Math.abs(x)<17?213:108,.01),[-58,-58,58,58]);
  assert.ok(aircraft(t,large).some(p=>p.span>=26));
  assert.deepEqual(aircraft(t,small),[]);
  t.vectors.sites=[{cls:'airport_gate',point:[0,20]}];t.imagery=photo(()=>182,.02);
  assert.deepEqual(aircraft(t,large),[]);
});
test('a runway is painted whole with the streets, and a grass strip is not painted',()=>{
  const t=tile([]),a={id:'r',kind:'runway',points:[[0,-600],[0,600]],box:[0,-600,0,600],width:30,surface:'concrete',ref:'18/36',lit:'',lights:'',marks:'',approach:'',threshold:0,stopway:0};
  t.vectors.airways=[a];
  assert.ok(planAir(readAir(t)[0],t).paint.length);
  planRural(t);assert.ok(t.airRecipes[0].paint.length && !t.kitPads?.length);
  a.surface='grass';assert.equal(planAir(readAir(t)[0],t).paint.length,0);
});
test('mapped launch reaches water, dry parking and a residential lake bank give no ramp',()=>{
  const p=site('ramp',5,18),t=tile([p]);t.vectors.water=[area(rect(0,53,0,110,105))];assert.equal(readShore(t)[0].kind,'ramp');
  t.vectors.sites=[];t.vectors.parking=[area(rect(0,-11,0,24,13))];t.imagery=photo(()=>122,.02);assert.deepEqual(readShore(t),[]);
  t.vectors.water=[];assert.deepEqual(readShore(t),[]);
});
test('yard machinery requires a compact coloured object off the roof, hay and tarmac',()=>{
  const p=shape(32,32),t=tile([],null,[-18,-18,18,18]);
  t.imagery={color:(x,z)=>Math.abs(x-.62)<1.1 && Math.abs(z)<2.1?[172,84,57]:[65,65,65],ndvi:()=>.04};
  assert.equal(farmObjects(t,p,false)[0]?.form,'tractor');
  t.vectors.nearBuildings=[shape(8,9)];assert.deepEqual(farmObjects(t,p,false),[]);
  t.vectors.nearBuildings=[];t.imagery=photo(()=>110,.02);assert.deepEqual(farmObjects(t,p,false),[]);
});
test('ordinary non-rural sites remain empty, all catalogue previews use finite geometry and registered kinds',()=>{
  const t=tile([site('platform',20,14),site('construction',70,70)],photo(()=>112));
  planRural(t);const g=generateRural(t);assert.equal(g.meshes.length+g.colliders.length+g.instances.length,0);
  const protos=createRuralPrototypes({make:g=>({geometry:g})}),ids=new Set(rural.map(e=>e.id));
  assert.equal(ids.size,rural.length);
  for (const [k,p] of Object.entries(protos)) {assert.ok(rural.some(e=>e.kinds.includes(k)),k);assert.ok(p.geometry.index.count/3<=700,k+' triangle limit');}
  for (const e of rural) {
    const o=Object.fromEntries(e.options.map(q=>[q.key,q.default])),out=e.preview(o);
    assert.ok(out.meshes?.length || out.instances?.length,e.id);
    for (const i of out.instances ?? []) {if (i.kind.startsWith('rural.')) assert.ok(protos[i.kind],i.kind);assert.ok(!i.data || i.data.every(Number.isFinite),e.id);}
    assert.ok((out.meshes ?? []).every(m=>m.position.every(Number.isFinite)),e.id);
  }
});

test('four owners agree on the complete decision and emitted row phase',()=>{
  const field={...shape(440,440),id:'shared',csb:true,kind:'farm',cls:'corn'};
  const fields=[],rows=[];
  for(const x of [-256,0])for(const z of [-256,0]){
    const t=tile([],photo((x,z)=>110+25*Math.cos(x*2)),[x,z,x+256,z+256]);
    t.cropBoundaries=[field];t.cdl={of:()=>({crop:'corn',share:1})};
    const o=readFields(t).out[0];fields.push([o.crop,o.yaw,o.across,o.phase,o.growth,o.dormant]);
    rows.push(...planField(o,t).pieces);
  }
  assert.ok(fields.every(x=>JSON.stringify(x)===JSON.stringify(fields[0])));
  const t=tile([],photo((x,z)=>110+25*Math.cos(x*2)),[-256,-256,256,256]);
  t.cropBoundaries=[field];t.cdl={of:()=>({crop:'corn',share:1})};
  const ids=list=>list.map(p=>[p.kind,p.x,p.z,p.sx,p.sy,p.sz].join(',')).sort();
  assert.deepEqual(ids(rows),ids(planField(readFields(t).out[0],t).pieces));
});
test('mapped burial ground with mottled turf supports ordinary rows and smooth unused lawn stays open',()=>{
  const p=site('cemetery',100,100),t=tile([p],photo((x,z)=>115+12*Math.cos(x*.7+z*.31)));
  assert.ok(readCemetery(t,p).some(o=>o.density>.6 && !o.veteran));
  t.imagery=photo(()=>116);assert.deepEqual(readCemetery(t,p),[]);
  t.vectors.water=[shape(400,400)];t.imagery=photo((x,z)=>112+23*Math.sin(x+z));
  assert.deepEqual(readCemetery(t,p),[]);
});
test('a uniform mapped orchard cannot supply crowns and two-dimensional crown texture can',()=>{
  const p=site('orchard',100,100),t=tile([p],photo(()=>110));
  assert.equal(readFields(t).out.length,0);
  t.lidar={canopies:Array.from({length:100},(_,i)=>({x:(i%10-5)*7,z:(Math.floor(i/10)-5)*7,height:4}))};
  assert.equal(readFields(t).out[0].crop,'orchard');
});

test('fallback rows leave a photo-coloured avenue between mapped vineyard banks',()=>{
  const a={...area(rect(-29,0,0,50,110)),id:'a',kind:'vineyard',type:'area'};
  const b={...area(rect(29,0,0,50,110)),id:'b',kind:'vineyard',type:'area'};
  const csb={...area(rect(0,0,0,108,110)),id:'survey',kind:'farm',cls:'vineyard'};
  const t=tile([a,b],{color:()=>[140,126,113],ndvi:()=>.22});t.cropBoundaries=[csb];
  const {out,lanes}=readFields(t);
  assert.ok(lanes.some(p=>p.bare && inside(p,0,0)));
  assert.equal(out.flatMap(o=>planField(o,t).pieces).some(p=>Math.abs(p.x)<3.8 && Math.abs(p.z)<40),false);
});
test('a field photographed bare is sown all the same; the wheat and fallow of the plains stay as they were seen',()=>{
  const im={color:(x,z,out=[])=>{out[0]=150;out[1]=128;out[2]=104;return out;},ndvi:()=>-.05,nir:()=>120};
  const read=(crop,region)=>{const t=tile([site('farm',300,300,crop?{crop}:{})],im);t.sites=t.vectors.sites;t.region=region;return readFields(t).out[0];};
  const corn=read('corn',{lon:-83,lat:40});
  assert.equal(corn.crop,'corn');assert.equal(corn.dormant,false);assert.ok(corn.growth>.8);
  assert.equal(sownYearly('farmland',{lon:-83,lat:40}),true);assert.equal(sownYearly('farmland',{lon:-117.2,lat:46.8}),false);
  assert.equal(sownYearly('farmland',{lon:-83,lat:40,arid:true}),false);assert.equal(sownYearly('grain',{lon:-83,lat:40}),false);
});
test('hay lies in rows only where the picture shows them, and stands like a meadow at other times',()=>{
  const p=site('farm',200,200),t=tile(),o={id:'h',shape:p,box:p.box,crop:'hay',yaw:0,across:4.8,growth:1};
  assert.equal(planField(o,t).pieces.length,0);
  assert.ok(planField({...o,windrows:true},t).pieces.length>10);
  assert.equal(fieldFinish({crop:'hay',depth:.5},{}).cls,CLASS.rough);
  assert.equal(fieldFinish({crop:'hay',dormant:true,depth:.5},{arid:true}).cls,CLASS.lawn);
});
