import test from 'node:test';
import assert from 'node:assert/strict';
import {lengthOf,pointAt} from '../../core/line.js';
import {buildLanes} from './lanes.js';
import {fitSlipTurns,tangentBend,turnOffset} from './slip-turn.js';
import {dividerBar,shoulderOnly,transverseStroke,yieldPaint} from './turn-paint.js';
import {heading} from './network.js';
import {neighbours} from './gores.js';
import {extent} from '../../data/geography.js';

const quarter=Array.from({length:13},(_,i)=>[30*Math.sin(i*Math.PI/24),30*(1-Math.cos(i*Math.PI/24))]);
test('a sparse right turn gets tangent ends and one curvature sign in either orientation',()=>{
  for (const angle of [0,.68,2.1,4]) {
    const c=Math.cos(angle),s=Math.sin(angle),rotate=([x,z])=>[c*x-s*z,s*x+c*z];
    const points=quarter.map(rotate),p={x:0,z:0,dx:c,dz:s},q={x:points.at(-1)[0],z:points.at(-1)[1],dx:-s,dz:c};
    const bend=tangentBend(points,p,q);
    assert.ok(bend.length>50);
    const a=pointAt(bend,0),b=pointAt(bend,lengthOf(bend));
    assert.ok(a.dx*p.dx+a.dz*p.dz>.999 && b.dx*q.dx+b.dz*q.dz>.999);
    for (let i=2;i<bend.length;i++) {
      const [[x,z],[u,v],[m,n]]=bend.slice(i-2,i+1);
      assert.ok((u-x)*(n-v)-(v-z)*(m-u)>0);
    }
    assert.equal(tangentBend(points,p,{...q,dx:s,dz:-c}),null);
  }
  assert.equal(tangentBend([[0,0],[0,25],[30,30]],{x:0,z:0,dx:1,dz:0},{x:30,z:30,dx:0,dz:1}),null);
});

function junction() {
  const edges=[],node=key=>({key,edges:[]}),a={...node('fork'),x:0,z:-1},b={...node('join'),x:31,z:30};
  a.gore=true;
  function add(id,start,end,points,extra={}) {
    const e={id,points,length:lengthOf(points),a:start,b:end,oneway:true,rank:6,cls:'secondary',
      lanes:[2,0],laneWidth:3.3,half:4,trimA:0,trimB:0,speed:14,name:'Road',curbed:true,...extra};
    start.edges.push({edge:e,out:true});end.edges.push({edge:e,out:false});edges.push(e);
    return e;
  }
  const trunk=add('in',node('west'),a,[[-60,-1],[0,-1]]);
  const straight=add('straight',a,node('east'),[[0,-1],[60,-1]]);
  add('through',node('north'),b,[[31,-30],[31,30]]);
  const out=add('out',b,node('south'),[[31,30],[31,90]]);
  const link=add('turn',a,b,quarter,{lanes:[1,0],half:3,link:true,trimB:15});
  return {edges,a,b,trunk,straight,out,link};
}

test('the through edge waits for the inside of a fitted turn before resuming its stripe',()=>{
  const {straight,link}=junction();
  link.pocket={offset:0};
  link.turnFit={};
  for (const e of [straight,link]) e.box=extent(e.points);
  const covered=neighbours(straight,[straight,link]);
  for (const x of [1,4,8,12]) assert.equal(covered(x,2.8,1,0,true),true);
  assert.ok(!covered(17,2.8,1,0,true));
});

test('a tangential slip connects only the two outside lanes and preserves surveyed control incidence',()=>{
  const net=junction(),before=heading(net.link,'b');
  fitSlipTurns(net.edges,heading);
  assert.ok(net.b.merge);
  assert.deepEqual(heading(net.link,'b'),before);
  assert.equal(shoulderOnly(net.out),true);
  const {links}=buildLanes(net,new Map(),[-150,-150,150,150]);
  assert.deepEqual(links.filter(q=>q.to==='turn/f0').map(q=>q.from),['in/f1']);
  assert.deepEqual(links.filter(q=>q.from==='turn/f0').map(q=>q.to),['out/f1']);
  assert.equal(links.filter(q=>q.to.startsWith('straight/')).length,2);
  assert.ok(links.filter(q=>q.turn==='r').every(q=>q.length>10));
});

test('a ramp, explicit width, nonexclusive carriageway or deck retains surveyed geometry',()=>{
  for (const props of [{cls:'motorway'},{bridge:true},{oneway:false},{width:5},{lanes:[2,0]}]) {
    const net=junction();
    Object.assign(net.link,props);
    fitSlipTurns(net.edges,heading);
    assert.equal(net.link.turnFit,undefined);
    assert.equal(net.b.merge,undefined);
  }
});

test('a parallel pocket eases back into its original bend without moving unrelated lanes',()=>{
  const e={turnFit:{parallel:1.1,start:99}};
  assert.equal(turnOffset(e,50,-.6),1.1);
  assert.ok(Math.abs(turnOffset(e,110,-.6)+.6)<1e-6);
  assert.equal(turnOffset({},50,1),1);
  for (let i=70;i<110;i++) assert.ok(Math.abs(turnOffset(e,i,-.6)-turnOffset(e,i+1,-.6))<.07);
});

test('inferred yield priority alone does not imply painted teeth at a slip merge',()=>{
  const arm={edge:{link:true,b:{merge:true,edges:[]}},end:'b',control:'yield'};
  assert.equal(yieldPaint(arm),false);
  arm.edge.streetTags={give_way:'yes'};
  assert.equal(yieldPaint(arm),true);
  assert.equal(arm.control,'yield');
});

test('a receiving stroke requires transverse contrast, clear incoming pavement and a twin',()=>{
  const line={x:0,z:0,dx:1,dz:0},photo=fn=>({color:(x,z)=>Array(3).fill(fn(x,z)?203:134)});
  const edge={half:3.4,name:'Ave',a:{channelised:true},b:{divider:[],edges:[{out:true,edge:{
    half:3.4,points:[[0,8]],name:'Ave',b:{channelised:true}}}]}};
  const stripe=(x,z)=>Math.abs(x+1.6)<.2 && z>4;
  const mark=dividerBar(edge,line,photo(stripe));
  assert.ok(Math.abs(mark.d+1.6)<.2 && mark.lo>4 && mark.hi<12);
  assert.equal(dividerBar(edge,line,photo((x,z)=>stripe(x,z)||Math.abs(x-3)<.2)),null);
  assert.equal(dividerBar(edge,line,photo((x,z)=>stripe(x,z)&&z<7)),null);
  assert.equal(transverseStroke(photo(()=>true),line,0,4,-3,3),null);
  assert.equal(dividerBar(edge,line,null),null);
});
