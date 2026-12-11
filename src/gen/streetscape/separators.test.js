import test from 'node:test';
import assert from 'node:assert/strict';
import {areaOf,polygonRegion,subtract,toRing} from '../ground/clip.js';
import {roundSlip,junctionPavement,planIslands} from './islands.js';
import {insideShape} from '../recreation/geometry.js';
import {bedNose,railPocket,railSeparators,splitRefuge} from './separators.js';
import {paintSeparators} from './paint.js';

const imagery={color:(x,z)=>Math.abs(z)<1.8?[205,205,205]:[130,130,130],ndvi:()=>0};
function split() {
  const a={x:0,z:0},b={x:87,z:6},c={x:137,z:6};
  const way=(a,b,z)=>({oneway:true,name:'A',a,b,speed:18,length:Math.abs(b.x-a.x),points:[[a.x,z],[b.x,z]]});
  const east={...way(a,b,6),parting:{a:-6}},west={...way(c,a,-6),parting:{b:-6}};
  const bay={...way(b,c,6),turns:{forward:[['left'],['through'],['through']]}};
  const run=(from,to)=>Array.from({length:to-from+1},(_,i)=>({mx:i+from,mz:0,twin:west,gap:5}));
  return [{edge:east,open:[false,false],run:run(0,87)},{edge:bay,open:[false,true],run:run(87,130)}];
}

test('the divided approach has one painted lead-in, a round nose, storage and a clear opening',()=>{
  const list=split(),a=splitRefuge(list,imagery);
  assert.ok(a);
  assert.deepEqual(splitRefuge(list.toReversed(),imagery).outer,a.outer);
  assert.equal(Math.min(...a.outer.map(p=>p[0])),a.nose);
  assert.equal(Math.max(...a.outer.map(p=>p[0])),a.end);
  assert.equal(a.end,115);
  assert.ok(areaOf(polygonRegion([a]))>120);
  const widths=a.lines[0].map((p,i)=>a.lines[1][i][1]-p[1]);
  assert.equal(widths[0],.26);
  assert.ok(widths.slice(1).every((w,i)=>w>=widths[i] && w-widths[i]<.1));
  const ribbons=[];
  paintSeparators({ribbon:(points,offset,width,ink)=>ribbons.push({points,width,ink})},[a]);
  assert.equal(ribbons.length,a.bars.length+2);
  assert.ok(a.bars.length>=3 && ribbons.every(q=>q.ink[2]<.3 && q.points.every(p=>p[0]<=a.nose)));
});

test('a missing pocket, weak photo, planting, short run or curve vetoes a straight split refuge',()=>{
  assert.equal(splitRefuge(split(),null),null);
  assert.equal(splitRefuge(split(),{color:()=>[180,180,180]}),null);
  assert.equal(splitRefuge(split(),{...imagery,ndvi:()=>.4}),null);
  for (const edit of [l=>delete l[1].edge.turns,l=>l[1].run.at(-1).mx=80,l=>l[0].run[12].mz=3,l=>l[1].open[0]=true]) {
    const list=split();edit(list);assert.equal(splitRefuge(list,imagery),null);
  }
});

test('a lane already cut into the median does not shift the reserved refuge a second time',()=>{
  const list=split();
  for (const r of list) for (const q of r.run) {
    const t=Math.min(1,Math.max(0,(q.mx-56)/32));
    q.mz=-1.65*t;q.gap=6.6-3.3*t;
  }
  const fit=splitRefuge(list,imagery);
  assert.ok(fit);
  assert.ok(Math.abs(fit.outer.find(([x])=>x===fit.end)[1]+1.2)<.01);
});

test('a channelising island keeps its body inside the slip pocket with rounded paved tips',()=>{
  const pocket={outer:[[0,0],[24,0],[7,10]],holes:[]},body=roundSlip(pocket);
  const a=polygonRegion([pocket]),b=polygonRegion([body]);
  assert.ok(body.outer.length>8 && areaOf(b)>areaOf(a)*.8 && areaOf(b)<areaOf(a)-2);
  assert.ok(areaOf(subtract(b,a))<.01);
  const small={outer:[[0,0],[6,0],[1,2]],holes:[]};
  assert.equal(roundSlip(small),small);
});

test('a pale arterial refuge and its paved tips partition the pocket, uniform asphalt stays unclaimed',()=>{
  const outer=[[0,0],[12,12],[24,0]],shape={outer,holes:[]},bounds=[-5,-5,30,20];
  const edges=outer.map((p,i)=>({points:[p,outer[(i+1)%3]],half:3.4,box:bounds,rank:6,oneway:true,link:i===2}));
  const solve=contrast=>{
    const tile={bounds,vectors:{nearBuildings:[],parking:[],water:[]},imagery:{ndvi:()=>0,color(x,z,target=[]) {
      target[0]=target[1]=target[2]=insideShape(x,z,shape)?190:190-contrast;return target;
    }}};
    const network={edges},pavement=[toRing(outer)],tips=junctionPavement(tile,network,pavement);
    return {tips,islands:planIslands(tile,network,pavement)};
  };
  const {tips,islands}=solve(15);
  assert.equal(islands.length,1);
  assert.ok(tips.length>0 && Math.abs(areaOf(polygonRegion([...islands,...tips]))-144)<.05);
  assert.deepEqual(solve(0),{tips:[],islands:[]});
});

function crossing() {
  const e={points:[[-75,0],[75,0]],length:150,trimA:0,trimB:0,cls:'residential',lanes:[1,1],axis:0,laneW:3.2,
    half:4.5,oneway:false,a:{edges:[]},b:{edges:[]}};
  e.a.edges.push({edge:e,out:true});e.b.edges.push({edge:e,out:false});
  const c={edge:e,from:75,to:75,at:[{x:0,z:0,dx:0,dz:1,sin:1,track:{kind:'standard_gauge'}}]};
  return {railPlan:{crossings:[c]},vectors:{},surfaceAt:()=>'road',imagery:{color:(x,z)=>Math.abs(z)<.3?[190,180,135]:[85,85,85]}};
}

test('post runs share the lead-in datum and clear the tracks, stop lines and RXR warnings',()=>{
  const tile=crossing(),built=railSeparators(tile);
  for (const sign of [-1,1]) {
    const side=built.filter(p=>Math.sign(p.x)===sign);
    assert.equal(side.filter(p=>p.kind==='street.separator').length,8);
    assert.equal(side.filter(p=>p.kind==='street.flexPost').length,5);
    assert.ok(side.every(p=>p.z===0 && Math.abs(p.x)>7 && Math.abs(p.x)<24));
  }
  for (const edit of [t=>t.imagery=null,t=>t.imagery.color=()=>[120,120,120],t=>t.railPlan.crossings[0].edge.half=3,
    t=>t.railPlan.crossings[0].at[0].track.kind='light_rail',t=>t.railPlan.crossings[0].edge.oneway=true,
    t=>t.vectors.crossings=[{point:[9,0]}],t=>t.surfaceAt=()=>'sidewalk']) {
    const t=crossing();edit(t);assert.deepEqual(railSeparators(t),[]);
  }
});

test('only a narrow opposing light-rail turn pocket yields the second yellow edge',()=>{
  const edge={oneway:true,name:'A',points:[[0,0],[100,0]]},bay={oneway:true,name:'A',points:[[-20,-13],[-60,-13]],length:40,turns:{forward:[['left']]}};
  const c={edge,at:[{track:{kind:'light_rail'}}]},list=[{edge:bay,run:[{gap:4,twin:edge}]}];
  assert.deepEqual(railPocket(list,[c]),[bay]);
  list[0].run[0].gap=8;
  assert.deepEqual(railPocket(list,[c]),[]);
  assert.deepEqual(railPocket(list,[]),[]);
});

test('a rail bed flares from a round nose to the full kerb gap and rejects short or constant beds',()=>{
  const a={mx:0,mz:0,nx:0,nz:1,gap:5},b={...a,mx:8,gap:8};
  const {outer}=bedNose([a,b]);
  assert.ok(Math.abs(Math.min(...outer.map(p=>p[0]))-1.05)<.001);
  assert.deepEqual(outer.filter(p=>p[0]===8),[[8,4.4],[8,-4.4]]);
  assert.equal(bedNose([a,{...b,mx:4}]),null);
  assert.equal(bedNose([a,{...b,gap:5}]),null);
});
