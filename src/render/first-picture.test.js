import test from 'node:test';
import assert from 'node:assert/strict';
import {createFirstPicture,createPace,createTurns} from './first-picture.js';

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
  let left=8;
  const draw=(met,most)=>{asked.push(most);const n=Math.min(Math.floor(most),left);left-=n;return n;};
  assert.equal(first.kinds(draw),false);assert.equal(first.busy,true);assert.equal(first.busy,true);
  gl.state=3;assert.equal(first.busy,false);
  assert.equal(first.kinds(draw),false);gl.state=3;assert.equal(first.busy,false);
  assert.equal(first.kinds(draw),false);assert.ok(asked[1]>asked[0] && asked[2]>asked[1],`${asked}`);
  gl.state=3;assert.equal(first.busy,false);
  assert.equal(first.kinds(draw),true);assert.equal(first.busy,false,'nothing was drawn');assert.equal(gl.made,3);
  assert.deepEqual(first.stats,{kinds:8,slices:3,pieces:0,held:2,slowest:first.stats.slowest,card:first.stats.card,script:first.stats.script});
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
const visit=(ms,total=330)=>{const pace=createTurns();let worst=0,turns=0,all=0;for (let left=total;left>0;turns++) {const n=Math.min(left,pace.n),t=ms(n,total-left);worst=Math.max(worst,t);all+=t;left-=n;pace.after(n,t,5);}return {worst,turns,all};};
test('a driver that takes long over every kind gets two or three at a time, also when cheap ones came first, and hardly loses by it',()=>{
  const dear=visit(n=>12+100*n);
  assert.ok(dear.worst<400,`${dear.worst}`);assert.ok(dear.turns<150,`${dear.turns}`);assert.ok(dear.all<330*100*1.06);
  // Nine cheap ones, once it is known that programs are being made.
  const late=visit((n,at)=>12+(at<9?3:100)*n);assert.ok(late.worst<600,`${late.worst}`);
});
test('where all was made on an earlier visit, or the card is quick, a few dozen turns do; also on a machine that is slow over everything',()=>{
  for (const f of [n=>8+2*n,n=>70+2*n]) assert.ok(visit(f).turns<=25,`${visit(f).turns}`);
});
test('a busy machine, slow whatever it is given, gets more at a time',()=>{
  let k=0;const busy=visit(n=>30+[200,40,120,0,170,90][k++%6]+2*n);
  assert.ok(busy.turns<60,`${busy.turns}`);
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

test('beside the making of the place turns take a fifth of the page at most; once it stands only the card is waited for',t=>{
  let now=1000;t.mock.method(performance,'now',()=>now);
  const first=createFirstPicture({unsent:0});
  first.kinds(()=>{now+=12;return 1;});
  assert.equal(first.pause(false,false),48);
  assert.equal(first.pause(false,true),0);
  assert.ok(first.pause(true,true)<first.pause(true,false));
});
