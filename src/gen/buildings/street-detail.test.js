import test from 'node:test';
import assert from 'node:assert/strict';
import {Sink} from './mesh.js';
import {OPEN,shopPane,pane} from './openings.js';
import {supportedBays,tenantsOn,shopWall} from './shopfront.js';
import {ringEdges} from './flat.js';
import {shadeDepth,walkDisplay} from './promenade-kit.js';
import {awning} from './retail.js';
import {sillAt,apron} from './threshold.js';
import {layFlight,MAX_RISE} from './stairs.js';
import {fitRoofs} from './rooffit.js';
import {solid,heightAt} from './roof.js';
import {addPorch} from './entryplan.js';
import {assignPlaces} from '../brands/match.js';

const grey=[.29,.32,.31],F=(x,y,z)=>[x,y,z];
const e={...ringEdges([[0,0],[32,0],[32,8],[0,8]])[2],role:'front'};
const tenant=(text,s,d=-2)=>{const [x,z]=e.at(s,d);return {text,x,z,place:{confidence:.91}};};

test('interior family follows the suite through its door while all opening quads keep the same lighting key',()=>{
  for (const [category,family] of [['book_store',2],['art_gallery',3],['medical_office',1],['unclassified',0]]) {
    const sink=new Sink(),show=shopPane(sink,F,100,17,false,{place:{category}});
    show(1,100.02,1.4,2.4,OPEN.entrance,grey,8,.15);
    show(4,100.71,3.5,1.7,OPEN.store,grey,39,.15);
    const packet=sink.buf('bldgOpening','all',false);
    for (let i=0;i<8;i++) assert.equal(packet.y[i*2+1],-18-family*512);
    assert.equal(sink.counts().all,4);
  }
});

test('a sign needs an unambiguous wall, one name to a bay, the next name beside it',()=>{
  const items=[tenant('A',3),tenant('B',12),tenant('C',13),tenant('D',29),tenant('E',22,-16),tenant('F',8)];
  const p={biz:{tenants:items}};
  assert.deepEqual(tenantsOn(p,e,[e],4).map(q=>[q.i,q.item.text]),[[0,'A'],[1,'B'],[2,'C'],[3,'D']]);
  assert.deepEqual(supportedBays(items,{...e,role:'rear'},4),[]);
  assert.deepEqual(supportedBays(items,{...e,role:'side'},4),[]);
  assert.deepEqual(tenantsOn(p,e,[e,{...e}],4),[]);
  assert.deepEqual(supportedBays([tenant('B',12),tenant('A',12)],e,4).map(q=>q.item.text),['A']);
  assert.deepEqual(supportedBays([tenant('A',4,8)],e,4),[]);
});

test('an uncertain place across paving or between buildings names neither unit',()=>{
  const unit=x=>({id:x,kind:'pad',ring:[[x,0],[x+10,0],[x+10,8],[x,8]],box:[x,0,x+10,8],area:80});
  const pin=x=>({id:'a',name:'Blue Table',x,z:3,category:'restaurant',confidence:.96});
  assert.equal(assignPlaces([unit(0),unit(14)],[pin(12)]).size,0);
  assert.equal(assignPlaces([unit(0)],[pin(23)]).size,0);
  assert.equal(assignPlaces([unit(0)],[pin(5)]).get(0).anchor.text,'Blue Table');
});

test('one suite holds a door, display and clerestory on one clock without new all-distance geometry',()=>{
  const sink=new Sink(),shop=shopPane(sink,F,100,204,true);
  sink.grade=()=>100.005;sink.ground=()=> 'sidewalk';
  shop(1,100.04,1.3,2.35,OPEN.entrance,grey,19,.23);
  shop(4,100.65,3.8,1.9,OPEN.store,grey,34,.19);
  shop(3,102.7,6,.5,OPEN.store,grey,48,.1);
  const b=sink.buf('bldgOpening','all',false);
  assert.equal(sink.counts().all,6);
  assert.ok(sink.counts().near>30 && sink.counts().near<56);
  const trim=sink.output().meshes.find(m=>m.lod==='near').extra.aTrim.array;
  assert.ok(trim.includes(-461) && trim.includes(-973),'landing and lamp follow their suite');
  for (let i=0;i<12;i++) {
    assert.equal(b.y[i*2+1],-461);
    assert.ok(Math.abs(b.y[i*2]-[.04,.65,2.7][i>>2])<1e-4);
  }
});

test('promenade uses the clear display span and never adds a name to a rear entrance',()=>{
  const sink=new Sink();
  assert.equal(walkDisplay(sink,e,2,2.6,0,3,6,true,awning),false);
  assert.equal(walkDisplay(sink,e,2,6,0,3,6,true,awning),true);
  for (const m of sink.output().meshes) for (let i=0;i<m.position.length;i+=3) {
    assert.ok(m.position[i]>=2 && m.position[i]<=6);
    assert.ok(m.position[i+2]-8<=1.37);
  }
  const rear={...e,role:'rear'},row=new Sink(),p={seed:6,kind:'strip',biz:{tenants:[tenant('Wrong side',4)]}};
  const pal={wall:grey,accent:grey,upper:grey,coping:grey,frame:grey,code:1};
  shopWall(row,p,rear,[rear,e],{floor:0,top:5,pal,random:()=>.5,seed:6,kind:p.kind,primary:false,walk:true});
  assert.equal(row.signs?.length ?? 0,0);
  assert.ok(row.counts().near>0);
});

test('matched commercial walls shade hot exposures only where the projection fits',()=>{
  const depth=(group,ground)=>shadeDepth({ground},{district:{group}},e,0,7,1.05);
  assert.equal(depth('midwest',()=>'sidewalk'),1.05);
  assert.ok(depth('desert',()=>'sidewalk')>1.85);
  assert.equal(depth('desert',(x,z)=>z>9.6?'road':'sidewalk'),1.05);
});

test('finished walk and garage grades are local, with no apron over a curb or grass',()=>{
  const sink=new Sink();
  sink.grade=(x,z)=>100+x*.035-z*.025;
  sink.ground=()=> 'sidewalk';
  pane(sink,F,0,101.1,2,2.6,OPEN.entrance,grey,8);
  const b=sink.buf('bldgOpening','all',false);
  assert.ok(Math.abs(b.p[1]-100.06)<.001);
  for (const s of [-6,0,6]) {
    const sill=sillAt(sink.grade,s,2.74);
    assert.ok(sill>=sink.grade(s,.26) && sill-sink.grade(s,.26)<.05);
  }
  for (const surface of ['curb','water','ground','road','driveway']) {
    const lane=new Sink();lane.grade=sink.grade;lane.ground=()=>surface;
    apron(lane,F,0,100,4.88,'garage');
    assert.equal(lane.counts().near>0,surface==='driveway');
    assert.equal(lane.colliders.length,0);
  }
  for (const slope of [-.24,.12,.19]) {
    const f=layFlight(1.9,d=>slope*d,1.05);
    assert.ok(f.rise<=MAX_RISE);
    assert.equal(f.foot,slope*f.end);
  }
});

test('dock guards stay outside a 2.7 m truck bay and the slab follows grade',()=>{
  const sink=new Sink();
  sink.grade=(x,z)=>z*.07;sink.ground=()=> 'hard';
  apron(sink,F,0,0,2.7,'dock');
  const m=sink.output().meshes[0],p=m.position;
  for (let k=0;k<p.length;k+=3) if (Math.abs(p[k])<1.35) assert.ok(Math.abs(p[k+1]-.07*p[k+2]-.017)<.001);
  assert.equal(sink.colliders.length,0);
});

test('a measured cross ridge ends under the receiving slope, including a non-grid valley',()=>{
  const main=solid({rect:[0,0,16,10],eave:3,type:'gable',axis:'u',slope:10/24,main:true});
  const wing=solid({rect:[5,10,11,15],eave:3,type:'gable',axis:'v',slope:.5,parent:0,side:1});
  const plane=(a,b,c,poly)=>({a,b,c,poly,pitch:24,area:22});
  const obs={ridge:5.1,planes:[
    plane(0,10/24,3,[[0,0],[16,0],[16,5],[0,5]]),
    plane(0,-10/24,3+100/24,[[0,5],[16,5],[16,10],[11,10],[8,6.4],[5,10],[0,10]]),
    plane(.5,0,.5,[[5,10],[8,6.4],[8,15],[5,15]]),
    plane(-.5,0,8.5,[[8,6.4],[11,10],[11,15],[8,15]])]};
  const fit=fitRoofs([main,wing],obs,s=>s),[body,garage]=fit.solids;
  assert.ok(fit.after<fit.before);
  assert.equal(garage.axis,'v');
  assert.ok(Math.abs(garage.rect[1]-6.4)<.01);
  assert.ok(Math.abs(heightAt(garage,8,garage.rect[1])-heightAt(body,8,garage.rect[1]))<.005);
  const plan={solids:[body],front:1,slope:body.slope};
  addPorch(plan,{model:{porch:'gable',post:'square',tone:2}},{s:3,free:[0,5],run:{solid:0,u0:0,v0:10,ru:1,rv:0,nu:0,nv:1}});
  const roof=plan.solids.at(-1),x=(roof.rect[0]+roof.rect[2])/2;
  assert.ok(Math.abs(heightAt(roof,x,roof.rect[1])-heightAt(body,x,roof.rect[1]))<.005);
});
