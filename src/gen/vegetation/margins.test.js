import test from 'node:test';
import assert from 'node:assert/strict';
import {makeGrid} from './raster.js';
import {buildSite} from './site.js';
import {readMargins} from './margins.js';
import {scrubRows} from './scrub.js';
import {planBuilding,planWallFeet} from './plan-beds.js';
import {fuseCrowns} from './fuse.js';
import {Near} from './near.js';
import {markTurf} from './turf.js';
import {planTrees} from './plan-trees.js';
import {planPlanting} from './plan-planting.js';
import {planMedianBeds} from './plan-medians.js';
import {CONIFERS,FORM_SIZE,PALMS} from './species.js';
import {createStreetscapePrototypes} from '../streetscape/pieces.js';

test('a mapped trunk keeps its species and a coincident measured crown supplies height once',()=>{
  const {tile,site}=fixture();
  tile.vectors.trees=[[36,38,{taxon:'palm'}]];
  const crowns=[{x:37,z:38,radius:2.6,height:14.2,source:'lidar',solitary:.8,confidence:.95}];
  const trees=planTrees(tile,{site,crowns,measured:true});
  assert.equal(trees.length,1);
  assert.equal(trees[0].species,'sabal');
  assert.equal(trees[0].height,14.2);
  assert.equal(trees[0].x,36);
});

test('mapped leaf type and dimensions survive mixed aerial and measured coverage',()=>{
  const {tile,site}=fixture();
  tile.region.biome='northwest';
  tile.vectors.trees=[[36,38,{leafType:'broadleaved'}],[48,38,{leafType:'needleleaved',height:15,radius:2}],
    [63,38,{leafType:'palm'}],[78,38,{height:11,radius:3}]];
  const crowns=tile.vectors.trees.map(([x,z],i)=>({x:x+1,z,radius:3.5,measured:i===1?null:3.5,
    height:i===1?null:14,source:i===1?'photo':'lidar',conifer:i===0?1:0,solitary:.8,confidence:.95}));
  const trees=planTrees(tile,{site,crowns,measured:true});
  assert.deepEqual(trees.map(t=>[t.x,t.height]),[[36,14],[48,15],[63,14],[78,11]]);
  assert.ok(!CONIFERS.has(trees[0].form));
  assert.ok(CONIFERS.has(trees[1].form));
  assert.ok(PALMS.has(trees[2].form));
  const nominal=FORM_SIZE[trees[2].form][1];
  assert.ok(trees[2].radius>nominal*1.15 && trees[2].radius<=nominal*1.25);
  assert.equal(trees[3].radius,3);
});

test('typed woodland applies only to crowns in the mapped stand, leaving its clearing alone',()=>{
  const {tile}=fixture();
  const ring=(l,h)=>[[l,l],[l,h],[h,h],[h,l]];
  tile.vectors.woods=[{outer:ring(20,80),holes:[ring(40,60)],leafType:'needleleaved'}];
  const crowns=[32,50].map(x=>({x,z:50,radius:5,height:18,conifer:0,solitary:.1,source:'lidar'}));
  const trees=planTrees(tile,{site:buildSite(tile),crowns,measured:true});
  assert.ok(CONIFERS.has(trees[0].form));
  assert.ok(!CONIFERS.has(trees[1].form));
});

function fixture() {
  const bounds=[0,0,96,96],grid=makeGrid(bounds,.5);
  const layer=v=>new Float32Array(grid.size).fill(v);
  const layers={luma:layer(115),valid:layer(1),nir:layer(154),veg:layer(0),rgb:new Uint8Array(grid.size*3).fill(128)};
  const seg={mask:layer(0),lawn:125,bright:180,floor:.15,vegMean:layer(.28),rough:layer(.09)};
  const tile={bounds,region:{biome:'midwest'},vectors:{roads:[{cls:'motorway',points:[[12,0],[12,96]]}]}};
  return {tile,site:buildSite(tile),canopy:{layers,grid,seg,wood:layer(1)}};
}

test('a continuous lit verge stays low while a shadowed holdout and a surveyed stem remain',()=>{
  const {tile,site,canopy}=fixture();
  const crowns=[{x:36,z:28,radius:5,source:'photo'},{x:40,z:60,radius:4,source:'photo'},
    {x:51,z:40,radius:3,height:14,crownBase:5,species:'oak',source:'lidar'}];
  for (let x=35;x<46;x++) for (let z=55;z<66;z++) canopy.layers.luma[canopy.grid.index(x,z)]=43;
  readMargins(tile,site,canopy,crowns);
  assert.ok(crowns[0].low && !crowns[1].low);
  assert.equal(canopy.wood[canopy.grid.index(36,28)],0);
  const trees=planTrees(tile,{site,canopy,crowns,measured:true});
  assert.equal(trees.length,2);
  assert.equal(trees.find(t=>t.height===14).limb,5);
});

test('a surveyed freeway clearing suppresses photo crowns but retains tall measured trees',()=>{
  const {tile,site,canopy}=fixture();
  const verge=[32,40,48].map(z=>({x:12,z,s:z,dx:0,dz:-1,width:16}));
  tile.network={edges:[{half:8,box:[12,20,12,50],verge}]};
  const crowns=[{x:25,z:38,radius:3,source:'photo'},{x:31,z:44,radius:3,source:'lidar',height:12}];
  readMargins(tile,site,canopy,crowns);
  assert.ok(site.cutAt(26,41) && !site.cutAt(46,41));
  assert.deepEqual(crowns.map(c=>c.source),['lidar']);
});

test('open school lawns retain measured canopies without a woodland floor',()=>{
  const {tile,canopy}=fixture(),rect=(a,b,c,d)=>[[a,b],[c,b],[c,d],[a,d]];
  tile.vectors={grounds:[{kind:'school',outer:rect(4,4,80,90),holes:[rect(60,15,75,30)]}],
    woods:[{outer:rect(4,50,42,90)}]};
  const site=buildSite(tile);
  const crowns=[{x:22,z:24,source:'lidar',height:12,radius:5,measured:3,crownBase:3.6,species:'maple',solitary:.1}];
  for (let z=48;z<90;z++) for (let x=44;x<80;x++) canopy.seg.mask[canopy.grid.index(x,z)]=1;
  readMargins(tile,site,canopy,crowns);
  assert.equal(site.lawnAt(22,24),true);
  assert.equal(site.lawnAt(22,68),false,'mapped wood');
  assert.equal(site.lawnAt(60,66),false,'no visible lawn');
  assert.equal(site.lawnAt(66,22),false,'parcel hole');
  assert.equal(site.lawnAt(89,24),false,'outside parcel');
  const obs={site,canopy,crowns,measured:true},[tree]=planTrees(tile,obs);
  assert.ok(tree.managed && !tree.wooded && tree.radius>=3 && tree.radius<4);
  assert.deepEqual([tree.x,tree.z,tree.height,tree.limb],[22,24,12,3.6]);
  canopy.depth=new Float32Array(canopy.grid.size);
  const pieces=planPlanting(tile,obs);
  assert.ok(pieces.length>0 && pieces.every(p=>!site.lawnAt(p.x,p.z)));
  const control=buildSite(tile);
  readMargins(tile,control,null,crowns);
  assert.equal(control.lawnAt,undefined);
});

test('trees with identical conifer forms keep the surveyed skirt or vary it without changing height',()=>{
  const {tile,site}=fixture();
  const crowns=[20,35,50].map((x,i)=>({x,z:42,source:'lidar',species:'spruce',height:13,radius:3,crownBase:i?null:2.1}));
  const trees=planTrees(tile,{site,crowns,measured:true});
  assert.equal(trees[0].limb,2.1);
  assert.notEqual(trees[1].limb,trees[2].limb);
  assert.ok(trees.every(t=>t.height===13 && t.limb>0 && t.limb<=.36*t.height));
});

test('a sunlit break through a windbreak keeps its two surveyed stems and no third photo tree',()=>{
  const {tile,canopy,site}=fixture();
  const tops=[30,36].map(x=>({x,z:40,height:11,radius:2}));
  for (const t of tops) for (let x=-2;x<=2;x+=.5) for (let z=-2;z<=2;z+=.5) {
    if (x*x+z*z<4) canopy.seg.mask[canopy.grid.index(t.x+x,t.z+z)]=1;
  }
  canopy.crowns=[{x:33,z:40,radius:5,solitary:.8}];
  canopy.index=new Near(canopy.crowns);
  const read=()=>fuseCrowns(tile,canopy,tops);
  const crowns=read(),trees=planTrees(tile,{site,canopy,crowns,measured:true});
  assert.deepEqual(trees.map(t=>t.x),[30,36]);
  assert.ok(trees.every(t=>t.height===11 && t.radius<=2.2 && t.aspect===1));
  for (let x=32;x<=34;x+=.5) canopy.seg.mask[canopy.grid.index(x,40)]=1;
  assert.equal(read().length,1,'joined crown without a break');
  assert.equal(fuseCrowns(tile,null,tops).length,2);
});

test('a small surveyed crown takes its supported bed before settling in a neighbouring lawn',()=>{
  const {tile,site,canopy}=fixture();
  const island={x:36,z:44,tree:true,planted:true,depth:9,width:2,fx:0,fz:1};
  tile.parking={islands:[island]};
  const crowns=[{x:34.4,z:42,source:'lidar',radius:1.5,height:5}];
  const read=()=>planTrees(tile,{site,canopy,crowns,measured:true})[0];
  const t=read();
  assert.deepEqual([t.x,t.z,t.height,t.managed,t.cramped],[36,42,5,true,true]);
  island.tree=false;
  assert.equal(read().x,34.4);
  island.tree=true;
  site.free=x=>x!==36;
  assert.equal(read().x,34.4);
});

test('wall drifts stay on green ground below the wall, with gaps at drives and sight lines',()=>{
  const {tile,canopy,site}=fixture();
  tile.walls=[{line:[25,40].map(x=>({x,z:40,nx:0,nz:1,taper:1}))}];
  tile.surfaceAt=x=>x>28 && x<33?'driveway':'ground';
  site.free=(x,z,m,w,what)=>x<38 && what==='tree';
  const plants=()=>{
    const list=[];
    planWallFeet(tile,{site,canopy},(piece,x,z,p)=>list.push({piece,x,z,...p}));
    return list;
  };
  const seen=plants();
  assert.ok(seen.length>=3 && seen.every(p=>p.z<40 && p.x<38 && (p.x<27.3 || p.x>33.7) && p.sy<=.52));
  canopy.seg.mask.fill(1);
  assert.deepEqual(plants(),[]);
  canopy.seg.mask.fill(0);
  canopy.seg.rough.fill(.02);
  assert.deepEqual(plants(),[]);
});

test('palm grasses need a clear planted strip beyond the crown, and never fill a grate',()=>{
  const {tile,site,canopy}=fixture();
  canopy.wood.fill(0);
  const palm={x:32,z:40,form:'fanpalm',height:10,cramped:true,managed:true};
  const grasses=()=>planPlanting(tile,{site,canopy,crowns:[]},[palm]).filter(p=>p.piece==='bunchgrass');
  tile.surfaceAt=(x,z)=>Math.abs(z-40)<1.5?'ground':'sidewalk';
  const plants=grasses();
  assert.equal(plants.length,3);
  assert.ok(plants.every(p=>p.sy<.62 && tile.surfaceAt(p.x,p.z)==='ground'));
  palm.pit=0;
  assert.equal(grasses().length,0);
  delete palm.pit;
  canopy.seg.mask.fill(1);
  assert.equal(grasses().length,0);
  canopy.seg.mask.fill(0);
  tile.surfaceAt=()=> 'parking';
  assert.equal(grasses().length,0);
});

test('median drifts stay inside their curb, clear of a fixture and low by a junction',()=>{
  const {tile,canopy}=fixture();
  canopy.seg.rough.fill(.22);
  tile.medianPlan={bodies:[{fill:'grass',outer:[[8,4],[16,4],[16,90],[8,90]],box:[8,4,16,90]}]};
  tile.network={nodes:[{x:12,z:4,edges:[{},{},{}]}]};
  const site={free:(x,z,r)=>Math.hypot(x-12,z-55)>r+2};
  const plan=()=>{
    const list=[];
    planMedianBeds(tile,{site,canopy},(kind,x,z,o)=>list.push({kind,x,z,...o}),[]);
    return list;
  };
  const list=plan();
  assert.deepEqual(plan(),list);
  assert.ok(list.length>30 && list.length<=180 && list.some(p=>p.z<14));
  for (const {kind,x,z,sx,sy} of list) {
    const [h,r]=FORM_SIZE[kind];
    assert.ok(site.free(x,z,sx*r) && Math.min(x-8,16-x,z-4,90-z)>=sx*r+.14);
    if (Math.hypot(x-12,z-4)<16) assert.ok(h*sy<=.621);
  }
});

test('street shrub remains one compact prototype under its two-sphere mesh budget',()=>{
  const g=createStreetscapePrototypes({make:g=>g})['street.shrub'];
  g.computeBoundingBox();
  assert.ok(g.index.count/3<=84 && g.attributes.position.count<=80);
  assert.ok(g.boundingBox.min.y<0 && g.boundingBox.max.y<.68);
  assert.ok(g.attributes.normal.array.every(Number.isFinite));
  assert.ok(new Set(g.attributes.color.array).size>18);
});

test('small green dots must repeat in a row on desert soil',()=>{
  const {canopy}=fixture(),{grid,layers}=canopy;
  layers.luma.fill(156);
  for (const [x,z] of [[18,26],[21,26],[24,26],[27,26],[45,47]]) {
    const k=grid.index(x,z);
    layers.veg[k]=.18;layers.luma[k]=105;
  }
  assert.deepEqual(scrubRows(canopy).map(p=>p.x),[21.25,24.25]);
});

test('beds and individual plants break around a recessed door, landing and garage',()=>{
  const b={id:1,outer:[[0,0],[28,0],[28,12],[0,12]],area:336,box:[0,0,28,12]};
  const door={x:7,z:0,dirX:0,dirZ:-1,walk:{x:8,z:-2,width:1.4},stoop:{reach:2}};
  const garage={x:19,z:0,width:6,dirX:0,dirZ:-1};
  const tile={vectors:{},region:{arid:true},buildingPlan:{frontage:[{id:1,door,garage}]}};
  const beds=[],plants=[];
  planBuilding(tile,{free:()=>true},null,b,(p,x,z)=>plants.push({x,z}),beds);
  const front=beds.filter(p=>p.az<0 && p.bz<0);
  assert.ok(front.length>=2);
  for (const {ax,bx,r} of front) {
    assert.ok(bx+r<6.3 || ax-r>8.7);
    assert.ok(bx+r<16 || ax-r>22);
  }
  for (const {x,z} of plants) if (z<0) assert.ok((x<5.5 || x>9.5) && (x<15.2 || x>22.8));
});

test('wear and rough banks transfer lawn weights without changing hard ground or shade into soil',()=>{
  const {canopy}=fixture();
  const size=4,plane=size*size*4,data=new Uint8Array(plane*4);
  for (let o=0;o<plane;o+=4) {data[o]=255;data[2*plane+o]=190;data[2*plane+o+2]=160;}
  data[2*plane+2]=100;
  canopy.seg.vegMean.fill(.03);
  const k=canopy.grid.index(2.5,.5);
  canopy.layers.luma[k]=38;data[3*plane+10]=35;
  canopy.seg.vegMean[canopy.grid.index(3.5,.5)]=.26;
  markTurf({bounds:[0,0,4,4],size,data},{bankAt:x=>x>3},canopy);
  assert.equal(data[0],255);assert.ok(data[5]>100);
  assert.equal(data[8],255);assert.ok(data[2*plane+8]>190);assert.ok(data[14]>100);
  for (let i=0;i<plane;i+=4) assert.equal(data[i]+data[i+1]+data[i+2]+data[i+3],255);
});
