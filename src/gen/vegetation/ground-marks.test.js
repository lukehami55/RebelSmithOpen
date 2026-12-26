import test from 'node:test';
import assert from 'node:assert/strict';
import {markGround,marksAt,ringDistance,ringOf,RING} from './ground-marks.js';
import {fuseCrowns,registration,support} from './fuse.js';
import {ceiling} from './plan-trees.js';
import {treeId} from './index.js';
import {treePlace} from './felling.js';
import {buildSite,ROOF,RAIL} from './site.js';
import {makeGrid} from './raster.js';
import {Near} from './near.js';

const SIZE=264,BOUNDS=[-4,-4,260,260];
const cover=()=>{const data=new Uint8Array(SIZE*SIZE*12);for (let i=0;i<SIZE*SIZE;i++) {data[i*4]=255;data[SIZE*SIZE*8+i*4+2]=255;}return {data,size:SIZE,bounds:BOUNDS};};

test('a trunk is found exactly where it stands, whichever texel asks',()=>{
  const tile={cover:cover(),clearance:()=>5,bounds:[0,0,256,256]},trees=[{x:40.37,z:71.81}],rings=[{kind:'mulch',r:.95}];
  markGround(tile,{trees,rings});
  assert.equal(tile.cover.data.length,SIZE*SIZE*16);
  for (const [dx,dz] of [[0,0],[.6,0],[-.9,.4],[0,-1.2]]) {
    const {trunk}=marksAt(tile.cover,40.37+dx,71.81+dz);
    assert.ok(trunk);
    assert.ok(Math.abs(trunk.d-Math.hypot(dx,dz))<.06,`${trunk.d}`);
    assert.equal(trunk.kind,RING.mulch);
    assert.ok(Math.abs(trunk.r-.95)<.03);
  }
  assert.equal(marksAt(tile.cover,60,60).trunk,null);
});

test('every ring kind survives its packing',()=>{
  for (const kind of Object.keys(RING)) for (const r of [.2,.8,1.6,2.5]) {
    const tile={cover:cover(),clearance:()=>5};
    markGround(tile,{trees:[{x:100,z:100}],rings:[{kind,r}]});
    const {trunk}=marksAt(tile.cover,100.2,100);
    assert.equal(trunk.kind,RING[kind]);
    assert.ok(Math.abs(trunk.r-r)<.04,`${kind} ${r} ${trunk.r}`);
  }
});

test('a bed keeps a straight edge at any angle, and paving its distance',()=>{
  // The middle of a narrow bed is blunted by the 1 m grid; its edge, which is what shows, is not.
  const tile={cover:cover(),clearance:x=>Math.max(0,x-30)};
  markGround(tile,{trees:[],rings:[],beds:[{ax:50,az:50,bx:62,bz:57,r:.8}]});
  const l=Math.hypot(12,7),nx=-7/l,nz=12/l;
  for (const t of [.2,.5,.8]) for (const d of [.6,.8,1,1.3]) {
    const {bed}=marksAt(tile.cover,50+12*t+nx*d,50+7*t+nz*d);
    assert.ok(Math.abs(bed-(.8-d))<.16,`${t} ${d} ${bed}`);
  }
  assert.ok(Math.abs(marksAt(tile.cover,31.5,100).edge-1.5)<.1);
  const square=[[0,0],[4,0],[4,4],[0,4]];
  assert.equal(ringDistance(square,2,2),2);
  assert.equal(ringDistance(square,-1,2),-1);
});

test('rings suit the place',()=>{
  const t={x:1,z:2,height:12,radius:4,form:'oak'},at=o=>ringOf(t,{managed:true,commercial:false,cramped:false,wood:false,arid:false,conifer:false,...o});
  // Young trees in lots and islands stand in mulch; most lawn trees in turf.
  const young=[0,1,2,3,4,5,6,7,8,9].map(i=>ringOf({...t,x:i*7.3,radius:2},{managed:false,commercial:true}).kind);
  assert.ok(young.filter(k=>k==='mulch').length>=6);
  const lawn=Array.from({length:40},(_,i)=>ringOf({...t,x:i*7.3,z:i*3.1},{managed:true}).kind);
  assert.ok(lawn.filter(k=>k==='mulch').length<=10 && lawn.filter(k=>k==='grass').length>=24);
  assert.equal(at({wood:true}).kind,'litter');
  assert.equal(at({wood:true,conifer:true}).kind,'needles');
  assert.equal(at({arid:true}).kind,'dirt');
  for (const o of [{},{commercial:true},{wood:true},{arid:true}]) assert.ok(at(o).r>.2 && at(o).r<2.55);
});

test('trees without a measured height stay within their place',()=>{
  const base={radius:5,wooded:false,cramped:false,young:false,roof:8,biome:'midwest'};
  assert.ok(ceiling({...base,cramped:true})<=10);
  assert.ok(ceiling({...base,young:true})<=11);
  assert.ok(ceiling(base)<=18);
  assert.ok(ceiling({...base,biome:'desert'})<ceiling(base));
});

// A photo with one green disc on bare ground.
function photo(discs) {
  const grid=makeGrid([0,0,60,60],.5),n=grid.size,mask=new Uint8Array(n),vegMean=new Float32Array(n),valid=new Uint8Array(n).fill(1),luma=new Float32Array(n).fill(120);
  for (let j=0,k=0;j<grid.height;j++) for (let i=0;i<grid.width;i++,k++) if (discs.some(d=>Math.hypot(grid.x(i)-d.x,grid.z(j)-d.z)<d.r)) {mask[k]=1;vegMean[k]=.4;}
  const crowns=discs.map(d=>({x:d.x,z:d.z,radius:d.r,conifer:.2,finish:'mid',solitary:1}));
  return {grid,seg:{mask,vegMean,floor:.1},layers:{valid,luma},crowns,index:new Near(crowns)};
}

test('LiDAR returns with nothing green beneath are not trees; green crowns it missed are',()=>{
  const canopy=photo([{x:20,z:20,r:4},{x:45,z:45,r:3}]),crowns=fuseCrowns({lidar:{year:2022}},canopy,[
    {x:20,z:20,height:12,radius:3.2},   // a real tree
    {x:40,z:12,height:9,radius:2},      // a pole, a van or a felled tree
  ]);
  assert.equal(crowns.filter(c=>c.source==='lidar').length,1);
  assert.ok(!crowns.some(c=>Math.hypot(c.x-40,c.z-12)<3));
  const added=crowns.filter(c=>c.source==='photo');
  assert.equal(added.length,1);
  assert.ok(Math.hypot(added[0].x-45,added[0].z-45)<1);
  const tree=crowns.find(c=>c.source==='lidar');
  assert.equal(tree.height,12);
  assert.ok(tree.radius>3.2 && tree.radius<4.6,`${tree.radius}`);
  assert.ok(support(canopy,20,20,3)>.9 && support(canopy,40,12,3)<.05);
});

test('a deep branching crown survives leaf-off imagery only at a supported street tree site',()=>{
  const canopy=photo([]),tree={x:26,z:28,height:11,radius:3,crownBase:3,density:.62,branching:true};
  const fuse=(surface,props)=>fuseCrowns({surfaceAt:()=>surface},canopy,[{...tree,...props}]);
  const [result]=fuse('sidewalk');
  assert.equal(result.height,11);
  assert.equal(result.conifer,0);
  for (const s of ['road','parking','building','ground','court']) assert.equal(fuse(s).length,0);
  for (const props of [{branching:false},{density:.18},{crownBase:.4},{radius:.9}]) assert.equal(fuse('sidewalk',props).length,0);
});

test('street tree sight clearances end at the intended distance on both approaches',()=>{
  const n={x:45,z:45,edges:[]};
  const arm=(x,z,inbound=false)=>{
    const other={x,z},a=inbound?other:n,b=inbound?n:other;
    n.edges.push({edge:{a,b,points:[[a.x,a.z],[b.x,b.z]],length:35,cls:'primary',half:6}});
  };
  arm(10,45,true);arm(80,45);arm(45,80);
  const site=buildSite({bounds:[0,0,96,96],vectors:{},network:{nodes:new Map([['center',n]])}});
  for (const side of [-1,1]) {
    assert.equal(site.free(45+side*12,37,.5,1,'tree'),false);
    assert.equal(site.free(45+side*16,37,.5,1,'tree'),true);
  }
});

test('several measured tops in one lone crown are one tree',()=>{
  const canopy=photo([{x:30,z:30,r:5}]),crowns=fuseCrowns({lidar:{year:2022}},canopy,[{x:28.5,z:30,height:13,radius:2},{x:31.5,z:29,height:12,radius:2},{x:30,z:32,height:11,radius:2}]);
  assert.equal(crowns.length,1);
  assert.equal(crowns[0].height,13);
  assert.ok(crowns[0].radius>4);
});

test('a continuous aerial crown does not combine separately mapped and surveyed trees',()=>{
  const canopy=photo([{x:30,z:30,r:5}]),lidar=[{x:28,z:30,height:13,radius:2},{x:32,z:30,height:12,radius:2}];
  const tile={vectors:{trees:[[28.2,30,{}],[32,30,{}]]}};
  const crowns=fuseCrowns(tile,canopy,lidar);
  assert.deepEqual(crowns.map(c=>[c.x,c.z,c.height]),[[28,30,13],[32,30,12]]);
  assert.ok(crowns.every(c=>c.radius<=2.2));
  tile.vectors.trees[1]=[28.4,30,{}];
  assert.equal(fuseCrowns(tile,canopy,lidar).length,1);
});

test('canopy alignment keeps border taps and supports fractional grid offsets',()=>{
  for (const step of [.5,.7]) {
    const grid=makeGrid([-8,-8,48,48],step),mask=new Uint8Array(grid.size),tops=[];
    for (let x=-9;x<48;x+=8) for (let z=-7;z<48;z+=9) {
      tops.push({x,z,height:12,radius:2.5});
      for (const [a,b] of [[0,0],[1.25,0],[-1.25,0],[0,1.25],[0,-1.25]]) {
        const k=grid.index(x+a+2,z+b-3);
        if (k>=0) mask[k]=1;
      }
    }
    assert.deepEqual(registration({grid,seg:{mask}},tops),[2,-3]);
  }
});

test('nothing grows on rails, under roofs on posts, or on courts',()=>{
  const v={rails:[{id:'r',kind:'rail',points:[[0,40],[256,40]],box:[0,40,256,40]}]};
  const ring=[[90,90],[110,90],[110,110],[90,110]];
  const tile={bounds:[0,0,256,256],vectors:v,buildingPlan:{covers:[{outer:ring}]},surfaceAt:(x,z)=>x>200?'court':x>190?'pool':'ground',clearance:()=>9};
  const site=buildSite(tile);
  assert.equal(site.kindAt(50,41),RAIL);
  assert.equal(site.kindAt(100,100),ROOF);
  for (const [x,z] of [[50,40],[50,42.5],[100,100],[210,60],[195,60]]) assert.equal(site.free(x,z,.5,.5),false,`${x},${z}`);
  assert.equal(site.free(50,60,.5,.5),true);
  const moved=site.settle(50,41,6,.6,.8);
  assert.ok(Math.abs(moved[1]-40)>3.4);
});

test('a tree id names its place',()=>{
  const [x,z]=treePlace(treeId(-123.456,78.91));
  assert.ok(Math.hypot(x+123.456,z-78.91)<.04);
  assert.equal(treePlace('b:12'),null);
});

test('the paving knows its own edge to a hand, however the street lies on the grid',()=>{
  for (const at of [100,100.2,100.45,100.7,100.95]) for (const turn of [0,.4]) {
    // Paved where d < 0: a straight edge through (at, 100).
    const nx=Math.cos(turn),nz=Math.sin(turn),d=(x,z)=>(x-at)*nx+(z-100)*nz,c=cover();
    for (let r=0;r<c.size;r++) for (let k=0;k<c.size;k++) {const cell=(c.bounds[2]-c.bounds[0])/c.size;c.data[(c.size*c.size*2+r*c.size+k)*4+2]=d(c.bounds[0]+(k+.5)*cell,c.bounds[1]+(r+.5)*cell)<0?0:255;}
    const tile={cover:c,clearance:(x,z)=>Math.max(0,d(x,z)),openGround:d};
    markGround(tile,{trees:[],rings:[]});
    for (const q of [-1.2,-.3,0,.3]) {const {edge}=marksAt(tile.cover,at+nx*q,100+nz*q);assert.ok(Math.abs(edge-q)<.1,`${at} ${turn} ${q} ${edge}`);}
  }
});
