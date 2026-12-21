import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Vector3} from 'three';
import {Rig} from './rig.js';
import {createMotion} from './motion.js';

// The skeleton of the file that ships.
const file=readFileSync(new URL('../../../../public/assets/game/creature.glb',import.meta.url)),json=JSON.parse(file.subarray(20,20+file.readUInt32LE(12)).toString());
const skin=json.skins[0],parent={},at={};
json.nodes.forEach((n,i)=>n.children?.forEach(c=>{parent[c]=i;}));
const bones=skin.joints.map(i=>{const p=parent[i],t=json.nodes[i].translation;at[i]=t.map((v,k)=>v+(at[p]?.[k] ?? 0));return {name:json.nodes[i].name,parent:p===undefined?null:json.nodes[p].name,at:at[i]};});

function stage(ground=()=>0) {
  const events={steps:[],strikes:[],lands:[]},rig=new Rig(bones),motion=createMotion(rig,{step:e=>events.steps.push({...e,t}),strike:e=>events.strikes.push({...e,t}),land:e=>events.lands.push({...e,t})});
  let t=0;
  const want={x:0,z:0,yaw:0};
  motion.place(0,0,0,ground);
  const run=(seconds,{speed=0,spin=0,each}={})=>{for (let k=0;k<Math.round(seconds*60);k++) {want.yaw+=spin/60;want.x+=Math.sin(want.yaw)*speed/60;want.z+=Math.cos(want.yaw)*speed/60;motion.update(1/60,want);t+=1/60;sane(rig);each?.(t);}};
  return {events,rig,motion,want,run,get t() {return t;}};
}
function sane(rig) {for (const p of rig.p) if (!(Math.abs(p.x)<200 && Math.abs(p.y)<200 && Math.abs(p.z)<200)) assert.fail('a bone has gone '+p.toArray());}
/** Where the ball of a foot is in the world. */
const ball=(s,m)=>s.rig.carry(new Vector3(),'foot'+m,m==='L'?9.4:-9.4,.1,3.4).add(s.motion.origin);

test('a standing foot does not slide, on the flat or on uneven ground',()=>{
  for (const ground of [()=>0,(x,z)=>z*.12+Math.sin(x*.07)*Math.cos(z*.09)*2]) {
    const s=stage(ground);
    s.run(4,{speed:6.5});
    const hold={},worst={slide:0,sink:0};
    s.run(14,{speed:6.5,spin:.05,each:()=>{
      for (const [i,m] of [[0,'L'],[1,'R']]) {
        const f=s.motion.gait.feet[i],p=ball(s,m);
        if (f.swing>=0 || f.since<.22) {hold[m]=null;continue;}
        hold[m]??=p;
        worst.slide=Math.max(worst.slide,Math.hypot(p.x-hold[m].x,p.z-hold[m].z));
        worst.sink=Math.max(worst.sink,f.y-p.y);
      }
    }});
    assert.ok(worst.slide<.12,`slid ${(worst.slide*100).toFixed(1)} cm`);
    assert.ok(worst.sink<.25,`sank ${(worst.sink*100).toFixed(1)} cm`);
  }
});

test('it stands whole when the ground under it is known only later',()=>{
  let height=0;
  const s=stage(()=>height),still=stage(()=>259);
  height=259;
  s.run(1);still.run(1);
  for (const n of ['head','hips','footL','handR']) {
    const i=s.rig.index[n];
    assert.ok(s.rig.p[i].distanceTo(still.rig.p[i])<3,n+' is off by '+s.rig.p[i].distanceTo(still.rig.p[i]).toFixed(1)+' m');
  }
  height=260.5; // a finer survey
  s.run(3);
  for (const m of ['L','R']) assert.ok(Math.abs(ball(s,m).y-260.5)<.3,'a foot is left behind');
});

test('it walks at the pace asked, one foot after the other, 1.5 to 2.3 s a step',()=>{
  for (const speed of [3,6.5,10]) {
    const s=stage();
    s.run(6,{speed});s.events.steps.length=0;s.run(20,{speed});
    const steps=s.events.steps;
    for (let i=1;i<steps.length;i++) {
      assert.notEqual(steps[i].side,steps[i-1].side);
      const d=steps[i].t-steps[i-1].t;
      assert.ok(d>1.5 && d<2.3,`${d.toFixed(2)} s at ${speed} m/s`);
    }
    assert.ok(Math.abs(s.motion.at.z-s.want.z)<speed*.45,`${(s.want.z-s.motion.at.z).toFixed(1)} m behind`);
  }
});

test('turning on the spot uses steps and arrives',()=>{
  const s=stage();
  s.want.yaw=1.9;s.run(7);
  assert.ok(s.events.steps.length>=3,s.events.steps.length+' steps');
  assert.ok(Math.abs(s.motion.at.yaw-1.9)<.1);
});

test('every act starts, can be told by name, ends, and gives what it promises',()=>{
  for (const [name,opts,most] of [['roar',{},5],['swipe',{side:'L'},4],['swipe',{side:'R'},4],['stomp',{side:'R'},4],['tail',{side:'L'},4.5],['breath',{seconds:2},6],['shield',{seconds:1},4],['stagger',{side:'R',strength:1},3.5],['recoil',{side:'L'},2.5],['buckle',{side:'R'},5.5],['breath',{inhale:6,seconds:2},10.5]]) {
    const s=stage();
    s.run(.5);
    assert.equal(s.motion.start(name,opts),true,name);
    s.run(.2);
    assert.equal(s.motion.action,name);
    let end=null,last=0;
    s.run(most,{each:t=>{if (s.motion.action===null) end??=t;else {assert.ok(s.motion.progress>=last-1e-9);last=s.motion.progress;}}});
    assert.ok(end,name+' never ended');
    if (name==='swipe' || name==='tail') {
      assert.ok(s.events.strikes.length>=4,name+' struck '+s.events.strikes.length);
      if (name==='swipe') assert.ok(s.events.strikes.every(e=>e.part==='claws'));
    }
    if (name==='stomp') assert.ok(s.events.steps.some(e=>e.side==='R' && e.force>2));
  }
});

test('one act at a time; a stagger breaks in; stop lets go gently',()=>{
  const s=stage();
  s.motion.start('shield');s.run(3);
  assert.equal(s.motion.action,'shield');
  assert.equal(s.motion.start('swipe',{side:'L'}),false);
  s.motion.stop();s.run(1.6);
  assert.equal(s.motion.action,null);
  s.motion.start('roar');s.run(.6);
  assert.equal(s.motion.start('stagger',{side:'L',strength:1}),true);
  assert.equal(s.motion.action,'stagger');
});

test('beaten, it sways until it is let go, and can fall from there without a jump',()=>{
  const s=stage();
  assert.equal(s.motion.start('reel'),true);
  s.run(14);
  assert.equal(s.motion.action,'reel');
  const i=s.rig.index.hips,before=s.rig.p[i].clone().add(s.motion.origin);
  assert.equal(s.motion.start('topple',{yaw:1}),true);
  s.run(1/60);
  assert.ok(s.rig.p[i].clone().add(s.motion.origin).distanceTo(before)<.35);
});

test('it falls the way it is asked, in three to four seconds, lies on the ground and gets up',()=>{
  for (const ground of [()=>0,(x,z)=>x*.15-z*.1]) for (let k=0;k<8;k++) {
    const yaw=-Math.PI+k*Math.PI/4,s=stage(ground);
    s.run(1);const from=s.t;
    assert.equal(s.motion.start('topple',{yaw}),true);
    s.run(4.5);
    const land=s.events.lands[0];
    assert.ok(land,'never landed');
    assert.ok(land.t-from>2.8 && land.t-from<4.1,`${(land.t-from).toFixed(2)} s`);
    const head=s.rig.p[s.rig.index.chest].clone().sub(s.rig.p[s.rig.index.hips]);
    assert.ok(Math.abs(Math.atan2(Math.sin(Math.atan2(head.x,head.z)-yaw),Math.cos(Math.atan2(head.x,head.z)-yaw)))<.3,`fell ${Math.atan2(head.x,head.z).toFixed(2)}, asked ${yaw.toFixed(2)}`);
    for (const n of ['hips','chest','head','handL','handR','footL','footR','tail6']) {
      const p=s.rig.p[s.rig.index[n]].clone().add(s.motion.origin),over=p.y-ground(p.x,p.z);
      assert.ok(over>.2 && over<15,`${n} lies ${over.toFixed(1)} m over the ground, yaw ${yaw.toFixed(1)}`);
    }
    assert.equal(s.motion.start('rise'),true);
    s.run(7.5);
    assert.equal(s.motion.action,null);
    assert.ok(s.rig.p[s.rig.index.head].y>41);
  }
});

test('no act takes an arm through the head',()=>{
  const between=(a,b,c,d)=>{let m=1e9;for (let i=0;i<=8;i++) for (let k=0;k<=8;k++) m=Math.min(m,a.clone().lerp(b,i/8).distanceTo(c.clone().lerp(d,k/8)));return m;};
  for (const [name,opts] of [['roar'],['swipe',{side:'L'}],['stomp',{side:'R'}],['tail',{side:'L'}],['breath',{inhale:3,seconds:2}],['shield',{seconds:2}],['stagger',{side:'L'}],['recoil',{side:'L'}],['buckle',{side:'L'}]]) {
    const s=stage(),at=(bone,x,y,z)=>s.rig.carry(new Vector3(),bone,x,y,z);
    s.run(1);s.motion.start(name,opts);
    s.run(5,{each:()=>{
      const head=[at('head',0,49.3,14.3),at('head',0,47.7,22.9)],jaw=[at('head',0,44.4,14.5),at('head',0,43.6,21.5)];
      for (const [m,e] of [['L',1],['R',-1]]) {
        const elbow=at('fore'+m,e*17.1,31,1.8),hand=at('hand'+m,e*20.8,18.6,7.8);
        assert.ok(between(elbow,hand,...head)>6 && between(elbow,hand,...jaw)>4.7,`${name}: forearm ${m} at ${s.t.toFixed(1)} s`);
      }
    }});
  }
});

test('getting up, it keeps its head out in front',()=>{
  for (const yaw of [0,.5]) {
    const s=stage(),ahead=new Vector3(Math.sin(yaw),0,Math.cos(yaw)),p=n=>s.rig.p[s.rig.index[n]];
    s.run(1);s.motion.start('topple',{yaw});s.run(4.5);s.motion.start('rise');
    const from=s.t;
    s.run(2,{each:t=>{
      const snout=p('tongue2').clone().sub(p('head')).normalize().dot(ahead);
      assert.ok(snout>.8,`${(t-from).toFixed(1)} s, yaw ${yaw}: the snout points ${snout.toFixed(2)} ahead`);
    }});
  }
});

test('its flesh comes after its bones and settles on them',()=>{
  const s=stage(),i=s.rig.index.gut;
  let most=0;
  s.run(6,{speed:6.5,each:()=>{most=Math.max(most,s.rig.shift[i].length());}});
  assert.ok(most>.1 && most<.76,`the belly swung ${most.toFixed(2)} m`);
  s.run(8);
  assert.ok(s.rig.shift[i].length()<.12);
});

test('struck hard it goes down on one knee and one hand, both stay where they came down, and it stands up without a jump',()=>{
  for (const side of ['L','R']) for (const ground of [()=>0,(x,z)=>x*.1-z*.06]) {
    const s=stage(ground),p=n=>s.rig.p[s.rig.index[n]].clone().add(s.motion.origin),hold={};
    s.run(1);const stood=p('hips').y-ground(p('hips').x,p('hips').z);
    assert.equal(s.motion.start('buckle',{side}),true);
    let low=1e9,palm=1e9,slide=0,feet=0,leap=0,was=p('head'),v=null;
    s.run(6,{each:t=>{
      const h=p('hips'),q=p('hand'+side),at=s.motion.act?.t ?? 9,now=p('head'),step=now.clone().sub(was);
      low=Math.min(low,h.y-ground(h.x,h.z));
      if (v) leap=Math.max(leap,step.distanceTo(v));
      was=now;v=step;
      if (at>1.9 && at<2.9) {palm=Math.min(palm,q.y-ground(q.x,q.z));hold.palm??=q;slide=Math.max(slide,Math.hypot(q.x-hold.palm.x,q.z-hold.palm.z));
        for (const m of 'LR') {const b=ball(s,m);hold[m]??=b;feet=Math.max(feet,Math.hypot(b.x-hold[m].x,b.z-hold[m].z));}}
    }});
    assert.ok(low<stood-7.5,`its hips came down only ${(stood-low).toFixed(1)} m`);
    assert.ok(palm>.5 && palm<5,`the hand is ${palm.toFixed(1)} m over the ground`);
    assert.ok(slide<.8,`the hand slid ${slide.toFixed(2)} m`);assert.ok(feet<.5,`a foot slid ${feet.toFixed(2)} m`);
    assert.ok(leap<.2,`the head jumped: ${leap.toFixed(2)} m from one frame to the next`);
    assert.equal(s.motion.action,null);
    assert.ok(Math.abs(p('hips').y-ground(p('hips').x,p('hips').z)-stood)<1.2,'it does not stand as before');
  }
});

test('a recoil throws the head back, leaves the feet alone while it walks, and is soon over',()=>{
  const s=stage();
  s.run(4,{speed:5});
  const ahead=()=>s.rig.p[s.rig.index.head].z-s.rig.p[s.rig.index.hips].z,before=ahead();
  assert.equal(s.motion.start('recoil',{side:'R'}),true);
  let back=1e9;
  s.run(1,{speed:5,each:()=>{back=Math.min(back,ahead());}});
  assert.ok(before-back>3,`the head went back ${(before-back).toFixed(1)} m`);
  s.run(1.2,{speed:5});
  assert.equal(s.motion.action,null);
});

test('a knee breaks in on what it was doing, a recoil waits its turn',()=>{
  const s=stage();
  s.motion.start('breath',{inhale:6,seconds:2});s.run(2);
  assert.equal(s.motion.start('recoil'),false);
  assert.equal(s.motion.start('buckle',{side:'L'}),true);
  assert.equal(s.motion.action,'buckle');
});
