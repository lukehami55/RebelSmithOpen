import test from 'node:test';
import assert from 'node:assert/strict';
import {makeFrame,insideShape,wholeBoxInside,areaOf,meet} from './geometry.js';
import {readPlayground,schemeFor} from './read-playground.js';
import {planPlayground,program} from './plan-playground.js';
import {FINISHES,playSlots} from './palette.js';

test('weathered wood keeps the chip texture with a muted brown between fresh and bleached fibre',()=>{
  const fresh=FINISHES.woodchips,aged=FINISHES['woodchips-pale'],light=FINISHES['woodchips-bleached'];
  assert.equal(aged.code,fresh.code);
  const [r,g,b]=aged.rgb;
  assert.ok(r>g && g>b && r/b<1.6);
  assert.ok(fresh.rgb[1]<g && g<light.rgb[1]);
});

const frame=makeFrame(0,0,1,0);
const pad=(w=40,h=24)=>({id:1,outer:frame.rect(-w/2,-h/2,w/2,h/2),holes:[]});
const read=(p,colour,paths=[],region={},ndvi=()=>0)=>readPlayground({region,vectors:{landmarks:[],paths},
  imagery:colour?{ndvi,color(x,z,out) {const c=colour(x,z);for (let i=0;i<3;i++) out[i]=c[i];return out;}}:null},p);

test('neutral grey fibres can darken a mapped chip bed without changing its material',()=>{
  const surface={...pad(),surface:'wood_chips'};
  const finish=read(surface,x=>x<4?[128,122,119]:[184,173,165]).finish;
  assert.equal(finish,'woodchips-aged');
  assert.equal(FINISHES[finish].code,FINISHES.woodchips.code);
  assert.equal(read(surface,()=>[184,173,165]).finish,'woodchips-pale');
});

test('a cool dry upland keeps the same equipment layout as a cool mountain pad',()=>{
  const site=read(pad(),null,[],{biome:'mountain',arid:false,warm:false});
  const upland={...site,region:{biome:'highdesert',arid:true,warm:false}};
  assert.deepEqual(planPlayground(upland).pieces,planPlayground(site).pieces);
});

test('the area budget counts independent groups, with one composite and one edge beam',()=>{
  const sizes=[80,200,500,950,1800].map(a=>program(a));
  assert.ok(sizes.every((p,i)=>!i || p.groups>sizes[i-1].groups && p.decks>=sizes[i-1].decks));
  let rows=0;
  for (let k=0;k<30;k++) {
    const turn=[0,.36,1.48][k%3],f=makeFrame(35+k*7,-52,Math.cos(turn),Math.sin(turn)),p={...pad(),outer:f.rect(-20,-12,20,12)};
    const plan=planPlayground(read(p));
    assert.ok(Object.values(plan.counts).reduce((a,b)=>a+b,0)<=program(areaOf(p)).groups);
    const decks=plan.pieces.filter(q=>q.kind==='play.deck' && q.id==='set1');
    assert.ok(decks.length>=4);
    const row=plan.pieces.filter(q=>q.kind.startsWith('play.swing'));
    if (!row.length) continue;
    rows++;
    assert.ok(row.length>=2);
    assert.equal(new Set(row.map(q=>q.id)).size,1);
    const local=row.map(q=>f.local(q.x,q.z));
    const axis=Math.abs(local[1][0]-local[0][0])<1e-6?1:0,edge=axis?20:12;
    assert.ok(local.every(q=>Math.abs(q[1-axis]-local[0][1-axis])<1e-6 && Math.abs(Math.abs(q[1-axis])-edge+4.3)<1e-5));
    assert.ok(Math.abs(Math.abs(local[1][axis]-local[0][axis])-3.4)<1e-6);
  }
  assert.ok(rows>=5 && rows<=20,`${rows} of 30 with swings`);
});

test('a blank survey leaves open space and the same muted palette at every seed',()=>{
  for (const u of [0,.1,.49,.99]) assert.equal(schemeFor({},u),1);
  const o=read(pad(50,30),()=>[218,208,188]);
  assert.equal(o.finish,'woodchips-bleached');
  assert.deepEqual(o.hues,{});
  assert.deepEqual(planPlayground(o).counts,{structure:1,swing:1});
});

for (const [colour,rgb] of Object.entries({green:[28,57,39],brown:[101,73,54],black:[36,36,35],pink:[184,118,148]})) {
  test('a compact '+colour+' roof votes even on pale wood chips',()=>{
    const o=read(pad(),(x,z)=>Math.abs(x)<2 && Math.abs(z)<2?rgb:[218,208,188]);
    assert.ok(o.hues[colour]>0);
    const r=planPlayground(o);
    assert.equal(playSlots[r.scheme][3],colour);
    assert.equal(playSlots[r.pieces.find(p=>p.kind==='play.deck').variant][2],colour);
  });
}

test('rubber, sand, washed wood fibre and map overrides remain distinct',()=>{
  const surface=(rgb,tag,region)=>read({...pad(),surface:tag},()=>rgb,[],region).finish;
  assert.equal(surface([174,147,128]),'woodchips');
  assert.equal(surface([218,208,188]),'woodchips-bleached');
  assert.equal(surface([45,45,45]),'rubber-black');
  assert.equal(surface([61,94,149]),'rubber-blue');
  assert.equal(surface([226,210,165],null,{arid:true}),'playsand');
  assert.equal(surface([61,94,149],'woodchips'),'woodchips');
  assert.equal(surface([174,147,128],'sand'),'playsand');
  assert.match(surface([218,208,188],'rubber'),/^rubber-/);
});

test('a narrow pale inset survives below five percent of the pad and stays clear',()=>{
  const p=pad(50,30);
  const o=read(p,(x,z)=>Math.abs(x)<1?[218,217,216]:[174,147,128]);
  const plan=planPlayground(o);
  assert.ok(plan.regions.some(g=>g.finish==='concrete' && insideShape(0,0,g)));
  assert.ok(plan.placed.every(b=>Math.abs(b.x)>Math.abs(b.ux)*b.hu+Math.abs(b.uz)*b.hv+1));
});

test('map vertices, courtyard and intersecting concrete walks survive as a partition',()=>{
  const p={...pad(),holes:[frame.rect(-13,-4,-11,-2)]};
  const paths=[{points:[[0,-22],[0,22]],box:[0,-22,0,22],cls:'footway',sidewalk:true,width:2},
    {points:[[-30,4],[30,4]],box:[-30,4,30,4],cls:'footway',width:2}];
  const plan=planPlayground(read(p,null,paths)),walks=plan.regions.filter(g=>g.finish==='concrete');
  assert.deepEqual(plan.outline,{outer:p.outer,holes:p.holes});
  assert.ok(Math.abs(walks.reduce((a,g)=>a+areaOf(g),0)-124)<.1);
  assert.ok(Math.abs(plan.regions.reduce((a,g)=>a+areaOf(g),0)-areaOf(p))<.1);
  assert.ok(plan.placed.every(q=>wholeBoxInside(q,p)));
  for (const b of plan.placed) {
    const f=makeFrame(b.x,b.z,b.ux,b.uz),shape={outer:f.rect(-b.hu,-b.hv,b.hu,b.hv),holes:[]};
    for (const g of walks) assert.equal(meet(g,shape).length,0);
  }
});

test('equally bright fibre can be weathered or still warm',()=>{
  const chips={...pad(),surface:'wood_chips'};
  assert.equal(read(chips,()=>[197,188,176]).finish,'woodchips-pale');
  assert.equal(read(chips,()=>[207,188,157]).finish,'woodchips-blond');
});

test('the same pale RGB can be smooth sand, mottled gravel or fibre with an infrared rise',()=>{
  const survey=(v,rough)=>read(pad(),(x,z)=>{
    const d=rough && (Math.floor(x*2)+Math.floor(z*2))%2!==0?9:0;
    return [179+d,173+d,161+d];
  },[],{},()=>v).finish;
  assert.equal(survey(-.02,false),'playsand');
  assert.equal(survey(-.02,true),'peagravel');
  assert.equal(survey(.09,true),'woodchips-pale');
  assert.equal(survey(.09,false),'woodchips-pale');
});

test('pea gravel keeps a mineral texture across pale and partly overgrown warm beds',()=>{
  const bed=(edge,pale)=>read({...pad(),surface:'pea_gravel'},x=>
    x<edge?[45,95,41]:x<pale?[194,192,190]:[184,177,159],[],{},x=>x<edge?.42:.02).finish;
  assert.equal(bed(-20,-6),'peagravel-light');
  assert.equal(bed(-9,-9),'peagravel-brown');
  assert.equal(bed(-19,-19),'peagravel');
  const light=FINISHES['peagravel-light'],brown=FINISHES['peagravel-brown'];
  assert.equal(light.code,FINISHES.peagravel.code);
  assert.equal(brown.code,light.code);
  assert.ok(light.rgb.every((v,i)=>v>brown.rgb[i]));
});

test('aridity is a prior and a material tag still wins over a bright mineral signal',()=>{
  const dry=(tag,v)=>read({...pad(),surface:tag},()=>[154,135,98],[],{arid:true},()=>v).finish;
  assert.equal(dry('',.07),'playsand-ochre');
  assert.equal(dry('',.15),'woodchips');
  assert.equal(dry('pea_gravel',.07),'peagravel');
  assert.equal(read({...pad(),surface:'wood_chips'},()=>[216,199,170]).finish,'woodchips-blond');
  assert.equal(read({...pad(),surface:'engineered_wood_fiber'},()=>[222,212,195]).finish,'woodchips-bleached');
});

test('green rubber, turf and foliage with a mapped material are separate cases',()=>{
  const green=(v,surface)=>read({...pad(),surface},()=>[70,127,71],[],{},()=>v).finish;
  assert.equal(green(0),'rubber-green');
  assert.equal(green(.11),'turf-green');
  assert.equal(green(.37),'turf-green');
  assert.equal(green(.37,'sand'),'playsand');
});

test('a faint second strip needs both its own evidence and a broad blue companion',()=>{
  const survey=(major,minor)=>read(pad(60,40),(x,z)=>
    major && Math.abs(x+10)<5 && Math.abs(z)<4?[145,171,183]:
    minor && Math.abs(x-10)<1.5 && Math.abs(z)<3?[170,184,180]:[201,196,178]);
  assert.equal(survey(false,true).zones.length,0);
  assert.equal(survey(true,false).zones.length,1);
  const obs=survey(true,true);
  assert.deepEqual(obs.zones.map(z=>z.finish),['rubber-blue','rubber-blue']);
  assert.ok(obs.zones.every(z=>z.shape.outer.length===4));
  assert.ok(insideShape(-10,0,obs.zones[0].shape));
  assert.ok(insideShape(10,0,obs.zones[1].shape));
  assert.deepEqual(survey(true,true).zones,obs.zones);
});

test('blue roof-sized spots, vegetation and cold shadow do not select mats',()=>{
  const survey=(rgb,w,v)=>read(pad(),(x,z)=>Math.abs(x)<w && Math.abs(z)<w?rgb:[201,196,178],
    [],{},(x,z)=>Math.abs(x)<w && Math.abs(z)<w?v:0);
  assert.equal(survey([65,112,174],2,0).zones.length,0);
  assert.equal(survey([87,126,138],4,.32).zones.length,0);
  assert.equal(survey([61,73,88],4,.04).zones.length,0);
});

test('mat polygons partition the mapped pad around holes and a reserved walk',()=>{
  const p={...pad(),holes:[frame.rect(-5,-2,-3,2)]};
  const paths=[{points:[[0,-20],[0,20]],box:[0,-20,0,20],cls:'footway',width:2}];
  const o=read(p,(x,z)=>Math.abs(x)<9 && Math.abs(z)<5?[73,101,146]:[207,192,171],paths);
  const r=planPlayground(o),mats=r.regions.filter(q=>q.finish==='rubber-blue');
  assert.equal(mats.length,2);
  assert.ok(mats.every(q=>!insideShape(-4,0,q) && !insideShape(0,0,q)));
  assert.ok(Math.abs(r.regions.reduce((sum,g)=>sum+areaOf(g),0)-areaOf(p))<.1);
});

test('broad panels need a cool and a warm population, with low vegetation response',()=>{
  const survey=(left,v)=>read(pad(),x=>x<0?left:[208,198,175],[],{},()=>v).finish;
  assert.equal(survey([190,196,190],.01),'rubber-sand');
  assert.equal(survey([190,196,190],.09),'woodchips-pale');
  assert.equal(survey([198,196,190],.01),'playsand');
  const green=read(pad(),x=>x< -4?[122,146,115]:[175,180,174],[],{},()=>.02);
  assert.equal(green.finish,'rubber-tan');
  assert.equal(green.zones[0].finish,'rubber-green');
});

test('school pavement surrounds separate play beds, including across a tile boundary',()=>{
  const p=pad(64,28),grounds=[{kind:'school',...pad(120,100)}];
  const imagery={ndvi:()=>0,color(x,z,c) {
    const tan=Math.abs(Math.abs(x)-15)<7 && Math.abs(z)<6;
    const rgb=tan?[188,152,116]:[148,141,129];
    for (let i=0;i<3;i++) c[i]=rgb[i];
    return c;
  }};
  const sample=bounds=>readPlayground({region:{},bounds,vectors:{landmarks:[],grounds},imagery},p);
  const a=sample([-256,-256,0,0]),b=sample([0,0,256,256]);
  assert.equal(a.finish,'asphalt');
  assert.deepEqual(a.beds,b.beds);
  assert.equal(a.beds.length,2);
  const tint=planPlayground({...a,hues:{brown:18,black:11}});
  assert.ok(![1,7,20,21,23].includes(tint.scheme));
  assert.ok(a.beds.every(t=>Math.abs(areaOf(t)-168)<2));
  const g=planPlayground(a);
  assert.ok(g.placed.filter(t=>t.structure).every(t=>a.beds.some(q=>wholeBoxInside(t,q))));
  assert.ok(Math.abs(g.regions.reduce((n,q)=>n+areaOf(q),0)-areaOf(p))<.1);
  assert.ok(planPlayground({...a,beds:[],zones:[]}).pieces.every(q=>!q.kind.startsWith('play.')));
});

test('adjacent tiles share the border and reserve only one playground layout',()=>{
  const obs=readPlayground({region:{},vectors:{landmarks:[],grounds:[]}},pad());
  const a=planPlayground(obs,{bounds:[-128,-256,128,0]});
  const b=planPlayground(obs,{bounds:[-128,0,128,256]});
  assert.deepEqual(a.regions,b.regions);
  assert.deepEqual(a.borders,b.borders);
  assert.deepEqual(a.paint,b.paint);
  assert.deepEqual(a.pieces,[]);
  assert.deepEqual(a.fences,[]);
  assert.deepEqual(a.placed,[]);
  assert.ok(b.pieces.length);
  assert.deepEqual(b,planPlayground(obs));
});
