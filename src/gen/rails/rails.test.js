import test from 'node:test';
import assert from 'node:assert/strict';
import {planRails,profile,stretches,railLayers} from './plan.js';
import {generateRails,paintRailLeadIns,sharedWarning} from './index.js';
import {buildNetwork} from '../roads/network.js';
import {areaOf,intersect,rectRegion} from '../ground/clip.js';
import {medianBodies} from '../streetscape/medians.js';
import {stopSigns} from './stops.js';
import {buildSite} from '../vegetation/site.js';

const box=points=>[Math.min(...points.map(p=>p[0])),Math.min(...points.map(p=>p[1])),Math.max(...points.map(p=>p[0])),Math.max(...points.map(p=>p[1]))];
const rail=(id,points,extra={})=>({id,points,kind:'standard_gauge',bridge:false,level:0,box:box(points),...extra});
const street={id:'s',points:[[100,-200],[100,400]],cls:'secondary',service:'',link:false,oneway:0,bridge:false,level:0,name:'Main',box:[100,-200,100,400]};
const tile=(tx,rails,far=()=>50)=>({bounds:[tx*256,0,tx*256+256,256],padded:[tx*256-64,-64,tx*256+320,320],far,rawHeight:far,vectors:{rails},surfaceAt:x=>Math.abs(x-100)<6?'road':'ballast',height:()=>50});
const lattice={bounds:[-64,-64],side:193,step:2};

test('a mapped row can reclaim synthetic asphalt only inside a separate transit median',()=>{
  const t=tile(0,[rail('rail',[[100,0],[100,250]],{kind:'tram'})]);
  const roads=[[[89,0],[89,250]],[[111,250],[111,0]]].map((points,id)=>({...street,id,points,box:box(points),oneway:1}));
  const net=buildNetwork(roads);
  t.vectors.sites=[{kind:'platform',cls:'tram_stop',point:[100,127],box:[100,127,100,127]}];
  const row=[[104,88,{}],[104,95,{}],[101,97,{}],[104,165,{}]];
  t.vectors.trees=row;
  t.railPlan=planRails(t,net);
  assert.equal(t.railPlan.treePits.size,2);
  t.surfaceAt=()=>'court';
  assert.ok(buildSite(t).transitPit(row[0]));
  t.surfaceAt=x=>x<104.2?'court':'road';
  assert.equal(buildSite(t).transitPit(row[0]),null);
  assert.equal(buildSite(t).transitPit(row[2]),null);
  t.lidar={canopies:[{x:104,z:104,height:13,radius:3,crownBase:8,density:.7},
    {x:104,z:112,height:13,radius:3,crownBase:1,density:.7}]};
  const pits=planRails(t,net).treePits;
  assert.ok(pits.has('104,104'));
  assert.ok(!pits.has('104,112'));
  t.vectors.sites=[];
  assert.ok(!planRails(t,net).treePits?.size);
});

test('a tram stop inside a divided road retains its boarding strip and tracks above the kerb',()=>{
  const road=(id,x,reverse=false)=>{
    const points=[[x,0],[x,250]];
    if (reverse) points.reverse();
    return {...street,id,points,box:box(points),oneway:1};
  };
  const t=tile(0,[rail('rail',[[100,0],[100,250]],{kind:'tram'})]);
  const a=road('south',90),b=road('north',110,true);
  const net=buildNetwork([a,b]);
  const stop={kind:'platform',cls:'stop_position',raw:{railway:'tram_stop'},name:'Market',point:[100,127],box:[100,127,100,127]};
  t.vectors.sites=[stop];t.decisions={};
  const old=medianBodies(t,net,[]);
  t.railPlan=planRails(t,net);
  const m=medianBodies(t,net,[]),reserved=t.railPlan.reserved;
  assert.ok(reserved?.length);
  assert.ok(areaOf(intersect(reserved,old.bays))>200);
  assert.equal(areaOf(intersect(reserved,m.bays)),0);
  t.surfaceAt=()=>'court';t.height=()=>50.15;
  const signs=stopSigns(t,{parts:[]});
  assert.equal(signs.length,1);
  const [q]=signs;
  assert.equal(q.name,'Market');
  assert.ok(Math.abs(q.x-100)>3 && Math.abs(q.x-100)<4.6);
  assert.deepEqual(stopSigns(t,{parts:signs}),[]);
  const steel=generateRails(t,t.railPlan,{base:()=>50}).meshes.find(m=>m.material==='railSteel');
  assert.ok(steel.position.some((y,i)=>i%3===1 && Math.abs(y-50.162)<1e-4));
  const groove=steel.uv.findIndex((u,i)=>i%2 && u===1)-1;
  assert.ok(groove>=0);
  const i=groove/2*3;
  assert.ok(Math.abs(Math.abs(steel.position[i]-steel.position[i+3])-.2)<.001);
  assert.deepEqual(Array.from(steel.uv.slice(groove,groove+4)),[1,1,0,1]);
  // A raised point halfway between surveyed stations stays under the
  // running head. No flat segment needs extra triangles.
  const run=t.railPlan.tracks[0].list.filter(p=>p.reserved);
  const z=(run[2].z+run[3].z)/2;
  t.height=(_,v)=>50.15+.06*Math.max(0,1-Math.abs(v-z));
  const crest=generateRails(t,t.railPlan,{base:()=>50}).meshes.find(m=>m.material==='railSteel');
  assert.ok(crest.position.some((y,i)=>i%3===1 && Math.abs(y-50.222)<1e-4));
  assert.equal(crest.index.length-steel.index.length,12);
  t.surfaceAt=()=>'road';
  assert.deepEqual(stopSigns(t,{parts:[]}),[]);
  t.surfaceAt=()=>'court';
  t.vectors.paths=[{points:[[90,q.z],[110,q.z]],box:[90,q.z,110,q.z]}];
  assert.deepEqual(stopSigns(t,{parts:[]}),[]);
  for (const roads of [[a],[a,road('same',110)],[a,b,road('mixed',100)]]) {
    assert.equal(planRails(t,buildNetwork(roads)).reserved,undefined);
  }
  t.vectors.sites=[{...stop,raw:{bus:'yes'}}];
  assert.equal(planRails(t,net).reserved,undefined);
});

test('a mapped switch within a tram reservation stays embedded, an independent track keeps its ties',()=>{
  const tram=(id,points)=>rail(id,points,{kind:'tram'});
  const lines=[tram('a',[[98,0],[98,250]]),tram('b',[[102,250],[102,0]]),
    tram('switch',[[98,75],[102,109]]),tram('parallel',[[104,75],[104,109]])];
  const t=tile(0,lines);
  t.vectors.sites=[[98,65],[102,120]].map(([x,z])=>({kind:'platform',cls:'tram_stop',point:[x,z],box:[x,z,x,z]}));
  const road=(id,points)=>({...street,id,points,box:box(points),oneway:1});
  const net=buildNetwork([road('north',[[87,250],[87,0]]),road('south',[[113,0],[113,250]])]);
  const plan=planRails(t,net),[branch,separate]=plan.tracks.slice(2);
  assert.ok(branch.list.every(p=>p.street && p.reserved));
  assert.ok(separate.list.every(p=>!p.reserved && !p.street));
  t.surfaceAt=()=>'court';
  const mesh=generateRails(t,{...plan,tracks:[branch]},{base:()=>50});
  assert.ok(!mesh.instances.some(i=>i.kind==='rail.ties'));
  assert.ok(!mesh.meshes.some(m=>m.material==='ballast'));
  // A four-metre pour can bridge a lowered section of the field.
  // Fit both grooves to the actual triangles, never the lower raster.
  const trackBeds=[{material:'recSurface',position:new Float32Array([
    95,50.06,70,105,50.06,70,95,50.14,110,105,50.14,110]),index:[0,1,2,2,1,3]}];
  const fitted=generateRails(t,{...plan,tracks:[branch]},{base:()=>50},{roads:[],trackBeds});
  const steel=fitted.meshes.find(m=>m.material==='railSteel');
  assert.equal(steel.index.length,mesh.meshes.find(m=>m.material==='railSteel').index.length);
  for (let k=0;k<steel.position.length;k+=3) {
    const h=50.06+.002*(steel.position[k+2]-70);
    assert.ok(steel.position[k+1]>h && steel.position[k+1]<h+.03);
  }
});

test('adjacent tram reservations share a slab only on their common run and stop for a crossing',()=>{
  const tracks=[98,102].map((x,i)=>rail(i,i?[[x,250],[x,0]]:[[x,0],[x,250]],{kind:'tram'}));
  const t=tile(0,tracks);
  t.vectors.sites=[98,102].map(x=>({kind:'platform',cls:'tram_stop',point:[x,90],box:[x,90,x,90]}));
  const road=(id,points)=>({...street,id,points,box:box(points),oneway:1});
  const net=buildNetwork([road('north',[[89,250],[89,0]]),road('south',[[111,0],[111,250]]),road('cross',[[0,126],[240,126]])]);
  const centre=plan=>areaOf(intersect(plan.reserved,rectRegion([99.7,70,100.3,104])));
  const paired=planRails(t,net);
  assert.ok(centre(paired)>20);
  assert.equal(areaOf(intersect(paired.reserved,rectRegion([97,124,103,128]))),0);
  t.vectors.sites.pop();
  assert.equal(centre(planRails(t,net)),0);
});

test('a crossing divides the verified grass reservation without removing any pavement over the rails',()=>{
  const t=tile(0,[rail('rail',[[100,0],[100,250]],{kind:'light_rail'})]);
  t.imagery={ndvi:()=>.65};
  const road=(id,points)=>({...street,id,points,box:box(points),oneway:1});
  const net=buildNetwork([road('north',[[90,250],[90,0]]),road('south',[[110,0],[110,250]]),road('cross',[[0,126],[240,126]])]);
  const {reserved,beds,signs}=planRails(t,net);
  assert.deepEqual(signs,[]);
  assert.ok(beds.some(p=>p.finish==='turf-green'));
  assert.ok(areaOf(intersect(reserved,rectRegion([99,45,101,85])))>75);
  assert.equal(areaOf(intersect(reserved,rectRegion([97,120,103,132]))),0);
});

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
