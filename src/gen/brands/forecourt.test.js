import test from 'node:test';
import assert from 'node:assert/strict';
import {Sink} from '../buildings/mesh.js';
import {frame,inside,rectPoly} from '../buildings/poly.js';
import {coverFrame,coversOf} from '../buildings/covers.js';
import {buildCanopy} from '../buildings/civic.js';
import {fuelSpots} from '../buildings/fuel.js';
import {ringEdges} from '../buildings/flat.js';
import {Space,meets} from '../../world/clearance.js';
import {pumpsOf} from '../../game/traffic/fuel.js';
import {canopyCeiling,canopyDetails,clearApproach} from './forecourt.js';
import {siteSign,signSize} from './pieces.js';
import {brandFinish} from './finish.js';
import {placeSiteSigns} from './site-sign.js';

const roof=(w,d,angle=0)=>{
  const f=frame(0,0,angle),ring=rectPoly([-w/2,-d/2,w/2,d/2]).map(q=>f.world(...q));
  const p={id:'roof',kind:'canopy',fuel:true,b:{},brand:'holiday',reg:{ring,frame:f},f:{area:w*d},seed:34,
    massing:{height:5.8},finish:{roof:{colour:[.6,.6,.6],code:3}}};
  brandFinish(p);return p;
};

test('a roadside cabinet leaves the shop approach open even without a mapped path',()=>{
  for (const brand of ['tacobell','caribou','mcdonalds']) for (const a of [0,.27]) {
    const sink=new Sink(),tile={bounds:[-70,-70,70,70],height:()=>0,surfaceAt:()=>'ground'};
    tile.space=new Space(tile);
    const p={id:'shop',kind:'pad',b:{id:'shop',box:[-11,-8,11,8]},f:{area:352,len:22},center:[0,0],door:{x:0,z:-8,dirX:Math.sin(a),dirZ:-Math.cos(a)},biz:{anchor:{brand}}};
    const ctx={roadsNear:()=>[{road:{cls:'residential'},x:0,z:-20,tx:1,tz:0,d:20,weight:1}],nearBuildings:()=>[]};
    placeSiteSigns(sink,{buildings:[p]},tile,ctx);
    const sign=sink.colliders.find(c=>c.kind==='sign');
    assert.ok(sign);
    const offsets=sign.ring.map(([x,z])=>x*p.door.dirZ-(z+8)*p.door.dirX);
    assert.ok(Math.min(...offsets)>1.3 || Math.max(...offsets)<-1.3);
  }
});

test('rotated short, twin and multi-row stops keep cars clear and drivers at the nozzle',()=>{
  for (const [w,d] of [[10,7],[13.8,11],[15.9,13.7],[20,15.07],[20,16],[28,9],[42,22],[65,14]]) for (const angle of [0,.31,1.93]) {
    const p=roof(w,d,angle),{posts,islands}=coverFrame(p);
    assert.ok(islands.length>0 && posts.length===islands.length);
    if (d===15.07) assert.deepEqual(islands.map(i=>i.pumps.length),[2,2]);
    const cars=[];
    for (const [k,i] of islands.entries()) {
      for (const q of fuelSpots(i,'pump'+k)) {
        const [ux,uz]=q.dir,car={x:q.x,z:q.z,ux,uz,hu:2.76,hv:1.1};
        assert.ok(!cars.some(c=>meets(car,c,.15)));
        cars.push(car);
        assert.ok(!clearApproach(islands,null,q.x+ux*5,q.z+uz*5,.3));
        const [nozzle]=pumpsOf({meta:{buildings:{fuel:[q]}}});
        const [a,b]=nozzle.hose,[x,z]=posts[k];
        assert.ok(Math.hypot(a-x,b-z)>1.05);
        assert.ok(Math.abs(Math.hypot(q.stand[0]-a,q.stand[1]-b)-.89)<1e-6);
        assert.ok(i.bin==null || Math.abs(i.bin-((a-i.x)*Math.cos(i.angle)+(b-i.z)*Math.sin(i.angle)))>1);
      }
    }
  }
});

test('mapped through lanes set island pitch, heading, posts and fuel stops across detail passes',()=>{
  for (const angle of [0,.71,1.94]) for (const wide of [false,true]) {
    const p=wide?roof(30.78,13.65,angle):roof(15.69,15.46,angle);
    const {frame:f}=p.reg,lines=wide?[-9.25,-.8,7.9]:[-1.2];
    const roads=lines.flatMap(a=>[[-9,0],[0,9]].map(span=>({cls:'service',
      points:span.map(t=>wide?f.world(a+.012*t,t):f.world(t,a+.012*t))})));
    const height=()=>0,tile={vectors:{roads},bounds:[-50,-50,50,50],height,rawHeight:height,surfaceAt:()=>'hard'};
    const [cover]=coversOf([p],tile);
    assert.equal(cover.islands.length,lines.length+1);
    assert.deepEqual(coverFrame(p).islands,cover.islands);
    const cars=[];
    for (const [k,i] of cover.islands.entries()) {
      const [dx,dz]=f.localDir(Math.cos(i.angle),Math.sin(i.angle));
      assert.ok(Math.abs(wide?dx:dz)<1e-6);
      const across=q=>f.local(...q)[wide?0:1];
      for (const a of lines) assert.ok(Math.abs(across(cover.posts[k])-a)>3.5);
      for (const q of fuelSpots(i,'pump'+k)) {
        const [ux,uz]=q.dir,car={x:q.x,z:q.z,ux,uz,hu:2.76,hv:1.1};
        assert.ok(!cars.some(c=>meets(c,car,.15)));
        cars.push(car);
      }
    }
    const reverse=wide?roof(30.78,13.65,angle):roof(15.69,15.46,angle);
    assert.deepEqual(coverFrame(reverse,roads.toReversed()).islands,cover.islands);
    const sink=new Sink();
    tile.space=new Space(tile);
    sink.own('b:roof','metal');
    buildCanopy(sink,p,tile,{buildings:[p]});
    assert.equal(sink.output().fuel.length,cars.length);
  }
});

test('an apron, a short spur, conflicting axes or an elevated road cannot redirect pumps',()=>{
  const expected=coverFrame(roof(16,16)).islands;
  const along={cls:'service',points:[[-10,0],[10,0]]};
  for (const roads of [[{...along,points:[[-12,0],[1,0]]}],[{...along,points:[[-12,7],[12,7]]}],
    [{...along,bridge:true}],[{...along,cls:'primary'}],[along,{...along,points:[[0,-10],[0,10]]}]])
    assert.deepEqual(coverFrame(roof(16,16),roads).islands,expected);
});

test('roof laps, columns and drain pans stay inside notched roofs with a bounded near mesh',()=>{
  const p=roof(26,16);
  p.reg.ring=[[-13,-8],[13,-8],[13,8],[2,8],[2,-2],[-3,-2],[-3,8],[-13,8]];
  const {posts,f,o}=coverFrame(p),sink=new Sink();
  canopyDetails(sink,p.reg.ring,f,o,8,posts);
  assert.ok(posts.length>0 && posts.every(q=>inside(...q,p.reg.ring)));
  assert.equal(sink.counts().all,0);
  assert.ok(sink.counts().near>10 && sink.counts().near<96);
  const [m]=sink.output().meshes;
  for (let i=0;i<m.position.length;i+=3) {
    const [x,y,z]=m.position.slice(i,i+3);
    assert.ok(inside(x,z,p.reg.ring) && y>7.86 && y<8);
  }
});

test('soffit joints and light frames stay within a notched station roof and preserve headroom',()=>{
  const p=roof(26,16);
  p.reg.ring=[[-13,-8],[13,-8],[13,8],[2,8],[2,-2],[-3,-2],[-3,8],[-13,8]];
  const {posts,f,o}=coverFrame(p),sink=new Sink();
  canopyCeiling(sink,p.reg.ring,f,o,5,posts);
  const out=sink.output();
  assert.equal(out.meshes.length,2);
  for (const m of out.meshes) for (let i=0;i<m.position.length;i+=3) {
    const [x,y,z]=m.position.slice(i,i+3);
    assert.ok(inside(x,z,p.reg.ring) && y>=4.95 && y<5);
  }
});

test('shop approach, generated fittings, fuel metadata and headroom agree',()=>{
  const p=roof(22,16),sink=new Sink(),height=()=>12;
  const shop={id:'shop',kind:'pad',reg:{ring:rectPoly([-14,14,14,29])},center:[0,21.5],door:{x:7,z:14,dirX:0,dirZ:-1},
    f:{area:420},biz:{fuel:true,anchor:{brand:'holiday'}}};
  assert.equal(clearApproach([],{e:ringEdges(shop.reg.ring)[0],door:shop.door},7,12,.6),false);
  const tile={stage:2,bounds:[-80,-80,80,80],height,rawHeight:height,surfaceAt:()=>'hard'};
  tile.space=new Space(tile);
  sink.own('b:roof','metal');
  buildCanopy(sink,p,tile,{buildings:[p,shop]});
  const [cover]=coversOf([p],tile),out=sink.output();
  assert.ok(out.colliders.some(c=>c.kind==='post' && c.y1===cover.y && c.y1>=16.5));
  assert.equal(out.fuel.length,2*out.colliders.filter(c=>c.kind==='pump').length);
  assert.ok(out.meshes.every(m=>m.position.every(Number.isFinite)));
  assert.ok(out.colliders.every(c=>Number.isFinite(c.y0) && Number.isFinite(c.y1)));
  assert.ok(out.colliders.some(c=>c.kind==='post' && c.type==='prism'));
  const replay=new Sink();
  tile.stage=3;
  tile.space.solids(out.colliders);
  replay.own('b:roof','metal');
  buildCanopy(replay,p,tile,{buildings:[p,shop]});
  const trim=result=>result.meshes.filter(m=>m.lod==='near').map(m=>m.position);
  assert.deepEqual(trim(replay.output()),trim(out));
});

test('both pylon legs and the full cabinet match the site claim at each fit',()=>{
  const lines=[{text:'Holiday',ink:'#eeeeee',panel:'#c1202c'}];
  for (const form of ['pylon','pole','monument']) for (const fit of [1,.8,.64]) {
    const sink=new Sink(),size=signSize(form,lines,fit,true);
    siteSign(sink,{x:0,z:0,dir:[0,1],ground:0},form,lines,{price:true,fit});
    const {meshes,colliders}=sink.output(),legs=colliders.filter(c=>c.kind==='post');
    assert.equal(legs.length,form==='monument'?0:size.w>3?2:1);
    if (legs.length===2) assert.ok(legs.every(c=>Math.abs(c.z)>c.r+1));
    assert.equal(colliders.find(c=>c.kind==='sign').y1,size.top);
    const cabinet=meshes.filter(m=>m.material==='bldgTrim');
    assert.ok(cabinet.every(m=>m.bounds[4]<=size.top+1e-5 && m.bounds[5]<=size.hu));
    const letters=meshes.find(m=>m.material==='bldgSign');
    assert.ok(letters.bounds[0]<0 && letters.bounds[3]>0);
  }
});
