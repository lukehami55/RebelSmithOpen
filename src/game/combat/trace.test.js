import test from 'node:test';
import assert from 'node:assert/strict';
import {trace} from './trace.js';
import {impactKind} from './combat.js';
import {SPECS} from '../vehicles/specs.js';

const world={colliders:()=>[],groundAt:()=>({y:0,nx:0,ny:1,nz:0})};

test('loose debris without a tile packet produces the same impact as an intact prop',()=>{
  const pieces={...world,pieceHit(...args) {
    Object.assign(args.at(-1),{kind:'yardTimber',nx:1,ny:0,nz:0});
    return .25;
  }};
  const hit=trace(pieces,0,1,0,4,1,0,{ground:false});
  assert.equal(impactKind(hit),'wood');
  assert.equal(impactKind(hit),impactKind({...hit,instance:{packet:hit.instance}}));
  assert.equal(impactKind({kind:'metal'}),'metal');
});
const body=(type,x=0,z=0,yaw=0)=>{const spec=SPECS[type];return {x,y:0,z,yaw,spec,length:spec.length,width:spec.width,height:spec.height};};

test('a round meets a truck box, a trailer and a tractor wherever they stand',()=>{
  for (const type of ['truck','semi','trailer','bus','sedan'].filter(t=>SPECS[t])) {
    const v=body(type),s=v.spec,z0=s.end ?? (s.cargo?s.cargo[0]:s.rear),top=s.cargo?.[3] ?? s.height;
    // Across the body at three places along it and two heights within it.
    for (const [u,k] of [[.15,.45],[.15,.85],[.5,.45],[.5,.85],[.85,.3]]) {
      const z=z0+(s.front-z0)*u,high=s.cargo && z>s.cargo[1]?s.height:top,y=(s.clear ?? .3)+(high-(s.clear ?? .3))*k;
      const hit=trace(world,-12,y,z,12,y,z,{vehicles:[v],ground:false});
      assert.equal(hit?.kind,'vehicle',`${type} at ${u.toFixed(2)} of its length, ${y.toFixed(2)} m up`);
    }
    // Over it and beside it: nothing.
    assert.equal(trace(world,-12,top+.6,0,12,top+.6,0,{vehicles:[v],ground:false}),null,type+' above');
  }
});
test('a fast round is swept: one step across a whole body still hits it',()=>{
  const v=body('sedan',0,0,.7),hit=trace(world,-40,.9,-2,40,.9,2,{vehicles:[v],ground:false});
  assert.equal(hit?.kind,'vehicle');
  assert.ok(hit.x<0 && hit.x>-3);
});
