import test from 'node:test';
import assert from 'node:assert/strict';
import {makeGrid} from './raster.js';
import {atWoodEdge,brushCover,brushSeen,closedOn,rimAt} from './wood-edge.js';
import {planPlanting} from './plan-planting.js';
import {FORM_SIZE} from './species.js';

const canopy=mask=>{
  const grid=makeGrid([0,0,60,60],.5),wood=new Uint8Array(grid.size),depth=new Float32Array(grid.size);
  for (let j=0,k=0;j<grid.height;j++) for (let i=0;i<grid.width;i++,k++) {const d=mask(grid.x(i),grid.z(j));wood[k]=d>0?1:0;depth[k]=Math.max(0,d);}
  return {grid,wood,depth,seg:{mask:wood}};
};

test('only the first row of a wood carries brush: not the meadow before it nor the trees behind',()=>{
  const c=canopy((x)=>x-20);
  assert.ok(atWoodEdge(c,21,30));
  assert.ok(!atWoodEdge(c,15,30));
  assert.ok(!atWoodEdge(c,45,30));
  assert.ok(!atWoodEdge({...c,wood:null},21,30));
});

// Open ground that shows no green at all, with one house in its corner.
const bare=(region)=>{
  const grid=makeGrid([0,0,256,256],1),n=grid.size,zero=()=>new Float32Array(n),house={id:'h',box:[8,8,20,20],outer:[[8,8],[20,8],[20,20],[8,20]],holes:[],area:144,minHeight:0};
  const vectors={buildings:[],nearBuildings:[house],zones:[],land:[],roads:[],pitches:[],water:[],streams:[]};
  const site={cutAt:()=>false,lawnAt:()=>false,cropAt:()=>false,bankAt:()=>false,kindAt:()=>0,roofAt:()=>99,free:()=>true};
  const canopy={grid,wood:new Uint8Array(n),depth:zero(),seg:{mask:new Uint8Array(n),vegMean:zero(),rough:zero(),floor:.1},layers:{valid:new Uint8Array(n).fill(1),luma:zero(),veg:zero(),rgb:new Uint8Array(n*3)}};
  return planPlanting({bounds:[0,0,256,256],origin:{},region,vectors,surfaceAt:()=>'ground'},{site,canopy,crowns:[]});
};

test('dry open slopes carry brush even where none shows green, and the kept ground round the house does not',()=>{
  const dry=bare({arid:true,biome:'mountain'}),brush=dry.filter(p=>/sagebrush|bunchgrass/.test(p.piece));
  assert.ok(brush.length>150);
  assert.ok(!brush.some(p=>p.x<30 && p.z<30));
  assert.equal(bare({arid:false,biome:'midwest'}).length,0);
});

test('the rim of a wood tells how deep a point is and which way the light comes',()=>{
  const c=canopy(x=>x-20),rim=rimAt(c,22,30);
  assert.ok(Math.abs(rim.d-2)<.6 && rim.ox<-.95 && Math.abs(rim.oz)<.1);
  assert.ok(rimAt(c,18.6,30).d<0 && !rimAt(c,14,30) && !rimAt(c,40,30));
});

test('measured crowns and the gaps between them count as wood for the brush, a lone tree does not close',()=>{
  const c=canopy(()=>-1),row=[12,20,28,36,44].map(z=>({x:30,z,radius:3.2,height:12,source:'lidar'})),cover=brushCover(c,row);
  assert.ok(cover.seg.mask[cover.grid.index(30.5,16.5)],'between two crowns');
  assert.ok(!cover.seg.mask[cover.grid.index(38.5,24.5)]);
  assert.ok(closedOn(cover,30,28));
  assert.ok(!closedOn(brushCover(c,row.slice(0,1)),30,12));
  assert.ok(!brushCover(c,[{...row[0],height:2.5}]).seg.mask.some(Boolean));
});

// A wood east of x=40 along a road; swept: the laser met the ground beneath it and nothing over that.
const beside=(home,region={lat:40.4,lon:-80.1,biome:'midwest'},swept=false)=>{
  const grid=makeGrid([-20,-20,148,148],.5),n=grid.size,depth=new Float32Array(n),wood=new Uint8Array(n);
  for (let j=0,k=0;j<grid.height;j++) for (let i=0;i<grid.width;i++,k++) {depth[k]=Math.max(0,grid.x(i)-40);wood[k]=depth[k]>0?1:0;}
  const c={grid,wood,depth,seg:{mask:wood,vegMean:new Float32Array(n),rough:new Float32Array(n),floor:.1},layers:{valid:new Uint8Array(n).fill(1),luma:new Float32Array(n),veg:new Float32Array(n),rgb:new Uint8Array(n*3)}};
  const vectors={buildings:[],nearBuildings:[],zones:[],land:home?[{kind:'cemetery',outer:[[0,0],[128,0],[128,128],[0,128]]}]:[],roads:[{cls:'primary',points:[[30,-20],[30,148]]}],pitches:[],water:[],streams:[]};
  const site={cutAt:()=>false,lawnAt:()=>false,cropAt:()=>false,bankAt:()=>false,kindAt:()=>0,roofAt:()=>home?10:16,free:()=>true};
  return planPlanting({bounds:[0,0,128,128],origin:{},region,...(swept && {lidar:{vehicles:{bounds:[0,0,128,128],cols:128,rows:128,bare:new Uint8Array(16384).fill(3),brush:new Uint8Array(16384)}}}),vectors,surfaceAt:()=>'ground'},{site,canopy:c,crowns:[]});
};

test('a wood along a road is closed to the verge; mown yards beneath trees stay clear',()=>{
  const wall=beside(false).filter(p=>p.x>36 && p.x<48),high=wall.filter(p=>/mantle|redshoots|vine|young|whips/.test(p.piece));
  // No opening wider than two of them along its whole length.
  const at=high.map(p=>p.z).sort((a,b)=>a-b);
  assert.ok(at.length>25 && at.every((z,i)=>!i || z-at[i-1]<14),`${at.length}`);
  assert.ok(wall.length>high.length);
  assert.equal(beside(true).filter(p=>/mantle|redshoots|vine/.test(p.piece)).length,0);
});

test('a wood the survey met no brush at has a green foot of low weeds, but not where the land is dry or kept',()=>{
  const foot=beside(false,undefined,true).filter(p=>p.x>38 && p.x<45),at=foot.map(p=>p.z).sort((a,b)=>a-b);
  assert.ok(at.length>40 && at.every((z,i)=>!i || z-at[i-1]<9),`${at.length}`);
  // What stands a metre high the laser would have told from the ground: only a stray bush of the wood itself does.
  assert.ok(foot.filter(p=>p.sy*FORM_SIZE[p.piece][0]<1.15).length>foot.length*.85,`${foot.filter(p=>!(p.sy*FORM_SIZE[p.piece][0]<1.15)).length} of ${foot.length}`);
  assert.ok(beside(true,undefined,true).filter(p=>p.x>38 && p.x<45).length<foot.length/3);
  assert.ok(beside(false,{lat:37.5,lon:-121,biome:'california'},true).filter(p=>p.x>38 && p.x<45).length<foot.length/3);
});

test('brush is where the laser met something over bare ground, unknown where no beam got down',()=>{
  const n=20,cells=(low,high)=>({bounds:[0,0,n,n],cols:n,rows:n,bare:new Uint8Array(n*n).fill(low),brush:new Uint8Array(n*n).fill(high)});
  assert.equal(brushSeen(cells(3,0))(10,10),0);
  assert.equal(brushSeen(cells(3,1))(10,10),1);
  assert.equal(brushSeen(cells(0,0))(10,10),null);
  assert.equal(brushSeen(null)(10,10),null);
});

test('nothing stands alone in the mown strip of a country road; the foot of a farm fence grows over, at some holdings into a hedge',()=>{
  const none=()=>false,site={cutAt:none,lawnAt:none,cropAt:none,bankAt:none,kindAt:()=>0,roofAt:()=>99,free:()=>true},vectors={buildings:[],nearBuildings:[],zones:[],land:[],roads:[],pitches:[],water:[],streams:[]};
  const plan=seed=>planPlanting({bounds:[0,0,256,256],origin:{},region:{lat:40,lon:-83,biome:'midwest'},vectors,verge:{at:(x,z)=>z>=100 && z<109?{wide:.2,thin:.2,mow:4,clear:3,keep:6,d:z-100}:null},
    farmFences:[{kind:'steel',seed,posts:[],spans:Array.from({length:50},(_,k)=>({a:[k*4+10,108],b:[k*4+14,108]}))}]},{site,crowns:[]});
  let hedges=0;
  for (let seed=1;seed<24;seed++) {
    const all=plan(seed*7919),foot=all.filter(p=>Math.abs(p.z-108)<1);
    assert.ok(foot.length>60 && !all.some(p=>p.z>100 && p.z<103.7),'mown is mown');
    if (all.filter(p=>/thicket|bramble|whips|sapling/.test(p.piece)).length>15) hedges++;
  }
  assert.ok(hedges>2 && hedges<16,`${hedges} of 23`);
});
