import test from 'node:test';
import assert from 'node:assert/strict';
import {bareForward,projectionOf} from './elevation.js';

test('the bare projection says to the last bit what the library says',()=>{
  for (const [code,lon,lat] of [[6350,-93.9,41.9],[6350,-75.2,39.9],[6350,-122.4,37.8],[26918,-75.2,39.9],[26910,-122.4,47.6],[32615,-93.1,45],[3338,-150,61.2]]) {
    const projection=projectionOf({ProjectedCSTypeGeoKey:code}),bare=bareForward(projection,[lon,lat]),out=[0,0];
    let library=0;
    const watched={own:projection.own,forward(p) {library++;return projection.forward(p);}};
    bareForward(watched,[lon,lat])(lon,lat,out);
    assert.equal(library,5,`${code}: only asked to compare`);
    for (let k=0;k<4000;k++) {
      const p=[lon+Math.sin(k*1.7)*.6,lat+Math.cos(k*2.3)*.5];
      bare(p[0],p[1],out);
      assert.deepEqual(out,projection.forward(p));
    }
  }
});
test('a projection that differs anywhere is asked itself',()=>{
  const odd={own:{forward:p=>({x:p.x,y:p.y})},forward:([x,y])=>[x*2,y]},out=[0,0];
  bareForward(odd,[1,2])(3,4,out);
  assert.deepEqual(out,[6,4]);
});
