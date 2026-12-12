import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Vector3} from 'three';
import {Poser} from './pose.js';
import {measureStride,PEOPLE} from './crowd.js';

// The player's skeleton straight from people.glb (bones carry translations only).
function skeleton(model='player') {
  const b=readFileSync(new URL('../../../public/assets/game/people.glb',import.meta.url)),j=JSON.parse(b.slice(20,20+b.readUInt32LE(12)).toString()),n=j.nodes,out=[];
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

test('the five crowd skeletons have distinct measured strides in both gaits',()=>{
  const models=PEOPLE.map(name=>new Poser(skeleton(name)));
  for (const speed of [1.35,5]) {
    const lengths=models.map(poser=>measureStride(poser,speed));
    assert.ok(lengths.every(n=>n>1 && n<3));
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
      assert.ok(bend>50 && bend<115,`${s} elbow ${bend.toFixed(0)} deg`);
      assert.ok(Math.sign(wr.x)===(s==='L'?1:-1) || Math.abs(wr.x)<.04,'hand stays on its own side');
    }
    corr+=(at('handL').z-at('hips').z)*(at('footL').z-at('hips').z);
  }
  assert.ok(corr<0,'the left arm swings forward as the left leg goes back');
});
