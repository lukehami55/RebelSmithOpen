import test from 'node:test';
import assert from 'node:assert/strict';
import {levelWalks} from './level-walks.js';
import {levelBeds} from '../roads/ditches.js';
import {drapeSheet} from '../roads/sheet-drape.js';
import {turnaround} from './regions.js';
import {splineSampler} from './field.js';

const side=65,step=2,bounds=[-64,-64,64,64],at={bounds,side,step};
const lattice=f=>Float32Array.from({length:side*side},(_,o)=>f(o%side*step-64,Math.floor(o/side)*step-64));
const boxOf=p=>[Math.min(...p.map(q=>q[0])),Math.min(...p.map(q=>q[1])),Math.max(...p.map(q=>q[0])),Math.max(...p.map(q=>q[1]))];
const road=(points,more)=>({cls:'residential',half:4,points,box:boxOf(points),length:120,...more});

test('a walk under a steep bank stays level, a second walk lower down is left where it is',()=>{
  // The street runs north; east of it the ground climbs one in one from the kerb on, as a smeared survey has it.
  const y=(x)=>x>3?Math.min(6,x-3):x<-3?Math.max(-5,x+3):0,out=lattice(y),e=road([[0,-60],[0,60]]);
  const surface=(x)=>Math.abs(x)<4?'road':Math.abs(x)<6?'sidewalk':x<-8.5 && x>-10?'sidewalk':'';
  levelWalks(out,at,{edges:[e],surface,built:()=>0,ground:splineSampler({...at,heights:out.slice()}),height:y,area:bounds});
  const now=splineSampler({...at,heights:out});
  for (const x of [4.5,5.5]) assert.ok(Math.abs(now(x,0)-now(3.4,0))<.45,`east ${x}: ${now(x,0)}`);
  for (const x of [-4.5,-5.5]) assert.ok(Math.abs(now(x,0)-now(-3.4,0))<.45,`west ${x}: ${now(x,0)}`);
  assert.ok(Math.abs(now(-12,0)-y(-12))<.3,'the lower walk is not lifted');
});
test('a hairpin on the rim of a gorge does not run down its face',()=>{
  const y=(x,z)=>z>0?-Math.min(14,z*1.6):0,out=lattice(y),was=out.slice(),e=road([[-10,-40],[-8,-4],[-4,6],[4,6],[8,-4],[10,-40]]);
  levelBeds(out,at,[e]);
  const now=splineSampler({...at,heights:out}),old=splineSampler({...at,heights:was});
  assert.ok(old(0,6)<-7);
  assert.ok(now(0,6)>-1.5,`${now(0,6)}`);
  // A street that goes down one steep hill and up the next one keeps its valley.
  const v=lattice((x,z)=>Math.abs(z)*.32),kept=v.slice();
  levelBeds(v,at,[road([[0,-60],[0,60]])]);
  assert.ok(v.every((h,o)=>Math.abs(h-kept[o])<.35));
});
test('a turning place ends where the ground drops',()=>{
  const node={x:0,z:0},edge={cls:'residential',half:3,length:80},pin=[{x:0,z:0,tags:{highway:'turning_circle'}}];
  const free=turnaround(node,edge,pin,[]).radius,tight=turnaround(node,edge,pin,[],(x)=>x>8?-4:0).radius;
  assert.equal(turnaround(node,edge,pin,[],(x,z)=>z*.12).radius,free);
  assert.ok(tight<8 && tight>5,`${tight}`);
  assert.equal(turnaround(node,edge,pin,[],(x)=>x>3?-4:0),null);
});
test('the lane sheet is lifted or cut where the street comes up through it and nowhere else',()=>{
  const make=()=>({position:[0,.013,0, 2,.013,0, 0,.013,4, 2,.013,4],normal:Array(12).fill(0),uv:[0,0,2,0,0,4,2,4],color:Array(16).fill(.5),index:[0,1,2,1,3,2]});
  const level=make();
  drapeSheet(level,()=>0,{w:0,n:0,lift:.013});
  assert.deepEqual(level.index,[0,1,2,1,3,2]);
  const bent=make(),ridge=(x,z)=>.1-Math.abs(z-2)*.05;
  bent.position=bent.position.map((v,k)=>k%3===1?.013:v);
  drapeSheet(bent,ridge,{w:0,n:0,lift:.013});
  assert.ok(bent.index.length>6);
  let area=0;
  for (let t=0;t<bent.index.length;t+=3) {
    const [a,b,c]=[0,1,2].map(k=>bent.position.slice(bent.index[t+k]*3,bent.index[t+k]*3+3)),x=(a[0]+b[0]+c[0])/3,z=(a[2]+b[2]+c[2])/3;
    area+=Math.abs((b[0]-a[0])*(c[2]-a[2])-(b[2]-a[2])*(c[0]-a[0]))/2;
    assert.ok((a[1]+b[1]+c[1])/3>ridge(x,z)+.005);
  }
  assert.ok(Math.abs(area-8)<1e-6);
  const low=make();
  drapeSheet(low,(x,z)=>.02-Math.abs(z-2)*.01,{w:0,n:0,lift:.013});
  assert.deepEqual(low.index,[0,1,2,1,3,2]);
  assert.ok(low.position.every((v,k)=>k%3!==1 || v>=.0329 && v<.05));
});
