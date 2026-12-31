import test from 'node:test';
import assert from 'node:assert/strict';
import {Space} from '../../world/clearance.js';
import {generateProps,roadLookup} from './index.js';

function scene(landmarks=[],edges=[]) {
  const tile={bounds:[0,0,256,256],network:{edges},height:()=>0,surfaceAt:()=> 'sidewalk',
    controls:new Map(),vectors:{landmarks,stops:[],paths:[]},parking:{lamps:[]},region:{}};
  tile.space=new Space(tile);
  return tile;
}
const lamps=(tile)=>generateProps(tile).instances.filter(p=>p.kind.startsWith('lamp.'));
const xs=packet=>Array.from(packet.data).filter((_,i)=>i%12===0);
const road={id:'1',oneway:true,rank:5,density:1,cls:'primary',points:[[0,90],[256,90]],box:[0,90,256,90],
  a:{x:0,z:90},half:4,length:256,trimA:0,trimB:0,facts:{tags:{lit:'yes'}}};

test('measured lamps supply their own block, including along a tile seam',()=>{
  const tile=scene([{kind:'street_lamp',height:5.2,point:[24,95]}],[road]);
  tile.vectors.streetLamps=[[24,95],[258,95]];
  const [mapped,inferred]=lamps(tile);
  assert.equal(mapped.kind,'lamp.residential');
  assert.ok(Math.abs(mapped.data[5]*5.5-5.2)<1e-5);
  assert.equal(tile.space.claims.find(c=>c.id===mapped.kind).y1,5.2);
  assert.deepEqual(xs(inferred),[66,110,154,198]);
  assert.equal(lamps(scene([],[{...road,facts:{tags:{lit:'no'}}}])).length,0);
  const high=scene([{kind:'street_lamp',height:12.3,point:[44,95]},{kind:'floodlight',height:18.4,point:[68,111]}]);
  const light=lamps(high);
  assert.deepEqual(light.map(p=>p.kind),['lamp.highway','lamp.flood']);
  assert.deepEqual(high.space.claims.map(c=>c.y1),[12.3,18.4]);
});

test('mapped cardinal bearings and the closest available spot win, except facing a wall',()=>{
  const bench={kind:'bench',point:[75,55],orientation:90};
  const tile=scene([bench]);
  tile.surfaceAt=(x,z)=>x>=76?'building':'sidewalk';
  const [seat]=generateProps(tile).instances;
  assert.ok(Math.abs(seat.data[3]-3*Math.PI/2)<1e-5);
  const shifted=scene([{kind:'street_lamp',point:[20,20],orientation:270,height:9}]);
  shifted.surfaceAt=(x,z)=>z>20.28 || x>21.5?'ground':'road';
  const [lamp]=lamps(shifted);
  assert.ok(Math.hypot(lamp.data[0]-20,lamp.data[2]-20)<1.3);
  assert.ok(Math.abs(lamp.data[3]+Math.PI/2)<1e-5);
});

test('a fitted landing owns one sign and shelter independent of pins across the seam',()=>{
  const stop={kind:'bus_stop',x:253,z:16},shelter={kind:'bus_shelter',x:258,z:21};
  const pad={stops:[stop,shelter],shelter:{x:254,z:20,yaw:1},sign:{x:258,z:16}};
  const make=(bounds,pin,coverId)=>{
    const tile=scene([{kind:pin.kind,point:[pin.x,pin.z]}]);
    tile.bounds=bounds;tile.space=new Space(tile);
    tile.walkPlan={pads:[{...pad,coverId}]};
    return generateProps(tile).instances.map(p=>[p.kind,p.count]);
  };
  assert.deepEqual(make([0,0,256,256],stop),[['shelter',1]]);
  assert.deepEqual(make([256,0,512,256],shelter),[['sign.bus',1]]);
  assert.deepEqual(make([0,0,256,256],stop,'roof'),[]);
});

test('a mapped rack fits paired bicycles only where there is room for a clear walkway',()=>{
  const rack={kind:'bicycle_parking',point:[102,95],capacity:8};
  const count=tile=>generateProps(tile).instances.find(p=>p.kind==='bikerack').count;
  assert.equal(count(scene([rack],[road])),4);
  assert.equal(count(scene([{...rack,capacity:200}],[road])),6);
  const compact=scene([rack],[road]);
  compact.surfaceAt=(x,z)=>Math.abs(z-95)>1.45?'building':'sidewalk';
  assert.equal(count(compact),1);
  const crossing=scene([rack],[road]);
  crossing.vectors.paths=[{points:[[102,90],[102,100]]}];
  assert.equal(count(crossing),1);
});

test('road lookup agrees with a full scan near corners, parallel streets and the outer margin',()=>{
  const edges=Array.from({length:108},(_,i)=>{
    const x=(i%9)*31-3,z=Math.floor(i/9)*31-3;
    return {id:i,points:[[x,z],[x+22,z+4]],box:[x,z,x+22,z+4],service:i%11===0?'driveway':''};
  });
  const full=roadLookup(scene([],edges)),fast=roadLookup(scene(Array(250).fill({}),edges));
  for (let i=-21;i<281;i+=7) for (const d of [8,9,26,32]) {
    const z=(i*79)%270;
    assert.deepEqual(fast(i,z,d),full(i,z,d));
  }
});

test('a measured bollard stays at its pin and never duplicates a planned post or moves into traffic',()=>{
  const pin={kind:'bollard',point:[55,35],height:.8};
  const t=scene([pin]),result=generateProps(t);
  assert.equal(result.instances[0].kind,'lot.bollard');
  assert.equal(result.colliders[0].y1,.8);
  const busy=scene([pin]);
  busy.space.claim('lotFixture',{x:55,z:35,r:.1});
  assert.equal(generateProps(busy).instances.length,0);
  const road=scene([pin]);
  road.surfaceAt=(x,z)=>z<=35?'road':'sidewalk';
  assert.equal(generateProps(road).instances.length,0);
});

test('a mapped hydrant can stand on a broad walk with a clear route behind it',()=>{
  const pin={kind:'fire_hydrant',point:[84,95]};
  const count=w=>{
    const t=scene([pin],[road]);
    t.surfaceAt=(x,z)=>z<94?'road':z<94+w?'sidewalk':'building';
    return generateProps(t).instances.find(p=>p.kind==='hydrant')?.count ?? 0;
  };
  assert.equal(count(4),1);
  assert.equal(count(2),0);
});

test('a lamp of a side street near a border is drawn by one of the two tiles, on a post or on a pole',()=>{
  const nodes=new Map(),node=(x,z)=>{const k=`${x},${z}`;if (!nodes.has(k)) nodes.set(k,{key:k,x,z});return nodes.get(k);};
  const street=(id,name,a,b)=>({id,name,cls:'residential',rank:4,density:12,curbed:true,rural:false,oneway:false,half:4,trimA:5,trimB:5,points:[a,b],a:node(...a),b:node(...b),
    length:Math.hypot(b[0]-a[0],b[1]-a[1]),box:[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0],b[0]),Math.max(a[1],b[1])]});
  let posts=0,arms=0;
  for (const line of [false,true]) for (let x=228;x<=290;x+=2) {
    const edges=[street('a','Oak',[x-330,100],[x,100]),street('b','Oak',[x,100],[x+330,100]),street('c','Elm',[x,100],[x,300])];
    const drawn=[[0,0,256,256],[256,0,512,256]].flatMap(bounds=>{
      const tile=scene([],edges);
      tile.bounds=bounds;tile.space=new Space(tile);tile.origin={x:0,z:0};
      tile.surfaceAt=(u,v)=>Math.abs(v-100)<4 || v>100 && Math.abs(u-x)<4?'road':'ground';
      if (line) tile.lidar={wires:Array.from({length:70},(_,i)=>[x-330+i*9.5,93,9])};
      return generateProps(tile).instances.filter(p=>/^lamp\.residential$|^pole\.arm$/.test(p.kind)).flatMap(p=>Array.from({length:p.count},(_,i)=>[p.kind,p.data[i*12],p.data[i*12+2]]));
    });
    const corner=drawn.filter(q=>Math.hypot(q[1]-x,q[2]-100)<30);
    assert.equal(corner.length,1,`${line?'poles':'posts'}, corner at ${x}: ${JSON.stringify(corner)}`);
    corner[0][0]==='pole.arm'?arms++:posts++;
  }
  assert.ok(posts>25 && arms>25,`${posts} posts, ${arms} arms`);
});
