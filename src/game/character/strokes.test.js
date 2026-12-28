import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Vector3} from 'three';
import {Poser,cadenceOf} from './pose.js';
import {createFeet} from './feet.js';
import {PEOPLE} from './crowd.js';
import {measureStride} from './motion.js';
import {createWalker} from '../walker.js';
import {paceAt} from './gait.js';

// The player's skeleton straight from people-2.glb (bones carry translations only).
function skeleton(model='player') {
  const b=readFileSync(new URL('../../../public/assets/game/people-2.glb',import.meta.url)),j=JSON.parse(b.slice(20,20+b.readUInt32LE(12)).toString()),n=j.nodes,out=[];
  const visit=(i,parent,at)=>{
    const x=n[i],t=x.translation ?? [0,0,0],p=[at[0]+t[0],at[1]+t[1],at[2]+t[2]];
    if (!x.name.startsWith(model+':')) return;
    const name=x.name.slice(model.length+1);
    out.push({name,parent,at:p});
    for (const c of x.children ?? []) visit(c,name,p);
  };
  for (const c of n.find(x=>x.name===model).children) visit(c,null,[0,0,0]);
  return out;
}

/** Where a foot bears, in the figure's space: under the heel, or at the joint of the toes. */
const bearing=(p,s,heel)=>{const f=p.index.get('foot'+s);return heel?new Vector3(0,-p.at[f].y,-.055).applyQuaternion(p.wq[f]).add(p.wp[f]):p.wp[p.index.get('toe'+s)].clone();};

test('a foot on the ground does not slide: starting, running, turning, stopping, sideways and backwards',t=>{
  const flat={groundAt:()=>({y:0,nx:0,ny:1,nz:0,surface:'path'}),colliders:()=>[]},dt=1/60,slid={};
  const go={walk:{f:1,walk:true},jog:{f:1},sprint:{f:1,sprint:true},bend:{f:1,turn:1.6},about:{f:1,about:true},aside:{s:1,aim:true},back:{f:-1,aim:true}};
  for (const [name,g] of Object.entries(go)) {
    const w=createWalker(flat),p=new Poser(skeleton()),feet=createFeet(),sums=[],was={};let face=0,x=0,z=0,speed=0;
    w.place(0,0);
    const world=v=>v.set(x+v.x*Math.cos(face)+v.z*Math.sin(face),v.y,z-v.x*Math.sin(face)+v.z*Math.cos(face)),model=v=>v.set((v.x-x)*Math.cos(face)-(v.z-z)*Math.sin(face),v.y,(v.x-x)*Math.sin(face)+(v.z-z)*Math.cos(face));
    for (let i=0;i<300;i++) {
      const time=i*dt,on=time>.3 && time<4,yaw=g.turn?Math.max(0,time-1.5)*g.turn:g.about && time>2?Math.PI:0;
      w.update(dt,{moveX:on?g.s ?? 0:0,moveY:on?g.f ?? 0:0,sprint:g.sprint,walk:g.walk,aim:g.aim},yaw,[]);
      const st=w.state;x=st.x;z=st.z;speed+=(st.speed-speed)*(1-Math.exp(-12*dt));
      const travel=Math.atan2(st.vx,st.vz),turn=((g.aim?yaw:st.speed>.25?travel:face)-face+9*Math.PI)%(2*Math.PI)-Math.PI;face+=Math.max(-8*dt,Math.min(8*dt,turn*.16));
      let dir=0,back=false;if (g.aim && st.speed>.25) {dir=(travel-face+9*Math.PI)%(2*Math.PI)-Math.PI;if (Math.abs(dir)>1.75) {back=true;dir=(dir+2*Math.PI)%(2*Math.PI)-Math.PI;}}
      p.locomotion({speed,phase:st.phase,short:st.short,sway:time,dir,back});
      feet.update(p,{phase:back?1-st.phase:st.phase,duty:paceAt(speed).duty,speed,dt,world,model,ground:()=>0,still:speed<.08,back});
      for (const s of 'LR') {
        // On the ground: whatever bears is within half a centimetre of it.
        const toe=p.wp[p.index.get('toe'+s)],heel=bearing(p,s,true),flat=toe.y-p.at[p.index.get('toe'+s)].y,k=heel.y<Math.min(.005,flat-.001)?'heel':flat<.005?'toe':null;
        const at=world(k==='heel'?heel:toe.clone()),old=was[s];
        if (k && old?.k===k) old.sum+=Math.hypot(at.x-old.x,at.z-old.z),old.x=at.x,old.z=at.z,old.n++;
        else {if (old?.n>2) sums.push(old.sum);was[s]=k?{k,x:at.x,z:at.z,sum:0,n:0}:null;}
      }
    }
    slid[name]=[sums.reduce((a,b)=>a+b,0)/sums.length*100,Math.max(...sums)*100,sums.length];
  }
  t.diagnostic('cm a step, mean and worst: '+Object.entries(slid).map(([k,[m,w,n]])=>`${k} ${m.toFixed(1)} ${w.toFixed(1)} (${n})`).join(', '));
  for (const [k,[m]] of Object.entries(slid)) assert.ok(m<(k==='about'?3:1.2),`${k} ${m}`);
});

test('stance remains planted up a curb, diagonally on a slope, turning and standing',t=>{
  for (const fps of [24,60]) {
    const feet=createFeet(),p=new Poser(skeleton()),dt=1/fps;
    let x=0,z=0,y=0,yaw=.65,phase=0,max=0,low=0,held=0,steps=0;
    const ground=(x,z)=>.065*x-.04*z+(z>=1.35?.165:0);
    const world=v=>v.set(x+v.x*Math.cos(yaw)+v.z*Math.sin(yaw),v.y+y,z-v.x*Math.sin(yaw)+v.z*Math.cos(yaw));
    const model=v=>v.set((v.x-x)*Math.cos(yaw)-(v.z-z)*Math.sin(yaw),v.y-y,(v.x-x)*Math.sin(yaw)+(v.z-z)*Math.cos(yaw));
    for (let i=0;i<fps*9;i++) {
      const time=i*dt,speed=time<6?.88:0;
      if (time>3 && time<4.5) yaw-=dt*.75;
      x+=Math.sin(yaw)*speed*dt;z+=Math.cos(yaw)*speed*dt;
      y+=(ground(x,z)-y)*(1-Math.exp(-18*dt));
      phase+=cadenceOf(speed)*dt;
      p.locomotion({speed,phase,sway:time});
      const before=['L','R'].map(s=>p.wq[p.index.get('foot'+s)].clone());
      feet.update(p,{phase,speed,dt,world,model,ground,still:!speed});
      for (const s of 'LR') {
        const {lock,w,heel:onHeel}=feet.legs[s],f=p.index.get('foot'+s);
        assert.ok(p.wq[f].angleTo(before[s==='L'?0:1])<Math.atan(Math.abs(feet.legs[s].tilt))+.005,'the foot is only turned to lie on the slope');
        if (w<.999 || !lock) continue;
        const a=world(p.wp[f].clone()),b=world(bearing(p,s,onHeel));
        held++;
        if (z<1.35 && a.z>1.35 || z>=1.35 && a.z<1.35) steps++;
        max=Math.max(max,Math.hypot(b.x-lock.x,b.z-lock.z));
        const heel=world(bearing(p,s,true));
        low=Math.min(low,heel.y-ground(heel.x,heel.z));
      }
    }
    t.diagnostic(`${fps} fps, ${held} planted samples, ${steps} straddling curb, maximum drift ${(max*1000).toFixed(3)} mm, heel at lowest ${(low*1000).toFixed(3)} mm`);
    assert.ok(steps>0 && held>fps*7 && max<.003 && low>-.008);
  }
});

test('on stairs a foot is put whole on a tread, swings clear of the edges, and the trunk stays upright',t=>{
  const RISE=.175,RUN=.29,n=(z,most)=>z<2?0:Math.min(most,Math.floor((z-2)/RUN)+1),dt=1/60,said=[];
  const lands={up:z=>n(z,14)*RISE,down:z=>-n(z,14)*RISE,kerb:z=>z>2.2?.15:0,stoop:z=>n(z,3)*RISE};
  for (const [land,G] of Object.entries(lands)) for (const walk of [true,false]) {
    const w=createWalker({groundAt:(x,z)=>({y:G(z),nx:0,ny:1,nz:0,surface:'path'}),colliders:()=>[]}),p=new Poser(skeleton()),feet=createFeet(),st=w.state;let speed=0,on=0,in_=0,far=0,trunk=0,bent=180,high=0,jolt=0,was=[];
    w.place(0,0);
    const world=v=>v.set(v.x+st.x,v.y+st.y,v.z+st.z),model=v=>v.set(v.x-st.x,v.y-st.y,v.z-st.z);
    for (let i=0;i<(walk?420:180);i++) {
      w.update(dt,{moveY:1,walk},0,[]);speed+=(st.speed-speed)*(1-Math.exp(-12*dt));
      p.locomotion({speed,phase:st.phase,short:st.short,grade:feet.line.grade,rise:feet.rise(st.y)});
      feet.update(p,{phase:st.phase,duty:p.duty,speed,dt,world,model,ground:(x,z,y)=>w.standAt(x,z,y),still:speed<.08});st.fit=feet.line.fit;
      if (st.z<1.4 || st.z>5.8) {was=[];continue;}
      const hip=world(p.wp[0].clone()).y,chest=new Vector3(0,1,0).applyQuaternion(p.wq[p.index.get('chest')]);
      trunk=Math.max(trunk,Math.abs(Math.atan2(chest.z,chest.y)));was.push(hip);
      if (was.length>2) jolt=Math.max(jolt,Math.abs(was.at(-1)-2*was.at(-2)+was.at(-3))*3600);
      for (const s of 'LR') {
        const at=k=>world(p.wp[p.index.get(k+s)].clone()),heel=world(bearing(p,s,true)),toe=at('toe'),knee=at('shin'),hipS=at('thigh'),ankle=at('foot');
        on++;
        // Within half a centimetre of an edge is on it.
        const dig=v=>Math.min(G(v.z-.006),G(v.z+.006))-v.y;
        if (dig(heel)>.02 || Math.min(G(toe.z-.006),G(toe.z+.006))-(toe.y-p.at[p.index.get('toe'+s)].y)>.02) in_++;
        far=Math.max(far,hipS.distanceTo(ankle)/p.legs.leg);high=Math.max(high,Math.atan2(knee.z-hipS.z,hipS.y-knee.y));
      }
    }
    said.push(`${land} ${walk?'walk':'jog'} in a step ${in_} of ${on}, trunk ${(trunk*57.3).toFixed(0)}, thigh up ${(high*57.3).toFixed(0)}, hips ${jolt.toFixed(0)} m/s2`);
    assert.ok(in_<on*(walk?.02:.05),said.at(-1));assert.ok(jolt<(walk?170:320),said.at(-1));assert.ok(trunk<.21,said.at(-1));assert.ok(st.z>5.8,land+' was climbed');
    if (land==='up') assert.ok(high>.95,said.at(-1));
  }
  t.diagnostic(said.join('; '));
});

test('sideways with the eyes on the aim the feet do not cross',()=>{
  for (const way of [1,-1]) {
    const p=new Poser(skeleton());let least=9,most=-9;
    for (let i=0;i<60;i++) {p.locomotion({speed:1.22,phase:i/60,short:.54,dir:way*Math.PI/2});const d=(p.wp[p.index.get('footL')].x-p.wp[p.index.get('footR')].x);least=Math.min(least,d);most=Math.max(most,d);}
    assert.ok(least>.03 && most<1,`${least} ${most}`);
  }
});

test('a standing quarter turn steps one foot at a time without snapping to a new lock',()=>{
  const p=new Poser(skeleton()),feet=createFeet(),prior={};
  let steps=0;
  for (let i=0;i<100;i++) {
    const yaw=Math.min(1,i/60)*Math.PI/2;
    const rotate=a=>v=>v.set(v.x*Math.cos(a)+v.z*Math.sin(a),v.y,v.z*Math.cos(a)-v.x*Math.sin(a));
    const world=rotate(yaw);
    p.locomotion({speed:0,sway:i/60});
    feet.update(p,{phase:0,speed:0,dt:1/60,world,model:rotate(-yaw),ground:()=>0,still:true});
    assert.ok(feet.legs.L.w===1 || feet.legs.R.w===1);
    for (const side of 'LR') {
      const a=world(p.wp[p.index.get('foot'+side)].clone());
      if (prior[side]) assert.ok(a.distanceTo(prior[side])<.045);
      if (feet.legs[side].w<1) steps++;
      prior[side]=a;
    }
  }
  assert.ok(steps>10);
});

test('the crowd skeletons have distinct measured strides in both gaits',()=>{
  const models=PEOPLE.map(name=>new Poser(skeleton(name)));
  for (const speed of [1.35,5]) {
    const lengths=models.map(poser=>measureStride(poser,speed));
    assert.ok(lengths.every(n=>n>1 && n<4));
    assert.ok(Math.max(...lengths)>1.1*Math.min(...lengths));
  }
});
const P=new Poser(skeleton()),at=name=>P.wp[P.index.get(name)].clone();
const angle=(a,b,c)=>{const u=a.clone().sub(b).normalize(),v=c.clone().sub(b).normalize();return Math.acos(Math.max(-1,Math.min(1,u.dot(v))))*180/Math.PI;};

test('front crawl: each hand pulls under the body and recovers over the water, the face turns to breathe',()=>{
  const low={L:Infinity,R:Infinity},high={L:-Infinity,R:-Infinity};let turn=0;
  for (let k=0;k<32;k++) {
    P.swim({prone:1,phase:k/32,speed:1.4,time:k/32});
    const hips=at('hips').y;
    for (const s of 'LR') {const h=at('hand'+s).y-hips;low[s]=Math.min(low[s],h);high[s]=Math.max(high[s],h);}
    const head=P.wq[P.index.get('head')],face=new Vector3(0,0,1).applyQuaternion(head);
    turn=Math.max(turn,Math.abs(face.x));
    for (const q of P.q) assert.ok(Number.isFinite(q.x+q.y+q.z+q.w));
  }
  for (const s of 'LR') {assert.ok(low[s]<-.35,`${s} hand pulls under (${low[s].toFixed(2)})`);assert.ok(high[s]>.12,`${s} hand recovers above (${high[s].toFixed(2)})`);}
  assert.ok(turn>.6,'the face turns to the side to breathe');
});

test('treading water: upright, head well above the hips, hands sculling about chest height',()=>{
  for (let k=0;k<8;k++) {
    P.swim({prone:0,time:k*.4});
    const hips=at('hips'),head=at('head'),chest=at('chest');
    assert.ok(head.y-hips.y>.5,'upright');
    for (const s of 'LR') {const h=at('hand'+s);assert.ok(Math.abs(h.y-chest.y)<.35,'hands near chest height');assert.ok(Math.abs(h.x)>.15,'hands out to the side');}
  }
});

test('under water: the glide is streamlined, hands ahead of the head and feet together',()=>{
  P.swim({prone:1,sub:true,phase:.75,speed:1.5,time:0});
  const head=at('head'),hips=at('hips');
  for (const s of 'LR') assert.ok(at('hand'+s).distanceTo(hips)>head.distanceTo(hips)+.25,'hands reach past the head');
  assert.ok(at('handL').distanceTo(at('handR'))<.3,'hands together');
  assert.ok(at('footL').distanceTo(at('footR'))<.35,'feet together');
});

test('running arms: elbows bent near a right angle, swung against the legs, hands off the midline',()=>{
  let corr=0;
  for (let k=0;k<16;k++) {
    P.locomotion({speed:4.1,phase:k/16});
    for (const s of 'LR') {
      const sh=at('upperarm'+s),el=at('forearm'+s),wr=at('hand'+s),bend=180-angle(sh,el,wr);
      assert.ok(bend>50 && bend<122,`${s} elbow ${bend.toFixed(0)} deg`);
      assert.ok(Math.sign(wr.x)===(s==='L'?1:-1) || Math.abs(wr.x)<.04,'hand stays on its own side');
    }
    corr+=(at('handL').z-at('hips').z)*(at('footL').z-at('hips').z);
  }
  assert.ok(corr<0,'the left arm swings forward as the left leg goes back');
});
