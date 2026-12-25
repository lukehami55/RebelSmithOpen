import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createEffects} from './effects.js';
import {createDebris} from './debris.js';
import {blastLight} from './glow.js';
import {BURST,DIRT,createParticles} from './particles.js';
import {createWounds,PAVED,DUSTED,POWDERED} from './marks.js';
import {columnTop,createBlasts,fireSpan,matterOf,throws} from './blast.js';
import {createOverhead} from './overhead.js';
import {rng} from '../../core/rng.js';

const draw=seed=>{const R=rng(seed);return (a,b)=>a+R()*(b-a);};

test('a blast flashes for two frames and burns out within the time of its fuel',()=>{
  assert.equal(blastLight(0,.3).flash,1);
  assert.ok(blastLight(.07,.3).flash<.2);
  assert.ok(blastLight(.1,.3).fire>.6);
  assert.ok(blastLight(1.2,.3).fire<.06);
  assert.ok(blastLight(.6,1).fire>.4,'fuel goes on burning');
});

test('nothing is thrown into the face that was hit, one lobe goes much further, and no two blasts are alike',()=>{
  for (const n of [[0,1,0],[1,0,0],[0,0,-1]]) for (let seed=1;seed<40;seed++) {
    const list=throws(4,draw(seed),...n,{far:2,reach:[.7,1]}),far=list.map(l=>l.k).sort((a,b)=>b-a);
    for (const l of list) {assert.ok(l.x*n[0]+l.y*n[1]+l.z*n[2]>0);assert.ok(Math.abs(Math.hypot(l.x,l.y,l.z)-1)<1e-9);}
    assert.ok(far[0]>far[1]*1.39);
  }
  const a=throws(5,draw(1),0,1,0),b=throws(5,draw(2),0,1,0);
  assert.ok(a.some((l,i)=>Math.abs(l.x-b[i].x)>.2));
});

test('dirt has the colour of what was hit, and snow whitens open ground only',()=>{
  const soil=matterOf({surface:'grass'}),brick=matterOf({kind:'building',matter:'brick'}),road=matterOf({surface:'road'});
  assert.ok(soil.jet[0]>soil.jet[2]*1.8 && brick.jet[0]>brick.jet[1]*1.5 && Math.abs(road.jet[0]-road.jet[2])<.05);
  assert.ok(matterOf({surface:'grass'},1).dust[2]>.5);
  assert.deepEqual(matterOf({surface:'road'},1),road);
  assert.equal(matterOf({surface:'water'}).piece,null);
  assert.ok(matterOf({kind:'building',matter:'something new'}).jet && matterOf({surface:'something new'}).jet);
});

test('ten blasts at once keep to the pools, and the air is clear again after a minute and a half',()=>{
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(60,1.6,.1,500),world={groundAt:()=>({y:0,nx:0,ny:1,nz:0,surface:'road'})},fx=createEffects(scene,world,{detail:1.5});
  camera.position.set(0,2,30);camera.updateMatrixWorld();
  fx.explosion(0,.1,0,5);fx.update(1/60,camera);
  const one=fx.particles.live;
  assert.ok(one>60 && one<260,String(one));
  for (let k=1;k<10;k++) fx.explosion(k*6-30,.1,-k*3,5,{kind:k%3?'ground':'fuel'});
  for (let t=0;t<1;t+=1/30) {fx.update(1/30,camera);assert.ok(fx.particles.load<=1);}
  for (let t=0;t<90;t+=.1) fx.update(.1,camera);
  assert.equal(fx.particles.live,0);
  assert.ok(scene.getObjectByName('wounds').count>10,'the marks stay');
  assert.ok(scene.getObjectByName('debris chunk').count>10,'so do the pieces');
  fx.clear();
  assert.equal(scene.getObjectByName('wounds').count,0);
  fx.dispose();
});

test('pieces in view never go: they wait to be out of sight, and a full pool turns new ones away',()=>{
  const scene=new THREE.Scene(),debris=createDebris(scene,()=>({y:0,nx:0,ny:1,nz:0})),camera=new THREE.PerspectiveCamera(60,1,.1,500);
  camera.position.set(0,1,0);camera.lookAt(0,0,-10);camera.updateMatrixWorld();
  const piece=x=>debris.piece('chunk',{x,y:.05,z:-8,size:.3,life:3},()=>.5),run=t=>{for (let k=0;k<t*20;k++) debris.update(.05,camera);};
  const d=piece(0);
  run(9);
  assert.ok(d.on && d.rest,'past its time, still there');
  const cap=scene.getObjectByName('debris chunk').instanceMatrix.count;
  for (let k=1;k<cap;k++) piece((k%40-20)*.15);
  run(4);
  const extra=piece(0);
  assert.ok(d.on);assert.ok(!scene.getObjectByName('debris chunk').count || extra!==d,'none in view gives way');
  camera.lookAt(0,1,10);camera.updateMatrixWorld();
  run(1);
  assert.ok(!d.on,'gone once nobody looks');
  debris.dispose();
});

test('a leaf takes many seconds to come down, a stone one',()=>{
  const debris=createDebris(new THREE.Scene(),()=>({y:0,nx:0,ny:1,nz:0}),{wind:{x:1,z:0}}),leaf=debris.piece('leaf',{x:0,y:8,z:0,size:.08,life:99}),stone=debris.piece('chunk',{x:0,y:8,z:0,size:.2,life:99});
  let a=0,b=0;
  for (let t=0;t<40;t+=1/60) {debris.update(1/60);if (!leaf.rest) a=t;if (stone.p.y>.3 && !b) continue;b||=t;}
  assert.ok(a>5 && a<30,String(a));assert.ok(b<1.6,String(b));
  debris.dispose();
});

test('the powder round a hole goes with its wall, marks on the ground stay',()=>{
  const wounds=createWounds(new THREE.Scene(),new THREE.Texture()),k=[];
  for (const kind of [PAVED,POWDERED,DUSTED,POWDERED]) wounds.add(kind,k.push(kind)*2,1,0,0,1,0,1);
  assert.equal(wounds.shown,4);
  wounds.bare(x=>x<5);
  assert.equal(wounds.shown,3);
  wounds.dispose();
});

test('a fire is seen less the more smoke hangs before it, and not dimmed by what is behind',()=>{
  const p=createParticles(new THREE.Scene()),camera=new THREE.PerspectiveCamera();camera.updateMatrixWorld();
  const puff=z=>p.smoke({x:0,y:0,z,size:4,alpha:.9,life:10,fadeIn:.001});
  puff(-30);p.update(.1,camera);
  assert.equal(p.through(camera,0,0,-20,2),1);
  puff(-10);p.update(.1,camera);
  const one=p.through(camera,0,0,-20,2);
  puff(-9);p.update(.1,camera);
  assert.ok(one<.5 && p.through(camera,0,0,-20,2)<one*.6);
  p.dispose();
});

test('smoke of a car that blows up in the air thins out at the ground, as any other',()=>{
  const feet=[],none=()=>{},R=rng(3),r=(a,b)=>a+R()*(b-a),world={groundAt:()=>({y:2,nx:0,ny:1,nz:0,surface:'parking'})};
  const blasts=createBlasts({particles:{load:0,smoke:none,fire:none,lump:(kind,o)=>feet.push(o.foot)},glow:{blast:none,cloud:none},debris:{piece:none},wounds:{add:none},world,r,R,far:()=>20});
  blasts.at(0,9,0,6,{kind:'fuel'});
  assert.ok(feet.length>20 && feet.every(f=>f===2));
  feet.length=0;blasts.at(0,60,0,6,{kind:'fuel'});
  assert.ok(feet.every(f=>f<-1e5),'far above it there is no ground to thin out at');
});

/** What one blast throws up, as lists by kind, with nothing drawn. */
function thrown(o,{s=5,at=[0,.1,0],seed=3,cover,raycast,gap=20,update=0}={}) {
  const list=[],none=()=>{},R=rng(seed),r=(a,b)=>a+R()*(b-a),world={raycast,groundAt:()=>({y:0,nx:0,ny:1,nz:0,surface:'road'})},keep=kind=>q=>list.push({kind,...q}),glow=[];
  const blasts=createBlasts({particles:{load:0,smoke:keep('smoke'),fire:keep('spark'),lump:(kind,q)=>list.push({kind,...q})},glow:{blast:(...a)=>glow.push(a),cloud:none},debris:{piece:none},wounds:{add:none},world,r,R,far:()=>gap,cover});
  blasts.at(...at,s,o);
  const n=list.length;for (let t=0;t<update;t+=1/30) blasts.update(1/30);
  return {list:list.slice(0,n),later:list.slice(n),glow};
}
/** Where a puff ends that is slowed by the air and nothing else. */
const height=q=>q.y+q.vy/q.drag;
test('the fire of a blast grows with its size up to a limit, a column stands over it for half a minute, and it is no smaller seen from far',()=>{
  assert.ok(fireSpan(5)>18 && fireSpan(12)<45 && fireSpan(5,true)>fireSpan(5) && fireSpan(30)<fireSpan(12)*1.3);
  assert.ok(columnTop(5,1,0)>=40 && columnTop(40,1.2,1)<=95);
  for (let seed=1;seed<12;seed++) for (const gap of [20,200]) {
    const {list}=thrown({kind:'ground',surface:'road'},{seed,gap}),column=list.filter(q=>q.life>30 && q.kind===BURST);
    assert.ok(column.length>=10 && Math.max(...column.map(height))>38,'as high from '+gap+' m');
    assert.ok(list.filter(q=>q.heat>1).length>=9);
  }
  const tops=[1,2,3,4,5,6].map(seed=>Math.round(Math.max(...thrown({kind:'fuel'},{seed}).list.filter(q=>q.life>30).map(height))));
  assert.ok(new Set(tops).size>3,'no two alike: '+tops);
});
test('under a deck a blast has no column and a fire no larger than its room',()=>{
  const cover=()=>({roof:4,x:0,z:0}),{list,glow}=thrown({kind:'ground',surface:'road'},{cover});
  assert.ok(!list.some(q=>q.life>30 && q.kind===BURST));
  assert.ok(glow[0][5]<=4.4 && Math.max(...list.filter(q=>q.kind===BURST).map(q=>q.sizeEnd))<8);
});
test('dust that runs into a wall stops there and goes up it',()=>{
  const raycast=(x,y,z,dx,dy,dz,max)=>dx>.05 && (6-x)/dx<max?{t:(6-x)/dx}:null,{list}=thrown({kind:'ground',surface:'road'},{raycast}),run=list.filter(q=>q.kind===DIRT && q.vx>4 && Math.abs(q.vy)<1.2 && q.life>=6);
  for (const q of run.filter(q=>q.drag<2.2)) assert.ok(q.x+q.vx/q.drag<7.2);
  assert.ok(list.some(q=>q.kind===DIRT && q.vy>2 && q.delay>0 && Math.abs(q.x-5.5)<.6),'some climbs');
});
test('burning bits leave threads of smoke along their way, and are gone when they come down',()=>{
  const {later}=thrown({kind:'fuel'},{update:8}),thread=later.filter(q=>q.stretch);
  assert.ok(thread.length>12 && thread.length<140 && Math.max(...thread.map(q=>q.y))>6);
  assert.ok(thread.every(q=>q.y>=0));
});

const seen=(p,scene)=>{const g=scene.getObjectByName('particles').geometry;return {n:g.instanceCount,at:g.attributes.aPos.array,colour:g.attributes.aColor.array,tag:g.attributes.aMisc.array};};
test('dust raised in the shade of a building is dim, and bright once it has climbed into the sun',()=>{
  const wall=12,ray=(x,y,z,dx,dy)=>dy>.99?null:y<wall?5:null,over=createOverhead(ray,()=>({x:.7,y:.7,z:0,dark:false})),red=(y,sky)=>{
    const scene=new THREE.Scene(),p=createParticles(scene),camera=new THREE.PerspectiveCamera();camera.updateMatrixWorld();
    p.sky=sky?over.at:null;p.lump(DIRT,{x:0,y:.5,z:0,vy:y*2,size:2,r:.5,g:.5,b:.5,alpha:1,life:10,fadeIn:.001});
    p.update(.5,camera);const c=seen(p,scene).colour[0];p.dispose();return c;};
  assert.ok(red(0,true)<red(0,false)*.7);
  assert.ok(red(40,true)>red(40,false)*.97);
  assert.equal(over.at(0,60,0),null,'open sky costs nothing');
});
test('smoke under a deck stays under it, runs out at its edge and climbs on',()=>{
  // A deck at 6 m that reaches 5 m to one side and far to the others.
  const ray=(x,y,z,dx,dy)=>dy>.99 && x<5 && y<6.1?6.1-y:null,over=createOverhead(ray,()=>({x:0,y:1,z:0,dark:true})),scene=new THREE.Scene(),p=createParticles(scene),camera=new THREE.PerspectiveCamera();
  camera.updateMatrixWorld();p.sky=over.at;
  for (let k=0;k<40;k++) over.update(.02),over.at(0,.5,0);
  assert.ok(Math.abs(over.at(0,.5,0).roof-6.1)<.01 && Math.abs(over.at(0,.5,0).out)<1e-6,'the way out is +x');
  for (let k=0;k<60;k++) p.smoke({x:0,y:1+k*.03,z:0,vy:2,lift:.3,size:1,sizeEnd:3,alpha:.5,life:9});
  let most=0,free=0,early=0,late=0;
  for (let t=0;t<11;t+=1/30) {over.update(1/30);p.update(1/30,camera);const {n,at,tag}=seen(p,scene);for (let i=0;i<n;i++) {if (tag[i*4+3]<0 && at[i*4]<2.5) early++;if (tag[i*4+3]>=0 && at[i*4+1]>8) late++;if (at[i*4]<2.5) most=Math.max(most,at[i*4+1]);else if (at[i*4+1]>8) free++;}}
  assert.ok(most<6.1,'none in the deck: '+most);
  assert.ok(free>0,'some climb on beyond it');
  assert.deepEqual([early,late],[0,0],'only what has left is taken as behind the edge');
  p.dispose();
});
test('a blast throws all it has at once: what is not looked at yet is as the place next to it, and a slope is followed',()=>{
  const over=createOverhead((x,y,z,dx,dy)=>dy>.99?6+.05*x-y:null,()=>({x:0,y:1,z:0,dark:true}));
  for (let k=0;k<6;k++) assert.ok(Math.abs(over.at(k*3-16,1,0)?.roof-6)<1.2,'no hole in the ceiling at '+k);
  const c=over.at(-16,1,0);
  assert.ok(Math.abs(c.gx-.05)<1e-6 && Math.abs(c.gz)<1e-6 && c.felt===false);
});
test('along a ramp, and past more places than can be looked at in a frame, smoke stays under the deck',()=>{
  // A ramp that climbs with x between two decks 3.4 m apart, open past z=6.
  const floor=(x,z)=>.08*x,ray=(x,y,z,dx,dy)=>{if (dy<.99 || z>6) return null;const f=floor(x);return y<f?f-y:y<f+3.4?f+3.4-y:null;};
  const over=createOverhead(ray,()=>({x:0,y:1,z:0,dark:true})),scene=new THREE.Scene(),p=createParticles(scene),camera=new THREE.PerspectiveCamera();camera.updateMatrixWorld();p.sky=over.at;
  over.update(1/30);
  for (let k=0;k<90;k++) {const a=k*2.4;p.smoke({x:Math.cos(a)*2,y:1+k%3*.4,z:Math.sin(a)*2,vx:Math.cos(a)*7,vz:Math.sin(a)*7,vy:1.5,lift:.3,drag:.5,size:1,sizeEnd:4,alpha:.5,life:12});}
  let wrong=0,left=0,through=0;
  for (let t=0;t<11;t+=1/30) {over.update(1/30);p.update(1/30,camera);const {n,at,tag}=seen(p,scene);for (let i=0;i<n;i++) {const [x,y,z]=[at[i*4],at[i*4+1],at[i*4+2]];if (z<4) {if (tag[i*4+3]<0) wrong++;if (y>floor(x)+3.45) through++;} else if (z>9 && tag[i*4+3]<0) left++;}}
  assert.deepEqual([wrong,through],[0,0]);
  assert.ok(left>0,'what is out in the open has left');
  p.dispose();
});
test('what is thrown out beside a deck is behind its edge, what is far from one is not',()=>{
  const over=createOverhead((x,y,z,dx,dy)=>dy>.99 && x<5 && y<6?6-y:null,()=>({x:0,y:1,z:0,dark:true}));
  over.at(2,1,0);
  assert.ok(over.at(9,1,0)?.rim);
  assert.equal(over.at(40,1,0),null);
  const scene=new THREE.Scene(),p=createParticles(scene),camera=new THREE.PerspectiveCamera();camera.updateMatrixWorld();p.sky=over.at;
  p.smoke({x:9,y:1,z:0,size:2,sizeEnd:3,life:4});p.update(.1,camera);
  const w=seen(p,scene).tag[3];
  assert.ok(w<0 && -w%8===0,'the kind is kept');
  p.dispose();
});
test('a beam overhead is no ceiling',()=>{
  const over=createOverhead((x,y,z,dx,dy)=>dy>.99 && Math.abs(x)<.4?3:null,()=>({x:0,y:1,z:0,dark:true}));
  assert.equal(over.at(0,1,0),null);
});
