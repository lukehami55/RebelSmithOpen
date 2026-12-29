import test from 'node:test';
import assert from 'node:assert/strict';
import {frame} from './poly.js';
import {flatLook} from './flats.js';
import {driveFront,shopDoor,lobbyDoor,apartmentDoor,pickupWindow,warehouseOffice} from './frontage.js';
import {chooseDoor,chooseGarage} from './houseplan.js';
import {ringEdges} from './flat.js';
import {bigBoxWall,mainFront,docks,backWall} from './retail.js';
import {shopWall,stripDoor,driveWindow} from './shopfront.js';
import {mainstreetDoor,buildMainstreet} from './mainstreet.js';
import {mainstreetFinish} from './mainstreet-style.js';
import {streetLevel} from './highrise.js';
import {buildApartment} from './apartment.js';
import {OPEN,pane,shopPane} from './openings.js';
import {towerFinish,towerUse} from './finishes.js';
import {rng} from '../../core/rng.js';
import {regionAt} from '../../core/region.js';
import {FRONTS} from './palette.js';
import {planWalks} from '../ground/drives/plan.js';
import {Sink} from './mesh.js';

const rect=[[0,0],[20,0],[20,10],[0,10]];
const hint={strong:true,edge:.8,house:5.2,street:5.2,length:12,road:{cls:'residential'}};
const run={u0:0,v0:10,ru:1,rv:0,nu:0,nv:1,len:20,reach:10};

test('the fitted drive sets the bay centre and leaves the adjacent entry free on a rotated house',()=>{
  for (const angle of [0,.6,2.7]) {
    const f=frame(251,13,angle),[dirX,dirZ]=f.dir(0,1),[x,z]=f.world(2,12);
    const h={...hint,x,z,dirX,dirZ,points:[f.world(8,12),f.world(8,24)]};
    const o={tile:{},f,area:200,drives:[],random:()=>.5,hint:h};
    const g=chooseGarage([run],o),d=chooseDoor([run],g,o);
    assert.ok(Math.abs(g.s-8)<1e-6);
    assert.ok(Math.abs(g.s-d.s)>g.w/2+1);
    assert.equal(driveFront({frame:f,ring:rect.map(q=>f.world(...q))},0,h),1);
  }
});

test('alleys, side passages and faint strips do not turn the front',()=>{
  const reg={frame:frame(0,0,0),ring:rect},h={...hint,dirX:0,dirZ:1,points:[[8,12],[8,24]]};
  assert.equal(driveFront(reg,0,{...h,road:{cls:'service',service:'alley'}}),0);
  assert.equal(driveFront(reg,0,{...h,points:[[21,12],[21,24]]}),0);
  assert.equal(driveFront(reg,0,{...h,strong:false}),0);
  assert.equal(driveFront(reg,3,h),3);
});

test('a narrow drive leaves room for a door on a short facade, even with no elevation or imagery',()=>{
  const r={...run,len:7},h={...hint,house:2.8,street:3.3,dirX:0,dirZ:1,points:[[3.5,12],[3.5,24]]};
  const o={tile:{},f:frame(0,0,0),area:180,drives:[],random:()=>.5,hint:h};
  const g=chooseGarage([r],o);
  assert.deepEqual(g.doors,[2.74]);
  assert.ok(chooseDoor([r],g,o));
  assert.ok(chooseGarage([run],{...o,hint:{strong:false}}).s>2);
});

test('only a path ending toward a shop wall can move the entrance and its walk',()=>{
  const p={kind:'pad',front:1,reg:{frame:frame(0,0,0),ring:rect}};
  const paths=[{points:[[2,11],[8,11]]},{points:[[6,10],[6,19]],bridge:true},{points:[[19,10],[19,17]]}];
  assert.equal(shopDoor(p,paths).x,10);
  const d=shopDoor(p,[...paths,{points:[[14,18],[14,11]]}]);
  assert.deepEqual([d.x,d.z,d.s,...d.path],[14,10,14,14,11]);
});

test('the rendered shop doorway and the opening between the portal colliders meet the path',()=>{
  const p={kind:'bigbox',b:{name:''},front:1,reg:{frame:frame(0,0,0),ring:rect}};
  p.door=shopDoor(p,[{points:[[14,11],[14,18]]}]);
  const sink=new Sink(),e=mainFront(ringEdges(rect,p)),paint=[.5,.5,.5];
  sink.own('shop');
  const pal={wall:paint,upper:paint,accent:paint,coping:paint,frame:paint,code:1};
  bigBoxWall(sink,p,e,{main:true,pal,seed:0,floor:0,top:8,random:()=>0});
  assert.deepEqual([sink.panes[0],sink.panes[2]],[p.door.x,p.door.z]);
  const [left,right]=sink.colliders;
  assert.ok(Math.max(...left.ring.map(q=>q[0]))<p.door.x-1);
  assert.ok(Math.min(...right.ring.map(q=>q[0]))>p.door.x+1);
});

const grey=[.45,.46,.47],pal={wall:grey,upper:grey,accent:grey,coping:grey,frame:grey,code:1};
function building(width,angle=0,seed=7) {
  const f=frame(250,-5,angle),ring=[[0,0],[width,0],[width,12],[0,12]].map(q=>f.world(...q));
  return {b:{minHeight:0},f:{area:width*12},reg:{frame:f,ring,box:[0,0,width,12]},front:1,
    seed,random:rng(seed),finish:{frame:grey,roof:{colour:grey,code:0}},massing:{height:18,storeys:4}};
}
// Inspect the emitted quad rather than the planner's own answer.
function centres(sink,type) {
  const b=sink.buf('bldgOpening','all',false),out=[];
  for (let i=0;i<b.count;i+=4) if (Math.floor(b.x[4*i+2]/256)%32===type) {
    out.push([(b.p[i*3]+b.p[i*3+3])/2,(b.p[i*3+2]+b.p[i*3+5])/2]);
  }
  return out;
}

test('independent shops can share a hotel podium, with doors only onto walkable ground',()=>{
  const p=building(32.2,.61);
  p.kind='tower';p.b.name='Grand Park Hotel';p.f.zone={};p.era='mid';
  const e=mainFront(ringEdges(p.reg.ring,p));
  p.biz={tenants:[{text:'Grand Park Suites',place:{category:'resort',confidence:.95}},
    ...[2.3,29.9].map((a,i)=>{
      const [x,z]=e.at(a,-2);
      return {text:['Books','Stationery'][i],x,z,place:{category:'book_store',confidence:.96}};
    })]};
  const s=towerFinish(p);
  assert.equal(s.use,'hotel');
  for (const surface of ['sidewalk','road']) {
    const sink=new Sink();
    streetLevel({sink,p,e,y0:0,podium:5,baseCode:1,baseColour:grey,random:p.random,seed:p.seed,s,main:true,tile:{surfaceAt:()=>surface},top:18});
    assert.equal(centres(sink,OPEN.store).length,2);
    assert.equal(centres(sink,OPEN.entrance).length,surface==='road'?1:3);
  }
  const [x,z]=e.at(12,-3);
  p.biz.tenants.push({text:'Cafe',x,z,food:true,place:{category:'cafe',confidence:.9}});
  for (const surface of ['sidewalk','road']) {
    const sink=new Sink();
    streetLevel({sink,p,e,y0:0,podium:5,baseCode:1,baseColour:grey,random:p.random,seed:p.seed,s,main:false,tile:{surfaceAt:()=>surface},top:18});
    assert.equal(centres(sink,OPEN.entrance).length,0);
    assert.equal(centres(sink,OPEN.store).length,surface==='road'?0:7);
    assert.equal(centres(sink,OPEN.small).length,surface==='road'?0:7);
  }
  p.b.name='Grand Office';
  assert.notEqual(towerUse(p),'hotel');
});

test('a medical tower has screened rooms and keeps an independently located pharmacy',()=>{
  const p=building(32.2,.61);
  p.kind='tower';p.b.kind='hospital';p.f.zone={medical:true};p.era='mid';
  const e=mainFront(ringEdges(p.reg.ring,p)),[x,z]=e.at(2.3,-2);
  const s=towerFinish(p);
  assert.equal(s.use,'medical');assert.equal(s.clad,1);
  for (const retail of [false,true]) {
    const sink=new Sink();
    p.biz={tenants:retail?[{text:'Pharmacy',x,z,place:{category:'pharmacy',confidence:.99}}]:[]};
    streetLevel({sink,p,e,y0:0,podium:5,baseCode:1,baseColour:grey,random:p.random,seed:p.seed,s,main:true,tile:{surfaceAt:()=> 'sidewalk'},top:18});
    assert.equal(centres(sink,OPEN.store).length,Number(retail));
    assert.equal(centres(sink,OPEN.entrance).length,1);
    assert.equal(centres(sink,OPEN.lobby).length,2);
    assert.equal(centres(sink,OPEN.punched).length,4-Number(retail));
  }
  p.b.kind='retail';p.f.area=1800;assert.equal(towerUse(p),'office');
  p.biz.anchor={place:{category:'hotel'}};assert.equal(towerFinish(p).style,7);
  p.b.facadeMaterial='glass';assert.equal(towerFinish(p).style,3);
});

test('reception windows replace displays only for supported business categories',()=>{
  const p=building(18),e=mainFront(ringEdges(p.reg.ring,p));
  for (const [category,type] of [['bank',OPEN.lobby],['dental_clinic',OPEN.lobby],['book_store',OPEN.store],[undefined,OPEN.store]]) {
    const sink=new Sink();
    shopPane(sink,e.F,0,7,false,{place:{category}})(4,.3,3,2.4,OPEN.store,grey,9,.2);
    assert.equal(centres(sink,type).length,1);
  }
});

test('rotated lobby, main street and strip frontage share the doorway with the walk',()=>{
  for (const kind of ['office','mainstreet','strip']) for (const [width,angle] of [[18.4,.61],[34,2.8],[53,-1.1]]) {
    const p=building(width,angle),edges=ringEdges(p.reg.ring,p),e=mainFront(edges),sink=new Sink();
    p.kind=kind;
    const paths=[{points:[e.at(4.6,1.2),e.at(4.6,9)]}];
    if (kind==='office') {
      p.door=lobbyDoor(p,paths);
      assert.ok(p.door.s<width/2);
      streetLevel({sink,p,e,y0:0,podium:5,baseCode:1,baseColour:grey,random:p.random,seed:p.seed,s:p.finish,main:true,tile:{},top:18});
    } else if (kind==='strip') {
      p.door=stripDoor(p,paths);
      shopWall(sink,p,e,edges,{floor:0,top:5,pal,random:p.random,seed:p.seed,kind,primary:true});
    } else {
      p.finish.main=mainstreetFinish(p,p.random,width);
      p.door=mainstreetDoor(p,paths);
      buildMainstreet(sink,p,{height:()=>0},{nearBuildings:()=>[]});
    }
    const d=p.door,doors=centres(sink,OPEN.entrance);
    assert.ok(doors.some(([x,z])=>{
      // On the walk's own line; a shop's door may be set back from the wall.
      const back=(d.x-x)*e.nx+(d.z-z)*e.nz;
      return Math.abs((x-d.x)*e.rx+(z-d.z)*e.rz)<.02 && back>-.02 && back<(kind==='mainstreet'?1.35:.02);
    }),kind+' '+width);
    if (d.path) assert.equal(planWalks({buildingPlan:{frontage:[{door:d}]}},[]).length,1);
  }
});

test('a glazed entry follows grade under a fixed head, with one quad and limited near trim',()=>{
  const sink=new Sink();
  sink.grade=()=>.21;
  pane(sink,(s,y,o)=>[s,y,o],0,.05,2.8,3,OPEN.entrance,grey,7,.3);
  const {all,near}=sink.counts(),b=sink.buf('bldgOpening','all',false);
  assert.equal(all,2);
  assert.ok(near>0 && near<=32);
  assert.ok(Math.abs(b.p[1]-.245)<1e-5 && Math.abs(b.p[7]-3.05)<1e-5);
  assert.equal(sink.colliders.length,0);
});

test('an apartment bay follows its walk even when the exposed run changes slightly',()=>{
  for (const [type,year,found] of [['corridor',1990,OPEN.entrance],['block',1955,OPEN.sidelite]]) {
    const p=building(31,.4),sink=new Sink(),e=mainFront(ringEdges(p.reg.ring,p));
    p.kind='apartment';
    p.flats={...flatLook({f:{fix:[0,0],seed:1,len:31,wid:12,year},massing:{storeys:3},district:{group:'midwest'}}),type,hall:type==='block'?'closed':'lobby',core:19};
    p.door=apartmentDoor(p,[{points:[e.at(8,1),e.at(8,5)]}]);
    p.reg.ring[2]=p.reg.frame.world(31.6,12);
    p.district={group:'midwest'};
    p.style={trim:grey,frame:grey,foundation:grey};
    const skin={code:1,colour:grey};
    Object.assign(p.finish,{flatChance:0,pal:{lower:skin,upper:skin}});
    buildApartment(sink,p,{height:()=>0},{nearBuildings:()=>[]});
    assert.ok(centres(sink,found).some(([x,z])=>Math.hypot(x-p.door.x,z-p.door.z)<.02));
  }
});

test('warehouse office follows a mapped path and opposing loading doors avoid a blocked apron',()=>{
  const p=building(42),e=mainFront(ringEdges(p.reg.ring,p)),sink=new Sink();
  p.door=warehouseOffice(p,e,[{points:[e.at(12,1),e.at(12,8)]}]).door;
  assert.equal(warehouseOffice(p,e).door.s,12);
  sink.ground=(x,z)=>x<267?'building':'parking';
  docks(sink,p,e,{floor:0,top:7,pal,random:()=>0,seed:7,grade:()=>0,share:.4});
  const doors=centres(sink,OPEN.dock);
  assert.equal(doors.length,4);
  assert.ok(doors.every(([x])=>x>268.65));
  assert.equal(centres(sink,OPEN.service).length,1);
  const blocked=new Sink();
  blocked.ground=()=>'water';
  docks(blocked,p,e,{floor:0,top:7,pal,random:()=>0,seed:7,grade:()=>0});
  assert.equal(blocked.counts().all,0);
});

test('a downpipe cannot run through the centre of a service door',()=>{
  const p=building(9),e=ringEdges(p.reg.ring,p).find(q=>q.role==='rear'),sink=new Sink();
  backWall(sink,p,e,{floor:0,top:5,pal,random:()=>.5,seed:1,grade:()=>0,kind:'pad'});
  const [[x]]=centres(sink,OPEN.service);
  const b=[...sink.buffers.values()].find(q=>q.fade===110);
  for (let i=0;i<b.count;i++) assert.ok(Math.abs(b.p[i*3]-x)>.75);
});

test('a pickup keeps dining bays on the public end and out of a pharmacy',()=>{
  const p=building(36,.37),e=ringEdges(p.reg.ring,p).find(e=>e.role==='rear');
  p.driveThrough={s:20};
  const [x,z]=e.at(0,4);
  p.door={x,z};
  for (const food of [true,false]) {
    const sink=new Sink();
    p.biz={anchor:{food}};
    driveWindow(sink,p,e,{floor:0,top:3,seed:7,pal,grade:()=>0});
    const panes=centres(sink,OPEN.store);
    assert.equal(panes.length,food?2:0);
    assert.ok(panes.every(([u,v])=>Math.hypot(u-x,v-z)<13));
    assert.equal(centres(sink,OPEN.punched).length,1);
    const b=sink.buf('bldgOpening','all',false);
    assert.equal(b.y[1],food?-264:-8);
  }
});

test('a pharmacy shelter reaches the mapped queue only with headroom',()=>{
  const p=building(36,.37),e=ringEdges(p.reg.ring,p).find(e=>e.role==='rear');
  p.brand='cvs';
  const reach=(top,laneGap)=>{
    const sink=new Sink(),[x,z]=e.at(0);
    p.driveThrough={s:e.len/2,laneGap};
    driveWindow(sink,p,e,{floor:0,top,seed:7,pal,grade:()=>0});
    const b=sink.buf('bldgTrim');
    let far=0;
    for (let i=0;i<b.count;i++) far=Math.max(far,(b.p[i*3]-x)*e.nx+(b.p[i*3+2]-z)*e.nz);
    return far;
  };
  assert.ok(reach(5,3)>3.8);
  assert.ok(reach(5)<1.3);
  assert.ok(reach(3,3)<1.3);
});

test('pickup chooses a parallel mapped queue and renders on that exact wall',()=>{
  for (const angle of [0,.48,2.6]) {
    const p=building(32,angle),sink=new Sink(),edges=ringEdges(p.reg.ring,p),rear=edges.find(e=>e.role==='rear');
    const lane={cls:'service',points:[rear.at(2,3.5),rear.at(9,3.2),rear.at(14,3.2)]};
    assert.equal(pickupWindow(p,[lane],false),null);
    for (const service of ['driveway','alley','parking_aisle']) assert.equal(pickupWindow(p,[{...lane,service}],false),null);
    const at=p.driveThrough=pickupWindow(p,[lane],true);
    assert.equal(at.edge,rear.i);
    assert.ok(at.laneGap>3.2 && at.laneGap<3.5);
    assert.equal(pickupWindow(p,[],true).laneGap,undefined);
    assert.deepEqual(pickupWindow(p,[{...lane,service:'drive_through'}],false),at);
    assert.ok(at.s>5 && at.s<11);
    driveWindow(sink,p,rear,{floor:0,top:5,seed:7,pal,grade:()=>0});
    const [[x,z]]=centres(sink,OPEN.punched);
    assert.ok(Math.hypot(x-at.x,z-at.z)<.02);
  }
});

test('Chick-fil-A spans two parallel signed queues, never an adjacent parking aisle',()=>{
  const p=building(32,.36),e=ringEdges(p.reg.ring,p).find(q=>q.role==='rear');
  p.brand='chickfila';
  const lane=d=>({cls:'service',service:'drive_through',points:[e.at(3,d),e.at(29,d)]});
  const inner=lane(2.5),outer=lane(5.8);
  assert.equal(pickupWindow(p,[inner,{...outer,service:'parking_aisle'}],true).outerGap,undefined);
  assert.equal(pickupWindow(p,[inner,lane(4.1)],true).outerGap,undefined);
  p.driveThrough=pickupWindow(p,[outer,inner],true);
  assert.ok(Math.abs(p.driveThrough.outerGap-5.8)<.01);
  for (const blocked of [false,true]) {
    const sink=new Sink();
    if (blocked) sink.ground=()=>'building';
    driveWindow(sink,p,e,{floor:0,top:5,seed:7,pal,grade:()=>0});
    const b=sink.buf('bldgTrim'),[x,z]=e.at(0);
    let reach=0;
    for (let i=0;i<b.count;i++) reach=Math.max(reach,(b.p[i*3]-x)*e.nx+(b.p[i*3+2]-z)*e.nz);
    assert.ok(blocked?reach<4:reach>7);
  }
});

test('a Walgreens corner vestibule still follows an explicit approach',()=>{
  const p=building(32);p.brand='walgreens';
  const e=mainFront(ringEdges(p.reg.ring,p));
  const d=shopDoor(p,[]);
  assert.ok(Math.min(d.s,e.len-d.s)<=5);
  assert.equal(shopDoor(p,[{points:[e.at(15,5),e.at(15,.25)]}]).s,15);
});

test('shop walls are as mixed as real main streets: by the place, one colour to a building, and no grey sameness',()=>{
  const place=(lat,lon,storeys=2)=>{
    const seen=Array(7).fill(0),region=regionAt(lat,lon);
    let same=0,pairs=0,leases=0,before=null,next=0;
    for (let i=0;i<900;i++) {
      const seed=Math.imul(i+1,0x9E3779B1)>>>0,main=mainstreetFinish({f:{seed,area:700,region,cornice:i%2===0},massing:{storeys},seed:seed&255},rng(seed),26),[a,b]=main.fronts;
      const of=c=>FRONTS.findIndex(l=>l.some(q=>q.every((v,k)=>Math.abs(v-c[k])<1e-9))),f=of(a.colour);
      if (f>=0) seen[f]++;
      pairs++;same+=a.colour.join()===b.colour.join();leases+=a.shop.join()===b.shop.join() && a.awning.join()===b.awning.join();
      if (before!==null) next+=before===a.colour.join();
      before=a.colour.join();
    }
    return {seen:seen.map(v=>v/900),same:same/pairs,leases:leases/pairs,next:next/900};
  };
  const east=place(35.7,-80.5),west=place(38.96,-95.24),coast=place(38.2,-122.6);
  for (const q of [east,west,coast]) {
    assert.ok(q.same>.8 && q.same<.99,`${q.same} of the buildings are of one colour`);
    assert.ok(q.leases<.1,'its shops differ');
    assert.ok(q.next<.15,'the building next door differs');
    assert.ok(q.seen[4]<.12,`${q.seen[4]} grey`);
    assert.ok(Math.max(...q.seen)<.6 && q.seen[3]>.04 && q.seen[5]+q.seen[6]>.02,q.seen.map(v=>v.toFixed(2)).join(' '));
  }
  assert.ok(east.seen[0]>.35 && east.seen[0]>west.seen[0]*1.2 && west.seen[0]>coast.seen[0],'red brick in the east');
  assert.ok(place(38.96,-95.24,4).seen[0]>place(38.96,-95.24,1).seen[0],'tall blocks are red more often');
});
