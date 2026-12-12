import test from 'node:test';
import assert from 'node:assert/strict';
import {areaOf,intersect,rectRegion,subtract,union} from '../ground/clip.js';
import {crossingLines,medianCuts} from './crossings.js';
import {dividedCrossings} from './divided-crossings.js';
import {planLandings} from './landings.js';
import {crosswalk} from './paint.js';
import {buildMarkings} from '../roads/markings.js';

// A skew crossing over three incoming lanes and two departing lanes.
function scene({tip=12,fill='concrete',blank=false,tags={}}={}) {
  const k=.25,at=z=>12+k*z;
  const way={points:[[at(-6),-6],[at(18),18]],crosswalk:true,streetTags:tags};
  const controls=new Map(),edges=[];
  for (const out of [false,true]) {
    const z=out?14:0,half=out?4:6,end=out?'a':'b',id=end;
    const points=out?[[0,z],[40,z]]:[[40,z],[0,z]];
    const [a,b]=points.map(([x,z])=>({x,z,key:id+x,edges:[]}));
    const edge={id,a,b,oneway:true,points,length:40,half,box:[0,z,40,z],lanes:[out?2:3,0],laneWidth:3.25,rank:5,cls:'secondary'};
    a.edges.push({edge,out:true});b.edges.push({edge,out:false});edges.push(edge);
    const arm={edge,out,end,dir:[1,0],trim:8,ways:[way],crosswalk:true,control:'signal',line:{s:at(z),k},k,bar:at(z)+3,stop:at(z)+5};
    controls.set(edge[end].key,{cluster:'junction',node:edge[end],arms:[arm]});
  }
  const lines=crossingLines(controls,[]);
  const body={outer:[[tip,6],[40,6],[40,10],[tip,10]],fill};
  const median={whole:rectRegion([tip,6,40,10]),bodies:[body]};
  const streets={curbed:subtract(rectRegion([0,-6,40,18]),median.whole),open:[]};
  const imagery={color(x,z) {
    const bar=Math.abs(x-at(z))<1 && Math.abs(z-2*Math.round(z/2))<.45;
    const v=bar && !(blank && z>=5.5 && z<=10.5)?215:125;
    return [v,v,v];
  }};
  return {lines,median,streets,imagery,controls,edges};
}
const plan=({lines,median,streets,imagery})=>dividedCrossings(lines,median,streets,imagery);

test('an open pair reads one repeat between islands without moving its ramps or exceeding stop clearance',()=>{
  const lines=[false,true].map(out=>{
    const z=out?4:-4,edge={oneway:true,half:3,lanes:[1,0],length:40,points:[[40,z],[0,z]]};
    return {x:10,z,dx:1,dz:0,k:0,left:3,right:3,edge,arm:{edge,out}};
  });
  const pavement=rectRegion([0,-6,40,6]);
  const survey=(centers,offset=0)=>({color(x,z) {
    const d=Math.min(...centers.map(r=>Math.abs(z-r)));
    const v=Math.abs(z)>5.7?235:Math.abs(x-10-offset)<1.1?125+90*Math.max(0,1-d/.55):125;
    return [v,v,v];
  }});
  const centers=[-4.8,-3,-1.2,1.2,3,4.8,5.2],paint=survey(centers);
  const read=imagery=>planLandings(lines,pavement,[],[],imagery).landings;
  const [a,b]=read(paint);
  assert.equal(a.line,b.line);
  assert.deepEqual([a.z,b.z],[-6,6]);
  assert.ok(Math.abs(a.line.pitch-1.8)<.01 && Math.abs(a.line.width-1.8)<.01);
  const bars=[];
  crosswalk({polygon:(_p,_dx,_dz,q)=>bars.push(q)},a.line,0,a.line,a.line);
  assert.equal(bars.length,6);
  for (const imagery of [null,survey([]),survey([-4.8,-3,1.2,3,4.8])]) {
    const [{line}]=read(imagery);
    assert.equal(line.pitch,undefined);
    assert.equal(line.width,2.75);
  }
  const wider=survey(centers,.2);
  assert.ok(Math.abs(read(wider)[0].line.width-2.4)<.01);
  lines[0].arm.bar=12.3;
  const [{line}]=read(wider);
  assert.ok(Math.abs(line.width-2.16)<.01);
});

test('an angled crossing uses one run of bars over a short divider tip, in either arm order',()=>{
  const s=scene(),{crossings,pavement}=plan(s);
  assert.equal(crossings.length,1);
  assert.deepEqual(plan({...s,lines:s.lines.toReversed()}).crossings,crossings);
  assert.equal(crossings[0].k,.25);
  assert.ok(Math.abs(crossings[0].pitch-2)<.01);
  assert.ok(areaOf(intersect(pavement,s.median.whole))>10);
  assert.equal(areaOf(intersect(pavement,rectRegion([18,6,40,10]))),0);
  const {landings}=planLandings(crossings,union(s.streets.curbed,pavement),[],[]);
  assert.deepEqual(landings.map(p=>p.z),[-6,18]);
  const field={base:()=>0,normal:()=>{}};
  const draw=()=>buildMarkings({edges:s.edges},s.controls,{paths:[]},[0,-8,40,20],field,()=>'road',null,null,landings);
  const paint=draw();
  assert.ok(paint.position.every(Number.isFinite));
  // A neighbouring tile may see the far kerb beyond a slip island.
  crossings[0].right+=3;
  assert.deepEqual(draw().position,paint.position);
  const centers=[];
  for (let i=0;i+11<paint.position.length;i+=12) {
    const [x,,z,x1,,,x2,,z2]=paint.position.slice(i,i+12);
    if (x1-x<1.7 || Math.abs((x+x2)/2-12-.25*(z+z2)/2)>.01) continue;
    centers.push((z+z2)/2);
  }
  assert.equal(centers.length,11);
  assert.ok(centers.every((z,i)=>!i || Math.abs(z-centers[i-1]-2)<.01));
});

test('a flared corner extends the row by whole bars without shifting the opposite half',()=>{
  const bars=flare=>{
    const positions=[];
    crosswalk({polygon:(_p,_dx,_dz,q)=>positions.push((q[0][1]+q[2][1])/2)},
      {x:0,z:0,dx:1,dz:0},0,{pitch:2},{left:10,right:12,flare});
    return positions;
  };
  const base=bars();
  assert.deepEqual(bars({left:13}),[-12,-10,...base]);
  assert.deepEqual(bars({right:13}),[...base,12]);
  assert.deepEqual(bars({right:12.5}),base);
});

test('a continuing median, plants, missing paint and explicit refuge or unmarked tags keep the divider',()=>{
  for (const options of [{tip:0},{fill:'grass'},{blank:true},{tags:{'crossing:island':'yes'}},{tags:{'crossing:markings':'no'}}]) {
    const {crossings,pavement}=plan(scene(options));
    assert.equal(crossings.length,2,JSON.stringify(options));
    assert.equal(pavement.length,0);
  }
});

test('a continuous stripe sequence can disprove inferred grass but cannot erase observed planting',()=>{
  const s=scene({fill:'grass'});
  s.median.bodies[0].inferredCover=true;
  assert.equal(plan(s).crossings.length,1);
  const original=s.imagery.color;
  s.imagery.color=(x,z)=>Math.abs(z-7)<.4?[89,157,77]:original(x,z);
  assert.equal(plan(s).crossings.length,2);
  s.imagery.color=(x,z)=>Math.abs(z-8)<.5?[125,125,125]:original(x,z);
  assert.equal(plan(s).crossings.length,2);
});

test('an open mouth needs no new pavement, a staggered crossing stays separate',()=>{
  const s=scene({tip:22});
  const {crossings,pavement}=plan({...s,imagery:null});
  assert.equal(crossings.length,1);
  assert.equal(pavement.length,0);
  s.lines[1].x+=2;
  assert.equal(plan(s).crossings.length,2);
});

test('turn lanes can fan apart over an open mouth while the same walking axis and its two ramps remain straight',()=>{
  const s=scene({tip:22}),b=s.lines[1],angle=.32;
  b.dx=Math.cos(angle);b.dz=Math.sin(angle);
  b.k=(.25*b.dx+b.dz)/(b.dx-.25*b.dz);
  const {crossings}=plan(s);
  assert.equal(crossings.length,1);
  const {landings}=planLandings(crossings,s.streets.curbed,[],[]);
  assert.equal(landings.length,2);
  for (const l of landings) assert.ok(Math.abs(l.x-.25*l.z-12)<.01);
  b.x+=2;
  assert.equal(plan(s).crossings.length,2);
});

test('a registered crossing gets one setback and no second cut from the offset survey',()=>{
  const s=scene(),{crossings,pavement}=plan(s);
  const median=subtract(s.median.whole,pavement);
  assert.ok(areaOf(intersect(median,rectRegion([15,7,17,9])))<.01);
  const way=crossings[0].way;
  way.points=way.points.map(([x,z])=>[x+4,z]);
  assert.ok(areaOf(medianCuts(crossings,[way],median))<.01);
  assert.ok(areaOf(medianCuts(crossings,[{...way}],median))>1);
});

test('a refuge point in the centre or an unaccounted strip of ground blocks a join',()=>{
  const s=scene();
  s.lines[0].arm.near=[{point:[14,8],tags:{'crossing:island':'yes'}}];
  assert.equal(plan(s).crossings.length,2);
  s.lines[0].arm.near=[];
  s.streets.curbed=subtract(s.streets.curbed,rectRegion([0,5,40,6]));
  assert.equal(plan(s).crossings.length,2);
});
