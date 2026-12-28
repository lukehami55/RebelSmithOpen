import test from 'node:test';
import assert from 'node:assert/strict';
import {EdgeMap,EDGE_PARS} from './edge-map.js';

const SIZE=264,TILE=256;
/** A tile whose edge number is `say(k)` in cell k, and other numbers everywhere else. */
function tile(tx,tz,say) {
  const n=SIZE*SIZE,data=new Uint8Array(n*4*4).fill(7);
  for (let k=0;k<n;k++) data[(2*n+k)*4+2]=typeof say==='function'?say(k):say;
  return {key:`${tx},${tz}`,bounds:[tx*TILE-4,tz*TILE-4,(tx+1)*TILE+4,(tz+1)*TILE+4],cover:{image:{data}}};
}
/** What the shader reads at a place (edgeAt), from the middle of the nearest cell. */
function read(map,x,z) {
  const tx=Math.floor(x/TILE),tz=Math.floor(z/TILE),layer=(tx&3)+(tz&3)*4;
  return map.texture.image.data[layer*SIZE*SIZE+Math.floor(z-tz*TILE+4)*SIZE+Math.floor(x-tx*TILE+4)];
}

test('each place finds the edge of its own tile, west and north of the origin too',()=>{
  const map=new EdgeMap();
  for (let z=-1;z<=1;z++) for (let x=-1;x<=1;x++) map.add(tile(x,z,k=>(k+x*31+z*57)&255));
  for (let k=0;k<9;k++) map.follow(20,30);
  for (const [x,z] of [[3.5,4.5],[-3.5,4.5],[-255.5,-255.5],[255.5,100.5],[300.5,-20.5]]) {
    const tx=Math.floor(x/TILE),tz=Math.floor(z/TILE),cell=Math.floor(z-tz*TILE+4)*SIZE+Math.floor(x-tx*TILE+4);
    assert.equal(read(map,x,z),(cell+tx*31+tz*57)&255,`${x},${z}`);
  }
});

test('nothing within reach is ever read from a tile that stood in the layer before, at any speed or after a jump',()=>{
  const map=new EdgeMap(),said=(x,z)=>1+((x*7+z*13)%200+200)%200,there=new Map();
  const ask=(x,z)=>{for (let a=0;a<6.3;a+=.2) for (const r of [0,40,159]) {const px=x+r*Math.cos(a),pz=z+r*Math.sin(a),tx=Math.floor(px/TILE),tz=Math.floor(pz/TILE);assert.equal(read(map,px,pz),there.has(`${tx},${tz}`)?said(tx,tz):0,`${px},${pz} from ${x},${z}`);}};
  const stand=(x,z)=>{ // the tiles about it come, some never do, and those left behind go
    const tx=Math.floor(x/TILE),tz=Math.floor(z/TILE);
    for (const [key,s] of there) {const [i,j]=key.split(',').map(Number);if (Math.max(Math.abs(i-tx),Math.abs(j-tz))>2) {map.drop(s);there.delete(key);}}
    for (let j=tz-2;j<=tz+2;j++) for (let i=tx-2;i<=tx+2;i++) if (!there.has(`${i},${j}`) && (i*5+j*3)%7) {const s=tile(i,j,said(i,j));there.set(s.key,s);map.add(s);}
  };
  for (const speed of [4,31,400]) for (let k=0;k<12;k++) {const x=-500+k*speed,z=300-k*speed*.6;stand(x,z);map.follow(x,z);ask(x,z);}
  stand(9000,-7000);map.follow(9000,-7000);ask(9000,-7000);
});

test('a better tile in the place of one is read from the next picture on, and one that went leaves no edge behind',()=>{
  const map=new EdgeMap(),old=tile(0,0,90),better=tile(0,0,30);
  map.add(old);map.follow(10,10);assert.equal(read(map,10,10),90);
  map.add(better);map.drop(old);map.follow(10,10);assert.equal(read(map,10,10),30);
  map.drop(better);map.follow(10,10);assert.equal(read(map,10,10),0);
});

test('at rest nothing is sent; what is still far off comes one layer a picture',()=>{
  const map=new EdgeMap();
  for (let z=-1;z<=2;z++) for (let x=-1;x<=2;x++) map.add(tile(x,z,50));
  map.follow(20,20);
  const first=map.sent;assert.equal(first,5); // four about the corner, and one ahead
  map.follow(20,20);assert.equal(map.sent,first+1);
  for (let k=0;k<20;k++) map.follow(20,20);
  assert.equal(map.sent,9);
  map.texture.clearLayerUpdates();map.follow(21,20);assert.equal(map.texture.layerUpdates.size,0);
});

test('a far patch is not taken for a tile',()=>{
  const map=new EdgeMap(),patch=tile(0,0,90);patch.bounds=[-4,-4,1028,1028];
  map.add(patch);map.follow(0,0);
  assert.equal(map.sent,0);
  assert.match(EDGE_PARS,/textureGrad/);
});
