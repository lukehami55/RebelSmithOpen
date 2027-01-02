import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {poseOf} from '../ui/model.js';
import {createFollow} from './follow.js';
import {createEyeRoom,newWay} from './eye-room.js';
import {createBallView} from './ball-view.js';
import {createBall} from './ball.js';
import {createContact} from './contact.js';
import {crownOf,crownWidth} from './crowns.js';
import {readLie} from './lie.js';
import {PROJECTILES,groundOf} from './projectiles.js';
import {readShot} from './shot.js';
import {targetHit,TARGET} from './rules.js';

const ground=()=>({y:0,nx:0,ny:1,nz:0,kind:groundOf('ground',null,1)});
const arena=(trees=[],raycast=()=>null)=>({
  env:{ground,water:()=>null,solid:raycast},
  view:{groundAt:ground,raycast,solids:{indexed:()=>true,crowns(x,z,r,out) {out.length=0;out.push(...trees);}}},
});
const lens=()=>new THREE.PerspectiveCamera(60,16/9,.22,16000);
function framed(camera,s) {
  const p=new THREE.Vector3(s.x,s.y,s.z).project(camera);
  assert.ok(Math.abs(p.x)<.85 && Math.abs(p.y)<.85 && Math.abs(p.z)<1,JSON.stringify(p));
}

test('arrival glides to a framed stance on both bearings, including a wall behind the tee',()=>{
  for (const yaw of [-.7,.7]) for (const wall of [false,true]) {
    const a=arena([], (x,y,z,dx,dy,dz,max)=>{
      const t=(-.7-z)/dz;
      return wall && dz<0 && t>=0 && t<=max?{t,kind:'building'}:null;
    });
    const camera=lens(),follow=createFollow(camera,a.view),s={x:0,y:.02,z:0};
    const start=follow.arrival(s,yaw,.02);
    const p=poseOf(start);
    follow.from(p);follow.aim(s,yaw,.02,true);
    assert.ok(follow.blending);
    for (let i=0;i<90;i++) {
      follow.update(1/60,s,.02);
      framed(camera,s);
      if (wall) assert.ok(camera.position.z>-.7);
    }
    assert.ok(!follow.blending);
    assert.ok(camera.position.z<0 && Math.sign(camera.position.x)===-Math.sign(yaw));
    if (!wall) assert.ok(Math.abs(camera.position.y-1.62)<.01);
  }
});

test('a crown between a distant chase camera and ball moves the lens off the blocked line',()=>{
  const camera=lens(),tree={x:0,z:16,h:9,r:2,species:'oak'},a=arena([tree]),follow=createFollow(camera,a.view);
  const s={x:0,y:.02,z:0,vx:0,vy:0,vz:60,mode:'air'};
  follow.aim(s,0,.02,false);follow.chase();
  s.y=6;s.z=35;
  follow.update(1/60,s,.02);
  assert.equal(follow.obscured,true);
  for (let i=0;i<18;i++) follow.update(1/60,s,.02);
  assert.ok(camera.position.z>tree.z+tree.r || Math.abs(camera.position.x)>tree.r);
  framed(camera,s);
  s.vz=-45;s.z=30;follow.update(.1,s,.02);framed(camera,s);
});

test('where no simple way is clear, a path through the gaps is searched, and nothing of it is in leaves',()=>{
  // Two hedges as high as the sky, the gap of one to the left and of the other to the right.
  const brush=(x,z)=>Math.abs(z-5)<.6 && !(x>3 && x<7) || Math.abs(z-12)<.6 && !(x>-7 && x<-3)?.5:0;
  const view=arena().view,room=createEyeRoom({...view,solids:{...view.solids,brush}}),way=newWay(),a={x:0,y:2,z:0},b={x:0,y:2,z:17},p={x:0,y:0,z:0};
  assert.ok(room.way(a,b,way,1)===1 && !way.path,'never searched for while the ball flies');
  assert.equal(room.way(a,b,way),0);
  assert.ok(way.path && way.long>18 && way.long<45,`${way.long}`);
  const was={...a};
  for (let i=0;i<=200;i++) {
    room.along(a,way,b,i/200,p);
    assert.equal(brush(p.x,p.z),0,`in leaves at ${i}`);
    assert.ok(Math.hypot(p.x-was.x,p.y-was.y,p.z-was.z)<way.long/200*1.6,`uneven at ${i}`);
    Object.assign(was,p);
  }
  assert.ok(Math.hypot(p.x-b.x,p.y-b.y,p.z-b.z)<.01);
});
test('left far behind, the lens catches up at a pace, not in a leap',()=>{
  const camera=lens(),follow=createFollow(camera,arena().view),s={x:0,y:.02,z:0,vx:0,vy:0,vz:11,mode:'air'};
  follow.aim(s,0,.02,false);follow.chase();
  for (let i=0;i<60;i++) {s.z+=11/30;follow.update(1/30,s,.02);}
  // As after a wait behind a crown: the ball is forty metres on.
  s.z+=40;
  const previous=camera.position.clone();
  for (let i=0;i<90;i++) {
    s.z+=11/30;follow.update(1/30,s,.02);
    const step=camera.position.distanceTo(previous);
    // At most the 39 m/s in the middle of a way it has planned (catchUp).
    assert.ok(step<=39/30+.01,`${step.toFixed(2)} m in picture ${i}`);
    framed(camera,s);previous.copy(camera.position);
  }
  assert.ok(camera.position.distanceTo(s)<9);
});

test('the lens does not jump between shoulders and overhead through overlapping crowns',()=>{
  const a=arena([52,61].map(z=>({x:0,z,h:12,r:5,species:'oak'})));
  const camera=lens(),follow=createFollow(camera,a.view),s={x:0,y:.02,z:0,vx:0,vy:0,vz:52,mode:'air'};
  follow.aim(s,0,.02,false);follow.chase();
  const previous=camera.position.clone();
  for (let i=0;i<150;i++) {
    s.z=Math.min(62.6,i*52/60);
    s.y=.02+Math.max(0,Math.min(s.z/9,6.8-(i-72)*.13));
    if (i>72) s.vz=0;
    if (i>125) s.mode='rest';
    follow.update(1/60,s,.02);
    assert.ok(camera.position.distanceTo(previous)<1.5,`jump at frame ${i}`);
    framed(camera,s);previous.copy(camera.position);
  }
});

test('the ball remains findable inside a crown, through rest and on the next shot for every sport',()=>{
  for (const p of Object.values(PROJECTILES)) {
    const camera=lens(),a=arena([{x:0,z:0,h:10,r:5,species:'oak'}]),follow=createFollow(camera,a.view);
    const s={x:0,y:p.radius,z:0,mode:'air',vx:0,vy:0,vz:0,bounces:0,nx:0,nz:0};
    const scene=new THREE.Scene(),view=createBallView(scene,p);
    follow.aim(s,0,p.radius,false);follow.chase();
    s.y=5;
    for (let i=0;i<15;i++) follow.update(.05,s,p.radius);
    framed(camera,s);
    assert.ok(camera.position.y>10 || Math.hypot(camera.position.x,camera.position.z)>5);
    view.update(.05,s,[0,1,0],camera,false);
    const markers=()=>scene.children.filter(c=>c.visible && c.children.some(m=>m.material?.depthTest===false));
    assert.equal(markers().length,1);
    s.y=p.radius;s.mode='rest';
    view.landed({...s,z:-3});view.update(.05,s,[0,1,0],camera,false);
    assert.equal(markers().length,3);
    assert.ok(markers().some(c=>c.position.z===-3));
    view.landed(null);follow.aim(s,.3,p.radius,true);
    for (let i=0;i<90;i++) follow.update(1/60,s,p.radius);
    view.update(.05,s,[0,1,0],camera,true);
    framed(camera,s);assert.equal(markers().length,2);
    view.show(false);assert.equal(markers().length,0);
  }
});

const among=(trees,p)=>trees.some(t=>{const c=crownOf(t,0);return crownWidth(c,p.y)>Math.hypot(p.x-c.x,p.z-c.z);});
test('the eye is never in leaves: at a lie under trees, on the way there and behind the ball, and it never jumps',()=>{
  // A lie between crowns that reach over the stance behind it, and a lane of trees on both sides of the flight.
  const trees=[{x:.6,z:-3.4,r:3,h:10,species:'oak'},{x:-4,z:-1,r:2.4,h:11,species:'spruce'},
    ...[14,24,35,46].flatMap((z,i)=>[{x:3.4,z,r:3+i%2,h:11,species:'oak'},{x:-4,z:z+5,r:2.6,h:13,species:'spruce'}]),{x:1,z:62,r:4.5,h:12,species:'oak'}];
  const a=arena(trees),camera=lens(),follow=createFollow(camera,a.view),s={x:0,y:.02,z:0,vx:0,vy:0,vz:0,mode:'rest'};
  follow.from(poseOf(follow.arrival(s,0,.02)));follow.aim(s,0,.02,true);
  const previous=camera.position.clone();
  const see=name=>{
    follow.update(1/60,s,.02);framed(camera,s);
    assert.ok(!among(trees,camera.position),`${name}: in leaves at ${camera.position.toArray().map(v=>v.toFixed(1))}`);
    assert.ok(camera.position.distanceTo(previous)<1.3,`${name}: a jump of ${camera.position.distanceTo(previous).toFixed(1)} m`);
    previous.copy(camera.position);
  };
  for (let i=0;i<180;i++) see('the tee');
  assert.ok(!follow.blending && Math.hypot(camera.position.x,camera.position.z)<6);
  follow.chase();
  for (let i=0;i<200;i++) {s.z=Math.min(60,i*.36);s.y=Math.max(.02,1.2+3*Math.sin(Math.min(1,s.z/60)*Math.PI));s.vz=s.z<60?21.6:0;s.mode=s.z<60?'air':'rest';see('the flight');}
  follow.aim(s,.2,.02,true);
  for (let i=0;i<180;i++) see('the next lie');
  assert.ok(!follow.blending);
});
test('a crown that comes with a later tile moves the eye out of it, without a jump',()=>{
  const trees=[],camera=lens(),s={x:0,y:.02,z:0};
  // (The view reads the same list, so a tree pushed here is there from now on.)
  const live=arena(trees);live.view.solids.crowns=(x,z,r,out)=>{out.length=0;out.push(...trees);return out;};
  const moving=createFollow(camera,live.view);
  moving.aim(s,0,.02,false);
  trees.push({x:0,z:-3.2,r:2,h:6,species:'oak'});
  const previous=camera.position.clone();
  for (let i=0;i<120;i++) {moving.update(1/60,s,.02);assert.ok(camera.position.distanceTo(previous)<.6);previous.copy(camera.position);}
  assert.ok(!among(trees,camera.position));
});
test('the live sight line identifies obstacles without changing aim',()=>{
  const a=arena([], (x,y,z,dx)=>Math.abs(dx)<.1?{t:8,kind:'tree'}:null);
  const s={x:0,y:.02,z:0},t={x:0,y:1.4,z:142.6};
  assert.equal(readLie(a,s,t,0,.02).kind,'tree');
  for (const yaw of [-.35,.35]) assert.equal(readLie(a,s,t,yaw,.02).kind,null);
  const canopy=h=>arena([{x:1,z:12,r:3,h,gy:0,species:'oak'}],()=>({kind:'building',t:20}));
  assert.equal(readLie(canopy(4),s,t,0,.02).kind,'foliage');
  assert.equal(readLie(canopy(16),s,t,0,.02).kind,'building');
});

test('only rejected shot envelopes trigger feedback, including JSON tracker messages',()=>{
  let n=0;
  for (const data of [null,'bad',{type:'status'},'{"type":"shot","speed":2}',{type:'shot',motion:[0,3,16]}]) readShot(data,()=>n++);
  assert.equal(n,0);
  for (const data of [{type:'shot'},'{"type":"shot","speed":-3}']) readShot(data,()=>n++);
  assert.equal(n,2);
});

test('Brookview replay launch flies over a clear target and obstacle reporting leaves flight unchanged',()=>{
  const t={...TARGET,x:0,y:1.4,z:142.6},p=PROJECTILES.golf;
  function run(trees,feedback) {
    const b=createBall(p,createContact(p,arena(trees),feedback));
    b.place(0,p.radius,0);b.launch({vx:-.2,vy:7,vz:61.6},1);
    let hit=false,height=0;
    while (b.moving) b.update(1/60,s=>{
      if (s.pz<62.6 && s.z>=62.6) height=s.y;
      hit ||= targetHit(t,s.px,s.py,s.pz,s.x,s.y,s.z,p.radius);
    });
    return {...b.state,height,scored:hit};
  }
  const open=run([]);
  assert.ok(open.height>7 && open.carry>168 && open.carry<169 && !open.scored);
  const forest=[{x:0,z:62,h:12,r:5,species:'oak'}],seen=new Set(),blocked=run(forest,kind=>seen.add(kind));
  assert.ok(seen.has('foliage') && blocked.carry<open.carry);
  assert.deepEqual(blocked,run(forest));
});
