import test from 'node:test';
import assert from 'node:assert/strict';
import {rng} from '../../core/rng.js';
import {frame} from './poly.js';
import {Sink} from './mesh.js';
import {OPEN} from './openings.js';
import {ringEdges} from './flat.js';
import {bigBoxWall} from './retail.js';
import {buildTrade} from './trades.js';
import {washArch} from './trades-site.js';
import {FINISH} from './style.js';

const grey=[.42,.39,.35],pal={wall:grey,upper:grey,accent:grey,coping:grey,frame:grey,code:1};
function building(w,seed=7,angle=0) {
  const f=frame(0,0,angle),ring=[[0,0],[w,0],[w,12],[0,12]].map(q=>f.world(...q));
  return {b:{},f:{area:w*12},reg:{frame:f,ring,box:[0,0,w,12]},front:1,seed,random:rng(seed),
    finish:{pal,roof:{colour:grey,code:0}},massing:{height:7,storeys:2}};
}
function openings(sink,p) {
  const m=sink.buf('bldgOpening','all',false),out=[];
  for (let i=0;i<m.count;i+=4) {
    const at=k=>p.reg.frame.local(m.p[k*3],m.p[k*3+2]),[x,z]=at(i),[u]=at(i+1);
    out.push({a:Math.min(x,u),b:Math.max(x,u),z,type:Math.floor(m.x[4*i+2]/256)%32,unit:m.y[2*i+1]});
  }
  return out;
}

test('both sidelights sit in the portal and share the entrance trading hours',()=>{
  for (const width of [14.1,26,64,125]) {
    const p=building(width,47,.63),e=ringEdges(p.reg.ring,p)[2],sink=new Sink();
    p.door={s:width*.41};
    bigBoxWall(sink,p,e,{main:true,pal,seed:p.seed,floor:0,top:8});
    const [left,right]=sink.colliders.map(c=>c.ring.map(q=>p.reg.frame.local(...q)[0]));
    const [l,d,r]=openings(sink,p).sort((u,v)=>u.a-v.a);
    assert.deepEqual([l.type,d.type,r.type],[OPEN.store,OPEN.entrance,OPEN.store]);
    assert.ok(l.a>Math.max(...left) && l.b<d.a && d.b<r.a && r.b<Math.min(...right));
    assert.deepEqual([l.unit,d.unit,r.unit],[-48,-48,-48]);
    assert.ok(sink.output().meshes.some(m=>m.extra?.aTrim?.array.includes(-560)));
  }
});

test('glazing stays clear of apparatus doors and tight repair office entries',()=>{
  for (const [trade,width] of [['fire',32],['autoshop',11.5],['autoshop',20]]) {
    for (const seed of [3,6]) {
      const p=building(width,seed),sink=new Sink();
      p.trade=trade;
      assert.ok(buildTrade(sink,p,{height:()=>0},{}));
      const z=trade==='fire'?0:12;
      const panes=openings(sink,p).filter(q=>q.b-q.a>.01 && Math.abs(q.z-z)<.02).sort((a,b)=>a.a-b.a);
      assert.ok(panes.length>=3);
      for (let i=1;i<panes.length;i++) assert.ok(panes[i].a>panes[i-1].b);
    }
  }
});

test('the wash arch has a continuous outward skin without duplicate reverse faces',()=>{
  const sink=new Sink(),e=ringEdges(building(16).reg.ring)[2];
  washArch(sink,e,{s:8,y:0,r:3,spring:4,o:0,colours:[grey]});
  const b=sink.buf('bldgTrim');
  assert.ok(sink.counts().all<=164);
  assert.equal(sink.colliders.length,2);
  let outer=0,lining=0;
  for (let i=0;i<b.count;i+=4) {
    const x=b.p[i*3]-8,y=b.p[i*3+1]-4;
    if (y<0 || b.n[i*3+2]!==0) continue;
    const radial=x*b.n[i*3]+y*b.n[i*3+1];
    if (Math.hypot(x,y)>3.3) {assert.ok(radial>0);outer++;}
    else {assert.ok(radial<0);lining++;}
  }
  assert.equal(outer,18);
  assert.equal(lining,18);
});

test('motel railing uses the cutout material with both stair landings open',()=>{
  const p=building(48),sink=new Sink();
  p.trade='motel';
  buildTrade(sink,p,{height:()=>0},{});
  assert.equal(sink.colliders.filter(q=>q.kind==='steps').length,2);
  let seen=0;
  for (const m of sink.output().meshes) {
    const trim=m.extra?.aTrim?.array;
    if (!trim) continue;
    for (let i=0;i<trim.length;i+=2) if (trim[i]===FINISH.balusters) {
      assert.equal(m.lod,'near');
      assert.ok(m.position[i/2*3]>=1 && m.position[i/2*3]<=47);
      seen++;
    }
  }
  assert.ok(seen>0);
});
