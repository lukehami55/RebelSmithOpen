import test from 'node:test';
import assert from 'node:assert/strict';
import {partitionPavement} from './pavement.js';
import {area,rect,inside} from './layout.js';
import {areaOf} from '../recreation/geometry.js';
import * as clip from '../ground/clip.js';

test('runways cut through both taxiways and apron holes with the same coverage on adjacent tiles',()=>{
  const box=[-50,-50,50,50];
  const outer=rect(4,2,.17,82,74),hole=rect(0,0,.56,24,34);
  const shapes=[['runway','asphalt',[area(rect(4,-3,1.12,12,145))]],
    ['taxiway','asphalt',[area(rect(7,-8,2.4,10,142)),area(rect(2,0,1.2,13,96))]],
    ['apron','concrete',[area(outer,[hole]),area(rect(-28,20,.38,34,46))]]];
  const entries=shapes.map(([kind,finish,shapes])=>({kind,finish,shapes}));
  const full=partitionPavement(box,entries),halves=[...partitionPavement([-50,-50,0,50],entries),...partitionPavement([0,-50,50,50],entries)];
  const union=clip.intersect(clip.polygonRegion(entries.flatMap(o=>o.shapes)),clip.rectRegion(box));
  const reference=clip.toPolygons(union).reduce((sum,p)=>sum+areaOf(area(clip.fromRing(p.outer),p.holes.map(clip.fromRing))),0);
  for(const strips of [full,halves]){
    assert.ok(Math.abs(reference-strips.reduce((n,q)=>n+areaOf(q.shape),0))<.25);
    for(let z=-49.21;z<50;z+=1.9)for(let x=-49.14;x<50;x+=2.1){
      const expected=entries.find(e=>e.shapes.some(p=>inside(p,x,z)))?.finish;
      assert.deepEqual(strips.filter(p=>inside(p.shape,x,z)).map(s=>s.finish),expected?[expected]:[]);
    }
  }
});

