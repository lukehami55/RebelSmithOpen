import test from 'node:test';
import assert from 'node:assert/strict';
import {computeWorldOrigin} from '../../data/geography.js';
import {layoutOf,floorsOf} from '../../gen/garages/build.js';
import {rampY} from '../../gen/garages/plan.js';
import {frame} from '../../gen/buildings/poly.js';
import {buildSurfaceIndex,sampleSurface} from '../../world/surface-index.js';
import {garageGuide} from './garage-guide.js';

test('the actual sloped floor mesh guides down to the street door, including rotated four-aisle holdouts',()=>{
  for (const [l,w,angle] of [[64,36,0],[87,65,.61],[72,30,2.19]]) {
    const axis=frame(100,100,angle),ring=[[-l,-w],[l,-w],[l,w],[-l,w]].map(([u,v])=>axis.world(u/2,v/2));
    const tile={origin:computeWorldOrigin(44,-93),bounds:[0,0,256,256],vectors:{roads:[]},rawHeight:()=>25};
    const p={b:{levels:3},reg:{ring,frame:axis}},layout=layoutOf(p,tile),{g,f,floor}=layout;
    tile.packets=floorsOf(layout,p,tile,tile.bounds,'garage').meshes;
    tile.index=buildSurfaceIndex(tile.packets,tile.bounds);
    const world={tileAt:()=>tile,groundAt(x,z,y) {
      const hit=sampleSurface(tile,x,z,y);
      if (hit?.surface==='apron') hit.surface='parking';
      return hit;
    }};
    const guide=(u,v,h)=>{const [x,z]=f.world(u,v);return garageGuide(world,{x,z,y:floor+h+.65});};
    for (const [b,bay] of g.bays.entries()) {
      const v=(bay.v0+bay.v1)/2;
      for (const k of [2,1,0]) {
        const current=guide(0,v,rampY(g,b,k,0));
        assert.equal(current.label,'Garage P'+(k+1));
        assert.match(current.action,/^Down /);
        assert.ok(f.local(...current.path.at(-1))[0]*(b%2?1:-1)>0);
      }
      const roof=guide(g.u0+3,v,g.fh*g.levels);
      assert.equal(roof.label,'Garage P4');
      assert.ok(f.local(...roof.path.at(-1))[0]>0);
      const bottom=guide(g.u0+3,v,0);
      assert.match(bottom.action,/^Exit /);
      assert.deepEqual(bottom.path.at(-1),f.world(g.entrance.u,g.entrance.v));
      assert.equal(guide(g.u0-4,v,0),null);
    }
    assert.equal(garageGuide({...world,groundAt:()=>({y:25,surface:'road'})},{x:100,z:100,y:25.5}),null);
  }
});
