import test from 'node:test';
import assert from 'node:assert/strict';
import {Outline,apronAt} from './apron.js';
import {polygonRegion,corridor,areaOf,intersect} from '../clip.js';

test('a drive meets the kerb line where it really runs, and its apron flares along it',()=>{
  // A street along x at z 0, kerb at z -4; the drive comes down from z -20, slanting.
  const street=corridor([[-40,0],[40,0]],4),outline=new Outline(street);
  const hit=outline.enter([3,-20],[0,0]);
  assert.ok(hit && Math.abs(hit.z+4)<1e-6);
  const [tx,tz]=outline.along(hit.x,hit.z,hit.tx,hit.tz),l=Math.hypot(3,20);
  assert.ok(Math.abs(tz)<1e-6);
  const {ring,opening}=apronAt({x:hit.x,z:hit.z,ux:-3/l,uz:20/l,tx,tz,width:3.3,wing:1.1,depth:1.6});
  const apron=polygonRegion([{outer:ring}]),onKerb=ring.filter(([,z])=>Math.abs(z+4)<.02).map(([x])=>x);
  // Mouth wider than the drive by both wings, and it reaches on under the pavement.
  assert.ok(Math.max(...onKerb)-Math.min(...onKerb)>3.3/(20/l)+2);
  assert.ok(areaOf(intersect(apron,street))>2);
  assert.ok(opening.length===4);
  // Coming the other way along the line, no kerb is met from inside the pavement.
  assert.equal(outline.enter([0,-1],[0,1]),null);
});

test('two homes reading one strip share one apron, whichever is laid first',async ()=>{
  const {shareMouths}=await import('./plan.js');
  const edge={},drive=(id,x,street)=>({id,at:{x,z:0},apron:[id],opening:[id],mouth:{x},street,edge});
  for (const order of [[0,1],[1,0]]) {
    const list=[drive('b',.6,3.9),drive('a',0,2.8)],out=shareMouths(order.map(i=>list[i]));
    const keep=out.find(d=>d.id==='a'),other=out.find(d=>d.id==='b');
    assert.deepEqual(keep.apron,['b'],'the wider throat');
    assert.equal(other.apron,null);assert.deepEqual(other.opening,[]);assert.equal(other.shared,'a');
  }
  const far=shareMouths([drive('a',0,2.8),drive('b',6,2.8)]);
  assert.ok(far.every(d=>d.apron && !d.shared),'six metres apart: two drives');
});
