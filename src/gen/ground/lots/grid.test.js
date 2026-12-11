import test from 'node:test';
import assert from 'node:assert/strict';
import {photosUnder,planGrid,straightRuns,DEPTH} from './grid.js';
import {lotField} from './field.js';
import {aisleGroups,canopyRows} from './loose.js';
import {layGrid,slotOf} from './lay-grid.js';
import {paintRows} from './paint.js';
import {seenWhole} from './whole.js';
import {smooth} from '../contour.js';

// Asphalt in one box on lawn, with painted rows: {x,z (start corner), length, depth, pitch, angle (of the row), shear (lean of the lines)}.
function picture(rows,pad) {
  const paved=(x,z)=>x>=pad[0] && x<pad[2] && z>=pad[1] && z<pad[3],lit=(x,z)=>rows.some(r=>{
    const c=Math.cos(r.angle ?? 0),s=Math.sin(r.angle ?? 0),u=(x-r.x)*c+(z-r.z)*s,v=-(x-r.x)*s+(z-r.z)*c;
    if (u<0 || u>r.length || v<0 || v>r.depth) return false;
    const k=(((u-v*(r.shear ?? 0))/r.pitch)%1+1)%1;
    return Math.min(k,1-k)*r.pitch<.28;
  });
  return {color:(x,z,out=[0,0,0])=>{const g=lit(x,z)?150:paved(x,z)?112:null;if (g===null) {out[0]=86;out[1]=112;out[2]=70;} else {out[0]=g;out[1]=g;out[2]=g-2;}return out;},
    ndvi:(x,z)=>paved(x,z)?-.05:.35,nir:()=>100,paved};
}
const box=([w,n,e,s])=>({key:'m:test',mapped:true,whole:true,polys:[{outer:[[w,n],[e,n],[e,s],[w,s]],holes:[],box:[w,n,e,s]}],box:[w,n,e,s]});
const lay=(grid,lot,window,imagery,roads=[])=>layGrid(grid,lot,{window,open:(x,z)=>imagery.paved(x,z),green:()=>false,building:()=>false,
  cut:(x,z,r)=>roads.some(q=>q.points.some(([a,b])=>Math.hypot(a-x,b-z)<r)),claims:(x,z)=>lot.polys.some(p=>x>p.box[0] && x<p.box[2] && z>p.box[1] && z<p.box[3])});

test('a painted lot is read whole: one axis, its pitch, double rows nose to nose on one spine',()=>{
  const pad=[20,20,236,150],lot=box(pad);
  // Three modules: double rows (11 m) with 7.3 m aisles between, rows running east.
  const imagery=picture([{x:30,z:31,length:190,depth:11,pitch:2.75},{x:30,z:49.3,length:190,depth:11,pitch:2.75},{x:30,z:67.6,length:190,depth:11,pitch:2.75}],pad);
  const grid=planGrid(lot,{roads:[],imagery});
  assert.equal(grid.source,'photo');
  assert.ok(Math.min(grid.theta,Math.PI-grid.theta)<.01,`axis ${grid.theta}`);
  assert.ok(Math.abs(grid.pitch-2.75)<.02,`pitch ${grid.pitch}`);
  assert.equal(Math.abs(grid.alpha-Math.PI/2)<1e-6,true);
  // Lines fall where they are painted.
  const at=30*grid.c+40*grid.s,off=((grid.phase-at)/grid.pitch%1+1)%1;
  assert.ok(Math.min(off,1-off)<.06,`phase ${grid.phase}`);
  const spines=[];
  for (const h of grid.halves) if (grid.halves.some(q=>q!==h && q.module===h.module)) spines.push(h.head>0?h.v1:h.v0);
  assert.ok(spines.length>=4,`halves ${grid.halves.length}`);
  for (const target of [36.5,54.8,73.1]) assert.ok(spines.some(v=>Math.abs(v-target)<.8),`spine at ${target}: ${spines}`);
});

test('every stall of a half-row stands on one straight line, and two tiles lay the same stalls',()=>{
  const pad=[200,20,330,110],lot=box(pad);
  const imagery=picture([{x:205,z:31,length:120,depth:11,pitch:2.75},{x:205,z:49.3,length:120,depth:11,pitch:2.75}],pad);
  const grid=planGrid(lot,{roads:[],imagery});
  const a=lay(grid,lot,[-64,-64,320,320],imagery),b=lay(grid,lot,[192,-64,576,320],imagery);
  for (const row of a.rows) {
    const v=row.stalls.map(p=>-p.x*grid.s+p.z*grid.c);
    assert.ok(Math.max(...v)-Math.min(...v)<1e-6,'one straight row');
    row.stalls.forEach((p,i)=>assert.equal(p.k,row.k0+i));
  }
  const key=p=>`${p.x.toFixed(4)},${p.z.toFixed(4)},${p.fx.toFixed(4)}`,near=list=>new Set(list.flatMap(r=>r.stalls).filter(p=>Math.abs(p.x-256)<20).map(key));
  const A=near(a.rows),B=near(b.rows);
  assert.ok(A.size>10,`${A.size} stalls by the seam`);
  assert.deepEqual([...A].sort(),[...B].sort());
});

test('slanted stalls keep their slant and lean',()=>{
  const pad=[20,20,236,120],lot=box(pad),lean=Math.tan(30*Math.PI/180);
  const imagery=picture([{x:30,z:40,length:180,depth:5.5,pitch:3.2,shear:lean},{x:30,z:58,length:180,depth:5.5,pitch:3.2,shear:lean}],pad);
  const grid=planGrid(lot,{roads:[],imagery});
  assert.equal(grid.source,'photo');
  assert.ok(Math.abs(grid.alpha-60*Math.PI/180)<4*Math.PI/180,`slant ${grid.alpha*180/Math.PI}`);
  assert.ok(Math.abs(grid.pitch-3.2)<.05,`pitch ${grid.pitch}`);
  const laid=lay(grid,lot,[-64,-64,320,320],imagery),p=laid.rows[0].stalls[0];
  assert.ok(Math.abs(Math.abs(p.fx/p.fz)-lean)<.1,`lean ${p.fx/p.fz}`);
});

test('without a photograph: rows each side of the mapped aisles, else an ordinary packing of the outline',()=>{
  const pad=[0,0,120,60],lot=box(pad),blank={color:()=>null,paved:()=>true};
  const aisle={cls:'service',service:'parking_aisle',points:[[2,30],[118,30]],box:[2,30,118,30]};
  const grid=planGrid(lot,{roads:[aisle],imagery:null});
  assert.equal(grid.source,'aisles');
  const fronts=grid.halves.map(h=>h.head>0?h.v0:h.v1).map(v=>Math.abs(v-30));
  assert.ok(fronts.length>=2 && fronts.every(d=>Math.abs(d-3.65)<.01),`fronts ${fronts}`);
  const laid=lay(grid,lot,[-64,-64,320,320],blank,[aisle]);
  assert.ok(laid.rows.length>=2 && laid.rows.every(r=>r.stalls.length>30));
  const plain=planGrid(box([0,0,120,48]),{roads:[],imagery:null});
  assert.equal(plain.source,'outline');
  // A row along each long edge facing in, one double row between, aisles in front of every row.
  assert.equal(plain.halves.length,4);
  assert.ok(plain.halves.every(h=>Math.abs(h.v1-h.v0-DEPTH)<1e-9));
});

test('rows are painted line by line on the grid, one stripe along the heads of a double row',()=>{
  const pad=[20,20,236,100],lot=box(pad);
  const imagery=picture([{x:30,z:31,length:150,depth:11,pitch:2.75}],pad);
  const grid=planGrid(lot,{roads:[],imagery}),laid=lay(grid,lot,[-64,-64,320,320],imagery);
  for (const r of laid.rows) r.grid=grid;
  const calls=[],paint={polygon:(o,dx,dz,shape)=>calls.push({o,dx,dz,shape})};
  paintRows(paint,laid.rows,new Map());
  const stalls=laid.rows.reduce((n,r)=>n+r.stalls.length,0),lines=laid.rows.reduce((n,r)=>n+r.stalls.length+1,0);
  const across=calls.filter(c=>Math.abs(c.dx*grid.c+c.dz*grid.s)>.99),along=calls.length-across.length;
  assert.equal(along,lines);
  // Two halves nose to nose share one stripe per pair of stalls.
  assert.ok(across.length<stalls*.6 && across.length>=stalls*.4,`${across.length} stripes for ${stalls} stalls`);
  // Every line stands where the grid says.
  for (const c of calls.filter(c=>c!==undefined && Math.abs(c.dx*grid.c+c.dz*grid.s)<.01)) {
    const u=c.o[0]*grid.c+c.o[1]*grid.s,k=(u-grid.phase)/grid.pitch;
    assert.ok(Math.abs(k-Math.round(k))<1e-6);
  }
});

test('unmapped paving: aisles side by side are one lot on one axis; canopies have rows beneath; unmapped paving is read from the photo only where one tile owns it',()=>{
  const runs=straightRuns([[0,0],[40,0],[80,1],[100,30],[100,80]],14);
  assert.equal(runs.length,3);
  const aisle=(z,dz)=>({id:'a'+z,cls:'service',service:'parking_aisle',points:[[0,z],[80,z+dz]],box:[0,z,80,z+dz]});
  const groups=aisleGroups([aisle(20,0),aisle(38.3,.6),aisle(56.6,-.4)],[-64,-64,320,320],()=>false,null);
  assert.equal(groups.length,1);
  const g=groups[0].grid;
  // One axis for all three, rows each side of each, nose to nose between them.
  assert.ok(Math.abs(Math.sin(g.theta))<.01);
  assert.equal(g.halves.length,6);
  assert.equal(new Set(g.halves.map(h=>h.module)).size,4);
  const [roof]=canopyRows([{id:'r',kind:'shelter',outer:[[0,0],[60,0],[60,11],[0,11]]}]);
  assert.equal(roof.grid.halves.length,2);
  assert.ok(Math.abs(roof.grid.halves[0].v1-5.5)<.01,'spine down the middle of the roof');
  const tile={bounds:[0,0,256,256]};
  assert.ok(seenWhole([40,40,120,90],tile));
  assert.ok(!seenWhole([200,40,300,90],tile));
});

test('a traced edge comes out straight with its corners kept',()=>{
  const ring=[],corners=[[0,0],[60,0],[60,40],[0,40]];
  corners.forEach((p,i)=>{const q=corners[(i+1)%4],l=Math.hypot(q[0]-p[0],q[1]-p[1]);for (let s=0;s<l;s+=1) ring.push([p[0]+(q[0]-p[0])*s/l+Math.sin(s*1.9)*.5*(i%2),p[1]+(q[1]-p[1])*s/l+Math.sin(s*1.9)*.5*(1-i%2)]);});
  const out=smooth(ring);
  for (const [x,z] of out) if (x>6 && x<54 && z<20) assert.ok(Math.abs(z)<.3,`edge ${z}`);
  assert.ok(out.some(([x,z])=>Math.hypot(x-60,z-40)<2.4),'corner kept');
});

test('the default grid memo preserves block positions, holes and survey revisions',()=>{
  const lot=box([-1,10,520,65]),A={source:'naip',survey:'geo',stamp:'2023'},B={source:'naip',survey:'backup'};
  const plan=blocks=>planGrid(lot,{roads:[],place:'survey-test',imagery:{color:()=>null,blocks:new Map(blocks)}});
  const left=[['-1,0',A],['0,0',A],['1,0',B]],right=[['-1,0',A],['0,0',B],['1,0',B]];
  const grid=plan(left);
  assert.ok(grid);
  assert.equal(plan([...left].reverse()),grid);
  assert.notEqual(plan(right),grid);
  assert.notEqual(plan([left[0],left[2]]),grid);
  assert.notEqual(plan([left[0],['0,0',{...A,stamp:'2025'}],left[2]]),grid);
  assert.notEqual(photosUnder(new Map(left),lot.box),photosUnder(new Map(right),lot.box));
  const field=blocks=>lotField({imagery:{blocks:new Map(blocks)},vectors:{roads:[]}});
  const a=field(left),b=field([['-1,0',B],left[1],left[2]]);
  assert.notEqual(a.sourceAt(0,1),b.sourceAt(0,1),'margin crosses the western block edge');
  assert.equal(a.sourceAt(1,1),b.sourceAt(1,1),'the changed block is outside this margin');
});
