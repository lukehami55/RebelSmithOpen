import test from 'node:test';
import assert from 'node:assert/strict';
import {planRails,profile,stretches,railLayers} from './plan.js';
import {generateRails,paintRailLeadIns,sharedWarning} from './index.js';
import {buildNetwork} from '../roads/network.js';
import {areaOf,intersect,rectRegion} from '../ground/clip.js';

const box=points=>[Math.min(...points.map(p=>p[0])),Math.min(...points.map(p=>p[1])),Math.max(...points.map(p=>p[0])),Math.max(...points.map(p=>p[1]))];
const rail=(id,points,extra={})=>({id,points,kind:'standard_gauge',bridge:false,level:0,box:box(points),...extra});
const street={id:'s',points:[[100,-200],[100,400]],cls:'secondary',service:'',link:false,oneway:0,bridge:false,level:0,name:'Main',box:[100,-200,100,400]};
const tile=(tx,rails,far=()=>50)=>({bounds:[tx*256,0,tx*256+256,256],padded:[tx*256-64,-64,tx*256+320,320],far,rawHeight:far,vectors:{rails},surfaceAt:x=>Math.abs(x-100)<6?'road':'ballast',height:()=>50});
const lattice={bounds:[-64,-64],side:193,step:2};

test('only a sustained green reservation outside the roadway gets a planted track bed',()=>{
  for (const kind of ['tram','light_rail']) for (const [offset,green] of [[0,true],[4,true],[4,false]]) {
    const net=buildNetwork([street]),x=100+(offset?net.edges[0].half+offset:0);
    const t=tile(0,[rail('a',[[x,0],[x,240]],{kind})]);
    t.imagery={ndvi:(x,z)=>green || z<10?.45:.05};
    const {beds}=planRails(t,net);
    assert.equal(beds.some(b=>b.finish==='turf-green'),offset>0 && green);
    if (!offset) assert.ok(beds.some(b=>b.finish==='concrete'));
  }
});

test('only sustained bare shoulders widen a freight bed, clear of mapped paths',()=>{
  const t=tile(0,[rail('a',[[0,100],[252,100]])]),network=buildNetwork([]);
  const cover=(x,z)=>areaOf(intersect(planRails(t,network).region,rectRegion([x,z,x+1,z+1])));
  assert.ok(cover(40,102.5)>.99);
  assert.equal(cover(40,105),0);
  t.imagery={color:()=>[166,157,135]};
  assert.equal(cover(40,105),0,'uniform bare ground is not a maintenance strip');
  t.imagery={color:(x,z)=>z>100 && z<107 && x<100 || Math.abs(x-170)<3?[166,157,135]:[108,143,84]};
  assert.ok(cover(40,105)>.99);
  assert.equal(cover(40,94),0);
  assert.equal(cover(170,105),0);
  t.vectors.paths=[{points:[[0,105],[250,105]],width:2}];
  assert.equal(cover(40,105),0);
  t.vectors.paths=[];
  t.vectors.rails[0].kind='light_rail';
  assert.equal(cover(40,105),0);
});

test('paired warning bars need full-width contrast, intervening strokes and a clear street',()=>{
  const street={points:[[0,0],[100,0]],at:0,nodes:[],line:new Set()};
  const approach={street,sign:1,mark:50,total:100,lo:-3.2,hi:3.2,stop:85};
  const photo=(both,strokes)=>({color(x,z){
    const bright=Math.abs(x-37)<.1 || both && Math.abs(x-55)<.1 || strokes && Math.abs(x-46)<2.5 && Math.abs(z)>1.6;
    return Array(3).fill(bright?170:70);
  }});
  const q=sharedWarning(approach,photo(true,true));
  assert.equal(q.span,18);
  assert.equal(q.mark,46);
  assert.equal(sharedWarning(approach,photo(false,true)),undefined);
  assert.equal(sharedWarning(approach,photo(true,false)),undefined);
  street.nodes.push({s:48,node:{edges:[{edge:{half:3}}]}});
  assert.equal(sharedWarning(approach,photo(true,true)),undefined);
});

test('ballast, earth and irregular access share one footprint after a yard clips the shoulder',()=>{
  const t=tile(0,[rail('a',[[-30,100],[310,100]])]);
  t.imagery={color:(x,z)=>z>100 && z<(x<80?107:105.5)?[168,155,134]:[66,138,84]};
  const plan=planRails(t,buildNetwork([])),region=intersect(plan.region,rectRegion([0,85,245,115]));
  const parts=railLayers(region,plan),cover=(k,x,z)=>areaOf(intersect(parts[k][0],rectRegion([x,z,x+.25,z+.25])));
  assert.deepEqual(parts.map(p=>p[1]),['ballast','dirtYard','gravelYard']);
  assert.ok(cover(0,40,102.5)>.06 && cover(1,40,103.2)>.06 && cover(2,40,104.7)>.06);
  assert.ok(cover(1,40,106.5)>.06 && !cover(1,105,106.5));
  const clipped=intersect(region,rectRegion([0,90,245,104]));
  const layers=railLayers(clipped,plan);
  assert.ok(Math.abs(layers.reduce((s,[p])=>s+areaOf(p),0)-areaOf(clipped))<.02);
  for (const [p] of layers) assert.equal(areaOf(intersect(p,rectRegion([0,104.1,250,115]))),0);
});

test('a level crossing is found once per street, whatever the number of tracks',()=>{
  const t=tile(0,[rail('a',[[-300,100],[600,100]]),rail('b',[[-300,104.3],[600,104.3]])]),plan=planRails(t,buildNetwork([street]));
  assert.equal(plan.crossings.length,1);
  assert.equal(plan.crossings[0].at.length,2);
  // Two beds side by side make one wide bed.
  assert.ok(areaOf(plan.region)>384*9 && areaOf(plan.region)<900*12);
});

test('the grade is even over rough ground and level across a bridge',()=>{
  const far=x=>50+Math.sin(x)*.5-(x>140 && x<170?6:0),line=[[-300,100],[135,100]],over=[[135,100],[175,100]],rest=[[175,100],[600,100]];
  const t=tile(0,[rail('a',line),rail('b',over,{bridge:true}),rail('c',rest)],far),{tracks:[track]}=planRails(t,buildNetwork([]));
  for (let i=1;i<track.list.length;i++) {
    const a=track.list[i-1],b=track.list[i];
    assert.ok(Math.abs(b.y-a.y)/(b.s-a.s)<.035,`${a.x}: ${(b.y-a.y)/(b.s-a.s)}`);
  }
  assert.ok(track.list.filter(p=>p.x>145 && p.x<165).every(p=>p.bridge && p.y>48.5));
});

test('neighbouring tiles lay the same track',()=>{
  const far=(x,z)=>50+Math.sin(x/9)+z*.01,lines=[rail('a',[[-500,40],[-120,60],[130,120],[420,130],[900,90]])];
  const [a,b]=[0,1].map(k=>planRails(tile(k,lines,far),buildNetwork([])).tracks[0].list);
  let shared=0;
  for (const p of a) for (const q of b) if (Math.hypot(p.x-q.x,p.z-q.z)<.02 && p.x>200 && p.x<312) {shared++;assert.ok(Math.abs(p.y-q.y)<.004,`${p.y} ${q.y}`);}
  assert.ok(shared>25,`${shared}`);
});

test('the ground is cut to the bed, and streets rise flush with the rails',()=>{
  const t=tile(0,[rail('a',[[-300,100],[600,100]])],(x,z)=>50+(z-100)*.1),plan=planRails(t,buildNetwork([street])),out=new Float32Array(193*193);
  for (let j=0;j<193;j++) for (let i=0;i<193;i++) out[j*193+i]=50+(-64+j*2-100)*.1;
  plan.grade(out,lattice);
  const at=(x,z)=>out[Math.round((z+64)/2)*193+Math.round((x+64)/2)],y=plan.tracks[0].list[60].y;
  assert.ok(Math.abs(at(200,102)-(y-.42))<.02);
  assert.ok(Math.abs(at(100,100)-(y+.155))<.03);
  assert.ok(Math.abs(at(200,112)-51.2)<1e-5);
});

test('ties and ballast stop at the street; panels and gates stand there instead',()=>{
  const t=tile(0,[rail('a',[[-300,100],[600,100]])]),plan=planRails(t,buildNetwork([street])),out=generateRails(t,plan,{base:()=>50});
  const ties=out.instances.find(p=>p.kind==='rail.ties'),gates=out.instances.find(p=>p.kind==='rail.gate');
  assert.ok(ties.count>80);
  for (let k=0;k<ties.count;k++) assert.ok(Math.abs(ties.data[k*12]-100)>6);
  assert.equal(gates.count,2);
  const panel=out.meshes.find(m=>m.material==='railPanel');
  assert.ok(Math.abs(panel.bounds[0]-94)<.05 && Math.abs(panel.bounds[3]-106)<.05);
  const steel=out.meshes.find(m=>m.material==='railSteel');
  assert.ok(steel.position.some((y,i)=>i%3===1 && Math.abs(y-50.027)<.001 && Math.abs(steel.position[i-1]-100)<4));
  assert.equal(stretches([{a:1},{a:0},{a:1},{a:1}],p=>p.a).length,1);
  assert.equal(typeof profile,'function');
});

test('a quiet street gets a short no-passing lead-in at a level crossing; a marked street keeps its own centre line',()=>{
  const lead=road=>{
    const t=tile(0,[rail('a',[[-300,100],[600,100]])]),plan=planRails(t,buildNetwork([road])),out=[];
    paintRailLeadIns({polygon:(o,dx,dz,shape,ink)=>out.push({o,shape,ink})},plan,[1,.8,0]);
    return out;
  };
  const quiet=lead({...street,cls:'residential',name:'Larch'});
  assert.ok(quiet.length>=8,`${quiet.length} pieces`);
  // Within 30 m either side of the track, never across it.
  assert.ok(quiet.every(p=>Math.abs(p.o[1]-100)<=32 && Math.abs(p.o[1]-100)>=3.4),quiet.map(p=>p.o[1].toFixed(1)).join());
  assert.equal(lead(street).length,0,'an arterial already carries its double yellow');
});

test('a level crossing warns ahead of the junction before it, and stops 15 ft short of the nearest rail however skewed (MUTCD 8B.27-28)',async ()=>{
  const {railApproaches}=await import('./index.js');
  const {pointAt}=await import('../../core/line.js');
  const main={...street,points:[[100,-200],[100,80],[100,400]],box:[100,-200,100,400]};
  const side={...street,id:'x',name:'Side',points:[[100,80],[300,80]],box:[100,80,300,80]};
  const t=tile(0,[rail('a',[[-300,100],[600,100]])]),plan=planRails(t,buildNetwork([main,side]));
  const [fwd,back]=railApproaches(plan.crossings[0]),z=a=>pointAt(a.street.points,a.mark+a.street.at).z,at=plan.crossings[0].at[0];
  // From the south a side street meets 15 m short of the standard warning: the RXR goes before its mouth, wholly clear of it.
  assert.ok(z(fwd)+4.5+2<=80-(plan.crossings[0].edge.half+6)+1e-6,`${z(fwd)}`);
  assert.ok(fwd.stop<=at.s-4.6);
  // From the north nothing is in the way: 24 m short of the stop line.
  assert.ok(Math.abs(back.mark-(back.stop+24))<1e-6);
  // A track at 53 degrees: both ends of the stop line stand 4.6 m clear of the nearer rail, measured along the street.
  const skew=planRails(tile(0,[rail('b',[[100-300*.6,100-300*.8],[100+300*.6,100+300*.8]])]),buildNetwork([street])).crossings[0];
  const [f]=railApproaches(skew),e=skew.edge,c=skew.at[0];
  for (const r of [f.lo,f.hi]) {
    const p=pointAt(e.points,f.stop),x=p.x-p.dz*r,zz=p.z+p.dx*r;
    // Along the street from that end to the track's centre line (x-100)*.8/.6 metres from z=100, less half a gauge across it.
    const railZ=100+(x-100)*.8/.6;
    assert.ok(railZ-zz-.75/c.sin>=4.6-1e-6,`${r} ${railZ-zz}`);
  }
});
