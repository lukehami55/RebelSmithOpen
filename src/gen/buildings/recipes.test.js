import test from 'node:test';
import assert from 'node:assert/strict';
import {WALLS,FRONTS,ROOFS,nearestIndex} from './palette.js';
import {TOWN_COLOURS} from './town-walls.js';
import {solid,heightAt,topAt,ridgeOf,within} from './roof.js';
import {fitRoofs,bareWall,unseenHips} from './rooffit.js';
import {openEnds} from './roofends.js';
import {readRoof} from './read.js';
import {decomposeSkew} from './skew.js';
import {frame,inside} from './poly.js';
import {generateBuildings,planBuildings} from './index.js';
import {regionAt} from '../../core/region.js';

const turn=(ring,a,x=0,z=0)=>ring.map(([u,v])=>[x+u*Math.cos(a)-v*Math.sin(a),z+u*Math.sin(a)+v*Math.cos(a)]);
const B=(id,outer,extra={})=>{
  const xs=outer.map(p=>p[0]),zs=outer.map(p=>p[1]);
  let s=0;
  outer.forEach((p,i)=>{const q=outer[(i+1)%outer.length];s+=p[0]*q[1]-q[0]*p[1];});
  return {id,outer,holes:[],box:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)],area:Math.abs(s)/2,part:false,height:5,minHeight:0,levels:0,kind:'',...extra};
};
function tile(buildings,{lat=45,lon=-93,lidar=null,slope=.03}={}) {
  const zero={};
  for (const k of ['paths','rails','water','streams','woods','land','zones','parking','pitches','pools','playgrounds','farmland','wetland','sand','golf','crossings','stops','signals','treeRows','landmarks','trees']) zero[k]=[];
  const line=z=>({id:'r'+z,cls:'residential',service:'',points:[[-64,z],[320,z]],box:[-64,z,320,z],bridge:false,level:0}),height=(x,z)=>100+x*slope;
  return {key:'0,0',tx:0,tz:0,bounds:[0,0,256,256],padded:[-64,-64,320,320],origin:{},seed:1,region:regionAt(lat,lon),
    vectors:{...zero,buildings,nearBuildings:buildings,roads:[line(0),line(64),line(128),line(192)]},imagery:null,rawHeight:height,height,lidar};
}
const L=[[0,0],[16,0],[16,9],[10,9],[10,14],[0,14]];
const street=()=>Array.from({length:12},(_,i)=>B('h'+i,turn(L,(i%3)*.02,8+(i%6)*38,i<6?14:84),{height:4+i%3}));

// Planes as the LiDAR stage reports them, cut from known solids.
function scan(solids,f,ground) {
  const planes=[];
  solids.forEach(s=>s.planes.forEach(p=>{
    let poly=[];
    const [u0,v0,u1,v1]=s.box;
    const pts=[];
    for (let u=u0+.25;u<u1;u+=.4) for (let v=v0+.25;v<v1;v+=.4) if (within(s,u,v) && Math.abs(heightAt(s,u,v)-(p[0]*u+p[1]*v+p[2]))<1e-6 && topAt(solids,u,v)<heightAt(s,u,v)+1e-6) pts.push([u,v]);
    if (pts.length<8) return;
    poly=hull(pts);
    // World plane y = a x + b z + c.
    const a=p[0]*f.c-p[1]*f.s,b=p[0]*f.s+p[1]*f.c,c=p[2]-a*f.cx-b*f.cz+ground;
    planes.push({a,b,c,area:pts.length*.16,pitch:Math.atan(Math.hypot(p[0],p[1]))*180/Math.PI,azimuth:0,polygon:poly.map(q=>f.world(...q)),points:pts.length});
  }));
  const eave=Math.min(...solids.map(s=>s.eave)),ridge=Math.max(...solids.map(ridgeOf)),flat=planes.every(p=>p.pitch<9);
  return {ground,eave,ridge,p95:ridge,eaveY:ground+eave,ridgeY:ground+ridge,shape:flat?'flat':'pitched',flat,axis:flat?null:f.angle,pitch:planes[0].pitch,planes,confidence:.8,points:400,treeCover:0};
}
function hull(list) {
  const s=[...list].sort((p,q)=>p[0]-q[0] || p[1]-q[1]),half=input=>{
    const out=[];
    for (const p of input) {
      while (out.length>1 && (out.at(-1)[0]-out.at(-2)[0])*(p[1]-out.at(-2)[1])-(out.at(-1)[1]-out.at(-2)[1])*(p[0]-out.at(-2)[0])<=0) out.pop();
      out.push(p);
    }
    out.pop();
    return out;
  };
  return [...half(s),...half(s.reverse())];
}

test('a fitted roof recovers axis, hips, pitch and eave',()=>{
  const f=frame(40,-30,.5),id=s=>s;
  for (const [axis,hip,slope,eave] of [['u',[true,true],.5,5.4],['v',[false,false],.75,2.9],['u',[false,true],10/24,3.2]]) {
    const truth=[solid({rect:[0,0,14,10],eave,slope,axis,type:'gable',hip})],obs=readRoof(scan(truth,f,100),f,140);
    const fit=fitRoofs([solid({rect:[0,0,14,10],eave:2.7,slope:.42,axis:axis==='u'?'v':'u',type:'gable',hip:[false,false]})],obs,id),s=fit.solids[0];
    assert.equal(s.axis,axis);
    assert.deepEqual(s.hip,hip);
    assert.ok(Math.abs(s.slope-slope)<.03 && Math.abs(s.eave-eave)<.15,`${s.slope} ${s.eave}`);
    assert.ok(fit.after<.1);
  }
});

test('a plain rectangle is cut where a tall body meets a low garage',()=>{
  const f=frame(0,0,0),truth=[solid({rect:[0,0,11,9],eave:5.5,slope:.5,axis:'u',type:'gable'}),solid({rect:[11,0,18,9],eave:2.8,slope:.5,axis:'u',type:'gable'})];
  const fit=fitRoofs([solid({rect:[0,0,18,9],eave:5.5,slope:.5,axis:'u',type:'gable'})],readRoof(scan(truth,f,50),f,162),s=>s);
  const e=fit.solids.map(s=>s.eave).sort((a,b)=>a-b);
  assert.ok(fit.solids.length>=2 && Math.abs(e[0]-2.8)<.3 && Math.abs(e.at(-1)-5.5)<.3,JSON.stringify(e));
  assert.ok(fit.after<fit.before*.35);
});

test('strips of one hip roof are fitted as one roof, and a bump whose slope runs to the ridge as one slope',()=>{
  const f=frame(0,0,0),truth=[solid({rect:[0,0,20,12],eave:5,slope:.5,axis:'u',type:'gable',hip:[true,true]})],obs=readRoof(scan(truth,f,60),f,240);
  // The outline gave a front and a back strip.
  const fit=fitRoofs([solid({rect:[0,0,20,6],eave:5,slope:.5,axis:'u',type:'gable',main:true}),solid({rect:[0,6,20,12],eave:4,slope:.5,axis:'u',type:'gable',parent:0,side:1})],obs,s=>s);
  const walled=fit.solids.filter(s=>s.walls && !s.decor);
  assert.equal(walled.length,1,JSON.stringify(walled.map(s=>s.rect)));
  assert.deepEqual(walled[0].rect.map(Math.round),[0,0,20,12]);
  assert.ok(fit.after<.12,String(fit.after));
});
test('a lower bump whose one slope rises into the main roof gets no valley at the wall',()=>{
  const f=frame(0,0,0),main=solid({rect:[0,0,20,10],eave:5,slope:.5,axis:'u',type:'gable',hip:[true,true]}),bump=solid({rect:[6,-4,20,5],eave:3.4,slope:.5*(5+2.5)/9.5,type:'shed',rise:1});
  const obs=readRoof(scan([main,bump],f,60),f,240);
  const fit=fitRoofs([solid({rect:[0,0,20,10],eave:5,slope:.5,axis:'u',type:'gable',main:true}),solid({rect:[6,-4,20,0],eave:3,slope:.5,axis:'u',type:'gable',parent:0,side:3})],obs,s=>s);
  const b=fit.solids.find(s=>s.rect[1]<-3);
  assert.equal(b.type,'shed');
  assert.equal(b.rise,1);
});

test('a hip nobody saw and a wide gable where a hip was seen both cost',()=>{
  const slope=(a,poly,area)=>({a,b:0,c:3,pitch:30,area,poly}),low=[[0,4],[4,8],[4,12],[0,16]],high=[[24,4],[20,8],[20,12],[24,16]];
  const at=rect=>solid({rect,eave:3,slope:.6,axis:'u',type:'gable'}),wide=at([0,0,24,20]),small=at([0,0,14,8]),seen=[slope(.6,low,50),slope(-.6,high,50)];
  assert.equal(unseenHips(wide,'u',[true,true],seen),0);
  assert.equal(unseenHips(wide,'u',[true,true],[]),2);
  assert.equal(unseenHips(wide,'u',[false,false],[]),0);
  assert.ok(unseenHips(wide,'u',[false,false],seen)>1.5);
  // On an ordinary house a stray slope at the end is as likely a porch or a tree.
  assert.equal(unseenHips(small,'u',[false,false],[slope(.6,[[0,2],[2,4],[0,6]],12)]),0);
});

test('no bare wall under half a roof, but a low lean-to stays one',()=>{
  const f=frame(0,0,0),main=solid({rect:[0,0,15,10.6],eave:2.4,slope:.7,axis:'u',type:'gable',main:true});
  // One roof over all of it, but the outline of the end wing stops a little past the ridge, and trees hide the far slope there.
  const seen=scan([solid({rect:[-5,0,15,10.6],eave:2.4,slope:.7,axis:'u',type:'gable'})],f,60);
  const half=readRoof({...seen,planes:seen.planes.slice(0,1)},f,190);
  const wing=solid({rect:[-5,0,0,6.4],eave:2.4,slope:.7,axis:'u',type:'gable',parent:0,side:2});
  assert.deepEqual(openEnds(fitRoofs([main,wing],half,s=>s).solids),[]);
  const low=readRoof(scan([main,solid({rect:[-5,0,0,6.4],eave:2.4,slope:.25,type:'shed',rise:1})],f,60),f,190),kept=fitRoofs([main,wing],low,s=>s);
  assert.ok(kept.solids.some(s=>s.type==='shed'),JSON.stringify(kept.solids.map(s=>[s.type,s.slope,s.rise])));
});

test('planes of a doubted survey are ignored, save a home\'s own roof showing through the trees',()=>{
  const f=frame(0,0,0),truth=[solid({rect:[0,0,14,10],eave:5,slope:.5,axis:'u',type:'gable'})],r={...scan(truth,f,0),confidence:.3};
  // Scraps that cover little of the house are not taken for its roof.
  const scraps=readRoof({...r,planes:r.planes.map(p=>({...p,area:12}))},f,140);
  assert.equal(scraps.good,false);
  assert.equal(scraps.planes.length,0);
  // Nor is anything over a building larger than homes are.
  assert.equal(readRoof(r,f,1400).good,false);
  const crown={...r.planes[0],a:0,b:2,c:4,area:30,pitch:63},seen=readRoof({...r,planes:[crown,...r.planes],ridge:19,eave:3},f,140);
  assert.equal(seen.good,true);
  assert.equal(seen.planes.length,2);
  assert.ok(Math.abs(seen.ridge-7.5)<.4 && Math.abs(seen.eave-5)<.4,`${seen.ridge} ${seen.eave}`);
});

test('a roof surveyed a metre beside its mapped walls is still a plain gable',()=>{
  const f=frame(0,0,0),truth=[solid({rect:[0,1.1,14,11.1],eave:3,slope:.42,axis:'u',type:'gable'})];
  const fit=fitRoofs([solid({rect:[0,0,14,10],eave:3,slope:.42,axis:'u',type:'gable',hip:[false,false]})],readRoof(scan(truth,f,20),f,140),s=>s),s=fit.solids[0];
  assert.equal(fit.solids.length,1);
  assert.deepEqual([s.axis,...s.hip],['u',false,false]);
  assert.deepEqual(s.rect,[0,0,14,10]);
  assert.ok(fit.after<.1,String(fit.after));
});

test('a bent plan becomes wings at their own angles',()=>{
  const ring=[[0,0],[14,0],[14+9*Math.cos(.7),9*Math.sin(.7)],[14+9*Math.cos(.7)-8*Math.sin(.7),9*Math.sin(.7)+8*Math.cos(.7)],[14-3.1,8],[0,8]];
  const d=decomposeSkew(ring);
  assert.ok(d && d.wings.length>=2 && d.coverage>.88,JSON.stringify(d && d.coverage));
  assert.ok(Math.abs(Math.abs(d.wings[0].rot-d.wings[1].rot)-.7)<.1 || Math.abs(Math.abs(d.wings[0].rot-d.wings[1].rot)-(Math.PI/2-.7))<.1);
  const main=solid({rect:d.wings[0].rect,rot:d.wings[0].rot,eave:3,slope:.4,axis:'u',type:'gable'});
  assert.ok(inside(main.poly.reduce((s,p)=>s+p[0],0)/4,main.poly.reduce((s,p)=>s+p[1],0)/4,ring));
});

const has=(list,c)=>list.some(e=>e.every((v,k)=>Math.abs(v-c[k])<1e-9));
test('every wall and roof colour is a palette entry',()=>{
  const walls=[...Object.values(WALLS).flat(),...FRONTS.flat(),...TOWN_COLOURS],roofs=Object.values(ROOFS).flat();
  for (const [lat,lon] of [[45,-93],[33.3,-111.8],[28,-82.5],[42.3,-71],[30,-97],[34,-118.3]]) {
    const kinds=['','','retail','office','industrial','school','church','apartments','parking','terrace','barn','hotel'];
    const t=tile(kinds.map((kind,i)=>B('k'+i+lat,turn([[0,0],[18+i,0],[18+i,11+i%4],[0,11+i%4]],.1*i,10+(i%4)*55,14+Math.floor(i/4)*64),{kind,height:5+i})),{lat,lon});
    // A bright red roof in the photo may only choose among what roofs come in.
    t.imagery={color:()=>[200,40,40],ndvi:()=>-.1};
    for (const p of planBuildings(t).buildings) {
      const s=p.style,f=p.finish;
      for (const c of [s.wall,s.wainscot?.colour,s.gable?.colour,s.accent?.colour,f.pal?.wall,f.pal?.lower?.colour,f.pal?.upper?.colour,f.pal?.base?.colour].filter(Boolean)) assert.ok(has(walls,c),p.kind);
      for (const c of [s.roof,f.roof?.colour,f.seam].filter(Boolean)) assert.ok(has(roofs,c) || has(Object.values(ROOFS).flat(),c),p.kind);
      if (f.colour && p.kind!=='barn') assert.ok(has(walls,f.colour) || has([s.wall],f.colour),p.kind+' facade');
    }
  }
  assert.equal(nearestIndex(ROOFS.membrane,[.7,.7,.68]),0);
});

test('recipes are plain data, and finishes do not depend on evidence that may be missing',()=>{
  const a=planBuildings(tile(street())),b=tile(street());
  structuredClone(a.buildings);
  // Same houses, but with measured roofs: shapes may change, finishes may not.
  const f=frame(0,0,0);
  b.lidar={canopies:[],roofs:Object.fromEntries(b.vectors.buildings.map(h=>[h.id,scan([solid({rect:[h.box[0],h.box[1],h.box[2],h.box[3]],eave:5.6,slope:.5,axis:'u',type:'gable'})],f,100)])),stats:{absentBuildings:[]}};
  const c=planBuildings(b);
  a.buildings.forEach((p,i)=>{
    assert.deepEqual(p.style.wall,c.buildings[i].style.wall);
    assert.deepEqual(p.style.roof,c.buildings[i].style.roof);
    assert.equal(p.model.tone,c.buildings[i].model.tone);
  });
});

test('a newer laser survey removes an older mapped footprint without imagery',()=>{
  const t=tile(street());
  t.vectors.buildings[3].sourceYear=2015;
  t.lidar={year:2018,canopies:[],roofs:{},stats:{absentBuildings:['h3']}};
  assert.ok(!planBuildings(t).byId.has('h3'));
});

function absentHouse(year,photo,ndvi,colour) {
  const houses=street(),b=houses[3];
  b.kind='house';b.height=.25;
  const t=tile(houses);
  t.lidar={year,canopies:[],roofs:{h3:scan([solid({rect:b.box,eave:18,slope:0,axis:'u',type:'flat'})],frame(0,0,0),100)},stats:{absentBuildings:['h3']}};
  if (photo) t.imagery={year:photo,ndvi:()=>ndvi,color:(x,z,out=[])=>Object.assign(out,colour)};
  return t;
}

test('a roof in newer imagery restores an unnamed house with normal kit massing',()=>{
  const t=absentHouse(2017,2022,-.1,[117,115,110]),p=planBuildings(t).byId.get('h3');
  assert.equal(p.kind,'house');
  assert.equal(p.obs,null);
  assert.ok(p.massing.storeys>=1 && p.massing.storeys<=2);
  const ref=tile(street());
  Object.assign(ref.vectors.buildings[3],{kind:'house',height:0});
  assert.deepEqual(p.massing,planBuildings(ref).byId.get('h3').massing);
});

test('old laser absence plus grass or bare soil removes a mapped house',()=>{
  for (const [v,rgb] of [[.46,[60,126,72]],[.03,[176,142,101]]])
    assert.ok(!planBuildings(absentHouse(2017,2022,v,rgb)).byId.has('h3'));
});

test('a newer laser absence supersedes a roof in an older photograph',()=>{
  assert.ok(!planBuildings(absentHouse(2023,2022,-.1,[117,115,110])).byId.has('h3'));
});

test('missing dates and missing photographs are not demolition evidence',()=>{
  assert.ok(planBuildings(absentHouse(2017)).byId.has('h3'));
  const t=absentHouse(2022,2022,-.1,[117,115,110]);
  t.vectors.buildings[3].sourceYear=2017;
  assert.ok(planBuildings(t).byId.has('h3'));
});

test('next-door houses never share a model',()=>{
  const ps=planBuildings(tile(street())).buildings;
  let same=0,pairs=0;
  for (const a of ps) for (const b of ps) if (a!==b && Math.hypot(a.center[0]-b.center[0],a.center[1]-b.center[1])<34) {pairs++;same+=Number(a.model.tone===b.model.tone);}
  assert.ok(same<=pairs*.12,`${same}/${pairs}`);
});

test('shells stand at the mapped height and their faces look out',()=>{
  const t=tile([...street(),B('r',[[20,150],[60,150],[60,172],[20,172]],{kind:'retail',height:6}),B('o',[[90,150],[120,150],[120,172],[90,172]],{kind:'office',height:22})]);
  const out=generateBuildings(t);
  assert.deepEqual(out.meta.errors,[]);
  const top=Math.max(...out.meshes.filter(m=>m.material!=='bldgDetail').map(m=>m.bounds[4]));
  const y=top-t.height(105,161);
  assert.ok(y>21.5 && y<27,`${y}`);
  let faces=0,reversed=0;
  for (const m of out.meshes) {
    for (let i=0;i<m.index.length;i+=3) {
      const P=m.position,N=m.normal,[a,b,c]=[m.index[i]*3,m.index[i+1]*3,m.index[i+2]*3];
      const u=[P[b]-P[a],P[b+1]-P[a+1],P[b+2]-P[a+2]],v=[P[c]-P[a],P[c+1]-P[a+1],P[c+2]-P[a+2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n);
      if (l>1e-4) {faces++;reversed+=(n[0]*N[a]+n[1]*N[a+1]+n[2]*N[a+2])/(l*32767)<=.4;}
    }
  }
  // Slivers of trim two centimetres wide may be turned; nothing a player could look through.
  assert.ok(faces>5000 && reversed<faces*.001,`${reversed} of ${faces}`);
});

test('frontage tells the ground stage where walks begin',()=>{
  for (const s of planBuildings(tile(street())).frontage) {
    assert.ok(s.door.lift>0 && s.door.walk.width>0);
    const d=Math.hypot(s.door.walk.x-s.door.x,s.door.walk.z-s.door.z);
    assert.ok(Math.abs(d-s.door.stoop.reach)<1e-6);
  }
});

test('two facing rows of equal lots keep distinct finishes without imagery or heights',()=>{
  const homes=Array.from({length:10},(_,i)=>B('lot-'+i,turn([[0,0],[16,0],[16,11],[0,11]],0,12+27*(i%5),i<5?38:78),{kind:'house',height:0}));
  const make=()=>tile(homes,{lat:40,lon:-82,slope:0});
  const first=planBuildings(make()).buildings;
  const signature=p=>JSON.stringify([p.style.wall,p.style.trim,p.style.garage,p.model.garage]);
  assert.equal(first.length,10);
  assert.deepEqual(first.map(signature),planBuildings(make()).buildings.map(signature));
  for (const ids of [homes.slice(0,5),homes.slice(5)]) {
    const row=ids.map(({id})=>first.find(p=>p.id===id));
    assert.ok(row.every(p=>p.kind==='house' && p.door));
    assert.ok(new Set(row.map(signature)).size>=4);
    assert.ok(new Set(row.map(p=>p.style.garage.join())).size>=2);
  }
});
test('a large building: no storey-high bare wall under half a roof, but a low lean-to stays one',()=>{
  const f=frame(0,0,0),main=solid({rect:[0,0,15,10.6],eave:2.4,slope:.7,axis:'u',type:'gable',main:true}),wall=fit=>Math.max(0,...fit.solids.map((s,i)=>s.walls && s.type==='shed'?bareWall(fit.solids,i):0));
  // One roof over all of it, but the outline of the end wing stops a little past the ridge, and trees hide the far slope there.
  const seen=scan([solid({rect:[-5,0,15,10.6],eave:2.4,slope:.7,axis:'u',type:'gable'})],f,60);
  const half=readRoof({...seen,planes:seen.planes.slice(0,1)},f,190);
  const wing=solid({rect:[-5,0,0,6.4],eave:2.4,slope:.7,axis:'u',type:'gable',parent:0,side:2});
  assert.ok(wall(fitRoofs([main,wing],{...half,large:true},s=>s))<2.1);
  const low=readRoof(scan([main,solid({rect:[-5,0,0,6.4],eave:2.4,slope:.25,type:'shed',rise:1})],f,60),f,190),kept=fitRoofs([main,wing],{...low,large:true},s=>s);
  assert.ok(kept.solids.some(s=>s.type==='shed'),JSON.stringify(kept.solids.map(s=>[s.type,s.slope,s.rise])));
});
