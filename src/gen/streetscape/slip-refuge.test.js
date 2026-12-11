import test from 'node:test';
import assert from 'node:assert/strict';
import {areaOf,intersect,polygonRegion,toRing,union} from '../ground/clip.js';
import {boundsOf,insideShape} from '../recreation/geometry.js';
import {junctionPavement,planIslands} from './islands.js';
import {junctionIslands} from './splitters.js';
import {protectedLanes} from './lane-space.js';

function corner(bright,size=21,hole=[[3,3],[3,6],[12,3]],skew=0) {
  const nodes=[[0,0],[size,0],[skew,size]].map(([x,z],key)=>({x,z,key,edges:[]}));
  const edges=nodes.map((a,i)=>{
    const b=nodes[(i+1)%3],points=[[a.x,a.z],[b.x,b.z]];
    const edge={a,b,points,box:boundsOf(points),length:Math.hypot(b.x-a.x,b.z-a.z),
      oneway:true,link:i===1,rank:6,half:2.5,lanes:[1,0],laneWidth:3.4};
    a.edges.push({edge,out:true});b.edges.push({edge,out:false});
    return edge;
  });
  nodes[0].edges.push({edge:{oneway:false}});
  const tile={bounds:[-10,-10,size+10,size+10],vectors:{nearBuildings:[],water:[],parking:[]},
    imagery:{ndvi:()=>0,color(x,z,c=[]) {
      c[0]=c[1]=c[2]=bright(x,z)?225:145;
      return c;
    }}};
  const network={edges,nodes},pavement=[toRing(hole)];
  const tips=junctionPavement(tile,network,pavement);
  const islands=[...planIslands(tile,network,pavement),...junctionIslands(tile,network)];
  return {tips,islands,lanes:union(...edges.flatMap(e=>protectedLanes(e)))};
}

test('a fillet remnant yields one rounded concrete refuge within the running lanes and photographed tips',()=>{
  const {tips,islands,lanes}=corner((x,z)=>x>=3 && z>=3 && x<=11 && z<=11 && x+z<=17);
  assert.equal(islands.length,1);
  const [i]=islands;
  assert.equal(i.fill,'concrete');
  assert.ok(i.outer.length>8 && insideShape(6,8,i));
  assert.ok(i.box[2]<=11.56 && i.box[3]<=11.56);
  assert.equal(areaOf(polygonRegion(tips)),13.5);
  assert.ok(areaOf(polygonRegion(islands))>45);
  assert.ok(areaOf(intersect(polygonRegion(islands),lanes))<.01);
});

test('uniform pale pavement cannot expand the remnant into a concrete island',()=>{
  const {tips,islands}=corner(()=>true);
  assert.deepEqual(tips,[]);
  assert.deepEqual(islands,[]);
});

test('a thin remnant locates a wide refuge only with corroborating concrete beyond it',()=>{
  const hole=[[3,3],[3,5],[12,3]];
  const {tips,islands,lanes}=corner((x,z)=>x>=3 && z>=3 && x<=11 && z<=11 && x+z<=17,21,hole);
  assert.equal(islands.length,1);
  assert.equal(islands[0].form,'channelising');
  assert.ok(insideShape(6,8,islands[0]));
  assert.equal(areaOf(polygonRegion(tips)),9);
  assert.ok(areaOf(intersect(polygonRegion(islands),lanes))<.01);
  assert.deepEqual(corner(()=>true,21,hole).islands,[]);
});

test('a broad slip keeps the crossing and leaves the dark tapers paved even with a bright patch at one tip',()=>{
  // The running lanes enclose over 520 m², including both tapers.
  const {tips,islands,lanes}=corner((x,z)=>x>=4 && z>=4 && x<=23 && z<=23 && x+z<=35 ||
    x>=29 && x<=31 && z>=4 && z<=6,40,[[3,3],[3,32],[32,3]]);
  assert.equal(islands.length,1);
  const [i]=islands;
  assert.ok(insideShape(21,9,i) && insideShape(9,21,i));
  assert.ok(i.box[2]<24 && i.box[3]<24);
  assert.ok(i.outer.length>8);
  assert.equal(areaOf(polygonRegion(tips)),420.5);
  assert.ok(areaOf(intersect(polygonRegion(islands),lanes))<.01);
});

test('the oblique approach limits the kerb even within the main road’s measured span',()=>{
  const {islands,lanes}=corner((x,z)=>z>=3 && z<=24 && x-z/2>=3 && x-z/2<=20 && x+z/2<=37,
    40,[[5,3],[19,31],[34,3]],20);
  assert.equal(islands.length,1);
  const [i]=islands;
  assert.ok(insideShape(24,12,i));
  assert.ok(!insideShape(24,4,i));
  assert.ok(areaOf(intersect(polygonRegion(islands),lanes))<.01);
});

test('an oblique concrete face cuts back the square corner inside both measured spans',()=>{
  const {islands,lanes}=corner((x,z)=>x>=3 && z>=3 && x<=19 && z<=19 && x+z<=24,
    36,[[3,3],[3,24],[24,3]]);
  assert.equal(islands.length,1);
  const [body]=islands;
  assert.ok(insideShape(16,5,body) && insideShape(5,16,body));
  assert.ok(!insideShape(14,14,body));
  assert.ok(areaOf(intersect(polygonRegion(islands),lanes))<.01);
});
