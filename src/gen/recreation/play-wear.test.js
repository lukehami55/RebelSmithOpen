import test from 'node:test';
import assert from 'node:assert/strict';
import {rng} from '../../core/rng.js';
import {makeFrame} from './geometry.js';
import {planPlayground} from './plan-playground.js';
import {planStructure} from './plan-structure.js';
import {gamePaint} from './play-paint.js';
import {Paint} from './builder.js';
import {buildBorder} from './build-edges.js';
import {playWear} from './play-wear.js';
import {playPieces} from './pieces-play.js';
import {triangles} from './model.js';

const f=makeFrame(0,0,1,0,16,12);
const pad={frame:f,shape:{outer:f.rect(-16,-12,16,12),holes:[]},area:768,
  finish:'woodchips',zones:[],hues:{},blobs:[],mapped:[],region:{}};

test('foot drag follows the rotated seats and stops at hard surfaces or a hole',()=>{
  const points=[],paint={worn:q=>points.push(q)};
  const bed={...pad.shape,finish:'woodchips'};
  const fixture={pieces:[{kind:'play.swingBay',x:0,z:1,sx:1.25,yaw:Math.PI/2}],wear:.7,regions:[bed]};
  playWear(fixture,paint);
  assert.equal(points.length,2);
  assert.ok(points.every(p=>Math.abs(p.x-.09)<1e-6 && p.strength>0 && p.strength<1));
  assert.ok(Math.abs(points[0].z-2)<1e-6 && Math.abs(points[1].z)<1e-6);
  bed.finish='rubber-black';playWear(fixture,paint);
  assert.equal(points.length,2);
  bed.finish='playsand';bed.holes=[f.rect(-.5,-.4,.5,.4)];
  playWear(fixture,paint);
  assert.equal(points.length,3);
  assert.ok(Math.abs(points[2].z-2)<1e-6);
});

test('loose chips stay out of access strips and have only one owner across a tile edge',()=>{
  const ring=pad.shape.outer,options={ring,style:'timber',chips:true};
  const count=(bounds,extra={})=>{
    const chips=[];
    buildBorder({...options,...extra},{tile:{bounds,height:()=>0},build:{box(){},quad(...q){chips.push(q);}}});
    return chips;
  };
  const all=[-20,-20,20,20],chips=count(all);
  assert.ok(chips.length>0 && chips.length<=48);
  assert.ok(chips.every(q=>q.at(-1)===12));
  assert.equal(chips.length,count([-20,-20,0,20]).length+count([0,-20,20,20]).length);
  assert.equal(count(all,{chips:false}).length,0);
  assert.equal(count(all,{access:[{points:[...ring,ring[0]],half:.45}]}).length,0);
});

test('the faint approach to a ladder ends before a cut across the bed',()=>{
  const points=[],paint={worn:q=>points.push(q)};
  const bed={outer:pad.shape.outer,holes:[f.rect(-3,-6,3,-5)],finish:'woodchips'};
  playWear({pieces:[{kind:'play.steelSlide',x:0,z:0,yaw:0}],wear:.7,regions:[bed]},paint);
  const path=points.filter(q=>q.z<0);
  assert.ok(path.length>1 && path.every(q=>q.z>-4));
  assert.ok(points.at(-1).z>4 && points.at(-1).strength>path[0].strength);
});

test('school paint wears through at the middle and leaves ordinary sport lines alone',()=>{
  const paint=new Paint({bounds:[-40,-40,40,40],height:()=>0});
  const games=[{kind:'squares',frame:f.shift(0,0,2.5,2.5)}];
  const lines=gamePaint(games);
  assert.deepEqual(lines,gamePaint(games));
  assert.notEqual(lines[0].wear,gamePaint([{kind:'squares',frame:f.shift(20,0,2.5,2.5)}])[0].wear);
  for (const q of lines) paint.add(q);
  const uv=paint.packet().uv.filter((x,i)=>i%2===0);
  assert.ok(Math.max(...uv)<0 && Math.max(...uv)-Math.min(...uv)>.07);
  paint.line({points:[[0,0],[0,2]],wear:.2});
  assert.ok(Math.abs(paint.packet().uv.at(-2)-.2)<1e-5);
});

test('the galvanized row follows a measured beam, keeping four or six seat centres',()=>{
  for (const bays of [2,3]) {
    const beam={equipment:'swing',x:0,z:0,ux:1,uz:0,long:3.4*bays,hue:'grey'};
    const plan=planPlayground({...pad,mapped:[beam]});
    const row=plan.pieces.filter(p=>p.kind.startsWith('play.swing'));
    assert.equal(row.length,bays);
    assert.equal(row.at(-1).kind,'play.swingPipeEnd');
    assert.ok(row.slice(0,-1).every(p=>p.kind==='play.swingPipe'));
    for (const p of row.slice(1)) assert.ok(Math.abs(p.x-row[row.indexOf(p)-1].x-3.4)<1e-5);
    assert.ok(planPlayground({...pad,mapped:[{...beam,hue:'blue'}]}).pieces.some(p=>p.kind==='play.swingBay'));
  }
});

test('metal chute preserves a measured slide axis and a coloured chute keeps the plastic kit',()=>{
  const slide={equipment:'slide',x:0,z:0,ux:1,uz:0,long:4.5,short:.72,hue:'silver'};
  const p=planPlayground({...pad,mapped:[slide]}).pieces.find(p=>p.kind==='play.steelSlide');
  assert.ok(p);
  assert.ok(Math.abs(p.yaw-Math.PI/2)<1e-6);
  assert.ok(Math.abs(p.x+p.sz*4.18/2)<1e-6);
  assert.ok(planPlayground({...pad,mapped:[{...slide,hue:'red'}]}).pieces.some(q=>q.kind==='play.slideWave'));
});

test('generous sites connect high decks without adding a roof beneath shade',()=>{
  for (let i=1;i<25;i++) {
    const plan=planStructure({decks:5,linked:true,random:rng(i)});
    assert.ok(plan.bridges.length);
    assert.ok(plan.decks.filter(d=>d.roof).length>=2);
    const shade=planStructure({decks:5,linked:true,shaded:true,random:rng(i)});
    assert.ok(shade.decks.every(d=>!d.roof));
  }
});

test('open chain ribbons, steel rows and metal slide fit existing visibility and geometry budgets',()=>{
  const p=playPieces((g,r)=>({g,r}));
  for (const [name,budget] of [['swingBay',1300],['swingToddler',1820],['swingPipe',1200],['swingPipeEnd',1400],['steelSlide',1060]]) {
    const {g,r}=p['play.'+name];
    assert.equal(r,220);assert.ok(triangles(g)<=budget,name+' '+triangles(g));
    assert.ok(g.attributes.position.array.every(Number.isFinite));
    if (name==='steelSlide') continue;
    const uv=g.attributes.uv;
    let links=0;
    for (let i=0;i<uv.count;i++) if (uv.getY(i)>1.38 && uv.getY(i)<1.5) {
      assert.ok(Math.abs(Math.abs(uv.getX(i))-.013)<1e-6);links++;
    }
    assert.equal(links,64);
  }
});
