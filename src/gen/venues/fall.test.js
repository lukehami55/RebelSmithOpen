import test from 'node:test';
import assert from 'node:assert/strict';
import {makeCells} from '../../game/destruction/cells.js';

test('rows of a stand carry down to the ground, and the field beside them holds nothing up',()=>{
  const ring=[[0,0],[60,0],[60,60],[0,60]],rows=Array.from({length:30},(_,i)=>({type:'prism',ring:[[0,i],[60,i],[60,i+1],[0,i+1]],y0:-1,y1:15-i*.5,kind:'step'}));
  const S=makeCells({ring,base:0,roof:16,floors:3,material:'concrete',bodies:rows});
  assert.ok(S.total>5 && S.total<S.count*.45);
  for (let c=0;c<S.count;c++) if (S.occ[c]) assert.ok(S.cost0[c]<Infinity);
});
