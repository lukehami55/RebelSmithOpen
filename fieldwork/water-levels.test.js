import {test} from 'node:test';
import assert from 'node:assert/strict';
import {StandingWaterLevels,waterLevel} from './water-levels.js';
import {polygonsMeshes} from './mesh.js';
import {landmarkMesh} from './landmark-mesh.js';
import {makeMaterials} from './materials.js';
import {packMeshes,restoreMeshes} from './mesh-packet.js';
import {mappedShoreEdges,plannedWater} from './water-geometry.js';

function surface(bounds,y,missing=0) {
  return {bounds,side:2,heights:[y,y,y,y],missing};
}
function lake(kind='lake') {
  return {source:'Overture',id:'mapped-body',kind,box:[-12,0,12,12],
    outer:[[-12,0],[12,0],[12,12],[-12,12]],holes:[]};
}

test('adjacent water and deck meshes use the same standing-water height',()=>{
  const west=surface([-12,0,0,12],40);
  const east=surface([0,0,12,12],39.7);
  const p=lake(), q=lake(), ledger=new StandingWaterLevels(), materials=makeMaterials();
  const planA=ledger.plan([p],west), planB=ledger.plan([q],east);
  assert.deepEqual(planA.get(p),planB.get(q));
  assert.equal(planB.get(q).basis,'shared terrain estimate');
  const dock={profile:'deck',kind:'pier',type:2,id:'pier',source:'Overture',points:[[-9,5],[9,5]],
    box:[-9,5,9,5],width:2,surface:'wood'};
  function getSeam(x,mesh) {
    const vertices=mesh.geometry.getAttribute('position');
    const heights=[];
    for (let j=0;j<vertices.count;j++) if (Math.abs(vertices.getX(j)-x)<1e-5) heights.push(vertices.getY(j));
    assert.ok(heights.length>0,'The clipped geometry reaches the tile boundary');
    return Math.max(...heights);
  }
  const seam=[];
  for (const [water,terrain,plan] of [[p,west,planA],[q,east,planB]]) {
    const vectors={water:[water],parking:[],courts:[],landmarks:[dock]};
    const waterMesh=polygonsMeshes(vectors,terrain,materials,plan).at(-1);
    const dockMesh=landmarkMesh(vectors,terrain,materials.landmarks,plan).mesh;
    seam.push([getSeam(0,waterMesh),getSeam(0,dockMesh)]);
    waterMesh.geometry.dispose();dockMesh.geometry.dispose();
  }
  assert.deepEqual(seam[0],seam[1]);
  assert.ok(seam[0][1]>seam[0][0]);
});

test('rivers retain their local level and flat fallback does not acquire a floating lake',()=>{
  const a=surface([-12,0,0,12],40), b=surface([0,0,12,12],45);
  const ledger=new StandingWaterLevels(), river=lake('river');
  assert.notEqual(ledger.plan([river],a).get(river).level,ledger.plan([river],b).get(river).level);
  const p=lake();
  const measured=ledger.plan([p],a).get(p);
  const missing=ledger.plan([p],surface(b.bounds,0,4)).get(p);
  assert.equal(missing.basis,'flat fallback');
  assert.ok(missing.level<1);
  ledger.reset();
  assert.notEqual(ledger.plan([p],b).get(p).level,measured.level);
});

test('a standing body can use a tightly supported higher elevation band',()=>{
  const terrain=surface([-12,0,12,12],40);
  const mixed=(x,z)=>x<-3?40:40.4+z*.003;
  const reservoir=waterLevel(lake('reservoir'),terrain,mixed);
  const river=waterLevel(lake('river'),terrain,mixed);
  assert.ok(reservoir>40.70 && reservoir<40.78);
  assert.equal(river,40.32);
  assert.equal(waterLevel(lake(),terrain,x=>x<-3?40:42),40.32);
});

test('the shoreline treatment goes onto land around a mapped island',()=>{
  const island={...lake(),holes:[[[-3,3],[-3,9],[3,9],[3,3]]]};
  const terrain=surface([-12,0,12,12],40);
  const [shore,body]=polygonsMeshes({water:[island],parking:[],courts:[]},terrain,makeMaterials());
  const positions=shore.geometry.getAttribute('position');
  let onIsland=0;
  for (let i=0;i<positions.count;i++) {
    if (Math.abs(positions.getX(i))<3 && positions.getZ(i)>3 && positions.getZ(i)<9) onIsland++;
  }
  assert.ok(onIsland>0);
  shore.geometry.dispose();body.geometry.dispose();
});

test('a low shoreline meets the water plane and blends back to measured ground across a chunk join',()=>{
  const p=lake(), level=.32, plan=new Map([[p,{level}]]);
  function tile(bounds) {
    const [w,n,e,s]=bounds,side=5;
    return {bounds,side,missing:0,heights:Array.from({length:side*side},(_,i)=>{
      const x=w+(e-w)*(i%side)/(side-1),z=n+(s-n)*Math.floor(i/side)/(side-1);
      return z*.053+x*.012;
    })};
  }
  function seam(data) {
    const meshes=polygonsMeshes({water:[p],parking:[],courts:[]},data,{water:'water',land:'land'},plan);
    const bank=meshes.find(m=>m.material==='land');
    assert.ok(bank.userData.shoreBank.fittedMetres>5);
    const position=bank.geometry.getAttribute('position'), samples=new Map();
    for (let i=0;i<position.count;i++) {
      const [x,y,z]=[position.getX(i),position.getY(i),position.getZ(i)];
      if (Math.abs(x)<1e-5 && z<=1e-6 && z>=-2) samples.set((Math.abs(z)<1e-6?0:z).toFixed(4),y);
    }
    assert.ok(Math.abs(samples.get('0.0000')-(level+.012))<1e-6);
    assert.ok(Math.abs(samples.get('-1.6500')-(-1.65*.053+.036))<1e-6);
    return samples;
  }
  const a=seam(tile([-12,-6,0,6])),b=seam(tile([0,-6,12,6]));
  for (const key of ['0.0000','-0.3135','-0.8580','-1.6500']) assert.ok(Math.abs(a.get(key)-b.get(key))<1e-6);
});

test('a mapped raised walkway has space beside the water and missing DEM cannot lift a bank',()=>{
  const terrain=surface([-12,-6,12,6],0);
  const p=lake(), level=.32, plan=new Map([[p,{level}]]);
  const road={points:[[-20,-.30],[20,-.30]],width:.6};
  const materials={water:'water',land:'land'};
  const vectors={water:[p],parking:[],courts:[],roads:[road]};
  assert.ok(!polygonsMeshes(vectors,terrain,materials,plan).some(m=>m.material==='land'));
  const withoutRoad={...vectors,roads:[]};
  const [bank]=polygonsMeshes(withoutRoad,{...terrain,missing:1},materials,plan);
  assert.equal(bank.userData.shoreBank.fittedMetres,0);
  assert.ok(bank.userData.shoreBank.drapedMetres>20);
  const position=bank.geometry.getAttribute('position');
  assert.ok(Array.from({length:position.count},(_,i)=>position.getY(i)).every(y=>Math.abs(y-.036)<1e-7));
  assert.equal(polygonsMeshes(withoutRoad,{...terrain,missing:4},materials,plan).length,1);
});

test('water coverage is partitioned across overlapping bodies and retains openings for islands',()=>{
  const terrain=surface([0,0,28,20],0);
  const rect=(kind,w,n,e,s)=>({id:kind,kind,box:[w,n,e,s],holes:[],
    outer:[[w,n],[e,n],[e,s],[w,s]]});
  const ocean=rect('ocean',0,0,20,20);
  ocean.holes=[[[2,2],[5,2],[5,5],[2,5]]];
  const stream=rect('stream',12,4,28,16);
  const duplicate={...stream,id:'duplicate',box:[13,5,19,15],outer:[[13,5],[19,5],[19,15],[13,15]]};
  const features=[stream,duplicate,ocean];
  const plan=new Map([[ocean,{level:.32}],[stream,{level:.7}],[duplicate,{level:.95}]]);
  const bodies=plannedWater(features,terrain,plan);
  const edges=mappedShoreEdges(bodies,[-15,-15,43,35]);
  assert.ok(edges.some(({start,end})=>start[0]===2 && end[0]===2));
  assert.ok(edges.some(({start,end})=>start[0]===28 && end[0]===28));
  assert.ok(edges.every(({start,end})=>start[0]!==12 || end[0]!==12),'Internal estuary boundary');
  assert.ok(edges.every(({start,end})=>
    !(start[0]===20 && end[0]===20 && (start[1]+end[1])/2>4 && (start[1]+end[1])/2<16)));

  const materials={water:'water',land:'land'};
  const meshes=polygonsMeshes({water:features,parking:[],courts:[]},terrain,materials,plan);
  const {records,transfer}=packMeshes(meshes);
  const water=restoreMeshes(structuredClone(records,{transfer}),materials).find(mesh=>mesh.material==='water');
  assert.deepEqual(water.userData.waterPlanes.map(p=>p.level),[.32,.7]);
  const position=water.geometry.getAttribute('position');
  const cross=(x,z,a,b)=> (position.getX(b)-position.getX(a))*(z-position.getZ(a))-
    (position.getZ(b)-position.getZ(a))*(x-position.getX(a));
  const coverage=(x,z)=>{
    const levels=[];
    for (let i=0;i<position.count;i+=3) {
      if (cross(x,z,i,i+1)<0 && cross(x,z,i+1,i+2)<0 && cross(x,z,i+2,i)<0) {
        levels.push(Math.round(position.getY(i)*100)/100);
      }
    }
    return levels;
  };
  assert.deepEqual(coverage(3.32,3.13),[]);
  assert.deepEqual(coverage(16.043,8.177),[.32]);
  assert.deepEqual(coverage(22.22,9.75),[.7]);
  assert.deepEqual(coverage(22.22,18.75),[]);
  let area=0;
  for (let i=0;i<position.count;i+=3) {
    area-=cross(position.getX(i+2),position.getZ(i+2),i,i+1)*.5;
  }
  assert.ok(Math.abs(area-(400-9+96))<1e-5);
});
