import test from 'node:test';
import assert from 'node:assert/strict';
import {judge,passingSight,planPassing,sightPlaces} from './passing.js';
import {sightDecides} from './marking-rules.js';
import {layoutOf,paintLines} from './sections.js';

const FT=.3048,MPH=.44704,near=(a,b,d,m)=>assert.ok(Math.abs(a-b)<=d,`${m ?? ''} ${a} is not ${b}`);
const line=(n,step,at)=>Array.from({length:n},(_,i)=>({s:i*step,need:passingSight(55*MPH),...at(i*step)}));
const edgeOf=(id,a,b,points,more={})=>{
  const xs=points.map(p=>p[0]),zs=points.map(p=>p[1]);let length=0;
  for (let i=1;i<points.length;i++) length+=Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]);
  const e={id,a,b,points,length,box:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)],cls:'secondary',rank:6,name:'Route 9',lanes:[1,1],rural:true,laneWidth:3.4,half:3.8,density:0,speed:55*MPH,facts:{speed:55*MPH},...more};
  a.edges.push({edge:e,out:true});b.edges.push({edge:e,out:false});return e;
};
const node=key=>({key,edges:[]});
// A road along x over a crest at 0, in pieces that end at the given places.
const road=(cuts,more)=>{const nodes=cuts.map(x=>node('n'+x)),edges=[];for (let i=1;i<cuts.length;i++) edges.push(edgeOf('e'+i,nodes[i-1],nodes[i],[[cuts[i-1],0],[cuts[i],0]],more));return {nodes:new Map(nodes.map(n=>[n.key,n])),edges};};
const crest=x=>Math.abs(x)<150?-x*x/2600:-150*150/2600-(Math.abs(x)-150)*300/2600; // rounded over 300 m, straight slopes beyond
/** Which directions may not pass at a place along x. */
const at=(net,x)=>{
  const e=net.edges.find(e=>x>=e.box[0] && x<e.box[2]),run=e.points[0][0]<e.points.at(-1)[0],s=run?x-e.points[0][0]:e.points[0][0]-x,on=l=>l.some(([a,b])=>s>=a && s<b);
  return [on(e.passing[run?'ahead':'back']),on(e.passing[run?'back':'ahead'])];
};

test('the sight asked for is the table of the manual',()=>{
  for (const [mph,ft] of [[25,450],[40,600],[55,900],[60,1000],[70,1200]]) near(passingSight(mph*MPH),ft*FT,.01,mph);
});
test('level and straight may be passed on both ways; a crest is solid for whoever drives up to it',()=>{
  const flat=judge(line(200,8,s=>({x:s,z:0,y:0})));
  assert.equal(flat.ahead.includes(1) || flat.back.includes(1),false);
  const over=judge(line(251,8,s=>({x:s,z:0,y:crest(s-1000)})));
  assert.equal(over.ahead[Math.round(850/8)],1);assert.equal(over.back[Math.round(850/8)],0,'going down away from it the road lies open');
  assert.equal(over.back[Math.round(1150/8)],1);assert.equal(over.ahead[Math.round(1150/8)],0);
  assert.deepEqual([over.ahead[125],over.back[125]],[1,1],'on top neither sees');
});
test('a bend is solid both ways, a long gentle one is not',()=>{
  const arc=R=>line(200,8,s=>({x:R*Math.sin(s/R),z:R*Math.cos(s/R),y:0}));
  const tight=judge(arc(300)),wide=judge(arc(2500));
  assert.deepEqual([tight.ahead[90],tight.back[90]],[1,1]);
  assert.deepEqual([wide.ahead[90],wide.back[90]],[0,0]);
});
test('gaps under 400 ft are closed, zones begin early enough to be 500 ft long',()=>{
  const list=line(100,8,s=>({x:s,z:0,y:0}));
  for (const i of [40,50]) list[i].stop={ahead:true};
  const {ahead,back}=judge(list,{least:500*FT});
  assert.equal(ahead.slice(40,51).includes(0),false);assert.equal(ahead[52],0);
  const length=ahead.reduce((n,v)=>n+v,0)*8;
  assert.ok(length>=500*FT && length<500*FT+17,length);assert.equal(back.includes(1),false);
});
test('two tiles that enter a street at different pieces agree on every place they share',()=>{
  const cuts=[-1500,-1130,-700,-410,-90,160,470,900,1400],height=(x)=>crest(x);
  const a=road(cuts),b=road(cuts);
  b.edges.reverse();
  planPassing(a,{height,box:[-256,-128,0,128]});planPassing(b,{height,box:[0,-128,256,128]});
  for (let x=-85;x<155;x+=7) assert.deepEqual(at(a,x),at(b,x),x);
  assert.deepEqual(at(a,-60),[true,false].map((v,i)=>at(b,-60)[i]));
  assert.equal(a.edges[0].passing,undefined,'nothing is said of pieces far off');
});
test('a piece drawn the other way round has its sides the other way round',()=>{
  const a=road([-600,-200,200,600]),b=road([-600,-200,200,600]),e=b.edges[1];
  Object.assign(e,{points:e.points.toReversed(),a:e.b,b:e.a});
  for (const n of [e.a,e.b]) for (const q of n.edges) if (q.edge===e) q.out=n===e.a;
  for (const n of [a,b]) planPassing(n,{height:crest,box:[-200,-9,200,9]});
  for (let x=-196.7;x<200;x+=9) assert.deepEqual(at(a,x),at(b,x),x);
});
test('solid before a track and about a crossing with a greater road; not at a farm lane',()=>{
  const flat=()=>0,net=road([-1500,1500]);
  planPassing(net,{height:flat,rails:[{box:[0,-50,0,50],points:[[0,-50],[0,50]]}],box:[-900,-50,900,50]});
  assert.deepEqual(at(net,-100),[true,false]);assert.deepEqual(at(net,100),[false,true]);assert.deepEqual(at(net,-300),[false,false]);
  const cross=(cls,rank)=>{const n=road([-1500,0,1500]),mid=n.edges[0].b;edgeOf('side',mid,node('far'),[[0,0],[0,300]],{cls,rank,name:'Side'});planPassing(n,{height:flat,box:[-900,-50,900,50]});return n;};
  assert.deepEqual(at(cross('tertiary',5),-100),[true,true]);assert.deepEqual(at(cross('residential',4),-100),[false,false]);
});
test('what the survey, the photograph or the town says goes first',()=>{
  const e=road([0,500]).edges[0];
  assert.equal(sightDecides(e),true);
  for (const more of [{facts:{speed:25,tags:{overtaking:'yes'}}},{facts:{tags:{divider:'solid_line'}}},{pairedYellow:true},{rural:false},{lanes:[2,2]},{centre:3},{speed:20,facts:{speed:20},aadt:9000}]) assert.equal(sightDecides({...e,...more}),false,JSON.stringify(more));
});
test('paint: a solid line on the side of whoever may not pass, dashes beside it, never dashes between two',()=>{
  const e=road([0,300]).edges[0],laid=[];
  e.passing={ahead:[[0,150]],back:[[75,225]]};
  e.phase={at:0,dir:1,scale:1,total:300};
  const paint={index:[],inside:()=>true,vertex:(x,z)=>{laid.push([x,z]);return laid.length;}};
  assert.deepEqual(layoutOf(e).find(q=>q.group==='centre').passing,e.passing);
  paintLines(paint,e,0,300);
  // Metres of paint along each line of the middle, over a stretch: the pair stands .13 m either side.
  const laidOn=(off,a,b)=>{let sum=0;for (let i=0;i<laid.length;i+=4) {const [p,,q]=[laid[i],0,laid[i+2]],z=(laid[i][1]+laid[i+1][1])/2,x=(p[0]+q[0])/2;if (Math.abs(z-off)<.02 && x>=a && x<b) sum+=Math.abs(q[0]-p[0]);}return sum/(b-a);};
  const row=(a,b)=>[-.13,0,.13].map(o=>laidOn(o,a,b)),solid=v=>v>.95,broken=v=>v>.15 && v<.4;
  let [l,m,r]=row(0,72);assert.ok(broken(l) && !m && solid(r),'ahead only: solid on its own right side');
  [l,m,r]=row(78,147);assert.ok(solid(l) && !m && solid(r),'both');
  [l,m,r]=row(153,222);assert.ok(solid(l) && !m && broken(r),'back only');
  [l,m,r]=row(228,300);assert.ok(!l && broken(m) && !r,'open');
});
test('ground is asked for along the open road only, no further than a driver needs',()=>{
  const r={cls:'secondary',name:'Route 9',points:[[-3000,0],[3000,0]],box:[-3000,0,3000,0],joints:[]},lane={...r,cls:'service'};
  const list=sightPlaces([r,lane],[-192,-192,192,192]);
  assert.ok(list.length>8 && list.length<16);assert.ok(list.every(([x])=>Math.abs(x)<692));
  assert.deepEqual(sightPlaces([lane],[-192,-192,192,192]),[]);assert.deepEqual(sightPlaces([r],[-192,-192,192,192],()=>false),[]);
});
