import test from 'node:test';
import assert from 'node:assert/strict';
import {makeCells} from '../../game/destruction/cells.js';
import {interiorOf} from '../../game/destruction/interior.js';

test('rows of a stand carry down to the ground, and the field beside them holds nothing up',()=>{
  const ring=[[0,0],[60,0],[60,60],[0,60]],rows=Array.from({length:30},(_,i)=>({type:'prism',ring:[[0,i],[60,i],[60,i+1],[0,i+1]],y0:-1,y1:15-i*.5,kind:'step'}));
  const S=makeCells({ring,base:0,roof:16,floors:3,material:'concrete',bodies:rows});
  assert.ok(S.total>5 && S.total<S.count*.45);
  for (let c=0;c<S.count;c++) if (S.occ[c]) assert.ok(S.cost0[c]<Infinity);
});

test('a broken bowl has no lift shaft standing on its field, and a tower keeps its own',()=>{
  const rect=(a,b,c,d)=>({type:'prism',ring:[[a,b],[c,b],[c,d],[a,d]],y0:-1,y1:24,kind:'building'}),ring=[[0,0],[120,0],[120,120],[0,120]];
  const shafts=colliders=>{
    const b={ring,base:0,roof:24,floors:7,height:24,area:14400,material:'concrete',kind:'stadium',x:60,z:60,colliders},S=makeCells({ring,base:0,roof:24,floors:7,material:'concrete',bodies:colliders});
    let out;
    for (const it=interiorOf(b,S,[],0);;) {const q=it.next();if (q.done) {out=q.value.piece();break;}}
    let n=0;
    for (let i=0;i<out.count;i++) {const x=out.data[i*11],z=out.data[i*11+2];if (x>40 && x<80 && z>40 && z<80) n++;}
    return n;
  };
  assert.equal(shafts([rect(0,0,120,30),rect(0,90,120,120),rect(0,30,30,90),rect(90,30,120,90)]),0);
  assert.ok(shafts([rect(0,0,120,120)])>0);
});
