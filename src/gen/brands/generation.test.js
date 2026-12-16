import test from 'node:test';
import assert from 'node:assert/strict';
import {recipeById} from './catalogue.js';
import {brandFinish} from './finish.js';
import {frontRecipe} from './generation.js';
import {assignPlaces,recipeFor} from './match.js';
import {siteLines} from './site-sign.js';
import {roofTint} from '../buildings/roofcolour.js';
import {planBuildings,generateBuildings,generateFarBuildings} from '../buildings/index.js';
import {styleOfSign} from '../buildings/shopfront.js';
import {site,rectangle,road} from '../../catalogue/existing/sample-site.js';

function finish(brand,{b={},year=0,obs,tint,len=25,area=350}={}) {
  const p={brand,b,kind:'pad',f:{year,area,len,wid:14},seed:2,obs,tint,finish:{pal:{wall:[.4,.4,.4]}}};
  brandFinish(p);
  return p;
}
test('older drive-throughs respect measured and mapped flat roofs',()=>{
  const red={hue:0,rim:true,share:.26,clear:true,colour:[.42,.02,.02]};
  assert.equal(finish('pizzahut',{area:195}).finish.form,'parapet');
  assert.equal(finish('pizzahut',{area:195,tint:{...red,rim:false}}).finish.form,'mansard');
  const classic=finish('mcdonalds',{tint:red});
  assert.equal(classic.finish.form,'mansard');
  assert.equal(frontRecipe(classic).entry,'plain');
  assert.equal(finish('mcdonalds',{year:1994}).finish.form,'mansard');
  for (const options of [{tint:red,b:{roofShape:'flat'}},{year:1984,obs:{good:true,flat:true,planes:[]}},{tint:red,len:48},{b:{sourceYear:1993}}]) {
    const p=finish('mcdonalds',options);
    assert.equal(p.finish.form,'parapet');
    assert.equal(frontRecipe(p),recipeById('mcdonalds'));
  }
  assert.equal(frontRecipe(finish('culvers',{year:2018})).entry,'tower');
  assert.equal(frontRecipe(finish('culvers',{year:2018,tint:{...red,hue:4,colour:[.02,.09,.5]}})).entry,'gable');
});

test('a perimeter of painted metal is distinguishable from a solid coloured roof',()=>{
  const {outer,box}=rectangle(24,16);
  const sample=solid=>roofTint({imagery:{color(x,z,c) {
    const edge=Math.abs(x)>9.3 || Math.abs(z)>5.3;
    c.splice(0,3,...(solid || edge?[177,52,49]:[175,175,175]));
    return true;
  }}},outer,box,true);
  assert.equal(sample(false).rim,true);
  assert.ok(!sample(true).rim);
  assert.equal(finish('mcdonalds',{tint:sample(true)}).finish.form,'parapet');
});

function store(name,category,w,d) {
  const t=site(),b={...rectangle(w,d),id:'shop',kind:'retail',height:5.5,minHeight:0,levels:0,part:false};
  t.vectors.buildings=[b];t.vectors.nearBuildings=[b];
  t.vectors.places=[{id:'shop-pin',name,brand:'',category,kinds:[category],confidence:.99,x:0,z:0}];
  t.vectors.roads=[road([[-80,d/2+25],[80,d/2+25]],{cls:'secondary'})];
  t.vectors.parking=[{...rectangle(w+10,18,0,d/2+11),kind:'parking'}];
  return t;
}

test('a large standalone pharmacy retains its entrance and pickup window',()=>{
  for (const [name,id] of [['Walgreens','walgreens'],['CVS Pharmacy','cvs']]) {
    const p=planBuildings(store(name,'pharmacy',46,30)).byId.get('shop');
    assert.equal(p.brand,id);
    assert.ok(p.driveThrough);
  }
  assert.equal(recipeFor({name:"Casey's",category:'pizza_restaurant'}).id,'caseys');
  assert.equal(recipeFor({name:"Casey's",brand:"Casey's",category:'dive_bar'}),null);
});

test('a named pharmacy and a named superstore can contain a second listing',()=>{
  for (const [name,category,kind,w,d,brand] of [['CVS Pharmacy','pharmacy','commercial',42,32,'cvs'],['Target','department_store','retail',90,82,'target']]) {
    const t=store(name,category,w,d);
    Object.assign(t.vectors.buildings[0],{name,kind});
    t.vectors.places.push({id:'clinic',name:'Walk In Clinic',category:'medical_clinic',confidence:.97,x:10,z:6});
    const p=planBuildings(t).byId.get('shop');
    assert.equal(p.brand,brand);
    assert.equal(p.biz.anchor.brand,brand);
  }
});

test('separate listings can share a long pad without claiming its entire shell',()=>{
  const {outer:ring,box}=rectangle(36,14);
  const pad={id:'pad',area:504,kind:'pad',ring,box};
  const coffee={id:'c',x:-8,z:1,name:'Starbucks',category:'coffee_shop',confidence:.98};
  const lunch={id:'l',x:8,z:1,name:'Subway',category:'sandwich_shop',confidence:.98};
  const pair=assignPlaces([pad],[coffee,lunch]).get('pad');
  assert.equal(pair.anchor,null);
  assert.deepEqual(pair.tenants.map(t=>t.brand).sort(),['starbucks','subway']);
  assert.ok(assignPlaces([pad],[coffee,{...lunch,x:-5}]).get('pad').anchor);
  assert.ok(assignPlaces([{...pad,name:'Subway'}],[coffee,lunch]).get('pad').anchor);
});

test('independent names survive neutral wall, roadside and fuel-canopy finishes',()=>{
  const local=store('River Bend LLC','coffee_shop',15,12);
  const p=planBuildings(local).byId.get('shop');
  assert.equal(p.brand,'coffee');
  assert.equal(siteLines(p)[0].text,'River Bend');
  assert.equal(styleOfSign(p.biz.anchor,p.finish.pal.wall).text,'River Bend');
  const canopy={kind:'canopy',brand:'fuel',finish:{},biz:{anchor:{text:'River Bend'}}};
  brandFinish(canopy);
  assert.equal(canopy.finish.fuel.text,'River Bend');
});

test('an open passage leaves the remaining solid shopfront available',()=>{
  const t=store("Culver's",'fast_food',28,18);
  t.vectors.buildings[0].passages=[rectangle(5,26,-7,0)];
  t.buildingPlan=planBuildings(t);
  const p=t.buildingPlan.byId.get('shop');
  assert.ok(p.parts?.solids.some(s=>s.over));
  const {meta}=generateBuildings(t);
  assert.deepEqual(meta.errors,[]);
  assert.ok(meta.signs.some(s=>s.text==="Culver's"));
});

test('both building shells carry the same mansard crest',()=>{
  const t=store("Culver's",'fast_food',24,18);
  t.buildingPlan=planBuildings(t);
  assert.equal(t.buildingPlan.byId.get('shop').finish.form,'mansard');
  const near=generateBuildings(t),far=generateFarBuildings(t);
  assert.deepEqual([...near.meta.errors,...far.meta.errors],[]);
  const roof=near.meshes.find(m=>m.material==='bldgRoof'),shell=far.meshes.find(m=>m.material==='bldgFar');
  // Measure only the roof at the end walls. The porch gable projects
  // above the skirt and is detail on the near shell.
  const crest=m=>Math.max(...m.position.filter((_,i)=>i%3===1 && Math.abs(m.position[i-1])>8));
  assert.ok(Math.abs(crest(roof)-crest(shell))<.01);
});

test('a narrow red apron survives a dominant cool shadow only on compact older pizza pads',()=>{
  const {outer,box}=rectangle(24,14);
  const tint=roofTint({imagery:{color(x,z,c) {
    c.splice(0,3,...(z>4.8 && Math.abs(x)<8?[163,136,138]:[93,112,139]));
    return true;
  }}},outer,box,true);
  assert.equal(tint.redSkirt,true);
  assert.notEqual(tint.hue,0);
  assert.equal(finish('pizzahut',{area:205,tint}).finish.generation,'classic');
  for (const o of [{year:2019},{len:49},{obs:{good:true,flat:true,planes:[]}},{b:{roofShape:'flat'}}])
    assert.equal(finish('pizzahut',{area:205,tint,...o}).finish.form,'parapet');
});

test('a blue seam roof wraps a passage with a common near and far crest',()=>{
  const t=store("Culver's",'fast_food',28,18),b=t.vectors.buildings[0];
  b.height=6.5;
  b.passages=[rectangle(5,26,-7,0)];
  t.imagery={color(x,z,c=[]){c.splice(0,3,90,133,196);return c;}};
  t.buildingPlan=planBuildings(t);
  const p=t.buildingPlan.byId.get('shop'),over=p.parts.solids.find(s=>s.over);
  assert.ok(over.skirt && over.y0>=4.5);
  for (const [out,material] of [[generateBuildings(t),'bldgRoof'],[generateFarBuildings(t),'bldgFar']]) {
    assert.deepEqual(out.meta.errors,[]);
    const m=out.meshes.find(m=>m.material===material);
    assert.ok(Math.abs(Math.max(...m.position.filter((_,i)=>i%3===1))-6.54)<.02);
  }
});
