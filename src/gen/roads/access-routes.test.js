import test from 'node:test';
import assert from 'node:assert/strict';
import {createLaneIndex} from '../../game/traffic/lanes.js';
import {dist} from '../../core/line.js';
import {buildLanes} from './lanes.js';
import {oppositeDrive} from './access-routes.js';

// One painted and one counted left pocket, a right bay and its return,
// and an unrelated driveway off the same street.
function fixture(angle=0,reverse=false) {
  const c=Math.cos(angle),s=Math.sin(angle),edges=[];
  const at=(x,z)=>[x*c-z*s,x*s+z*c];
  const node=(x,z)=>({key:x+','+z,x:at(x,z)[0],z:at(x,z)[1],edges:[]});
  const edge=(id,a,b,service='',count=3)=>{
    if (service==='driveway' && reverse) [a,b]=[b,a];
    const points=[[a.x,a.z],[b.x,b.z]],trim=service==='parking_aisle'?3:0;
    const e={id,a,b,points,length:dist(...points),service,name:service?'':'Main',cls:service?'service':'primary',
      lanes:service?[1,1]:[count,0],oneway:!service,rank:service?1:7,half:service?3:count===4?7.3:5.625,
      speed:service?6:18,laneWidth:3.2,trimA:trim,trimB:trim,travelShift:count===4?-1.675:0};
    edges.push(e);
    a.edges.push({edge:e,out:true});b.edges.push({edge:e,out:false});
    return e;
  };
  const a=node(-82,0),b=node(0,0),d=node(-6,-18),e=node(48,-18);
  const lot=node(0,30),far=node(-6,-44);
  edge('approach',node(-160,0),a);
  const main=edge('main',a,b),next=edge('next',b,node(90,0));
  edge('opposing',node(90,-18),e);
  const other=edge('other',e,d,'',4);
  edge('on',d,node(-90,-18));
  other.turns={forward:[['left'],['none'],['none'],['none']]};
  edge('access',b,lot,'driveway');
  edge('cross',b,d,'driveway');
  const opposite=edge('opposite',d,far,'driveway');
  edge('back',far,node(-6,-88),'parking_aisle');
  edge('side',node(-36,30),lot,'parking_aisle');
  edge('aisle',lot,node(0,80),'parking_aisle');
  edge('row',lot,node(42,30),'parking_aisle');
  edge('unrelated',a,node(-82,30),'driveway');
  b.medianAccess=d.medianAccess=[at(-22,-11),at(14,-7)];
  main.medianPocket={guides:[[at(-22,-5),at(-61,-5)]]};
  other.medianPocket={guides:[[at(14,-13),at(47,-13)]]};
  main.accessGuide={main,path:[at(-13,5)],cut:13,
    arrows:[[at(-5,13),-s,c,'s'],[at(0,16),s,-c,'l'],[at(5,16),s,-c,'r']],
    bays:[{width:3.25,full:58,end:82,arrow:[at(-35,6.625),c,s,'r']},
      {width:3.25,full:68,walk:{outer:[at(13,8.25)]},merge:{edge:next,gap:{stop:15,resume:42}}}]};
  const controls=new Map();
  const build=(bounds=[-200,-200,200,200])=>buildLanes({edges},controls,bounds);
  return {build,main,opposite,other,controls,next};
}

test('only the proper through feeders reach the pockets, with directed turns to both lots',()=>{
  for (const angle of [0,1.1,-2.6]) {
    const {build,main,opposite}=fixture(angle,angle!==0);
    assert.equal(oppositeDrive(main),opposite);
    const {lanes,links}=build(),by=new Map(lanes.map(l=>[l.id,l]));
    const to=id=>links.filter(l=>l.from===id).map(l=>l.to).sort();
    const from=id=>links.filter(l=>l.to===id).map(l=>l.from);
    assert.deepEqual(from('main/right'),['approach/f2']);
    assert.deepEqual(from('main/left'),['approach/f0']);
    assert.deepEqual(from('other/f0'),['opposing/f0']);
    assert.deepEqual(to('other/f0'),['access/in']);
    assert.deepEqual(to('main/left'),['opposite/in']);
    assert.deepEqual(to('main/right'),['access/in']);
    assert.deepEqual(to('access/left'),['on/f0']);
    assert.deepEqual(to('access/right'),['next/merge']);
    assert.deepEqual(to('next/merge'),['next/f2']);
    assert.deepEqual(to('opposite/out'),['next/f0','on/f2']);
    assert.equal(by.get('access/left').control,'stop');
    assert.equal(by.get('other/f0').control,'yield');
    assert.equal(by.get('other/f1').left,null);
    assert.equal(to('access/in').length,3);
    for (const l of lanes.filter(l=>l.service==='driveway')) {
      assert.ok(['access','opposite'].includes(l.edge));
      assert.ok(from(l.id).length && to(l.id).length);
    }
    for (const l of links.filter(l=>l.turn!=='u')) {
      assert.ok(l.length<45,l.id);
      assert.ok(dist(l.points[0],by.get(l.from).points.at(-1))<.01,l.id);
      assert.ok(dist(l.points.at(-1),by.get(l.to).points[0])<.01,l.id);
      if (l.length<1) continue;
      const path=[by.get(l.from).points.at(-2),...l.points,by.get(l.to).points[1]];
      let heading;
      for (let i=1;i<path.length;i++) {
        if (dist(path[i-1],path[i])<.01) continue;
        const next=Math.atan2(path[i][1]-path[i-1][1],path[i][0]-path[i-1][0]);
        if (heading!=null) assert.ok(Math.cos(next-heading)>.98,l.id);
        heading=next;
      }
    }
  }
});

test('cross-tile pieces have one owner and through traffic keeps its lanes',()=>{
  const {build}=fixture(),full=build(),west=build([-200,-200,0,200]),east=build([0,-200,200,200]);
  for (const k of ['lanes','links']) {
    const ids=items=>items.map(l=>l.id).sort();
    assert.deepEqual(ids([...west[k],...east[k]]),ids(full[k]));
  }
  for (const [a,b] of [['main/f0','next/f0'],['other/f1','on/f0'],['other/f3','on/f2']]) {
    const link=full.links.find(l=>l.from===a && l.to===b);
    assert.equal(link.turn,'s');
    assert.equal(link.junction,'0,0');
  }
});

test('missing evidence, controlled approaches and one-way driveways keep ordinary routing',()=>{
  for (const change of [
    f=>delete f.main.accessGuide,
    f=>delete f.other.medianPocket,
    f=>delete f.main.accessGuide.bays[1].merge,
    f=>f.opposite.oneway=true,
    f=>f.opposite.facts={tags:{access:'private'}},
    f=>f.main.accessGuide.bays[0].full=36,
    f=>f.main.accessGuide.bays[1].merge.gap.resume=82,
    f=>f.controls.set(f.main.b.key,{arms:[{edge:f.main,end:'b',control:'stop',trim:0}]})
  ]) {
    const f=fixture();change(f);
    const {lanes}=f.build();
    assert.ok(lanes.every(l=>l.service!=='driveway' && !l.id.endsWith('/merge')));
  }
});

test('left turns yield across all opposing through lanes, and the right exit merges',()=>{
  const {build}=fixture(),{lanes,links}=build();
  const index=createLaneIndex();
  index.refresh({lanes:[...lanes,...links].map(l=>({...l,points:l.points.map(([x,z])=>[x,0,z]),
    next:l.to?[l.to]:links.filter(q=>q.from===l.id).map(q=>q.id)}))});
  const conflicts=id=>index.conflicts(index.byId.get(id).nextLanes[0]);
  for (const [id,road,first] of [['main/left','other',1],['other/f0','main',0]]) {
    const from=conflicts(id).map(c=>c.link.from);
    for (let i=first;i<first+3;i++) assert.ok(from.includes(road+'/f'+i));
  }
  assert.ok(conflicts('next/merge').some(c=>c.merge && c.link.from==='next/f2~entry'));
});

test('splitting the receiving road keeps its downstream stop line in place',()=>{
  const {next,controls,build}=fixture();
  controls.set(next.b.key,{cluster:'lights',arms:[{edge:next,end:'b',control:'signal',stop:4,trim:0,phase:1}]});
  const {lanes}=build();
  for (const lane of lanes.filter(l=>l.edge===next.id)) {
    if (lane.id.endsWith('~entry')) assert.equal(lane.control,'none');
    else if (!lane.id.endsWith('/merge')) {
      assert.equal(lane.signal.node,'lights');
      assert.ok(Math.abs(lane.length-lane.stopAt-4)<1e-6);
    }
  }
});
