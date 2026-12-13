import test from 'node:test';
import assert from 'node:assert/strict';
import {lotInterfaces} from './row-ends.js';
import {flushApproach,rectangle,storefrontWalks,reserved} from './storefront.js';
import {planAccessible} from './plan.js';
import {StallSet} from './stalls.js';
import {paintMarks} from './paint.js';

const open=()=>true;
const photo=()=>({L:105,ndvi:0});
test('fitted arc rows coexist with the storefront planner without a rectangular grid',()=>{
  const row={arc:true,stalls:[]};
  for(let k=0;k<6;k++) row.stalls.push({x:3*k,z:5,k,row});
  const plan={stalls:row.stalls,rows:[row],hatches:[],islands:[]};
  const result=lotInterfaces({},plan,{open,photo,tops:[]});
  assert.equal(result.stalls.length,6);
  assert.equal(result.rows[0].arc,true);
});
function shop(luma) {
  const reg={cx:30,cz:-25,ring:[[0,0],[60,0],[60,-50],[0,-50]]};
  return {imagery:{color(x,z) {const L=luma(x,z);return L==null?null:[L,L,L];}},
    buildingPlan:{buildings:[{id:1,kind:'bigbox',reg,f:{area:3000}}],frontage:[{id:1,door:{dirX:0,dirZ:1}}]}};
}

function crossing(x,z) {
  if (z<4 || z>13) return 105;
  if ([8,16,40,48].includes(x)) return 155;
  return x>8 && x<16 || x>40 && x<48?130:105;
}

function lot() {
  const halves=[];
  for (const v of [0,18]) for (const h of [0,1]) halves.push({module:v,v0:v+h*5.5,v1:v+(h+1)*5.5});
  const grid={c:1,s:0,theta:0,pitch:2.75,phase:0,alpha:Math.PI/2,halves};
  const rows=halves.map(({module,v0},i)=>{
    const row={grid,lot:'a',module,half:i,k0:0,k1:9,stalls:[]};
    for (let k=0;k<=9;k++) row.stalls.push({x:(k+.5)*grid.pitch,z:v0+2.75,k,lot:'a',row,fx:0,fz:i%2?-1:1,ux:1,uz:0,pitch:grid.pitch,depth:5.5});
    return row;
  });
  return {rows,stalls:rows.flatMap(r=>r.stalls),hatches:[],islands:[]};
}

test('two contrasting walks on the same wall, even when the inferred door is between them',()=>{
  const tile=shop(crossing);
  const walks=storefrontWalks(tile,open);
  assert.deepEqual(walks.map(w=>w.x).sort((a,b)=>a-b),[12,44]);
  assert.ok(walks.every(w=>w.long>=9 && w.wide>=8 && !w.lean && w.fz===1));
  assert.deepEqual(storefrontWalks(tile,()=>false),[]);
  assert.deepEqual(storefrontWalks(shop((x,z)=>crossing(x,z)===130?105:crossing(x,z)),open),[]);
  assert.deepEqual(storefrontWalks(shop(()=>null),open),[]);
});

test('a broad diagonal box reaches the row heads, a plain loading pad does not qualify',()=>{
  const tile=shop((x,z)=>z>=3 && z<=12 && x>=20 && x<=39?
    x===20 || x===39?160:128+10*Math.sin(2*Math.PI*(x+z)/1.5):105);
  const [h]=storefrontWalks(tile,open);
  assert.ok(h.lean && h.wide>18 && h.long>8);
  const p=lot();
  p.hatches.push(rectangle(32,14,0,1,2,10));
  const q=lotInterfaces(tile,p,{photo,open,tops:[]});
  assert.equal(q.hatches.length,2);
  const broad=q.hatches[1];
  assert.equal(broad.z+broad.long/2,13);
  // A grid may have read the same crossing as two differently sized pieces.
  const split=lot(),box=(x,z,long,wide)=>({...rectangle(x,z,0,1,long,wide),lot:'a'});
  split.hatches=[box(34,8.5,11,10),box(24,6.5,7,8),box(50,13,2,10)];
  const joined=lotInterfaces(tile,split,{photo,open,tops:[]});
  assert.deepEqual(joined.hatches.map(h=>[h.long,h.wide]),[[2,10],[9,19],[2,10]]);
  const plain=shop((x,z)=>z>=3 && z<=12 && x>=20 && x<=39?x===20 || x===39?160:128:105);
  assert.deepEqual(storefrontWalks(plain,open),[]);
});

test('a narrow diagonal row head needs both local stripes and neighbouring flush heads',()=>{
  const make=()=>{
    const p=lot();
    p.hatches=[18,36].map(v=>({...rectangle(28.25,5.5+v,1,0,1.5,10.7),lot:'a'}));
    return p;
  };
  const striped=(x,z)=>({L:x>=27.5 && x<29 && z>0 && z<11?140+7*Math.cos((x+z)*2*Math.PI/1.5):105});
  assert.equal(lotInterfaces({},make(),{photo:striped,open,tops:[]}).hatches.length,3);
  assert.equal(lotInterfaces({},lot(),{photo:striped,open,tops:[]}).hatches.length,0);
  assert.equal(lotInterfaces({},make(),{photo,open,tops:[]}).hatches.length,2);
});

const grove={open,tops:[{x:25,z:4},{x:25,z:24}],photo:(x,z)=>x>22 && x<27.5 && z>0 && z<29?{L:155,ndvi:.16}:photo()};
test('a repeated flush head retains the unstriped approach only on its own end',()=>{
  const row=lot().rows[0],g=row.grid;
  const h=g.halves[row.half],heads=[5.5,23.5].map(z=>rectangle(-2,z,1,0,2,10.7));
  h.first=6;h.last=8;
  assert.equal(flushApproach(row,g,heads),-1);
  assert.equal(flushApproach(row,g,heads.slice(0,1)),0);
  assert.equal(flushApproach(row,g,heads.map(q=>({...q,x:-9}))),0);
  assert.equal(flushApproach(row,g,heads.map(q=>({...q,x:29}))),1);
  h.first=12;
  assert.equal(flushApproach(row,g,heads),0);
});

test('a short hatch stops at the shared divider even if its measured edge lies inside a surveyed bay',()=>{
  const p=lot();
  p.stalls[9].byCars=true;
  p.hatches.push({...rectangle(28,5.5,1,0,2,10.7),lot:'a'});
  const q=lotInterfaces({},p,{open,photo,tops:[]});
  assert.equal(q.hatches[0].long,1.5);
  assert.equal(q.hatches[0].x,28.25);
  assert.ok(q.stalls.every(s=>!reserved(s,q.hatches)));
});

test('a shared door serves both marked walks even when neighbouring shops already have accessible stalls',()=>{
  const p=lot(),walks=[5.5,23.5].map(z=>rectangle(-5,z,1,0,10,8));
  const set=new StallSet(p.stalls);
  for (let i=0;i<6;i++) set.keep({...p.stalls[0],x:70+i*3,kind:'accessible'});
  planAccessible({set,marks:{walks}},[{x:-4,z:8,large:true,reach:60}]);
  for (const module of [0,18]) {
    const pairs=p.stalls.filter(s=>s.row.module===module && s.kind==='accessible');
    assert.equal(pairs.length,2);
    assert.ok(pairs.every(s=>s.x<10));
  }
});

test('the far side of a turning aisle can carry a continuous planted end, never on the aisle itself',()=>{
  const q={open,tops:[{x:36,z:4},{x:36,z:24}],photo:(x,z)=>grove.photo(x-11,z)};
  const road={cls:'service',points:[[30,-5],[30,35]]};
  const result=lotInterfaces({vectors:{roads:[road]}},lot(),q);
  assert.equal(result.stalls.length,40);
  assert.ok(result.islands.some(i=>i.depth>28 && i.width>5 && Math.abs(i.x-35.75)<.1));
  road.points=[[36,-5],[36,35]];
  assert.ok(lotInterfaces({vectors:{roads:[road]}},lot(),q).islands.every(i=>i.depth<12));
});

test('a matching pair of pale gravel noses needs warm interiors, dark margins and clear ground',()=>{
  const run=(colour,clearBed=open)=>{
    const p=lot();
    p.rows[0].grid.source='aisles';
    const gravel=(x,z)=>x>27.5 && x<29.25 && (z>0 && z<11 || z>18 && z<29)?
      {L:140,sat:colour,ndvi:0,warm:true}:photo();
    return lotInterfaces({},p,{open,photo:gravel,tops:[],clearBed});
  };
  const result=run(.15);
  assert.equal(result.islands.length,2);
  assert.ok(result.islands.every(i=>i.width===1.5 && !i.tree));
  assert.equal(run(.04).islands.length,0);
  assert.equal(run(.15,(x,z)=>z<15).islands.length,0);
});

test('broad crowns beside a marked crossing keep a shallow frontage nose',()=>{
  const p=lot(),tile=shop(crossing);
  const rows=p.rows.map(row=>{
    const grid={...row.grid,c:0,s:1,halves:row.grid.halves.map(h=>({...h,v0:h.v0-36,v1:h.v1-36})),phase:20};
    const r={...row,grid};
    r.stalls=row.stalls.map(s=>({...s,row:r,x:36-s.z,z:s.x+20,fx:-s.fz,fz:0,ux:0,uz:1}));
    return r;
  });
  const kerb=rectangle(30.5,19.3,0,1,1.2,10.7);
  const q=lotInterfaces(tile,{...p,rows,stalls:rows.flatMap(r=>r.stalls),islands:[kerb]},
    {open,tops:[{x:31,z:16}],photo:(x,z)=>z>13 && z<19 && x>25 && x<36?{L:72,ndvi:.3}:photo()});
  assert.ok(q.islands.some(b=>b.width===2.8 && b.depth>10 && b.z>14 && b.z<18));
  assert.ok(!q.islands.includes(kerb));
});

test('a bank registered to its own paint keeps its end bed at the fitted station',()=>{
  const p=lot(),g=p.rows[0].grid;
  for (const h of g.halves) h.read={pitch:g.pitch,phase:g.phase};
  g.phase=30;g.pitch=2.95;
  const q=lotInterfaces({},p,grove);
  assert.ok(q.islands.some(i=>i.depth>28 && Math.abs(i.x-24.75)<.1));
});

test('a continuous two-bank planter wins over short caps and ends both rows at a whole stall',()=>{
  const p=lot();
  p.islands.push(rectangle(24,5,1,0,2,4));
  const q=lotInterfaces({},p,grove);
  assert.equal(q.islands.length,1);
  assert.ok(q.islands[0].depth>28 && q.islands[0].width>5);
  assert.equal(q.stalls.length,32);
  assert.ok(q.rows.every(r=>r.k1===7 && r.stalls.every(s=>s.row===r)));
});

test('low-contrast planting needs matched trees on both banks',()=>{
  const muted={...grove,photo:(x,z)=>({L:105,ndvi:grove.photo(x,z).ndvi ? -.07 : -.15})};
  assert.ok(lotInterfaces({},lot(),muted).islands.some(b=>b.depth>28 && b.width>5));
  assert.equal(lotInterfaces({},lot(),{...muted,tops:grove.tops.slice(0,1)}).islands.length,0);
});

test('no long bed across an open aisle, a gap in the planting, or confirmed parking',()=>{
  const road={cls:'service',points:[[20,14],[30,14]]};
  const p=lot();p.stalls[9].byCars=true;
  const protectedPlan=lotInterfaces({},p,grove);
  for (const q of [lotInterfaces({vectors:{roads:[road]}},lot(),grove),
    lotInterfaces({vectors:{paths:[{cls:'footway',points:[[20,12],[30,12]]}]}},lot(),grove),
    lotInterfaces({},lot(),{...grove,photo:(x,z)=>z>11 && z<18?photo():grove.photo(x,z)}),
    protectedPlan]) {
    assert.ok(q.islands.every(i=>i.depth<12));
  }
  assert.ok(protectedPlan.stalls.includes(p.stalls[9]));
});

test('a matching pale cap needs a landscaped neighbour, and leaves the other half open',()=>{
  const p=lot();
  for (const row of p.rows.slice(0,2)) {
    const i=p.rows.length;
    const h=row.grid.halves[row.half];
    row.grid.halves.push({...h,module:36,v0:h.v0+36,v1:h.v1+36});
    const r={...row,module:36,half:i};
    r.stalls=row.stalls.map(s=>({...s,row:r,z:s.z+36}));
    p.rows.push(r);p.stalls.push(...r.stalls);
  }
  const q=lotInterfaces({},p,{...grove,photo:(x,z)=>x>24.75 && x<27.5 && z>36 && z<41.5?{L:127,ndvi:.07}:grove.photo(x,z)});
  assert.equal(q.islands.length,2);
  assert.ok(q.islands.some(b=>!b.tree && b.depth<6));
  assert.equal(q.rows[4].k1,8);
  assert.equal(q.rows[5].k1,9);
});

test('a crossing has a clear receiving passage and preserves confirmed stalls',()=>{
  const tile=shop(crossing),tops=[{x:9,z:15},{x:15,z:15}];
  const p=lot();
  p.islands.push(rectangle(12,15,0,1,2,2));
  const q=lotInterfaces(tile,p,{open,photo,tops});
  assert.equal(q.walks.length,2);
  assert.ok(q.stalls.every(s=>!reserved(s,q.walks)));
  assert.equal(q.islands.length,2);
  assert.ok(q.islands.every(i=>!reserved(i,[rectangle(12,15,0,1,4,2)])));
  const r=lot();r.rows[1].stalls[4].byCars=true;
  const protectedPlan=lotInterfaces(tile,r,{open,photo,tops});
  assert.ok(protectedPlan.stalls.includes(r.rows[1].stalls[4]));
  assert.ok(protectedPlan.walks.every(w=>w.x!==12));
});

test('a clear storefront lane excludes a secondary bank straddling its wall-side edge',()=>{
  const tile=shop((x,z)=>x>20?105:crossing(x,z));
  const row={grid:{source:'aisle',c:1,s:0,pitch:2.6,halves:[{}]},half:0,stalls:[]};
  for (let k=0;k<4;k++) row.stalls.push({x:40+2.6*k,z:4.5,fx:0,fz:1,ux:1,uz:0,pitch:2.6,depth:5.5,row,k,byCars:k===3});
  const q=lotInterfaces(tile,{rows:[row],stalls:row.stalls,islands:[],hatches:[]},{open,photo,tops:[]});
  assert.equal(q.walks.length,1);
  assert.deepEqual(q.stalls.map(p=>p.k),[3]);
});

test('a marked walk has one flush surface and two complete lines, without overlapping lettering',()=>{
  const calls=[],w=rectangle(0,0,1,0,9,6);
  paintMarks({polygon:(...args)=>calls.push(args)},{walks:[w],bars:[],arrows:[],words:[{x:0,z:0,dx:1,dz:0,lines:['FIRE LANE']}]});
  assert.equal(calls.length,3);
  for (const [,,,shape] of calls) assert.deepEqual(shape.map(p=>p[0]),[-4.5,4.5,4.5,-4.5]);
});
