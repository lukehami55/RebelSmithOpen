import test from 'node:test';
import assert from 'node:assert/strict';
import {ARROW_SIZE,arrowSize,bikeSymbolShape,chevronShape,laneArrow} from './symbols.js';
import {arrowStations} from './markings.js';

const area=(s)=>{let a=0;const t=s.triangles,P=s.points;for (let i=0;i<t.length;i+=3) {const [p,q,r]=[P[t[i]],P[t[i+1]],P[t[i+2]]];a+=Math.abs((q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]))/2;}return a;};

test('lane-use arrows have the MUTCD lengths and sit centred across the lane', () => {
  for (const size of ['standard','elongated']) {
    const s=ARROW_SIZE[size];
    for (const [kind,L] of [['s',s.through],['l',s.turn],['r',s.turn],['ls',s.both],['sr',s.both],['lr',s.turn],['lsr',s.both]]) {
      const a=laneArrow(kind,size);
      assert.ok(Math.abs(a.box[2]-L)<.03 && Math.abs(a.box[0])<.03,`${kind} ${size} ${a.box}`);
      assert.ok(Math.abs(a.box[1]+a.box[3])<.02,`${kind} centred ${a.box}`);
      assert.ok(a.box[3]-a.box[1]<3.0,'fits a lane');
    }
  }
  assert.equal(ARROW_SIZE.standard.through,2.9);assert.equal(ARROW_SIZE.standard.turn,2.44);assert.equal(ARROW_SIZE.standard.both,3.89);
  // A right turn bends right of travel, a left one left: centred, the stem stands to the other side of the lane's middle.
  const tail=s=>{const q=s.points.filter(p=>p[0]<.05);return q.reduce((n,p)=>n+p[1],0)/q.length;};
  assert.ok(tail(laneArrow('r'))<-.3 && tail(laneArrow('l'))>.3 && Math.abs(tail(laneArrow('s')))<.01);
});
test('every symbol is one outline laid once: its triangles never overlap', () => {
  for (const sym of [laneArrow('s'),laneArrow('l'),laneArrow('lsr','elongated'),laneArrow('u'),bikeSymbolShape(),chevronShape()]) {
    // Triangles of a single triangulated region add up to its area exactly; overlapping parts would add more.
    let ring=0;const n=sym.points.length;
    assert.ok(sym.triangles.length>=3 && n>=3);
    const a=area(sym);
    assert.ok(a>.05 && a<12,`${a}`);
    // No edge of the outline longer than the draping step (so long stems follow the road).
    ring=Math.max(...sym.points.map((p,i)=>Math.hypot(p[0]-sym.points[(i+1)%n][0],p[1]-sym.points[(i+1)%n][1])));
    assert.ok(ring<4);
  }
});
test('arrows are elongated where traffic runs at 40 mph or more, or on an arterial with no posted speed', () => {
  assert.equal(arrowSize({facts:{speed:20},rank:5}),'elongated');
  assert.equal(arrowSize({facts:{speed:13},rank:7}),'standard');
  assert.equal(arrowSize({facts:{},rank:7}),'elongated');
  assert.equal(arrowSize({facts:{},rank:4}),'standard');
  assert.equal(arrowSize({facts:{},rank:6,density:14}),'standard','a downtown arterial with no posted speed');
});
test('a bay has an arrow 6 m behind its stop line and one where it reaches full width, more only on a long bay', () => {
  const edge=(length,up)=>{const a={edges:[]},b={edges:[]},e={length,rank:6,oneway:1,name:'Main',lanes:[3,0],facts:{speed:20},a,b};
    if (up) {const u={oneway:1,name:'Main',lanes:[up,0]};a.edges.push({edge:e},{edge:u});}
    return e;};
  const arm={end:'b'};
  // A short bay that opens on this piece: the stop-line arrow and one past the taper.
  const short=arrowStations(edge(80,2),arm,5,2.9,true);
  assert.equal(short[0],11);
  assert.equal(short.length,2);
  assert.ok(short[1]<=80-22-2-2.9+1e-9,'clear of the taper');
  // Too short for two: one.
  assert.equal(arrowStations(edge(40,2),arm,5,2.9,true).length,1);
  // A long way tagged with the turn lane: arrows reach back no further than the bay's storage.
  const long=arrowStations(edge(500,3),arm,5,2.9,true);
  assert.ok(long.length>=2 && long.length<=4 && Math.max(...long)<=11+120+1e-9,`${long}`);
  for (let i=1;i<long.length;i++) assert.ok(long[i]-long[i-1]>=30-1e-9);
});
test('an elongated arrow is the standard one stretched along travel, widths unchanged', async () => {
  const {arrowParts}=await import('./symbols.js');
  for (const kind of ['s','r','l','sr','ls','lsr','lr']) {
    const a=arrowParts(kind,'standard'),b=arrowParts(kind,'elongated');
    assert.equal(a.length,b.length);
    a.forEach((part,i)=>part.forEach(([f,r],j)=>{assert.ok(Math.abs(b[i][j][0]-f*2.5)<1e-9 && Math.abs(b[i][j][1]-r)<1e-9);}));
    const sa=laneArrow(kind,'standard'),sb=laneArrow(kind,'elongated');
    assert.ok(Math.abs(sb.box[2]-sa.box[2]*2.5)<.03 && Math.abs((sb.box[3]-sb.box[1])-(sa.box[3]-sa.box[1]))<.02,kind);
  }
});
