import test from 'node:test';
import assert from 'node:assert/strict';
import {solid,heightAt,within,ridgeOf,ridgeLine,slopeOver,topAt,envelope} from './roof.js';
import {openPorch} from './entryplan.js';
import {area} from './poly.js';
import {openEnds,closeEnds,runBack} from './roofends.js';
import {rng} from '../../core/rng.js';

const main=solid({rect:[0,0,14,9],eave:3,slope:.5,axis:'u',type:'gable',main:true}),what=l=>openEnds(l).map(e=>e.what);
/** Returns of a roof, one to every three quarters of a metre. */
const seen=(l,[u0,v0,u1,v1],step=.75)=>{const out=[];for (let u=u0+.3;u<u1;u+=step) for (let v=v0+.3;v<v1;v+=step) {const h=topAt(l,u,v);if (h>-1e3) out.push([u,v,h]);}return out;};

test('a saltbox has one pitch, two eaves and its ridge nearer the high one',()=>{
  const s=solid({rect:[0,0,10,8],eave:3,slope:.5,axis:'u',type:'gable',lift:[0,2]});
  assert.equal(ridgeLine(s),6);assert.equal(ridgeOf(s),6);
  assert.equal(heightAt(s,5,0),3);assert.equal(heightAt(s,5,8),5);assert.equal(heightAt(s,5,6),6);
  assert.deepEqual(slopeOver(s,3),{eave:3,deep:6});assert.deepEqual(slopeOver(s,1),{eave:5,deep:2});
  assert.deepEqual(what([s]),[]);
  assert.deepEqual(slopeOver(main,1),{eave:3,deep:4.5});assert.equal(ridgeLine(main),4.5);
});

test('half a gable and a slope against a wall are found, proper ends are not',()=>{
  const wing=o=>solid({rect:[-6,0,0,9],eave:3,slope:.7,type:'shed',rise:0,parent:0,...o});
  assert.deepEqual(what([main]),[]);
  assert.deepEqual(what([main,wing()]),['sheer']);
  assert.deepEqual(what([main,wing({type:'gable',axis:'u',slope:.5})]),[]);
  // A lean-to under the gable wall.
  assert.deepEqual(what([main,solid({rect:[-3,2,0,7],eave:2.4,slope:.25,type:'shed',rise:0,parent:0})]),[]);
  // Two gables side by side, the low one falling against the wall of the tall one.
  const tall=solid({rect:[0,0,14,9],eave:6,slope:.5,axis:'u',type:'gable'}),low=solid({rect:[0,9,14,14],eave:3,slope:.5,axis:'u',type:'gable',parent:0});
  assert.deepEqual(what([tall,low]),['trap']);
});

test('half a gable gets its other half where the house goes on, a short one at an outer wall',()=>{
  const half=solid({rect:[-5,0,0,9],eave:3,slope:.7,type:'shed',rise:0,parent:0}),l=[main,half],pair=solid({rect:[-5,0,5,9],eave:3,slope:.7,axis:'v',type:'gable'}),got=closeEnds(l,seen([main,pair],[-5,0,14,9]),l,[.5]);
  assert.deepEqual(openEnds(got),[]);assert.equal(got[1].type,'gable');assert.ok(got[1].rect[2]>1,'it runs on over the main roof');
  assert.ok(Math.abs(heightAt(got[1],-4,4)-heightAt(half,-4,4))<.05,'the slope that was measured stays');
  const alone=solid({rect:[0,0,7,9],eave:3,slope:.7,type:'shed',rise:0,main:true}),box=closeEnds([alone],seen([alone],[0,0,7,9]),[alone],[.7]);
  assert.deepEqual(openEnds(box),[]);assert.deepEqual(box[0].rect,alone.rect);
});

test('a true single slope stays, and so does half of a pair of homes',()=>{
  const low=solid({rect:[0,0,6,16],eave:3,slope:.25,type:'shed',rise:0,main:true}),dots=seen([low],[0,0,6,16]);
  assert.equal(closeEnds([low],dots,[low],[.25])[0],low);
  // Nobody saw it: a roof like any other.
  assert.notEqual(closeEnds([low],[],[low],[.25])[0].type==='shed' && what(closeEnds([low],[],[low],[.25])).length,1);
  const steep=solid({rect:[0,0,6,16],eave:3,slope:.6,type:'shed',rise:0,main:true}),on=seen([steep],[0,0,6,16]);
  assert.equal(closeEnds([steep],on,[steep],[.6],u=>u>6)[0],steep);
  assert.notEqual(closeEnds([steep],on,[steep],[.6])[0],steep);
});

test('two single slopes back to back have no eave over their ridge',()=>{
  const l=[solid({rect:[0,0,12,6],eave:3,slope:.5,type:'shed',rise:1,main:true}),solid({rect:[0,6,12,10],eave:4,slope:.5,type:'shed',rise:3,parent:0})];
  assert.deepEqual(closeEnds(l,seen(l,[0,0,12,10]),l,[.5]).map(s=>s.buried),[1,3]);
});

test('a strip beside a taller wall leans on it, two measured gables of unequal height stay',()=>{
  const tall=solid({rect:[0,0,14,9],eave:6,slope:.5,axis:'u',type:'gable',main:true}),strip=solid({rect:[0,9,14,12],eave:3,slope:.5,axis:'u',type:'gable',parent:0});
  const lean=solid({rect:[0,9,14,12],eave:2.8,slope:.33,type:'shed',rise:3}),got=closeEnds([tall,strip],seen([tall,lean],[0,0,14,12]),[tall,strip],[.5]);
  assert.deepEqual(openEnds(got),[]);assert.equal(got[1].type,'shed');assert.equal(got[1].rise,3);
  const wide=solid({rect:[0,9,14,17],eave:3,slope:.5,axis:'u',type:'gable',parent:0}),pair=[tall,wide];
  assert.equal(closeEnds(pair,seen(pair,[0,0,14,17]),pair,[.5])[1],wide);
});

test('the gable end of a wing does not stand in the slope of the house: the wing runs on into it, unless the returns say otherwise',()=>{
  const house=solid({rect:[0,0,14,9],eave:3,slope:.5,axis:'u',type:'gable',main:true}),wing=o=>solid({rect:[4,9,10,14],eave:3,slope:.5,axis:'v',type:'gable',parent:0,...o}),l=[house,wing()];
  assert.deepEqual(what(l),['trap']);
  const valley=[house,wing({rect:[4,6,10,14]})];
  // Seen or not, two valleys come of it.
  for (const dots of [seen(valley,[0,0,14,14]),[]]) {const got=closeEnds(l,dots,l,[.5]);assert.deepEqual(openEnds(got),[]);assert.equal(got[1].type,'gable');assert.ok(got[1].rect[1]<6.1 && heightAt(got[1],7,8)>4.4,`${got[1].rect}`);}
  // A wing fitted a little higher than the ridge comes down to it.
  const high=[house,wing({eave:4})],low=closeEnds(high,seen([house,wing({rect:[4,4.6,10,14],eave:3.7})],[0,0,14,14]),high,[.5]);
  assert.deepEqual(openEnds(low),[]);assert.ok(ridgeOf(low[1])<=ridgeOf(house)+.01);
  // Two storeys over one stay two houses side by side.
  const tall=[house,wing({eave:6})];
  assert.equal(closeEnds(tall,seen(tall,[0,0,14,14]),tall,[.5])[1].eave,6);
});

test('whatever a fit brings, no slope is left standing in the air',()=>{
  const r=rng(77),pick=(a,b)=>a+(b-a)*r();
  let stay=0;
  for (let n=0;n<160;n++) {
    const l=[solid({rect:[0,0,pick(7,16),pick(6,12)],eave:pick(2.6,5.5),slope:pick(.3,.9),axis:r()<.5?'u':'v',type:'gable',main:true})],[,,W,D]=l[0].rect;
    for (let k=0;k<1+r()*3;k++) {const u=pick(-5,W-1),v=pick(-5,D-1);l.push(solid({rect:[u,v,u+pick(1.5,8),v+pick(1.5,8)],eave:pick(2.4,5),slope:pick(.36,1),type:r()<.7?'shed':'gable',rise:Math.floor(r()*4),axis:r()<.5?'u':'v',hip:[false,false],parent:0}));}
    // One kind may stay: a slope the survey has just so, which only a gable over its long side would close.
    const dots=n%2?seen(l,[-5,-5,20,20],1.2):[],done=closeEnds(l,dots,l,[.5]),on=s=>dots.filter(([u,v,y])=>within(s,u,v,-.05) && Math.abs(heightAt(s,u,v)-y)<.3).length>11;
    const left=openEnds(done).filter(e=>e.what==='sheer');
    assert.ok(left.every(e=>l.includes(done[e.solid]) && on(done[e.solid])),`${n} ${JSON.stringify(left)}`);stay+=left.length;
  }
  assert.ok(stay<3,`${stay} slopes stay open`);
});

test('a long slope that only a gable over its long side would close stays where the survey has it so, and gets a roof along its length where nothing speaks for it',()=>{
  const slope=solid({rect:[0,0,15,5],eave:3,slope:.4,axis:'u',type:'shed',rise:0}),close=dots=>closeEnds([slope],dots,[slope],[.4])[0],[as,free]=[close(seen([slope],[0,0,15,5])),close([])];
  assert.deepEqual([as.type,as.slope,as.rise],['shed',.4,0]);
  assert.deepEqual([free.type,free.axis],['gable','u']);assert.deepEqual(what([free]),[]);
});

test('a gable across a slope runs back until its ridge dies into the roof, or is not built',()=>{
  const hipped=solid({rect:[0,0,14,9],eave:3,slope:.5,axis:'u',type:'gable',hip:[true,true]}),set=(u,slope)=>solid({rect:[u-2.5,0,u+2.5,4.5],eave:3,slope,axis:'v',type:'gable',side:3,decor:true});
  const plain=set(7,.8);assert.equal(runBack([hipped],plain),plain);
  // Higher than the house: no higher than its ridge, and as far back as that.
  const over=runBack([hipped],set(7,.95));
  assert.ok(Math.abs(ridgeOf(over)-5.25)<.05 && over.rect[3]>4.4,`${over.rect}`);
  // Over the hip end the roof is lower where the gable would stop, and higher a little farther on.
  const end=solid({rect:[0,2,4.5,7],eave:3,slope:.8,axis:'u',type:'gable',side:2,decor:true}),long=runBack([solid({rect:[0,0,14,14],eave:3,slope:.4,axis:'u',type:'gable',hip:[true,true]})],end);
  assert.ok(long.rect[2]>4.5 && heightAt(long,long.rect[2]-.01,4.5)<3+.4*4.5+.05,`${long.rect}`);
  assert.equal(runBack([hipped],set(.6,1.2)),null);
});

test('a wing of the same eave runs to the wall of a gable, not to its rake',()=>{
  const at=(rect,o)=>solid({rect,eave:3.2,slope:.7,axis:'u',type:'gable',over:[.3,.3,.3,.3],joins:[],...o}),main=at([0,0,12,7]);
  const least=(wing,k)=>envelope([main,wing]).filter(p=>p.solid===1).reduce((m,p)=>Math.min(m,...p.poly.map(q=>q[k])),Infinity);
  // Beside the gable end of the main house the low roof reaches the wall at u=12; before its eave it still ends at the drip.
  assert.ok(Math.abs(least(at([11.9,1,16,6],{type:'flat',eave:3,slope:0}),0)-12)<.01);
  assert.ok(least(at([3,6.9,8,10],{type:'flat',eave:3.1,slope:0}),1)>7.1);
});

test('a found porch takes no rooms with it',()=>{
  const plan=back=>({front:0,door:{u:6.2,v:1.5},solids:[solid({rect:[-1,-2,6.2,5],eave:5.6,slope:.4,axis:'u',type:'gable',over:[.4,.4,.4,.4],joins:[],storeys:2}),
    solid({rect:[back,-2,8,5],eave:3,slope:.7,axis:'v',type:'gable',over:[.4,.4,.4,.4],joins:[],storeys:1})]});
  const o={year:1925,reg:{box:[-8,-2,8,5]},look:{porch:{post:'box'}},style:{},district:{}},door=[6.2,1.5];
  // A low roof before the wall stands open on its posts; one that covers the back of the house too keeps its walls.
  const shallow=plan(6.1),deep=plan(-8);
  assert.ok(openPorch(shallow,o,door) && !shallow.solids[1].walls);
  assert.ok(!openPorch(deep,o,door) && deep.solids[1].walls);
});
