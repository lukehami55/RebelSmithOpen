import test from 'node:test';
import assert from 'node:assert/strict';
import {buildNetwork} from './network.js';
import {layWear,paintLines,runsOn,SHEET} from './sections.js';
import {Paint} from './markings.js';
import {sheetAge} from '../ground/road-wear.js';

const road=facts=>buildNetwork([{id:'r',osm:7,name:'Main',points:[[0,0],[160,0]],cls:'secondary',oneway:0,level:0,facts,box:[0,0,160,0]}]).edges[0];
function sheet(edge,bounds=[-10,-20,170,20],[a,b]=[0,edge.length]) {
  const paint=new Paint(bounds,{base:()=>0,normal:()=>{}});
  paint.wear=Object.assign(new Paint(bounds,paint.field),{uv:[]});
  paintLines(paint,edge,a,b);
  return paint.wear.packet('wear');
}
const corners=p=>Array.from({length:p.position.length/3},(_,i)=>({x:p.position[i*3],z:p.position[i*3+2],u:p.uv[i*2],v:p.uv[i*2+1],k:p.color[i*4]/255,what:p.color[i*4+2],side:p.color[i*4+3]/255*16}));

test('every lane carries a ribbon measured from the middle of its own traffic',()=>{
  const list=corners(sheet(road({lanes:4}))),row=list.filter(q=>Math.abs(q.x-80)<.01);
  const middles=[...new Set(row.filter(q=>q.u===0 && q.k>0).map(q=>q.z.toFixed(1)))];
  assert.equal(middles.length,4);
  // A joint is drawn at the lane's right side: every lane says how far that is.
  for (const q of row.filter(q=>q.k>0)) assert.ok(q.side>1.2 && q.side<2.6,`side ${q.side}`);
  assert.ok(row.some(q=>q.what&SHEET.joint) && row.some(q=>!(q.what&SHEET.joint)));
  // Four lanes, four numbers: no two side by side are patched alike.
  assert.equal(new Set(row.filter(q=>q.k>0 && !(q.what&SHEET.shoulder)).map(q=>Math.floor(q.what/SHEET.lane)&3)).size,4);
});

test('a shared turn lane lies in the same mat as the lanes beside it, less driven on',()=>{
  const edge=road({lanes:4});Object.assign(edge,{centre:3.6,half:9.4});
  const row=corners(sheet(edge)).filter(q=>Math.abs(q.x-80)<.01 && q.u===0).sort((a,b)=>a.z-b.z),lanes=row.filter(q=>!(q.what&SHEET.shoulder)),middle=lanes.find(q=>Math.abs(q.z)<.3);
  assert.equal(lanes.length,5);
  assert.ok(middle && middle.k>0 && lanes.every(q=>q===middle || q.k>middle.k*2),JSON.stringify(lanes));
});

test('two tiles that share a street lay the same pattern on it',()=>{
  const edge=road({lanes:2}),at=(list,x)=>{
    // metres along the street of the pattern at x, read off the ribbon's middle row
    const row=list.filter(q=>q.u===0).sort((a,b)=>a.x-b.x),j=row.findIndex(q=>q.x>=x),a=row[j-1],b=row[j];
    return a.v+(b.v-a.v)*(x-a.x)/(b.x-a.x || 1);
  };
  const west=corners(sheet(edge,[-10,-20,90,20])),east=corners(sheet(edge,[70,-20,170,20]));
  for (const x of [75,80.5,87]) assert.ok(Math.abs(at(west,x)-at(east,x))<1e-3);
});

test('how cracked a street is goes with every corner of it, and lanes and stone stay readable beside it',()=>{
  const edge=road({lanes:4});edge.cracked=3;
  for (const q of corners(sheet(edge))) assert.ok(Math.floor(q.what/SHEET.state)===3 && !(q.what&SHEET.make) && q.what<256);
});

test('a street patched many times over is told from slabs by its state, and slabs never carry one',()=>{
  const patched=road({lanes:2}),slab=road({lanes:2,surface:'concrete'});
  Object.assign(patched,{cracked:2,patched:true});Object.assign(slab,{cracked:2,patched:true});
  assert.ok(corners(sheet(patched)).every(q=>(q.what&SHEET.make)===SHEET.slab && Math.floor(q.what/SHEET.state)===2));
  assert.ok(corners(sheet(slab)).every(q=>(q.what&SHEET.make)===SHEET.slab && !Math.floor(q.what/SHEET.state)));
});

test('a concrete street is told apart from asphalt, and the pavement\'s age is filled in afterwards',()=>{
  const slab=sheet(road({lanes:2,surface:'concrete'})),plain=sheet(road({lanes:2}));
  assert.ok(corners(slab).every(q=>(q.what&SHEET.make)===SHEET.slab));
  assert.ok(corners(plain).every(q=>!(q.what&SHEET.make)));
  const before=[...plain.color];
  sheetAge(plain,cover(.8));
  const n=plain.color.length/4;
  for (let i=0;i<n;i++) {
    assert.ok(Math.abs(plain.color[i*4+1]-204)<=2);
    for (const c of [0,2,3]) assert.equal(plain.color[i*4+c],before[i*4+c]);
  }
});
/** A cover map that says one age everywhere. */
function cover(age) {
  const size=4,data=new Uint8Array(size*size*3*4);
  for (let i=0;i<size*size;i++) data[(2*size*size+i)*4+1]=Math.round(age*255);
  return {data,size,bounds:[-20,-20,180,180]};
}

test('wear goes through where a side street comes in and nobody on the street stops, and pales out where they do',()=>{
  const roads=[{id:'w',osm:7,name:'Main',points:[[0,0],[80,0]],cls:'residential',oneway:0,level:0,facts:{},box:[0,0,80,0]},
    {id:'e',osm:8,name:'Main',points:[[80,0],[160,0]],cls:'residential',oneway:0,level:0,facts:{},box:[80,0,160,0]},
    {id:'s',osm:9,name:'Side',points:[[80,0],[80,90]],cls:'residential',oneway:0,level:0,facts:{},box:[80,0,80,90]}];
  const {edges}=buildNetwork(roads),[w,e,s]=['Main','Main','Side'].map((n,i)=>edges.filter(q=>q.name===n)[i===1?1:0]);
  const end=w.b===e.a?['b','a']:['a','b'],free=()=>true;
  assert.equal(runsOn(w,end[0],free)?.edge,e);
  assert.equal(runsOn(e,end[1],free)?.edge,w);
  for (const at of ['a','b']) assert.equal(runsOn(s,at,free),null);
  assert.equal(runsOn(w,end[0],q=>q!==e),null);
  const paint=new Paint([-10,-20,170,20],{base:()=>0,normal:()=>{}});
  paint.wear=Object.assign(new Paint(paint.bounds,paint.field),{uv:[]});
  layWear(paint,w,0,w.length,{[end[0]]:true});
  const list=corners(paint.wear.packet('wear')).filter(q=>q.u===0),at=x=>Math.max(...list.filter(q=>Math.abs(q.x-x)<.6).map(q=>q.k));
  assert.ok(at(80)>.05 && at(0)===0);
  // Another way begins there and with it another count: single marks pale out on the way to it (age none), and nothing else does.
  const green=(next)=>{
    const p=new Paint([-10,-20,170,20],{base:()=>0,normal:()=>{}});
    p.wear=Object.assign(new Paint(p.bounds,p.field),{uv:[]});
    layWear(p,w,0,w.length,{[end[0]]:next});
    const q=p.wear.packet('wear');
    sheetAge(q,cover(.8));
    return x=>q.color[4*corners(q).findIndex(c=>Math.abs(c.x-x)<.6)+1];
  };
  const other=runsOn(w,end[0],free),same={edge:{...e,osm:w.osm,phase:{...w.phase,at:80,dir:1}},out:true};
  assert.equal(green(other)(80),1);
  assert.ok(green(other)(40)>200);
  assert.ok(green(same)(80)>200);
});
