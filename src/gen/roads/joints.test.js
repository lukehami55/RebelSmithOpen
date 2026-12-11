import test from 'node:test';
import assert from 'node:assert/strict';
import {buildNetwork} from './network.js';
import {planStructures} from './structures.js';
import {planMedians} from './medians.js';
import {past,planJoints,reachOf} from './joints.js';
import {dashRuns,joins,layoutOf} from './sections.js';
import {bridgePaths,planForm,readBridge} from './spans.js';
import {openWalks} from './walks.js';
import {overWater} from '../rails/water.js';
import {generateGround} from '../ground/index.js';
import {buildSurfaceIndex,sampleSurface} from '../../world/surface-index.js';
import {latticeSampler,TILE,HALO,DEM_STEP} from '../../data/tile-source.js';

const box=points=>[Math.min(...points.map(p=>p[0])),Math.min(...points.map(p=>p[1])),Math.max(...points.map(p=>p[0])),Math.max(...points.map(p=>p[1]))];
// Their median has a concrete barrier (HPMS median type 7, rigid), paved to the middle.
const road=(id,points,extra={})=>({id,points,cls:'motorway',service:'',link:false,oneway:1,bridge:false,level:0,surface:'',name:'',box:box(points),facts:{hpms:{median:7}},...extra});
// A cut 8 m deep; the carriageways reach it skewed, one 12 m before the other, on ground of different heights.
const cut=(x,z)=>100+(z-128)*.02-8*Math.max(0,Math.min(1,(24-Math.abs(x-128-(z-128)*.6))/10));
const twins=[road('a0',[[-400,138],[108,138]]),road('a1',[[108,138],[160,138]],{bridge:true,level:1}),road('a2',[[160,138],[700,138]]),
  road('b0',[[700,118],[150,118]]),road('b1',[[150,118],[96,118]],{bridge:true,level:1}),road('b2',[[96,118],[-400,118]])];
function tile(roads,ground) {
  const bounds=[0,0,TILE,TILE],padded=[-HALO,-HALO,TILE+HALO,TILE+HALO],side=(TILE+2*HALO)/DEM_STEP+1,heights=new Float32Array(side*side);
  for (let j=0;j<side;j++) for (let i=0;i<side;i++) heights[j*side+i]=ground(padded[0]+i*DEM_STEP,padded[1]+j*DEM_STEP);
  const dem={bounds:padded,side,step:DEM_STEP,heights},empty=['streams','woods','land','zones','pitches','pools','playgrounds','grounds','farmland','wetland','sand','golf','crossings','stops','signals','treeRows','landmarks','trees','rails','paths','parking','water','places','addresses','bridges'];
  return {key:'0,0',tx:0,tz:0,bounds,padded,seed:1,region:{biome:'midwest',arid:false,lat:45,lon:-93},dem,rawHeight:latticeSampler(dem),far:ground,imagery:null,
    vectors:{roads,buildings:[],nearBuildings:[],built:[],...Object.fromEntries(empty.map(k=>[k,[]]))}};
}

test('twin decks that end a little before one another share one skewed joint line',()=>{
  const net=buildNetwork(twins);
  planMedians(net);
  const s=planStructures(net,cut),joints=planJoints(s),[a,b]=['138','118'].map(z=>s.edges.find(e=>String(e.points[0][1])===z));
  const west=[joints.get(a).a,joints.get(b).b];
  assert.ok(west.every(j=>Math.abs(j.k)>.4 && Math.abs(j.k)<.8),`${west.map(j=>j.k)}`);
  // Each end lies on the other's line.
  assert.ok(Math.abs(past(west[0],west[1].x,west[1].z))<.2 && Math.abs(past(west[1],west[0].x,west[0].z))<.2);
  // The ground behind a joint and the deck in front of it are one surface.
  for (const j of west) for (const o of [-6,0,6]) {
    const at=t=>[j.x+j.dx*(t+j.k*o)-j.dz*o,j.z+j.dz*(t+j.k*o)+j.dx*o];
    assert.ok(Math.abs(s.height(j.edge,...at(-.05))-s.height(j.edge,...at(.05)))<.03);
  }
  assert.ok(reachOf(a)>a.half);
});

test('wheels cross staggered, skewed joints without a step, at any lane',()=>{
  const t=tile(twins,cut),out=generateGround(t),q={bounds:t.bounds,packets:out.meshes.filter(Boolean)};
  q.index=buildSurfaceIndex(q.packets,t.bounds);
  for (const z of [112.5,115,118,121,123.5,132.5,135,138,141,143.5]) {
    let y=sampleSurface(q,60,z).y,last=y;
    for (let x=60;x<196;x+=.25) {
      const g=sampleSurface(q,x,z,y);
      assert.ok(g,`hole at ${x},${z}`);
      assert.ok(Math.abs(g.y-last)<.06,`${((g.y-last)*100).toFixed(0)} cm at ${x},${z} on ${g.surface}`);
      last=y=g.y;
    }
  }
});

test('lines of a street agree where its pieces meet, and broken ones keep their rhythm',()=>{
  const two={cls:'secondary',oneway:0},net=buildNetwork([road('s',[[0,0],[300,0]],{...two,width:8,segment:'q',from:0,to:.5}),road('t',[[300,0],[600,0]],{...two,width:18,segment:'q',from:.5,to:1})]);
  const [a,b]=net.edges,A=joins(a).b,B=joins(b).a;
  assert.ok(A?.tangent && B?.tangent);
  assert.ok( Math.abs(A.tangent[0]-B.tangent[0])<1e-6);
  const yellow=(e,j)=>layoutOf(e).map((l,i)=>[l,j.match[i]]).filter(([l,m])=>l.group==='middle' && m!==null).map(([,m])=>m).sort();
  assert.deepEqual(yellow(a,A).map(v=>v.toFixed(4)),yellow(b,B).map(v=>v.toFixed(4)));
  // One transition for pavement and lines (transition test track): the narrower piece carries the whole change over its pavement's
  // taper, the wider keeps its lines where they are.
  assert.ok(A.reach>10 && B.reach===0,`${A.reach} ${B.reach}`);
  assert.equal(A.reach,a.taperB.reach);
  // Dashes of the two pieces, put on the whole segment, are one even row.
  const runs=[...dashRuns(a,0,a.length),...dashRuns(b,0,b.length).map(([p,q])=>[p+300,q+300])].filter(r=>r[1]-r[0]>3).map(r=>(r[0]+r[1])/2);
  for (let i=1;i<runs.length;i++) {const d=(runs[i]-runs[i-1])/(600/49);assert.ok(Math.abs(d-Math.round(d))<.02,`${runs.slice(i-1,i+1)}`);}
});

test('a bridge takes the form the map names, and level low bridges stay level',()=>{
  const flat=x=>x>40 && x<216?90:100,list=[road('w',[[-400,128],[40,128]],{oneway:0,cls:'secondary'}),road('m',[[40,128],[216,128]],{oneway:0,cls:'secondary',bridge:true,level:1}),road('e',[[216,128],[700,128]],{oneway:0,cls:'secondary'}),
    // A trail on the lower chord.
    road('l',[[34,130],[220,130]],{oneway:0,cls:'track',bridge:true}),road('l0',[[34,130],[0,160]],{oneway:0,cls:'track'}),road('l1',[[220,130],[250,160]],{oneway:0,cls:'track'})];
  const s=planStructures(buildNetwork(list),flat),deck=s.edges.find(e=>e.cls==='secondary'),ys=Array.from({length:40},(_,k)=>s.yAt(deck,deck.length*k/39));
  assert.ok(Math.max(...ys)-Math.min(...ys)<7.5,`${Math.min(...ys)} ${Math.max(...ys)}`);
  for (let i=2;i<ys.length;i++) assert.ok(Math.abs(ys[i]-2*ys[i-1]+ys[i-2])<.5);
  const path=bridgePaths(s).find(p=>!p.foot && p.rank>2),at=(kind,extra)=>planForm(path,readBridge(path,[{id:'f',kind,structure:'',movable:'',outer:[[38,120],[218,120],[218,136],[38,136]],holes:[],box:[38,120,218,136],...extra}]))?.form ?? null;
  assert.equal(at('bridge',{}),null);
  assert.equal(at('bridge',{structure:'truss'}),'truss');
  assert.equal(at('movable',{movable:'lift'}),'lift');
  assert.equal(at('bridge',{structure:'suspension'}),'suspension');
  assert.equal(at('covered',{}),path.left+path.right<9 && path.length<160?'covered':null);
});

test('people keep out of the roadway but may cross it',()=>{
  const at=(x,z)=>Math.abs(z)<5 || x>60 && x<130 && z>20 && z<30?'road':'ground';
  const [kept]=openWalks([[[0,-20],[0,20]]],at);
  assert.ok(kept[0][1]===-20 && kept.at(-1)[1]===20);
  const cut=openWalks([[[0,25],[200,25]]],at);
  assert.equal(cut.length,2);
  assert.ok(cut.flat().every(([x])=>x<62 || x>128));
});

test('track over open water is a bridge, and ends at the bank where the far side is gone',()=>{
  const wet=x=>x>50 && x<120,line={points:[[0,0],[200,0]],bridge:[false]},over=overWater(line,wet);
  const spans=over.points.slice(1).map((p,i)=>over.bridge[i]?p[0]:null).filter(v=>v!==null);
  assert.ok(Math.min(...spans)<54 && Math.max(...spans)>116);
  const stub=overWater({points:[[0,0],[100,0]],bridge:[false]},wet);
  assert.ok(stub.points.at(-1)[0]<56);
  assert.equal(overWater({points:[[0,0],[40,0]],bridge:[false]},wet).points.length,2);
});

test('a street runs on through a slip merge: no gore, no junction trim on it; only the slip stops short (Zachary east departure)',()=>{
  const st={cls:'secondary',facts:null};
  const net=buildNetwork([road('m1',[[-200,0],[0,0]],st),road('m2',[[0,0],[200,0]],st),road('k',[[-90,30],[-45,9],[0,0]],{...st,link:true})]);
  const m1=net.edges.find(q=>q.points[0][0]<-150 && Math.abs(q.points[0][1])<1),m2=net.edges.find(q=>q.points.at(-1)[0]>150),k=net.edges.find(q=>q.link);
  assert.ok(m1 && m2 && k);
  const node=m1.b;
  assert.ok(node.merge && !node.gore);
  assert.equal(m1.trimB,0);assert.equal(m2.trimA,0);
  assert.ok(k.trimB>0);
});

test('a one-way street reads kerb to kerb (W 12th, Kansas City); a divided street carriageway keeps its lane width (Bass Lake Rd)',()=>{
  const st={cls:'secondary',facts:{lanes:2}};
  // Asphalt 14 m across the drawn line, grass beyond; with a twin, its own 14 m band too.
  const imagery=bands=>({ndvi:(x,z)=>bands.some(c=>Math.abs(z-c)<7)?0:.5,color:()=>[90,90,90]});
  const solo=buildNetwork([road('w',[[-200,0],[200,0]],st)],imagery([0])).edges[0];
  assert.ok(solo.kerbRead && solo.half>5,`half ${solo.half}`);
  const pair=buildNetwork([road('e',[[-200,0],[200,0]],st),road('v',[[200,-17],[-200,-17]],st)],imagery([0,-17])).edges.find(q=>q.points[0][0]<0);
  assert.ok(!pair.kerbRead);
});

test('where a two-way street parts into its own carriageways its lines run on: no junction there, no trim (Camelback west of Central, int3)',async ()=>{
  const {isJunction}=await import('./network.js');
  const st={cls:'primary',facts:null,name:'Camelback'};
  const net=buildNetwork([road('w',[[-200,0],[0,0]],{...st,oneway:0}),road('e',[[0,0],[40,6],[200,7]],{...st,oneway:1}),road('v',[[200,-7],[40,-6],[0,0]],{...st,oneway:1})]);
  const e=net.edges.find(q=>q.oneway && q.points[0][0]<5),v=net.edges.find(q=>q.oneway && q.points.at(-1)[0]<5),w=net.edges.find(q=>!q.oneway);
  assert.ok(e && v && w && e.a===w.b);
  assert.ok(!isJunction(e.a));
  assert.equal(e.trimA,0);assert.equal(v.trimB,0);assert.equal(w.trimB,0);
});
