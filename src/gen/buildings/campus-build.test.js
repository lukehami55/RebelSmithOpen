import test from 'node:test';
import assert from 'node:assert/strict';
import {site,rectangle} from '../../catalogue/existing/sample-site.js';
import {planBuildings,generateBuildings} from './index.js';
import {belowRidge,blockPitch,decksBetween,hallRoof,leaning,measuredPitch,notArched,outbuildingSolids,pitchRefused,stepped} from './massroof.js';
import {blocksSeen,massParts} from './masses.js';
import {area,frame,inside} from './poly.js';
import {heightAt,ridgeOf,solid,within} from './roof.js';
import {eaveRuns,pitchedCampus,towersOver,weighedEnds} from './campus-build.js';
import {hydrate} from './plan.js';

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
test('the end of a roof is a hip where the heights there fall away, and as it was traced where they do not',()=>{
  const roof=hip=>solid({rect:[-20,-7,20,7],eave:9,slope:.7,axis:'u',type:'gable',hip,hipped:hip[0] || hip[1],walls:true,over:[.5,.5,.5,.5]}),frame={local:(x,z)=>[x,z]};
  const seen=hip=>{const s=roof(hip),y=[];for (let j=0;j<7;j++) for (let i=0;i<20;i++) y.push(1+heightAt(s,-19+i*2,-6+j*2));return {x0:-20,z0:-7,step:2,cols:20,rows:7,y};};
  const ends=(drawn,hip,tag,blank=false)=>{const cells=seen(hip);if (blank) cells.y.fill(NaN);return weighedEnds({obs:{good:true,cells},b:{roofShape:tag},reg:{frame}},[roof(drawn)],1)[0].hip;};
  for (const hip of [[true,true],[true,false],[false,true],[false,false]]) for (const tag of [undefined,'gabled','hipped']) {assert.deepEqual(ends([false,false],hip,tag),hip);assert.deepEqual(ends([true,true],hip,tag),[true,true]);}
  // Nothing seen at the ends: as it was.
  assert.deepEqual(ends([true,false],[false,false],'gabled',true),[true,false]);
  // One end under trees goes with the other.
  const half=seen([true,true]);
  for (let n=0;n<half.y.length;n++) if (n%20<5) half.y[n]=NaN;
  assert.deepEqual(weighedEnds({obs:{good:true,cells:half},b:{},reg:{frame}},[roof([false,false])],1)[0].hip,[true,true]);
  assert.deepEqual(weighedEnds({obs:{good:true,cells:seen([true,true])},b:{},reg:{frame},campus:{age:'new'}},[roof([false,false])],1)[0].hip,[false,false],'a hall of today');
  // Not where another roof stands against that end.
  const wing=solid({rect:[-34,-12,-20,12],eave:9,slope:.5,axis:'v',type:'gable',hip:[false,false],walls:true,over:[.5,.5,.5,.5]});
  assert.deepEqual(weighedEnds({obs:{good:true,cells:half},b:{},reg:{frame}},[roof([false,false]),wing],1)[0].hip,[false,true]);
});
test('towers over the sloped roof of an old hall stand where the survey met them, and trees over it make none',()=>{
  const roof=solid({rect:[0,0,60,16],eave:10,slope:.6,axis:'u',type:'gable',hip:[false,false],walls:true,over:[.5,.5,.5,.5]}),ring=[[0,0],[60,0],[60,16],[0,16]],frame={local:(x,z)=>[x,z],world:(u,v)=>[u,v]};
  const seen=(over,{age='old',tree=.02,greek=false}={})=>{
    const y=[];for (let j=0;j<8;j++) for (let i=0;i<30;i++) {const x=1+i*2,z=1+j*2;y.push(100+(over(x,z) || heightAt(roof,x,z)));}
    return towersOver({obs:{good:true,tree,ground:100,cells:{x0:0,z0:0,step:2,cols:30,rows:8,y}},reg:{frame,ring},b:{outer:ring},campus:{age,greek}},[roof],100);
  };
  assert.equal(seen(()=>0).length,0);
  // One at each end of the front, of different heights: neither stands far over all the rest.
  const two=seen((x,z)=>z<7 && (x<7?28:x>53?24:0));
  assert.deepEqual(two.map(t=>[Math.round(t.top),t.flat]).sort((a,b)=>a[0]-b[0]),[[24,true],[28,true]]);
  for (const t of two) {
    assert.ok(t.w>5 && t.w<8 && t.d>5 && t.d<8,`${t.w} ${t.d}`);
    assert.deepEqual(t.out,[false,t.x>30,true,t.x<30],'it stands in the walls of its corner');
  }
  const [mid]=seen((x,z)=>x>26 && x<34 && z>4 && z<12?30:0);
  assert.ok(Math.abs(mid.x-30)<1 && Math.abs(mid.z-8)<1 && !mid.out.some(Boolean));
  // Returns at every height, a long upper floor, a small step, a chimney, a hall of today, a roof under trees.
  assert.equal(seen((x,z)=>x>26 && x<34 && z<7?[29,18,24,21,33,26.5][(x*3+z*5)%6|0]+x*.9:0).length,0,'crowns');
  const crown=[[37.7,30.8,30.9,27.2],[34,31.5,29.1,25],[28.6,26,24.7,19]],leaning=(x,z)=>x<8 && z<6?crown[(z-1)/2][(x-1)/2]:0,stages=(x,z)=>x<8 && z<6?[[24,24.1,30,24],[30,30.1,30,24.2],[24.1,24,24,24]][(z-1)/2][(x-1)/2]:0;
  assert.equal(seen(leaning).length,0,'a crown over the corner');
  assert.equal(seen(stages).length,1,'a tower of two stages there');
  assert.equal(seen((x,z)=>x>20 && x<44 && z>4 && z<12?24:0).length,0,'a floor set back');
  assert.equal(seen((x,z)=>x>26 && x<34 && z>4 && z<12?17:0).length,0);
  assert.equal(seen((x,z)=>x===31 && z===7?26:0).length,0);
  assert.equal(seen((x,z)=>x>26 && x<34 && z<5?16.5:0).length,0,'a stair head, no higher than the ridge behind it');
  for (const o of [{age:'new'},{tree:.4},{greek:true}]) assert.equal(seen((x,z)=>x>26 && x<34 && z>4 && z<12?30:0,o).length,0);
});

/** A building of 40 by 16 m as the survey met it: `met` (u, v) -> height over the ground. */
function metRoof(met,o={}) {
  const ring=rectangle(40,16).outer,cells={x0:-20,z0:-8,step:1,cols:40,rows:16,y:[]},plane=(a,b,c,poly,area)=>({a,b,c,poly,area,pitch:Math.atan(Math.hypot(a,b))*180/Math.PI});
  for (let j=0;j<16;j++) for (let i=0;i<40;i++) cells.y.push(100+met(-19.5+i,-7.5+j));
  return {kind:'school',b:{outer:ring,holes:[],height:30,area:640,...o.b},f:{area:640,height:30,levels:0,x:0,z:0},reg:{ring,local:ring,orthogonal:true,box:[-20,-8,20,8],frame:frame(0,0,0)},
    obs:{good:true,flat:false,tree:0,ground:100,eave:8,ridge:14.4,pitch:38.7,cells,planes:[plane(0,.8,14.4,[[-20,-8],[20,-8],[20,0],[-20,0]],410),plane(0,-.8,14.4,[[-20,0],[20,0],[20,8],[-20,8]],410)],...o.obs},massing:{},finish:{},district:{},...o.p};
}

test('where the survey shows slopes the roof is pitched, whatever height the map gives a spire, for a school or a chapel as for a hall',()=>{
  const gable=(u,v)=>14.4-.8*Math.abs(v);
  for (const p of [{},{kind:'apartment'},{kind:'civic'},{kind:'office',campus:{age:'old'}}]) {
    const r=metRoof(gable,{p}),roof=hallRoof(r);
    assert.equal(pitchRefused(r),false,JSON.stringify(p));
    assert.ok(Math.abs(roof.at(0,0)-14.4)<1 && Math.abs(roof.at(0,7)-8.8)<1,`${roof.at(0,0)} ${roof.at(0,7)}`);
  }
  // Without cells the traced planes answer. Of an office or a warehouse the map's word still holds.
  assert.equal(pitchRefused(metRoof(gable,{obs:{cells:null}})),false);
  for (const kind of ['office','warehouse']) assert.equal(pitchRefused(metRoof(gable,{p:{kind}})),true);
  // A level roof with a few slopes over it (units, a sloping parapet) and a roof the survey calls flat stay level.
  assert.equal(pitchRefused(metRoof((u,v)=>Math.abs(u)<4 && Math.abs(v)<3?14:12)),true);
  assert.equal(pitchRefused(metRoof(gable,{obs:{flat:true}})),true);
});

test('blocks at two heights are no slope, and an arch is one only where that is nearer',()=>{
  const r=metRoof(u=>u<0?6:17),m=massParts(r.b,r.reg,r.obs,inside,0,true);
  assert.ok(m && blocksSeen(m,r.obs,r.reg.frame,()=>11,inside));
  const g=metRoof((u,v)=>14.4-.8*Math.abs(v)),vault={rect:[-20,-8,20,8],along:1,eave:8,top:14.4,rest:null},arch=metRoof((u,v)=>8+6.4*Math.sqrt(1-(v/8)**2));
  const n=massParts(g.b,g.reg,g.obs,inside,0,true);
  assert.ok(!n || !blocksSeen(n,g.obs,g.reg.frame,hallRoof(g).at,inside));
  for (const along of [0,1]) assert.equal(notArched(g,{...vault,along},hallRoof(g)),true);
  assert.equal(notArched(arch,{...vault,along:0},hallRoof(g)),false);
});

for (const slope of [.7,.24]) test(`a pitched roof goes round a court, never over it, at a slope of ${slope}`,()=>{
  const court=[[-8,-3],[8,-3],[8,3],[-8,3]],ring=rectangle(60,40).outer,cells={x0:-30,z0:-20,step:1,cols:60,rows:40,y:[]};
  const big=court.map(([u,v])=>[u*2,v*3]),y=(u,v)=>{const d=Math.min(30-Math.abs(u),20-Math.abs(v)),e=Math.max(Math.abs(u)-16,Math.abs(v)-9);return e<0?NaN:8+slope*Math.max(0,Math.min(d,e));};
  for (let j=0;j<40;j++) for (let i=0;i<60;i++) cells.y.push(100+y(-29.5+i,-19.5+j));
  const side=(a,b,c,poly)=>({a,b,c,poly,area:200,pitch:Math.atan(slope)*57.3}),r=metRoof(()=>0,{b:{outer:ring,holes:[big],height:10,area:1824},p:{kind:'civic',f:{area:1824,height:10,levels:0,x:0,z:0},reg:{ring,local:ring,orthogonal:true,box:[-30,-20,30,20],frame:frame(0,0,0)}},
    obs:{cells,eave:8,ridge:8+6*slope,pitch:Math.atan(slope)*57.3,planes:[side(0,slope,8+20*slope,[[-30,-20],[30,-20],[24,-14],[-24,-14]]),side(0,-slope,8+20*slope,[[-30,20],[30,20],[24,14],[-24,14]])]}});
  const roof=measuredPitch(r,100.1);
  assert.ok(roof && roof.solids.length>=4);
  for (const [u,v] of [[0,0],[12,6],[-12,-6]]) assert.ok(!roof.solids.some(s=>within(s,u,v)),`${u} ${v}`);
});

test('what the pieces of a roof leave of a hall is a deck at the eave beside it, and the walls go up to it',()=>{
  // A hall of 40 by 16 m with a bay of 6 by 4 m before its front: the roof lies over the hall, a deck over the bay.
  const ring=[[-20,-8],[-3,-8],[-3,-12],[3,-12],[3,-8],[20,-8],[20,8],[-20,8]],r=metRoof((u,v)=>v<-8?Math.abs(u)<3?8:NaN:14.4-.8*Math.abs(v),{b:{outer:ring},p:{kind:'office',campus:{age:'old'},reg:{ring,local:ring,orthogonal:true,box:[-20,-12,20,8],frame:frame(0,0,0)}}});
  const s=solid({rect:[-20,-8,20,8],eave:8,slope:.8,axis:'u',type:'gable',hip:[false,false],over:[.5,.5,.5,.5]}),[d,...more]=decksBetween(r,[s],100,4);
  assert.equal(more.length,0);assert.equal(d.y,8);
  assert.ok(Math.abs(Math.abs(area(d.outer))-24)<1.5 && d.outer.every(q=>q[1]<-7.8),JSON.stringify(d.outer));
  // A porch a storey lower stays low; a tree over it or a tower beside it does not raise it.
  const wide=[[-20,-8],[-10,-8],[-10,-16],[10,-16],[10,-8],[20,-8],[20,8],[-20,8]],of=h=>{const q=metRoof(()=>NaN,{b:{outer:wide},p:{reg:{ring:wide,local:wide,orthogonal:true,box:[-20,-16,20,8],frame:frame(0,0,0)}}});q.obs.cells={x0:-20,z0:-16,step:1,cols:40,rows:8,y:Array(320).fill(100+h)};return decksBetween(q,[s],100,3)[0].y;};
  assert.equal(of(4),4);assert.equal(of(8.5),8);assert.equal(of(19),8);
});

test('a wall goes up to the eave over each stretch of it, and never above one',()=>{
  const by=(...steps)=>s=>steps.find(([to])=>s<to)[1],say=r=>r.map(q=>[q.s0,q.s1,q.y].map(v=>+v.toFixed(2)).join());
  assert.deepEqual(say(eaveRuns(40,()=>6)),['0,40,6']);
  // Heights that differ by less than a hand are one wall, the lower.
  assert.deepEqual(say(eaveRuns(40,by([20,6.3],[40,6]))),['0,40,6']);
  assert.deepEqual(say(eaveRuns(40,by([22,4],[40,11]))),['0,22,4','22,40,11']);
  // A short piece goes with the lower wall, a short low one stays by itself.
  assert.deepEqual(say(eaveRuns(40,by([3,11],[20,4],[40,11]))),['0,20,4','20,40,11']);
  assert.deepEqual(say(eaveRuns(40,by([18,11],[20,4],[40,11]))),['0,18,11','18,20,4','20,40,11']);
  // The door has one wall about it.
  assert.deepEqual(say(eaveRuns(40,by([22,4],[40,11]),21)),['0,24,4','24,40,11']);
  assert.deepEqual(say(eaveRuns(40,by([22,4],[40,11]),23)),['0,26,4','26,40,11']);
  for (let k=0;k<300;k++) {
    const r=n=>Math.abs(Math.sin(k*12.9+n*78.2)*43758.5)%1,len=3+r(0)*70,cuts=[r(1)*len,r(2)*len,len+1].sort((a,b)=>a-b),over=s=>[4,7,11][Math.floor(r(3+cuts.findIndex(c=>s<c))*3)],runs=eaveRuns(len,over,k%2?len*r(7):null);
    assert.ok(Math.abs(runs[0].s0)<1e-9 && Math.abs(runs.at(-1).s1-len)<1e-9);
    for (const [i,q] of runs.entries()) {
      if (i) assert.ok(Math.abs(q.s0-runs[i-1].s1)<1e-9);
      for (let s=q.s0+len/Math.max(1,Math.round(len))/2;s<q.s1;s+=len/Math.max(1,Math.round(len))) assert.ok(q.y<=over(s)+1e-9,`${k}`);
    }
  }
});

test('a lean-to leans on something, and a piece that runs on over a step in the heights is cut there',()=>{
  const S=o=>solid({slope:.4,axis:'u',type:'gable',hip:[false,false],over:[0,0,0,0],walls:true,...o}),main=S({rect:[0,0,20,12],eave:10});
  // Its high side is on the hall for twenty metres and free for twelve.
  const side=[1,3].find(rise=>{const s=S({rect:[0,12,32,18],type:'shed',eave:6,rise});return heightAt(s,10,12.1)>heightAt(s,10,17.9);}),lean=S({rect:[0,12,32,18],type:'shed',eave:6,rise:side}),out=leaning([main,lean]);
  assert.equal(out.length,3);assert.equal(out[1].type,'shed');assert.equal(out[1].rect[2],20);
  assert.ok(ridgeOf(out[2])<ridgeOf(lean)-.8);
  const low=[];for (let u=21;u<32;u++) for (let v=13;v<18;v++) low.push([u,v,3.4]);
  assert.ok(Math.abs(leaning([main,lean],low)[2].eave-3.4)<.01);
  assert.equal(leaning([S({rect:[0,0,32,12],eave:10}),lean]).length,2);
  // An annex of one storey in the corner of two wings of four comes out of one roof over all of it.
  const all=S({rect:[0,0,36,24],eave:10}),seen=[];
  for (let u=1;u<36;u+=2) for (let v=1;v<24;v+=2) seen.push([u,v,u>15 && v>15?7:15-Math.abs(v%8-4)*.4]);
  const cut=stepped([all],seen),annex=cut.find(s=>within(s,30,20));
  assert.ok(cut.length>2 && cut.length<5,`${cut.length}`);
  assert.ok(annex.rect[0]>12 && annex.rect[1]>13 && !within(annex,5,20) && !within(annex,30,5));
  // A steep gable is no step.
  const steep=[];for (let u=1;u<36;u+=2) for (let v=1;v<14;v+=2) steep.push([u,v,9+(7-Math.abs(v-7))*.8]);
  const gable=S({rect:[0,0,36,14],eave:9,slope:.8});
  assert.deepEqual(stepped([gable],steep),[gable]);
});
