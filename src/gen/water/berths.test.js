import test from 'node:test';
import assert from 'node:assert/strict';
import {rng} from '../../core/rng.js';
import {BOATS,berthFit,fleetFor,planMoorings,tieAt} from './moorings.js';
import {inLaunch,launchLanes} from './launch.js';
import {CODE} from './kinds.js';
import {bankStrip,shoreCode,shoreCover} from './cover.js';
import {S} from './shore.js';
import {CLASS} from '../ground/cover.js';
import {rampSurface} from '../rural/assemble.js';
import {at} from '../rural/layout.js';

test('short and long berths fit the full swept beam with room to spare at either yaw',()=>{
  const fleet=fleetFor(350,CODE.lake),random=rng(113);
  assert.equal(berthFit({length:4,beam:2},fleet,random),null);
  for (const slot of [{length:5.6,beam:2.1},{length:8.8,beam:2.8},{length:11,beam:4.5}]) {
    const angles=[];
    for (let i=0;i<128;i++) {
      const {kind,offset,angle}=berthFit(slot,fleet,random),{l,b}=BOATS[kind];
      assert.ok(l<=slot.length && 2*Math.abs(offset)+b*Math.cos(angle)+l*Math.abs(Math.sin(angle))<=slot.beam);
      angles.push(angle);
    }
    assert.ok(Math.min(...angles)<0 && Math.max(...angles)>0);
  }
});

test('angled and reversed fingers put both cleats on the deck and exclude unsupported lines',()=>{
  for (const angle of [.31,1.2,2.98]) for (const reverse of [-1,1]) {
    const ux=Math.sin(angle),uz=Math.cos(angle);
    const hull={x:0,z:0,ux,uz,hu:3,hv:1};
    const deck={x:uz*2.1,z:-ux*2.1,ux:ux*reverse,uz:uz*reverse,hu:2,hv:.7,rise:.42};
    const tie=tieAt(hull,[deck]);
    assert.equal(tie.sy,.42);
    for (const s of [-1,1]) {
      const [x,z]=at(0,0,tie.yaw,s*tie.sx,-tie.extra+.115);
      assert.ok(Math.abs(x*ux+z*uz)<deck.hu && Math.abs(x*uz-z*ux-2.1)<deck.hv);
    }
    assert.equal(tieAt(hull,[{...deck,hu:.48}]),null);
  }
});

test('an oblique three-lane ramp has worn wheel paths and no generated moorings or swim markers in its exit',()=>{
  const yaw=.51,ramp={x:31,z:20,yaw,l:28,w:12,lanes:3,slope:.12},point=(u,v)=>at(31,20,yaw,u,v);
  const tile={bounds:[0,0,80,80],ruralPlan:[{ramp}],water:{level:()=>10},vectors:{paths:[]},height:()=>5};
  const slab=rampSurface(tile,{ramp}),lanes=launchLanes(tile);
  const colors=[];
  for (let i=0;i<slab.position.length;i+=3) {
    const x=slab.position[i]-31,z=slab.position[i+2]-20;
    assert.ok(inLaunch(lanes,x+31,z+20,.6));
    const u=x*Math.cos(yaw)-z*Math.sin(yaw),v=x*Math.sin(yaw)+z*Math.cos(yaw);
    if (v<-5 && v>-9 && Math.abs(u)<1.5) colors.push([Math.abs(u),slab.color[i]]);
  }
  const tone=target=>colors.filter(([u])=>Math.abs(u-target)<.01).map(([,c])=>c);
  assert.ok(tone(.87).length>0 && tone(.57).length>0 && Math.max(...tone(.87))<Math.min(...tone(.57)));
  const dock={points:[point(-24,8),point(24,8)],width:1.5,fetch:310,x:31,z:28,mapped:true,style:'plain'};
  const plan={shore:{data:[S.beach],cols:1,cell:8,origin:[31,20]},kindAt:()=>CODE.lake,
    level:()=>10,distance:(x,z)=>(31-x)*Math.sin(yaw)+(20-z)*Math.cos(yaw),bed:()=>4,fetch:()=>100};
  const rows=[];
  planMoorings(tile,plan,[dock],{put:p=>rows.push(p),collide:()=>{}});
  assert.ok(rows.some(p=>p.kind==='water.tackle'));
  assert.ok(rows.every(p=>!inLaunch(lanes,p.x,p.z)));
});

test('a measured mineral pocket drains sooner than turf, narrows on a steep bank and preserves access',()=>{
  const read={grid:{bounds:[0,0,8,1],step:1,cols:8,rows:1,data:new Uint8Array(8).fill(CLASS.lawn)},condition:new Uint8Array(8)};
  const plan={shore:{at:()=>S.wild,slope:()=>.12,width:()=>4,cover:()=> 'sand'},distance:x=>x};
  read.grid.data[1]=0;
  shoreCover(read,plan);
  assert.equal(read.grid.data[0],CLASS.sand);
  assert.equal(read.grid.data[1],0);
  assert.equal(read.grid.data[4],CLASS.lawn);
  assert.ok(bankStrip('wild',.4,4,1)<bankStrip('wild',.08,4,1));
  assert.equal(bankStrip('quay',.1,8,1),0);
  const wet=()=>shoreCode(plan,[0,0,8,8],8),drained=wet();
  plan.shore.width=()=>0;
  const turf=wet();
  assert.ok(drained[1]>turf[1]);
  assert.ok(new Set(Array.from({length:8},(_,r)=>drained[r*8+1])).size>1);
});
