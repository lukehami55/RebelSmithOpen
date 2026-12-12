import test from 'node:test';
import assert from 'node:assert/strict';
import {PROJECTILES,groundOf,projectileFrom} from './projectiles.js';
import {launchOf,readShot,worldVelocity} from './shot.js';
import {createBall} from './ball.js';
import {targetHit} from './rules.js';

test('semi-rough slows a shot more than fairway without changing other mown areas',()=>{
  const semi=groundOf('recSurface',18);
  assert.equal(semi.name,'rough');
  assert.ok(semi.drag>groundOf('recSurface',15).drag);
  assert.equal(groundOf('recSurface',11).name,'court');
});

const EXAMPLE={type:'shot',x:.53,y:-.025,speed:62,motion:[.2,7,61.6],depth:3.35,height:.11,contactX:.2};
const flat=(surface='ground',cover=1,extra={})=>({ground:()=>({y:0,nx:0,ny:1,nz:0,kind:groundOf(surface,undefined,cover)}),solid:()=>null,water:()=>null,...extra});
function play(id,{vx=0,vy,vz},env=flat(),height=null,visit=null) {
  const p=PROJECTILES[id],b=createBall(p,env);
  b.place(0,height ?? (p.ground?p.radius:p.release),0);
  b.launch({vx,vy,vz},7);
  let top=0;
  for (let k=0;k<60*60 && b.moving;k++) b.update(1/60,s=>{top=Math.max(top,s.y);return visit?.(s);});
  assert.ok(!b.moving,'comes to rest');
  return {...b.state,top};
}
const at=(speed,degrees)=>({vx:0,vy:speed*Math.sin(degrees*Math.PI/180),vz:speed*Math.cos(degrees*Math.PI/180)});

test('the launcher may name a ball any ordinary way; anything else is the golf ball',()=>{
  for (const [name,id] of [['golf','golf'],['Golf Ball','golf'],['golf-ball','golf'],['Frisbee','frisbee'],['FOOTBALL','football'],['Soccer Ball','soccer'],['soccer','soccer'],['soccerBall','soccer'],[null,'golf'],['','golf'],['curling','golf'],['constructor','golf']])
    assert.equal(projectileFrom(name).id,id,String(name));
});

test('a shot is read from an object or from text, and only a shot',()=>{
  assert.deepEqual(readShot(EXAMPLE).motion,[.2,7,61.6]);
  assert.equal(readShot(JSON.stringify(EXAMPLE)).speed,62);
  for (const m of [null,undefined,5,'tracker','{',{},{type:'status'},{type:'shot'},{type:'shot',speed:NaN},{type:'shot',speed:'62'},{type:'shot',speed:0},{type:'shot',speed:-4},{type:'shot',speed:1e9}]) assert.equal(readShot(m),null,JSON.stringify(m));
  for (const motion of [null,undefined,[],[1,2],[0,0,0],[0,1,-20],[0,null,60],[0,0,Infinity]]) {
    const s=readShot({...EXAMPLE,motion});
    assert.equal(s.motion,null);assert.equal(s.speed,62);
  }
  assert.equal(readShot({type:'shot',motion:[0,3,20]}).motion[2],20);
});

test('a measured motion is the launch; right of the screen is right in the world',()=>{
  const l=launchOf(readShot(EXAMPLE),PROJECTILES.golf);
  assert.deepEqual([l.side,l.up,l.forward],[.2,7,61.6]);
  assert.ok(Math.abs(l.time-3.35/61.6)<1e-9);
  const south=worldVelocity({side:1,up:2,forward:10},0),east=worldVelocity({side:1,up:2,forward:10},Math.PI/2);
  assert.ok(Math.abs(south.vx+1)<1e-9 && Math.abs(south.vz-10)<1e-9);   // facing south, right is west
  assert.ok(Math.abs(east.vx-10)<1e-9 && Math.abs(east.vz-1)<1e-9);     // facing east, right is south
});

test('without a motion the contact gives the direction at the measured speed',()=>{
  const l=launchOf(readShot({...EXAMPLE,motion:null}),PROJECTILES.golf);
  assert.ok(Math.abs(Math.hypot(l.side,l.up,l.forward)-62)<1e-9);
  assert.ok(Math.abs(l.side/l.forward-.2/3.35)<1e-9);
  // The arc passes through the contact.
  const t=3.35/l.forward;
  assert.ok(Math.abs(PROJECTILES.golf.radius+l.up*t-9.81*t*t/2-.11)<1e-6);
  const left=launchOf(readShot({...EXAMPLE,motion:null,contactX:-.5}),PROJECTILES.golf);
  assert.ok(left.side<0);
  // x,y alone still aim, inside the screen or off it.
  for (const [x,y] of [[.5,.5],[-.2,1.3],[1.4,-.1]]) {
    const m=launchOf(readShot({type:'shot',x,y,speed:40}),PROJECTILES.golf);
    assert.ok([m.side,m.up,m.forward].every(Number.isFinite) && Math.sign(m.side)===Math.sign(Math.round((x-.5)*10)) && m.forward>0);
  }
  // A putt that rolled to the screen is not a lob.
  assert.equal(launchOf(readShot({type:'shot',x:.5,y:0,speed:2.4,motion:null,depth:3.35,height:.03,contactX:0}),PROJECTILES.golf).up,0);
  // A throw starts at the hand.
  const throwDown=launchOf(readShot({type:'shot',x:.5,y:.4,speed:20,motion:null,depth:3.35,height:1.1,contactX:0}),PROJECTILES.football);
  assert.ok(throwDown.up<0 && throwDown.release>1.5);
});

test('golf balls carry what golf balls carry',()=>{
  const driver=play('golf',at(74.6,10.9)),seven=play('golf',at(53.6,16.3)),wedge=play('golf',at(45.6,24.2));
  assert.ok(driver.carry>225 && driver.carry<275,`driver ${driver.carry}`);
  assert.ok(seven.carry>140 && seven.carry<175,`7 iron ${seven.carry}`);
  assert.ok(wedge.carry>105 && wedge.carry<140,`wedge ${wedge.carry}`);
  const roll=s=>Math.hypot(s.x,s.z)-s.carry;
  assert.ok(roll(driver)>4 && roll(driver)<45,`driver roll ${roll(driver)}`);
  assert.ok(roll(wedge)<8,`wedge roll ${roll(wedge)}`);
  assert.ok(Math.abs(driver.x)<1e-9,'no invented side spin');
  const putt=play('golf',{vy:0,vz:2.4},flat('grass',0,{ground:()=>({y:0,nx:0,ny:1,nz:0,kind:groundOf('grass',16)})}));
  assert.ok(putt.z>3 && putt.z<7 && putt.top<.05,`putt ${putt.z}`);
});

test('the others fly like themselves',()=>{
  const disc=play('frisbee',at(16,9)),pass=play('football',at(22,38)),kick=play('soccer',at(27,24));
  assert.ok(disc.carry>28 && disc.carry<75,`disc ${disc.carry}`);
  assert.ok(pass.carry>36 && pass.carry<52,`pass ${pass.carry}`);
  assert.ok(kick.carry>34 && kick.carry<58,`kick ${kick.carry}`);
  assert.ok(play('soccer',{vy:0,vz:8}).z>4);
});

test('it bounces, rolls downhill, and stops at walls and kerbs',()=>{
  assert.ok(play('soccer',at(15,40),flat('road')).bounces>3);
  const tilt=.12,n=1/Math.hypot(1,tilt),hill=flat('road',0,{ground:(x,z)=>({y:z>0 && z<40?-z*tilt:z>=40?-40*tilt:0,nx:0,ny:z>0 && z<40?n:1,nz:z>0 && z<40?tilt*n:0,kind:groundOf('road')})});
  assert.ok(play('golf',{vy:0,vz:1},hill).z>20);
  const wall=flat('road',0,{solid:(ax,ay,az,dx,dy,dz,d)=>dz>0 && az<=10 && az+dz*d>10?{t:(10-az)/dz,nx:0,ny:0,nz:-1}:null});
  for (const id of Object.keys(PROJECTILES)) {let far=0;const s=play(id,at(24,6),wall,null,q=>{far=Math.max(far,q.z);});assert.ok(far<=10 && s.z<10,`${id} ${far}`);}
  const step=flat('road',0,{ground:(x,z)=>({y:z>5?.4:0,nx:0,ny:1,nz:0,kind:groundOf('road')})}),s=play('golf',{vy:0,vz:6},step);
  assert.ok(s.z<5,`kerb ${s.z}`);
});

test('a roof holds a ball, water takes it, leaves slow it',()=>{
  const roof=flat('road',0,{solid:(ax,ay,az,dx,dy,dz,d)=>dy<0 && ay>=5 && ay+dy*d<5?{t:(5-ay)/dy,nx:0,ny:1,nz:0}:null}),up=play('soccer',{vy:-1,vz:.6},roof,8);
  assert.ok(Math.abs(up.y-5-.11)<.1,`roof ${up.y}`);
  const pond=flat('ground',1,{ground:(x,z)=>({y:z>20?-1:0,nx:0,ny:1,nz:0,kind:groundOf('ground',undefined,1)}),water:(x,z)=>z>20?{y:-.1,depth:.9}:null}),p=PROJECTILES.golf,b=createBall(p,pond);
  b.place(0,p.radius,0);b.launch(at(30,20),1);
  while (b.moving) b.update(1/60);
  assert.equal(b.state.end,'water');
  assert.ok(b.dry.z<=20 && b.dry.z>15,`entered at ${b.dry.z}`);
  const trees=flat('ground',1,{leaves:(x,y,z)=>z>30 && z<40});
  assert.ok(play('golf',at(45,20),trees).z<play('golf',at(45,20)).z);
});

test('the same launch ends in the same place at any frame rate',()=>{
  const end=fps=>{const p=PROJECTILES.football,b=createBall(p,flat());b.place(0,1.8,0);b.launch(at(20,35),3);for (let k=0;k<60*fps && b.moving;k++) b.update(1/fps);return [b.state.x,b.state.z];};
  const [a,b]=end(30),[c,d]=end(144);
  assert.ok(Math.hypot(a-c,b-d)<1e-9);
});

test('a target is hit by a pass through it, however fast, and not by one over or beside it',()=>{
  const t={x:0,y:0,z:50,r:1.5,h:3};
  assert.ok(targetHit(t,0,1,0,0,1,100,.02));
  assert.ok(targetHit(t,-20,2.9,50,20,2.9,50,.02));
  assert.ok(targetHit(t,0,.02,49.9,0,.02,49.9,.02),'at rest in it');
  assert.ok(targetHit(t,0,10,50,0,-1,50,.02),'from above');
  assert.ok(targetHit(t,1.55,1,0,1.55,1,100,.11),'its edge counts');
  assert.ok(!targetHit(t,0,3.5,0,0,3.5,100,.02));
  assert.ok(!targetHit(t,1.7,1,0,1.7,1,100,.02));
  assert.ok(!targetHit(t,0,1,0,0,1,48,.02));
});
