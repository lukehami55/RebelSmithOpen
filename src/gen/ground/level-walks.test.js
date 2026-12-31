import test from 'node:test';
import assert from 'node:assert/strict';
import {levelWalks} from './level-walks.js';
import {levelBeds} from '../roads/ditches.js';
import {drapeSheet} from '../roads/sheet-drape.js';
import {bendBrow,bends,eyebrow,turnaround,turningPlaces} from './regions.js';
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
test('a square corner among homes is rounded out where the photograph shows it paved',()=>{
  const road=(points)=>({cls:'residential',curbed:true,half:4.5,points,length:80}),node={x:0,z:0},arms=[{edge:road([[0,0],[80,0]]),out:true},{edge:road([[0,80],[0,0]]),out:false}];
  const home=(x,z)=>({outer:[[x-6,z-6],[x+6,z-6],[x+6,z+6],[x-6,z+6]],holes:[],box:[x-6,z-6,x+6,z+6]}),homes=[home(-30,-10),home(-10,-32),home(20,20),home(35,-25)];
  const photo=r=>({ndvi:(x,z)=>Math.hypot(x,z)<r || Math.abs(z)<4 && x>0 || Math.abs(x)<4 && z>0?0:.4});
  const b=eyebrow(node,arms,photo(14),homes);
  assert.ok(b && b.x<0 && b.z<0 && Math.abs(Math.hypot(b.x,b.z)+b.radius-14)<1e-6);
  assert.ok(b.radius-Math.hypot(b.x,b.z)<4.5/Math.SQRT1_2+1e-6,'the inner corner is left alone');
  assert.equal(eyebrow(node,arms,photo(6),homes),null);
  assert.equal(eyebrow(node,arms,photo(14),homes.slice(2)),null);
  assert.equal(eyebrow(node,arms.map(a=>({...a,edge:{...a.edge,curbed:false}})),photo(14),homes),null);
});
test('a square corner inside one mapped street is rounded out alike, and a gentle bend or the end of a street is none',()=>{
  const road=points=>({cls:'residential',curbed:true,half:4.5,points,length:points.reduce((t,p,i)=>i?t+Math.hypot(p[0]-points[i-1][0],p[1]-points[i-1][1]):0,0),a:{edges:[]},b:{edges:[]}});
  const home=(x,z)=>({outer:[[x-6,z-6],[x+6,z-6],[x+6,z+6],[x-6,z+6]],holes:[],box:[x-6,z-6,x+6,z+6]}),homes=[home(-30,-10),home(-10,-32),home(20,20),home(35,-25)];
  const photo=r=>({ndvi:(x,z)=>Math.hypot(x,z)<r || Math.abs(z)<4 && x>0 || Math.abs(x)<4 && z>0?0:.4});
  const edge=road([[80,0],[0,0],[0,80]]),[bend]=bends(edge),b=bendBrow(edge,bend,photo(14),homes);
  assert.ok(Math.hypot(bend.x,bend.z)<1e-6 && Math.abs(Math.hypot(b.x,b.z)+b.radius-14)<1e-6 && b.x<0 && b.z<0);
  assert.equal(bendBrow(edge,bend,photo(6),homes),null);
  assert.equal(bendBrow({...edge,curbed:false},bend,photo(14),homes),null);
  // Bare red earth is as little green as pavement, but not of the street's colour.
  const dry=r=>({ndvi:()=>0,color:(x,z,out)=>{const [p,q,b]=photo(r).ndvi(x,z)?[150,112,84]:[120,121,123];out[0]=p;out[1]=q;out[2]=b;return out;}});
  assert.ok(bendBrow(edge,bend,dry(14),homes));
  assert.equal(bendBrow(edge,bend,dry(6),homes),null);
  assert.deepEqual(bends(road([[80,0],[0,0],[-70,40]])),[]);
  const near=road([[80,0],[0,0],[0,15]]),rest=road([[0,15],[0,90]]);
  assert.deepEqual(bends(near),[]);
  // The map may split the street a little past its corner: it is read on over the join, once.
  near.b=rest.a={edges:[{edge:near,out:false},{edge:rest,out:true}]};
  assert.deepEqual(bends(near).map(b=>[Math.round(b.x),Math.round(b.z),b.s]),[[0,0,80]]);
  assert.deepEqual(bends(rest),[]);
  // What is paved round it is the street's own, were it read as gravel or not.
  assert.deepEqual(turningPlaces([{...edge,surface:'concrete'}],[-100,-100,100,100]).map(t=>t.make),['concrete']);
  assert.deepEqual(turningPlaces([{...edge,surface:'gravel'}],[-100,-100,100,100]),[]);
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
