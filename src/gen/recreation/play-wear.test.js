import test from 'node:test';
import assert from 'node:assert/strict';
import {makeFrame} from './geometry.js';
import {planPlayground} from './plan-playground.js';
import {playPieces} from './pieces-play.js';
import {triangles} from './model.js';

const f=makeFrame(0,0,1,0,16,12);
const pad={frame:f,shape:{outer:f.rect(-16,-12,16,12),holes:[]},area:768,
  finish:'woodchips',zones:[],hues:{},blobs:[],mapped:[],region:{}};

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
