import test from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera} from 'three';
import {chooseScene,lengthOf,targetOf,walk,DOOR} from './scene.js';
import {createOpening,planLook} from './opening.js';
import {createEnding} from './ending.js';
import {readThrow,rayOf} from './throws.js';
import {createPursuit} from './pursuit.js';

const road=(more={})=>({length:900,lead:100,tail:100,run:700,at:s=>({x:0,z:Math.max(0,Math.min(900,s)),dx:0,dz:1,width:9,bridge:false}),...more});
/** Open ground beside a 9 m road, with houses as boxes nobody walks through. */
function town(doors=[],walls=[],more={}) {
  const free=(x,z)=>walls.every(([x0,z0,x1,z1])=>x<x0 || x>x1 || z<z0 || z>z1);
  return {doors,free,height:()=>0,kerb:()=>true,...more};
}
const chosen=(place,route=road())=>chooseScene({route,place});
/** Nobody runs through a wall or through his own truck. */
function sound(scene,place,route=road()) {
  const p=route.at(scene.s),x=p.x-p.dz*scene.side,z=p.z+p.dx*scene.side,end=scene.path.at(-1);
  assert.ok(Math.abs(end.x-(x+DOOR.out))<.01 && Math.abs(end.z-(z+DOOR.ahead))<.01,'he ends at the driver\'s door');
  for (let i=1;i<scene.path.length;i++) for (let k=0;k<=20;k++) {
    const a=scene.path[i-1],b=scene.path[i],q={x:a.x+(b.x-a.x)*k/20,z:a.z+(b.z-a.z)*k/20};
    if (i===1 && k<2 || i===scene.path.length-1 && k>17) continue;
    assert.ok(place.free(q.x,q.z),`through a wall at ${q.x.toFixed(1)},${q.z.toFixed(1)}`);
    assert.ok(Math.abs(q.x-x)>1 || Math.abs(q.z-z)>3,'through the truck');
  }
}

test('a shop is robbed before a house, a house before nothing, and every kind of building has somebody in it',()=>{
  const shop={kind:'retail',x:14,z:130,dirX:-1,dirZ:0},house={kind:'house',x:-13,z:104,dirX:1,dirZ:0},walls=[[14.2,120,30,140],[-30,98,-13.2,110]];
  for (const [doors,what] of [[[house,shop],'shop'],[[house],'home'],[[{...house,kind:'barn'}],'farm'],[[{...house,kind:'warehouse'}],'yard'],[[{...house,kind:'church'}],'hall']]) {
    const place=town(doors,walls),scene=chosen(place);
    assert.equal(scene.what,what);
    assert.ok(scene.who && scene.door && lengthOf(scene.path)<41);
    sound(scene,place);
  }
  assert.equal(targetOf('silo'),null);
});

test('he runs round what stands in the way, never through it',()=>{
  const door={kind:'house',x:-16,z:110,dirX:1,dirZ:0},fence=[-9,100,-8.4,114],place=town([door],[[-30,104,-16.2,116],fence]),scene=chosen(place);
  assert.equal(scene.what,'home');
  sound(scene,place);
  const path=walk({x:0,z:0},{x:10,z:0},(x,z)=>!(x>4 && x<6 && Math.abs(z)<3));
  assert.ok(path.length>2 && lengthOf(path)>11);
  assert.equal(walk({x:0,z:0},{x:10,z:0},(x,z)=>!(x>4 && x<6)),null);
});

test('with no door in reach a van stands on the verge; without a verge he comes along the road; and there is always a start',()=>{
  const open=chosen(town());
  assert.equal(open.what,'van');
  assert.ok(open.van && Math.abs(open.van.x)>4.5+1,'off the road');
  sound(open,town());
  // Walls close to the road on both sides.
  const lane=town([],[[-40,0,-4.6,900],[4.6,0,40,900]]),street=chosen(lane);
  assert.equal(street.what,'street');
  sound(street,lane);
  const shut=chosen(town([],[],{free:()=>false,kerb:()=>false}));
  assert.equal(shut.what,'none');
  assert.ok(shut.path.length>1 && Number.isFinite(shut.s));
});

test('the truck waits where it can leave, not behind something that is parked, and a van keeps its distance from it',()=>{
  const place=town([{kind:'retail',x:14,z:112,dirX:-1,dirZ:0}],[[14.2,100,30,125]],{exit:(route,s)=>s<118?3:0});
  const scene=chosen(place);
  assert.equal(scene.what,'shop');assert.ok(scene.s>=118,`${scene.s}`);
  // A bend so tight that the road behind comes round beside the truck.
  const turn={length:900,lead:100,tail:100,run:700,at:s=>{const a=(s-100)/9;return s>=100?{x:0,z:s-100,dx:0,dz:1,width:9}:{x:-9*(1-Math.cos(a)),z:9*Math.sin(a),dx:Math.sin(a),dz:Math.cos(a),width:9};}};
  const bend=chooseScene({route:turn,place:town()});
  if (bend.van) {const p=turn.at(bend.s);assert.ok(Math.hypot(bend.van.x-p.x+p.dz*bend.side,bend.van.z-p.z-p.dx*bend.side)>4);}
});

test('of two doors the one the look can show is robbed',()=>{
  const place=town([{kind:'house',x:-13,z:104,dirX:1,dirZ:0},{kind:'house',x:-13,z:130,dirX:1,dirZ:0}],[[-30,98,-13.2,110],[-30,124,-13.2,136]]);
  assert.equal(chosen(place).door.z,104);
  assert.equal(chooseScene({route:road(),place,judge:s=>s.door.z===104?9:1}).door.z,130);
});

function opened({see=()=>false,place=town([{kind:'house',x:-13,z:104,dirX:1,dirZ:0}],[[-30,98,-13.2,110]])}={}) {
  const route=road(),scene=Object.assign(chosen(place),{free:place.free}),game=createPursuit({route,lead:scene.s,kerb:scene.side,opening:true,random:()=>.4});
  const camera=new PerspectiveCamera(60,16/9,.1,5000),ground=()=>0,look=planLook({plan:scene,truck:game.truck,ground,see,open:p=>p.y>1});
  let far=lengthOf(scene.path),gone=false,seated=false;
  const robber={x:scene.path[0].x,y:0,z:scene.path[0].z};
  const cast={begin:()=>({robber,victim:null}),seat() {seated=true;},away() {gone=true;},play(dt,time,runs,truck,boarding) {
    if (time>=runs && boarding===null) far=Math.max(0,far-5*dt);
    const end=scene.path.at(-1),k=1-far/lengthOf(scene.path);robber.x=scene.path[0].x+(end.x-scene.path[0].x)*k;robber.z=scene.path[0].z+(end.z-scene.path[0].z)*k;
    return far;
  }};
  const heard=[],opening=createOpening({plan:scene,look,cast,game,camera,ground,emit:name=>heard.push(name)});
  return {opening,camera,game,look,scene,heard,get seated() {return seated;},get gone() {return gone;}};
}
/** Runs it to the end; the largest step and turn of the look, per frame. */
function watch(o,skipAt=Infinity) {
  const last=o.camera.clone();
  let time=0,step=0,turn=0,low=Infinity;
  while (!o.opening.done && time<30) {
    if (time>=skipAt) o.opening.skip();
    o.game.update(o.opening.step(1/60));time+=1/60;
    step=Math.max(step,last.position.distanceTo(o.camera.position));turn=Math.max(turn,last.quaternion.angleTo(o.camera.quaternion));
    low=Math.min(low,o.camera.position.y);last.copy(o.camera);
  }
  return {time,step,turn,low};
}

test('the look comes down out of the air in one move, short, and the truck stands until he is in it',()=>{
  const o=opened(),first=o.camera.position.clone(),run=watch(o);
  assert.ok(first.y>30,'from above');
  assert.ok(run.time>4 && run.time<11,`${run.time.toFixed(1)} s`);
  assert.ok(run.step<1.1 && run.turn<.045,`${run.step.toFixed(2)} m, ${run.turn.toFixed(3)} rad in a frame`);
  assert.ok(o.seated && o.game.truck.speed===0 && o.game.held);
  assert.deepEqual(o.heard,['door_open','door','ignition']);
});

test('a throw hurries it along without a cut',()=>{
  const whole=watch(opened()),o=opened(),run=watch(o,1);
  assert.ok(run.time<whole.time*.55,`${run.time.toFixed(1)} of ${whole.time.toFixed(1)} s`);
  assert.ok(run.step<3.6 && run.turn<.16,`${run.step.toFixed(2)} m, ${run.turn.toFixed(3)} rad`);
  assert.ok(o.seated);
});

test('the end is one move as well: off the bed and round to the truck, won or lost, on a straight or in a bend',()=>{
  const bend={length:900,lead:100,tail:100,run:700,at:s=>{s=Math.max(0,Math.min(900,s));const a=s/90;return {x:90*(1-Math.cos(a)),z:90*Math.sin(a),dx:Math.sin(a),dz:Math.cos(a),width:9};}};
  for (const route of [road(),bend]) for (const won of [true,false]) {
    const game=createPursuit({route,lead:100,random:()=>.4});
    // Down the road without anybody near, or caught at once.
    if (won) game.truck.s=797;
    for (let i=0;i<9000 && !game.result;i++) game.update(1/60);
    assert.equal(game.result,won?'won':'lost');
    const {truck}=game,camera=new PerspectiveCamera(63,16/9,.1,5000),s=Math.sin(truck.yaw),c=Math.cos(truck.yaw);
    camera.position.set(truck.x-1.4*s,2.18+truck.y,truck.z-1.4*c);camera.rotation.set(-.13,truck.yaw,0,'YXZ');camera.updateMatrixWorld();
    const ending=createEnding({camera,game,route,fov:60}),last=camera.clone();
    let turn=0,jump=0,speed=truck.speed;
    for (let i=0;i<60*7;i++) {
      const before=camera.position.clone();
      game.aftermath(1/60);ending.step(1/60);
      turn=Math.max(turn,last.quaternion.angleTo(camera.quaternion));
      jump=Math.max(jump,Math.abs(before.distanceTo(camera.position)*60-speed));speed=before.distanceTo(camera.position)*60;
      last.copy(camera);
    }
    assert.ok(turn<.04,`turns ${turn.toFixed(3)} rad in a frame`);
    assert.ok(jump<2.4,`changes its speed by ${jump.toFixed(1)} m/s in a frame`);
    assert.ok(camera.position.y>4 && ending.over);
    const to=[truck.x-camera.position.x,truck.z-camera.position.z],l=Math.hypot(...to),e=camera.matrixWorld.elements;
    assert.ok((-e[8]*to[0]-e[10]*to[1])/l>.8,'it looks at the truck');
    if (!won) assert.equal(truck.speed,0);
  }
});

test('a bridge right after the finish is passed beneath, not through',()=>{
  const route=road(),game=createPursuit({route,lead:100,random:()=>.4});
  game.truck.s=797;
  for (let i=0;i<9000 && !game.result;i++) game.update(1/60);
  const {truck}=game,camera=new PerspectiveCamera(63,16/9,.1,5000),z0=truck.z+9;
  camera.position.set(truck.x,2.18,truck.z-1.4);camera.rotation.set(-.13,truck.yaw,0,'YXZ');
  // Its beams hang 4.4 m over the road, for 14 m of it.
  const ending=createEnding({camera,game,route,fov:60,ceiling:(x,y,z)=>z>z0 && z<z0+14?4.4-y:Infinity});
  let passed=false,fall=0;
  for (let i=0;i<60*8;i++) {
    const y=camera.position.y;
    game.aftermath(1/60);ending.step(1/60);
    fall=Math.max(fall,y-camera.position.y);
    if (camera.position.z>z0-.3 && camera.position.z<z0+14.3) {passed=true;assert.ok(camera.position.y<4,`${camera.position.y.toFixed(2)} m up under it`);}
  }
  assert.ok(passed && camera.position.y>4 && fall<.06,`${fall}`);
});

test('whatever the camera reports as a throw is one, and it goes where it was thrown',()=>{
  assert.equal(readThrow({type:'tracker',status:'ready'}),null);
  assert.equal(readThrow('nonsense'),null);
  // Speed not read, or read as nonsense: it still counts.
  assert.deepEqual(readThrow('{"type":"shot","x":0.1,"y":0.2}'),{motion:null,speed:null,x:.1,y:.2});
  assert.ok(readThrow({type:'shot',x:.5,y:.4,speed:900}));
  const camera=new PerspectiveCamera(60,16/9,.1,100);
  camera.position.set(3,2,5);camera.rotation.set(-.2,Math.PI/2,0,'YXZ');camera.updateMatrixWorld(); // looks toward -x
  const mid=rayOf(camera,{x:.5,y:.5}),left=rayOf(camera,{x:0,y:.5}),right=rayOf(camera,{x:1,y:.5});
  assert.ok(mid.dx<-.999 && mid.x===3 && mid.z===5);
  assert.ok(left.dz>.6 && right.dz<-.6 && Math.abs(left.dz+right.dz)<1e-9);
});

test('every throw is a strip: two at once, far to the side, where nobody drives too',()=>{
  const game=createPursuit({route:road(),lead:100,random:()=>.4});
  game.update(1);
  assert.ok(game.throwStrip({x:.1,y:.4,speed:9}) && game.throwStrip({x:.9,y:.4,speed:9}) && game.throwStrip({x:.5,y:null,speed:null}));
  assert.equal(game.strips.length,3);
  const camera=new PerspectiveCamera(63,16/9,.1,100),{truck}=game;
  camera.position.set(truck.x,2.2,truck.z-1.4);camera.rotation.set(-.13,truck.yaw,0,'YXZ');camera.updateMatrixWorld();
  for (const car of game.cars) car.s=0;
  const at=x=>{game.throwStrip({x,y:.4,speed:11,ray:rayOf(camera,{x,y:.4})});return game.strips.at(-1).side;};
  // Looking back, the right of the picture is the driver's left.
  assert.ok(at(.05)>at(.5)+1.5 && at(.95)<at(.5)-1.5);
});
