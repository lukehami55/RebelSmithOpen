import test from 'node:test';
import assert from 'node:assert/strict';
import {bareStrip,clearStrip,readVerge} from './verge.js';

test('the bare strip ends where green comes back, less the metre the picture smears; hidden ground tells nothing',()=>{
  assert.equal(bareStrip([.9,1,1,1,1,1,1,1,1]).wide,0);
  const wide=bareStrip([0,.05,.1,.15,.9,1,1,1,1]).wide;
  assert.ok(wide>2.5 && wide<4);
  assert.equal(bareStrip([0,NaN,NaN,NaN,NaN,1,1,1,1]).wide,null);
});

test('brush stands back as far as the beams reach bare ground',()=>{
  assert.equal(clearStrip([20,20,20,20,20,20,20,20,20],[0,0,0,0,6,6,6,6,6]),4);
  assert.equal(clearStrip([20,20,20,20,20,20,20,20,20],[9,9,9,9,9,9,9,9,9]),0);
  assert.equal(clearStrip([1,0,0,0,0,0,0,0,0],[0,0,0,0,0,0,0,0,0]),null);
});

// A straight road along x=32, half three metres; green: what the photograph shows by metres from the paving.
const strip=(green,edge={},lidar=null,east=null)=>{
  const cols=64,rows=64,road={data:new Float32Array(cols*rows)},g=green && new Float32Array(cols*rows);
  for (let j=0,k=0;j<rows;j++) for (let i=0;i<cols;i++,k++) {const d=Math.abs(i+.5-32)-3;road.data[k]=Math.max(0,d);if (g) g[k]=d<0?0:green(d,i+.5>32);}
  const tile={origin:east===null?{}:{mPerDegLat:110574,mPerDegLon:111320,centerLat:0,centerLon:east/111320},lidar,network:{edges:[{cls:'secondary',half:3,points:[[32,-2],[32,66]],...edge}]}};
  return readVerge(tile,{grid:{cols,rows,bounds:[0,0,cols,rows]},green:g},road);
};

test('each side of a road has the strip its own picture shows',()=>{
  const v=strip((d,right)=>right && d<4?0:1),right=v.at(36.5,30),left=v.at(27.5,30);
  assert.ok(right.wide>left.wide+1.5 && right.thin>.8 && left.thin<.1);
  assert.equal(v.at(60,30),null);
});

test('without a photograph the kind of road decides, and what the state counted as loose shoulder is at least so wide',()=>{
  const plain=strip(null).at(36.5,30),loose=strip(null,{facts:{hpms:{shoulderType:4,shoulderR:3}}}).at(36.5,30);
  assert.ok(plain.wide>.15 && plain.wide<1.4 && plain.clear>=plain.wide+.4);
  assert.ok(loose.wide>=2.39);
  assert.equal(strip(null,{curbed:true}),null);
  assert.equal(strip(null,{bridge:true}),null);
});

test('straw all round is as grey as gravel from the air and tells of no bare strip',()=>{
  const straw=strip(()=>.2).at(36.5,30),grit=strip(d=>d<4?.1:1).at(36.5,30);
  assert.ok(straw.wide<1.2 && straw.thin>.8 && grit.wide>1.2);
});

test('the mower comes farther in one stretch than in the next, and nowhere past what is the road\'s',()=>{
  const seen=new Set();
  for (let x=0;x<3000;x+=50) {const v=strip(null,{points:[[32,-2],[32,66]]},null,x).at(36.5,30);assert.ok(v.mow>0 && v.mow<7 && v.keep===8);seen.add(v.mow>4?'mown':v.mow<2?'let go':'one pass');}
  assert.ok(seen.has('mown') && seen.size>1);
});

test('at the mouth of a kerbed street there is none',()=>{
  const mouth={edges:[{edge:{curbed:true}}]},v=strip(null,{b:mouth});
  assert.ok(v.at(36.5,20) && !v.at(36.5,58));
});
