import test from 'node:test';
import assert from 'node:assert/strict';
import {stepShop,innerWalls} from './shop-steps.js';
import {area,edgeDistance,inside} from './poly.js';
import {generateBuildings} from './index.js';
import {planBuildings} from './plan.js';
import {decksOf} from '../rooftop/decks.js';
import {hydrate} from './plan.js';
import {regionAt} from '../../core/region.js';

const frame={cx:0,cz:0,angle:0,local:(x,z)=>[x,z],world:(u,v)=>[u,v]};
const roof=height=>{const cols=20,rows=14,step=1.5,y=new Float32Array(cols*rows);for (let j=0;j<rows;j++) for (let i=0;i<cols;i++) y[j*cols+i]=height((i+.5)*step,(j+.5)*step);return {x0:0,z0:0,step,cols,rows,y};};
const shop=(height,o={})=>{
  const ring=[[0,0],[30,0],[30,21],[0,21]];
  return {b:{outer:ring,holes:[],area:630,box:[0,0,30,21]},reg:{ring,local:ring,box:[0,0,30,21],frame},f:{levels:0},obs:{good:true,flat:true,ground:100,tree:0,cells:null,low:roof(height)},face:{contacts:{0:[[2,28]]}},...o};
};

test('a shop with a low wing gets a corner where the wing meets it, and every wall knows its part',()=>{
  const r=shop(x=>x<12?104.2:108.4),A=Math.abs(area(r.reg.ring));
  stepShop(r);
  assert.equal(r.steps.parts.length,2);
  assert.equal(r.reg.ring.length,6);
  assert.equal(r.reg.ring.length,r.reg.local.length);
  assert.ok(Math.abs(Math.abs(area(r.reg.ring))-A)<.01,'the outline is as it was');
  const [wide,low]=r.steps.parts[0].h>r.steps.parts[1].h?[0,1]:[1,0];
  assert.ok(Math.abs(r.steps.parts[low].h-4.2)<.2 && Math.abs(r.steps.parts[wide].h-8.4)<.2);
  assert.deepEqual([r.steps.parts[low].storeys,r.steps.parts[wide].storeys],[1,2]);
  r.reg.ring.forEach((a,i)=>{const b=r.reg.ring[(i+1)%6],x=(a[0]+b[0])/2;assert.equal(r.steps.of[i],x<12?low:wide);});
  // The neighbour stood along 26 m of the first wall and still does, now along two.
  const spans=Object.values(r.face.contacts).flat();
  assert.ok(Math.abs(spans.reduce((t,[a,b])=>t+b-a,0)-26)<.1);
});
test('only the taller part shows a wall over the roof beside it, facing that roof',()=>{
  const r=shop(x=>x<12?104.2:108.4);
  stepShop(r);
  const walls=innerWalls(r.steps,r.reg.ring);
  assert.equal(walls.length,1);
  assert.ok(walls[0].e.nx<-.99 && Math.abs(walls[0].e.len-21)<.2);
  assert.ok(r.steps.parts[walls[0].part].h>r.steps.parts[walls[0].low].h);
});
test('a wall a hand beside the cut, or a little askew, leaves the taller part no spike along the lower one',()=>{
  for (const ring of [[[12,0],[30,0],[30,21],[0,21],[0,10.3],[12,10.6]],[[12,0],[29,0],[29,10.52],[30,10.52],[30,21],[0,21],[0,10.48],[12,10.48]],[[12,0],[30,0],[30,21],[0,21],[0,9.6],[12,9.6]]]) {
    const r=shop((x,z)=>z<10.5?109:104.5),A=Math.abs(area(ring));
    r.reg={ring,local:ring,box:[0,0,30,21],frame};r.b={outer:ring,holes:[],area:A,box:[0,0,30,21]};
    for (let i=0;i<r.obs.low.y.length;i++) if (!inside((i%20+.5)*1.5,(Math.floor(i/20)+.5)*1.5,ring)) r.obs.low.y[i]=NaN;
    stepShop(r);
    assert.equal(r.steps.parts.length,2);
    const tall=r.steps.parts.reduce((p,q)=>p.h>q.h?p:q);
    assert.ok(Math.min(...tall.ring.map(p=>p[0]))>11.8,JSON.stringify(tall.ring));
    assert.ok(Math.abs(r.steps.parts.reduce((t,p)=>t+Math.abs(area(p.ring)),0)-A)<1,'the parts still fill the outline');
    assert.ok(innerWalls(r.steps,r.reg.ring).every(w=>w.e.len<18.5));
  }
});
test('a strip narrower than a bay goes to the part beside it, and the parts still fill the outline',()=>{
  // From the low side a wing 3 m wide runs along the high side, with a gap between: beyond the cut it hangs on nothing but the low side.
  const ring=[[0,0],[30,0],[30,18],[12,18],[12,21],[30,21],[30,24],[0,24]],r=shop(()=>0),A=Math.abs(area(ring));
  r.reg={ring,local:ring,box:[0,0,30,24],frame};r.b={outer:ring,holes:[],area:A,box:[0,0,30,24]};
  const cols=20,rows=16,y=new Float32Array(cols*rows);
  for (let j=0;j<rows;j++) for (let i=0;i<cols;i++) y[j*cols+i]=(i+.5)*1.5<12?104.2:108.4;
  r.obs.low={x0:0,z0:0,step:1.5,cols,rows,y};
  stepShop(r);
  assert.equal(r.steps.parts.length,2);
  assert.ok(Math.abs(r.steps.parts.reduce((t,p)=>t+Math.abs(area(p.ring)),0)-A)<4);
  assert.ok(r.steps.parts.some(p=>p.h<5 && inside(25,22.5,p.ring)),'the wing is low with the side it hangs on');
});
test('less than a storey, a hut on the roof, a court and a roof not seen well leave a shop as it is',()=>{
  const same=r=>{const {ring}=r.reg;stepShop(r);assert.equal(r.steps,undefined);assert.equal(r.reg.ring,ring);};
  same(shop(x=>x<12?104.2:106.4));
  same(shop((x,z)=>x>12 && x<18 && z>9 && z<14?108:104.2));
  same(shop((x,z)=>x<8?116:112));
  same(shop((x,z)=>x<10?Math.floor(x/1.5)%3 || Math.floor(z/1.5)%2?NaN:108.4:104.2));
  same(shop(x=>x<12?104.2:108.4,{b:{outer:[],holes:[[[1,1],[4,1],[4,4]]],area:630,box:[0,0,30,21]}}));
  const dim=shop(x=>x<12?104.2:108.4);dim.obs.good=false;same(dim);
});

const none=Object.fromEntries(['paths','rails','water','streams','woods','land','zones','parking','pitches','pools','playgrounds','farmland','wetland','sand','golf','crossings','stops','signals','treeRows','landmarks','trees'].map(k=>[k,[]]));
const road=(id,cls,a,b)=>({id,cls,service:'',points:[a,b],box:[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0],b[0]),Math.max(a[1],b[1])],bridge:false,level:0});
/** Attached shops along z=0; the last one, id, 24 m wide on the corner, with the survey's heights over it. */
function street(id,height,deep=20) {
  const box=(id,x,w,d,o={})=>({id,outer:[[x,-d],[x+w,-d],[x+w,0],[x,0]],holes:[],box:[x,-d,x+w,0],area:w*d,part:false,height:8.4,minHeight:0,levels:0,kind:'retail',name:'',...o});
  const buildings=[box('a',-51,9,22),box('b',-42,9,24),box('c',-33,9,22),box(id,-24,24,deep,{height:0})],built=(x,z)=>buildings.some(b=>x>b.box[0] && x<b.box[2] && z>b.box[1] && z<b.box[3]);
  const cols=16,rows=Math.ceil(deep/1.5),y=new Float32Array(cols*rows);
  for (let j=0;j<rows;j++) for (let i=0;i<cols;i++) y[j*cols+i]=100+height(-24+(i+.5)*1.5,-deep+(j+.5)*1.5);
  const top=Math.max(...y)-100,lidar={year:2020,roofs:{[id]:{points:900,confidence:.9,fitted:1,treeCover:0,ground:100,eave:top,ridge:top,p95:top,shape:'flat',flat:true,axis:null,pitch:0,planes:[],cells:null,low:{x0:-24,z0:-deep,step:1.5,cols,rows,y}}}};
  return {key:'0,0',tx:0,tz:0,bounds:[-128,-128,128,128],padded:[-192,-192,192,192],origin:{},seed:1,region:regionAt(41,-88),surfaceAt:(x,z)=>built(x,z)?'building':x>0 && z<0?'sidewalk':'sidewalk',imagery:null,lidar,rawHeight:()=>100,height:()=>100,
    vectors:{...none,buildings,nearBuildings:buildings,addresses:[],roads:[road('r','secondary',[-160,9],[160,9]),road('s','tertiary',[9,-160],[9,160])],places:['a','b','c'].map((k,i)=>({id:k,name:`Shop ${k}`,brand:'',category:'clothing_store',kinds:['clothing_store'],confidence:.95,x:-46+i*9,z:-3}))}};
}
test('windows, doors and cornice of each part follow its own height, and none is walled up in the taller part',()=>{
  let split=0;
  for (let i=0;i<18;i++) {
    const id=`step-${i*41}`,at=[-15,-12,-9][i%3],up=i%2,behind=i%5===4,t=street(id,behind?(x,z)=>z>-10?9.2:4.4:x=>(x<at)===Boolean(up)?9.2:4.4),p=planBuildings(t).byId.get(id);
    assert.equal(p.kind,'mainstreet');
    if (!p.steps) continue;
    split++;
    assert.equal(p.steps.parts.length,2);
    const g=generateBuildings(t),ring=p.reg.ring,part=(x,z)=>p.steps.parts.find(q=>inside(x,z,q.ring));
    assert.deepEqual(g.meta.errors,[]);
    let high=0,seen=0;
    for (const m of g.meshes) if (m.material==='bldgOpening') for (let k=0;k+11<m.position.length;k+=12) {
      const v=[0,1,2,3].map(n=>[...m.position.subarray(k+n*3,k+n*3+3)]),x=v.reduce((s,q)=>s+q[0],0)/4,z=v.reduce((s,q)=>s+q[2],0)/4,y0=Math.min(...v.map(q=>q[1])),y1=Math.max(...v.map(q=>q[1]));
      if (x<-23.9 || edgeDistance(x,z,ring)>1.2 && !inside(x,z,ring)) continue;
      seen++;
      // Just inside the wall the opening is in: the part whose wall it is.
      const near=p.steps.parts.map(q=>[edgeDistance(x,z,q.ring),q]).sort((a,b)=>a[0]-b[0]),own=part(x,z) ?? near[0][1],tall=near.filter(q=>q[0]<1.6).some(q=>q[1].h>6);
      assert.ok(y1<100+own.h+1.2 || tall,`${id}: an opening over the roof of its part`);
      assert.ok(edgeDistance(x,z,ring)<1.2,`${id}: an opening within the building`);
      if (y0>105) high++;
    }
    assert.ok(seen>2 && high>0,`${id}: ${seen} openings, ${high} upstairs`);
    const e=[p.door.x,p.door.z];
    assert.ok(edgeDistance(...e,ring)<.6,`${id}: the door is not on the street`);
    const decks=decksOf({...hydrate(p),b:p.b},t);
    assert.equal(decks.length,2);
    assert.ok(Math.abs(decks[0].y-decks[1].y)>4);
    assert.deepEqual(new Set(g.colliders.filter(c=>c.id===`b:${id}` && c.type==='prism' && c.y1>103).map(c=>Math.round(c.y1))).size,2);
  }
  assert.ok(split>12,`${split}`);
});
