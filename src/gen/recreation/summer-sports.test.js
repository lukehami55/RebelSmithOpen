import test from 'node:test';
import assert from 'node:assert/strict';
import {areaOf,depthInside,makeFrame} from './geometry.js';
import {fitPools,lookAt} from './fit-pool.js';
import {readSwimming} from './read-swimming.js';
import {planPool} from './plan-pool.js';
import {planDiamond} from './plan-diamond.js';
import {trackWidth} from './read-diamond.js';
import {planField} from './plan-field.js';
import {sportPieces} from './pieces-sport.js';
import {assemble} from './assemble.js';
import {turfPad} from './grade.js';
import {yardLines,readFields} from './read-field.js';

const frame=makeFrame(0,0,1,0,16,8);
const pool={id:'water',outer:frame.rect(-16,-8,16,8),holes:[]};
function photo(pixel) {
  return {vectors:{nearBuildings:[],parking:[],roads:[]},imagery:{
    color(x,z,out=[]) {const c=pixel(x,z);out[0]=c[0];out[1]=c[1];out[2]=c[2];return out;},
    nir:(x,z)=>pixel(x,z)[3],ndvi:()=>0,
  }};
}
const deck=[185,180,165,170],blue=[35,72,90,56],deep=[25,50,73,42];
const water=photo((x,z)=>Math.abs(x)>16 || Math.abs(z)>8?deck:Math.abs(x-4)<6 && Math.abs(z)<3?deep:blue);

test('deep teal inside a mapped pool joins shallow water without swallowing the deck',()=>{
  const [group]=fitPools(water,[pool],{isPublic:()=>true});
  assert.equal(group.pools.length,1);
  assert.ok(group.pools[0].seen && group.pools[0].rect);
  assert.ok(Math.abs(areaOf({outer:group.pools[0].ring})-512)<5);
  const [privatePool]=fitPools(water,[pool],{isPublic:()=>false});
  assert.equal(privatePool.seen,false);
  const look=lookAt(photo(()=>blue),[-21,-11,21,11],()=>false,[pool]);
  assert.equal(look.pools.length,1);
  assert.ok(look.pools[0].area<=512);
  const split=lookAt(water,[-21,-11,21,11],x=>Math.abs(x)<2,[pool]);
  assert.equal(split.pools.length,2);
});

test('a dark well guides the guard, and a ladder has a clear exit past all the chairs',()=>{
  const swim=readSwimming(water,pool);
  assert.deepEqual(swim.well,[-2,-3,10,3]);
  assert.equal(readSwimming(photo((x,z)=>Math.abs(z)<.6?deep:blue),pool).well,null);
  const neighbour={outer:frame.rect(-10,10,10,16),holes:[]};
  const r=planPool({id:'test',ring:pool.outer,deck:{outer:frame.rect(-20,-16,20,16),holes:[]},isPublic:true,swim,neighbours:[neighbour]});
  const chair=r.pieces.find(p=>p.kind==='site.guardChair');
  assert.ok(chair && Math.abs(chair.x-4)<1);
  assert.ok(r.pieces.some(p=>p.kind==='site.lounger'));
  for (const p of r.pieces.filter(p=>/umbrella|lounger|guardChair/.test(p.kind))) {
    assert.ok(depthInside(p.x,p.z,neighbour)<-.9 && depthInside(p.x,p.z,pool)<-.9);
    for (const ladder of r.pieces.filter(q=>q.kind==='site.poolLadder' && q.z*p.z>0)) assert.ok(Math.abs(p.x-ladder.x)>1.4);
  }
});

test('five stray cross-lines cannot turn mapped soccer into a gridiron',()=>{
  const stripes=n=>photo(x=>{
    const distance=Math.abs((x-.43)/4.572),l=distance<n+.1 && Math.abs(distance-Math.round(distance))<.055?202:104;
    return [l-35,l,l-45,140];
  });
  const f=makeFrame(0,0,1,0,53,34);
  assert.equal(yardLines(stripes(10),f),true);
  assert.equal(yardLines(stripes(2),f),false);
  const [mixed]=readFields(stripes(10),{id:'mixed',sport:'soccer',outer:f.rect(-53,-34,53,34)});
  assert.equal(mixed.sport,'soccer');
  assert.equal(mixed.second,'football');
  const kit=planField(mixed);
  assert.equal(kit.pieces.filter(p=>p.kind==='sport.soccerGoal').length,2);
  assert.ok(!kit.pieces.some(p=>p.kind==='sport.footballGoal' || p.kind==='sport.bleacher'));
  assert.equal(readFields(stripes(2),{id:'park',sport:'soccer',outer:f.rect(-53,-34,53,34)})[0].sport,'soccer');
});

test('a continuous band of dry red soil inside a fence warrants a track, a shadow does not',()=>{
  const edge=Array.from({length:31},(_,i)=>[70,i-15]);
  const surface=(width,colour)=>({ndvi:x=>x<70-width?.39:.08,color:()=>colour});
  assert.equal(trackWidth(surface(4,[159,118,73]),[0,0],edge),4.5);
  assert.equal(trackWidth(surface(1,[159,118,73]),[0,0],edge),0);
  assert.equal(trackWidth(surface(4,[32,31,21]),[0,0],edge),0);
});

test('the backstop and wear stay tied to home plate across a tile seam',()=>{
  const input={home:[0,0],bx:1,bz:0,base:21.34,foul:2.5,grass:false,arc:24,sure:true};
  const pitch={id:9,sport:'softball',outer:frame.rect(-12,-52,80,52)};
  const r=planDiamond(input,pitch);
  assert.ok(depthInside(-5,0,r.clearance)>1);
  assert.deepEqual(r.fences[0].home,input.home);
  assert.ok(r.paint.filter(p=>p.worn && Math.abs(p.worn.x)<.5 && Math.abs(p.worn.z)>.8).length>=4);
  const height=()=>0;
  const half=(west,east)=>assemble([r],{bounds:[west,-100,east,100],height}).meshes
    .flatMap(m=>Array.from(m.position).filter((_,i)=>i%3===1));
  assert.ok(Math.max(...half(0,100))>6.3);
  assert.ok(!half(-100,0).some(y=>y>5.5));
});

test('tennis mesh reaches the tape at both posts and under the strap, soccer cloth hangs behind the frame',()=>{
  const geometry=sportPieces(g=>g,g=>g);
  const height=(piece,x)=>{
    const p=geometry['sport.'+piece].getAttribute('position');
    let top=-Infinity;
    for (let i=0;i<p.count;i++) if (Math.abs(p.getX(i)-x)<1e-4) top=Math.max(top,p.getY(i));
    return top;
  };
  for (const x of [-.5,0,.5]) {
    const y=height('netBand',x);
    assert.ok(Math.abs(y-(x?1.07:.914))<1e-4);
    assert.ok(Math.abs(y-height('net',x)-.035)<1e-4);
  }
  const p=geometry['sport.soccerNet'].getAttribute('position');
  assert.ok(Array.from({length:p.count},(_,i)=>i).some(i=>p.getX(i)===0 && p.getY(i)>2 && p.getY(i)<2.3 && p.getZ(i)<-1));
});

test('a covered pool keeps its outline when a tiny blue patch is the only wet area',()=>{
  const cover=photo((x,z)=>Math.abs(x-10)<2 && Math.abs(z)<2?[70,160,191,32]:deck);
  const [group]=fitPools(cover,[pool],{isPublic:()=>true});
  assert.equal(group.seen,false);
  assert.deepEqual(group.pools[0].ring,pool.outer);
});

test('paving beyond a fence is off limits for pool furniture',()=>{
  const f=makeFrame(-20,10,.8,.6,16,8);
  const deck={outer:f.rect(-20,-16,20,16),holes:[]};
  const r=planPool({id:'shared',ring:f.rect(-16,-8,16,8),isPublic:true,deck,barriers:[[f.at(-20,10.4),f.at(20,10.4)]]});
  const seats=r.pieces.filter(p=>/umbrella|lounger|guardChair/.test(p.kind));
  assert.ok(seats.length>2);
  assert.ok(seats.every(p=>f.local(p.x,p.z)[1]<9.4));
});

test('a marked artificial pitch uses the same plane on both sides of a tile seam',()=>{
  const f=makeFrame(110,30,.1,Math.sqrt(.99),53,34);
  const r=planField({id:1,sport:'soccer',turf:true,seen:true,frame:f});
  assert.equal(r.level,true);
  const pad=(n,slope)=>turfPad({bounds:[0,n,256,n+256],padded:[-64,n-64,320,n+320],
    rawHeight(x,z) {assert.ok(z>=n-64 && z<=n+320);return 6+x*.003+z*slope+Math.sin(x*.3)*.02;}
  },r.regions[0]);
  const north=pad(-256,.005);
  assert.equal(north.length,1);
  assert.deepEqual(pad(0,.005),north);
  assert.deepEqual(pad(0,.08),[]);
  const bank=rise=>turfPad({bounds:[0,0,256,256],padded:[-64,-64,320,320],
    rawHeight:(x,z)=>6+rise*Math.max(0,(Math.abs(f.local(x,z)[1])-27)/11)
  },r.regions[0]);
  assert.equal(bank(1.6).length,1);
  assert.deepEqual(bank(3),[]);
  assert.ok(!planField({id:2,sport:'soccer',turf:false,seen:true,frame:f}).level);
});
