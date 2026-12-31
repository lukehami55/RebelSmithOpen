import test from 'node:test';
import assert from 'node:assert/strict';
import {createFirstPicture,createPace} from './first-picture.js';

const card=n=>({share:Infinity,whole:false,only:false,unsent:n}),spin=ms=>{const t=performance.now();while (performance.now()-t<ms);};
const driver=()=>({SYNC_GPU_COMMANDS_COMPLETE:1,SYNC_STATUS:2,SIGNALED:3,state:0,made:0,fenceSync() {this.made++;this.state=0;return {};},flush() {},deleteSync() {},getSyncParameter() {return this.state;}});
test('pieces go on until nothing is left, and leave the drawing as it was, also when one fails',()=>{
  const t=card(9),first=createFirstPicture(t);assert.equal(first.done,0);
  let last=-1;
  while (first.piece(()=>{assert.ok(t.whole && t.only && t.share<Infinity);t.unsent=Math.max(0,t.unsent-2);})) {assert.ok(first.done>=last && first.done<1);last=first.done;}
  assert.equal(first.done,1);assert.deepEqual({...t},{share:Infinity,whole:false,only:false,unsent:0});
  assert.throws(()=>first.piece(()=>{throw new Error('lost');}));assert.equal(t.share,Infinity);assert.equal(t.only,false);
});
test('a piece is smaller after a long one and larger after a short one, within bounds, however slow the frames about it are',()=>{
  const first=createFirstPicture(card(5)),a=first.share;
  first.piece(()=>spin(35));assert.ok(first.share<a);
  for (let k=0;k<20;k++) {spin(3);first.piece(()=>{});}
  assert.equal(first.share,3.2e7);
  for (let k=0;k<8;k++) first.piece(()=>spin(32));assert.ok(first.share>=2e6 && first.share<=3.2e7);
});
test('nothing more is asked of the card until it is through with the last piece; quick ones make the next larger',()=>{
  const gl=driver(),asked=[],first=createFirstPicture(card(0),gl);
  assert.equal(first.busy,false);
  let left=20;
  const draw=(met,most)=>{asked.push(most);const n=Math.min(most,left);left-=n;return n;};
  assert.equal(first.kinds(draw),false);assert.equal(first.busy,true);assert.equal(first.busy,true);
  gl.state=3;assert.equal(first.busy,false);
  assert.equal(first.kinds(draw),false);gl.state=3;assert.equal(first.busy,false);
  assert.equal(first.kinds(draw),false);assert.deepEqual(asked,[4,8,16]);
  gl.state=3;assert.equal(first.busy,false);
  assert.equal(first.kinds(draw),true);assert.equal(first.busy,false,'nothing was drawn');assert.equal(gl.made,3);
  assert.deepEqual(first.stats,{kinds:20,slices:3,pieces:0,held:2,slowest:first.stats.slowest,card:first.stats.card,script:first.stats.script});
});
test('a card that never answers is waited for once; a page that was out of sight is not taken for one',t=>{
  let now=1000;t.mock.method(performance,'now',()=>now);
  const gl=driver(),first=createFirstPicture(card(3),gl);
  first.piece(()=>{});
  now+=60000; // out of sight for a minute: the answer may come a frame later
  assert.equal(first.busy,true);
  gl.state=3;assert.equal(first.busy,false);
  first.piece(()=>{});assert.equal(gl.made,2);
  let frames=0;
  while (first.busy) {now+=16;assert.ok(++frames<400);}
  first.piece(()=>{});assert.equal(first.busy,false);assert.equal(gl.made,2,'no more fences');
});
test('a driver that takes long over every kind gets one or two at a time',()=>{
  const pace=createPace(4,1,64);let turns=0,worst=0;
  for (let left=290;left>0;turns++) {const n=Math.min(left,Math.round(pace.n)),ms=8+55*n;worst=Math.max(worst,ms);left-=n;pace.after(ms/90,ms<50);}
  assert.ok(worst<300,`${worst}`);assert.ok(turns<=290);
});
test('a few quick turns do not lead to a turn that would be long for dear kinds, nor many where one was slow; where none was, they do',()=>{
  const pace=createPace(4,1,64,16),fresh=createPace(4,1,64,16);
  for (let k=0;k<3;k++) {pace.after(.1,true);assert.ok(pace.n<=16);}
  pace.after(1.5,false);
  for (let k=0;k<9;k++) pace.after(.1,true);
  assert.equal(pace.n,16);
  for (let k=0;k<6;k++) fresh.after(.1,true);
  assert.equal(fresh.n,64);
  const made=createPace(4,1,64,16);made.hold(); // the driver is known to be making its programs
  for (let k=0;k<9;k++) made.after(.1,true);
  assert.equal(made.n,8);
});
test('a busy machine, slow whatever it is given, gets more at a time',()=>{
  const pace=createPace(4,1,64);let turns=0;
  for (let left=290;left>0;turns++) {const n=Math.min(left,Math.round(pace.n));left-=n;pace.after((280+n)/90,false);}
  assert.ok(turns<16,`${turns}`);
});
test('what can never be sent does not hold the place back',()=>{
  const t=card(5),first=createFirstPicture(t);let n=0;
  while (!first.over) {first.piece(()=>{t.unsent=Math.max(2,t.unsent-1);});assert.ok(++n<20);}
  assert.equal(t.unsent,2);
  first.reset();assert.equal(first.over,false,'the next place is asked anew');
});

test('turns held to half the size come twice as often while the place is made: as many kinds in the same time',()=>{
  const all={unsent:0},first=createFirstPicture(all),turns=n=>{for (let i=0;i<n;i++) first.kinds(()=>1);};
  // (Without a card to ask every turn is quick; two more of the easy size would go on to the most.)
  turns(2);assert.equal(first.turn,16);
  const whole=first.turn/first.pause(false,false);
  first.hold();assert.equal(first.turn,8);
  assert.equal(first.turn/first.pause(false,false),whole);
  assert.equal(first.pause(false,true),0,'nothing else to do once it stands');
  assert.ok(first.pause(true,true)<first.pause(true,false));
});
