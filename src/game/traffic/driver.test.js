import test from 'node:test';
import assert from 'node:assert/strict';
import {createLaneIndex} from './lanes.js';
import {drive,indexCars,leaderOf,mustWait} from './driver.js';
import {signalState} from './signals.js';
import {rng} from '../../core/rng.js';

// A crossing at the origin: four arms, one lane each way, with straight and turning links.
function crossing(control) {
  const lanes=[],line=(a,b)=>Array.from({length:11},(_,k)=>[a[0]+(b[0]-a[0])*k/10,0,a[1]+(b[1]-a[1])*k/10]);
  const arms={e:[1,0],w:[-1,0],s:[0,1],n:[0,-1]},right=([x,z])=>[-z,x];
  for (const [k,d] of Object.entries(arms)) {
    const inDir=[-d[0],-d[1]],ri=right(inDir),ro=right(d),axis=k==='e' || k==='w'?0:1;
    lanes.push({id:'in'+k,points:line([d[0]*120+ri[0]*1.8,d[1]*120+ri[1]*1.8],[d[0]*8+ri[0]*1.8,d[1]*8+ri[1]*1.8]),speed:12,width:3.5,next:[],left:null,right:null,control,stopAt:111,signal:control==='signal'?{node:'n0',phase:axis,x:0,z:0}:null});
    lanes.push({id:'out'+k,points:line([d[0]*8+ro[0]*1.8,d[1]*8+ro[1]*1.8],[d[0]*120+ro[0]*1.8,d[1]*120+ro[1]*1.8]),speed:12,width:3.5,next:[],left:null,right:null,control:'none',stopAt:0,signal:null});
  }
  for (const a of 'ewsn') for (const c of 'ewsn') if (a!==c) {
    const A=lanes.find(l=>l.id==='in'+a),B=lanes.find(l=>l.id==='out'+c),p=A.points.at(-1),q=B.points[0],da=arms[a],dc=arms[c];
    const dot=-(da[0]*dc[0]+da[1]*dc[1]),cr=-da[0]*dc[1]+da[1]*dc[0],turn=dot>.5?'s':cr>0?'r':'l',pts=[];
    for (let k=0;k<=8;k++) {const t=k/8,u=1-t,g=Math.hypot(q[0]-p[0],q[2]-p[2])*.42;pts.push([0,1,2].map(n=>n===1?0:p[n]*u**3+3*(p[n]-(n===0?da[0]:da[1])*g)*u*u*t+3*(q[n]-(n===0?dc[0]:dc[1])*g)*u*t*t+q[n]*t**3));}
    const id=`${a}>${c}`;
    A.next.push(id);
    lanes.push({id,points:pts,speed:turn==='s'?12:6,width:3.5,next:[B.id],left:null,right:null,control:'none',stopAt:0,signal:null,junction:'n0',turn});
  }
  return {lanes};
}
let uid=0;
const spec={front:2.4,rear:-2.4};
const makeCar=(lane,s,v=10)=>({id:++uid,lane,prev:null,next:null,s,v,a:0,len:4.7,spec,style:1,stopped:0,wait:0,think:99,turn:0,latT:0,latTime:1,latFrom:0,mode:'drive'});

function simulate(control,seconds,arrivals) {
  const index=createLaneIndex();
  index.refresh(crossing(control));
  const R=rng(5),cars=[];
  let collisions=0,through=0,ran=0;
  for (let i=0;i<seconds*30;i++) {
    const t=i/30;
    if (i%(30*arrivals)===0) {
      const lane=index.byId.get('in'+'ewsn'[Math.floor(R()*4)]);
      if (!lane.cars.some(c=>c.s<16)) cars.push(makeCar(lane,5));
    }
    indexCars(cars);
    for (const c of cars) {
      const before=c.lane;
      drive(c,1/30,index,t,R,null);
      if (!before.isLink && c.lane.isLink && before.signal) {if (signalState('n0',before.signal.phase,t)==='red' && c.lane.turn!=='r') ran++;}
    }
    const boxes=cars.map(c=>{const f={},r={};index.at(c.lane,c.s-.5,f);const s=c.s-c.len+.5;index.at(s<0 && c.prev?c.prev:c.lane,s<0?(c.prev?c.prev.length+s:0):s,r);return [f,r];});
    for (let a=0;a<cars.length;a++) for (let b=a+1;b<cars.length;b++)
      for (const p of boxes[a]) for (const q of boxes[b]) if (Math.hypot(p.x-q.x,p.z-q.z)<1.35) collisions++;
    for (let k=cars.length-1;k>=0;k--) if (cars[k].lane.id.startsWith('out') && cars[k].s>100) {cars.splice(k,1);through++;}
  }
  return {collisions,through,ran,left:cars.length,cars};
}

for (const control of ['signal','stop']) test(`${control}: cars cross without hitting each other and nobody is stuck`,()=>{
  const r=simulate(control,400,4);
  assert.equal(r.collisions,0,`overlaps ${r.collisions}`);
  assert.ok(r.through>55,`through ${r.through}, waiting ${r.left}`);
  assert.equal(r.ran,0,'nobody runs a red light');
});

test('the leader is found across lane boundaries',()=>{
  const index=createLaneIndex();
  index.refresh(crossing('none'));
  const a=index.byId.get('ine'),link=index.byId.get('e>w'),me=makeCar(a,100),other=makeCar(link,9,3);
  me.next=link;
  indexCars([me,other]);
  const l=leaderOf(me);
  assert.ok(Math.abs(l.gap-(a.length-100+9-4.7))<.01 && l.v===3);
});

test('a car without a plan on a short lane that leads nowhere does not break the opposite left',()=>{
  const mid={length:6,points:[[0,0,0],[0,0,6]],nextLanes:[],prevLanes:[],cars:[]},link={turn:'s',length:9,points:[[0,0,-9],[0,0,0]],nextLanes:[mid],prevLanes:[],cars:[]};
  const lane={length:60,stopAt:60,nextLanes:[link],prevLanes:[],cars:[]},dead={length:5,points:[[3,0,8],[3,0,3]],nextLanes:[],prevLanes:[],cars:[]};
  const car={id:1,lane,s:59,v:1,len:4.5,wait:0,stopped:0,plan:{lane:mid,next:{turn:'l'}}},other={id:2,lane:dead,s:2,v:0,len:4.5,x:3,z:6,wait:0,stopped:0,plan:null,next:null};
  dead.cars.push(other);
  const index={nearby:()=>[dead],conflicts:()=>[]};
  assert.equal(mustWait(car,link,index,0),false);
  other.next={turn:'l'};
  assert.equal(mustWait(car,link,index,0),true);
});
