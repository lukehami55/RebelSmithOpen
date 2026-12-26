import test from 'node:test';
import assert from 'node:assert/strict';
import {towerSurvey} from './tower-survey.js';

const b={box:[-10,-12,10,12],outer:[[-10,-12],[10,-12],[10,12],[-10,12]]};
function scan(columns,noise=[],at=x=>Math.abs(x)<=10?0:-1) {
  const p={n:0,x:[],z:[],y:[],nr:[],cls:[]};
  for (const [cx,cls=6,wide=false] of columns) for (let h=1;h<=16;h++) {
    const r=wide?3.6:h<7?2:2*(17-h)/11;
    for (let i=0;i<4;i++) {
      const a=i*Math.PI/2+h*.7;
      p.x.push(cx+r*Math.cos(a));p.z.push(r*Math.sin(a));p.y.push(109+h);
      p.nr.push(wide?3:1);p.cls.push(h>=12 && !wide?5:cls);p.n++;
    }
  }
  return towerSurvey(p,noise,b,{ridgeY:109},at,0);
}

test('a pair of tapered towers reaches the thin returns above the classified stone',()=>{
  const towers=scan([[-6],[6]]);
  assert.equal(towers.length,2);
  assert.ok(towers.every(q=>Math.abs(Math.abs(q.x)-6)<.25 && q.width>=3 && q.y===125 && q.shoulder<120));
});
test('a discarded point can extend a supported tip but never start one',()=>{
  const noise=[{x:0,z:0,y:126},{x:0,z:0,y:141}];
  assert.deepEqual(scan([],noise),[]);
  assert.equal(scan([[0]],noise)[0].y,126);
});
test('the outer strip can complete a tower but cannot borrow a neighbour or tree',()=>{
  assert.equal(scan([[10.3]]).length,1);
  assert.deepEqual(scan([[10.3]],[],()=>1),[]);
  assert.deepEqual(scan([[2,5,true]]),[]);
});

test('a broad ridge cannot start a tower or reshape a supported peak',()=>{
  const p={n:0,x:[],z:[],y:[],nr:[],cls:[]};
  for (let h=1;h<=5;h++) for (const x of [-2.5,-1,0,1,2.5]) {
    p.n++;p.x.push(x);p.z.push(0);p.y.push(109+h);p.nr.push(1);p.cls.push(6);
  }
  const survey=peaks=>towerSurvey(p,[],b,{ridgeY:109,peaks},()=>0,0);
  assert.deepEqual(survey([]),[]);
  const old={x:0,z:0,y:114};
  assert.deepEqual(survey([old]),[{...old,unresolved:true}]);
});

test('a compact stack of discarded returns marks uncertainty without measuring a tower',()=>{
  const r={ridgeY:109},hit={x:1,z:0,y:116};
  for (const noise of [[hit],[hit,{x:7,z:0,y:119}]]) {
    assert.deepEqual(towerSurvey({n:0},noise,b,r,()=>0,0),[]);
    assert.equal(r.uncertainTip,undefined);
  }
  assert.deepEqual(towerSurvey({n:0},[hit,{x:1,z:0,y:119}],b,r,()=>0,0),[]);
  assert.deepEqual(r.uncertainTip,{x:1,z:0});
});
