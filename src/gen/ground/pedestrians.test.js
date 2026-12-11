import test from 'node:test';
import assert from 'node:assert/strict';
import {extent} from '../../data/geography.js';
import {crossingLines} from '../streetscape/crossings.js';
import {buildMarkings} from '../roads/markings.js';
import {planWalks} from '../streetscape/walks.js';
import {planLandings} from '../streetscape/landings.js';
import {areaOf,intersect,polygonRegion,rectRegion,subtract,union} from './clip.js';
import {buildRegions} from './regions.js';

const has=(region,x,z)=>areaOf(intersect(region,rectRegion([x-.1,z-.1,x+.1,z+.1])))>.02;
const walk={id:'w',cls:'footway',sidewalk:true,points:[[-50,8],[50,8]],box:[-50,8,50,8]};
const road=(id,cls,service,points,half)=>{
  const [a,b]=points.map(([x,z])=>({x,z,edges:[]}));
  const edge={id,cls,service,a,b,points,box:extent(points),half,length:Math.hypot(a.x-b.x,a.z-b.z),lanes:[1,1],curbed:true,rank:4};
  a.edges.push({edge,out:true});b.edges.push({edge,out:false});
  return edge;
};
const shape=(id,kind,outer)=>({id,kind,outer,box:extent(outer),minHeight:0,holes:[]});

test('driveway and parking frontage keep a through walk and a paved shelter floor',()=>{
  const drive=road('d','service','driveway',[[0,0],[0,20]],2);
  // Two through arms and a parking aisle. The junction fillet extends all the way
  // back into the lot and used to take the sidewalk with it.
  const left=road('west','secondary',null,[[-60,0],[22,0]],5);
  const right=road('east','secondary',null,[[22,0],[60,0]],5);
  const aisle=road('aisle','service','parking_aisle',[[22,0],[22,28]],3);
  aisle.rank=1;
  const node=left.b;
  node.edges.push(...right.a.edges,...aisle.a.edges);
  right.a=aisle.a=node;
  const edges=[left,right,aisle,drive];
  const shelter=shape('roof','shelter',[[-24,9],[-20,9],[-20,11],[-24,11]]);
  const lot=shape('lot','parking',[[10,5],[37,5],[37,30],[10,30]]);
  const vectors={paths:[walk],nearBuildings:[shelter],parking:[lot],built:[],roads:[],
    crossings:[],rails:[],water:[],streams:[],wetlands:[],lakes:[],guards:[],landmarks:[],buildings:[],trees:[],land:[],sand:[],
    busStops:[{kind:'bus_shelter',point:[-22,7]}]};
  const t={vectors,bounds:[-48,-48,48,48],padded:[-64,-64,64,64],origin:{centerLat:45,centerLon:-93},decisions:{},imagery:null,rawHeight:()=>0,far:()=>0};
  const regions=buildRegions(t,{edges,nodes:new Map([[1,node]])});
  assert.equal(t.walkPlan.pads.length,1,'the roof and point describe one stop');
  const [pad]=t.walkPlan.pads;
  assert.equal(pad.coverId,shelter.id);
  assert.equal(pad.stops.length,2);
  for (const x of [-24,-22,-20,0,14,22,30]) assert.ok(has(regions.walk,x,8));
  for (const z of [6,10]) assert.ok(has(regions.drives,0,z));
  assert.ok(has(regions.openings,0,8) && !has(regions.drives,0,8));
  assert.ok(has(regions.openings,22,8) && !has(regions.street,22,8));
  assert.ok(has(regions.street,22,4) && has(regions.lots,22,11));
  assert.equal(has(regions.street,22,11),false,'a parking aisle behind the walk belongs to the lot');
  assert.ok(has(regions.ground,14,6) && !has(regions.openings,14,6));
  assert.ok(has(regions.lots,14,12) && !has(regions.lots,14,8));
  assert.ok(has(regions.walk,-22,10) && !has(regions.footprints,-22,10));
  for (const {x,z} of [pad.sign,pad.shelter]) assert.ok(has(regions.walk,x,z));
});

test('one skew crossing cuts both faces of a refuge, leaving independent raised remnants',()=>{
  const island=shape('i','island',[[-10,-2],[10,-2],[10,2],[-10,2]]);
  const pavement=subtract(rectRegion([-20,-7,20,7]),polygonRegion([island]));
  const c={x:0,z:0,dx:1,dz:0,k:.4,left:7,right:7};
  const plan=planLandings([c],pavement,[island],[]);
  assert.equal(plan.islands.length,2);
  const passage=union(...plan.walks);
  for (const z of [-1.8,0,1.8]) assert.ok(has(passage,z*c.k,z));
  assert.ok(areaOf(intersect(polygonRegion(plan.islands),passage))<.01);
  assert.ok(plan.islands.every(i=>i.box[0]>0 || i.box[2]<0));
  for (const extra of [{paint:true},{form:'roundabout'}]) {
    assert.equal(planLandings([c],pavement,[{...island,...extra}],[]).cuts.length,0);
  }
});

test('parallel crossings do not create a passage along an empty roadside',()=>{
  const c={x:0,z:0,dx:1,dz:0,left:5,right:5};
  const plan=planLandings([c,{...c,x:16}],rectRegion([-40,-5,40,5]),[],[]);
  assert.equal(has(union(...plan.walks),8,6),false);
});

test('a short bright band cannot deflect a long walk or break its crossing joint',()=>{
  const edge=road('r','secondary',null,[[-60,0],[60,0]],5);
  const crossing={id:'cross',cls:'footway',crosswalk:true,box:[50,0,50,8],points:[[50,8],[50,0]]};
  const run=(lo,hi)=>{
    const bright=(x,z)=>x>lo && x<hi && Math.abs(z-9.5)<.8;
    const imagery={color:(x,z)=>bright(x,z)?[220,220,220]:[60,60,60],ndvi:(x,z)=>bright(x,z)?0:.5};
    const tile={padded:[-64,-64,64,64],vectors:{paths:[walk,crossing]},imagery};
    return planWalks(tile,{edges:[edge]}).lines;
  };
  const [line]=run(-8,8);
  assert.ok(line.points.every(([,z])=>Math.abs(z-8)<.1));
  const [shifted,link]=run(-60,60);
  assert.ok(shifted.points.every(([,z])=>z>9));
  assert.deepEqual(shifted.points.at(-1),link.points[0]);
});

test('a flared crossing lands on the side kerb and skips internal pavement joints',()=>{
  const surface=union(rectRegion([-20,-5,20,5]),rectRegion([-4,-25,4,0]));
  const c={x:2,z:0,dx:1,dz:0,left:5,right:5};
  const walk={points:[[6,-20],[6,-8]],half:.8};
  // A narrow gap at a join must not steal the landing from the real kerb.
  const result=planLandings([c],subtract(surface,rectRegion([1,-8,3,-7.99])),[],[walk]);
  assert.equal(result.landings.length,2);
  assert.ok(has(union(...result.walks),5,-7));
  const internal=planLandings([c],surface,[],[]);
  assert.equal(internal.landings.length,1);
  assert.equal(internal.landings[0].z,5);
});

test('a wider tiled street carries the walk and boarding pad together, with no shift for a short mouth',()=>{
  const edge=road('r','secondary',null,[[-60,0],[60,0]],5);
  const plan=pave=>planWalks({padded:[-64,-64,64,64],roadKit:[{pave}],vectors:{
    paths:[walk],busStops:[{kind:'bus_stop',point:[0,9]}]
  }},{edges:[edge]});
  const strip=(a,b,z)=>({outer:[[a,-5],[b,-5],[b,z],[a,z]],holes:[]});
  const {lines,pads}=plan([strip(-60,60,8.5)]);
  assert.ok(lines[0].points.every(([,z])=>z>=9.3 && z<=9.6));
  assert.ok(Math.abs(pads[0].sign.z-9.1)<.01);
  const board=polygonRegion([{outer:pads[0].rings.at(-1)}]);
  assert.ok(has(board,0,8.7) && has(board,0,9.5));
  const narrow=plan([strip(-60,60,5),strip(-3,3,9)]);
  assert.ok(narrow.lines[0].points.every(([,z])=>Math.abs(z-8)<.1));
});

test('opposing carriageways share perpendicular bars up to both refuges and stay clear of the stop line',()=>{
  const east=road('east','tertiary',null,[[4,40],[4,0]],3.25);
  const west=road('west','tertiary',null,[[-4,0],[-4,40]],3.25);
  const controls=new Map();
  for (const edge of [east,west]) {
    const out=edge===west,end=out?'a':'b';
    edge.oneway=true;edge.lanes=[1,0];edge.laneWidth=3.25;edge[end].key=edge.id;
    const arm={edge,out,end,dir:[0,1],control:'signal',trim:5,bar:10.5,stop:11.3,crosswalk:true,line:{s:8,k:0}};
    controls.set(edge.id,{node:edge[end],arms:[arm]});
  }
  const pavement=rectRegion([-7,0,7,40]),lines=crossingLines(controls,[]);
  const {landings}=planLandings(lines,pavement,[],[]);
  assert.equal(landings.length,2);
  assert.deepEqual(landings.map(l=>Math.round(l.x)).sort((a,b)=>a-b),[-7,7]);
  const field={base:()=>0,normal:()=>{}};
  const paint=buildMarkings({edges:[east,west]},controls,{paths:[]},[-20,-10,20,42],field,()=>'road',null,null,landings);
  assert.ok(paint.position.every(Number.isFinite));
  const bars=[];
  for (let i=0;i<paint.position.length;i+=12) {
    const [x,,z,x1,,z1,x2,,z2]=paint.position.slice(i,i+12);
    if (z<6 || z>10 || z1-z<1.9) continue;
    assert.ok(Math.abs(x-x1)<.001 && Math.abs(z1-z2)<.001);
    assert.ok(z1<=10.5-1.22+.001);
    bars.push((x+x2)/2);
  }
  assert.equal(bars.length,10);
  assert.ok(bars.every((x,i)=>!i || Math.abs(Math.abs(x-bars[i-1])-1.22)<.001));
  const median=rectRegion([-.75,0,.75,40]);
  const split=planLandings(lines,subtract(pavement,median),[],[]);
  assert.equal(split.landings.length,4);
  assert.ok(split.landings.every(l=>!l.line.arms));
});

test('a refuge inside the nominal shoulder takes the ramp before the slip lane',()=>{
  const surface=union(rectRegion([-20,-4,20,3]),rectRegion([-20,7,20,12]));
  const c={x:0,z:0,dx:1,dz:0,k:0,left:4,right:4,edge:{oneway:true}};
  const {landings}=planLandings([c],surface,[],[]);
  assert.deepEqual(landings.map(l=>l.z),[-4,3]);
});

test('a splayed pair shares the line through its mouth, while an asymmetric turn bay keeps its own bearing',()=>{
  const c=(x,z,angle,out)=>{
    const dx=Math.sin(angle),dz=Math.cos(angle),edge={oneway:true,half:2.5,lanes:[1,0]};
    const k=(dx-.12*dz)/(-dz-.12*dx);
    return {x,z,k,dx,dz,left:2.5,right:2.5,edge,arm:{edge,out}};
  };
  const lines=[c(-3,.36,-.25,true),c(3,-.36,.11,false)];
  const surface=rectRegion([-6,-20,6,20]);
  const {landings}=planLandings(lines,surface,[],[]);
  assert.equal(landings.length,2);
  assert.ok(landings.every(l=>l.line.arms?.length===2 && l.line.k===0));
  lines[0].edge.lanes=[2,0];
  assert.ok(planLandings(lines,surface,[],[]).landings.every(l=>!l.line.arms));
});
