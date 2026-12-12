import test from 'node:test';
import assert from 'node:assert/strict';
import {mapGesture} from './map-gesture.js';

test('pinch pans and zooms around the moving midpoint regardless of which finger lifts first',()=>{
  for (const first of [5,9]) {
    let scale=1,x=0,y=0;
    const g=mapGesture({pick:()=>assert.fail('pinch placed a pin'),
      pan(dx,dy) {x-=dx/scale;y-=dy/scale;},
      zoom(f,px,py) {x+=px/scale*(1-1/f);y+=py/scale*(1-1/f);scale*=f;}});
    g.down(5,100,80);g.down(9,200,80);g.move(9,300,80);
    assert.deepEqual([scale,x+100/scale,y+80/scale],[2,100,80]);
    g.up(first,100,80,true);
    g.move(first===5?9:5,first===5?300:100,110);
    assert.equal(y+110/scale,80);
    g.up(first===5?9:5,100,110,true);
  }
});

test('cancel, lost capture, unrelated fingers and a map close never commit an accidental tap',()=>{
  const pins=[],g=mapGesture({pick:(...p)=>pins.push(p),pan:()=>{},zoom:()=>{}});
  g.down(5,4,4);g.up(5,4,4,false);g.up(5,4,4,true);
  g.down(1,4,4);g.move(1,21,4);g.up(1,4,4,true);
  g.down(3,4,4);g.reset();g.up(3,4,4,true);
  g.down(6,4,4);g.up(6,40,4,true);
  g.down(8,4,4);g.up(9,7,4,true);g.up(8,6,4,true);
  assert.deepEqual(pins,[[6,4]]);
});
