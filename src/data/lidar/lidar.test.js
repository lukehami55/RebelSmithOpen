import test from 'node:test';
import assert from 'node:assert/strict';
import {encodeIndex,parseYear,polygonCells} from '../../../tools/lidar/index-format.mjs';
import {sampleSources,verifiedMetres} from '../../../tools/lidar/source-units.mjs';
import {decodeIndex,projectsAt,verticalUnit} from './coverage.js';
import {readFileSync} from 'node:fs';
import {selectNodes,subtreeGuesses,walkHierarchy} from './ept.js';
import {canopyModel,dropLinear,fillPits,measureCrowns,segmentCrowns,treePoints} from './canopy.js';
import {fitPlane,measureRoof,segmentPlanes} from './roofs.js';
import {applyDatum,classProfile} from './points.js';
import {rasterFootprints} from './footprints.js';
import {surveyCells} from './index.js';
import {mercatorFrame} from './frame.js';
import {computeWorldOrigin,toGeo} from '../geography.js';
import {rng} from '../../core/rng.js';

function cloud(list) {
  const n=list.length,out={n,x:new Float32Array(n),z:new Float32Array(n),y:new Float32Array(n),hag:new Float32Array(n),
    cls:new Uint8Array(n),rn:new Uint8Array(n).fill(1),nr:new Uint8Array(n).fill(1)};
  list.forEach((p,i)=>{
    out.x[i]=p.x;out.z[i]=p.z;out.y[i]=out.hag[i]=p.y;
    out.cls[i]=p.cls ?? 1;out.rn[i]=p.rn ?? 1;out.nr[i]=p.nr ?? 1;
  });
  return out;
}
const none=rasterFootprints([],[0,0,60,60]);
test('shared survey pass keeps vehicle bands, roof indices, tile density and outside strips independent',()=>{
  const box=[-1,-1,3,3],buildings=[{area:200}],data=cloud([
    {x:0,z:0,y:4},{x:-.2,z:.1,y:.1},{x:.5,z:.5,y:1},{x:.6,z:.6,y:3.4},
    {x:.3,z:.3,y:5.2,cls:6},{x:.2,z:.2,y:5.8,cls:5},{x:2,z:1,y:1,cls:4},
    {x:3,z:0,y:3.5},...Array(260).fill({x:1,z:1,y:.1}),
  ]);
  let calls=0;
  const footprints={at(x,z){calls++;return x===0 && z===0?0:-1;}};
  const {vehicles,members,ledges,inside}=surveyCells(data,box,footprints,{vegetation:true},buildings,[0,0,2,2]);
  assert.equal(calls,data.n);
  assert.equal(inside,data.n-3);
  assert.deepEqual(members,[[0]]);
  assert.equal(vehicles.bare[4],1);
  assert.equal(vehicles.bare[10],255);
  assert.equal(vehicles.car[5],1);
  assert.equal(vehicles.car[11],0);
  assert.equal(vehicles.tall[5],1);
  assert.equal(vehicles.tall[8],0);
  assert.deepEqual([vehicles.brush[10],vehicles.brush[5]],[0,1]);
  assert.equal(ledges.data[5],52);
  assert.equal(ledges.data[8],0);
  assert.equal(surveyCells(data,box,none,{vegetation:false},[],box).ledges,null);
});
function tree(random,cx,cz,height,radius,count) {
  return Array.from({length:count},()=>{
    const r=radius*Math.sqrt(random()),t=random()*2*Math.PI;
    return {x:cx+r*Math.cos(t),z:cz+r*Math.sin(t),y:height-.5*height*(r/radius)**2-random()*.6,nr:2};
  });
}
function crowns(list,footprints=none,cell=.5) {
  const points=cloud(list),picked=treePoints(points,{vegetation:false},footprints,()=>NaN);
  const model=canopyModel(points,picked,[0,0,60,60],cell);
  return measureCrowns(model,segmentCrowns(model),points,picked,footprints);
}

test('coverage index round trips and ranks projects',()=>{
  const square=(w,s,e,n)=>[[[[w,s],[e,s],[e,n],[w,n],[w,s]]]];
  const make=(name,density,polygon)=>({name,year:parseYear(name),density,cube:[-100,200,-5,4096],span:128,step:6,rows:polygonCells(polygon).rows});
  const index=decodeIndex(encodeIndex([make('A_2010',1,square(-94,44,-92,46)),make('B_1_B22',12.5,square(-93.5,44.5,-92,46))]));
  assert.deepEqual(projectsAt(index,45,-93).map(p=>p.name),['B_1_B22','A_2010']);
  assert.deepEqual(projectsAt(index,44.2,-93.9).map(p=>p.name),['A_2010']);
  assert.deepEqual(projectsAt(index,10,-60),[]);
  assert.deepEqual(index.projects[1].cube,[-100,200,-5,4096]);
  assert.equal(index.projects[1].density,12.5);
});

test('project years',()=>{
  assert.equal(parseYear('USGS_LPC_MN_Phase4_Metro_F_2011_LAS_2016'),2011);
  assert.equal(parseYear('MN_CentralMissRiver_4_B22'),2022);
  assert.equal(parseYear('MN_FullState'),0);
});

test('packed metre flags cross byte boundaries and default off on both legacy formats',()=>{
  const projects=Array.from({length:10},(_,i)=>({name:String(i),year:2020,density:1,cube:[0,0,0,1],
    span:128,step:6,rows:[],verticalCrs:6360,verifiedMetres:[0,7,9].includes(i)}));
  const bytes=encodeIndex(projects);
  assert.deepEqual([...bytes.slice(-2)],[129,2]);
  assert.deepEqual(decodeIndex(bytes).projects.map(p=>p.verifiedMetres),projects.map(p=>p.verifiedMetres));
  for (const size of [2,22]) {
    const old=decodeIndex(bytes.slice(0,-size)).projects;
    assert.ok(old.every(p=>p.verifiedMetres===false));
    assert.equal(old[0].verticalCrs,size===2?6360:undefined);
  }
  assert.throws(()=>decodeIndex(bytes.slice(0,-1)),/truncated/);
});

test('only three distinct inserted sources with matching vertical units and spans prove conversion',async()=>{
  const foot=verticalUnit(6360),list=Array.from({length:202},(_,i)=>({
    path:'dir/'+i+'.laz',status:'inserted',bounds:[0,0,-2,1,1,100*foot-2]}));
  const las={minz:3,maxz:103,comp_spatialreference:'PROJCS["XY",UNIT["metre",1]],VERT_CS["Z",UNIT["US survey foot",'+foot+']]'};
  const files={'list.json':list,'0.json':{path:list[0].path,metadata:las},
    '1.json':{'101.laz':{path:list[101].path,metadata:{'readers.las':las}}},
    '201.json':{path:list[201].path,metadata:las}};
  const read=()=>sampleSources('test',async url=>files[url.split('/').pop()]);
  const samples=await read();
  assert.deepEqual(samples.map(s=>s.index),[0,101,201]);
  assert.ok(verifiedMetres(samples,foot));
  for (const change of [{high:98},{min:103},{low:null},{compound:'PROJCS["XY",UNIT["foot",0.3048]]'},
    {compound:'VERT_CS["Z",UNIT["metre",1]]'},{file:'0.laz'},{high:100*foot*1.0011-2}]) {
    assert.equal(verifiedMetres([samples[0],{...samples[1],...change},samples[2]],foot),false);
  }
  assert.equal(verifiedMetres(samples,1),false);
  list[101].status='failed';
  assert.equal(verifiedMetres(await read(),foot),false);
});

test('published project years and vertical units survive metadata-only encoding',()=>{
  const bytes=readFileSync(new URL('../../../public/assets/lidar/index.bin',import.meta.url));
  const index=decodeIndex(bytes);
  assert.ok(index.projects.every(p=>p.year>=1900 && p.year<2100));
  assert.ok(index.projects.some(p=>p.verticalCrs===6360));
  assert.deepEqual(encodeIndex(index.projects),new Uint8Array(bytes));
});

test('source units resolve ambiguous sea-level ground, but not a strong contradiction',()=>{
  const make=y=>cloud(Array.from({length:301},(_,i)=>({x:i%10,z:i%8,y:y+(i?0:20),cls:i?2:1})));
  const box=[0,0,10,10],p=make(1),foot=verticalUnit(6360);
  assert.equal(applyDatum(p,box,()=>.3048,foot).unit,foot);
  assert.ok(Math.abs(p.hag[0]-6.096)<.001);
  assert.equal(applyDatum(make(100),box,()=>100,foot).unit,1);
  assert.equal(verticalUnit(0),undefined);
});

test('strong DEM fit beats either catalogue unit, including near sea level',()=>{
  const box=[0,0,10,10],foot=verticalUnit(6360);
  const fit=(y,dem,hint)=>applyDatum(cloud(Array.from({length:300},(_,i)=>({x:i%10,z:i%8,y,cls:2}))),box,()=>dem,hint);
  assert.equal(fit(2.604,2.6,foot).unit,1);
  assert.ok(Math.abs(fit(.6,.6*foot,1).unit-foot)<1e-6);
  assert.equal(fit(.1,.095,foot).unit,foot);
  assert.equal(fit(.1,.095,undefined).unit,1);
  assert.equal(fit(.6,.6*foot,undefined).unit,1);
  assert.equal(fit(-.8,0,1).unit,1);
  assert.equal(fit(-3,0,1).unit,1);
  assert.ok(fit(-3,-3*foot,1).unit<.31);
  assert.equal(fit(3,12,foot).unit,foot);
});

test('converted foot surveys keep metric heights at low and high elevations within datum range',()=>{
  const fit=(y,h,verified=true,hint=verticalUnit(6360))=>{
    const p=cloud(Array.from({length:301},(_,i)=>({x:i%10,z:i%8,y:y+(i?0:20),cls:i?2:1})));
    const datum=applyDatum(p,[0,0,10,10],()=>h,hint,verified);
    return {...datum,height:p.hag[0]};
  };
  for (const [y,h] of [[.1,.09],[2,.61],[200,200]]) assert.equal(fit(y,h).height,20);
  assert.equal(fit(2,.61).decisive,true);
  assert.equal(fit(2,.61,true,1).unit,1);
  assert.equal(fit(2,.61,false).unit,verticalUnit(6360));
  assert.equal(fit(9,3).unit,verticalUnit(6360));
});

test('zero and void DEM samples do not vote on scale or offset',()=>{
  const values=[0,0,0,0,-9999,NaN,2.5];
  const p=cloud(values.map((_,i)=>({x:i*8,z:0,y:2.5,cls:2})));
  const result=applyDatum(p,[0,0,56,1],x=>values[x/8],verticalUnit(6360));
  assert.equal(result.unit,1);
  assert.equal(result.offset,0);
  assert.equal(result.mad,0);
});

test('local frame matches Web Mercator',()=>{
  const origin=computeWorldOrigin(45,-93),frame=mercatorFrame([256,-512,512,-256],origin);
  const [lat,lon]=toGeo(300,-300,origin),R=6378137;
  const mx=lon*Math.PI/180*R,my=Math.log(Math.tan(Math.PI/4+lat*Math.PI/360))*R;
  assert.ok(Math.abs(frame.toX(mx)-300)<.005);
  assert.ok(Math.abs(frame.toZ(my)+300)<.005);
});

test('hierarchy starts at the step and crosses into continued subtrees',async ()=>{
  const project={cube:[0,0,0,102400],step:6};
  const files={'6-1-1-0':{'6-1-1-0':900,'7-2-2-0':800,'8-4-4-0':700,'9-8-8-0':-1},'9-8-8-0':{'9-8-8-0':650,'10-16-16-0':50}};
  const read=[];
  const nodes=await walkHierarchy(project,[1610,1610,1640,1640],1,async key=>{read.push(key);return files[key] ?? null;},{zRange:[[0,60]]});
  assert.deepEqual(read,['6-1-1-0','9-8-8-0']);
  assert.deepEqual(nodes.map(n=>n.key),['7-2-2-0','8-4-4-0','9-8-8-0','10-16-16-0']);
  assert.equal(nodes[2].count,650);
});

test('hierarchy falls back to the root and reports emptiness',async ()=>{
  const read=[];
  const nodes=await walkHierarchy({cube:[0,0,0,102400],step:6},[1,1,50,50],1,async key=>{read.push(key);return null;},{zRange:[[0,10]]});
  assert.deepEqual(nodes,[]);
  assert.equal(read.at(-1),'0-0-0-0');
  assert.deepEqual(subtreeGuesses({cube:[0,0,0,64],step:6},[-5,-5,.5,.5],[[0,.5]]),['6-0-0-0']);
});

test('node selection respects the budget, covers the tile and stops early',()=>{
  const nodes=[{key:'coarse',count:30000,depth:8,box:[-100,-100,400,400]}];
  for (let j=0;j<4;j++) for (let i=0;i<4;i++) nodes.push({key:`f${i}${j}`,count:40000,depth:10,box:[i*64,j*64,(i+1)*64,(j+1)*64]});
  const box=[0,0,256,256];
  const wide=selectNodes(nodes,box,1,{maxBytes:8e6});
  assert.ok(wide.bytes<=8e6 && wide.coverage>.99 && wide.chosen.length>6);
  const tight=selectNodes(nodes,box,1,{maxBytes:5e5});
  assert.ok(tight.bytes<=5e5 && tight.chosen.length>=1);
  // A dense project must not be read to exhaustion.
  assert.ok(wide.chosen.length<nodes.length || wide.density<14);
});

test('on a slope, stacked nodes each cover their own part',()=>{
  const box=[0,0,256,256],low={key:'low',count:100000,box,z:[0,64]},high={key:'high',count:40000,box,z:[64,128]};
  const ground=x=>x/2; // the western half is in the low node, the eastern half in the high one
  const both=selectNodes([low,high],box,1,{maxBytes:8e6,ground});
  assert.equal(both.chosen.length,2);
  const one=selectNodes([low],box,1,{maxBytes:8e6,ground});
  assert.ok(one.coverage<.6 && both.coverage>.99);
});

test('pits close without growing the crown',()=>{
  const height=new Float32Array(25);
  for (let j=1;j<4;j++) for (let i=1;i<4;i++) height[j*5+i]=10;
  height[12]=1;
  const filled=fillPits(height,5,5);
  assert.equal(filled[12],10);
  assert.equal(filled[0],0);
});

test('pit filling keeps the upper median of positive neighbours, including at the fill threshold',()=>{
  const offsets=[0,1,2,3,5,6,7,8];
  for (let n=4;n<=8;n++) for (const center of [0,6.2,9]) {
    const around=[19,2,14,10,5,7,6,10].slice(0,n);
    const heights=new Float32Array(9);
    around.forEach((h,k)=>heights[offsets[k]]=h);
    heights[4]=center;
    const want=heights.slice(),mid=around.sort((a,b)=>a-b)[n>>1];
    if (n>=5 && heights[4]<mid*.62) want[4]=mid;
    assert.deepEqual(fillPits(heights,3,3,1),want);
  }
});

test('separate and touching trees are found at their centres',()=>{
  const random=rng(5);
  const found=crowns([...tree(random,15,15,14,4,300),...tree(random,22,15,12,3.5,240),...tree(random,45,40,6,2,80)]).sort((a,b)=>a.x-b.x);
  assert.equal(found.length,3);
  [[15,15,14,4],[22,15,12,3.5],[45,40,6,2]].forEach(([x,z,h,r],i)=>{
    assert.ok(Math.hypot(found[i].x-x,found[i].z-z)<1,`centre ${i}`);
    assert.ok(Math.abs(found[i].height-h)<1.2,`height ${i}`);
    assert.ok(Math.abs(found[i].radius-r)<1,`radius ${i}`);
  });
});

test('an old open-grown tree with many tops is one broad crown; three trees side by side stay three',()=>{
  // Seven domes in a ring and a middle, as the big limbs of an oak: wider than tall.
  const random=rng(31),oak=[[30,30,15.5],...Array.from({length:6},(_,k)=>[30+5.4*Math.cos(k*Math.PI/3),30+5.4*Math.sin(k*Math.PI/3),14.2+.6*random()])];
  const broad=crowns(oak.flatMap(([x,z,h])=>Array.from({length:520},()=>{const r=3.7*Math.sqrt(random()),t=random()*6.283;return {x:x+r*Math.cos(t),z:z+r*Math.sin(t),y:h-.24*h*(r/3.7)**2-random()*.5,nr:2};})));
  assert.equal(broad.length,1);
  assert.ok(broad[0].radius>7.5 && Math.hypot(broad[0].x-30,broad[0].z-30)<1);
  const three=[[30,30],[37.5,30],[33.8,36.6]].flatMap(([x,z])=>tree(random,x,z,14,4,420));
  assert.equal(crowns(three).length,3);
});

test('leaf-off support requires depth, branching and multiple echoes in the measured cloud',()=>{
  const random=rng(18),cloud=tree(random,24,24,14,4,180);
  for (const p of cloud) p.y-=random()*3;
  const [c]=crowns(cloud);
  assert.equal(c.branching,true);
  assert.ok(c.crownBase>2);
  const [single]=crowns(cloud.map(p=>({...p,nr:1})));
  assert.ok(!single?.branching);
  const [flat]=crowns(cloud.map(p=>({...p,y:10})));
  assert.ok(!flat?.branching);
});

test('sparse returns still give one crown',()=>{
  const found=crowns(tree(rng(9),30,30,15,4.5,70),none,1);
  assert.equal(found.length,1);
  assert.ok(Math.hypot(found[0].x-30,found[0].z-30)<1.5);
});

test('wires, sheds, roofs and rooftop plant are not trees',()=>{
  const random=rng(3),wire=[],shed=[],plant=[];
  for (let i=0;i<220;i++) wire.push({x:5+random()*50,z:10+random()*.3,y:random()<.5?9:11});
  for (let i=0;i<200;i++) shed.push({x:30+random()*6,z:30+random()*6,y:3+random()*.04});
  for (let i=0;i<80;i++) plant.push({x:12+random()*4,z:42+random()*4,y:9+random()*.3,nr:2});
  const building={outer:[[8,38],[20,38],[20,50],[8,50]],holes:[],box:[8,38,20,50]};
  const footprints=rasterFootprints([building],[0,0,60,60]);
  const points=cloud([...wire,...shed,...plant]),picked=treePoints(points,{vegetation:false},footprints,()=>6);
  const model=canopyModel(points,picked,[0,0,60,60],.5);
  assert.deepEqual(measureCrowns(model,segmentCrowns(model),points,picked,footprints),[]);
});

test('a wire beside a tree leaves the tree whole',()=>{
  const random=rng(4),list=tree(random,30,30,12,4,260),wire=[];
  for (let i=0;i<100;i++) wire.push({x:5+random()*18,z:30,y:9+random()*.2});
  const points=cloud([...list,...wire]),kept=dropLinear(points,points.x.length?[...points.x.keys()]:[],none);
  assert.ok(kept.filter(i=>i<list.length).length>list.length*.93);
  assert.ok(kept.filter(i=>i>=list.length).length<45);
});

test('traffic on a bridge deck is ignored',()=>{
  const random=rng(6),list=[];
  for (let i=0;i<300;i++) list.push({x:20+random()*10,z:20+random()*10,y:6,cls:17},{x:20+random()*10,z:20+random()*10,y:8+random()*.5,nr:2});
  assert.deepEqual(treePoints(cloud(list),{vegetation:false},none,()=>NaN),[]);
});

test('plane fit is exact on a plane and refuses a line',()=>{
  const x=[0,1,0,1,.5],z=[0,0,1,1,.3],y=x.map((v,i)=>.4*v-.2*z[i]+7);
  const {a,b,c}=fitPlane(x,z,y,[0,1,2,3,4]);
  assert.ok(Math.abs(a-.4)<1e-9 && Math.abs(b+.2)<1e-9 && Math.abs(c-7)<1e-9);
  assert.equal(fitPlane([0,1,2],[0,1,2],[0,1,2],[0,1,2]),null);
});

// A gable 12 m by 8 m, ridge along x at z=4, eave 3 m, ridge 5 m, over ground at `ground`.
function gable(random,{count=240,ground=100,noise=.04}={}) {
  return Array.from({length:count},()=>{
    const x=random()*12,z=random()*8;
    return {x,z,y:ground+5-.5*Math.abs(z-4)+(random()-.5)*noise};
  });
}
const house={outer:[[0,0],[12,0],[12,8],[0,8]],holes:[],box:[0,0,12,8],area:96,id:'h'};
test('edge returns and one patch of ground cannot establish a missing roof',()=>{
  const edge=Array.from({length:260},(_,i)=>({x:i%12,z:i%2?7.9:.1,y:100}));
  assert.equal(measured([...edge,{x:3,z:3,y:100},{x:3.2,z:3,y:100}]),null);
  assert.deepEqual(measured([...edge,...[3,6,9].map(x=>({x,z:4,y:100}))]),{absent:true});
});

function measured(list,ground=100) {
  const points=cloud(list);
  for (let i=0;i<points.n;i++) points.hag[i]=points.y[i]-ground;
  return measureRoof(points,[...points.x.keys()],house,ground,{buildings:false});
}

test('a gable gives two planes, its ridge axis and heights',()=>{
  const roof=measured(gable(rng(8)));
  assert.equal(roof.shape,'pitched');
  assert.equal(roof.planes.length,2);
  assert.ok(Math.abs(roof.ridge-5)<.2 && Math.abs(roof.eave-3)<.3);
  assert.ok(Math.min(roof.axis,Math.PI-roof.axis)<.05);
  assert.deepEqual(roof.planes.map(p=>Math.round(p.azimuth/90)%4).sort(),[0,2]);
  for (const p of roof.planes) {
    assert.ok(Math.abs(p.pitch-26.6)<1.5);
    assert.ok(Math.abs(p.area-48)<8);
    assert.ok(p.polygon.length>=4);
  }
  assert.ok(roof.confidence>.7);
});

test('tower peaks require neighbouring hard returns and stay distinct',()=>{
  const flat=gable(rng(1),{count:500}),tip=x=>[0,.2,.3,.4].map(d=>({x:x+d,z:4,y:130-d}));
  assert.deepEqual(measured([...flat,...tip(1),...tip(11)]).peaks,[{x:1,z:4,y:130},{x:11,z:4,y:130}]);
  assert.equal(measured([...flat,tip(1)[0]]).peaks?.length,0);
});

test('a flat roof is flat; a missing building is reported; foliage is not trusted',()=>{
  const random=rng(2);
  const flat=measured(Array.from({length:150},()=>({x:random()*12,z:random()*8,y:104+random()*.05})));
  assert.ok(flat.flat && flat.axis===null && Math.abs(flat.eave-4)<.1);
  assert.deepEqual(measured(Array.from({length:60},()=>({x:random()*12,z:random()*8,y:100+random()*.1}))),{absent:true});
  const leafy=measured(Array.from({length:200},()=>({x:random()*12,z:random()*8,y:103+random()*9,nr:3,rn:random()<.5?3:1})));
  assert.ok(!leafy || leafy.confidence<.45);
});

test('planes are deterministic',()=>{
  const list=gable(rng(8)),run=()=>segmentPlanes(list.map(p=>p.x),list.map(p=>p.z),list.map(p=>p.y),{seed:4}).map(({a,b,c})=>[a,b,c]);
  assert.deepEqual(run(),run());
});

test('equal disconnected flat patches are separate and assigned in point order, even when coplanar',()=>{
  const x=[],z=[],y=[];
  for (const offset of [-8,12]) for (let i=0;i<6;i++) for (let j=0;j<6;j++) {
    x.push(offset+i*.6);z.push(j*.6);y.push(13);
  }
  const planes=segmentPlanes(x,z,y,{seed:3});
  assert.equal(planes.length,2);
  for (const [k,p] of planes.entries()) {
    assert.equal(p.c,13);
    assert.deepEqual(p.members.toSorted((a,b)=>a-b),Array.from({length:36},(_,i)=>36*k+i));
  }
});

test('a large roof samples every other hard return for its fit but keeps every return in its height cells',()=>{
  const random=rng(27),list=[];
  for (let i=0;i<1001;i++) {
    const x=random()*12,z=random()*8;
    list.push({x,z,y:104},{x,z,y:110});
  }
  const points=cloud(list),building={id:'large',box:[0,0,30,20],area:600};
  for (let i=0;i<points.n;i++) points.hag[i]=points.y[i]-100;
  const roof=measureRoof(points,[...points.x.keys()],building,100,{buildings:false});
  assert.equal(roof.points,1001);
  assert.equal(roof.fitted,1);
  assert.equal(roof.ridge,4);
  assert.equal(roof.cells.y[0],110);
  assert.ok(Number.isNaN(roof.cells.y.at(-1)));
});

test('datum shift, feet and a foreign datum',()=>{
  const ground=(x,z)=>200+.05*x-.02*z,box=[0,0,60,60];
  const build=convert=>{
    const random=rng(7),list=[];
    for (let i=0;i<900;i++) {
      const x=random()*60,z=random()*60;
      list.push({x,z,y:convert(ground(x,z)+(i%3?0:8)),cls:i%3?2:1});
    }
    return cloud(list);
  };
  const shifted=build(v=>v+.4),a=applyDatum(shifted,box,ground);
  assert.equal(a.mode,'dem');
  assert.ok(Math.abs(a.offset-.4)<.01 && Math.abs(shifted.hag[0]-8)<.02);
  const feet=build(v=>v/.3048006),b=applyDatum(feet,box,ground);
  assert.ok(b.unit<.31 && b.decisive && Math.abs(feet.hag[0]-8)<.05);
  const foreign=build(v=>v+30),c=applyDatum(foreign,box,ground);
  assert.equal(c.mode,'lidar');
  assert.ok(Math.abs(foreign.hag[0]-8)<.4);
  assert.ok(Math.abs(foreign.y[0]-ground(foreign.x[0],foreign.z[0])-8)<.4);
});

test('class trust needs real use of the classes',()=>{
  const random=rng(1),list=Array.from({length:400},()=>({x:random()*60,z:random()*60,y:8,cls:5}));
  assert.equal(classProfile(cloud(list),none.at).vegetation,true);
  assert.equal(classProfile(cloud(list.map(p=>({...p,cls:1}))),none.at).vegetation,false);
});
