import test from 'node:test';
import assert from 'node:assert/strict';
import {site,rectangle} from '../../catalogue/existing/sample-site.js';
import {planBuildings,generateBuildings,generateFarBuildings} from './index.js';
import {belowRidge} from './massroof.js';
import {ridgeOf,solid} from './roof.js';
import {pitchedCampus,templeRoof} from './campus-build.js';
import {hydrate} from './plan.js';
import {pitched} from './far.js';
import {Sink} from './mesh.js';

function hall(name,width,depth,height,levels,year,o={}) {
  const t=site(),b={...rectangle(width,depth),kind:'university',height,levels,minHeight:0,year_built:year,start_date:String(year),name,...o};
  t.vectors.buildings=t.vectors.nearBuildings=[b];
  t.vectors.paths=[{points:[[5,-depth/2-30],[5,-depth/2-.5]]},{points:[[width/2+30,2],[width/2+.4,2]]}];
  t.buildingPlan=planBuildings(t);
  return t;
}
const top=out=>{let y=-Infinity;for (const m of out.meshes) if (m) for (let i=1;i<m.position.length;i+=3) y=Math.max(y,m.position[i]);return y;};
const NAMES=['Old Main','Baker Hall','Life Sciences Building','Hill Library','Student Union','West Residence Hall','Performing Arts Center','Recreation Center','Heating Plant','Museum of Art','Sigma Nu'];

test('every kind of university building stands, near and far alike, at every age, and twice the same',()=>{
  for (const name of NAMES) for (const year of [1912,1966,2012]) {
    const t=hall(name,name==='Sigma Nu'?30:58,name==='Sigma Nu'?16:20,name==='Sigma Nu'?9.5:13.5,3,year),p=t.buildingPlan.buildings[0];
    assert.ok(p.campus,`${name} ${year}`);
    const out=generateBuildings(t);
    assert.deepEqual(out.meta.errors,[],`${name} ${year}`);
    for (const m of out.meshes) if (m) for (const v of m.position) if (!Number.isFinite(v)) assert.fail(`${name} ${year} ${m.material}`);
    const near=top(out),far=top(generateFarBuildings(t));
    assert.ok(far>0 && Math.abs(near-far)<4.5,`${name} ${year}: near ${near.toFixed(1)}, far ${far.toFixed(1)}`);
    const again=generateBuildings(hall(name,name==='Sigma Nu'?30:58,name==='Sigma Nu'?16:20,name==='Sigma Nu'?9.5:13.5,3,year)),n=o=>o.meshes.reduce((s,m)=>s+(m?.index.length ?? 0),0);
    assert.equal(n(again),n(out));
  }
});

test('the door stands where the mapped walk ends',()=>{
  for (const year of [1912,1966,2012]) {
    const t=hall('Baker Hall',58,20,13.5,3,year),d=t.buildingPlan.buildings[0].door;
    assert.ok(Math.abs(d.x-5)<.6 && Math.abs(d.z+10)<.6 && d.dirZ<-.9,JSON.stringify(d));
  }
});

test('a bell tower is a tower and a greenhouse is of glass',()=>{
  const bell=hall('Memorial Campanile',9,9,48,0,1929),out=generateBuildings(bell);
  assert.deepEqual(out.meta.errors,[]);
  const tops=[top(out),top(generateFarBuildings(bell))];
  assert.ok(tops.every(y=>Math.abs(y-48)<2),tops.join());
  const house=generateBuildings(hall('Botany Greenhouse',30,16,5,1,1990));
  assert.deepEqual(house.meta.errors,[]);
});

test('a bell tower mapped as blocks keeps their height and gets its belfry',()=>{
  const part=(w,height)=>({...rectangle(w,w),height,minHeight:0,part:true}),t=hall('Founders Bell Tower',12,12,0,0,1931,{hasParts:true,parts:[part(12,8),part(7,41)]}),p=t.buildingPlan.buildings[0];
  assert.equal(p.campus?.use,'bell');assert.equal(p.parts ?? null,null);
  const y=top(generateBuildings(t));
  assert.ok(y>38 && y<44,`${y}`);
});

test('a ridge fitted the short way across a long hall is turned along it and stays under what the survey saw',()=>{
  const s=solid({rect:[0,0,46,21],eave:4.8,slope:.47,axis:'v',type:'gable',hip:[false,false],over:[.5,.5,.5,.5]}),obs={planes:[{pitch:25,a:0,b:.47,area:436},{pitch:25,a:.47,b:0,area:324},{pitch:25,a:-.47,b:0,area:276}]};
  assert.ok(ridgeOf(s)>15);
  const q=belowRidge(s,9.3,obs);
  assert.ok(ridgeOf(q)<9.4 && ridgeOf(q)>8);assert.equal(q.axis,'u');assert.deepEqual(q.hip,[true,true]);
  assert.equal(belowRidge(s,16,obs),s);
});

test('gables and dormers of old halls stay under the ridge and clear of each other, and no later hall has any',()=>{
  let gables=0,dormers=0;
  for (let i=0;i<24;i++) {
    const old=hall(`Hall ${i}`,46+i,15,13,3,1912,{roofShape:'gabled',id:`w${i}`}),p=hydrate(old.buildingPlan.buildings[0]),m=pitchedCampus(p,old);
    assert.ok(m,'pitched');
    const ridge=ridgeOf(m.pitch.solids[0]);
    for (const [k,a] of m.dormers.entries()) {
      gables+=Boolean(a.gable);dormers+=!a.gable;
      assert.ok(ridgeOf(a.solid)<ridge+.01,`${i}`);
      for (const b of m.dormers.slice(k+1)) if (a.s===b.s) assert.ok(Math.abs(a.c-b.c)>(a.w+b.w)/2,`${i}: ${a.c} ${b.c}`);
    }
    const late=hall(`Hall ${i}`,46+i,15,13,3,2010,{roofShape:'gabled',id:`w${i}`});
    assert.equal(pitchedCampus(hydrate(late.buildingPlan.buildings[0]),late)?.dormers.length ?? 0,0);
  }
  assert.ok(gables>8 && dormers>20,`${gables} ${dormers}`);
});
test('the roof over a temple front starts at the eaves of its hall, and the walls with it',()=>{
  const gable=(rect,eave,axis,slope)=>solid({rect,eave,slope,axis,type:'gable',hip:[false,false],over:[.4,.4,.4,.4]}),p={campus:{way:{i:0}},reg:{frame:{local:(x,z)=>[x,z]}}},edges=[{len:12,at:(s,o)=>[36-s,22+o]}];
  for (const [low,want] of [[5,12.4],[12.2,12.2]]) {
    const pitch={eave:low,solids:[gable([24,14,36,22],low,'v',.9),gable([0,0,60,18],12.4,'u',.55)]};
    templeRoof(p,pitch,edges);
    assert.equal(pitch.solids[0].eave,want);assert.equal(pitch.eave,want);assert.equal(pitch.solids[1].eave,12.4);
    if (low<12) assert.ok(ridgeOf(pitch.solids[0])<ridgeOf(pitch.solids[1])+.01);
  }
});
const roofed=(rect,eave,axis,slope)=>solid({rect,eave,slope,axis,type:'gable',hip:[false,false],over:[.4,.4,.4,.4]});
test('no gable stands behind a balustrade, and the one behind a pediment stays',()=>{
  const edges=[{len:12,F:(s,y,o=0)=>[36-s,y,22+o],at:(s,o=0)=>[36-s,22+o]}],tile={surfaceAt:()=>'ground',height:()=>0};
  for (const [use,scheme,flat] of [['hall',.2,true],['main',.9,false]]) for (const low of [5,12.4]) {
    const p={campus:{way:{i:0,s:6},step:12,age:'old',portico:true,use,scheme,fh:3.5,floors:3,wall:{code:0},stone:[.6,.6,.5]},reg:{frame:{local:(x,z)=>[x,z]}}},pitch={eave:low,solids:[roofed([24,14,36,22],low,'v',.9),roofed([0,0,60,18],12.4,'u',.55)]};
    templeRoof(p,pitch,edges,tile);
    const rise=ridgeOf(pitch.solids[0])-12.4;
    assert.ok(flat?rise<.7:rise>1.5,`${use} ${low}: ${rise}`);assert.equal(pitch.eave,12.4);
  }
});
test('the distant shell closes the wall over a lower wing',()=>{
  const sink=new Sink();
  pitched(sink,{reg:{frame:{local:(x,z)=>[x,z],world:(u,v)=>[u,v],angle:0,c:1,s:0}}},0,{eave:6,solids:[roofed([0,0,60,18],12,'u',.5),roofed([24,14,36,30],6,'v',.5)]},{roofCode:0,roof:[.3,.3,.3]},[.5,.3,.2]);
  let area=0;
  for (const m of sink.output().meshes) for (let i=0;i<m.index.length;i+=3) {
    const [a,b,c]=[0,1,2].map(k=>{const j=m.index[i+k]*3;return [m.position[j],m.position[j+1],m.position[j+2]];});
    if ([a,b,c].every(q=>Math.abs(q[2]-18)<.05 && q[0]>23.9 && q[0]<36.1)) area+=Math.abs((b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]))/2;
  }
  assert.ok(area>45,`${area}`);
});
