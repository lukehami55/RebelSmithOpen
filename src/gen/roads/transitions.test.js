import test from 'node:test';
import assert from 'node:assert/strict';
import {buildNetwork} from './network.js';
import {alignSplits,pairCarriageways} from './splits.js';
import {laneOffsets} from './offsets.js';
import {bayRun,joins,layoutOf,paintLines,sideLeg} from './sections.js';
import {planTapers,sidesAt} from './gores.js';
import {buildLanes} from './lanes.js';
import {buildMarkings} from './markings.js';
import {plannedSection} from '../streets2/section.js';

const road=(id,points,facts,extra={})=>{
  const x=points.map(p=>p[0]),z=points.map(p=>p[1]);
  return {id,name:'Main',points,cls:'secondary',oneway:0,level:0,facts,
    box:[Math.min(...x),Math.min(...z),Math.max(...x),Math.max(...z)],...extra};
};
const one=(id,a,b,turns)=>road(id,[[a,0],[b,0]],{lanes:turns.length,turns:{forward:turns}}, {oneway:1});
const main=(id,a,b,facts={lanes:4})=>road(id,[[a,0],[b,0]],facts);
const same=(x,y)=>assert.ok(Math.abs(x-y)<.02,`${x} vs ${y}`);

test('a divided road keeps surveyed lanes at a converging V only with corroborating counts',()=>{
  const make=count=>buildNetwork([
    road('w',[[-95,0],[0,0]],{lanes:6},{cls:'primary'}),
    road('out',[[0,0],[30,3],[75,8]],{lanes:3,hpms:{lanes:count}},{oneway:1,cls:'primary'}),
    road('in',[[75,-8],[30,-3],[0,0]],{lanes:3,hpms:{lanes:count}},{oneway:1,cls:'primary'})
  ]);
  const net=make(6),[,a,b]=net.edges;
  alignSplits(net);
  assert.deepEqual(a.lanes,[3,0]);
  assert.deepEqual(b.lanes,[3,0]);
  assert.ok(Math.hypot(a.points[0][0]-b.points.at(-1)[0],a.points[0][1]-b.points.at(-1)[1])>=a.half+b.half-.01);
  assert.deepEqual(a.points.at(-1),[75,8]);
  assert.deepEqual(b.points[0],[75,-8]);
  assert.equal(make(4).edges[1].lanes[0],2);
});
const paint=()=>({index:[],points:[],inside:()=>true,vertex(x,z){this.points.push([x,z]);return this.points.length-1;}});

for (const reverse of [true,false]) test(`a short ${reverse?'reverse':'forward'} connector carries the through lanes past a painted pocket entrance`,()=>{
  const primary={cls:'primary'},divided={...primary,oneway:1};
  const build=(raised=false)=>{
    const roads=[
      road('feed',reverse?[[12,0],[0,0]]:[[0,0],[12,0]],{lanes:6},primary),
      road('queue',[[12,0],[115,0]],{lanes:7,fwd:4,back:3,turns:{forward:[['left'],[],[],[]]}},primary),
      road('in',[[-75,6],[-30,3],[0,0]],{lanes:3,hpms:{lanes:6,median:raised?3:0}},divided),
      road('out',[[0,0],[-30,-3],[-75,-9]],{lanes:3,hpms:{lanes:6}},divided)
    ];
    const net=buildNetwork(roads,null,[],null,null,(r,s)=>r.oneway?null:plannedSection(r,s,
      Array.from({length:r.facts.lanes},(_,i)=>({kind:'lane',dir:i<3?-1:1,width:3.35}))));
    alignSplits(net);planTapers(net.nodes);
    return net;
  };
  const net=build(),[feed,queue,inbound]=net.edges;
  assert.ok(feed.splitBay && inbound.taperB.entry);
  assert.deepEqual(feed.lanes,[3,3]);
  const run=bayRun(queue,1,-1);
  same(run.before,feed.length);
  assert.ok(run.entry<feed.length+5);
  const {lanes,links}=buildLanes(net,new Map(),[-150,-100,150,100]);
  const through=links.filter(l=>l.turn==='s' && (l.from.startsWith(inbound.id+'/') || l.to.startsWith(queue.id+'/')));
  assert.equal(through.length,6);
  for (const l of through) {
    const a=lanes.find(q=>q.id===l.from),b=lanes.find(q=>q.id===l.to);
    assert.ok(Math.abs(a.points.at(-1)[1]-b.points[0][1])<.15);
    assert.equal(b.index,a.index+(b.edge===queue.id?1:0));
  }
  assert.ok(!build(true).edges[0].splitBay);
});

test('a flush median gain keeps the outside stripe straight as the shoulder runs out',()=>{
  const net=buildNetwork([one('lead',-65,0,[[],[],['right']]),one('bay',0,85,[['left'],[],[],['right']])],
    null,[],null,null,(r,s)=>plannedSection(r,{...s,curbed:true},[
      ...Array.from({length:r.facts.lanes},()=>({kind:'lane',dir:1,width:3.35})),
      {kind:'shoulder',dir:1,width:r.id==='lead'?1.2:.2}]));
  const [a,b]=net.edges;
  a.curbed=b.curbed=false;   // beside a kerb the lane's end is bare
  assert.ok(b.taperA?.shoulder);
  same(a.shift+sidesAt(a,a.length)[1],b.shift+sidesAt(b,0)[1]);
  const p=paint();
  for (const e of [a,b]) paintLines(p,e,0,e.length);
  const stripe=p.points.filter(([,z])=>z>6).map(([,z])=>z);
  assert.ok(stripe.length>50 && Math.max(...stripe)-Math.min(...stripe)<.12);
  const original=bayRun(b,1,-1);
  b.medianOwnsYellow=true;
  const flush=bayRun(b,1,-1);
  same(flush.length,original.length);
  assert.ok(flush.entry<original.entry);
});

test('a flush left pocket closes only the taper onto the opposing stripe',()=>{
  const way=(id,x,y,z,turns)=>road(id,[[x,z],[y,z]],{lanes:turns.length,hpms:{ft:2},turns:{forward:turns}},{oneway:1});
  const net=buildNetwork([way('lead',-70,0,0,[[],[],['right']]),way('bay',0,75,0,[['left'],[],[],['right']]),
    way('twin',100,-100,-15,[[],[]])]);
  pairCarriageways(net);
  const [,bay,twin]=net.edges;
  assert.equal(bay.pocketTwin?.id,twin.id);
  bay.medianOwnsYellow=true;
  const yellow=[];
  paintLines({...paint(),vertex(x,z,c){if (c[2]<.3) yellow.push([x,z]);return 0;}},bay,0,bay.length);
  const target=twin.points[0][1]-layoutOf(twin).find(l=>l.group==='left').off;
  assert.ok(yellow.length && yellow.every(([x])=>x<=5.01));
  same((yellow.at(-1)[1]+yellow.at(-2)[1])/2,target);
});

for (const dir of [1,-1]) for (const side of [-1,1]) {
  const key=dir>0?'forward':'backward';
  test(`${key} ${side<0?'left':'right'} bay keeps both through lanes on a reverse-digitised join`,()=>{
    const list=side<0?[['left'],[],[]]:[[],[],['right']];
    const facts={lanes:5,fwd:dir>0?3:2,back:dir>0?2:3,turns:{[key]:list}};
    const net=buildNetwork([main('a',0,-350),main('b',dir>0?0:140,dir>0?140:0,facts),main('c',140,490)]);
    const [a,b]=net.edges;
    const before=laneOffsets(a).backward,after=laneOffsets(b)[key];
    assert.equal(after.length,3);
    before.forEach((o,i)=>same(o,after[i+(side<0?1:0)]+dir*b.shift));
    const q=layoutOf(b).find(l=>l.side===side);
    assert.equal(q.dir,dir);
    const j=joins(b)[dir>0?'a':'b'];
    assert.equal(j.match[layoutOf(b).findIndex(l=>l.side===side)],null);
    const p=paint();paintLines(p,b,0,b.length);
    const dots=p.points.filter(([x,z])=>x<25 && Math.abs(z-dir*(q.off+b.shift))<.13);
    assert.ok(dots.length>=40);
    const saved=JSON.stringify(b.points);planTapers(net.nodes);
    assert.equal(JSON.stringify(b.points),saved);
  });
}

test('a later outside turn label completes a split queue without moving its through block',()=>{
  const net=buildNetwork([one('a',-300,0,[[],[]]),one('b',0,55,[[],[],['right']]),
    one('c',55,80,[['left'],[],[],[]]),one('d',80,150,[['left'],[],[],['right']])]);
  const [a,b,c,d]=net.edges;
  same(c.shift ?? 0,d.shift ?? 0);
  const world=(e,i)=>laneOffsets(e).forward[i]+(e.shift ?? 0);
  same(world(a,0),world(b,0));same(world(a,0),world(c,1));same(world(c,2),world(d,2));
  same(bayRun(c,1,-1).length,95);same(bayRun(d,1,-1).before,25);
  same(bayRun(c,1,1).before,55);
});

test('a short diagonal becomes a long smooth shift, with the junctions of a real side street pinned',()=>{
  const roads=[main('a',-400,-10),road('b',[[-10,0],[10,3.6]],{lanes:4,speed:24.6}),road('c',[[10,3.6],[400,3.6]],{lanes:4})];
  const [a,b,c]=buildNetwork(roads).edges;
  assert.ok(b.points.at(-1)[1]-b.points[0][1]<1);
  same(a.points.at(-1)[1],b.points[0][1]);same(c.points[0][1],b.points.at(-1)[1]);
  const t=road('t',[[-10,0],[-10,-90]],{lanes:2},{name:'Side',cls:'residential'});
  const pinned=buildNetwork([...roads,t]).edges[1];
  assert.ok(pinned.points.at(-1)[1]-pinned.points[0][1]>2);
});

test('only the through lane guides extend at a minor T',()=>{
  const side=road('t',[[0,0],[0,80]],{lanes:2},{name:'Side',cls:'residential'});
  const roads=[main('a',-100,0),main('b',0,100)];
  const [a,b]=buildNetwork([...roads,side]).edges;
  assert.equal(sideLeg(a,'b').edge,b);
  const p=paint();paintLines(p,a,94,100,true);
  assert.ok(p.points.length>=16 && p.points.every(([,z])=>Math.abs(z)>2 && Math.abs(z)<5));
  assert.equal(sideLeg(buildNetwork([...roads,{...side,cls:'secondary'}]).edges[0],'b'),null);
});

test('a divided crossover can take a matching left bay only with space and a surveyed opposite turn',()=>{
  const build=(gap,told=true)=>{
    const way=(id,x,y,z,facts)=>road(id,[[x,z],[y,z]],facts,{oneway:1,osm:id});
    const base={hpms:{ft:2,lanes:4,fsys:4}};
    const roads=[way('in',500,0,0,base),way('out',0,-450,0,base),
      way('opposite',-120,0,gap,{lanes:3,...(told?{turns:{forward:[['left'],[],[]]}}:{})}),
      way('depart',0,450,gap,base),road('cross',[[0,0],[0,gap],[0,200]],{lanes:2},{cls:'tertiary',name:'Side'})];
    return buildNetwork(roads,null,[],null,null,(r,s)=>r.oneway?plannedSection(r,s,Array.from({length:r.facts.lanes ?? 2},()=>({kind:'lane',dir:1,width:3.35}))):null);
  };
  const net=build(16),bay=net.edges.find(e=>e.a.bayJoint);
  assert.ok(bay && net.nodes.has(bay.a.key));
  assert.deepEqual(bay.lanes,[3,0]);
  const {lanes}=buildLanes(net,new Map(),[-600,-600,600,600]);
  assert.deepEqual(lanes.find(l=>l.edge===bay.id && !l.index).turns,['left']);
  // The lane must receive arrows even if the through road keeps the same
  // way ID across the junction. A tile seam cuts across this arrow group.
  bay.facts.hpms.aadt=21000;bay.aadt=10500;
  bay.b.edges.find(q=>q.out && q.edge.name===bay.name).edge.osm=bay.osm;
  const arm={edge:bay,end:'b',out:false,stop:12,trim:6,control:'none'};
  const paint=bounds=>buildMarkings(net,new Map([[bay.b.key,{arms:[arm]}]]),{paths:[]},bounds,
    {base:()=>0,normal:()=>{}},()=>'road').placed ?? [];
  const all=paint([-600,-600,600,600]);
  assert.equal(all.length,3);
  assert.ok(all.every(a=>a.turns==='l' && a.dx<0));
  assert.deepEqual([...paint([-600,-600,45,600]),...paint([45,-600,600,600])],all);
  for (const n of [build(10),build(16,false)]) assert.ok(!n.edges.some(e=>e.a.bayJoint));
});

test('a separator replaces only the median-side yellow, leaving the through guide intact',()=>{
  const [e]=buildNetwork([road('divided',[[0,0],[200,0]],{lanes:2,hpms:{ft:2}},{oneway:1})]).edges;
  const colours=[];
  const draw=()=>paintLines({...paint(),vertex(x,z,c){colours.push(c[2]);return colours.length-1;}},e,0,e.length);
  draw();assert.ok(colours.some(c=>c<.3));
  colours.length=0;e.medianOwnsYellow=true;draw();
  assert.ok(colours.length>0 && colours.every(c=>c>.3));
});

test('yellow edge paint stops at the median noses without cutting the white guides',()=>{
  const [e]=buildNetwork([road('divided',[[0,0],[200,0]],{lanes:2,hpms:{ft:2}},{oneway:1})]).edges;
  e.a.medianAccess=[[-12,5],[19,5]];
  e.b.medianAccess=[[182,5],[214,5]];
  const yellow=[],white=[];
  paintLines({...paint(),vertex(x,z,c){return (c[2]<.3?yellow:white).push(x)-1;}},e,0,e.length);
  same(Math.min(...yellow),19);
  same(Math.max(...yellow),182);
  assert.ok(Math.min(...white)<10 && Math.max(...white)>190);
});

test('a single inferred gain at a slip keeps the divided approach clear of the refuge',()=>{
  const way=(id,a,b,lanes)=>road(id,[[a,0],[b,0]],{lanes,hpms:{ft:2,lanes:4}},{oneway:1});
  const build=slip=>buildNetwork([way('up',-300,-135,2),way('lead',-135,-110,2),way('queue',-110,0,3),way('down',0,280,2),
    ...(slip?[road('slip',[[-135,0],[-50,8],[0,65]],{lanes:1},{oneway:1,link:true,name:''})]:[]),
    road('cross',[[0,-120],[0,0],[0,65],[0,180]],{lanes:2},{name:'Side'})]).edges.find(e=>e.name==='Main' && e.lanes[0]===3);
  const approach=build(true);
  assert.ok(approach.turns?.inferred && approach.turns.forward[0].includes('left'));
  assert.ok(approach.shift>0);
  assert.ok(build(false).shift<0);
});
