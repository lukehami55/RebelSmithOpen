import test from 'node:test';
import assert from 'node:assert/strict';
import {floorHeight,floorsIn,mapHolds,tallest} from './floors.js';
import {campusStoreys} from './campus.js';
import {campusRows} from './campus-kit.js';

const rows=(age,H,{said=0,use='class',pitched=false}={})=>{const c=campusStoreys(use,age,H,said);return campusRows({use,age,floors:c.n,fh:c.fh ?? floorHeight('campus',age,H,use).per,tall:c.tall,counted:c.counted},H,pitched);};

test('a truer, greater height gives an old hall higher storeys, not one too many',()=>{
  // Walls of photographed halls: two tall storeys, three, four.
  for (const [H,n] of [[8.8,2],[9.5,2],[11.1,2],[12.6,3],[14.7,3],[16.9,3],[17.8,3],[19.7,3],[23.4,4],[25.5,4]]) assert.equal(rows('old',H).n,n,`${H} m`);
  // Two metres more wall are at most one storey more, and none goes again as the wall grows.
  for (let H=6,was=1;H<26;H+=.1) {const {n,fh}=rows('old',H);assert.ok(n===was || n===was+1,`${H.toFixed(1)} m: ${was}, then ${n}`);assert.ok(fh>2.7 && fh<7,`${H.toFixed(1)} m: ${fh}`);was=n;}
});
test('floors counted on the map hold in an old hall when they are near the usual, not with cellar and attic',()=>{
  assert.equal(rows('old',11.5,{said:2}).n,2);assert.equal(rows('old',14.3,{said:2}).n,2);assert.equal(rows('old',9.9,{said:3}).n,3);
  assert.equal(rows('old',17,{said:4}).n,3);assert.equal(rows('old',14.2,{said:4}).n,3);assert.equal(rows('old',17,{said:6}).n,3);
  assert.ok(!mapHolds(1,9,{per:4,extra:.9}) && !mapHolds(3,8.5,{per:4,extra:.9}));
});
test('halls of residence, towers and halls since the war keep their storeys',()=>{
  for (const [use,age,H,n] of [['hall','old',12,3],['hall','mid',13,4],['class','mid',12.9,3],['class','new',23,5],['lab','new',30,6],['class','old',34,8]]) assert.equal(campusStoreys(use,age,H,0).n,n,`${use} ${age} ${H}`);
});
test('a hall nobody measured is guessed as high as before',()=>{
  for (const [use,age,levels,h] of [['rec','mid',0,9],['arts','new',0,9],['museum','mid',2,9],['class','old',0,9.5],['arts','old',0,9.5],['class','new',3,13.05],['hall','mid',0,10.05]]) assert.ok(Math.abs(campusStoreys(use,age,0,levels).h-h)<1e-9,`${use} ${age}`);
});
test('whole floors: what is none left out, a cap, and the height where the next one begins',()=>{
  assert.equal(floorsIn(10.4,{per:3.9,extra:.6}),3);assert.equal(floorsIn(10.4,{per:3.9,extra:1.6}),2);assert.equal(floorsIn(2,{per:4,extra:0}),1);assert.equal(floorsIn(40,{per:4},{cap:5}),5);
  const M=floorHeight('mainstreet');assert.equal(floorsIn(tallest(2,M)-.01,M),2);assert.equal(floorsIn(tallest(2,M)+.01,M),3);
});
