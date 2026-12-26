import test from 'node:test';
import assert from 'node:assert/strict';
import {selectBuildings} from '../../data/building-footprints.js';
import {site,rectangle,road} from '../../catalogue/existing/sample-site.js';
import {generateBuildings,generateFarBuildings,planBuildings} from './index.js';
import {worshipStyle,worshipSites} from './worship.js';
import {hydrate} from './plan.js';
import {topPieces,worshipHall} from './worship-plan.js';
import {finishOf} from './finishes.js';
import {OPEN} from './openings.js';
import {WALL} from './style.js';
import {archStyle} from './sanctuary.js';
import {horizonTops} from './parts-horizon.js';

for (const [e,tradition,top] of [
  [{kind:'mosque'},'muslim','dome'],
  [{subtype:'religious',class:'synagogue'},'jewish','flat'],
  [{category:'muslim_place_of_worship'},'muslim','dome'],
  [{religion:'muslim',kind:'church'},'muslim','dome'],
  [{name:'Masjid Al Noor'},'muslim','dome'],
  [{name:'Community Islamic Center'},'muslim','dome'],
  [{building:'synagogue',name:'Orthodox Congregation'},'jewish','flat'],
  [{category:'jewish_place_of_worship'},'jewish','flat'],
  [{name:'Temple Beth Shalom'},'jewish','flat'],
  [{kind:'church',denomination:'latter_day_saints'},'lds','spire'],
  [{religion:'christian',name:'The Church of Jesus Christ of Latter-day Saints'},'lds','spire'],
  [{kind:'church',places:[{category:'christian_place_of_worship',name:'LDS Ward'}]},'lds','spire'],
  [{denomination:'jehovahs_witnesses',kind:'church'},'witness','flat'],
  [{denomination:'jehovahs_witness',religion:'christian'},'witness','flat'],
  [{kind:'church',name:"Kingdom Hall of JehovahÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¾Ãƒâ€šÃ‚Â¢s Witnesses"},'witness','flat'],
  [{religion:'christian'},'christian','cross'],
  [{category:'church_cathedral'},'christian','cross'],
  [{building:'chapel'},'christian','cross'],
  [{building:'cathedral'},'christian','cross'],
  [{category:'roman_catholic_place_of_worship'},'christian','cross'],
  [{denomination:'baptist'},'christian','cross'],
  [{name:'First Baptist Church'},'christian','cross'],
  [{denomination:'greek_orthodox',religion:'christian'},'orthodox','saucer'],
  [{denomination:'russian_orthodox',name:'Greek Orthodox Church'},'orthodox','onion'],
  [{denomination:'ukrainian_orthodox'},'orthodox','onion'],
  [{denomination:'armenian_apostolic',religion:'christian'},'orthodox','cone'],
  [{category:'orthodox_place_of_worship',name:'Armenian Apostolic Church'},'orthodox','cone'],
  [{religion:'christian',name:'Greek Orthodox Cathedral'},'orthodox','saucer'],
  ...['Armenian','coptic_orthodox','Ethiopian Orthodox Tewahedo Church','syriac','eritrean_orthodox','oriental_orthodox']
    .map(denomination=>[{denomination},'orthodox','cone']),
  [{name:'Eastern Orthodox Church'},'orthodox','onion'],
  [{kind:'temple',name:'Sri Mandir'},'hindu','flat'],
  [{category:'hindu_temple'},'hindu','flat'],
  [{religion:'sikh'},'sikh','flat'],
  [{name:'Gurudwara Sahib'},'sikh','flat'],
  [{name:'Gurdwara Sahib'},'sikh','flat'],
  [{category:'buddhist_temple'},'buddhist','flat'],
  [{name:'Zen Buddhist Center'},'buddhist','flat'],
  [{kind:'shrine'},'unknown','none'],
  [{kind:'temple'},'unknown','none'],
  [{name:'Local Congregation'},'unknown','none'],
  [{amenity:'place_of_worship'},'unknown','none'],
  [{religion:'bahai',kind:'church'},'unknown','none'],
  [{},'unknown','none'],
]) test('worship evidence '+JSON.stringify(e),()=>{
  const style=worshipStyle(e);
  assert.deepEqual([style.tradition,style.top],[tradition,top]);
  assert.ok(style.confidence>=0 && style.confidence<=1);
  if (tradition!=='unknown') assert.ok(style.confidence>0);
});

test('only a matching OSM footprint can supply a missing denomination',()=>{
  const origin={centerLat:0,centerLon:0,mPerDegLat:1,mPerDegLon:1};
  const item=(id,w,tags)=>({type:3,id,tags,geom:[{outer:[[0,0],[0,w],[-10,w],[-10,0]],holes:[]}]});
  const get=w=>selectBuildings([{building:[item('hall',20,{class:'church',subtype:'religious'})]}],
    [{building:[item('osm',w,{amenity:'place_of_worship',religion:'christian',denomination:'mormon'})]}],
    [-5,-5,26,15],origin).buildings[0];
  assert.equal(get(20).subtype,'religious');
  assert.equal(worshipStyle(get(20)).top,'spire');
  assert.equal(worshipStyle(get(9)).top,'cross');
});

test('one pin refines the nearest hall, never its neighbour, a courtyard or a tagged home',()=>{
  const a={...rectangle(16,20),kind:'religious'},b={...rectangle(16,20,22),id:'b',kind:'religious'};
  const pin={category:'mosque',x:12,z:0};
  const sites=worshipSites([a,b],[pin]);
  assert.equal(sites.get(a).top,'none');
  assert.equal(sites.get(b).top,'dome');
  assert.equal(worshipSites([b,a],[pin]).get(b).top,'dome');
  const generic={...a,kind:''},home={...a,kind:'house'},center={...pin,x:0};
  assert.equal(worshipSites([generic],[pin]).size,0);
  assert.equal(worshipSites([generic],[center]).get(generic).top,'dome');
  assert.equal(worshipSites([home],[center]).size,0);
  assert.equal(worshipSites([{...generic,holes:[rectangle(4,4).outer]}],[center]).size,0);
});

const fixture=(e,w=28,d=14)=>{
  const t=site(),b={...rectangle(w,d),kind:'religious',height:0,levels:1,minHeight:0,...e};
  t.vectors.buildings=t.vectors.nearBuildings=[b];
  t.vectors.roads=[road([[-80,-d/2-6],[80,-d/2-6]])];
  t.buildingPlan=planBuildings(t);
  return t;
};
// Inspect the emitted tip itself. The post extends 1.7 m above the pyramid,
// the 1 m arm spans the two planes 0.7 and 0.8 m below its tip.
function checkTip(out,expected) {
  assert.deepEqual(out.meta.errors,[]);
  const meshes=out.meshes.filter(m=>m.lod!=='near'),peak=Math.max(...meshes.map(m=>m.bounds[4]));
  let arm=false;
  for (const {position:v} of meshes) for (let i=0;i<v.length;i+=3) {
    assert.ok(Number.isFinite(v[i]+v[i+1]+v[i+2]));
    if (Math.abs(v[i+1]-peak+.7)>.001) continue;
    for (let j=i+3;j<v.length;j+=3) if (Math.abs(v[j+1]-peak+.8)<.001 &&
      Math.abs(Math.hypot(v[i]-v[j],v[i+2]-v[j+2])-1)<.001) arm=true;
  }
  assert.equal(arm,expected);
  return peak;
}
for (const [e,top] of [
  [{denomination:'armenian_apostolic'},'cone'],[{denomination:'greek_orthodox'},'saucer'],
  [{kind:'mosque'},'dome'],[{kind:'synagogue'},'flat'],[{},'none'],
  [{religion:'christian',roofShape:'pyramidal'},'cross'],[{kind:'church',denomination:'lds',roofShape:'spire'},'spire'],
  [{kind:'church',name:'Kingdom Hall'},'flat'],[{name:'Orthodox Church'},'onion'],
]) test('near, far and horizon tops for '+JSON.stringify(e),()=>{
  const t=fixture(e),p=t.buildingPlan.buildings[0];
  assert.equal(p.worship.top,top);
  if (['cross','spire','onion'].includes(top)) p.obs={ground:0,peaks:[{x:4,z:0,y:29,width:4,bands:[3,4,5,3,.2]}]};
  const near=checkTip(generateBuildings(t),top==='cross'),far=checkTip(generateFarBuildings(t),top==='cross');
  if (top!=='flat') assert.ok(Math.abs(near-far)<.01);
  const faces=[];
  horizonTops(q=>faces.push(q),p.b,top,0,7,0);
  assert.equal(faces.length>0,!['none','flat','cross','spire','onion'].includes(top));
  if (faces.length) assert.ok(faces.flat(2).every(Number.isFinite));
});

test('a large mosque has at most two side towers with snapped dimensions',()=>{
  const t=fixture({kind:'mosque'},80,50),b=t.vectors.buildings[0];
  const pieces=topPieces('dome',b,7);
  assert.deepEqual(pieces.map(p=>p.kind),['dome','minaret','minaret']);
  assert.ok(pieces.every(p=>p.r<=10 && Number.isInteger(p.r*4) && Number.isInteger(p.rise*2)));
  assert.equal(checkTip(generateBuildings(t),false),checkTip(generateFarBuildings(t),false));
});

test('a church pin alone leaves the ordinary roof and yard intact',()=>{
  const t=site(),b={...rectangle(16,8),kind:'',height:5.8,roofShape:'gabled'};
  t.vectors.buildings=t.vectors.nearBuildings=[b];
  t.vectors.places=[{category:'church',x:0,z:0}];
  const p=planBuildings(t).buildings[0];
  assert.notEqual(p.kind,'church');
  assert.equal(p.apron,undefined);
  assert.deepEqual(topPieces('cross',b,6),[]);
  assert.equal(worshipSites([b],t.vectors.places,{sample:{peaks:[{x:6,z:0,y:22}]}}).get(b).top,'cross');
});

test('both shells put the steeple at the measured end of the hall',()=>{
  const t=fixture({kind:'church'},36,16),p=t.buildingPlan.buildings[0];
  p.obs={ground:0,peaks:[{x:-16,z:1,y:39}]};
  const [q]=worshipHall(hydrate(p),{mean:0,hi:0}).pieces;
  assert.deepEqual([q.x,q.z],[-16,1]);
  const tower=generateBuildings(t).colliders.filter(c=>c.steeple);
  assert.equal(tower.length,2);
  assert.ok(tower.every(c=>c.id && c.x===q.x && c.z===q.z && c.y0<c.y1 && c.y1<39));
  for (const out of [generateBuildings(t),generateFarBuildings(t)]) {
    assert.ok(Math.abs(checkTip(out,true)-39)<.01);
    const vertices=out.meshes.flatMap(m=>Array.from(m.position));
    const i=vertices.findIndex((y,i)=>i%3===1 && Math.abs(y-39)<.01);
    assert.ok(Math.hypot(vertices[i-1]+16,vertices[i+1]-1)<.1);
  }
});

test('short steeples fit below the measured tip and do not raise the ridge',()=>{
  const b=rectangle(32,14),p={obs:{peaks:[{x:5,z:0,y:118}]}};
  const [q]=topPieces('cross',b,11,[],p,100);
  assert.ok(q.y>11 && Math.abs(q.y+q.rise+1.7-18)<.001);
  assert.deepEqual(topPieces('cross',b,16,[],p,100),[]);
});

test('minarets use distinct survey peaks, mapped towers or the entrance wall',()=>{
  const t=fixture({kind:'mosque'},80,50),p=hydrate(t.buildingPlan.buildings[0]);
  const seats=()=>worshipHall(p,{mean:0,hi:0}).pieces.slice(1).map(q=>[q.x,q.z]);
  p.front=0;
  assert.deepEqual(seats().map(([x,z])=>[Math.round(x),Math.round(z)]),[[40,-18],[40,18]]);
  p.b.parts=[-21,21].map(x=>({...rectangle(3,3,x,22),kind:'minaret',height:30}));
  assert.deepEqual(seats(),[[-21,22],[21,22]]);
  p.obs={ground:0,peaks:[{x:-24,z:23,y:33},{x:23,z:24,y:32}]};
  assert.deepEqual(seats(),[[-24,23],[23,24]]);
});

test('a measured upper deck carries the complete drum on both tiers',()=>{
  const t=fixture({kind:'mosque'},60,40),p=t.buildingPlan.buildings[0];
  p.obs={ground:0,flat:true,good:true,levels:[{area:1800,y:7,parts:[]},
    {area:576,y:12,parts:[{area:576,poly:rectangle(24,24,5).outer}]}]};
  const q=hydrate(p),hall=worshipHall(q,{mean:0,hi:0}),crown=hall.pieces[0];
  assert.deepEqual([crown.x,crown.z],q.reg.frame.world(5,0));
  assert.ok(crown.y+hall.floor>12);
  assert.equal(checkTip(generateBuildings(t),false),checkTip(generateFarBuildings(t),false));
});

test('a mapped pyramidal tower receives a cross only for a Christian hall',()=>{
  for (const kind of ['church','synagogue','religious','mosque']) {
    const parts=[{...rectangle(28,14),id:'hall',height:8,roofShape:'flat'},
      {...rectangle(6,6,8),id:'tower',height:24,roofHeight:9,roofShape:'pyramidal'}];
    const t=fixture({kind,parts});
    assert.ok(t.buildingPlan.buildings[0].parts);
    checkTip(generateBuildings(t),kind==='church');
    checkTip(generateFarBuildings(t),kind==='church');
  }
});

test('Orthodox crowns keep one drum and the same profile at both detail levels',()=>{
  for (const denomination of ['armenian_apostolic','greek_orthodox']) {
    const t=fixture({denomination},48,36),p=hydrate(t.buildingPlan.buildings[0]);
    const {pieces,floor}=worshipHall(p,{mean:0,hi:0}),[q]=pieces;
    assert.equal(pieces.length,1);
    const cone=q.kind==='cone';
    assert.ok(cone?q.rise>q.r && q.y-q.base>q.r*.9:q.rise<q.r*.6);
    const profile=out=>{
      const points=new Set();
      for (const {position:v} of out.meshes) for (let i=0;i<v.length;i+=3) {
        const h=v[i+1]-floor-q.y;
        if (h>.001) points.add([h.toFixed(2),Math.hypot(v[i]-q.x,v[i+2]-q.z).toFixed(2)].join(','));
      }
      return points;
    };
    const near=profile(generateBuildings(t));
    assert.equal(near.size,cone?1:7);
    assert.deepEqual(profile(generateFarBuildings(t)),near);
  }
});

test('sanctuary arch forms use age and surveyed tower evidence only in a church',()=>{
  const p={b:{denomination:'baptist'},worship:{top:'cross'},f:{year:1910}};
  assert.equal(archStyle(p),'round');
  p.b.denomination='lutheran';
  assert.equal(archStyle(p),'pointed');
  p.f.year=1982;
  assert.equal(archStyle(p),'');
  p.obs={ground:30,peaks:[{y:57}]};
  assert.equal(archStyle(p),'pointed');
  p.worship.top='none';
  assert.equal(archStyle(p),'');
});

test('a compact, flat-roofed hall has a centred door on the public wall',()=>{
  const t=fixture({kind:'church',height:8,roofShape:'flat'},16,22),p=t.buildingPlan.buildings[0];
  assert.ok(Number.isInteger(p.portalEdge));
  assert.ok(Math.abs(p.door.x)<.01 && Math.abs(p.door.z+11)<.01);
  assert.deepEqual(generateBuildings(t).meta.errors,[]);
  assert.deepEqual(generateFarBuildings(t).meta.errors,[]);
});

test('a bright rural roof can suggest boards but a street corner keeps its wall',()=>{
  const t=fixture({kind:'church',height:8},14,22),p=t.buildingPlan.buildings[0];
  const wall=(seen,corner)=>finishOf({...p,seen,corner,apron:null,f:{...p.f,near:{...p.f.near,count:2}}}).finish.church;
  const bright=[.5,.5,.5];
  assert.equal(wall(bright,[]).code,WALL.lap);
  assert.deepEqual(wall(bright,[1]),wall(null,[1]));
});

test('a short sanctuary fits its porch below the flat roof',()=>{
  const t=fixture({kind:'church',height:4.5,roofShape:'flat'},16,22);
  // The planner infers a taller church without a survey. Exercise the
  // renderer at a low eave as if it came back from the roof fit.
  t.buildingPlan.buildings[0].massing.height=4.5;
  const out=generateBuildings(t);
  assert.deepEqual(out.meta.errors,[]);
  const heights=[];
  for (const m of out.meshes) if (m.material==='bldgTrim') {
    const v=m.position;
    for (let i=0;i<v.length;i+=3) if (v[i+2]<-13.9 && Math.abs(v[i])<.1) heights.push(v[i+1]);
  }
  const peak=Math.max(...heights);
  assert.ok(peak>3.7 && peak<=4.8,peak);
});

test('measured steps and tapers choose the kit without moving either tip',()=>{
  const b=rectangle(42,18),a={x:12,z:-5,y:144,width:5.4,shoulder:129,bands:[5.5,4.2,3.8,2,.7]};
  const t={...a,z:5,width:3.4,y:136,shoulder:124},p={obs:{peaks:[a,t]}};
  const pair=topPieces('cross',b,14,[],p,100);
  assert.deepEqual(pair.map(q=>q.form),['broach','lantern']);
  assert.deepEqual(pair.map(q=>Math.round(q.y+q.rise+101.7)),[144,136]);
  const form=(q,top='cross')=>topPieces(top,b,14,[],{obs:{peaks:[{...a,...q}]}},100)[0]?.form;
  assert.equal(form({width:1.4}),'spike');
  assert.equal(form({y:120}),'cote');
  assert.equal(form({bands:[3,4,5,3,.2]},'onion'),'onion');
  assert.deepEqual(topPieces('cross',{...b,roofShape:'pyramidal'},7),[]);
});

test('a lower flat aisle leaves the opposed slopes of a sanctuary intact',()=>{
  const t=fixture({kind:'church'},40,34),p=hydrate(t.buildingPlan.buildings[0]);
  const slope=(b,n,s,c)=>({a:0,b,c,pitch:45,area:190,poly:[[-18,n],[18,n],[18,s],[-18,s]]});
  p.obs={good:true,ground:0,flat:true,eave:7,ridge:14,pitch:0,planes:[{a:0,b:0,c:7,pitch:0,area:700,poly:[[-20,-4],[20,-4],[20,17],[-20,17]]}]};
  assert.equal(worshipHall(p,{mean:0,hi:0}).pitch,null);
  const q=hydrate({...p,obs:{...p.obs,planes:[...p.obs.planes,slope(1,-16,-10,24),slope(-1,-10,-4,4)]}});
  const {pitch}=worshipHall(q,{mean:0,hi:0}),nave=pitch?.solids.find(r=>r.type==='gable');
  assert.equal(nave?.axis,'u');
  assert.ok(nave.slope>.9 && nave.rect[3]<0);
  assert.ok(pitch.solids.some(r=>r.type==='flat' && r.rect[3]>10));
});


test('a clear public portico fits four columns up to the eave',()=>{
  const t=fixture({kind:'church',height:8,roofShape:'flat'},16,22);
  const out=generateBuildings(t),feet=new Set();
  for (const m of out.meshes) if (m.material==='bldgTrim') {
    const v=m.position;
    for (let i=0;i<v.length;i+=3) if (Math.abs(v[i+2]+13.58)<.04 && v[i+1]>6 && v[i+1]<7.9)
      feet.add(Math.round(v[i]/2));
  }
  assert.equal(feet.size,4);
});

test('the civic metal roof can cover a nave and its long wings outside the survey',()=>{
  const t=fixture({kind:'church'},75,32),p=hydrate(t.buildingPlan.buildings[0]);
  p.portalEdge=0;
  p.finish.painted=[.12,.15,.19];
  const hall=()=>worshipHall(p,{mean:0,hi:0});
  assert.ok(hall().pitch);
  assert.deepEqual(hall().pieces,[]);
  p.b.roofShape='flat';
  assert.equal(hall().pitch,null);
});

test('a projecting entrance wing can carry its gable without metal roof paint',()=>{
  const t=fixture({kind:'church'},80,40),p=hydrate(t.buildingPlan.buildings[0]);
  p.reg.local=[[-40,-20],[10,-20],[10,-8],[40,-8],[40,8],[10,8],[10,20],[-40,20]];
  p.reg.ring=p.reg.local.map(q=>p.reg.frame.world(...q));
  p.portalEdge=3;
  p.finish.painted=null;
  const h=worshipHall(p,{mean:0,hi:0});
  assert.ok(h.pitch?.partial);
  assert.equal(h.pitch.solids.length,1);
  assert.equal(h.pitch.solids[0].axis,'u');
  assert.deepEqual(h.pieces,[]);
});

test('the shaft under a ridge lantern clears the gable window below',()=>{
  const b=rectangle(30,12),t={x:13.1,z:0,y:20,width:4.1,shoulder:13,bands:[4,3.7,2,.9,.4]};
  const [q]=topPieces('cross',b,10,[],{obs:{peaks:[t]}});
  assert.equal(q.form,'lantern');
  assert.ok(q.x+q.r<14.9);
  assert.equal(q.x,t.x);
});

test('a tight approach leaves no wide unsupported portico',()=>{
  const t=fixture({kind:'church',height:8,roofShape:'flat'},16,22);
  t.surfaceAt=()=> 'road';
  const out=generateBuildings(t);
  assert.deepEqual(out.meta.errors,[]);
  const width=[];
  for (const m of out.meshes) if (m.material==='bldgTrim') {
    const v=m.position;
    for (let i=0;i<v.length;i+=3) if (v[i+2]<-12 && v[i+1]>2.6 && v[i+1]<6) width.push(Math.abs(v[i]));
  }
  assert.ok(width.length && Math.max(...width)<3.7);
});

test('a named congregation can own an untagged hall without a steeple or a private yard',()=>{
  const a={...rectangle(12,26),kind:'',height:6};
  const pin={category:'baptist_place_of_worship',name:'Main Street Baptist Church',confidence:.92,x:0,z:14.5};
  const t=site();t.vectors.buildings=t.vectors.nearBuildings=[a];t.vectors.places=[pin];
  const p=planBuildings(t).buildings[0];
  assert.equal(p.kind,'church');
  assert.equal(p.worship.top,'cross');
  assert.equal(p.design,undefined);
  assert.equal(p.garage,null);
  const second={...rectangle(12,20,0,26),kind:'',id:'b'};
  assert.equal(worshipSites([second,a],[pin]).size,0);
  assert.equal(worshipSites([a,second],[pin]).size,0);
});
test('the nave uses the public gable even beside a closer cross street',()=>{
  const t=site(),b={...rectangle(30,14),kind:'church',height:8,roofShape:'gabled'};
  t.vectors.buildings=t.vectors.nearBuildings=[b];
  t.vectors.roads=[road([[-80,-11],[80,-11]]),road([[-32,-70],[-32,70]],{id:'end'})];
  const p=planBuildings(t).buildings[0];
  assert.equal(p.front,2);
  assert.ok(p.door.dirX<-.95);
  assert.equal(p.garage,null);
});

test('a business, a tagged house and a rented unit keep their own use',()=>{
  const a={...rectangle(14,25),kind:''},q={category:'church',name:'Neighborhood Church',x:0,z:0,confidence:.94};
  for (const kind of ['house','school','fire_station','retail','apartments']) assert.equal(worshipSites([{...a,kind}],[q]).size,0);
  for (const name of ['Church Street Apartments','Temple Dental','Parish Hall','Chapel Hill School',"Church’s Chicken"]) {
    assert.equal(worshipSites([{...a,name}],[]).size,0);
  }
  assert.equal(worshipSites([a],[q,{x:0,z:3,confidence:.94,category:'grocery_store',name:'Grocer'}]).size,0);
});
test('one named campus selects a sanctuary, leaving its rectory and hall alone',()=>{
  const t=site(),hall={...rectangle(16,24),kind:'',roofShape:'gabled'},annex={...rectangle(18,20,27),kind:'',id:'annex'};
  const home={...rectangle(14,15,-21),kind:'house',id:'home'};
  t.vectors.zones=[{...rectangle(100,90),subtype:'religious',name:'Saint Luke Parish'}];
  t.vectors.places=[{x:0,z:18,name:'Saint Luke Lutheran Church',confidence:.88,category:'church'}];
  t.vectors.buildings=t.vectors.nearBuildings=[home,annex,hall];
  const plan=planBuildings(t);
  assert.deepEqual(plan.buildings.filter(p=>p.kind==='church').map(p=>p.id),[hall.id]);
  assert.equal(plan.byId.get(hall.id).worship.top,'cross');
});

test('a traditional nave can carry a repeatable small lantern only with inconclusive coverage',()=>{
  const t=fixture({kind:'church',name:'First Baptist Church'},30,14),p=hydrate(t.buildingPlan.buildings[0]);
  const pieces=()=>worshipHall(p,{mean:0,hi:0}).pieces;
  const [q]=pieces();
  assert.equal(q.form,'lantern');
  assert.ok(q.inferred && q.r<=1.6);
  assert.deepEqual(pieces(),[q]);
  p.obs={density:1.8,good:false};
  assert.deepEqual(pieces(),[]);
  p.obs.uncertainTip={x:q.x+10,z:q.z};
  assert.deepEqual(pieces(),[]);
  p.obs.uncertainTip={x:q.x,z:q.z};
  assert.deepEqual(pieces(),[q]);
  p.obs={density:.25,good:false};
  assert.deepEqual(pieces(),[q]);
  p.b.roofShape='flat';
  assert.deepEqual(pieces(),[]);
});

test('the age of neighbouring houses cannot date a broad parish roof',()=>{
  const t=fixture({kind:'church',name:'First Baptist Church'},38,23),p=hydrate(t.buildingPlan.buildings[0]);
  const pieces=()=>worshipHall(p,{mean:0,hi:0}).pieces;
  p.built={year:1990};
  assert.equal(pieces()[0]?.form,'lantern');
  p.f.year=2004;
  assert.deepEqual(pieces(),[]);
});

test('a vestibule covering the nave end has one visible entrance at the planned walk',()=>{
  const t=fixture({kind:'church',height:8},16,24);
  const b=t.vectors.buildings[0];
  b.outer=[[-8,-12],[8,-12],[8,-5],[6,-5],[6,12],[-6,12],[-6,-5],[-8,-5]];
  b.area=316;
  t.buildingPlan=planBuildings(t);
  const p=t.buildingPlan.buildings[0],out=generateBuildings(t),doors=[];
  assert.deepEqual(out.meta.errors,[]);
  for (const m of out.meshes) if (m.material==='bldgOpening') {
    const a=m.extra.aOpen.array;
    for (let i=0;i<a.length;i+=16) if (Math.floor(a[i+2]/256)%32===OPEN.entrance)
      doors.push([(m.position[i*3/4]+m.position[i*3/4+3])/2,m.position[i*3/4+2]]);
  }
  assert.equal(doors.length,1);
  assert.ok(Math.hypot(doors[0][0]-p.door.x,doors[0][1]-p.door.z)<.15);
});

test('a default steep gable cannot justify a steeple on a low elongated hall',()=>{
  const tops=(height,length)=>{
    const t=fixture({kind:'church',height,name:'First Baptist Church'},length,12);
    return worshipHall(hydrate(t.buildingPlan.buildings[0]),{mean:0,hi:0}).pieces;
  };
  assert.deepEqual(tops(3.2,26),[]);
  assert.equal(tops(5,26)[0]?.form,'lantern');
  assert.equal(tops(3.2,16)[0]?.form,'lantern');
});
