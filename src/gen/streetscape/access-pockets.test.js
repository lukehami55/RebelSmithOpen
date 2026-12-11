import test from 'node:test';
import assert from 'node:assert/strict';
import {areaOf,intersect,rectRegion} from '../ground/clip.js';
import {buildNetwork} from '../roads/network.js';
import {medianBodies} from './medians.js';
import {splitGuide} from './access-pockets.js';

test('a split needs separate peaks near the tip and a single line farther back',()=>{
  const stripe=t=>Math.abs(t)<.2;
  const read=f=>splitGuide((s,t)=>s<30 && (stripe(t) || f(s,t))?157:99,48);
  assert.ok(!read(()=>false));
  assert.ok(!read((s,t)=>stripe(t-1.25)));
  assert.ok(!read((s,t)=>t>0 && t<1.5));
  assert.ok(!read((s,t)=>s<2 && stripe(t-1.25)));
  const split=read((s,t)=>stripe(t-1.25*Math.max(0,1-s/18)));
  assert.equal(split.length,29);
  assert.equal(split.width,1);
  assert.ok(split.branch>12 && split.branch<22);
});

// One counted pocket and one omitted from the lane count. The false
// taper of the outgoing road occupies the tip of the uncounted side.
function fixture() {
  const road=(id,x,z,end,turn=false)=>({id,name:'Main',points:[[x,z],[end,z]],cls:'primary',
    box:[Math.min(x,end),z,Math.max(x,end),z],oneway:1,level:0,
    facts:turn?{lanes:4,turns:{forward:[['left'],[],[],[]]}}:{lanes:3}});
  const network=buildNetwork([road('a',-80,9.5,0),road('b',0,9.5,100),road('c',60,-9.5,0,true),road('d',0,-9.5,-100),
    {id:'drive',points:[[0,9.5],[0,-9.5]],box:[0,-9.5,0,9.5],cls:'service',service:'driveway',level:0,facts:{}}]);
  for (const e of network.edges) e.curbed=true;
  const imagery={ndvi:()=>0,color(x,z){
    const s=Math.abs(x)-18,t=x<0?3.85-z:4.4+z;
    const island=s>=0 && Math.abs(z-Math.sign(x)*1.75)<1.1;
    const guide=s>=0 && s<=32 && (Math.abs(t)<.2 || Math.abs(t-1.25*Math.max(0,1-s/18))<.2);
    const arrow=x>0 && (Math.abs(s-28)<.5 && t>=1.4 && t<=2.4 || Math.abs(s-29)<.6 && Math.abs(t-1)<.25);
    return Array(3).fill(island?185:guide || arrow?155:100);
  }};
  const tile={imagery,vectors:{},padded:[-120,-40,120,40]};
  return {tile,network,plan:()=>medianBodies(tile,network,rectRegion([-100,-10,100,10]))};
}

test('opposing pockets restore the noses, leave clear lanes and stop both guides at the opening',()=>{
  const {plan,network}=fixture(),m=plan();
  assert.equal(m.approaches.length,2);
  assert.equal(network.edges.filter(e=>e.medianPocket).length,2);
  assert.ok(areaOf(m.restored)>200);
  assert.ok(areaOf(intersect(m.restored,m.bays))<.001);
  assert.equal(areaOf(intersect(m.whole,rectRegion([-17,-6,17,6]))),0);
  for (const {guides,lines,arrow} of m.approaches) {
    assert.equal(guides.length,2);
    assert.ok(lines.length>2);
    for (let j=1;j<lines.length;j++) assert.deepEqual(lines[j-1].at(-1),lines[j][0]);
    const [[x,z],[end]]=guides[0],sign=Math.sign(x);
    assert.equal(!!arrow,x>0);
    if (arrow) assert.equal(arrow.dx,-1);
    assert.ok(Math.min(...lines.flat().map(p=>p[0]*sign))<17.7);
    assert.equal(Math.abs(x),18);
    assert.ok(Math.abs(end)>Math.abs(x)+25);
    const lane=rectRegion([Math.min(x,end),Math.min(z,z+sign*3.2),Math.max(x,end),Math.max(z,z+sign*3.2)]);
    assert.ok(areaOf(intersect(lane,m.whole))<.001);
    assert.ok(areaOf(intersect(lane,m.bays))>95);
  }
});

test('a planted median or rail reservation keeps the ordinary opening and paint',()=>{
  for (const rail of [false,true]) {
    const {tile,network,plan}=fixture();
    if (rail) tile.vectors.rails=[{points:[[-99,0],[99,0]]}];
    else tile.imagery.ndvi=()=>.4;
    assert.equal(plan().restored.length,0);
    assert.ok(network.edges.every(e=>!e.medianPocket && !e.medianPocketStart));
  }
});
