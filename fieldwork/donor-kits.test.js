import assert from 'node:assert/strict';
import {test} from 'node:test';
import {appendCorridorPaint} from './corridor-paint.js';
import {buildTreeForms} from './ez-tree-forms.js';
import {extent,surfaceHeight} from './geography.js';
import {treeAssets} from './materials.js';
import {inferredTreeMeshes,MeshBuffer} from './mesh.js';
import {prepareRoads} from './roads.js';
import {buildBridgeSpans,buildRailTracks} from './transport-structures.js';

test('lane stripes retain their chainage and measured height at a chunk boundary',()=>{
  const points=[[-19,0],[0,0],[24,0]];
  const [road]=prepareRoads([{points,box:extent(points),kind:'primary',paved:true,oneway:true,width:8,lanes:2}]);
  const values=[];
  for (const bounds of [[-20,-10,1.3,10],[1.3,-10,26,10]]) {
    const [w,,e]=bounds;
    const terrain={bounds,side:2,heights:[w,e,w,e].map(x=>4+x*.04)};
    const buffer=new MeshBuffer();
    assert.ok(appendCorridorPaint(buffer,road,terrain)>0);
    const vertices=[];
    for (let i=0;i<buffer.positions.length;i+=3) {
      const [x,y,z]=buffer.positions.slice(i,i+3);
      assert.ok(Math.abs(y-surfaceHeight(terrain,x,z)-.159)<1e-7);
      if (Math.abs(x-1.3)<1e-7) vertices.push([y,z].map(n=>Math.round(n*1e5)).join(','));
    }
    values.push(new Set(vertices));
  }
  assert.equal(values[0].size,6);
  assert.deepEqual(values[0],values[1]);
});

test('Roamwright bridge frame retains both bank elevations and replaces one mapped span',()=>{
  const terrain={bounds:[-25,-18,25,18],side:3,heights:[10,4,11,10,4,11,10,4,11],missing:0};
  const points=[[-20,0],[0,0],[20,0]];
  const [bridge]=prepareRoads([{points,box:extent(points),kind:'secondary',width:8,paved:true,bridge:true,source:'Overture'}]);
  const {mesh,built,records}=buildBridgeSpans([bridge],terrain,'material');
  assert.ok(built.has(bridge.id));
  assert.equal(records[0].span,40);
  const p=mesh.geometry.attributes.position;
  for (const x of [-20,20]) {
    const y=surfaceHeight(terrain,x,0)+.13;
    assert.ok(Array.from({length:p.count},(_,i)=>i).some(i=>p.getX(i)===x && p.getZ(i)===4 &&
      Math.abs(p.getY(i)-y)<1e-5));
  }
  assert.equal(buildBridgeSpans([bridge],{...terrain,missing:1},'material').mesh,null);
});

test('Tokyo rail sections retain gauge and clip to the current terrain',()=>{
  const points=[[-21,0],[23,0]],box=extent(points), gauge=1.435;
  const terrain={bounds:[-10,-10,12,10],side:2,heights:[5,6,5,6]};
  const {mesh,records}=buildRailTracks([{points,box,gauge,gaugeMapped:true,source:'Overture'}],terrain,'material');
  assert.equal(records.length,1);
  const {position}=mesh.geometry.attributes;
  let steel=0;
  for (let i=0;i<position.count;i++) {
    const x=position.getX(i),z=position.getZ(i),y=position.getY(i);
    assert.ok(x>=-10 && x<=12);
    if (Math.abs(y-surfaceHeight(terrain,x,z)-.226)<.00001) {
      assert.ok(Math.abs(Math.abs(z)-gauge*.5)<.039);
      steel++;
    }
  }
  assert.ok(steel>20);
});

test('EZ-Tree prototypes fit the same crown dimensions with finite decreasing detail',()=>{
  const dimensions=Array.from({length:4},()=>({height:13,radii:[4,3]}));
  const forms=buildTreeForms(dimensions);
  assert.equal(forms.length,4);
  for (const tiers of forms) {
    assert.equal(tiers.length,3);
    const totals=tiers.map(parts=>parts.reduce((sum,g)=>{
      assert.ok(g.position.every(Number.isFinite));
      assert.ok(g.index.every(i=>i<g.position.length/3));
      return sum+g.index.length;
    },0));
    assert.ok(totals[0]>totals[1] && totals[1]>totals[2]);
    const crown=tiers[0][1].position;
    assert.ok(crown.some((y,i)=>i%3===1 && Math.abs(y-13)<.00001));
    for (const [,foliage] of tiers.slice(1)) {
      const values=[...foliage.position];
      for (const [axis,min,max] of [[0,-4,4],[1,0,13],[2,-3,3]]) {
        const samples=values.filter((_,i)=>i%3===axis);
        assert.ok(Math.max(...samples)<=max+1e-5 && Math.min(...samples)>=min-1e-5);
      }
      assert.ok(values.some((y,i)=>i%3===1 && y>11));
    }
  }
});

test('mapped rail alignment keeps the aerial canopy pass clear of the track',()=>{
  const points=[[-12,0],[12,0]],terrain={bounds:[-14,-12,14,12],side:2,heights:[3,3,3,3]};
  const vectors={rails:[{points,box:extent(points)}],roads:[],water:[],parking:[],courts:[],buildings:[],woods:[]};
  const trees=inferredTreeMeshes(vectors,terrain,treeAssets(),[[0,1,4,12,.85],[0,7,4,12,.85]]);
  assert.equal(trees.reduce((count,tree)=>count+tree.userData.treeCount,0),1);
});
