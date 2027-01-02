import test from 'node:test';
import assert from 'node:assert/strict';
import {smallCommercial,pavedApron,historicRows,roadPads,constructionYear} from './commercial.js';
import {classify,massing} from './classify.js';
import {shopBays,supportedBays} from './shopfront.js';
import {towerFinish} from './finishes.js';
import {drawWaterTank,penthouse} from './highrise.js';
import {eligibleWaterTank,planBuildings} from './plan.js';
import {frame,rectPoly} from './poly.js';
import {Sink} from './mesh.js';
import {site,rectangle,road} from '../../catalogue/existing/sample-site.js';
import {generateBuildings} from './index.js';

const base=()=>({kind:'',area:210,len:15,wid:14,height:4,levels:0,seed:20,region:{biome:'northeast'},
  near:{count:5,medianArea:160,touching:0},zone:{},lot:{parking:0,aisles:0},road:{cls:'secondary',dist:25}});
test('a broad paved apron can support a small shop while a drive or a neighbouring roof cannot',()=>{
  const f={...base(),x:0,z:0},r={f,b:{id:'a'},reg:{box:[-8,-6,8,6],frame:frame(0,0,0)},
    face:{sides:[{width:12,nx:1,nz:0,party:0}]}};
  const ctx={nearBuildings:()=>[],pavedAt:(x,z)=>Math.abs(z)<2.4};
  assert.ok(pavedApron(r,ctx)<10);
  ctx.pavedAt=()=>true;
  f.lot.apron=pavedApron(r,ctx);
  assert.equal(classify(f),'pad');
  for (const kind of ['house','detached','residential']) assert.equal(classify({...f,kind,business:'dining'}),'house');
  assert.equal(classify({...f,zone:{residential:true},road:{cls:'residential'}}),'house');
  ctx.nearBuildings=()=>[{box:[9,-8,24,8],outer:rectPoly([9,-8,24,8])}];
  assert.equal(pavedApron(r,ctx),0);
  ctx.nearBuildings=()=>[];
  r.face.sides[0].street={d:17,weight:1};
  assert.equal(pavedApron(r,ctx),0);
});

test('category, confidence, and residential context guard detached buildings',()=>{
  const f={...base(),road:{cls:'residential'},business:'coffee'};
  assert.equal(smallCommercial(f),'');
  assert.equal(smallCommercial({...f,mappedTrade:true}),'pad');
  assert.equal(smallCommercial({...f,lot:{parking:.18}}),'pad');
  assert.equal(smallCommercial({...f,business:'medical',zone:{medical:true}}),'office');
  for (const [pin,want] of [[{category:'fast_food',confidence:.96},'pad'],[{category:'fast_food',confidence:.45},'house'],[{category:'atm',confidence:1},'house']]) {
    const t=site(),b={...rectangle(16,13),id:'a',kind:'',height:4,minHeight:0,levels:0,part:false};
    t.vectors.buildings=[b];t.vectors.nearBuildings=[b];
    t.vectors.roads=[road([[-50,25],[50,25]],{cls:'secondary'})];
    t.vectors.places=[{id:'test',name:'Private Name',brand:'Private Name',x:0,z:0,...pin}];
    const p=planBuildings(t).byId.get('a');
    assert.equal(p.kind,want);
    if (want==='pad') {
      assert.equal(p.brand,'fast-food');assert.ok(p.driveThrough);
      const o=generateBuildings(t);
      assert.deepEqual(o.meta.errors,[]);
      assert.ok(o.meta.signs.some(q=>q.text==='Private Name'));
    }
  }
});

test('a strip gives its large end tenant extra width and keeps doors and signs in the same bay',()=>{
  const e={role:'front',len:76,b:[0,0],rx:1,rz:0,nx:0,nz:1};
  for (const x of [3,73]) {
    const t={brand:'grocery',text:'Grocery',x,z:-1},p={seed:9,kind:'strip',biz:{tenants:[t]}};
    const bays=shopBays(p,e,[e],true),end=x<30?0:bays.length-1;
    assert.ok(bays[end].anchor && bays[end].s1-bays[end].s0>1.4*(bays[1].s1-bays[1].s0));
    assert.equal(bays[0].s0,0);assert.equal(bays.at(-1).s1,e.len);
    for (const q of bays) assert.ok(q.s-q.width/2>q.s0 && q.s+q.width/2<q.s1);
    assert.equal(supportedBays([t],e,bays.length,bays)[0].i,end);
  }
});

test('road edge pads use existing outlines and never promote a house',()=>{
  const pad=kind=>({kind,f:{...base(),lot:{aisles:1},x:0,z:25},roads:[{weight:1,road:{cls:'secondary'},x:0,z:0,d:25}]});
  const a=pad('retail'),b=pad('house'),all=[a,b,{kind:'strip',f:{x:0,z:78}}];
  roadPads(all);assert.deepEqual(all.map(q=>q.kind),['pad','house','strip']);
});

test('attached historic shops keep to the storeys of their row without erasing a mapped third floor',()=>{
  const row=[0,2,3].map(levels=>({kind:'mainstreet',front:0,zero:true,b:{},f:{...base(),year:1900,levels,height:0},face:{sides:[{width:8,nx:1,nz:0}]}}));
  for (const r of row) r.face.chain=row;
  historicRows(row);
  for (const [i,want] of [8.5,8.5,3*3.8+.9].entries()) assert.ok(Math.abs(massing('mainstreet',row[i].f,()=>0).height-want)<=.61);
  // A surveyed height stands as it is.
  row[1].f.height=7.9;historicRows(row);assert.equal(row[1].f.cornice.height,7.9);
});

test('construction year and material outrank regional hints for office grids',()=>{
  assert.equal(constructionYear({sourceYear:2018}),0);
  assert.equal(constructionYear({start_date:'1968-01-01'}),1968);
  const p={kind:'office',b:{id:'a'},f:{...base(),area:950,wid:26},massing:{height:52}};
  // What is likeliest of a year is not all there is of it (tower-skin.js): shares over many buildings.
  for (const [year,form,least,most] of [[1924,'curtain',0,0],[1924,'brutalist',0,0],[1971,'brutalist',.25,.6],[1971,'curtain',.02,.3],[2013,'curtain',.45,.85]]) {
    p.f.year=year;
    const share=Array.from({length:200},(_,i)=>towerFinish({...p,b:{id:'tower '+i},f:{...p.f,area:1500,wid:30}}).form===form).filter(Boolean).length/200;
    assert.ok(share>=least && share<=most,`${year} ${form} ${share}`);
  }
  p.massing.height=14;p.f.lot.aisles=3;
  assert.equal(towerFinish(p).form,'suburban');
  p.f.business='medical';assert.equal(towerFinish(p).form,'medical');
  p.b.facadeMaterial='glass';assert.equal(towerFinish(p).style,3);
});

test('compact street walls and small-lot corners favour punched openings unless dated or clad',()=>{
  const p={kind:'office',era:'new',b:{id:'wall'},f:{...base(),year:0,downtown:true,area:1500,wid:26,lot:{}},
    apron:[{}],massing:{height:42}};
  assert.equal(towerFinish(p).style,0);
  assert.equal(towerFinish(p).clad,1);
  p.built={year:1990,replaced:false};
  assert.equal(towerFinish(p).style,0);
  p.built={year:2004,replaced:true};
  assert.equal(towerFinish(p).style,0);
  p.f.year=2010;
  assert.ok(Array.from({length:100},(_,i)=>towerFinish({...p,b:{id:'wall '+i}}).style===3).filter(Boolean).length>30,'a date on the building itself outweighs its block');
  Object.assign(p.f,{year:0,downtown:false,near:{count:8,medianArea:160},lot:{aisles:1,parking:.2}});
  p.corner=[1];p.massing.height=15;
  assert.equal(towerFinish(p).style,0);
  p.b.facadeMaterial='glass';
  assert.equal(towerFinish(p).style,3);
  p.b.facadeMaterial='';p.f.lot.parking=.6;
  assert.equal(towerFinish(p).style,2);
});

test('an older core tank reserves a clear roof square and stands on the deck',()=>{
  const p={kind:'midrise',b:{},f:{...base(),year:1925,downtown:true,area:600},massing:{storeys:8},
    reg:{ring:rectPoly([-15,-10,15,10]),frame:frame(0,0,0),box:[-15,-10,15,10]}};
  assert.ok(eligibleWaterTank(p));
  for (const change of [{year:2000},{downtown:false},{region:{biome:'desert'}}]) assert.ok(!eligibleWaterTank({...p,f:{...p.f,...change}}));
  for (const storeys of [5,21]) assert.ok(!eligibleWaterTank({...p,massing:{storeys}}));
  p.waterTank=true;
  const plant=penthouse(p,30);assert.ok(plant.tank);
  const s=new Sink();drawWaterTank(s,p,plant,30);
  const ys=s.output().meshes.flatMap(q=>Array.from(q.position).filter((_,i)=>i%3===1));
  assert.equal(Math.min(...ys),30);assert.ok(Math.abs(Math.max(...ys)-36.71)<.001);
})