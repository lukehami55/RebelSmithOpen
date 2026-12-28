import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Vector3} from 'three';
import {Poser} from './pose.js';
import {cadenceOf,paceAt} from './gait.js';

function skeleton(model='player') {
  const b=readFileSync(new URL('../../../public/assets/game/people-2.glb',import.meta.url)),n=JSON.parse(b.slice(20,20+b.readUInt32LE(12)).toString()).nodes,out=[];
  const visit=(i,parent,at)=>{
    const x=n[i],t=x.translation ?? [0,0,0],p=at.map((v,k)=>v+t[k]);
    if (!x.name.startsWith(model+':')) return;
    const name=x.name.slice(model.length+1);out.push({name,parent,at:p});
    for (const c of x.children ?? []) visit(c,name,p);
  };
  for (const c of n.find(x=>x.name===model).children) visit(c,null,[0,0,0]);
  return out;
}
const D=180/Math.PI,N=120;
/** Hip, knee and ankle of the left leg in degrees, and the height of the hips, through a cycle. */
function cycle(speed) {
  const p=new Poser(skeleton()),rows=[],i=n=>p.index.get(n);
  for (let k=0;k<N;k++) {
    p.locomotion({speed,phase:k/N});
    const [h,s,f]=['thighL','shinL','footL'].map(n=>p.wp[i(n)]),th=Math.atan2(s.z-h.z,h.y-s.y),sh=Math.atan2(f.z-s.z,s.y-f.y),d=new Vector3(0,0,1).applyQuaternion(p.wq[i('footL')]);
    rows.push({hip:th*D,knee:(th-sh)*D,ankle:(Math.atan2(d.y,d.z)-sh)*D,y:p.wp[0].y,head:p.wp[i('head')].y});
  }
  return rows;
}
const span=(rows,k)=>[Math.min(...rows.map(r=>r[k])),Math.max(...rows.map(r=>r[k]))];

test('joints stay within what is measured on people, walking and running',()=>{
  // Least and most of a cycle, degrees, with room for how people differ: walking after Winter 1991, running after Fukuchi et al. 2017.
  const people={1.3:{knee:[[0,16],[54,74]],ankle:[[-27,-8],[5,20]],bob:[.02,.055]},3.5:{knee:[[6,26],[86,118]],ankle:[[-36,-14],[17,34]],bob:[.05,.11]}};
  for (const [v,want] of Object.entries(people)) {
    const rows=cycle(+v),bob=span(rows,'y');
    for (const k of ['knee','ankle']) span(rows,k).forEach((x,i)=>assert.ok(x>=want[k][i][0] && x<=want[k][i][1],`${v} m/s ${k} ${x.toFixed(0)}`));
    assert.ok(bob[1]-bob[0]>want.bob[0] && bob[1]-bob[0]<want.bob[1],`${v} m/s hips ride ${((bob[1]-bob[0])*100).toFixed(1)} cm`);
  }
});

test('no speed has a jerk in it, within a cycle or between one speed and the next',()=>{
  let last=null;
  for (let v=.1;v<=6.7;v+=.1) {
    const rows=cycle(v);
    for (let k=0;k<N;k++) {
      const a=rows[k],b=rows[(k+1)%N];
      assert.ok(Math.abs(a.y-b.y)<.012 && Math.abs(a.knee-b.knee)<11 && Math.abs(a.ankle-b.ankle)<14,`${v.toFixed(1)} m/s at ${k/N}: ${JSON.stringify([a,b])}`);
      if (last) assert.ok(Math.abs(a.y-last[k].y)<.035 && Math.abs(a.head-last[k].head)<.045 && Math.abs(a.knee-last[k].knee)<40,`${v.toFixed(1)} m/s after the one before at ${k/N}: ${JSON.stringify([a,last[k]])}`);
    }
    last=rows;
  }
});

test('steps a minute as people take them',()=>{
  for (const [v,a,b] of [[1.3,100,120],[1.75,115,132],[3.5,150,172],[6.6,185,215]]) {const s=cadenceOf(v)*120;assert.ok(s>a && s<b,`${v}: ${s}`);}
  assert.ok(paceAt(1.6).duty>.55 && paceAt(3).duty<.36);
});
