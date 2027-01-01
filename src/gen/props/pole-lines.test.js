import test from 'node:test';
import assert from 'node:assert/strict';
import {inside,poleLines,streets} from './pole-lines.js';
import {Placer} from './place.js';
import {Sink} from '../buildings/mesh.js';
import {lengthOf} from '../../core/line.js';
import {SPANS} from './spans.js';

const boxOf=p=>[Math.min(...p.map(q=>q[0])),Math.min(...p.map(q=>q[1])),Math.max(...p.map(q=>q[0])),Math.max(...p.map(q=>q[1]))];
const edge=(id,points,more={})=>({id,name:'Main Road',cls:'secondary',rank:6,half:4,density:5,rural:false,curbed:true,oneway:false,trimA:0,trimB:0,points,length:lengthOf(points),box:boxOf(points),...more});
/** What the kit draws for one tile over flat open ground where only the roads are not ground. */
function draw(edges,bounds=[0,0,256,256],{wires=null,mapped=[],lines=[],paved=()=>false,homes=[]}={}) {
  const on=(x,z)=>edges.some(e=>e.points.some((p,i)=>{
    if (!i) return false;
    const [ax,az]=e.points[i-1],[bx,bz]=p,l=(bx-ax)**2+(bz-az)**2,t=Math.max(0,Math.min(1,((x-ax)*(bx-ax)+(z-az)*(bz-az))/l));
    return Math.hypot(ax+(bx-ax)*t-x,az+(bz-az)*t-z)<e.half;}));
  const tile={bounds,origin:{x:0,z:0},height:()=>0,surfaceAt:(x,z)=>on(x,z)?'road':paved(x,z)?'parking':'ground',vectors:{buildings:homes,nearBuildings:[],utilityLines:lines.map(points=>({points,box:boxOf(points)}))},
    network:{edges},region:{biome:'midwest'},lidar:wires && {wires},structures:null};
  const put=new Placer(tile),mappedPoles=mapped.map(spot=>({spot,yaw:Math.PI/2}));
  poleLines(tile,put,{names:new Sink(),mappedPoles,roofs:[],throughRoof:()=>false,tallUnder:()=>false,lit:()=>true});
  const out={};
  for (const p of put.rows.packets()) out[p.kind]=Array.from({length:p.count},(_,i)=>[...p.data.subarray(i*12,i*12+12)]);
  const poles=['pole.line','pole.utility','pole.single','pole.tap'].flatMap(k=>out[k] ?? []);
  return {...out,poles,spans:[...(out.wire ?? []),...(out['wire.one'] ?? [])]};
}
const near=(list,x,z,r=.05)=>list.some(p=>Math.hypot(p[0]-x,p[2]-z)<r);
const far=w=>[w[0]+Math.sin(w[3])*w[6],w[2]+Math.cos(w[3])*w[6]];

test('a street broken by junctions is one line, and one that parts in two is not',()=>{
  const [line,...rest]=streets([edge('b',[[200,100],[100,100]]),edge('a',[[0,100],[100,100]]),edge('c',[[200,100],[300,100]])]);
  assert.equal(rest.length,0);
  assert.equal(line.length,300);
  const xs=line.points.map(p=>p[0]);
  assert.deepEqual(xs,xs.toSorted((a,b)=>(a-b)*Math.sign(xs[1]-xs[0])));
  assert.equal(streets([edge('a',[[0,0],[50,0]]),edge('b',[[50,0],[99,20]]),edge('c',[[50,0],[99,-20]])]).length,3);
});
test('the stretch inside a tile knows where it goes on',()=>{
  assert.deepEqual(inside([[-50,10],[300,10]],[0,0,256,256]).map(r=>[Math.round(r.from),Math.round(r.to),r.enters,r.leaves]),[[50,306,true,true]]);
  assert.deepEqual(inside([[20,10],[90,10]],[0,0,256,256]).map(r=>[r.from,r.to,r.enters,r.leaves]),[[0,70,false,false]]);
  assert.equal(inside([[10,250],[60,270],[110,250]],[0,0,256,256]).length,2);
});
test('no wire ends in the air, and poles stand at even steps beside the road',()=>{
  const {poles,spans,wire}=draw([edge('a',[[-60,100],[320,100]])]);
  assert.ok(poles.length>=6 && spans.length===poles.length-1 && wire);
  for (const w of spans) {assert.ok(near(poles,w[0],w[2]) && near(poles,...far(w)));assert.ok(w[6]>=30 && w[6]<=50,`span ${w[6]}`);}
  assert.equal(new Set(poles.map(p=>Math.sign(p[2]-100))).size,1,'one side of the road');
  assert.ok(poles.every(p=>Math.abs(p[2]-100)>4.5));
});
test('two tiles meet at one pole, whichever way each of them walks the street',()=>{
  const road=[[-60,90],[200,120],[560,131]],west=draw([edge('a',road)]),east=draw([edge('z',road.toReversed())],[256,0,512,256]);
  const at=west.poles.filter(p=>Math.abs(p[0]-256)<12);
  assert.equal(at.length,1);
  assert.ok(near(east.poles,at[0][0],at[0][2],.02),'the same spot from the other tile');
});
test('the block on a border speaks for both tiles: the line goes over it in both, or ends inside in one',()=>{
  // An empty stretch of a divided highway has no line, the built-up road on either side of it has one.
  const bare={rank:7,cls:'primary',density:0,divided:true},town=(id,points)=>edge(id,points),east=[256,0,512,256];
  const over=[town('a',[[-60,100],[150,100]]),town('b',[[150,100],[330,100]]),edge('c',[[330,100],[620,100]],bare)],w=draw(over),e=draw(over,east),at=w.poles.find(p=>Math.abs(p[0]-256)<9);
  assert.ok(at && near(e.poles,at[0],at[2],.02),'both sides of the border name one pole');
  assert.ok(e.poles.every(p=>p[0]<340),'and the line ends where the town does');
  const short=[town('a',[[-60,100],[150,100]]),edge('b',[[150,100],[330,100]],bare),edge('c',[[330,100],[620,100]],bare)];
  assert.ok(draw(short).poles.length>=3);
  assert.equal(draw(short,east).poles.length,0);
});
test('the survey decides the side, also from weak points spread along the road',()=>{
  const wires=z=>Array.from({length:9},(_,i)=>[12+i*27,z,9]);
  for (const z of [92,108]) assert.ok(draw([edge('a',[[-60,100],[320,100]])],undefined,{wires:wires(z)}).poles.every(p=>Math.sign(p[2]-100)===Math.sign(z-100)),`z ${z}`);
  // A new subdivision has none unless they are seen.
  const lane=edge('a',[[-60,100],[320,100]],{cls:'residential',rank:4,name:'Fern Court',density:14});
  const quiet=e=>draw([e],undefined,{}),shown=draw([lane],undefined,{wires:wires(92)});
  assert.ok(shown.poles.length>4 && quiet({...lane,service:''}).poles!==undefined);
});
test('mapped poles are strung where they stand and only the gaps are filled',()=>{
  const mapped=[[40,93],[80,93],[120,93]],{poles,spans}=draw([edge('a',[[-60,100],[320,100]])],undefined,{mapped});
  assert.ok(!mapped.some(([x,z])=>near(poles,x,z)),'drawn with the mapped fixtures');
  for (const [x,z] of mapped) assert.ok(spans.some(w=>Math.hypot(w[0]-x,w[2]-z)<.1 || Math.hypot(far(w)[0]-x,far(w)[1]-z)<.1));
  assert.ok(poles.length>=3);
});
test('a line that ends beside another is joined to it, and one that ends alone is guyed',()=>{
  const main=edge('a',[[-60,100],[320,100]]),side=edge('b',[[130,100],[130,230]],{name:'Side Road'}),r=draw([main,side]);
  const joints=new Map();
  for (const w of r.spans) for (const q of [[w[0],w[2]],far(w)]) {const k=q.map(v=>v.toFixed(1)).join();joints.set(k,(joints.get(k) ?? 0)+1);}
  assert.ok([...joints.values()].some(n=>n>=3),'three spans meet at the corner');
  assert.ok(r['pole.guy']?.length>=1);
  assert.ok(near(r.poles,r['pole.guy'][0][0],r['pole.guy'][0][2]));
});
test('two lines that meet at a corner share its pole',()=>{
  for (let x=40;x<200;x+=9) {
    const {poles,spans}=draw([edge('a',[[-60,100],[320,100]]),edge('b',[[x,100],[x,230]],{name:`Side Road ${x}`})]);
    for (const [i,p] of poles.entries()) for (const q of poles.slice(i+1)) assert.ok(Math.hypot(p[0]-q[0],p[2]-q[2])>6,`${x}: ${p[0]},${p[2]} by ${q[0]},${q[2]}`);
    for (const w of spans) assert.ok(near(poles,w[0],w[2]) && near(poles,...far(w)));
  }
});
test('lamps hang on the poles and reach over the road',()=>{
  const r=draw([edge('a',[[-60,100],[320,100]])]);
  for (const [x,,z,yaw] of r['pole.arm'] ?? []) assert.ok(near(r.poles,x,z) && Math.abs(z+Math.cos(yaw)*2-100)<Math.abs(z-100));
});
test('country poles stand wider apart than town poles',()=>{
  const mean=e=>{const {spans}=draw([e]);return spans.reduce((n,w)=>n+w[6],0)/spans.length;};
  assert.ok(mean(edge('a',[[-60,100],[320,100]],{rural:true,density:.2,curbed:false}))>mean(edge('a',[[-60,100],[320,100]]))*1.25);
});
test('the cables hang under the power and clear a truck',()=>{
  const low=SPANS['wire.low'];
  assert.ok(Math.min(...low.at.map(c=>c[1]))+7.62-low.sag>5.4);
});
test('a lot along the usual side sends the line over to the other one, and it meets its neighbour all the same',()=>{
  const road=[[-60,100],[560,100]],plain=draw([edge('a',road)]),side=Math.sign(plain.poles[0][2]-100);
  const paved=(x,z)=>x<235 && (z-100)*side>0,moved=draw([edge('a',road)],undefined,{paved});
  assert.ok(moved.poles.length>=5 && moved.poles.filter(p=>Math.sign(p[2]-100)===-side).length>=4);
  assert.equal(moved.spans.length,moved.poles.length-1);
  const at=moved.poles.find(p=>Math.abs(p[0]-256)<12),east=draw([edge('a',road)],[256,0,512,256],{paved});
  assert.ok(near(east.poles,at[0],at[2],.02));
});
test('homes on both sides of a street are fed, those over the way across it',()=>{
  const home=(id,x,z)=>{const outer=[[x-6,z-5],[x+6,z-5],[x+6,z+5],[x-6,z+5]];return {id,kind:'house',height:5,outer,box:boxOf(outer)};};
  const r=draw([edge('a',[[-60,100],[320,100]])],undefined,{homes:[home('n',60,78),home('s',60,122),home('far',60,175)]});
  assert.equal(r['wire.span'].length,2);
  assert.equal(new Set(r['wire.span'].map(w=>Math.sign(far(w)[1]-100))).size,2);
});
test('in town a pole stands at every corner, beside the junction and not in it',()=>{
  const n=(x,z)=>({key:`${x},${z}`,x,z}),j=n(131,100),join=(e,a,b)=>Object.assign(e,{a,b,trimA:5,trimB:5});
  const {poles}=draw([join(edge('a',[[-60,100],[131,100]]),n(-60,100),j),join(edge('b',[[131,100],[320,100]],{name:edge('a',[[0,0],[1,0]]).name}),j,n(320,100)),
    join(edge('c',[[131,100],[131,300]],{name:'Side Road',cls:'residential'}),j,n(131,300))]);
  const near=poles.filter(p=>Math.abs(p[2]-100)<9 && Math.abs(p[0]-131)<16);
  assert.ok(near.length>=1 && near.every(p=>Math.abs(p[0]-131)>4),JSON.stringify(near));
});
