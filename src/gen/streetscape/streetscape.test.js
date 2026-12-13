import test from 'node:test';
import assert from 'node:assert/strict';
import {makeFrame,rectFrame} from '../recreation/geometry.js';
import {mappedFrames} from './read-mapped.js';
import {readRoad} from './read-road.js';
import {readIsland} from './islands.js';
import {readSwimming} from '../recreation/read-swimming.js';
import {readPlaza} from '../recreation/plaza.js';
import {bowlOutline,readPump} from '../recreation/read-skate.js';
import {ridingMeshes} from '../recreation/skate.js';
import {buildSurfaceIndex,sampleSurface} from '../../world/surface-index.js';
import {shadePieces,standPieces} from './forms.js';
import {streetscape} from '../../catalogue/streetscape.js';
import {planStructure,structurePieces} from '../recreation/plan-structure.js';
import {rng} from '../../core/rng.js';

import {fitRoundabouts} from './roundabouts.js';
import {flareAt,laneLine} from '../roads/flare.js';
import {goreSections} from '../roads/gore-paint.js';
import {cycleTracks} from './cycle-tracks.js';
import {planWalks} from './walks.js';
import {accessOpening,medianBodies} from './medians.js';

test('a drive through a median has two visible noses and a confirmed turn',()=>{
  const arm=side=>({name:'Main',oneway:true,rank:6,points:[[-60*side,9*side],[0,9*side]]});
  const a=arm(1),b=arm(-1),node=(edge,z)=>({x:0,z,edges:[{out:false,edge}]});
  const e={cls:'service',length:18,a:node(a,9),b:node(b,-9)};
  const photo={color:(x,z)=>Array(3).fill((x<=-20 || x>=16) && Math.abs(z)<2?170:100)};
  assert.equal(accessOpening(e,photo),null);
  b.turns={forward:[['left'],['through']]};
  assert.equal(accessOpening(e,{color:()=>[100,100,100]}),null);
  assert.equal(accessOpening(e,{color:(x,z)=>photo.color(Math.max(x,0),z)}),null);
  const gap=accessOpening(e,photo);
  assert.deepEqual(gap.outer[3],[16,0]);
  assert.deepEqual(gap.outer[8],[-20,0]);
  const offset=accessOpening(e,{color:(x,z)=>Array(3).fill((x<=-20 || x>=16) && Math.abs(z-1.5*Math.sign(x))<1.2?170:100)});
  assert.deepEqual(offset.tips,[[-20,-1.5],[16,1.5]]);
  assert.ok(offset.outer.length>gap.outer.length);
});
import {crossingOf,medianCuts} from './crossings.js';
import {corridor,areaOf,rectRegion,intersect,subtract,polygonRegion,toPolygons} from '../ground/clip.js';
import {planLandings} from './landings.js';
import {readCrossing} from './read-crossing.js';
import {buildNetwork} from '../roads/network.js';
import {fitDiamondFixtures} from '../recreation/fixtures.js';
import {shadowBowls} from '../recreation/read-transition.js';

const rectangle=(w,d)=>({outer:makeFrame(0,0,1,0).rect(-w/2,-d/2,w/2,d/2),holes:[],box:[-w/2,-d/2,w/2,d/2]});
const survey=(color,ndvi=()=>0)=>({ndvi,color(x,z,target=[]) {const c=color(x,z);if (!c) return null;target[0]=c[0];target[1]=c[1];target[2]=c[2];return target;}});
const tile={bounds:[-24,-24,24,24],height:()=>0,vectors:{},rawHeight:()=>0};

test('a narrow green shoulder needs repeated road paint and rejects foliage and broad colour',()=>{
  const edge={points:[[-24,0],[24,0]],rank:5,half:6,length:48,oneway:false};
  const paint=(x,z)=>z>4.2 && z<6?[24,130,85]:[90,90,90];
  assert.equal(readRoad({...tile,imagery:survey(paint)},edge)[0].side,1);
  assert.deepEqual(readRoad({...tile,imagery:survey(paint,()=>.55)},edge),[]);
  assert.deepEqual(readRoad({...tile,imagery:survey(()=>[24,130,85])},edge),[]);
  const [lane]=readRoad(tile,edge,{'cycleway:left':'shared_lane'},true);
  assert.deepEqual([lane.kind,lane.side],['sharrow',1]);
});

test('one surveyed bike lane remains on one side and carries its buffer and direction',()=>{
  const road={id:'test',cls:'secondary',points:[[-60,0],[60,0]],box:[-60,0,60,0],oneway:0,
    facts:{cycleway:'lane',tags:{'cycleway:left':'lane','cycleway:left:width':'5 ft','cycleway:left:buffer':"2'"}}};
  for (const streetTags of [{},{'cycleway:left':'lane'}]) {
    const e=buildNetwork([{...road,streetTags}]).edges[0];
    const lanes=readRoad(tile,e,e.streetTags);
    assert.equal(lanes.length,1);
    assert.equal(lanes[0].side,-1);
    assert.ok(Math.abs(lanes[0].width-1.524)<.001 && Math.abs(lanes[0].buffer-.6096)<.001);
  }
  const e={...road,length:120,half:6,rank:5,oneway:true};
  for (const tags of [{cycleway:'opposite_lane'},{'cycleway:left':'lane','cycleway:left:oneway':'-1'}])
    assert.deepEqual(readRoad(tile,e,tags).map(b=>[b.kind,b.side,b.direction]),[['bike',-1,-1]]);
  assert.deepEqual(readRoad(tile,e,{'psv:lanes':'designated|yes|yes'}).map(b=>[b.kind,b.side,b.direction]),[['bus',-1,1]]);
  assert.equal(readRoad(tile,e,{'psv:lanes':'yes|designated|yes'}).length,0);
});

test('competition lanes survive missing stripe pixels, plain water produces no equipment',()=>{
  const pool=rectangle(48,20),water=[70,175,195],floor=[32,81,93];
  const bands=Array.from({length:8},(_,i)=>i*2.5-8.75);
  const image=survey((x,z)=>Math.abs(x)<23 && bands.some(v=>Math.abs(z-v)<.23)?floor:water);
  const q=readSwimming({...tile,imagery:image},pool);
  assert.equal(q.lanes.width,.25);assert.equal(q.lanes.count,8);assert.ok(Math.abs(q.lanes.pitch-2.5)<.1);
  const blank=readSwimming({...tile,imagery:survey(()=>water)},pool);
  assert.ok(!blank.lanes);assert.deepEqual([...blank.blocks,...blank.slides,...blank.boards],[]);
});

test('islands distinguish green fill, painted stripes, uniform asphalt and missing imagery',()=>{
  const p=rectangle(12,8);
  assert.equal(readIsland({...tile,imagery:survey(()=>[113,145,82],()=>.46)},p).fill,'semi');
  assert.equal(readIsland({...tile,imagery:survey((x,z)=>Math.abs(x)<2?[224,224,224]:[80,80,80])},p)?.paint,true);
  assert.equal(readIsland({...tile,imagery:survey(()=>[80,80,80])},p),null);
  assert.equal(readIsland(tile,p,true).fill,'concrete');
  // A pale read is concrete as pale as the walks (Bass Lake/Northwest east refuge); a mapped island with no photograph is not called pale.
  const pale=readIsland({...tile,imagery:survey(()=>[204,201,194])},p);
  assert.deepEqual([pale?.fill,pale?.pale],['concrete',true]);
  assert.ok(!readIsland(tile,p,true).pale);
});

test('only a mapped open structure within park grounds is claimed and its posts meet sloping grade',()=>{
  const roof={...rectangle(9,7),id:'p',kind:'pavilion'},park={...rectangle(80,60),kind:'park'};
  const v={nearBuildings:[roof,{...roof,kind:'house',id:'h'},{...roof,id:'b',hasParts:true}],grounds:[park]};
  const obs=mappedFrames({...tile,vectors:v});assert.deepEqual(obs.shade.map(q=>q.buildingId),['p']);
  assert.equal(mappedFrames({...tile,vectors:{...v,grounds:[]}}).shade.length,0);
  const pieces=shadePieces(obs.shade[0],0,(x,z)=>x*.05);
  assert.equal(pieces.length,5);assert.ok(pieces.slice(1).every(q=>Math.abs(q.y-(q.x*.05-.2))<.001));
  assert.equal(standPieces({width:24,depth:4,rows:5,x:0,z:0,ramp:true,pressBox:true}).length,6);
});

test('a bowl removes the grade lid and has identical riding height across a tile seam',()=>{
  const bowl={outer:bowlOutline(0,0,1,0,12,18,'kidney'),holes:[],depth:2,transition:2.8,coping:true,fill:'concrete'};
  function surface(bounds,x,z) {
    const packets=ridingMeshes({bowls:[bowl]},{...tile,bounds});
    return sampleSurface({bounds,packets,index:buildSurfaceIndex(packets,bounds)},x,z);
  }
  const left=surface([-24,-24,0,24],-.01,0),right=surface([0,-24,24,24],.01,0);
  assert.ok(left.y<-1.95 && Math.abs(left.y-right.y)<.005);
  assert.equal(surface([-24,-24,24,24],13,0),null);
  const seam=1.37;
  assert.ok(Math.abs(surface([-17,-19,seam,18],seam-.001,0).y-surface([seam,-19,18,18],seam+.001,0).y)<.01);
  const blocked={...tile,regions:{flats:[]}};
  assert.deepEqual(ridingMeshes({bowls:[bowl]},blocked),[]);
});

test('BMX loops need a closed on-site riding line, stairs need a skate plaza',()=>{
  const site=rectangle(40,30),points=bowlOutline(0,0,1,0,12,24,'oval');
  const loop={points:[...points,points[0]],cls:'cycleway',surface:'dirt'};
  assert.equal(readPump({...tile,vectors:{paths:[loop]}},site,['bmx']).fill,'infield-brown');
  assert.equal(readPump({...tile,vectors:{paths:[{...loop,points:points.slice(0,12)}]}},site,['bmx']),null);
  assert.deepEqual(readPlaza(tile,site,[]),[]);
  const stairs=readPlaza({...tile,vectors:{paths:[{cls:'steps',points:[[0,0],[0,3]]}]}},site,[]);
  assert.equal(stairs[0].form,'stairs');assert.equal(stairs[0].treads,8);
});

test('an independent playground slide length scales geometry and clearance together',()=>{
  const s=planStructure({decks:3,random:rng(36),slideLength:6.2,slideWidth:.83,slideScheme:4,observed:true});
  const f=makeFrame(0,0,1,0),p=structurePieces(s,f,0).filter(p=>p.kind.startsWith('play.slide'));
  assert.ok(p.length);
  for (const q of p) {
    const end=[q.x+Math.sin(q.yaw)*6.2,q.z+Math.cos(q.yaw)*6.2];
    assert.equal(q.variant,4);assert.ok(q.sz>2);
    assert.ok(end[0]>=s.box.u0-.001 && end[0]<=s.box.u1+.001 && end[1]>=s.box.v0-.001 && end[1]<=s.box.v1+.001);
  }
});

test('each streetscape catalogue entry emits finite geometry or placed instances',()=>{
  for (const e of streetscape) {
    const p=e.preview({});assert.ok(p.instances.length+p.meshes.length>0,e.id);
    for (const m of p.meshes) assert.ok(m.index.length && m.position.every(Number.isFinite),e.id);
  }
});

test('a bright line beyond a skatepark cannot hide the in-park return lip',()=>{
  const b=[-20,-12,20,12],step=.5,nx=81,nz=49,site=rectangle(24,20);
  const at=(x,z)=>Math.abs(z)<5 && Math.abs(x+8)<1?56:Math.abs(x+15)<.55?225:Math.abs(x+1.5)<.6?183:150;
  const lum=Float32Array.from({length:nx*nz},(_,i)=>at(b[0]+i%nx*step,b[1]+Math.floor(i/nx)*step));
  const bowls=shadowBowls({b,nx,nz,step,lum,at},site,tile);
  assert.equal(bowls.length,1);
  assert.ok(bowls[0].x>-8 && bowls[0].outer.every(([x])=>x>-12 && x<12));
  assert.deepEqual(shadowBowls({b,nx,nz,step,lum:new Float32Array(nx*nz).fill(150),at:()=>150},site,tile),[]);
});

test('a crosswalk honours the mapped style and measures yellow bars',()=>{
  const p={x:0,z:0,dx:1,dz:0};
  assert.equal(readCrossing(null,p,6,{'crossing:markings':'zebra:double'}).style,'zebra');
  assert.equal(readCrossing(null,p,6,{'crossing:markings':'ladder:skewed'}).skew,true);
  assert.equal(readCrossing(null,p,6,{'crossing:markings':'lines',colour:'rainbow'}).style,'decorative');
  const im=survey((x,z)=>x>=0 && x<3 && Math.abs(z-Math.round(z/1.25)*1.25)<.3?[244,200,65]:[73,72,69]);
  assert.equal(readCrossing(im,p,6).colour,'yellow');
  assert.equal(readCrossing(survey(()=>[90,90,90]),p,6).style,'continental');
});

test('a uniform slab cannot change a dugout footprint and a measured roof scales the net with it',()=>{
  const recipe=()=>({pieces:[{kind:'sport.dugout',x:0,z:0,yaw:0,variant:1},{kind:'sport.dugoutNet'}]});
  const plain=fitDiamondFixtures(recipe(),{...tile,imagery:survey(()=>[150,150,150])});
  assert.equal(plain.pieces[0].sx,undefined);
  const im=survey((x,z)=>Math.abs(x)<5 && Math.abs(z)<1.3?[57,102,165]:Math.abs(x)<5 && z>=1.3 && z<3?[49,50,48]:[135,138,132]);
  const fitted=fitDiamondFixtures(recipe(),{...tile,imagery:im});
  assert.ok(fitted.pieces[0].sx>1.2);
  assert.equal(fitted.pieces[0].sx,fitted.pieces[1].sx);
});

test('only a long continuous bounded red pavement band gets bus markings',()=>{
  const e={points:[[-30,0],[30,0]],box:[-30,0,30,0],rank:5,half:7,length:60,oneway:false};
  const red=[162,113,110],asphalt=[90,90,90];
  const sample=(end,full=false)=>survey((x,z)=>x<end && (full || z>3.6 && z<6.8)?red:asphalt);
  assert.deepEqual(readRoad({...tile,imagery:sample(-3)},e),[]);
  assert.equal(readRoad({...tile,imagery:sample(40)},e)[0].kind,'bus');
  assert.deepEqual(readRoad({...tile,imagery:sample(40,true)},e),[]);
});

test('mapped roadside cycleways follow the path bearing and skip perpendicular crossings',()=>{
  const edge={id:'e',points:[[-60,0],[60,0]],box:[-60,0,60,0],rank:5,half:5,length:120,cls:'secondary'},path={cls:'cycleway',oneway:1,points:[[-50,7.4],[0,6.6],[50,7.2]],box:[-50,6.6,50,7.4]};
  const plan=p=>{const t={...tile,bounds:[-64,-64,64,64],padded:[-128,-128,128,128],surfaceAt:()=>'path',vectors:{paths:[p]}};planWalks(t,{edges:[edge]});return t;};
  const t=plan(path),line=t.walkPlan.lines[0];
  // Beside the street it keeps one offset from the kerb, end to end: the surveyor's wobble is gone. Mapped 1.6-2.4 m from the kerb to its
  // middle, a 2.8 m cycleway leaves under .7 m of verge, so it is the attached piece (the kerb at 5 m, its middle at 6.4 m).
  assert.ok(line.points.length>=2 && line.points.every(([,z])=>Math.abs(z-6.4)<.05),`z ${line.points.map(p=>p[1])}`);
  assert.ok(cycleTracks(t)[0].marks.every(p=>p.dx>0));assert.ok(cycleTracks(t)[0].marks.length);
  assert.deepEqual(cycleTracks(plan({...path,oneway:0})),[],'a shared two-way path keeps its own finish');
  // Drawn inside the kerbs: the street's bike lane, not a path.
  const inside=plan({...path,oneway:0,points:[[-50,3.6],[50,3.6]],box:[-50,3.6,50,3.6]}).walkPlan;
  assert.equal(inside.lines.length,0);assert.equal(inside.bands.length,1);assert.equal(inside.bands[0].side,1);
  // Too close to the kerb to leave a verge: it joins the kerb.
  const attached=plan({cls:'footway',sidewalk:true,points:[[-50,6.1],[50,6.1]],box:[-50,6.1,50,6.1]}).walkPlan.lines[0];
  assert.ok(attached.points.filter(([x])=>Math.abs(x)<30).every(([,z])=>Math.abs(z-5.8)<.05));
});

test('a bus stop beside a walk gets a boarding pad from the kerb and a shelter pad behind the walk, of standard sizes',()=>{
  const edge={id:'e',points:[[-60,0],[60,0]],box:[-60,0,60,0],rank:5,half:5,length:120,cls:'secondary'};
  const walk={id:'w',cls:'footway',points:[[-50,7.1],[50,7.1]],box:[-50,7.1,50,7.1]};
  const t={...tile,bounds:[-64,-64,64,64],padded:[-128,-128,128,128],surfaceAt:()=>'path',vectors:{paths:[walk],busStops:[{kind:'bus_stop',point:[3,6.2],tags:{shelter:'yes'}}]}};
  const {pads,lines}=planWalks(t,{edges:[edge]});
  assert.equal(pads.length,1);
  // The walk keeps its own line past the stop: the pads are pieces of their own.
  assert.ok(lines[0].points.every(([,z])=>Math.abs(z-lines[0].points[0][1])<.01));
  const [shelter,board]=pads[0].rings,span=(r,i)=>[Math.min(...r.map(q=>q[i])),Math.max(...r.map(q=>q[i]))];
  // Boarding area: 9.1 m along the kerb, from the kerb at least 2.44 m deep (PROWAG R309.2.1).
  assert.ok(Math.abs(span(board,0)[1]-span(board,0)[0]-9.1)<.05 && span(board,1)[0]<5.01 && span(board,1)[1]>=5+2.44-.01,JSON.stringify(span(board,1)));
  // Shelter pad behind the walk (its back at 5 + 2.85 + .8), one of the standard depths and lengths; the shelter stands on it facing the street.
  const back=lines[0].points[0][1]+.8,[z0,z1]=span(shelter,1);
  assert.ok(Math.abs(z0-(back-.2))<.05 && [2.4,3,3.6,4.6].some(d=>Math.abs(z1-back-d)<.05),`${z0} ${z1} ${back}`);
  assert.ok(pads[0].shelter.z>z0 && pads[0].shelter.z<z1 && Math.abs(Math.cos(pads[0].shelter.yaw)+1)<1e-6 || Math.abs(Math.sin(pads[0].shelter.yaw))<1e-6);
});

test('a crosswalk lands behind its kerbs; facing landings join through their refuge, cut at grade; a lone landing joins the walk',()=>{
  // A 10 m street along x with a 4 m refuge island halfway across the crosswalk's line, and a walk 3 m behind the far kerb.
  const pavement=rectRegion([-30,-5,30,5]),island={form:'channelising',fill:'grass',x:0,z:0,outer:[[-6,-1],[6,-1],[6,1],[-6,1]]};
  const lines=[{x:0,z:-3,dx:1,dz:0,k:0,left:2,right:2,edge:{}},{x:0,z:3,dx:1,dz:0,k:0,left:2,right:2,edge:{}}];
  const walk={points:[[-30,8],[30,8]],half:.9};
  const out=planLandings(lines,subtract(pavement,polygonRegion([island])),[island],[walk]);
  assert.equal(out.landings.length,4);
  // The refuge is cut through between the two crosswalks: two pieces of island either side of a passage.
  assert.equal(out.islands.length,2);
  assert.ok(out.islands.every(i=>Math.max(...i.outer.map(q=>Math.abs(q[0])))>5.9 && Math.min(...i.outer.map(q=>Math.abs(q[0])))>1.2));
  const at=(x,z)=>toPolygons(intersect(out.walks[0],rectRegion([x-.1,z-.1,x+.1,z+.1]))).length>0;
  assert.ok(at(0,0),'the passage through the refuge');
  assert.ok(at(0,6.2) && at(0,7.5),'the landing behind the far kerb and its connector to the walk');
});

test('a median is one body between the kerbs, planted from 1.8 m across unless the photograph shows it hard',()=>{
  const node=k=>({key:k,edges:[]}),a=node('a'),b=node('b');
  const way=(id,points,raised)=>({id,points,box:[-80,-12,80,12],oneway:true,rank:5,half:5,length:160,cls:'secondary',a,b,facts:raised==null?null:{tags:{},hpms:{median:raised?3:2}}});
  const t={...tile,bounds:[-64,-64,64,64],padded:[-128,-128,128,128],imagery:null,decisions:{}};
  // The inventory's unprotected median (HPMS MEDIAN_TYPE 2): the twin carriageways share a painted, flush one: no body, pavement between them.
  const flat=medianBodies(t,{edges:[way('1',[[-80,6],[80,6]],false),way('2',[[80,-6],[-80,-6]],false)]},[]);
  assert.equal(flat.bodies.length,0);
  assert.ok(flat.bays.length>=1);
  // Silent sources: the mapped median keeps its raised body (as deployed; a pale poured median reads like paint in a photograph).
  assert.ok(medianBodies(t,{edges:[way('1',[[-80,6],[80,6]]),way('2',[[80,-6],[-80,-6]])]},[]).bodies.length>=1);
  // The inventory's curbed median (HPMS MEDIAN_TYPE 3) stands raised.
  const east=way('1',[[-80,6],[80,6]],true),west=way('2',[[80,-6],[-80,-6]],true);
  const {bodies}=medianBodies(t,{edges:[east,west]},[]);
  assert.ok(bodies.length>=1);
  for (const body of bodies) for (const [,z] of body.outer) assert.ok(Math.abs(z)<1.45,`${z}`);
  // Unseen (no photograph), a median this wide is planted (street audit r2: planted medians had turned to concrete).
  assert.ok(bodies.every(b=>b.fill==='grass'),'two metres of median is planted');
});

test('a measured unoccupied urban shoulder gets a line, and the stencil only where the survey says it is for bikes',()=>{
  const edge={points:[[-32,0],[32,0]],box:[-32,0,32,0],half:5.8,length:64,rank:5,lanes:[1,1],laneWidth:3.3,centre:0,measured:true};
  const plain={...tile,imagery:survey(()=>[86,88,88])};
  assert.deepEqual(readRoad(plain,edge).map(b=>b.kind),['shoulder','shoulder']);
  assert.ok(readRoad(plain,{...edge,density:12}).every(b=>!b.symbol));
  assert.ok(readRoad(plain,edge,{cycleway:'shoulder'}).every(b=>b.symbol));
  assert.ok(readRoad(plain,edge).every(b=>!b.symbol));
  const parked={...tile,imagery:survey((x,z)=>Math.abs(z)>3.8 && Math.floor(x/3)%2===0?[190,190,190]:[75,76,76])};
  assert.deepEqual(readRoad(parked,edge),[]);
  const oneCar={...tile,imagery:survey((x,z)=>Math.abs(z)>3.8 && x>1 && x<6?[202,200,190]:[75,76,76])};
  assert.deepEqual(readRoad(oneCar,edge),[]);
  assert.deepEqual(readRoad(plain,{...edge,rural:true}),[]);
});

test('a ramp nose starts between parted travel lanes without a photograph',()=>{
  const edge=(y,link)=>({points:[[0,0],[100,y]],length:Math.hypot(100,y),lanes:[link?1:2,0],oneway:true,laneWidth:3.4,half:link?4.2:6,freeway:true,link});
  const main=edge(0,false),ramp=edge(26,true),trunk=edge(0,false);
  const nose={gore:true,edges:[{out:false,edge:trunk},{out:true,edge:main},{out:true,edge:ramp}]};
  const rows=goreSections(nose);
  assert.ok(rows.length>2 && rows[0].s>10 && rows.at(-1).gap>rows[0].gap);
  assert.ok(rows.every(r=>r.b[1]>r.a[1] && !r.yellow));
  assert.deepEqual(goreSections({...nose,gore:false}),[]);
  const slip={...ramp,freeway:false,length:46,b:{channelised:true}};
  const corner={...nose,edges:[...nose.edges.slice(0,2),{out:true,edge:slip}]};
  assert.deepEqual(goreSections(corner),[]);
  slip.b.channelised=false;
  assert.ok(goreSections(corner).length>0);
  for (const arm of nose.edges) {arm.out=!arm.out;arm.edge.points.reverse();}
  const entrance=goreSections(nose);
  assert.ok(entrance.length>2 && entrance.every(r=>r.yellow && !r.exit));
});

test('the closed mapped ring sets its width and flares only the entry throat',()=>{
  const nodes=Array.from({length:8},(_,i)=>({key:i,x:15*Math.cos(i*Math.PI/4),z:-15*Math.sin(i*Math.PI/4),edges:[]}));
  const edges=nodes.map((a,i)=>{
    const b=nodes[(i+1)%8],e={a,b,oneway:true,osm:'ring',length:Math.hypot(b.x-a.x,b.z-a.z),points:[[a.x,a.z],[b.x,b.z]]};
    a.edges.push({edge:e,out:true});b.edges.push({edge:e,out:false});return e;
  });
  const arms=nodes.filter((_,i)=>i%2===0).map(n=>{
    const e={a:n,b:{edges:[]},length:40,half:4,lanes:[1,1],points:[[n.x,n.z],[n.x+40,n.z]]};
    n.edges.push({edge:e,out:true});return e;
  });
  assert.deepEqual(fitRoundabouts(edges.slice(1)),[]);
  const [r]=fitRoundabouts([...edges,...arms]);
  assert.ok(r.width>=4.5 && r.width<=6 && edges.every(e=>e.roundabout && e.half===r.width/2));
  assert.ok(arms.every(e=>e.flareA && flareAt(e,0)>1 && flareAt(e,30)===0));
  const line=laneLine(arms[0],arms[0].points,2);
  assert.ok(line[0][1]>3 && line.at(-1)[1]===2);
  for (const e of edges) {e.points=e.points.map(([x,z])=>[2*x,2*z]);e.length*=2;}
  for (const a of arms) Object.assign(a,{half:8,lanes:[2,2]});
  const [wide]=fitRoundabouts([...edges,...arms]);
  assert.ok(wide.width>=8 && wide.width<=9.5 && edges.every(e=>e.lanes[0]===2));
});

test('a crosswalk, its ramps and a median cut-through lie on one line from kerb to kerb',()=>{
  const edge={points:[[0,0],[60,0]],length:60,half:5,box:[0,0,60,0]},arm={edge,out:true,trim:8,crosswalk:true};
  const c=crossingOf(arm,[]);
  assert.ok(Math.abs(c.x-10.5)<1e-6 && c.left===5 && c.right===5);
  // A mapped crossing near it moves it there.
  assert.ok(Math.abs(crossingOf(arm,[{point:[13,1]}]).x-13)<1e-6);
  const cut=medianCuts([c],[],corridor([[0,8],[60,8]],1.5));
  assert.ok(areaOf(cut)>2.6*3*.9 && areaOf(cut)<2.6*3*1.1);
});

test('a rail separator lies flush: a track in it, a crossing within 60 m, or one ahead on its own line (the rail approach)', async () => {
  const {railOn}=await import('./medians.js');
  const ring=[[-2,0],[2,0],[2,40],[-2,40]];   // a median 40 m long along z
  const track=pts=>({vectors:{rails:[{kind:'light_rail',points:pts}]}});
  assert.equal(railOn(track([[0,-50],[0,90]]),ring),'track');   // holds the track
  assert.equal(railOn(track([[40,-50],[40,90]]),ring),false);   // a track 38 m off beside it
  const xing=(x,z)=>({vectors:{rails:[]},railPlan:{crossings:[{at:[{x,z}]}]}});
  assert.equal(railOn(xing(30,60),ring),'near');   // within 60 m
  assert.equal(railOn(xing(0,160),ring),'near');   // 120 m on along its line
  assert.equal(railOn(xing(100,140),ring),false);   // as far, but off its line
  assert.equal(railOn({vectors:{}},ring),false);
});

test('a rail separator lies flush nose to nose: its end pieces go with it (Phoenix Central, int2 audit)',()=>{
  const node=k=>({key:k,edges:[]}),a=node('a'),b=node('b');
  const way=(id,points)=>({id,points,box:[-80,-12,80,12],oneway:true,rank:5,half:5,length:160,cls:'secondary',a,b,facts:{tags:{}}});
  const edges=[way('1',[[-80,6],[80,6]]),way('2',[[80,-6],[-80,-6]])];
  // A track in only the west end of a median 160 m long that nothing shows raised: every piece of it lies flush, none keeps a raised body.
  const t={...tile,bounds:[-64,-64,64,64],padded:[-128,-128,128,128],imagery:null,decisions:{},vectors:{...tile.vectors,rails:[{kind:'light_rail',points:[[-72,0],[-60,0]]}]}};
  assert.equal(medianBodies(t,{edges},[]).bodies.length,0);
  // On the approach only (a crossing 40 m off its west end), a stretch with trees standing in it keeps its raised body: Central's planted
  // median between its side street and the track (int3 registered aerial). The rest still lies flush.
  const near={...t,vectors:{...tile.vectors,rails:[]},railPlan:{crossings:[{at:[{x:-110,z:0}]}]},lidar:{canopies:[20,36,52,68,76].map(x=>({x,z:0}))}};
  const {bodies}=medianBodies(near,{edges},[]);
  assert.ok(bodies.length>=1 && bodies.every(q=>q.box[0]>0),JSON.stringify(bodies.map(q=>q.box)));
});

test('a raised median the photograph shows pale is poured concrete; planting needs green (Northwest Boulevard, int3 audit)',()=>{
  const node=k=>({key:k,edges:[]}),a=node('a'),b=node('b');
  const way=(id,points)=>({id,points,box:[-80,-14,80,14],oneway:true,rank:5,half:5,length:160,cls:'secondary',a,b,facts:{tags:{},hpms:{median:3}}});
  const edges=[way('1',[[-80,7],[80,7]]),way('2',[[80,-7],[-80,-7]])];
  const at=imagery=>({...tile,bounds:[-64,-64,64,64],padded:[-128,-128,128,128],decisions:{},vectors:{},imagery});
  const fills=imagery=>[...new Set(medianBodies(at(imagery),{edges},[]).bodies.map(q=>q.fill))];
  assert.deepEqual(fills(survey(()=>[205,203,196])),['concrete']);
  assert.ok(fills(survey(()=>[70,120,60],()=>.45)).includes('grass'));
});
