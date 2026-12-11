import test from 'node:test';
import assert from 'node:assert/strict';
import {areaOf,intersect,polygonRegion,toRing,union} from '../ground/clip.js';
import {boundsOf,insideShape} from '../recreation/geometry.js';
import {junctionPavement,planIslands} from './islands.js';
import {junctionIslands} from './splitters.js';
import {protectedLanes} from './lane-space.js';

function corner(bright) {
  const nodes=[[0,0],[21,0],[0,21]].map(([x,z],key)=>({x,z,key,edges:[]}));
  const edges=nodes.map((a,i)=>{
    const b=nodes[(i+1)%3],points=[[a.x,a.z],[b.x,b.z]];
    const edge={a,b,points,box:boundsOf(points),length:Math.hypot(b.x-a.x,b.z-a.z),
      oneway:true,link:i===1,rank:6,half:2.5,lanes:[1,0],laneWidth:3.4};
    a.edges.push({edge,out:true});b.edges.push({edge,out:false});
    return edge;
  });
  nodes[0].edges.push({edge:{oneway:false}});
  const tile={bounds:[-10,-10,30,30],vectors:{nearBuildings:[],water:[],parking:[]},
    imagery:{ndvi:()=>0,color(x,z,c=[]) {
      c[0]=c[1]=c[2]=bright(x,z)?225:145;
      return c;
    }}};
  const network={edges,nodes},pavement=[toRing([[3,3],[3,6],[12,3]])];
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
