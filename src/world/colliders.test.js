import test from 'node:test';
import assert from 'node:assert/strict';
import {World} from './world.js';
import {rng} from '../core/rng.js';

// A world of a few tiles of colliders as they stand: small and large, some reaching over the tile's edge (and spilt into the
// neighbour's grid), parked cars packed as on a deck. The tight lookup must find exactly what the usual one finds, and the
// lookup of cars the same cars.
const TILE=256;
function worldOf(seed) {
  const R=rng(seed),w=Object.create(World.prototype);
  Object.assign(w,{tiles:new Map(),spill:new Map()});
  for (let tx=0;tx<2;tx++) for (let tz=0;tz<2;tz++) {
    const colliders=[],x0=tx*TILE,z0=tz*TILE;
    for (let k=0;k<400;k++) {
      const big=R()<.1,cx=x0-20+R()*(TILE+40),cz=z0-20+R()*(TILE+40);
      if (R()<.3) colliders.push({type:'cylinder',kind:'pole',x:cx,z:cz,r:big?9:.2+R()*.5});
      else {const hw=big?5+R()*30:.8+R()*1.5,hd=big?5+R()*30:2+R()*1.5;colliders.push({type:'prism',kind:R()<.5?'car':'building',ring:[[cx-hw,cz-hd],[cx+hw,cz-hd],[cx+hw,cz+hd],[cx-hw,cz+hd]]});}
    }
    // A deck's worth of cars stacked in one place.
    for (let k=0;k<300;k++) {const cx=x0+100+(k%10)*2.6,cz=z0+60+Math.floor(k/10)%10*5.2;colliders.push({type:'prism',kind:'car',ring:[[cx-1,cz-2.3],[cx+1,cz-2.3],[cx+1,cz+2.3],[cx-1,cz+2.3]]});}
    const tile={key:`${tx},${tz}`,tx,tz,colliders,known:colliders.length,bounds:[x0,z0,x0+TILE,z0+TILE],over:[]};
    w.tiles.set(tile.key,tile);
  }
  // Some of each tile reaches into the neighbour: filed in its grid too, as spillOver does.
  for (const tile of w.tiles.values()) for (const c of tile.colliders) {
    // Its box, as the world's colliders carry it (world/clearance.js).
    const b=c.box=c.type==='cylinder'?[c.x-c.r,c.z-c.r,c.x+c.r,c.z+c.r]:[Math.min(...c.ring.map(p=>p[0])),Math.min(...c.ring.map(p=>p[1])),Math.max(...c.ring.map(p=>p[0])),Math.max(...c.ring.map(p=>p[1]))];
    for (let tz=Math.floor(b[1]/TILE);tz<=Math.floor(b[3]/TILE);tz++) for (let tx=Math.floor(b[0]/TILE);tx<=Math.floor(b[2]/TILE);tx++) {
      if (tx===tile.tx && tz===tile.tz) continue;
      const key=`${tx},${tz}`;
      if (!w.spill.has(key)) w.spill.set(key,new Set());
      w.spill.get(key).add(c);
    }
  }
  return {w,R};
}

for (const seed of [1,2,3]) test(`the tight and the cars' collider lookups find what the usual one finds (seed ${seed})`,()=>{
  const {w,R}=worldOf(seed);
  let found=0,carsFound=0;
  for (let q=0;q<4000;q++) {
    // Anywhere, on cell and tile edges, off the world, at the sizes callers ask.
    const edge=R()<.3,x=edge?Math.round(R()*32)*16+(R()-.5)*.2:-30+R()*(2*TILE+60),z=edge?Math.round(R()*32)*16+(R()-.5)*.2:-30+R()*(2*TILE+60);
    const r=[.1,.25,1,1,1.5,3,4.8,13][Math.floor(R()*8)];
    const a=w.colliders(x,z,r),b=w.colliders(x,z,r,true),c=w.colliders(x,z,r,'car');
    assert.equal(new Set(b).size,b.length,'no collider twice');
    assert.deepEqual(new Set(b),new Set(a),`at ${x},${z} r ${r}`);
    // Only cars asked for: the same cars (and where no tile is made, what the usual lookup finds there).
    const cars=l=>new Set(l.filter(q=>q.kind==='car'));
    assert.equal(new Set(c).size,c.length,'no car twice');
    assert.deepEqual(cars(c),cars(a),`cars at ${x},${z} r ${r}`);
    carsFound+=cars(c).size;
    found+=a.length;
  }
  assert.ok(found>4000 && carsFound>1000,'the queries found something');
});
