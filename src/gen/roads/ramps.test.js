import test from 'node:test';
import assert from 'node:assert/strict';
import {warningPads} from './ramps.js';
import {intersect,rectRegion,union} from '../ground/clip.js';
import {signedDistance} from '../ground/distance.js';
import {meshRegion,surfacePacket} from '../ground/mesh.js';
import {buildSurfaceIndex,sampleSurface} from '../../world/surface-index.js';

const bounds=[-8,-8,8,8],street=rectRegion([-8,-8,8,0]),sidewalk=rectRegion([-8,0,8,2]);
const ramp={x:0,z:0,dx:.6,dz:-.8};

function generate({ramps=[ramp],paths=[],walk=sidewalk,pavement=street,tile=bounds,crossings=[],areaBounds=bounds}={}) {
  const field={height:(x,z)=>.04*z*z+.02*x*z,normal:()=>{}};
  const slab=surfacePacket(meshRegion(intersect(walk,rectRegion(tile)),tile,2),'sidewalk',field);
  const curb=signedDistance(pavement,areaBounds,4,()=>0);
  const surface=(x,z)=>curb(x,z)<0?'road':'sidewalk';
  const pad=warningPads([slab],ramps,paths,tile,{pavement,walk},curb,surface,crossings);
  if (!pad) return null;
  const packets=[slab],ground={bounds:tile,packets,index:buildSurfaceIndex(packets,tile)};
  const {position:p,index:ix,uv}=pad;
  assert.equal(pad.material,'recSurface');
  let area=0;
  for (let i=0;i<ix.length;i+=3) {
    const a=ix[i]*3,b=ix[i+1]*3,c=ix[i+2]*3;
    const up=(p[b+2]-p[a+2])*(p[c]-p[a])-(p[b]-p[a])*(p[c+2]-p[a+2]);
    assert.ok(up>0);
    area+=up/2;
    const x=(p[a]+p[b]+p[c])/3,z=(p[a+2]+p[b+2]+p[c+2])/3,y=(p[a+1]+p[b+1]+p[c+1])/3;
    assert.ok(Math.abs(y-sampleSurface(ground,x,z).y-.006)<1e-5);
  }
  return {area,p,uv};
}

test('tactile paving observations apply to their own approach only',()=>{
  const q=(x,z,tactile_paving='no')=>({point:[x,z],tags:{tactile_paving}});
  const setup={ramps:[{x:0,z:0,dx:0,dz:-1}],paths:[{crosswalk:true,points:[[0,-6],[0,1]]}]};
  assert.equal(generate({...setup,crossings:[q(0,-4)]}),null);
  assert.ok(generate({...setup,crossings:[q(4,-4),q(0,4)]}));
  assert.ok(generate({...setup,crossings:[q(0,-4),q(0,-2,'yes')]}));
  assert.equal(generate({ramps:[],paths:[{...setup.paths[0],streetTags:{tactile_paving:'no'}}]}),null);
});

test('many curb ramps over a gridded sidewalk yield the same draping as individual panels',()=>{
  const tile=[0,-16,256,16],walk=rectRegion([0,0,256,12]),pavement=rectRegion([0,-16,256,0]);
  const ramps=Array.from({length:12},(_,i)=>({x:i*20+8,z:0,dx:0,dz:-1}));
  const run=ramps=>generate({tile,walk,pavement,ramps,areaBounds:tile});
  const all=run(ramps),singles=ramps.map(q=>run([q]));
  assert.deepEqual([...all.p],singles.flatMap(q=>[...q.p]));
  assert.deepEqual([...all.uv],singles.flatMap(q=>[...q.uv]));
});

test('a skew crossing gets a complete curb-parallel panel draped over the ramp, once',()=>{
  const paths=[{crosswalk:true,points:[[1,1],[1,-3]]}];
  const {area,p,uv}=generate({paths});
  assert.ok(Math.abs(area-1.83*.61)<1e-5);
  for (let i=0;i<p.length/3;i++) {
    assert.ok(Math.abs(p[i*3]-uv[i*2]-1.915)<1e-5);
    assert.ok(Math.abs(p[i*3+2]-uv[i*2+1]-.22)<1e-5);
  }
});

test('a narrow landing uses two modules and a missed landing gets no loose fragments',()=>{
  const {area}=generate({walk:rectRegion([-.75,0,.75,2])});
  assert.ok(Math.abs(area-1.22*.61)<1e-5);
  assert.equal(generate({walk:rectRegion([1,0,3,2])}),null);
});

test('a corner can shift a narrow panel within the ramp while keeping its full width',()=>{
  const {area,p}=generate({walk:rectRegion([-.4,0,1,2])});
  assert.ok(Math.abs(area-1.22*.61)<1e-5);
  for (let i=0;i<p.length;i+=3) assert.ok(p[i]>-.4 && p[i]<1);
});

test('a shallow refuge cannot take overlapping panels or a second offset copy from the map',()=>{
  const pavement=union(street,rectRegion([-8,1.25,8,8]));
  const ramps=[ramp,{x:0,z:1.25,dx:0,dz:1}];
  const paths=[{crosswalk:true,points:[[2.5,-4],[2.5,.5],[2.5,4]]}];
  const {area}=generate({pavement,walk:rectRegion([-8,0,8,1.25]),ramps,paths});
  assert.ok(Math.abs(area-1.83*.61)<1e-5);
});

test('mapped crossings put warnings on both banks of a refuge and skip bridges',()=>{
  const pavement=union(street,rectRegion([-8,2,8,8]));
  const path={crosswalk:true,points:[[0,-4],[0,1],[0,4]]};
  const {area}=generate({pavement,ramps:[],paths:[path]});
  assert.ok(Math.abs(area-2*1.83*.61)<1e-5);
  assert.equal(generate({pavement,ramps:[],paths:[{...path,bridge:true}]}),null);
});

test('the panel is cut at tile boundaries without restarting the dome rows',()=>{
  const a=generate({tile:[-8,-8,0,8]}),b=generate({tile:[0,-8,8,8]});
  assert.ok(Math.abs(a.area+b.area-1.83*.61)<1e-5);
  for (const {p,uv} of [a,b]) {
    const seam=Array.from(p).flatMap((x,i)=>i%3===0 && Math.abs(x)<1e-5?[uv[i/3*2]]:[]);
    assert.ok(seam.length && seam.every(u=>Math.abs(u+1.915)<1e-5));
  }
});
