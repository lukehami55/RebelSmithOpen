import test from 'node:test';
import assert from 'node:assert/strict';
import {drapeSheet} from './sheet-drape.js';

test('where two ways meet each keeps its own count of metres',()=>{
  // Two pieces end to end at x=3.3: metres 100 to 103.3 on the first, 900 to 903 on the second, over the same corners.
  const sheet={position:[],uv:[],color:[],normal:[],index:[]};
  for (const [x0,x1,v0] of [[0,3.3,100],[3.3,6.3,900]]) {
    const o=sheet.position.length/3;
    for (const [x,z] of [[x0,-1],[x0,1],[x1,-1],[x1,1]]) {sheet.position.push(x,0,z);sheet.uv.push(z,v0+x-x0);sheet.color.push(200,100,0,40);sheet.normal.push(0,1,0);}
    sheet.index.push(o,o+1,o+2,o+1,o+3,o+2);
  }
  drapeSheet(sheet,()=>.4,{w:0,n:-8,lift:.01});
  for (let i=0;i<sheet.index.length;i+=3) {
    const v=[0,1,2].map(k=>sheet.uv[sheet.index[i+k]*2+1]);
    assert.ok(Math.max(...v)-Math.min(...v)<3.31,`a piece runs from ${Math.min(...v)} to ${Math.max(...v)}`);
  }
});
