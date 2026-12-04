import test from 'node:test';
import assert from 'node:assert/strict';
import {PROJECTILES} from '../projectiles.js';
import {createBall} from '../ball.js';
import {groundOf} from '../projectiles.js';
import {MOST,START,brushSize,buildingSize,carSize,gainOf,grown,keptOf,limitOf,paceOf,pieceSize,plantSize,releaseOf,shape,stoneSize,treeSize,widthText} from './size.js';
import {bestHeading} from './heading.js';
import {cellOf,stoneWidth} from './scatter.js';

const base=PROJECTILES.frisbee,small=limitOf(START);

test('an ordinary disc breaks the small things of a street and of open country, and nothing larger',()=>{
  const need={mailbox:pieceSize('mailbox',null,{w:.25,d:.55,h:1.2}).need,yardSign:pieceSize('yard.sign',null,{w:.6,d:.05,h:.7}).need,cone:pieceSize('cone',null,{w:.35,d:.35,h:.7}).need,fern:plantSize('fern',.6,.4).need,corn:plantSize('corn',2.4,2.6).need,stone:stoneSize(.35).need,brush:brushSize(.6).need};
  for (const [k,v] of Object.entries(need)) assert.ok(v<=small && v>0,`${k} ${v}`);
  const large={bench:pieceSize('bench',null,{w:1.8,d:.6,h:.85}).need,hydrant:pieceSize('hydrant',null,{w:.4,d:.4,h:.9}).need,lamp:pieceSize('lamp.street',null,{w:.3,d:2,h:8}).need,car:carSize({length:4.6,width:1.85,height:1.45}).need,tree:treeSize(8,.12).need,boulder:stoneSize(1.2).need,house:buildingSize({area:150,height:5,material:'wood'}).need};
  for (const [k,v] of Object.entries(large)) assert.ok(v>small,`${k} ${v}`);
  // In the order a player would expect.
  const order=[need.mailbox,large.bench,large.tree,large.car,large.house,buildingSize({area:4000,height:30,material:'concrete'}).need];
  for (let k=1;k<order.length;k++) assert.ok(order[k]>order[k-1],`${k} ${order}`);
  assert.ok(limitOf(MOST)>buildingSize({area:3000,height:250,material:'glass'}).need,'the largest disc breaks a tower');
});
test('growth is most at the limit, less below it, and nothing for what has become tiny or is too large',()=>{
  let was=0;
  for (const q of [.2,.4,.6,.8,1]) {const g=gainOf(q*5,5);assert.ok(g>was);was=g;}
  assert.equal(gainOf(.5,5),0);
  assert.equal(gainOf(5.01,5),0);
  assert.ok(gainOf(5,5)>6*gainOf(2,5));
  // Cutting down a thousand of the same thing ends.
  let w=START;
  for (let k=0;k<1000;k++) w=grown(w,.4);
  assert.equal(grown(w,.4),w);
  assert.ok(w<2,String(w));
  assert.equal(grown(MOST,limitOf(MOST)),MOST);
  assert.ok(keptOf(.1,5)>keptOf(5,5) && keptOf(5,5)>.8);
});
test('a chain within one throw breaks what could not be broken from the hand',()=>{
  const fence=pieceSize('fence','wood',{w:2.4,d:.1,h:1.1}).need;
  assert.ok(fence>small);
  let w=START,n=0;
  while (limitOf(w)<fence && n<6) {w=grown(w,limitOf(w)*.9);n++;}
  assert.ok(n>=1 && n<=4,`${n} small things first`);
});
test('from a frisbee to a house is dozens of good breaks, not thousands',()=>{
  let w=START,n=0;
  const house=buildingSize({area:150,height:5,material:'wood'}).need;
  while (limitOf(w)<house) {w=grown(w,limitOf(w)*.75);n++;}
  assert.ok(n>20 && n<70,String(n));
});
test('a grown disc is the same disc larger, and flies a like line at its own scale',()=>{
  const flight=width=>{
    const d=shape({...base},base,width),b=createBall(d,{ground:()=>({y:0,nx:0,ny:1,nz:0,kind:groundOf('ground',undefined,1)}),solid:()=>null,water:()=>null}),v=16*paceOf(width);
    b.place(0,d.radius+releaseOf(width,1.15),0);
    b.launch({vx:0,vy:.5*paceOf(width),vz:v},3);
    for (let k=0;k<60*60 && b.moving;k++) b.update(1/60);
    assert.ok(!b.moving);
    return b.state.z;
  };
  const d=shape({...base},base,START);
  assert.ok(Math.abs(d.width-base.width)<1e-9 && Math.abs(d.radius-base.radius)<1e-9 && Math.abs(d.mass-base.mass)<1e-9);
  let was=0;
  for (const w of [START,1,4,20]) {const z=flight(w);assert.ok(z>was && z<900,`${w} ${z}`);was=z;}
  assert.ok(flight(START)>12,'an ordinary throw carries');
});
test('every projectile starts as itself, with a disc\'s power, and catches up as it grows',()=>{
  for (const p of Object.values(PROJECTILES)) {
    const d=shape({...p},p,START);
    assert.ok(Math.abs(d.radius-p.radius)<1e-9 && Math.abs(d.mass-p.mass)<1e-9 && d.level===0,p.id);
    let was=d.width;
    for (const w of [.5,1,3,8,30]) {shape(d,p,w);assert.ok(d.width>was && d.pace>=1 && d.pace<4.3,p.id);was=d.width;}
    shape(d,p,8);
    assert.ok(d.width*2>3.5 && d.width*2<10,`${p.id} is ${(d.width*2).toFixed(1)} m across when it breaks houses`);
  }
});
test('it faces a line that can be broken, and not a wall',()=>{
  const at=(x,z,need,o={})=>({x,z,r:.3,reach:.4,need,solid:false,...o});
  const wall={x:0,z:6,r:8,reach:8,need:20,solid:true,c:{type:'prism',y0:0,y1:5,ring:[[-8,5],[8,5],[8,7],[-8,7]]}};
  const h=bestHeading([wall,at(0,-6,.4),at(0,-12,.46),at(0,-18,.58)],{x:0,z:0,width:START,reach:28,prefer:0});
  assert.ok(Math.abs(Math.abs(h.yaw)-Math.PI)<.1,String(h.yaw));
  assert.ok(h.breaks===3 && h.beyond===1,JSON.stringify(h));
  assert.ok(bestHeading([wall],{x:0,z:0,width:START,reach:28,prefer:0}).free>20,'turns from a wall even with nothing to break');
  assert.ok(Math.abs(bestHeading([],{x:0,z:0,width:START,reach:28,prefer:1}).yaw-1)<.07,'otherwise it keeps its line');
});
test('what lies loose is the same every time, mostly small, sometimes large',()=>{
  assert.deepEqual(cellOf(3,-8),cellOf(3,-8));
  assert.notDeepEqual(cellOf(3,-8),cellOf(4,-8));
  const all=[];
  for (let i=0;i<60;i++) for (let j=0;j<20;j++) all.push(...cellOf(i,j));
  const needs=all.map(o=>(o.stone?stoneSize(o.size):brushSize(o.size)).need),share=f=>needs.filter(f).length/needs.length;
  assert.ok(share(n=>n<=small)>.55 && share(n=>n>small && n<=small*3)>.08 && share(n=>n>2)>.01,JSON.stringify([share(n=>n<=small),share(n=>n>2)]));
  assert.ok(stoneWidth(1)<=4.6);
});
test('widths read as a player says them',()=>{
  assert.equal(widthText(START),'10.6 in');
  assert.equal(widthText(.66),'26 in');
  assert.equal(widthText(2),'6.6 ft');
  assert.equal(widthText(24),'79 ft');
});
