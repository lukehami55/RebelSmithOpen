import test from 'node:test';
import assert from 'node:assert/strict';
import {areaOf,boxesOverlap,insideShape,makeFrame,meet,ringArea} from '../recreation/geometry.js';
import {blockerIndex,readHouses,readLots,readYard} from './read.js';
import {CUSTOM,planFences} from './fences.js';
import {lotLines} from './lots.js';
import {planYard,poolFrom,POOL_SHAPES} from './plan.js';
import {generateYards,yardPads,yardPlan,yardRegions} from './index.js';
import {rng} from '../../core/rng.js';

const box=(id,x0,z0,x1,z1)=>({id,outer:[[x0,z0],[x1,z0],[x1,z1],[x0,z1]],holes:[],box:[x0,z0,x1,z1],area:(x1-x0)*(z1-z0),minHeight:0});
const street=z=>({cls:'residential',points:[[-200,z],[200,z]],box:[-200,z,200,z],width:8});
// Two rows of houses, back to back, between two streets.
function block({biome='texas',arid=false}={}) {
  const houses=[];
  for (let k=0;k<6;k++) {houses.push(box(`n${k}`,-66+k*22,-30,-54+k*22,-18),box(`s${k}`,-66+k*22,14,-54+k*22,26));}
  return {key:'0,0',bounds:[-128,-128,128,128],padded:[-192,-192,192,192],region:{biome,arid,warm:true,lat:33,lon:-97},imagery:null,rawHeight:()=>5,height:()=>5,
    vectors:{nearBuildings:houses,buildings:houses,roads:[street(-48),street(44)],paths:[],rails:[],water:[],pitches:[],parking:[],playgrounds:[],golf:[],pools:[],land:[],landmarks:[]}};
}

test('houses face their street and stop at half the gap to a neighbour',()=>{
  const tile=block(),houses=readLots(readHouses(tile),blockerIndex(tile));
  assert.equal(houses.length,12);
  for (const h of houses) {
    const north=h.id.startsWith('n');
    assert.ok(h.frame.uz*(north?-1:1)>.99,`${h.id} faces ${h.frame.uz}`);
    for (const s of Object.values(h.sides)) if (s.kind==='house') assert.ok(Math.abs(s.reach-5)<.8);
    assert.ok(Math.abs(h.rear-16)<1.2,`${h.id} rear ${h.rear}`);
  }
});

test('neighbours share their corner and their side line',()=>{
  const tile=block(),houses=readLots(readHouses(tile),blockerIndex(tile)),{corners,sides}=lotLines(houses),a=houses.find(h=>h.id==='n1'),b=houses.find(h=>h.id==='n2');
  const shared=Object.values(a.sides).map(s=>s.key).filter(k=>Object.values(b.sides).some(s=>s.key===k));
  assert.equal(shared.length,1);
  assert.ok(corners.get(shared[0]));
  assert.equal(sides.get(shared[0]).houses.length,2);
});

test('fences follow regional custom, never double up and never cross a house',()=>{
  for (const biome of Object.keys(CUSTOM)) {
    const tile=block({biome}),blocked=blockerIndex(tile),houses=readLots(readHouses(tile),blocked),runs=planFences(houses,tile.region,{skip:(x,z)=>{const e=blocked(x,z);return Boolean(e && e.kind!=='path');}});
    const spans=runs.flatMap(r=>r.spans);
    for (const s of spans) {
      const x=(s.a[0]+s.b[0])/2,z=(s.a[1]+s.b[1])/2;
      assert.ok(!tile.vectors.nearBuildings.some(h=>insideShape(x,z,h)),biome);
      assert.ok(Math.abs(z+48)>4 && Math.abs(z-44)>4,'clear of streets');
    }
    spans.forEach((p,i)=>spans.forEach((q,k)=>{
      if (k<=i) return;
      const l=Math.hypot(p.b[0]-p.a[0],p.b[1]-p.a[1]),m=Math.hypot(q.b[0]-q.a[0],q.b[1]-q.a[1]),c=Math.abs(((p.b[0]-p.a[0])*(q.b[0]-q.a[0])+(p.b[1]-p.a[1])*(q.b[1]-q.a[1]))/l/m);
      if (c>.97) assert.ok(Math.hypot((p.a[0]+p.b[0]-q.a[0]-q.b[0])/2,(p.a[1]+p.b[1]-q.a[1]-q.b[1])/2)>.6,`${biome} doubled panel`);
    }));
  }
  const share=b=>{const t=block({biome:b}),h=readLots(readHouses(t),blockerIndex(t));planFences(h,t.region,{skip:()=>false});return h.filter(q=>q.fenced).length/h.length;};
  assert.ok(share('desert')>.8);
  assert.ok(share('alaska')<share('desert'));
});

test('homes that back on a through street stand behind one wall, of masonry where that is the custom',()=>{
  const plan=(biome,cls,year)=>{
    const tile=block({biome});
    tile.vectors.nearBuildings=tile.vectors.buildings=tile.vectors.nearBuildings.filter(b=>b.id[0]==='n');
    tile.vectors.roads=[street(-48),{...street(6),cls,name:'Long Road'}];
    const houses=readLots(readHouses(tile),blockerIndex(tile)),runs=planFences(houses,tile.region,{skip:()=>false,year:()=>year});
    return {houses,back:runs.filter(r=>r.spans.every(s=>Math.abs(s.a[1]-s.b[1])<.2 && s.a[1]>-10))};
  };
  for (const [biome,tones] of [['texas',/brick/],['california',/block|stucco/]]) {
    const {houses,back}=plan(biome,'secondary',1990);
    assert.ok(back.length && back.every(r=>r.style==='block' && tones.test(r.colour)),biome);
    assert.equal(new Set(back.map(r=>r.colour)).size,1,'one street, one wall');
    const long=back.flatMap(r=>r.spans).reduce((n,s)=>n+Math.hypot(s.b[0]-s.a[0],s.b[1]-s.a[1]),0);
    assert.ok(long>houses.length*18,`${biome} has no gap for an open yard: ${long}`);
  }
  // With an alley between, the yards keep their own fences on it and the wall stands beyond, level with the street.
  const alley=block();
  alley.vectors.nearBuildings=alley.vectors.buildings=alley.vectors.nearBuildings.filter(b=>b.id[0]==='n');
  alley.vectors.roads=[street(-48),{...street(-6),cls:'service',width:4},{...street(10),cls:'primary',width:14,name:'Long Road'}];
  const homes=readLots(readHouses(alley),blockerIndex(alley)),walls=planFences(homes,alley.region,{skip:()=>false,year:()=>1990}).filter(r=>r.style==='block').flatMap(r=>r.spans);
  assert.ok(homes.every(h=>h.past));
  assert.ok(walls.length && walls.every(s=>Math.abs(s.a[1]+.2)<.01 && Math.abs(s.b[1]+.2)<.01),JSON.stringify(walls[0]));
  for (const args of [['plains','secondary',1990],['texas','residential',1990],['texas','secondary',1940]]) assert.ok(plan(...args).back.every(r=>r.style!=='block'),args.join());
});

test('pool outlines match the blob they came from',()=>{
  for (const [name,points] of Object.entries(POOL_SHAPES)) {
    assert.ok(Math.abs(ringArea(points))>2,name);
    for (const [u,v] of points) assert.ok(Math.abs(u)<=1.02 && Math.abs(v)<=1.02,name);
  }
  for (let k=0;k<40;k++) {
    const blob={x:3,z:-4,ux:Math.cos(k),uz:Math.sin(k),long:9,short:4.5,fill:.6+k*.008,area:28,l:140},p=poolFrom(blob,{biome:'florida'},rng(k)),f=makeFrame(3,-4,blob.ux,blob.uz);
    assert.equal(p.type,'ground');
    for (const [x,z] of p.ring) {const [u,v]=f.local(x,z);assert.ok(Math.abs(u)<4.8 && Math.abs(v)<2.6);}
  }
  assert.equal(poolFrom({x:0,z:0,ux:1,uz:0,long:5.5,short:5.2,fill:.78,area:22,l:140},{biome:'midwest'},rng(1)).type,'round');
});

test('yard pieces stay in the yard, off the house and off each other',()=>{
  for (const attached of [false,true]) for (const biome of ['midwest','desert','florida']) {
    const tile=block({biome}),blocked=blockerIndex(tile),houses=readLots(readHouses(tile),blocked);
    for (const h of houses) {
      const avoid=tile.vectors.nearBuildings.map(b=>({outer:b.outer,holes:[]})),r=planYard(h,readYard(tile,h),[],{region:tile.region,blocked,avoid,attached});
      for (const p of r.pieces) assert.ok(!avoid.some(b=>insideShape(p.x,p.z,b)),p.kind);
      const solid=r.pieces.filter(p=>/shed|trampoline$|playset|gardenBed/.test(p.kind)).map(p=>({x:p.x,z:p.z,ux:Math.cos(p.yaw),uz:-Math.sin(p.yaw),hu:(p.box?.[0] ?? 2),hv:(p.box?.[1] ?? 2)}));
      solid.forEach((a,i)=>solid.forEach((b,k)=>{if (k>i) assert.ok(!boxesOverlap(a,b),'apart');}));
      for (const g of r.regions) for (const b of avoid) assert.ok(meet(g,b).reduce((s,q)=>s+areaOf(q),0)<.1);
      if (attached) assert.ok(!r.decks.length && !r.pieces.some(p=>p.kind==='yard.acUnit'));
    }
  }
});

test('a whole tile is restrained, deterministic and a partition',()=>{
  const a=block(),out=generateYards(a),count=out.instances.reduce((n,p)=>n+p.count,0);
  assert.ok(count<700 && count>0,`${count}`);
  const b=generateYards(block());
  assert.deepEqual(out.instances.map(p=>[p.kind,...p.data]),b.instances.map(p=>[p.kind,...p.data]));
  const regions=yardRegions(a);
  regions.forEach((p,i)=>regions.forEach((q,k)=>{if (k>i) assert.ok(meet(p,q).reduce((s,g)=>s+areaOf(g),0)<.05);}));
  assert.ok(yardPlan(a).summary.houses===12);
  assert.deepEqual(yardPads(a),[]);
});

test('drive furniture stays on its own verge opposite the walk and the hoop collides at its pole',()=>{
  const tile=block(),blocked=blockerIndex(tile),houses=readLots(readHouses(tile),blocked);
  let carts=0,hoops=0;
  for (const h of houses) {
    const f=h.frame,obs=readYard(tile,h),anchor=v=>{
      const [x,z]=f.at(f.hu,v);
      return {x,z,dirX:f.ux,dirZ:f.uz};
    };
    for (const side of [-1,1]) for (let seed=1;seed<=12;seed++) {
      const home={...h,seed:h.seed+seed,garage:{...anchor(side*2.6),width:4.9},door:anchor(-side*2)};
      const r=planYard(home,obs,[],{region:tile.region,blocked,avoid:[],attached:true});
      for (const p of r.pieces.filter(q=>q.kind==='yard.cart' || q.kind==='yard.driveHoop')) {
        const [,v]=f.local(p.x,p.z);
        assert.ok(v*side>2.6+2.45+.5 && v*side<f.hv+h.sides[side].reach-.5);
        if (p.kind==='yard.cart') {carts++;assert.deepEqual(p.box,[.32,.41]);}
        else {
          hoops++;
          const x=p.x-.45*Math.sin(p.yaw),z=p.z-.45*Math.cos(p.yaw);
          assert.ok(insideShape(x,z,{outer:p.colliderRing,holes:[]}));
          assert.ok(!insideShape(p.x,p.z,{outer:p.colliderRing,holes:[]}));
        }
      }
    }
  }
  assert.ok(carts>0 && hoops>0,`${carts} carts, ${hoops} hoops`);
});
