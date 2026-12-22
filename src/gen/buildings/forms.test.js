import test from 'node:test';
import assert from 'node:assert/strict';
import {ownPlanes,measureForm,formOf,settleForms,usualForm,likeRoof} from './forms.js';

// The two slopes of a gable roof over a w by d house: eave and pitch, ridge along u.
const gable=(w,d,eave,deg,u0=0)=>{
  const t=Math.tan(deg*Math.PI/180),area=w*d/2/Math.cos(deg*Math.PI/180);
  return [{a:0,b:t,c:eave,area,pitch:deg,poly:[[u0,0],[u0+w,0],[u0+w,d/2],[u0,d/2]]},{a:0,b:-t,c:eave+t*d,area,pitch:deg,poly:[[u0,d/2],[u0+w,d/2],[u0+w,d],[u0,d]]}];
};
const form=(planes,o)=>formOf(measureForm(planes,o),o.year);

test('forms are told apart by the height of the walls, the steps between them and the pitch',()=>{
  assert.equal(form(gable(16,9,2.9,20),{area:144,wid:9,year:1960}),'ranch');
  assert.equal(form(gable(10,8.5,2.8,42),{area:85,wid:8.5,year:1945}),'cape');
  assert.equal(form(gable(12,9,5.6,28),{area:108,wid:9,year:1995}),'two');
  assert.equal(form([...gable(8,8,3,18),...gable(8,8,4.4,18,8)],{area:128,wid:8,year:1965}),'split');
});

test('the front yard decides what a walkout is',()=>{
  const seen=gable(16,9,5.3,20);
  assert.equal(form(seen,{area:144,wid:9,year:1975}),'two');
  assert.equal(form(seen,{area:144,wid:9,year:1975,grade:2.4}),'ranch');
});

test('crowns over a house are not its roof',()=>{
  const crowns=[{a:1.6,b:.4,c:9,area:14,pitch:58.8,poly:[[2,2],[6,2],[6,5]]},{a:.3,b:0,c:13,area:20,pitch:17,poly:[[0,0],[5,0],[5,4],[0,4]]}],roof=gable(14,9,2.8,24);
  const own=ownPlanes([...crowns,...roof],126);
  assert.equal(own.length,2);
  assert.ok(own.every(p=>p.hi<6));
});

test('a house the survey missed goes with the like ones near it, and a lone one stays unknown',()=>{
  const at=(x,form,area=120)=>({x,z:0,area,wid:9,form});
  assert.deepEqual(settleForms([at(0,'split'),at(20,'split'),at(40,null)]),['split','split','split']);
  assert.deepEqual(settleForms([at(0,'two'),at(500,null)]),['two',null]);
  // A house of another size says nothing.
  assert.equal(settleForms([at(0,'two',260),at(20,null)])[1],null);
});

test('an unseen roof takes the hips, the pitch and the direction of like roofs, and the region where there are none',()=>{
  const f={x:0,z:0,area:120,wid:9,len:13},note=(x,hip)=>({x,z:0,area:121,wid:9,len:13,hip,slope:.5,across:0});
  assert.deepEqual(likeRoof(f,[],.4),{hip:.4,slope:null,across:null});
  const hipped=likeRoof(f,[note(15,1),note(30,1),note(-15,1)],.1);
  assert.ok(hipped.hip>.75 && Math.abs(hipped.slope-.5)<1e-9 && hipped.across===0);
  assert.ok(likeRoof(f,[note(15,0),note(30,0),note(-15,0)],.8).hip<.25);
});

test('a house nothing shows takes the usual form of its neighbourhood, one floor sooner under a wide roof',()=>{
  const share=(group,area,form)=>{let n=0;for (let i=0;i<200;i++) n+=usualForm(group,area,(i+.5)/200)===form;return n/200;};
  const mixed={low:.5,split:.1};
  assert.ok(share(mixed,240,'ranch')>.65 && share(mixed,80,'ranch')<.4);
  assert.ok(share({low:.95,split:0},150,'ranch')>.93 && share({low:.05,split:0},150,'two')>.93);
});
