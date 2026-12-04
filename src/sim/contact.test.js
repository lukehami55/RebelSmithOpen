import test from 'node:test';
import assert from 'node:assert/strict';
import {createBall} from './ball.js';
import {createContact} from './contact.js';
import {groundOf,PROJECTILES} from './projectiles.js';

const kind=groundOf('road'),ground=()=>({y:0,nx:0,ny:1,nz:0,kind});
function arena({solid=()=>null,plants=[],trees=[],calls={}}={}) {
  const env={solid,ground,water:()=>null};
  const view={groundAt:ground,source:{plants:{shrubs() {calls.plants=(calls.plants ?? 0)+1;return plants;}}},
    solids:{crowns(x,z,r,out) {out.length=0;out.push(...trees);}}};
  return {env,view};
}

function flight(id,a,velocity,y,contact=true,observe=()=>{}) {
  const p=PROJECTILES[id],play=createBall(p,contact?createContact(p,a):a.env);
  play.place(0,y,0);
  play.launch(velocity,77);
  while (play.moving) play.update(1/60,s=>{observe(s);});
  return {...play.state};
}

test('open flights and rolls are identical to the original arena for all four projectiles',()=>{
  for (const [id,p] of Object.entries(PROJECTILES)) {
    const velocity={vx:3,vy:6,vz:19},y=p.ground?p.radius:p.release;
    assert.deepEqual(flight(id,arena(),velocity,y),flight(id,arena(),velocity,y,false));
  }
});

test('a small obstacle clips the outer silhouette, and the lead stops a direct shot at the wall',()=>{
  const forward=(x,y,z,dx,dy,dz,max)=>{const t=(2-z)/dz;return t>=0 && t<max?{t,nx:0,ny:0,nz:-1}:null;};
  for (const [id,p] of Object.entries(PROJECTILES)) {
    const edge=(p.width ?? p.radius)*.9,solid=(x,y,z,dx,dy,dz,max)=>{
      const hit=forward(x,y,z,dx,dy,dz,max);
      return hit && Math.abs(x+dx*hit.t-edge)<edge*.22 && Math.abs(y+dy*hit.t-1)<.02?hit:null;
    };
    const a=arena({solid}),env=createContact(p,a),travel=3+p.radius*4;
    assert.equal(a.env.solid(0,1,0,0,0,1,travel),null);
    const h=env.solid(0,1,0,0,0,1,travel);
    assert.ok(h && h.t-p.radius<2,id);
    const wall=createContact(p,arena({solid:forward})).solid(0,1,0,0,0,1,travel,[0,1,0],{mode:'air',bounces:0,time:0});
    assert.ok(Math.abs(wall.t-p.radius-(2-(p.width ?? (p.length?p.length/2:p.radius))))<.003,id);
  }
});

test('the disc picks up a thin obstacle above its plane and leaves a surface it is moving away from',()=>{
  const p=PROJECTILES.frisbee;
  const solid=(x,y,z,dx,dy,dz,max)=>{
    const t=(1-z)/dz;
    return t<max && y>1.02?{t:Math.abs(t),nx:0,ny:0,nz:-1}:null;
  };
  const env=createContact(p,arena({solid}));
  assert.ok(env.solid(0,1,0,0,0,1,2));
  assert.equal(env.solid(0,1,1,0,0,-1,2),null);
});

test('ray queries and plant scans are reused and tile updates invalidate both',()=>{
  const p=PROJECTILES.soccer,calls={plants:0,rays:0},a=arena({calls,solid:()=>{calls.rays++;return null;}});
  let changed;a.view.onTile=fn=>{changed=fn;};
  const env=createContact(p,a);
  for (let i=0;i<12;i++) env.solid(0,1,i*.05,0,0,1,.05+p.radius*4);
  assert.equal(calls.plants,1);
  assert.ok(calls.rays<12*5,calls.rays);
  changed();
  env.solid(0,1,.6,0,0,1,.05+p.radius*4);
  assert.equal(calls.plants,2);
  assert.ok(calls.rays>=3*17,calls.rays);
});

test('a 60 m/s golf ball is caught by a hedge and a rock still bounces it back',()=>{
  const hedge={name:'hedge',x:0,y:0,z:4,height:1.2,radius:.7},launch={vx:0,vy:0,vz:60},y=.24;
  let backward=0;
  const s=flight('golf',arena({plants:[hedge]}),launch,y,true,q=>{backward=Math.max(backward,-q.vz);});
  assert.ok(s.z>2.5 && s.z<4,s.z);
  assert.ok(backward<1,backward);
  const rock={...hedge,name:'rock'};
  flight('golf',arena({plants:[rock]}),launch,y,true,q=>{backward=Math.max(backward,-q.vz);});
  assert.ok(backward>8,backward);
});

test('short ground cover has drag without a solid body',()=>{
  const p=PROJECTILES.golf,fern={name:'fern',x:0,y:0,z:.8,height:.3,radius:.4},a=arena({plants:[fern]}),env=createContact(p,a);
  assert.equal(env.solid(0,p.radius,0,0,0,1,1+p.radius*4),null);
  const v={vx:0,vy:0,vz:8},s=flight('golf',a,v,p.radius);
  assert.ok(s.z<flight('golf',a,v,p.radius,false).z && s.z>1,s.z);
});

test('a ball dropped onto a shrub settles and can be played from its lie',()=>{
  const shrub={name:'boxwood',x:0,y:0,z:0,height:1.2,radius:.7},a=arena({plants:[shrub]});
  const play=createBall(PROJECTILES.golf,createContact(PROJECTILES.golf,a));
  play.place(0,3,0);
  play.launch({vx:0,vy:-1,vz:0});
  while (play.moving) play.update(1/60);
  assert.equal(play.state.surface,'vegetation');
  assert.ok(play.state.time<2 && play.state.y>.75);
  play.launch({vx:0,vy:.3,vz:16});
  while (play.moving) play.update(1/60);
  assert.ok(play.state.z>1);
});

test('spruce and fir foliage reaches low flight paths and drag is repeatable',()=>{
  const t={x:0,z:8,r:3,h:12,species:'spruce'},p=PROJECTILES.golf;
  for (const species of ['spruce','hemlock','arborvitae']) {
    const env=createContact(p,arena({trees:[{...t,species}]}));
    assert.ok(env.foliage(0,.55,6.5,0,.55,6.6)>.9,species);
    assert.equal(env.foliage(0,.05,6.5,0,.05,6.6),0);
  }
  const oak=createContact(p,arena({trees:[{...t,species:'oak'}]}));
  assert.equal(oak.foliage(0,.55,6.5,0,.55,6.6),0);
  const a=arena({trees:[t]}),v={vx:0,vy:1,vz:25},withTree=flight('golf',a,v,.6);
  assert.deepEqual(withTree,flight('golf',a,v,.6));
  assert.ok(withTree.z<flight('golf',a,v,.6,false).z*.6,withTree.z);
});

test('a ball can stop on a drawn roof and a ground-like surface still rolls normally',()=>{
  const roof=(x,y,z,dx,dy,dz,max)=>{const t=(4-y)/dy;return dy<0 && t>=0 && t<max?{t,nx:0,ny:1,nz:0}:null;};
  const cup=PROJECTILES.soccer.radius;
  const s=flight('soccer',arena({solid:roof}),{vx:0,vy:-1,vz:.3},6);
  assert.equal(s.surface,'building');
  assert.ok(Math.abs(s.y-4-cup)<.004,s.y);
  const a=arena(),v={vx:0,vy:0,vz:2};
  a.env.ground=()=>({...ground(),y:4});
  assert.deepEqual(flight('soccer',a,v,4+cup),flight('soccer',a,v,4+cup,false));
});
