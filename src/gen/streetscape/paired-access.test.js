import test from 'node:test';
import assert from 'node:assert/strict';
import {pairedAccess} from './paired-access.js';

function fixture(side=1) {
  const main={cls:'primary',name:'A',curbed:true,oneway:true,rank:6,half:4,
    length:8,points:[[0,0],[0,8]]};
  const branch=(u,out)=>{
    const points=[[0,u],[side*30,u]];
    const edge={cls:'service',length:30,oneway:true,half:2.6,points:out?points:points.reverse()};
    return {edges:[{edge:main},{edge:{cls:'primary',name:'A'}},{edge,out}]};
  };
  main.a=branch(0,false);
  main.b=branch(8,true);
  const color=(x,z)=>{
    const d=Math.abs(z-4),v=side*x>=12 && side*x<=27 && Math.abs(d-.9)<.12?195:110;
    return [v,v,v];
  };
  return {main,color};
}

test('a bright double rim between two service roads builds one rounded divider on either side',()=>{
  for (const sign of [-1,1]) {
    const {main,color}=fixture(sign);
    const {islands,outer}=pairedAccess(main,{color},[]);
    assert.equal(islands.length,1);
    assert.equal(islands[0].z,4);
    assert.equal(islands[0].x*sign,19.5);
    assert.ok(islands[0].outer.every(([x,z])=>x*sign>11 && x*sign<28 && z>3 && z<5));
    assert.ok(outer.some(([x,z])=>x*sign===4 && z<0));
    const path={box:[-31,-4,31,-4],points:[[0,-4],[sign*31,-4]]};
    const walk={half:1,path};
    const support=(x,z)=>z< -3?[195,195,195]:color(x,z);
    assert.equal(pairedAccess(main,{color},[walk]).walks.length,0);
    assert.equal(pairedAccess(main,{color:support},[walk]).walks.length,1);
  }
});

test('a lone stripe, short highlight, missing imagery or opposed driveways leave the street alone',()=>{
  const {main,color}=fixture();
  assert.equal(pairedAccess(main,null,[]),undefined);
  for (const filter of [(x,z)=>z>4,x=>x<19,()=>false])
    assert.equal(pairedAccess(main,{color:(x,z)=>filter(x,z)?color(x,z):[116,116,116]},[]),undefined);
  main.a.edges[2].edge.points[0][0]*=-1;
  assert.equal(pairedAccess(main,{color},[]),undefined);
});
