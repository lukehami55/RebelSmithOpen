import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGroundCover,grassStations,understoryStations} from './ground-cover.js';
import {surfaceHeight} from './geography.js';
import {parkingIslandLift} from './mesh.js';

const bounds=[0,0,16,16], terrain={bounds,side:2,heights:[100,104,102,106]};
const square=(w,n,e,s)=>({box:[w,n,e,s],outer:[[w,n],[e,n],[e,s],[w,s]],holes:[]});
const park={...square(...bounds),kind:'park'};
const road={id:5,width:2,box:[0,4,16,4],stations:[[0,4],[16,4]]};
const vectors={land:[park],roads:[road],parking:[square(10,10,16,16)]};

test('ground cover follows the terrain and clears widened pavement, parking, and interpreted soil',()=>{
  const aerial={roads:[{id:5,records:[[1,2.8,2.2]]}],surfaces:[{polygons:[square(0,10,7,16)]}]};
  const stations=grassStations(vectors,terrain,bounds,aerial);
  assert.ok(stations.length>20);
  assert.deepEqual(stations,grassStations(vectors,terrain,bounds,aerial));
  assert.ok(stations.every(({x,z,y})=>
    (z<4-1.55-1.8*x/16 || z>4+1.55+1.2*x/16) && !(x>=10 && z>=10) && !(x<7 && z>=10) &&
    y===surfaceHeight(terrain,x,z)));
  assert.ok(stations.some(({x,z})=>x<4 && z>6 && z<6.5));
  assert.deepEqual(grassStations({},terrain,bounds),[]);
});

test('near-ground grass installs one patch and releases it when the player travels away',()=>{
  const cover=createGroundCover();
  const tile={complete:true,terrain,data:{vectors}};
  const lookup=(x,z)=>x>=0 && x<16 && z>=0 && z<16 ? tile : null;
  cover.update(8,8,1.72,1,lookup,false);
  assert.equal(cover.group.children.length,1);
  assert.ok(cover.group.children[0].count>20);
  cover.update(8,8,50,100,lookup,false);
  assert.ok(cover.group.children.every(mesh=>mesh.userData.groundCover==='aerialGrass'));
  cover.update(80,8,1.72,200,lookup,false);
  assert.equal(cover.group.children.length,0);
});

test('spread leaf roots stay on grade while blades grow upright',()=>{
  const cover=createGroundCover();
  const tile={complete:true,terrain,data:{vectors}};
  cover.update(8,8,1.72,0,()=>tile,false);
  const mesh=cover.group.children[0];
  const center=mesh.instanceMatrix.array;
  const root=mesh.geometry.getAttribute('coverRoot');
  const positions=mesh.geometry.getAttribute('position');
  const blade=mesh.geometry.getAttribute('coverBlade');
  assert.equal(blade.count,positions.count);
  assert.ok(blade.array.includes(.5) && blade.array.includes(1));
  assert.ok(Math.hypot(positions.getX(1)-(positions.getX(0)+positions.getX(2))*.5,
    positions.getZ(1)-(positions.getZ(0)+positions.getZ(2))*.5)>.0001,
    'the centre rib stands off the flat leaf plane');
  const roots=new Set();
  for (let i=0;i<root.count;i++) {
    const x=root.getX(i),z=root.getY(i);
    const xWorld=center[0]*x+center[8]*z+center[12];
    const zWorld=center[2]*x+center[10]*z+center[14];
    const yWorld=center[1]*x+center[9]*z+center[13]-.012*center[5];
    assert.ok(Math.abs(surfaceHeight(terrain,xWorld,zWorld)-yWorld)<.012);
    roots.add(`${x},${z}`);
  }
  assert.equal(roots.size,15);
  assert.ok(Math.abs(center[1])+Math.abs(center[9])>0);
  assert.equal(center[4],0);
  assert.equal(center[6],0);
});

test('grass keeps inferred court aprons clear even when the park is mapped as lawn',()=>{
  const pad=square(4,4,12,12);
  const stations=grassStations({land:[park]},terrain,bounds,{courtAprons:[{outer:pad.outer,holes:[]}]});
  assert.ok(stations.length>30);
  assert.ok(stations.every(({x,z})=>x<4 || x>=12 || z<4 || z>=12));
});

test('mid-range grass follows supported terrain and keeps road and junction pavement clear',()=>{
  const bounds=[-64,-64,64,64],terrain={bounds,side:2,heights:[22,31,27,36]};
  const cover=createGroundCover();
  const vectors={land:[{...square(...bounds),kind:'park'}],
    roads:[{...road,box:[-50,4,50,4],stations:[[-50,4],[50,4]]}]};
  const tile={complete:true,terrain,data:{vectors},junctionFootprints:[square(3,6,14,10)]};
  for (let i=0;i<50;i++) cover.update(0,0,1.72,100*i,()=>tile,false);
  const mid=()=>cover.group.children.filter(mesh=>mesh.userData.groundCover==='midGrass');
  assert.ok(mid().length>3);
  const plants=mid().flatMap(({instanceMatrix:{array},count})=>Array.from({length:count},(_,i)=>[
    array[i*16+12],array[i*16+13],array[i*16+14],
  ]));
  assert.ok(plants.some(([x,,z])=>Math.hypot(x,z)>24 && Math.hypot(x,z)<31));
  assert.ok(plants.every(([x,y,z])=>Math.abs(y-surfaceHeight(terrain,x,z)-.014)<.00001 &&
    Math.abs(z-4)>=1.55 && !(x>=3 && x<14 && z>=6 && z<10)));
  cover.update(0,0,12,5300,()=>tile,false);
  assert.ok(mid().length>0,'middle-range grass persists above low flight height');
  cover.update(0,0,31,5400,()=>tile,false);
  assert.equal(mid().length,0);
  cover.update(0,0,165,5500,()=>tile,false);
  assert.equal(cover.group.children.length,0);
});

test('drone-height grass builds measured-terrain clumps at 84.6 m and leaves paved land clear',()=>{
  const bounds=[-64,-64,64,64],terrain={bounds,side:2,heights:[80,88,83,91]};
  const vectors={land:[{...square(...bounds),kind:'park'}],parking:[square(0,2,26,31)],
    roads:[{...road,box:[-63,4,63,4],stations:[[-63,4],[63,4]]}]};
  const tile={complete:true,terrain,data:{vectors}}, cover=createGroundCover();
  for (let i=0;i<19;i++) cover.update(0,0,84.6,i*100,()=>tile,false);
  const meshes=cover.group.children;
  assert.ok(meshes.length>3 && meshes.every(mesh=>mesh.userData.groundCover==='aerialGrass'));
  let count=0;
  for (const mesh of meshes) for (let j=0;j<mesh.count;j++) {
    const [x,y,z]=mesh.instanceMatrix.array.subarray(j*16+12,j*16+15);
    assert.ok(Math.abs(y-surfaceHeight(terrain,x,z)-.014)<1e-5);
    assert.ok(!(x>=0 && x<26 && z>=2 && z<31));
    assert.ok(x<-63 || x>63 || Math.abs(z-4)>1.8);
    count++;
  }
  assert.ok(count>1000);
});

test('accepted island turf grows above pavement and clear of its inferred edge',()=>{
  const scene={parking:[square(...bounds)]};
  const aerial={parkingIslands:[{...square(3,5,7,11),finish:'turf'},{...square(9,5,14,11),finish:'dry'}]};
  const plants=grassStations(scene,terrain,bounds,aerial);
  assert.ok(plants.length>12);
  assert.ok(plants.every(({x,z,y})=>x>=3.27 && x<6.73 && z>=5.27 && z<10.73 &&
    y===surfaceHeight(terrain,x,z)+parkingIslandLift));
  assert.deepEqual(grassStations(scene,terrain,bounds),[]);
});

test('grass grows on eligible residential verges without covering pavement or the parking floor',()=>{
  const lots=square(9,6,16,12);
  const local={roads:[{...road,paved:true,kind:'residential'}],parking:[lots]};
  const stations=grassStations(local,terrain,bounds);
  assert.ok(stations.length>15);
  assert.ok(stations.every(({x,z})=>Math.abs(z-4)>1.55 && Math.abs(z-4)<3.65 &&
    !(x>=9 && z>=6 && z<=12)));
});

test('understory grows in patches within mapped cover, avoiding paths, turf and water',()=>{
  const terrain={bounds,side:3,heights:[100,100.4,100.7,100,100.2,100.4,99.9,100.2,100.6]};
  const scene={woods:[square(...bounds)],water:[square(6,9,10,14)],
    courts:[{...square(0,0,6,6),sport:'soccer',surface:'grass'}],
    parking:[square(11,11,16,16)],roads:[road]};
  const planted=understoryStations(scene,terrain,bounds);
  assert.ok(planted.length>9);
  assert.ok(planted.every(({x,z,y,basis})=>basis==='mapped vegetation' &&
    (z<4-1.99 || z>4+1.99) && !(x<6.44 && z<6.44) &&
    !(x>=5.56 && x<10.44 && z>=8.56 && z<14.44) && !(x>=10.56 && z>=10.56) &&
    Math.abs(y-surfaceHeight(terrain,x,z))<1e-9));
  const left=understoryStations(scene,terrain,[0,0,8,16]);
  const right=understoryStations(scene,terrain,[8,0,16,16]);
  assert.deepEqual([...left,...right].map(p=>p.seed).sort(),planted.map(p=>p.seed).sort());
});

test('aerial context needs a crown group and does not populate confirmed open turf',()=>{
  const terrain={bounds,side:2,heights:[100,100,100,100]};
  const crowns=[[6,6,3,9,.84],[9,6,3,8,.78],[8,9,3,10,.80]];
  assert.deepEqual(understoryStations({},terrain,bounds,{canopies:crowns.slice(0,1)}),[]);
  const plants=understoryStations({},terrain,bounds,{canopies:crowns});
  assert.ok(plants.length);
  assert.ok(plants.every(p=>p.basis==='NAIP canopy context'));
  const clearTurf={west:0,north:0,columns:2,rows:2,step:8,mask:new Uint8Array([15])};
  assert.deepEqual(understoryStations({},terrain,bounds,{canopies:crowns,clearTurf}),[]);
  const cover=createGroundCover();
  const tile={complete:true,terrain,aerialApplied:true,inference:{canopies:crowns},data:{vectors:{}}};
  cover.update(8,8,1.72,100,()=>tile,true);
  assert.ok(cover.group.children.some(mesh=>mesh.userData.groundCover==='understory'));
  cover.reset();
  assert.equal(cover.group.children.length,0);
});
