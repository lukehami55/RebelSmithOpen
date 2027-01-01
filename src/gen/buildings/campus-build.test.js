import test from 'node:test';
import assert from 'node:assert/strict';
import {site,rectangle} from '../../catalogue/existing/sample-site.js';
import {planBuildings,generateBuildings} from './index.js';
import {belowRidge,blockPitch,emitPitch,measuredPitch,outbuildingSolids,slopesTop} from './massroof.js';
import {ridgeOf,solid} from './roof.js';
import {attic,chimneys,pieces,pitchedCampus} from './campus-build.js';
import {campusWall} from './campus-kit.js';
import {campusSides} from './parts.js';
import {exposedWalls,raise,settleParts} from './parts-walls.js';
import {hydrate} from './plan.js';
import {frame} from './poly.js';
import {Sink} from './mesh.js';

function hall(name,width,depth,height,levels,year,o={}) {
  const t=site(),b={...rectangle(width,depth),kind:'university',height,levels,minHeight:0,year_built:year,start_date:String(year),name,...o};
  t.vectors.buildings=t.vectors.nearBuildings=[b];
  t.vectors.paths=[{points:[[5,-depth/2-30],[5,-depth/2-.5]]},{points:[[width/2+30,2],[width/2+.4,2]]}];
  t.buildingPlan=planBuildings(t);
  return t;
}
const top=out=>{let y=-Infinity;for (const m of out.meshes) if (m) for (let i=1;i<m.position.length;i+=3) y=Math.max(y,m.position[i]);return y;};
const NAMES=['Old Main','Baker Hall','Life Sciences Building','Hill Library','Student Union','West Residence Hall','Performing Arts Center','Recreation Center','Heating Plant','Museum of Art','Sigma Nu'];

test('every kind of university building stands at its mapped height, at every age, and twice the same',()=>{
  for (const name of NAMES) for (const year of [1912,1966,2012]) {
    const t=hall(name,name==='Sigma Nu'?30:58,name==='Sigma Nu'?16:20,name==='Sigma Nu'?9.5:13.5,3,year),p=t.buildingPlan.buildings[0];
    assert.ok(p.campus,`${name} ${year}`);
    const out=generateBuildings(t);
    assert.deepEqual(out.meta.errors,[],`${name} ${year}`);
    for (const m of out.meshes) if (m) for (const v of m.position) if (!Number.isFinite(v)) assert.fail(`${name} ${year} ${m.material}`);
    const y=top(out),h=name==='Sigma Nu'?9.5:13.5;
    // A pitched roof and its stacks stand over the mapped wall; an old heating plant has its chimney.
    assert.ok(y>h-1 && y<h+(name==='Heating Plant'?22:8),`${name} ${year}: ${y.toFixed(1)}`);
    const again=generateBuildings(hall(name,name==='Sigma Nu'?30:58,name==='Sigma Nu'?16:20,name==='Sigma Nu'?9.5:13.5,3,year)),n=o=>o.meshes.reduce((s,m)=>s+(m?.index.length ?? 0),0);
    assert.equal(n(again),n(out));
  }
});

test('the door stands where the mapped walk ends',()=>{
  for (const year of [1912,1966,2012]) {
    const t=hall('Baker Hall',58,20,13.5,3,year),d=t.buildingPlan.buildings[0].door;
    assert.ok(Math.abs(d.x-5)<.6 && Math.abs(d.z+10)<.6 && d.dirZ<-.9,JSON.stringify(d));
  }
});

test('a bell tower is a tower and a greenhouse is of glass',()=>{
  const bell=hall('Memorial Campanile',9,9,48,0,1929),out=generateBuildings(bell);
  assert.deepEqual(out.meta.errors,[]);
  assert.ok(Math.abs(top(out)-48)<2,`${top(out)}`);
  const house=generateBuildings(hall('Botany Greenhouse',30,16,5,1,1990));
  assert.deepEqual(house.meta.errors,[]);
});

test('a bell tower mapped as blocks keeps their height and gets its belfry',()=>{
  const part=(w,height)=>({...rectangle(w,w),height,minHeight:0,part:true}),t=hall('Founders Bell Tower',12,12,0,0,1931,{hasParts:true,parts:[part(12,8),part(7,41)]}),p=t.buildingPlan.buildings[0];
  assert.equal(p.campus?.use,'bell');assert.equal(p.parts ?? null,null);
  const y=top(generateBuildings(t));
  assert.ok(y>38 && y<44,`${y}`);
});

test('a ridge fitted the short way across a long hall is turned along it and stays under what the survey saw',()=>{
  const s=solid({rect:[0,0,46,21],eave:4.8,slope:.47,axis:'v',type:'gable',hip:[false,false],over:[.5,.5,.5,.5]}),obs={planes:[{pitch:25,a:0,b:.47,area:436},{pitch:25,a:.47,b:0,area:324},{pitch:25,a:-.47,b:0,area:276}]};
  assert.ok(ridgeOf(s)>15);
  const q=belowRidge(s,9.3,obs);
  assert.ok(ridgeOf(q)<9.4 && ridgeOf(q)>8);assert.equal(q.axis,'u');assert.deepEqual(q.hip,[true,true]);
  assert.equal(belowRidge(s,16,obs),s);
});

test('gables and dormers of old halls stay under the ridge and clear of each other, and no later hall has any',()=>{
  let gables=0,dormers=0;
  for (let i=0;i<24;i++) {
    const old=hall(`Hall ${i}`,46+i,15,13,3,1912,{roofShape:'gabled',id:`w${i}`}),p=hydrate(old.buildingPlan.buildings[0]),m=pitchedCampus(p,old);
    assert.ok(m,'pitched');
    const ridge=ridgeOf(m.pitch.solids[0]);
    for (const [k,a] of m.dormers.entries()) {
      gables+=Boolean(a.gable);dormers+=!a.gable;
      assert.ok(ridgeOf(a.solid)<ridge+.01,`${i}`);
      for (const b of m.dormers.slice(k+1)) if (a.s===b.s) assert.ok(Math.abs(a.c-b.c)>(a.w+b.w)/2,`${i}: ${a.c} ${b.c}`);
    }
    const late=hall(`Hall ${i}`,46+i,15,13,3,2010,{roofShape:'gabled',id:`w${i}`});
    assert.equal(pitchedCampus(hydrate(late.buildingPlan.buildings[0]),late)?.dormers.length ?? 0,0);
  }
  assert.ok(gables>8 && dormers>20,`${gables} ${dormers}`);
});
test('a slope closed against the wall beside it does not stand up as a gable over the whole long side',()=>{
  // A low hall with a wing across each end, as one survey had it: the long roof was turned round into a gable forty metres wide and twice as high.
  const ring=[[8.3,15.2],[8.3,3.5],[-8.7,3.5],[-8.7,15.2],[-21.6,15.2],[-21.6,-12.1],[21.5,-12.1],[21.5,15.2]],t=hall('Baker Hall',43,27,9,1,1938,{outer:ring,box:[-21.6,-12.1,21.5,15.2],area:978});
  const p=hydrate(t.buildingPlan.buildings[0]),q=(a,b,c,area,poly)=>({pitch:30,a,b,c,area,poly});
  p.obs={good:true,flat:false,ground:0,pitch:30,eave:6.8,ridge:11,dots:[],planes:[q(0,.6,13.29,295,[[19,-11],[13,-4],[-12,-4],[-20,-9],[-21,-11]]),q(0,-.6,9.21,196,[[13,-2],[8,3],[-21,3],[-15,-3],[12,-3]]),
    q(-.58,0,18.2,135,[[20,-1],[19,14],[14,9],[13,-4],[19,-10]]),q(.58,0,19.52,123,[[-16,-3],[-18,11],[-21,13],[-22,-7],[-19,-8]]),q(-.58,0,.87,75,[[-10,6],[-10,15],[-16,7],[-16,1],[-13,1]]),q(.57,0,2.34,58,[[14,4],[14,7],[8,14],[9,3],[14,0]]),q(0,-.6,15.53,38,[[18,15],[9,14],[14,10]])]};
  const m=measuredPitch(p,.5);
  assert.ok(m?.solids.length>2);
  for (const s of m.solids) assert.ok(ridgeOf(s)<12.5,`${s.axis} ${ridgeOf(s)}`);
});
const roofed=(rect,eave,axis,slope)=>solid({rect,eave,slope,axis,type:'gable',hip:[false,false],over:[.4,.4,.4,.4]});
test('a gable over the eaves stands on them, though a porch of the hall has a roof far lower: no blank wall over the windows',()=>{
  const main=roofed([0,0,50,14],11.5,'u',.54),porch=roofed([20,14,29,18],3.7,'v',.4),gable=solid({rect:[18,7,32,14.3],eave:11.56,slope:.62,axis:'v',type:'gable',hip:[false,false],over:[0,.35,0,0],decor:true,walls:true});gable.foot=11.5;
  const p={b:{},reg:{ring:[[0,0],[50,0],[50,14],[0,14]],frame:frame(0,0,0)}},pitch={eave:3.7,solids:[main,porch,gable]};
  const near=new Sink();
  emitPitch(near,p,0,pitch,{style:{roofCode:0,roof:[.3,.3,.3],trim:[.8,.8,.8]},code:1,colour:[.4,.2,.1],seed:1});
  for (const sink of [near]) {
    let low=0;
    for (const m of sink.output().meshes) for (let i=0;i<m.index.length;i+=3) {const [a,b,c]=[0,1,2].map(k=>Array.from(m.position.slice(m.index[i+k]*3,m.index[i+k]*3+3)));if ([a,b,c].every(q=>Math.abs(q[2]-14.3)<.02) && Math.min(a[1],b[1],c[1])<10) low+=Math.abs((b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]))/2;}
    assert.ok(low<6,`${low}`);
  }
});
test('chimneys stand on old halls with steep roofs, more of them in the Northeast, through the ridge and clear of a tower, none on later halls',()=>{
  const at=(lat,lon,i,o={})=>{const t=hall(`Hall ${i}`,40+i%30,15,13,3,o.year ?? 1912,{roofShape:i%2?'gabled':'hipped',id:`w${i}`}),p=hydrate(t.buildingPlan.buildings[0]);p.f={...p.f,region:{...p.f.region,lat,lon},seed:i*7919+3};if (o.tower) p.campus.tower=o.tower;return [p,pitchedCampus(p,t)?.pitch];};
  const share=(lat,lon)=>{let n=0;for (let i=0;i<80;i++) {const [p,m]=at(lat,lon,i),l=chimneys(p,m);n+=l.length>0;for (const [u,v,,,lo,hi] of l) {const r=ridgeOf(m.solids[0]);assert.ok(lo<r && hi>r+1 && hi<r+2);assert.ok(u>p.reg.box[0] && u<p.reg.box[2] && v>p.reg.box[1] && v<p.reg.box[3]);}}return n/80;};
  const east=share(42,-72),plains=share(42,-93);assert.ok(east>.42 && east<.78,String(east));assert.ok(plains>.12 && plains<.42,String(plains));
  for (let i=0;i<20;i++) {const [p,m]=at(42,-72,i,{year:1968});if (m) assert.equal(chimneys(p,m).length,0);}
  // On a deck they stand on it, by its edge.
  for (let i=0;i<40;i++) {
    const [p,m]=at(42,-72,i),s=m.solids[0],y=s.eave+2.5,cut=solid({...s,slope:1.2});cut.planes.push([0,0,y]);
    for (const [u,v,,,,hi] of chimneys(p,{...m,solids:[cut],deck:true})) {const d=s.axis==='u'?Math.min(v-s.span[1],s.span[3]-v):Math.min(u-s.span[0],s.span[2]-u);assert.ok(Math.abs(hi-y-2)<.01 && d>2.5/1.2 && d<3.2,`${d}`);}
  }
});
test('gables and attic windows stay under a deck on the roof, and a gentle slope gets none because it was cut steeper',()=>{
  const main=(k,deck)=>{const s=solid({rect:[-20,-9,20,9],eave:10,slope:k,axis:'u',type:'gable',hip:[true,true],hipped:true,walls:true,over:[.5,.5,.5,.5],storeys:3});if (deck) s.planes.push([0,0,deck]);return s;};
  const count=(slope,deck,was=slope)=>{
    let n=0;
    for (let seed=0;seed<160;seed++) for (const d of attic({seed,campus:{age:'old',use:'class'},reg:{frame:frame(0,0,0)}},{solids:[main(slope,deck)],...deck && {deck:true,slope:was}})) {n++;assert.ok(ridgeOf(d.solid)<(deck || 10+slope*9)+.05,`${ridgeOf(d.solid)} over ${deck}`);}
    return n;
  };
  assert.ok(count(.6)>0);
  assert.ok(count(1.3,15)>0);
  assert.equal(count(1.3,11),0);
  assert.equal(count(1.3,15,.3),0);
});
test('an arched roof is read over a gymnasium, not over a hall of classes whose hips look as round',()=>{
  const roof=name=>{const t=hall(name,60,30,12,2,1930),y=new Float32Array(40*20);for (let j=0;j<20;j++) for (let i=0;i<40;i++) y[j*40+i]=5+7*(1-(((j+.5)*1.5-15)/15)**2);
    t.lidar={year:2018,roofs:{sample:{shape:'pitched',flat:false,ground:0,eave:5,ridge:12,p95:12,pitch:25,confidence:.9,treeCover:0,points:2000,planes:[],cells:{x0:-30,z0:-15,step:1.5,cols:40,rows:20,y}}}};const b=[{...t.vectors.buildings[0]}];return planBuildings({...t,buildingPlan:null,vectors:{...t.vectors,buildings:b,nearBuildings:b}}).buildings[0];};
  assert.ok(roof('State Gymnasium').campus.vault);assert.ok(roof('National Guard Armory').campus?.vault ?? true);assert.ok(!roof('Baker Hall').campus.vault);assert.ok(!roof('Hill Library').campus.vault);
});
test('a height on the map goes to the ridge: a hall with a low eave under steep slopes keeps them, one of five storeys over a low sloped deck does not',()=>{
  const seen=(height,o={})=>{
    const t=hall('Baker Hall',50,20,height,0,1925),y=new Float32Array(36*16),top=o.top ?? 13,eave=o.eave ?? 4;
    for (let j=0;j<16;j++) for (let i=0;i<36;i++) y[j*36+i]=eave+(top-eave)*Math.max(0,1-Math.abs((j+.5)*1.5-12)/10);
    const k=(top-eave)/10,plane=b=>({a:0,b,c:top,pitch:Math.atan(k)*180/Math.PI,area:480,polygon:b>0?[[-25,-10],[25,-10],[25,0],[-25,0]]:[[-25,0],[25,0],[25,10],[-25,10]]});
    t.lidar={year:2018,roofs:{sample:{shape:'pitched',flat:false,ground:0,eave,ridge:o.ridge ?? top,p95:top,pitch:Math.atan(k)*180/Math.PI,confidence:.9,treeCover:0,points:2000,planes:[plane(k),plane(-k)],cells:{x0:-27,z0:-12,step:1.5,cols:36,rows:16,y}}}};
    const b=[{...t.vectors.buildings[0]}];return planBuildings({...t,buildingPlan:null,vectors:{...t.vectors,buildings:b,nearBuildings:b}}).buildings[0];
  };
  const low=seen(13.2);assert.equal(low.parts,undefined);assert.ok(measuredPitch(hydrate(low),0).eave<5);
  // Slopes that end far under what the map says are a deck, or were there before the hall was.
  const deck=seen(30);assert.ok(deck.parts?.solids.every(s=>!s.pitch));
});
test('a tower over the slopes does not lift them',()=>{
  const obs={good:true,flat:false,ground:0,pitch:40,eave:9,ridge:27,planes:[[1,.84],[-1,.84]].map(([s,k])=>({pitch:40,a:0,b:s*k,c:17,area:400,poly:[[-25,-s*10],[25,-s*10],[25,0],[-25,0]]}))};
  assert.ok(Math.abs(slopesTop(obs)-17)<.01);
  assert.equal(slopesTop({planes:[...obs.planes,{pitch:0,a:0,b:0,c:27,area:900,poly:[[0,0],[5,0],[5,5]]}]}),0);
});
test('a hall with slopes no roof can be fitted to is cut by its heights, not left a plain block',()=>{
  // An outline all at odd angles, half of it a tall block and half a low one, both under slopes.
  const ring=[[-30,-15],[-10,-20],[0,-6],[14,-22],[36,-10],[30,14],[10,4],[2,22],[-12,8],[-34,18]],t=hall('Baker Hall',60,30,0,0,1930),low=x=>x>2?6:0,y=new Float32Array(48*30);
  for (let j=0;j<30;j++) for (let i=0;i<48;i++) {const x=-31+(i+.5)*1.5,z=-28+(j+.5)*1.5;y[j*48+i]=13-low(x)+.5*Math.abs(z%6);}
  const plane=(a,b,c,poly)=>({a,b,c,pitch:27,area:300,polygon:poly}),planes=[plane(0,.5,12,[[-30,-15],[0,-15],[0,0],[-30,0]]),plane(0,-.5,12,[[-30,0],[0,0],[0,15],[-30,15]])];
  t.lidar={year:2018,roofs:{sample:{shape:'pitched',flat:false,ground:0,eave:12,ridge:16,p95:16,pitch:27,confidence:.9,treeCover:0,points:2000,planes,cells:{x0:-31,z0:-28,step:1.5,cols:48,rows:30,y}}}};
  const b=[{...t.vectors.buildings[0],outer:ring,box:[-34,-22,36,22],area:1400,height:0,levels:0}],s={...t,buildingPlan:null,vectors:{...t.vectors,buildings:b,nearBuildings:b}},p=planBuildings(s).buildings[0],{solids}=p.parts;
  assert.ok(p.obs.good && !p.obs.flat && !measuredPitch(hydrate(p),0));
  assert.ok(solids.length>1,'two heights, two masses');
  assert.ok(Math.max(...solids.map(s=>s.y1))-Math.min(...solids.map(s=>s.y1))>4);
});
test('a front that a low wing shares keeps the windows of all its floors over the hall: the wall is laid in pieces, not cut off at the eaves of the wing',()=>{
  const t=hall('Baker Hall',50,16,13,3,1925),p=hydrate(t.buildingPlan.buildings[0]),[u0,v0,u1,v1]=p.reg.box,q=(a,c)=>({pitch:30,a,b:0,c,area:300,poly:[[u0,v0],[u1,v0],[u1,v1],[u0,v1]]});
  p.obs={good:true,flat:false,ground:0,pitch:30,eave:10.5,ridge:15,dots:[],planes:[q(0,.57),q(0,-.57)]};
  const m=pitchedCampus(p,t),all=m.edges.length;
  assert.ok(all>=4);assert.ok(m.edges.every(e=>e.from===0),'one eave, whole walls');
  const main=m.pitch.solids[0],low=q=>solid({...q,rect:[u0,v0,u0+5,v1],eave:4,type:'flat',axis:'u',walls:true,hip:[false,false]}),cut=solid({...main,rect:[u0+5,v0,u1,v1]});
  const e=m.edges.find(e=>e.len>40),got=pieces(e,s=>{const [u]=p.reg.frame.local(...e.at(s,-.3));return u<u0+5?low(main).eave:cut.eave;});
  assert.equal(got.length,2);assert.ok(Math.abs(got.reduce((n,q)=>n+q.len,0)-e.len)<1e-6);assert.ok(Math.abs(Math.min(...got.map(q=>q.len))-5)<1.1);
  for (const q of got) for (const s of [0,q.len]) assert.ok(Math.hypot(q.at(s)[0]-e.at(q.from+s)[0],q.at(s)[1]-e.at(q.from+s)[1])<1e-6);
  assert.deepEqual(pieces(e,s=>s>20 && s<20.8?3:10).length,1,'a short dip');assert.equal(pieces(e,s=>10+s*.02).length,1,'a gentle change');
});
test('no second gable stands before a front over which the roof already ends in one',()=>{
  const gable=(short,k)=>{
    const t=hall(`Hall ${k}`,50,30,13,3,1925,{id:`w${k}`}),p=hydrate(t.buildingPlan.buildings[0]),[u0,v0,u1,v1]=p.reg.box,q=c=>({pitch:30,a:0,b:0,c,area:700,poly:[[u0,v0],[u1,v0],[u1,v1],[u0,v1]]});
    p.obs={good:true,flat:false,ground:0,pitch:30,eave:10.5,ridge:19,dots:[],planes:[q(.57),q(-.57)]};
    const L=p.reg.local,i=L.findIndex((a,i)=>Math.abs(Math.hypot(a[0]-L[(i+1)%L.length][0],a[1]-L[(i+1)%L.length][1])-(short?30:50))<1);p.campus.way={i,s:short?15:25};
    const m=pitchedCampus(p,t);assert.equal(m.pitch.solids[0].type,'gable');assert.equal(m.front.i,i);return Boolean(m.span(m.front).forward?.gable);
  };
  const all=[...Array(12).keys()];assert.ok(all.some(i=>gable(false,i)),'under the eaves');assert.ok(!all.some(i=>gable(true,i)),'under the gable');
});
test('a hall under eaves of one low storey has windows',()=>{
  const wall=y1=>campusWall({use:'class',age:'mid',scheme:.4,seed:3,floors:2,fh:4.1,pitched:true,wall:{code:1,colour:[.4,.2,.15]},stone:[.6,.57,.5],metal:[.4,.4,.4],glass:[.3,.35,.4],win:{style:2,bay:3.2}},{len:30,y0:0,y1,body:8,role:'front',ground:true,crown:true,pitched:true,main:true,door:15,long:60,glassAt:null}).fields.filter(f=>f.bay);
  assert.ok(wall(2.9).length && wall(2.9).every(f=>f.hi<=2.9));
  assert.equal(wall(2.3).length,0);
});
test('a low flat wing before a taller hall has a row of windows; that of a stage stays bare but for its glass doors',()=>{
  for (const age of ['old','mid','new']) for (const H of [2.9,3.2,3.6,4]) {
    const glass=(use,o)=>campusWall({use,age,scheme:.4,seed:3,floors:3,fh:4.1,wall:{code:1,colour:[.4,.2,.15]},stone:[.6,.57,.5],metal:[.4,.4,.4],glass:[.3,.35,.4],win:{style:2,bay:3.2}},{len:30,y0:0,y1:H,body:H,role:'side',ground:true,crown:true,main:false,door:null,long:60,glassAt:null,...o}).fields.filter(f=>f.bay);
    const w=glass('class');
    assert.ok(w.length && w.every(f=>f.lo>=0 && f.hi<=H),`${age} ${H}`);
    assert.equal(glass('arts').length,0,`${age} ${H}`);
    assert.ok(glass('arts',{main:true,role:'front',door:15}).every(f=>f.a>4 && f.b<26),`${age} ${H}`);
    // A plant: small windows high in the wall, a door, a door for goods; nothing over another.
    for (const len of [19,30,48]) for (const door of [3,len/2,len-3]) {
      const l=campusWall({use:'plant',age,scheme:.4,seed:3,floors:2,fh:4.1,wall:{code:1,colour:[.4,.2,.15]},stone:[.6,.57,.5],metal:[.4,.4,.4],glass:[.3,.35,.4],win:{style:2,bay:3.2}},{len,y0:0,y1:H,body:H,role:'front',ground:true,crown:true,main:true,door,long:60,glassAt:null}).fields,g=l.filter(f=>f.bay),area=g.reduce((s,f)=>s+(f.b-f.a)*(f.hi-f.lo),0);
      assert.ok(g.length>2 && area<len*H*.4,`${len} ${door} ${area}`);
      assert.ok(Math.abs(l.reduce((s,f)=>s+(f.b-f.a)*(f.hi-f.lo),0)-len*H)<.1,`${len} ${door} ${H}`);
    }
  }
});
test('windows of a hall stand in fields a floor high at least: the wall draws none in a lower one',()=>{
  const miss=new Map();
  for (const use of ['class','main','hall','lab','library','union','rec','arts','museum','plant']) for (const age of ['old','mid','new']) for (const modern of age==='new'?[null,'slab','frame','plain']:[null]) for (const n of [1,2,3,5]) for (const scheme of [.1,.45,.9]) for (const H of [3,4.4,6.2,8,11,15.5]) for (const o of [{role:'front',main:true,door:17},{role:'side',main:false,door:null},{role:'side',main:false,door:null,open:true}]) for (const foot of use==='rec' && age!=='old'?[null,{code:1,colour:[.3,.3,.3]}]:[null])
    for (const f of campusWall({use,age,scheme,seed:3,floors:n,fh:4.1,modern,foot,wall:{code:1,colour:[.4,.2,.15]},stone:[.6,.57,.5],metal:[.4,.4,.4],glass:[.3,.35,.4],win:{style:2,bay:3.2}},{len:36,y0:0,y1:H,body:H,ground:true,crown:true,long:60,glassAt:null,...o}).fields) if (f.bay && (f.hi-f.lo)/f.fh<.98) miss.set([use,age,modern].join(),[n,scheme,H,o.role,f.style,f.lo,f.hi,f.fh].map(v=>+v || v).join());
  assert.deepEqual([...miss],[]);
});
test('a garage has the roof the survey saw, but where the survey met something of several storeys it stays a garage',()=>{
  const of=eave=>{const up=eave+1.5;return outbuildingSolids({kind:'garage',front:0,f:{area:36,seed:7},district:{pitch:.5,hip:0},reg:{orthogonal:true,local:[[-3,-3],[3,-3],[3,3],[-3,3]]},
    obs:{good:true,flat:false,ground:0,pitch:27,eave,ridge:up,dots:[],planes:[{pitch:27,a:0,b:.5,c:up,area:18,poly:[[-3,-3],[3,-3],[3,0],[-3,0]]},{pitch:27,a:0,b:-.5,c:up,area:18,poly:[[-3,0],[3,0],[3,3],[-3,3]]}]}});},high=l=>Math.max(...l.map(s=>s.eave));
  assert.ok(Math.abs(high(of(3.4))-3.3)<.35,`${high(of(3.4))}`);
  assert.equal(high(of(12)),2.6);
});
test('nor over a block of flats, whose wings are set to one eave and closed once more',()=>{
  const ring=[[-15.2,-7.2],[-15.2,-15.4],[8.8,-15.4],[8.8,-4.9],[-2.4,-4.9],[-2.4,.5],[23.3,.5],[23.3,7.8],[20.9,7.8],[20.9,13.1],[1.9,13.1],[1.9,11.2],[-15.2,11.2],[-15.2,3.6],[-17.7,3.6],[-17.7,-7.2]];
  const t=hall('Elm Court',41,28.5,9,3,1990,{outer:ring,box:[-17.7,-15.4,23.3,13.1],area:750}),p=hydrate(t.buildingPlan.buildings[0]),q=(a,b,c,area,poly)=>({pitch:22,a,b,c,area,poly});
  p.obs={good:true,flat:false,ground:0,pitch:22.5,eave:8.4,ridge:10.9,dots:[],planes:[q(0,-.41,12.78,152,[[7,11],[-14,10],[-15,9],[-10,5],[13,6],[17,10],[14,11]]),q(0,.41,8.13,129,[[1,6],[-7,5],[-2,1],[20,0],[20,2],[18,4],[9,5]]),q(0,.4,14.69,103,[[-9,-9],[-15,-14],[-13,-15],[7,-15],[3,-10]]),
    q(.41,0,14.89,91,[[-14,9],[-16,3],[-16,-7],[-15,-13],[-10,-9],[-9,-5],[-9,2],[-12,7]]),q(-.41,0,7.2,67,[[-9,4],[-9,-8],[-7,-9],[-3,-5],[-3,0],[-7,4]]),q(0,-.41,6.15,57,[[-1,-6],[-3,-6],[-7,-9],[4,-10],[8,-6]])]};
  p.parts=null;const m=blockPitch(p,0);
  assert.ok(m?.solids.length>2);
  for (const s of m.solids) {const w=s.rect[2]-s.rect[0],d=s.rect[3]-s.rect[1];assert.ok(ridgeOf(s)<12.3);assert.ok(s.type!=='gable' || Math.max(w,d)<Math.min(w,d)*2 || (s.axis==='u')===(w>d),`turned round: ${s.rect.map(Math.round)}`);}
});

test('a low storey all alone on a high roof is a room for machines: panels and louvres, no windows; what reaches the ground or stands low is not',()=>{
  const box=(id,x0,z0,x1,z1,y0,y1)=>({id,ring:[[x0,z0],[x1,z0],[x1,z1],[x0,z1]],holes:[],y0,y1,shape:'flat',rh:0,wallF:{},roofF:{}});
  const huts=(...solids)=>{const list=settleParts(raise(solids.map(s=>({...s,area:(s.ring[1][0]-s.ring[0][0])*(s.ring[2][1]-s.ring[1][1]),box:[...s.ring[0],...s.ring[2]]})))),walls=exposedWalls(list);campusSides(list,walls);return [...new Set(walls.flatMap(w=>w.spans.map(q=>q.hut?list[w.solid].id:null)).filter(Boolean))];};
  const hall=h=>box('hall',0,0,50,30,0,h);
  assert.deepEqual(huts(hall(12),box('top',10,8,35,20,12,15.5)),['top']);
  assert.deepEqual(huts(hall(4),box('top',10,8,35,20,4,7.5)),[],'over one low storey');
  assert.deepEqual(huts(hall(12),box('top',10,8,35,20,12,20)),[],'two storeys of it');
  assert.deepEqual(huts(hall(12),box('wing',50,0,70,30,0,15.5)),[],'stands on the ground');
  assert.deepEqual(huts(hall(12),box('top',5,2,45,28,12,15.5)),[],'a whole floor');
  const brick={code:1,colour:[.4,.2,.15]},look=(age,seed)=>({use:'class',age,scheme:.4,seed,floors:3,fh:4.1,wall:brick,stone:[.6,.57,.5],metal:[.4,.4,.4],glass:[.3,.35,.4],win:{style:2,bay:3.2}});
  const wall=(age,seed,hut,o={})=>campusWall({...look(age,seed),...o},{len:25,y0:12,y1:15.5,body:12,role:'side',ground:false,crown:true,main:false,door:null,long:50,glassAt:null,hut,side:{y0:12,y1:15.5,ground:false,len:25}});
  for (const age of ['mid','new']) for (let seed=0;seed<40;seed++) {
    const w=wall(age,seed,true);
    assert.ok(w.fields.every(f=>f.style==null));assert.equal(w.louvres.length,3);
    assert.ok(w.louvres.every((l,i)=>l.a>0 && l.b<25 && l.lo>12 && l.hi<15.5 && !(w.louvres[i+1]?.a<l.b)));
    assert.equal(w.fields[0].code===brick.code,seed%5===0);
  }
  assert.deepEqual(wall('old',3,true),wall('old',3,false));assert.deepEqual(wall('new',3,true,{town:true}),wall('new',3,false,{town:true}));
});
