import test from 'node:test';
import assert from 'node:assert/strict';
import {areaOf,boxCorners,boxInside,boxesOverlap,cut,depthInside,insideShape,makeFrame,meet,rectFrame} from './geometry.js';
import {COURTS,courtFrames,courtLayouts,planCourt} from './plan-court.js';
import {homeCorners} from './read-diamond.js';
import {planDiamond} from './plan-diamond.js';
import {planField} from './plan-field.js';
import {planRink,planSkate,planTrack} from './plan-ground.js';
import {planMinor} from './plan-minor.js';
import {planGolf} from '../golf/plan.js';
import {readFields,distinctFields,soccerFormat} from './read-field.js';
import {findFields} from './find-fields.js';
import {openPitches} from '../../data/recreation-data.js';
import {PLAY,planPlayground} from './plan-playground.js';
import {HANGERS,planStructure,structurePieces} from './plan-structure.js';
import {planPool,poolOutline} from './plan-pool.js';
import {runFence} from './fence.js';
import {applyPads,planeOf} from './grade.js';
import {planRecreation,poolyards} from './plan.js';
import {assemble} from './assemble.js';
import {colourClass,FINISHES} from './palette.js';
import {STRIDE} from '../../core/packets.js';
import {rng} from '../../core/rng.js';

const turn=(deg,x=0,z=0,hu=0,hv=0)=>makeFrame(x,z,Math.cos(deg*Math.PI/180),Math.sin(deg*Math.PI/180),hu,hv);
const rect=(f,hu,hv)=>f.rect(-hu,-hv,hu,hv);
const region={biome:'midwest',arid:false,warm:false};
const emptyTile=(extra={})=>({key:'0,0',bounds:[-128,-128,128,128],padded:[-192,-192,192,192],region,imagery:null,height:()=>10,rawHeight:()=>10,surfaceAt:()=>'ground',clearance:()=>6,
  vectors:{nearBuildings:[],buildings:[],roads:[],paths:[],rails:[],parking:[],water:[],land:[],landmarks:[],pitches:[],playgrounds:[],pools:[],golf:[],...extra}});

test('rectangle frame finds size and axis whatever the rotation',()=>{
  for (const deg of [0,12,37,90,131]) {
    const f=rectFrame(rect(turn(deg,40,-20),18,9));
    assert.ok(Math.abs(f.hu-18)<.01 && Math.abs(f.hv-9)<.01);
    assert.ok(Math.abs(Math.abs(f.ux*Math.cos(deg*Math.PI/180)+f.uz*Math.sin(deg*Math.PI/180))-1)<1e-6);
    assert.ok(Math.hypot(f.x-40,f.z+20)<.01);
  }
});

test('court layouts stay on the pad, do not overlap and follow its long axis',()=>{
  for (const [sport,w,l,want] of [['tennis',18.3,36.6,1],['tennis',32.9,36.6,2],['tennis',61,36.6,4],['pickleball',18.3,9.1,1],['pickleball',18.3,18.3,2],['basketball',30,18,1]]) {
    const pad=rectFrame(rect(turn(25),Math.max(w,l)/2,Math.min(w,l)/2)),best=courtLayouts(sport,pad.hu,pad.hv)[0],frames=courtFrames(pad,best);
    assert.equal(frames.length,want,`${sport} ${w}x${l}`);
    const outline={outer:boxCorners(pad,.01),holes:[]};
    frames.forEach((f,i)=>{
      assert.ok(boxInside(f,outline,0));
      frames.forEach((g,k)=>{if (k>i) assert.ok(!boxesOverlap(f,g));});
      assert.ok(Math.abs(f.hu*2-COURTS[sport].long)<.01);
    });
  }
});

test('a two-tone court pad is a partition and its net stands across the middle',()=>{
  const f=turn(30,5,5,18,9),court=f.shift(0,0,11.885,5.485);
  const r=planCourt({id:'a',sport:'tennis',frame:f,courts:[{frame:court,sport:'tennis'}],inner:{cls:'blue',l:120,rgb:[90,120,160]},outer:{cls:'green',l:110,rgb:[90,120,90]},plain:false,fenced:true,blocked:[]});
  assert.equal(r.regions.length,2);
  const total=r.regions.reduce((s,g)=>s+areaOf(g),0);
  assert.ok(Math.abs(total-36*18)<.6,`${total}`);
  assert.equal(meet(r.regions[0],r.regions[1]).reduce((s,g)=>s+areaOf(g),0)<.01,true);
  const posts=r.pieces.filter(p=>p.kind==='sport.netPost');
  assert.equal(posts.length,2);
  for (const p of posts) {const [u,v]=court.local(p.x,p.z);assert.ok(Math.abs(u)<.01 && Math.abs(Math.abs(v)-6.4)<.01);}
  // Net panels lie along the net line: their +x axis is the court's v axis.
  const net=r.pieces.find(p=>p.kind==='sport.net'),dx=Math.cos(net.yaw),dz=-Math.sin(net.yaw);
  assert.ok(Math.abs(Math.abs(dx*-court.uz+dz*court.ux)-1)<1e-6);
  assert.equal(r.fences.reduce((n,q)=>n+q.gates.length,0),1);
});

test('hoops look back at their court',()=>{
  const f=turn(70,0,0,15,9),court=f.shift(0,0,12.8,7.6),r=planCourt({id:'b',sport:'basketball',frame:f,courts:[{frame:court,sport:'basketball'}],blocked:[]});
  for (const p of r.pieces.filter(q=>q.kind==='sport.hoop')) {
    const [u]=court.local(p.x,p.z),face=Math.sin(p.yaw)*court.ux+Math.cos(p.yaw)*court.uz;
    assert.ok(Math.sign(face)===-Math.sign(u) && Math.abs(face)>.99);
    assert.ok(Math.abs(u)<court.hu);
  }
});

test('home plate is the square corner of a diamond outline',()=>{
  for (const deg of [0,33,100,215]) {
    const f=turn(deg,50,20),ring=[f.at(0,0)];
    for (let k=0;k<=8;k++) {const a=Math.PI/2*k/8;ring.push(f.at(Math.cos(a)*80,Math.sin(a)*80));}
    const c=homeCorners(ring)[0];
    assert.ok(Math.hypot(c.x-50,c.z-20)<1.5,`corner ${c.x},${c.z}`);
    const bx=(f.ux-f.uz)/Math.SQRT2,bz=(f.uz+f.ux)/Math.SQRT2;
    assert.ok(c.bx*bx+c.bz*bz>.99);
  }
});

test('a diamond keeps bases on the infield, the backstop behind home and fences out of fair ground',()=>{
  const f=turn(20),ring=[f.at(0,0)];
  for (let k=0;k<=8;k++) {const a=Math.PI/2*k/8;ring.push(f.at(Math.cos(a)*85,Math.sin(a)*85));}
  const bx=(f.ux-f.uz)/Math.SQRT2,bz=(f.uz+f.ux)/Math.SQRT2;
  for (const grass of [true,false]) {
    const obs={home:[bx*6,bz*6],bx,bz,base:21.34,arc:21.3,foul:2,grass,tone:null,reach:85,sure:true,outfield:null},r=planDiamond(obs,{id:'d',outer:ring});
    const home=makeFrame(obs.home[0],obs.home[1],bx,bz);
    for (const p of r.pieces.filter(q=>q.kind==='sport.base')) assert.ok(r.regions.some(g=>insideShape(p.x,p.z,g)),'base on soil');
    assert.equal(r.regions.some(g=>insideShape(...home.at(21.34*Math.SQRT2/2+4,0),g)),!grass);
    for (const run of r.fences) for (const s of run.spans) {
      const [u,v]=home.local((s.a[0]+s.b[0])/2,(s.a[1]+s.b[1])/2);
      assert.ok(Math.abs(v)>u || u<0,`panel at ${u.toFixed(1)},${v.toFixed(1)} is foul`);
    }
    const dug=r.pieces.filter(p=>p.kind==='sport.dugout');
    assert.equal(dug.length,2);
    for (const p of dug) {const [u,v]=home.local(p.x,p.z),look=makeFrame(0,0,bx,bz).local(Math.sin(p.yaw),Math.cos(p.yaw));assert.ok(look[1]*v<0,'dugout faces the field');assert.ok(Math.abs(v)>u);}
  }
});

test('goals stand on their goal lines and face midfield',()=>{
  for (const sport of ['soccer','football','lacrosse']) {
    const f=turn(47,10,0,52,33),r=planField({id:'f',sport,frame:f,turf:false,seen:true,outer:rect(f,55,36)}),goals=r.pieces.filter(p=>/Goal$/.test(p.kind));
    assert.equal(goals.length,2);
    for (const g of goals) {const [u]=f.local(g.x,g.z),look=Math.sin(g.yaw)*f.ux+Math.cos(g.yaw)*f.uz;assert.ok(look*u<0,sport);}
  }
});

test('track lanes nest inside the track region',()=>{
  const r=planTrack({id:'t',x:0,z:0,ux:1,uz:0,straight:42.2,inner:36.5,outer:46.26,lanes:8,tone:null},null),g=r.regions[0];
  assert.equal(r.paint.length,9);
  for (const p of r.paint.slice(1,-1)) for (const [x,z] of p.points.filter((_,i)=>i%9===0)) assert.ok(insideShape(x,z,g));
});

test('structures always have a way up and down, and nothing hangs through a deck',()=>{
  for (let seed=1;seed<220;seed++) for (const decks of [2,3,5,7]) {
    const s=planStructure({decks,random:rng(seed),toddler:seed%5===0}),pieces=s.edges.map(e=>e.piece);
    assert.ok(s.decks.length>=2);
    assert.ok(pieces.some(p=>HANGERS[p]?.up),'a way up');
    assert.ok(pieces.some(p=>HANGERS[p]?.down),'a way down');
    const cells=new Set(s.decks.map(d=>`${d.i},${d.j}`));
    assert.equal(cells.size,s.decks.length);
    for (const b of s.bridges) assert.ok(!cells.has(`${b.i},${b.j}`));
    // Connected by steps of at most 0.3 m, or level bridges.
    const seen=new Set([0]),queue=[0];
    while (queue.length) {
      const a=s.decks[queue.pop()];
      s.decks.forEach((d,k)=>{
        if (seen.has(k)) return;
        const gap=Math.abs(a.i-d.i)+Math.abs(a.j-d.j),joined=gap===1 && (a.i===d.i || a.j===d.j)?true:s.bridges.some(b=>b.i*2===a.i+d.i && b.j*2===a.j+d.j && gap===2 && a.h===d.h && b.h===a.h);
        if (joined) {seen.add(k);queue.push(k);}
      });
    }
    assert.equal(seen.size,s.decks.length,'one structure');
    assert.ok(structurePieces(s,turn(0),0).length<80);
  }
});

test('playgrounds stay inside their border with clear use zones, at any size and evidence',()=>{
  for (let seed=0;seed<60;seed++) {
    const random=rng(seed+5),hu=5+random()*16,hv=4+random()*12,f=turn(random()*180,seed*37,seed*11),outer=rect(f,hu,hv),area=hu*hv*4;
    const blobs=Array.from({length:Math.floor(random()*6)},()=>{const [x,z]=f.at((random()-.5)*hu*1.6,(random()-.5)*hv*1.6),a=random()*3,long=1.5+random()*9,short=1+random()*Math.min(5,long);return {x,z,ux:Math.cos(a),uz:Math.sin(a),long,short,area:long*short*.7,dark:.2};});
    const r=planPlayground({id:'p',shape:{outer,holes:[]},frame:rectFrame(outer),area,finish:'woodchips',zones:[],blobs,hues:{},mapped:[],region,seen:true});
    const shape={outer,holes:[]};
    for (const p of r.placed) assert.ok(boxInside(p,shape,.05));
    r.placed.forEach((p,i)=>r.placed.forEach((q,k)=>{if (k>i) assert.ok(!boxesOverlap(p,q,0),'bodies apart');}));
    if (area>70 && hv>4.6) {
      // A freestanding slide has its own landing instead of a modular deck.
      const chute=r.pieces.find(p=>p.kind==='play.steelSlide');
      if (chute) {
        for (const d of [-1.59,4.18]) assert.ok(depthInside(chute.x+d*Math.sin(chute.yaw),chute.z+d*Math.cos(chute.yaw),shape)>.3);
      } else assert.ok(r.pieces.some(p=>p.kind==='play.deck'),`structure at ${area.toFixed(0)} m2`);
    }
    assert.ok(r.pieces.length<200);
    for (const p of r.pieces) if (p.kind==='play.posts') assert.ok(depthInside(p.x,p.z,shape)>.3);
  }
});

test('playground plans are deterministic',()=>{
  const outer=rect(turn(10),14,10),obs=()=>({id:'p',shape:{outer,holes:[]},frame:rectFrame(outer),area:560,finish:'woodchips',zones:[],blobs:[{x:2,z:1,ux:1,uz:0,long:9,short:3,area:22,dark:0}],hues:{red:30},mapped:[],region,seen:true});
  assert.deepEqual(planPlayground(obs()).pieces,planPlayground(obs()).pieces);
  assert.deepEqual([5,0].includes(planPlayground(obs()).scheme),true);
});

test('a swing-shaped blob becomes swings along its axis',()=>{
  const outer=rect(turn(0),16,12),r=planPlayground({id:'p',shape:{outer,holes:[]},frame:rectFrame(outer),area:768,finish:'woodchips',zones:[],blobs:[{x:0,z:-4,ux:1,uz:0,long:8,short:2.6,area:14,dark:.3}],hues:{},mapped:[],region,seen:true});
  const swings=r.pieces.filter(p=>p.kind==='play.swingBay').filter(p=>Math.hypot(p.x,p.z+4)<5);
  assert.ok(swings.length>=1);
  assert.ok(Math.abs(Math.sin(swings[0].yaw))<.01,'beam follows the blob');
});

test('pool decks surround the water and leave buildings alone',()=>{
  const house={outer:rect(turn(0,0,-9),8,5),holes:[]};
  for (const ring of [rect(turn(15),6,3),Array.from({length:9},(_,k)=>{const a=k/9*6.283;return [Math.cos(a)*5,Math.sin(a)*3.2];})]) {
    const r=planPool({id:1,ring,isPublic:false,apron:{width:2,l:150},avoid:[house],region}),water=r.regions.find(g=>g.kind==='pool');
    for (const g of r.regions) if (g!==water) {assert.ok(meet(g,house).reduce((s,q)=>s+areaOf(q),0)<.02);assert.ok(meet(g,water).reduce((s,q)=>s+areaOf(q),0)<.02);}
    for (const p of r.pieces.filter(q=>q.kind==='site.lounger')) assert.ok(depthInside(p.x,p.z,water)<-.8);
  }
  assert.equal(poolOutline(rect(turn(5),12,5)).ring.length,4);
});

test('fence panels divide evenly, meet at corners and leave the gate open',()=>{
  const run=runFence({points:[[0,0],[10,0],[10,7]],style:'chain',height:3,gate:{at:.3,width:1.2}});
  assert.equal(run.gates.length,1);
  const total=run.spans.reduce((s,q)=>s+Math.hypot(q.b[0]-q.a[0],q.b[1]-q.a[1]),0);
  assert.ok(Math.abs(total-15.8)<.01);
  assert.ok(run.posts.some(p=>Math.hypot(p[0]-10,p[1])<.01 && p[2]),'terminal corner post');
  for (const s of run.spans) assert.ok(Math.hypot(s.b[0]-s.a[0],s.b[1]-s.a[1])<4.6);
  assert.equal(runFence({points:[[0,0],[.5,0]]}),null);
});

test('golf, rink and skate recipes are buildable',()=>{
  const ring=rect(turn(12,30,30),14,9);
  const p={id:1,kind:'green',outer:ring,holes:[],box:[-14,-10,14,10]},golf=planGolf({courses:[],greens:[p],tees:[],fairways:[],bunkers:[],ranges:[],roughs:[],water:[],tracks:[]},emptyTile());
  assert.match(golf[0].regions[0].finish,/^green@/);
  assert.equal(golf[0].pieces.filter(q=>q.kind==='sport.flag').length,1);
  assert.deepEqual(planGolf(null,emptyTile()),[]);
  assert.ok(planRink({id:1,outer:ring}).solids.length);
  const s=planSkate({id:1,outer:ring});
  for (const p of s.pieces) assert.ok(insideShape(p.x,p.z,{outer:ring,holes:[]}));
  assert.ok(s.pieces.length>2);
});

test('regions of neighbouring recipes never overlap',()=>{
  const ringA=rect(turn(0,0,0),20,12),ringB=rect(turn(8,22,4),16,10);
  const obs={pads:[],diamonds:[],fields:[],tracks:[],golf:null,rinks:[{id:'r',p:{outer:ringB},frame:rectFrame(ringB),r:6,boards:false,soft:false,finish:'rink',hockey:false,lit:false,dry:false}],skates:[],pools:[{id:'w',ring:rect(turn(0,10,0),5,3),isPublic:true,apron:{width:3,l:150}}],
    playgrounds:[{id:'p',shape:{outer:ringA,holes:[]},frame:rectFrame(ringA),area:960,finish:'woodchips',zones:[],blobs:[],hues:{},mapped:[],region,seen:false}]};
  const {recipes}=planRecreation(obs,emptyTile()),all=recipes.flatMap(r=>r.regions);
  all.forEach((a,i)=>all.forEach((b,k)=>{if (k>i) assert.ok(meet(a,b).reduce((s,q)=>s+areaOf(q),0)<.05,`${a.kind}/${a.finish} on ${b.kind}/${b.finish}`);}));
  for (const g of all) assert.ok(FINISHES[g.finish],g.finish);
});

test('pads flatten the ground on their plane and ease away',()=>{
  const ring=rect(turn(20),12,8),raw=(x,z)=>x*.08+z*.03+Math.sin(x*.4)*.3,plane=planeOf(raw,ring,.015),h=applyPads(raw,[{outline:{outer:ring,holes:[]},plane,ease:3}]);
  assert.ok(Math.hypot(plane.sx,plane.sz)<=.0151);
  assert.ok(Math.abs(h(3,0)-h(0,0)-plane.sx*3)<1e-9);
  assert.equal(h(60,60),raw(60,60));
});

test('packets are well formed and owned by position',()=>{
  const f=turn(0,0,0,20,12),r=planPlayground({id:'p',shape:{outer:rect(f,20,12),holes:[]},frame:rectFrame(rect(f,20,12)),area:960,finish:'woodchips',zones:[],blobs:[],hues:{},mapped:[],region,seen:false});
  const tile=emptyTile(),left=assemble([r],{...tile,bounds:[-128,-128,0,128]}),right=assemble([r],{...tile,bounds:[0,-128,128,128]}),both=assemble([r],tile);
  const count=o=>o.instances.reduce((n,p)=>n+p.count,0);
  assert.equal(count(left)+count(right),count(both));
  for (const p of both.instances) {assert.equal(p.data.length,p.count*STRIDE);assert.ok(p.data.every(Number.isFinite),p.kind);}
  for (const m of both.meshes) {assert.ok(m.position.every(Number.isFinite));assert.ok(Math.max(...m.index)<m.position.length/3);}
});

test('colour classes tolerate haze',()=>{
  assert.equal(colourClass([95,125,165]),'blue');
  assert.equal(colourClass([100,132,108]),'green');
  assert.equal(colourClass([200,185,160]),'tan');
  assert.equal(colourClass([150,95,80]),'red');
  assert.equal(colourClass([120,122,121]),'grey');
});

test('catalogue covers the named play pieces',()=>{
  assert.ok(Object.keys(PLAY).length+Object.keys(HANGERS).length>=18);
  assert.ok(cut({outer:rect(turn(0),5,5),holes:[]},{outer:rect(turn(0),2,2),holes:[]})[0].holes.length===1);
});

// A picture of plain grass with painted lines, read the way survey imagery is.
function lawn(lines,width=.3) {
  return {color(x,z,out=[0,0,0]) {
    const on=lines.some(([a,b])=>{const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz)));return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)<width;});
    out[0]=on?150:104;out[1]=on?160:126;out[2]=on?130:92;
    return out;
  },ndvi:()=>.3,nir:()=>120};
}
const outlineOf=(f,L,W)=>{const r=f.rect(-L,-W,L,W);return [...r.map((p,i)=>[p,r[(i+1)%4]]),[f.at(0,-W),f.at(0,W)]];};

test('every size of field becomes a field, youth ones with their own goals',()=>{
  for (const [l,w,name] of [[30,21,'4v4'],[55,36,'7v7'],[73,46,'9v9'],[105,68,'11v11']]) {
    const f=turn(20,0,0),pitch={id:name,kind:'pitch',sport:'soccer',surface:'grass',outer:rect(f,l/2+1,w/2+1),holes:[]},list=readFields(emptyTile(),pitch);
    assert.equal(list.length,1,name);
    assert.equal(soccerFormat(list[0].frame.hu*2).name,name);
    const r=planField(list[0]),goals=r.pieces.filter(p=>p.kind==='sport.soccerGoal');
    assert.equal(goals.length,2);
    assert.equal(r.pieces.filter(p=>p.kind==='sport.cornerFlag').length,l>48?4:0);
    for (const g of goals) assert.ok(Math.abs(Math.abs(list[0].frame.local(g.x,g.z)[0])-list[0].frame.hu)<.1);
  }
});

test('an unlabelled green rectangle is a field, a paved or thin one is not',()=>{
  const f=turn(0),tile={...emptyTile(),imagery:lawn([])},p=(l,w)=>({id:'u',kind:'pitch',sport:'',surface:'',outer:rect(f,l/2,w/2),holes:[]});
  assert.equal(readFields(tile,p(80,50)).length,1);
  assert.equal(readFields(tile,p(80,12)).length,0);
  assert.equal(readFields({...tile,imagery:{color:(x,z,o=[0,0,0])=>{o[0]=o[1]=o[2]=120;return o;},ndvi:()=>-.1}},p(80,50)).length,0);
});

test('one outline over several painted fields gives each of them',()=>{
  const f=turn(0),a=f.shift(-32,0),b=f.shift(32,0),tile={...emptyTile(),imagery:lawn([...outlineOf(a,27,18),...outlineOf(b,27,18)])};
  const list=readFields(tile,{id:'m',kind:'pitch',sport:'soccer',surface:'grass',outer:rect(f,64,26),holes:[]});
  assert.equal(list.length,2);
  for (const q of list) assert.ok(Math.abs(q.frame.hu-27)<1.2 && Math.abs(q.frame.hv-18)<1.2);
});

test('a field nobody mapped is found from its lines, the same by both tiles that share it',()=>{
  const f=turn(27,128,20),grounds=[{id:'s',kind:'school',outer:rect(turn(0,128,20),200,200),holes:[],box:[-72,-180,328,220]}],imagery=lawn([...outlineOf(f,38,24)]);
  const make=bounds=>({...emptyTile({grounds,woods:[]}),bounds,padded:bounds.map((v,i)=>i<2?v-64:v+64),imagery});
  const a=findFields(make([-128,-128,128,128])),b=findFields(make([128,-128,384,128]));
  assert.equal(a.length,1);
  assert.equal(b.length,1);
  for (const k of ['x','z','ux','uz','hu','hv']) assert.equal(a[0].frame[k],b[0].frame[k]);
  assert.ok(Math.hypot(a[0].frame.x-128,a[0].frame.z-20)<2 && Math.abs(a[0].frame.hu-38)<1.6);
  assert.equal(distinctFields([...a,{...a[0],found:false,id:'mapped'}]).length,1);
});

test('small games have their own recipe',()=>{
  const f=turn(12),p=(sport,l,w)=>planMinor({id:sport,outer:rect(f,l/2,w/2),holes:[]},[sport]);
  assert.ok(p('baseball',21,4).fences.length>=4);
  assert.equal(p('horseshoes',14,3).pieces.length,2);
  assert.ok(p('table_tennis',8,5).pieces.length>=1);
  assert.equal(p('chess',4,4),null);
});

test('pitches only the open map holds are added once and only once',()=>{
  const origin={centerLat:45,centerLon:-93,mPerDegLat:111000,mPerDegLon:78000},geo=r=>r.map(([x,z])=>[45-z/111000,-93+x/78000]),shape=(x,z)=>geo(rect(turn(0,x,z),20,12));
  const feature=(x,z)=>({type:3,tags:{class:'pitch'},geom:[{outer:shape(x,z),holes:[]}]});
  const known=[{box:[-20,-12,20,12]}],list=openPitches([{landuse:[feature(0,0),feature(100,0)]},{landuse:[feature(100,.1)]}],known,[-200,-200,200,200],origin);
  assert.equal(list.length,1);
  assert.ok(Math.abs(list[0].box[0]-80)<.5);
});

test('pools that share a deck share one fence, and none crosses a pool',()=>{
  const region={biome:'desert',arid:true},a=planPool({id:'a',ring:rect(turn(8,0,0),7,4),isPublic:true,apron:{width:3,l:150},region}),b=planPool({id:'b',ring:rect(turn(40,17,3),4,3),isPublic:true,apron:{width:3,l:150},region}),far=planPool({id:'c',ring:rect(turn(0,90,0),5,3),isPublic:true,apron:{width:3,l:150},region}),list=[a,b,far];
  poolyards(list,()=>false);
  assert.equal(a.fences.length+b.fences.length,1);
  assert.ok(far.fences.length>1);
  for (const r of list) for (const f of r.fences) for (const s of f.spans) for (const p of list) assert.ok(depthInside((s.a[0]+s.b[0])/2,(s.a[1]+s.b[1])/2,{outer:p.pools[0].ring,holes:[]})<0);
});
