import test from 'node:test';
import assert from 'node:assert/strict';
import {solid,heightAt,within} from './roof.js';
import {pointGables} from './frontgables.js';
import {composeFront} from './newfront.js';
import {rng} from '../../core/rng.js';

const main=()=>solid({rect:[0,0,14,9],eave:5.4,slope:.5,axis:'u',type:'gable',storeys:2,main:true});
const gable=(a,b,o={})=>solid({rect:[a,4.5,b,9],eave:5.4,slope:.75,axis:'v',type:'gable',storeys:2,decor:true,parent:0,side:1,...o});
/** Returns of a roof, `each` to the square metre, a few centimetres out. */
const returns=(solids,each,seed)=>{
  const r=rng(seed),out=[];
  for (let i=0;i<14*9*each;i++) {const u=r()*14,v=r()*9;out.push([u,v,Math.max(...solids.filter(s=>within(s,u,v)).map(s=>heightAt(s,u,v)))+(r()-.5)*.12]);}
  return out;
};

test('a gable too small for a plane is found from single returns, and none where there is none',()=>{
  let found=0,wrong=0;
  for (let k=1;k<=20;k++) {
    const [g,...more]=pointGables([main()],returns([main(),gable(3,7.4)],1.6,k*77),1);
    if (g && Math.abs((g.rect[0]+g.rect[2])/2-5.2)<.6 && Math.abs(g.rect[2]-g.rect[0]-4.4)<1.4) found++;
    wrong+=more.length+pointGables([main()],returns([main()],1.6,k*91),1).length;
  }
  assert.ok(found>=14,String(found));assert.equal(wrong,0);
});

test('a front piece that stands out takes its garage and door along and cuts through neither',()=>{
  const run=()=>({side:1,solid:0,u0:0,v0:9,ru:1,rv:0,nu:0,nv:1,len:14,reach:9});
  for (let k=1;k<60;k++) {
    const r=rng(k*131),a=.2+r()*5,b=a+4+r()*3,garage={run:run(),s:3.2+r()*3,w:4.88,doors:[4.88]},door={run:run(),s:garage.s+3.6+r()*2,free:[.3,13.7]};
    const plan={solids:[main(),gable(a,b)],front:1,storeys:2,slope:.5,measured:true,dotted:true};
    composeFront(plan,{front:{out:.6,nest:1,entry:0}},garage,door,rng(k));
    for (const [q,half] of [[garage,2.44],[door,.48]]) {
      const at=q.run.u0+q.s,wall=q.run.v0;
      for (const s of plan.solids) {
        const [u0,,u1,v1]=s.rect;
        // Nothing stands before an opening, and the wall it is in covers all of it.
        assert.ok(v1<=wall+1e-6 || at+half<u0+.02 || at-half>u1-.02,`${k}: ${at} ${wall} ${s.rect}`);
      }
      assert.ok(plan.solids.some(s=>Math.abs(s.rect[3]-wall)<1e-6 && s.rect[0]<=at-half && s.rect[2]>=at+half),`${k}: no wall`);
    }
  }
});
