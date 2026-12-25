import test from 'node:test';
import assert from 'node:assert/strict';
import {curbAccess,curbStalls,kerbsideClass,parkCars,preferEntries} from './parking.js';
import {bays,kerbPlan,paintKerbs} from '../streets/kerbs.js';
import {closeShop,siteLines} from '../brands/site-sign.js';
import {paintJoints} from './lots/wear.js';

const bounds=[-100,-100,1100,100];
const edge={points:[[0,0],[1000,0]],box:[0,0,1000,0],length:1000,trimA:4,trimB:4,density:12,curbed:true,half:8.8,lanes:[1,1],rank:4,cls:'residential'};

test('parking bans, perpendicular bays and their paint apply on the specified side only',()=>{
  const e={...edge,survey:{parking:['perpendicular','no']}};
  e.kerb=kerbPlan(e,[1,1]);
  const cars=bays(e),lines=[];
  paintKerbs({polygon:(o,dx,dz)=>lines.push({o,dx,dz})},[e],bounds,()=>false);
  assert.ok(cars.length>10 && cars.every(q=>q.z<0 && q.fx===0 && q.fz===-1));
  assert.equal(lines.length,cars.length+1);
  assert.ok(lines.every(q=>q.o[1]<0 && !q.dx && q.dz===-1));
  const loose={...edge,surface:'gravel'};
  assert.equal(curbStalls([loose],bounds,()=>false).length,0);
  const parking=curbStalls([{...loose,survey:{parking:['no','parallel']}}],bounds,()=>false);
  assert.ok(parking.length && parking.every(q=>q.z>0));
});

test('stalls along a kerb are painted by shops, meters and mapped marks, never on a plain home street',()=>{
  const lines=(e,places=[])=>{let n=0;const q={...edge,...e};q.kerb=kerbPlan(q,[1,1]);paintKerbs({polygon:()=>n++},[q],bounds,()=>false,null,places);return n;};
  const shop=(x,k)=>({x,z:12,confidence:.9,category:k,kinds:[]}),row=k=>Array.from({length:6},(_,i)=>shop(300+i*12,k));
  assert.equal(lines({}),0);
  assert.equal(lines({},row('accountant')),0);
  const main=lines({},row('restaurant'));
  assert.ok(main>10 && main<140,String(main));
  assert.ok(lines({facts:{tags:{'parking:both:fee':'yes'}}})>200);
  assert.equal(lines({facts:{tags:{'parking:both:markings':'no'}}},row('restaurant')),0);
});

test('a busier street has cars at its kerbs only on the side its plan leaves room for them',()=>{
  const busy={...edge,cls:'tertiary',density:40},spec=(...kinds)=>kinds.map(kind=>({kind})),free=()=>false;
  assert.equal(curbStalls([busy],bounds,free).length,0);
  assert.equal(curbStalls([{...busy,laneSpec:spec('shoulder','lane','lane','shoulder')}],bounds,free).length,0);
  const cars=curbStalls([{...busy,laneSpec:spec('shoulder','lane','lane','parking')}],bounds,free);
  assert.ok(cars.length && cars.every(q=>q.z>0));
});

test('a dense old street stands full at the kerb, a new one nearly empty, and one lane one way has room for both sides',()=>{
  const street={points:[[-300,0,0],[300,0,0]].map(([x,z])=>[x,z]),box:[-300,-5,300,5],cls:'residential',curbed:true,half:3.8,lanes:[1,0],oneway:true,density:24,trimA:0,trimB:0,length:600,laneSpec:null};
  const homes=year=>Array.from({length:120},(_,k)=>({x:-300+(k>>1)*10,z:k%2?16:-16,drive:true,year})),wide=[-300,-50,300,50],stand=(e,year)=>curbStalls([e],wide,()=>false,homes(year));
  const old=stand(street,1925),young=stand(street,1995);
  assert.ok(old.length>25 && young.length<old.length*.45,`${old.length} ${young.length}`);
  assert.ok([1,-1].every(s=>old.some(p=>Math.sign(p.z)===s)) && old.every(p=>Math.abs(p.z)-.95>1.6));
  assert.equal(stand({...street,oneway:false,lanes:[1,1]},1925).length,0);
});

test('a bus stop reserves only its curb and a crosswalk reserves both',()=>{
  const blocked=curbAccess({busStops:[{point:[15,6]}],paths:[{crosswalk:true,points:[[55,-8],[55,8]],box:[55,-8,55,8]}]},()=>false);
  assert.ok(blocked(18,6,18,4));
  assert.ok(!blocked(18,-6,18,-4));
  for (const s of [1,-1]) assert.ok(blocked(53,6*s,53,4*s));
  const buildings=['office','house'].map((kind,i)=>({kind,b:{box:[0,20*i-14,12,20*i-6]}}));
  const q=kerbsideClass([1,-1].map(s=>({x:4,z:4*s,ox:4,oz:6*s,curb:true})),{vectors:{},buildingPlan:{buildings}});
  assert.deepEqual(q.map(p=>p.park),[3,6]);
});

test('nearer bays win draws from the same row without increasing the fleet',()=>{
  const row={},entry={x:0,z:0,dirX:1,dirZ:0};
  const stalls=[5,15,18,28,32,43].map(x=>({entry,row,x,z:0,fx:0,fz:1}));
  const count=()=>[.2,.46,.75,1].map(rate=>parkCars(stalls,bounds,()=>0,rate).colliders.length);
  const old=count();
  preferEntries(stalls,null);
  assert.deepEqual(count(),old);
  for (let k=0;k<6;k+=2) assert.ok(stalls[k].lotRoll<=stalls[k+1].lotRoll);
  assert.equal(parkCars([{...stalls[0],occupancy:0,occupied:true}],bounds,()=>0,1).colliders.length,0);
});

test('a close single shop can omit a redundant monument, never a fuel sign or a directory',()=>{
  const anchor={text:'Bistro'},p={kind:'strip',door:{x:0,z:0,dirX:1,dirZ:0},biz:{anchor,tenants:[anchor]}};
  const omit=()=>closeShop(p,{x:10,z:0},'monument',siteLines(p));
  assert.ok(omit());
  p.biz.fuel=true;assert.ok(!omit());
  p.biz.fuel=false;p.biz.tenants.push({text:'Pet care'});
  assert.deepEqual(siteLines(p).map(q=>q.text),['Bistro','Pet care']);
  assert.ok(!omit());
});

test('curbed wide asphalt drive gets two transverse cuts only on its apron',()=>{
  const drive={street:6,edge:{curbed:true},apron:[],at:{x:0,z:0,ux:0,uz:1,tx:1,tz:0,depth:1.7},finish:'asphalt'};
  const lines=[];
  paintJoints({polygon:(o,dx,dz,q)=>lines.push({o,dx,dz,q})},[drive,{...drive,apron:null}],[],x=>Math.abs(x)<2);
  assert.equal(lines.length,2);
  assert.ok(lines.every(l=>l.dx===1 && l.dz===0 && l.o[1]<0 && l.q.every(([x])=>Math.abs(x)<2)));
});
