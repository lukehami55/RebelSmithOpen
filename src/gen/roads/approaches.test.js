import test from 'node:test';
import assert from 'node:assert/strict';
import {buildNetwork} from './network.js';
import {accessCorridor,fitApproaches,freewayVerge,reserveDrives} from './approaches.js';
import {areaOf,intersect,rectRegion} from '../ground/clip.js';
import {buildLanes,laneOffsets,turnArc} from './lanes.js';
import {approachStations,bayRun,readBayHeads} from './sections.js';
import {dist} from '../../core/line.js';

const box=[-150,-150,150,150];
const way=(id,points,extra={})=>({id,points,box,cls:'secondary',level:0,...extra});
const near=(a,b)=>assert.ok(Math.abs(a-b)<.001,`${a} != ${b}`);

test('an enclosed winding drive keeps one surface when an inferred lot covers only its first stretch',()=>{
  const read=(ndvi,extra={})=>{
    const {edges}=buildNetwork([way('d',[[0,0],[20,1],[40,-1],[60,1],[90,0]],
      {cls:'service',service:'driveway',...extra})],{ndvi});
    return edges;
  };
  const grass=(x,z)=>Math.abs(z)>4.1?.35:-.08;
  const edges=read(grass),drive=edges[0],lot=rectRegion([0,-11,44,11]);
  assert.ok(drive.privateRun);
  near(drive.half,3.1);
  const kept=reserveDrives(lot,edges,box);
  near(areaOf(intersect(kept,rectRegion([5,-5,40,5]))),0);
  assert.ok(areaOf(kept)>0);
  for (const sample of [read((x,z)=>z>4?.35:-.08),read(grass,{width:7}),read(()=>null)])
    assert.strictEqual(reserveDrives(lot,sample,box),lot);
});

test('freeway cut follows the lit outside strip and stops at canopy or a bridge',()=>{
  const e={points:[[0,0],[120,0]],half:9,oneway:true,freeway:true,box};
  const imagery={ndvi:(x,z)=>z>11?.23:-.1,color:(x,z)=>[80,x<64 && z<22?125:50,80]};
  fitApproaches([e],new Map(),imagery,box);
  const clear=freewayVerge([e],box);
  near(areaOf(intersect(clear,rectRegion([8,10,56,20]))),480);
  for (const b of [[0,-24,120,8],[0,22,120,30],[70,0,120,30]]) near(areaOf(intersect(clear,rectRegion(b))),0);
  for (const extra of [{bridge:true},{link:true},{oneway:false}]) {
    const other={...e,verge:null,...extra};
    fitApproaches([other],new Map(),imagery,box);
    assert.equal(freewayVerge([other],box).length,0);
  }
});

test('the throat widens into its forecourt on a tangent and preserves a measured entrance',()=>{
  const street=way('m',[[-80,0],[0,0],[80,0]],{name:'Main',facts:{lanes:2}});
  const drive=way('d',[[0,0],[0,60]],{cls:'service'});
  const image={ndvi:x=>Math.abs(x)>5.6?.4:-.1};
  const read=extra=>buildNetwork([street,{...drive,...extra}],image).edges.at(-1);
  const e=read({});
  const mask=accessCorridor(e),width=z=>areaOf(intersect(mask,rectRegion([-10,z,10,z+1])));
  assert.ok(width(0)>8.39 && width(0)<8.45);
  assert.ok(width(8)>width(0) && width(8)<width(16));
  near(width(16),width(58));
  assert.equal(read({width:10}).accessShape,undefined);
  assert.equal(read({facts:{lanes:3}}).accessShape,undefined);
});

test('a private drive meets a split return loop at its measured width in either map direction',()=>{
  const a={edges:[]},b={edges:[]},c={edges:[]};
  const e={a,b,service:'driveway',half:3.4,length:80,points:[[0,0],[80,0]],box};
  const arc={a:b,b:c,osm:12,service:'driveway',half:2.5,measured:true};
  const short={a:c,b,osm:12,service:'driveway',half:1.9};
  b.edges=[{edge:e},{edge:short},{edge:arc}];
  fitApproaches([e],new Map(),{ndvi:(x,z)=>Math.abs(z)>4?.35:-.08},box);
  near(short.half,2.5);
  const mask=accessCorridor(e);
  near(areaOf(intersect(mask,rectRegion([25,-5,26,5]))),6.2);
  assert.ok(Math.abs(areaOf(intersect(mask,rectRegion([79,-5,80,5])))-5)<.015);
});

test('a circulating service entrance gives right turns room on both sides without interrupting lane paint',()=>{
  const main=way('m',[[-80,0],[0,0],[80,0]],{name:'Main',facts:{lanes:2}});
  const entry=way('e',[[0,0],[0,40]],{cls:'service'});
  const net=buildNetwork([main,entry]),e=net.edges.at(-1);
  near(e.a.accessRadius,3);
  assert.equal(net.edges[0].trimB,0);
  const {lanes,links}=buildLanes(net,new Map(),box);
  const byId=new Map(lanes.map(l=>[l.id,l]));
  const turns=links.filter(l=>l.turn==='r');
  assert.equal(turns.length,2);
  for (const l of turns) {
    const a=byId.get(l.from),b=byId.get(l.to);
    assert.deepEqual(l.points[0],a.points.at(-1));
    assert.deepEqual(l.points.at(-1),b.points[0]);
    assert.ok(l.speed<5.5 && l.speed>2);
    const line=[a.points.at(-2),...l.points,b.points[1]];
    for (let i=2;i<line.length;i++) {
      const [p,q,r]=line.slice(i-2,i+1);
      const cos=((q[0]-p[0])*(r[0]-q[0])+(q[1]-p[1])*(r[1]-q[1]))/(dist(p,q)*dist(q,r));
      assert.ok(cos>Math.cos(.16));
    }
  }
  for (const service of ['driveway','parking_aisle'])
    assert.equal(buildNetwork([main,{...entry,service}]).edges.at(-1).a.accessRadius,undefined);
});

test('unequal tangent lengths preserve a circular turn and its approach',()=>{
  for (const sign of [1,-1]) {
    const {points,radius}=turnArc([0,0],[10,4*sign],1,0,0,sign);
    near(radius,4);
    for (const [x,z] of points) {
      if (x<6) near(z,0);
      else near(Math.hypot(x-6,z-sign*4),4);
    }
  }
  assert.equal(turnArc([0,0],[-1,4],1,0,0,1),null);
});

test('a repeating left head carries across a survey split and shortens the dotted entry',()=>{
  const queue={name:'Main',oneway:1,facts:{lanes:3,turns:{forward:[['left'],[],[]]}}};
  const make=()=>buildNetwork([way('before',[[-180,0],[0,0]],{oneway:1,name:'Main',facts:{lanes:2}}),
    way('q1',[[0,0],[55,0]],queue),way('q2',[[55,0],[100,0]],queue)]).edges;
  const read=heads=>{
    const edges=make(),e=edges[1],axis=e.points[0][1]+laneOffsets(e).forward[0];
    readBayHeads(edges,{color:(x,z)=>{
      const v=heads.some(h=>Math.abs(h-x)<.7) && z<axis-.5 && z>axis-1.5?225:145;
      return [v,v,v];
    }},box);
    return edges;
  };
  const [,a,b]=read([16,32,48,64]);
  assert.equal(a.leftHeads.length,4);
  assert.deepEqual(b.leftHeads,a.leftHeads);
  const run=bayRun(a,1,-1);
  assert.ok(run.entry<12);
  assert.deepEqual(approachStations(run,a,{side:-1},18,92,2.44),b.leftHeads);
  for (const heads of [[16,32],[16,32,67],[16,17,18]]) assert.equal(read(heads)[1].leftHeads,undefined);
});

test('a fallback arrow straddling a map split moves intact onto one piece',()=>{
  const run={last:{aadt:22000},length:100,parts:[{length:54},{length:46}]};
  const stations=approachStations(run,{}, {side:-1},16,72,6.1);
  assert.equal(stations.length,3);
  assert.ok(stations.every(d=>d+6.1<=46 || d>=46));
});

test('short crossover balances both left turns and keeps identical link endpoints on adjacent tiles',()=>{
  const node=(key,x,z)=>({key,x,z,edges:[]});
  const p=node('p',0,-50),a=node('a',0,0),b=node('b',15,0),q=node('q',15,-50);
  const leg=(id,a,b,shift,trimA,trimB)=>{
    const e={id,a,b,points:[[a.x,a.z],[b.x,b.z]],length:Math.hypot(a.x-b.x,a.z-b.z),
      travelShift:shift,trimA,trimB,cls:'secondary',lanes:[1,0],laneWidth:3.3,half:2.4,
      rank:6,speed:13,oneway:true};
    a.edges.push({edge:e,out:true});b.edges.push({edge:e,out:false});
    return e;
  };
  const cross=leg('cross',a,b,0,6.5,6.5);
  const net={edges:[leg('in',p,a,-4,0,7),cross,leg('out',b,q,-6,7,0)]};
  const controls=new Map([a,b].map(n=>[n.key,{arms:[{edge:cross,inner:true}]}]));
  const build=bounds=>buildLanes(net,controls,bounds);
  const {lanes,links}=build(box),left=build([-150,-150,10,150]),right=build([10,-150,150,150]);
  assert.deepEqual([...left.links,...right.links].sort((a,b)=>a.id.localeCompare(b.id)),links.toSorted((a,b)=>a.id.localeCompare(b.id)));
  const mid=lanes.find(l=>l.edge==='cross');
  assert.equal(links.length,2);
  for (const l of links) {
    assert.equal(l.turn,'l');
    assert.ok(l.speed>2 && l.speed<3);
    if (l.to===mid.id) assert.deepEqual(l.points.at(-1),mid.points[0]);
    if (l.from===mid.id) assert.deepEqual(l.points[0],mid.points.at(-1));
  }
});
