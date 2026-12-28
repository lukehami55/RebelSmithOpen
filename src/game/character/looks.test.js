import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Scene,Vector3} from 'three';
import {rng} from '../../core/rng.js';
import {createPeople} from '../people.js';
import {infectedStride} from '../zombies/terrain.js';
import {CLIPS,measureStride} from './motion.js';
import {GAITS,gaitFor} from './gait.js';
import {Poser} from './pose.js';
import {FALLS,RISES,landing,tumble} from './tumble.js';
import {BODIES,CHILDREN,PEOPLE,dressFor,looksLike,onto,shown,someone} from './wardrobe.js';

const file=readFileSync(new URL('../../../public/assets/game/people-2.glb',import.meta.url)),json=JSON.parse(file.subarray(20,20+file.readUInt32LE(12)).toString()),nodes=json.nodes;
function skeleton(model) {
  const out=[],visit=(i,parent,at)=>{
    const x=nodes[i],t=x.translation ?? [0,0,0],p=at.map((v,k)=>v+t[k]);
    if (!x.name.startsWith(model+':')) return;
    const name=x.name.slice(model.length+1);
    out.push({name,parent,at:p});
    for (const c of x.children ?? []) visit(c,name,p);
  };
  for (const c of nodes.find(x=>x.name===model).children) visit(c,null,[0,0,0]);
  return out;
}
const TOPS=/^(tee|wtee|polo|shirt|longsleeve|sweater|wsweater|hoodie|blouse|suit|dress|sundress)$/,LEGS=/^(jeans|trousers|slimjeans|leggings|shorts|wshorts|skirt|suit|dress|sundress)$/,SHOES=/^(runners|sneakers|boots|wboots|oxfords|flats)$/;

test('everybody is dressed from what is made for them, and for the weather',()=>{
  const R=rng(5);
  for (const type of Object.keys(BODIES)) {
    const groups=nodes.find(n=>n.name===type).extras.groups,names=new Set(groups.map(g=>g[0]));
    for (let i=0;i<600;i++) {
      const temp=-12+R()*46,jog=!BODIES[type].child && R()<.1,d=dressFor(type,{temp,jog,setting:i%4,hour:R()*24,weekend:R()<.3,wet:R()<.3?1:0,R});
      for (const list of [d.wear,onto(type,dressFor(PEOPLE[i%12],{temp,R}).wear)]) {
        assert.ok(list.some(g=>TOPS.test(g)) && list.some(g=>LEGS.test(g)) && list.some(g=>SHOES.test(g)),`${type}: ${list}`);
        for (const g of list) assert.ok(names.has(g),`${type} has no ${g}`);
      }
      assert.ok(shown(groups,d.wear)>0);
      const coat=d.wear.some(g=>/^(puffer|coat|jacket)$/.test(g));
      if (temp<10 && !jog) assert.ok(coat || !d.wear.some(g=>/^(tee|wtee|polo|sundress)$/.test(g)),`${temp.toFixed(1)} C: ${d.wear}`);
      if (temp<10 && !jog) assert.ok(!d.wear.some(g=>/^(shorts|wshorts|skirt|sundress|dress)$/.test(g)),`${temp.toFixed(1)} C: ${d.wear}`);
      if (temp>27) assert.ok(!coat && !d.wear.includes('beanie'),`${temp.toFixed(1)} C: ${d.wear}`);
    }
  }
});

test('bodies come in their shares, the old and the heavy among them, and no child by itself',()=>{
  const R=rng(8),n={};
  for (let i=0;i<20000;i++) {const k=someone(R);n[k]=(n[k] ?? 0)+1;}
  const share=PEOPLE.reduce((a,k)=>a+BODIES[k].share,0);
  for (const k of PEOPLE) assert.ok(Math.abs(n[k]/20000-BODIES[k].share/share)<.02,k);
  assert.ok(CHILDREN.every(k=>!n[k]));
});

test('each gait plants its feet: steps a minute as people take them, and next to no slide',()=>{
  const heel=new Vector3(),ball=new Vector3(),tip=new Vector3();
  for (const name of Object.keys(BODIES)) {
    const p=new Poser(skeleton(name));
    for (const [k,g] of Object.entries(GAITS)) {
      const gait=gaitFor(p,g),N=64,seen=[];
      for (let i=0;i<=N;i++) {
        // The left foot down from 0 to duty: whichever of heel, ball and toes bears must go back at the speed of the ground.
        gait.pose(i/N*g.duty*.98+.004);
        const f=p.index.get('footL'),t=p.index.get('toeL');
        heel.set(0,-p.at[f].y,-.05*(gait.stride/g.stride)).applyQuaternion(p.wq[f]).add(p.wp[f]);
        ball.set(0,-p.at[t].y,0).applyQuaternion(p.wq[t]).add(p.wp[t]);
        // Last it rolls over the tips of the toes, and the ball rises from the ground.
        tip.set(0,-p.at[t].y,.075*(gait.stride/g.stride)).applyQuaternion(p.wq[t]).add(p.wp[t]);
        seen.push(heel.y<ball.y-1e-4?[0,heel.z,heel.y]:tip.y<ball.y-1e-4 && ball.y>.004?[2,tip.z,tip.y]:[1,ball.z,ball.y]);
      }
      let slide=0,ground=0;
      for (let i=0;i<N;i++) if (seen[i][0]===seen[i+1][0]) {const step=gait.stride*g.duty*.98/N;slide+=Math.abs(seen[i][1]-seen[i+1][1]-step);ground+=step;}
      assert.ok(slide/ground<.03,`${name} ${k} slides ${(slide/ground*100).toFixed(1)}%`);
      assert.ok(seen.every(s=>Math.abs(s[2])<.01),`${name} ${k} is on the ground ${Math.max(...seen.map(s=>Math.abs(s[2])))}`);
    }
  }
  for (const k of Object.keys(GAITS)) assert.ok(CLIPS[k],`${k} is baked`);
  const steps=k=>GAITS[k].speed/GAITS[k].stride*120;
  assert.ok(steps('walk')>=108 && steps('walk')<=120 && steps('run')>165 && steps('run')<190);
});

test('a fall ends on the ground whichever way they were pushed, and the way up ends on both feet where it says',()=>{
  const p=new Poser(skeleton('man4'));
  const at=n=>p.wp[p.index.get(n)];
  for (const [k,keys] of Object.entries(FALLS)) {
    tumble(p,keys,0);assert.ok(at('head').y>1.3,k);
    tumble(p,keys,1);assert.ok(at('head').y<.35 && at('hips').y<.35,`${k} ${at('head').y} ${at('hips').y}`);
    for (let i=0;i<=20;i++) {tumble(p,keys,i/20);for (const b of ['head','handL','handR','hips','shinL','shinR']) assert.ok(at(b).y>-.03,`${k} ${i}: ${b} ${at(b).y}`);}
  }
  for (const [k,keys] of Object.entries(RISES)) {
    tumble(p,keys,1);const to=landing(k),h=at('hips');
    assert.ok(at('head').y>1.35,k);assert.ok(Math.hypot(h.x-to.x,h.z-to.z)<.12,`${k} ${h.x-to.x} ${h.z-to.z}`);
  }
});

test('the infected keep their own measured steps on every body',()=>{
  PEOPLE.forEach((name,id)=>{
    const p=new Poser(skeleton(name));
    for (const [speed,clip] of [[2,1.2],[4,4]]) assert.ok(Math.abs(infectedStride({id,speed})/measureStride(p,clip)-1)<.02,`${name} ${speed}: ${measureStride(p,clip).toFixed(3)}`);
  });
});

const flat={y:0,nx:0,ny:1,nz:0,surface:'sidewalk'};
function street(n=1) {
  const walks=[];for (let i=0;i<n;i++) walks.push({points:[[-150,0,i*9],[150,0,i*9]]});
  const index={nearby:()=>[],list:[{}],nearest:()=>({lane:{density:9e9,lanes:4,speed:12},dx:0,dz:1})};
  return createPeople({world:{network:{walks},colliders:()=>[],groundAt:()=>flat},scene:new Scene(),camera:{position:{x:0,y:2,z:0}},assets:{load:async()=>null},traffic:{index,cars:[],visible:()=>false},events:{emit() {}},density:1.2});
}

test('on the street: no twins near one another, children with somebody, company keeping together',()=>{
  const crowd=street(8);
  for (let i=0;i<600;i++) crowd.update(1/30,{vehicles:[]});
  const all=crowd.people;
  assert.ok(all.length>25,`${all.length} people`);
  for (const p of all) {
    if (BODIES[p.type].child) assert.ok(p.with,'a child has somebody with them');
    if (p.lead) assert.ok(Math.hypot(p.x-p.lead.x,p.z-p.lead.z)<2.4,`${Math.hypot(p.x-p.lead.x,p.z-p.lead.z)}`);
  }
  assert.equal(new Set(all.map(p=>looksLike(p.dress))).size,all.length);
  assert.ok(all.some(p=>p.lead),'some walk in company');
  assert.ok(new Set(all.map(p=>p.gait)).size>=3);
  crowd.dispose();
});

test('knocked down they fall with the push, lie, get up and stand where they rose, without a jump',()=>{
  for (const [vx,vz,clip] of [[0,3,'fallF'],[0,-3,'fallB'],[3,0,'fallL'],[-3,0,'fallR']]) {
    const crowd=street(1);
    const p=crowd.eject(0,0,0,0,0,-5);Object.assign(p,{state:'walk',yaw:0,type:'man4',id:1});
    crowd.knock(p,vx,vz,1);
    assert.equal(p.clip,clip);
    let rose=false;
    for (let i=0;i<300 && p.down;i++) {crowd.update(1/30,{vehicles:[]});if (p.rising) rose=true;}
    assert.ok(rose && !p.down && p.state==='flee');
    // and off they go, some of them limping
    for (let i=0;i<150;i++) {crowd.update(1/30,{vehicles:[]});assert.ok(p.anim.every(Number.isFinite));}
    crowd.dispose();
  }
});
test('turned on the spot the feet step round, and both are down again when the turn is over',()=>{
  const crowd=street(1),p=crowd.eject(0,0,0,0,0,-5),seen=[];
  Object.assign(p,{state:'pump',face:2.6,yaw:0,speed:0,startle:1,gaitSpeed:0,pump:1});
  for (let i=0;i<150;i++) {crowd.update(1/30,{vehicles:[]});seen.push([p.clip,p.clipPhase,p.yaw]);}
  assert.ok(seen.filter(s=>s[0]==='turn').length>12);
  assert.ok(Math.abs(p.yaw-2.6)<.05 && p.clip!=='turn');
  // No more than a foot's length of turn while both feet are on the ground.
  const steps=seen.filter((s,i)=>s[0]==='turn' && Math.floor(s[1]*2)!==Math.floor((seen[i-1]?.[1] ?? 0)*2)).length;
  assert.ok(steps>=2,`${steps} steps`);
  crowd.dispose();
});
test('motion baked by a worker is the same as motion baked in the page, and a mode’s own clips make rows of their own',async()=>{
  const {bake,bakeOwn,EXTRA}=await import('./motion.js'),bones=skeleton('man4');
  const heard=[],was={onmessage:globalThis.onmessage,postMessage:globalThis.postMessage};
  globalThis.onmessage=null;globalThis.postMessage=m=>heard.push(m);
  try {await import('./motion-worker.js');globalThis.onmessage({data:{name:'one',bones:structuredClone(bones)}});} finally {Object.assign(globalThis,was);}
  const here=bake(bones);
  assert.equal(here.data.length,EXTRA*bones.length*12);
  assert.deepEqual(heard[0].strides,here.strides);
  assert.ok(here.data.every((v,i)=>v===heard[0].data[i]));
  assert.equal(bakeOwn(bones,[{frames:3,pose:p=>{p.reset();p.solve();}}]).length,3*bones.length*12);
});
