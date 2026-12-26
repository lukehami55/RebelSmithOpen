import test from 'node:test';
import assert from 'node:assert/strict';
import {buildNetwork} from './network.js';
import {buildLanes} from './lanes.js';
import {discoverLandmarks} from '../../data/landmarks.js';
import {readWays,coveredMouth} from '../../data/roads.js';
import {OPEN_EDGE,roadFinish,finishMasks,finishPacket} from './finish.js';
import {roadside,roadsideKind,tunnelEnds} from './roadside.js';
import {medianBarriers} from './barriers.js';
import {turnaround} from '../ground/regions.js';
import {crossingRamps,rampOpenings} from './ramps.js';
import {rectRegion,intersect,areaOf} from '../ground/clip.js';
import {meshRegion,surfacePacket} from '../ground/mesh.js';
import {signalSpan,walkSignals} from '../props/signals.js';
import {serviceDrops} from '../props/distribution.js';
import {Rows} from '../props/place.js';

const bounds=[0,0,100,100],field={base:()=>10,height:()=>10,normal:()=>{}};
const main={cls:'secondary',points:[[0,50],[100,50]],box:[0,50,100,50],half:4,length:100,rank:6,a:{edges:[]},b:{edges:[]}};
const base=()=>({bounds,vectors:{roads:[main]},height:field.height,field,rawHeight:field.base,surfaceAt:()=>'ground',
  clearance:()=>3,network:{edges:[main]}});

test('finish pieces use OSM detail before the broad paved class and keep the asphalt fallback',()=>{
  assert.deepEqual(['asphalt','gravel','dirt','concrete:plates','paving_stones','brick','unknown']
    .map(surface=>roadFinish({surface:'paved',facts:{surface}})),[0,1,2,3,4,5,0]);
  const mask=finishMasks([{...main,surface:'gravel'},{...main,bridge:true,surface:'brick'}],bounds);
  assert.deepEqual([...mask.street.keys()],[1]);
  const p=finishPacket(rectRegion([0,44,100,56]),mask.street,r=>surfacePacket(meshRegion(r,bounds,2),'street',field));
  let area=0;
  for (let i=0;i<p.index.length;i+=3) {
    const a=p.index[i],b=p.index[i+1],c=p.index[i+2],q=p.position;
    assert.equal(p.uv[2*a],p.uv[2*b]);assert.equal(p.uv[2*b],p.uv[2*c]);
    area+=Math.abs((q[3*b]-q[3*a])*(q[3*c+2]-q[3*a+2])-(q[3*c]-q[3*a])*(q[3*b+2]-q[3*a+2]))/2;
  }
  assert.ok(Math.abs(area-1200)<.01);
});

test('asphalt without a kerb says so, and a loose road knows where its wheels run',()=>{
  const make=r=>surfacePacket(meshRegion(r,bounds,2),'street',field),region=rectRegion([0,44,100,56]);
  const open=finishPacket(region,null,make,{open:true});
  assert.ok(open.uv.every((v,i)=>i%2 || v===OPEN_EDGE));
  assert.ok(!finishPacket(region,null,make).uv,'a kerbed street needs no attribute');
  const road={...main,half:4,surface:'gravel'},p=finishPacket(region,finishMasks([road],bounds).street,make,{open:true,edges:[road]});
  let middle=0,side=0;
  for (let i=0,o=0;i<p.position.length;i+=3,o+=2) {
    if (Math.floor(p.uv[o])!==1) continue;
    const off=p.position[i+2]-50;
    assert.ok(Math.abs(Math.abs(p.uv[o+1]-64)-Math.abs(off))<.01,`${off} ${p.uv[o+1]}`);
    if (Math.abs(off)<.5) middle++;else side++;
  }
  assert.ok(middle && side);
});

test('a gravel approach stops at both halves of a paved through road',()=>{
  const node={x:50,z:50,edges:[]};
  const arm=(end,surface)=>({...main,a:node,points:[[50,50],end],length:50,surface});
  const gravel=arm([100,50],'gravel');
  node.edges=[gravel,arm([50,0],'asphalt'),arm([50,100],'asphalt')].map(edge=>({edge}));
  const mask=finishMasks([gravel],bounds).street.get(1);
  assert.equal(intersect(mask,rectRegion([46,0,54,100])).length,0);
  assert.ok(areaOf(mask)>350);
});

test('a crossing wears one surface, the greatest street\'s, cut straight across the other mouths',()=>{
  const box=[0,0,100,100],middle=rectRegion([44,44,56,56]),cross=(rank,surfaces)=>{
    const node={x:50,z:50,edges:[]},ends=[[0,50],[100,50],[50,0],[50,100]];
    const edges=ends.map((end,i)=>({...main,box,a:node,b:null,points:[[50,50],end],length:50,trimA:9,rank:rank[i],half:4,surface:surfaces[i]}));
    node.edges=edges.map(edge=>({edge}));
    return finishMasks(edges,bounds).street.get(3) ?? [];
  };
  // The greater street is concrete right through; the lesser asphalt begins beyond the corners.
  const over=cross([6,6,3,3],['concrete','concrete','asphalt','asphalt']);
  assert.ok(Math.abs(areaOf(intersect(over,middle))-144)<.1);
  assert.equal(intersect(over,rectRegion([46,0,54,38])).length,0);
  // A lesser concrete street stops at both its mouths; so does one arm of four alike.
  for (const mask of [cross([6,6,3,3],['asphalt','asphalt','concrete','concrete']),cross([3,3,3,3],['asphalt','concrete','asphalt','asphalt'])]) {
    assert.equal(intersect(mask,middle).length,0);
    assert.ok(areaOf(mask)>250);
  }
  // Two and two of one rank, side by side: still one surface in the middle, not a stair.
  const even=areaOf(intersect(cross([3,3,3,3],['concrete','asphalt','concrete','asphalt']),middle));
  assert.ok(even<.1 || even>143.9);
});

function read(tags) {
  return readWays(new Map([['w',{id:'w',tags:{class:'residential',subtype:'road',...tags},kept:true,whole:true,
    chains:[{points:[[10,50],[90,50]]}]}]]),null,bounds);
}
test('explicit tunnel retains the bore without creating an overland road or deleting covered passages',()=>{
  const {tunnels,roads}=read({source_tags:{tunnel:'yes'}});
  assert.equal(roads.length,0);assert.equal(tunnels.length,1);
  assert.ok(read({road_flags:[{values:['is_covered']}]}).roads[0].passage);
  const tile=base();tile.vectors={roads,tunnels};
  assert.equal(roadside(tile).colliders.length,0);
  tile.rawHeight=x=>x>45 && x<55?25:10;
  assert.equal(roadside(tile).colliders.length,0);
  tile.rawHeight=x=>x>24 && x<76?25:10;
  const {meshes,colliders}=roadside(tile);
  assert.equal(colliders.length,4);
  const y=meshes[0].position.filter((v,i)=>i%3===1);
  assert.ok(Math.min(...y)<4 && Math.max(...y)>15);
  const a={points:[[0,0],[5,0]],complete:false},b={points:[[5,0],[10,0]]};
  assert.deepEqual(tunnelEnds(a,[a,b],[{points:[[-5,0],[0,0]]}]),[true,false]);
});

test('subsurface tunnel flags require sustained relief and keep short crossings open',()=>{
  const bore={...main,points:[[20,50],[70,50]],level:-1,tunnelFlags:true,complete:true,from:0,to:1};
  const rise=x=>x>=32 && x<=58?12.6:10;
  for (const end of [0,1]) {
    assert.equal(coveredMouth(bore,end,rise),false);
    assert.equal(coveredMouth(bore,end,rise,true),true);
    assert.equal(coveredMouth({...bore,level:0},end,rise,true),false);
    assert.equal(coveredMouth({...bore,tunnelFlags:false},end,rise,true),false);
    assert.equal(coveredMouth(bore,end,()=>10,true),false);
  }
  const tile=base();tile.vectors={roads:[],tunnels:[bore]};tile.rawHeight=rise;
  const {meshes,colliders}=roadside(tile);
  assert.equal(colliders.length,4);
  // No full-height beam spanning the travel lanes inside the ring.
  const v=meshes[0].position;
  for (let i=0;i<v.length;i+=3) if (v[i+1]>10 && v[i+1]<14.8)
    assert.ok(Math.abs(v[i+2]-50)>3);
  const long={...bore,points:[[0,0],[300,0]]};
  assert.ok(coveredMouth(long,0,x=>x>=5?12.6:10,true));
});

test('a mapped turning loop keeps a circulating lane and a mapped circle respects wall setbacks',()=>{
  const edge={...main,cls:'residential'},node={x:0,z:0};
  const piece=(highway,diameter,buildings=[])=>turnaround(node,edge,[{...node,tags:{highway,diameter}}],buildings);
  assert.equal(piece('turning_circle','60 ft').radius,9.144);
  assert.equal(piece('turning_circle').island,0);
  const loop=piece('turning_loop');
  assert.equal(loop.radius-loop.island,5.5);
  assert.equal(piece('turning_circle',30,[{box:[5,0,10,10],outer:[[5,0],[5,10],[10,10],[10,0]]}]),null);
  assert.equal(turnaround(node,edge,[],[]),null);
});

test('a turning loop routes traffic round the island instead of crossing its centre',()=>{
  const net=buildNetwork([{...main,id:'loop',cls:'residential',oneway:0}]);
  const node=net.edges[0].b;
  node.loop={x:100,z:50,radius:13,island:7.5};
  const {links}=buildLanes(net,new Map(),[-1,-1,120,100]);
  const link=links.find(q=>q.junction===node.key);
  assert.ok(link.length>50);
  assert.ok(link.points.every(([x,z])=>Math.hypot(x-100,z-50)>9));
});

test('a mapped crossing without a junction gets a flared ramp on both banks and skips decks',()=>{
  const p={points:[[50,35],[50,65]],crosswalk:true},paving=rectRegion([0,45,100,55]);
  const ramps=crossingRamps([], [p,p,{...p,bridge:true}],paving,bounds);
  assert.equal(ramps.length,2);
  assert.deepEqual(ramps.map(r=>r.z),[45,55]);
  for (const shape of rampOpenings(ramps,bounds)) assert.ok(areaOf(shape)>7);
  assert.equal(crossingRamps([],[{...p,bridge:true}],paving,bounds).length,0);
});

test('collector messenger attaches beyond the heads and falls back to a mast at obstructions',()=>{
  const site={pole:[30,20],distances:[4,8],reach:8.4};
  const span=signalSpan(main,site,1,0,x=>x<18,field.height);
  assert.ok(span.length>12 && span.elevation(6)<16.5 && span.elevation(6)>16);
  assert.equal(signalSpan(main,site,1,0,()=>false,field.height),null);
  assert.equal(signalSpan({...main,oneway:true},site,1,0,()=>true,field.height),null);
});

test('pedestrian faces look back across the intersection from clear space beside both ramps',()=>{
  const arm={},line={arm},landings=[-1,1].map(uz=>({line,x:25,z:20+uz*4,ux:0,uz}));
  const placed=[],put={settle:(k,x,z)=>[x,z],clear:()=>true,place:(...args)=>placed.push(args)};
  walkSignals({landings},put,new Map([[1,{type:'stop',arms:[arm]}]]));assert.equal(placed.length,0);
  walkSignals({landings},put,new Map([[1,{type:'signal',arms:[arm]}]]));
  assert.equal(placed.length,2);
  for (const [kind,[x,z],yaw] of placed) {
    assert.equal(kind,'signal.walk');assert.ok(Math.abs(x-25)>1.5 && (z-20)*Math.cos(yaw)<0);
  }
});

test('one service drop to a nearby house, suppressed over a roadway or an intervening roof',()=>{
  const b={id:1,kind:'house',box:[20,5,32,15],outer:[[20,5],[32,5],[32,15],[20,15]]};
  const run=(surfaceAt,roofs=[])=>{
    const rows=new Rows();
    serviceDrops({...base(),vectors:{buildings:[b]},surfaceAt},rows,[[0,10],[0,15]],roofs);
    return rows.packets();
  };
  const [wire]=run(()=>'ground');
  assert.equal(wire.count,1);assert.equal(wire.data[6],20);
  assert.deepEqual(run(()=>'road'),[]);
  assert.deepEqual(run(()=>'ground',[{id:2,box:[5,0,10,20],outer:[[5,0],[10,0],[10,20],[5,20]]}]),[]);
});

test('a tagged bank needs a sustained shoulder drop and a major road to lower the rail threshold',()=>{
  const bank={...main,facts:{tags:{embankment:'yes'}}},trunk={...bank,rank:8,cls:'trunk'};
  assert.equal(roadsideKind(bank,1,0,1.8),null);
  assert.equal(roadsideKind(bank,1,0,2.3),'guard');
  assert.equal(roadsideKind(trunk,1,0,1.4),null);
  assert.equal(roadsideKind(trunk,1,0,1.6),'guard');
  const tile=base();
  tile.network.edges=[trunk];
  tile.rawHeight=(x,z)=>z>60 && Math.abs(x-50)<1?8:10;
  assert.equal(roadside(tile).colliders.length,0);
  tile.rawHeight=(x,z)=>z>60?8:10;
  const rails=roadside(tile).colliders;
  assert.ok(rails.length>5 && rails.every(q=>q.ring.every(([,z])=>z>50)));
});

test('a rail stands where the map draws one, faces its road, and keeps off the paving',()=>{
  const tile=base();tile.network.edges=[main];tile.vectors.guards=[{kind:'guard_rail',points:[[10,56],[90,56]],box:[10,56,90,56]}];
  const {meshes,colliders}=roadside(tile);
  assert.ok(colliders.length>10 && colliders.every(c=>c.material==='metal' && c.ring.every(([,z])=>Math.abs(z-56)<.2)));
  // The beam is toward the road at z=50, its posts behind it.
  const z=meshes[0].position.filter((v,i)=>i%3===2 && meshes[0].position[i-1]>10.5);
  assert.ok(Math.min(...z)<55.93 && Math.max(...z)>56.2);
  tile.surfaceAt=()=>'road';assert.equal(roadside(tile).colliders.length,0);
});

test('a bank a little lower for a bay or two does not break the rail, a short need builds none',()=>{
  const tile=base();tile.network.edges=[main];
  const fall=f=>(x,z)=>z>60?10-f(x):10;
  tile.rawHeight=fall(x=>x>44 && x<50?1.6:3);
  const whole=roadside(tile).colliders.length;
  tile.rawHeight=fall(()=>3);assert.equal(roadside(tile).colliders.length,whole);
  tile.rawHeight=fall(x=>x>44 && x<50?0:3);assert.ok(roadside(tile).colliders.length<whole);
  tile.rawHeight=fall(x=>x>44 && x<54?3:0);assert.equal(roadside(tile).colliders.length,0);
});

test('in a median that falls away the rail stands at its brink, not at its bottom',()=>{
  const list=Array.from({length:30},(_,i)=>({x:10+i*2.5,z:50,dx:1,dz:0,o:20,half:7,in:Math.min(i,29-i)*2.5}));
  const run=base=>medianBarriers({runs:[{kind:'guard',list}]},{bounds:[0,0,256,256]},{base},null);
  assert.ok(run(()=>0).colliders.length>10);
  const deep=run((x,z)=>z<40?-3:0);
  assert.equal(deep.colliders.length+deep.meshes.length,0);
});

test('a ditch has no rail, a high bank has one however gently it sets out',()=>{
  assert.equal(roadsideKind(main,1,0,2.4,1,[2.7,1.4]),null);
  assert.equal(roadsideKind(main,1,0,1.6,1,[3.8,4.2]),'guard');
  assert.equal(roadsideKind(main,1,0,1.6,1,[2.6,2.9]),null);
});

test('only explicit noise tags and barrier classes supply acoustic panels',()=>{
  const origin={centerLat:40,centerLon:-90,mPerDegLat:111000,mPerDegLon:85000};
  const infrastructure=[{class:'wall'},{source_tags:{barrier:'wall',wall:'noise_barrier'}},
    {class:'noise_barrier'},{class:'wall',wall:'retaining_wall'}].map((tags,id)=>({
      tags,id,type:2,geom:[[[40,-90],[40,-89.9995]]]}));
  const {features}=discoverLandmarks([{infrastructure}],[],bounds,origin);
  assert.equal(features.filter(f=>f.kind==='noise_barrier').length,2);
  assert.equal(features.filter(f=>f.kind==='wall').length,2);
});

test('residential land does not imply a noise wall and mapped panels follow their own line',()=>{
  assert.equal(roadsideKind(main,1,.3,0),null);
  assert.equal(roadsideKind(main,-1,.3,0),null);
  assert.equal(roadsideKind(main,-1,.3,1),'guard');
  assert.equal(roadsideKind(main,1,0,3),'guard');
  const freeway={...main,rank:9,cls:'motorway',freeway:true,oneway:true};
  assert.equal(roadsideKind(freeway,-1,0,3),null);
  assert.equal(roadsideKind(freeway,-1,0,1.6,1,[4.9,6.8]),'guard');
  assert.equal(roadsideKind(freeway,1,0,0),null);
  const tile=base();tile.network.edges=[freeway];
  tile.vectors.zones=[{kind:'residential',outer:[[0,65],[100,65],[100,100],[0,100]],holes:[],box:[0,65,100,100]}];
  assert.deepEqual(roadside(tile),{meshes:[],colliders:[]});
  tile.vectors.noiseBarriers=[{points:[[5,68],[95,68]],box:[5,68,95,68]}];
  const a=roadside(tile),b=roadside(tile);
  assert.ok(a.colliders.every(c=>c.material==='concrete' && c.ring.every(([,z])=>Math.abs(z-68)<.2)));
  assert.ok(a.colliders.length>5);assert.deepEqual(a,b);
  tile.surfaceAt=()=>'road';assert.equal(roadside(tile).colliders.length,0);
});
