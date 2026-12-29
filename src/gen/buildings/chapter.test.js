import test from 'node:test';
import assert from 'node:assert/strict';
import {chapterDoor,chapterLook,greekLetters,isLetter} from './chapter.js';
import {campusStoreys,campusUse,chapters} from './campus.js';
import {campusLook,campusRows,campusWall} from './campus-kit.js';
import {Sink} from './mesh.js';
import {regionAt} from '../../core/region.js';

const plan=(seed,o={})=>({f:{seed,area:420,len:26,wid:15,fix:[seed*31,7],region:regionAt(o.lat ?? 42,o.lon ?? -93.6)},b:{},seed:seed&255,obs:o.pitched?{good:true,flat:false}:{good:true,flat:true}});
const look=(seed,o)=>campusLook(plan(seed,o),{use:'hall',age:'old',on:true,greek:true,letters:['sigma','nu'],n:3,h:8});

test('the letters of a house are drawn as strokes, in order, inside the width they have',()=>{
  assert.deepEqual('alpha kappa lambda fraternity'.split(' ').filter(isLetter),['alpha','kappa','lambda']);
  for (const l of ['alpha','beta','gamma','delta','epsilon','zeta','eta','theta','iota','kappa','lambda','mu','nu','xi','omicron','pi','rho','sigma','tau','upsilon','phi','chi','psi','omega']) {
    const s=new Sink();
    assert.ok(greekLetters(s,(a,b,c=0)=>[a,b,c],0,2,.7,[l,l,l],[1,1,1],1.6,.1)>.2);
    const m=s.output().meshes.flatMap(q=>[...q.position]),x=m.filter((_,i)=>i%3===0),y=m.filter((_,i)=>i%3===1);
    assert.ok(Math.max(...x)<.86 && Math.min(...x)>-.86 && Math.min(...y)>1.9 && Math.max(...y)<2.8,l);
  }
});

test('a chapter house is told by its letters, on the map or in a directory beside it, and keeps the floors it is mapped with',()=>{
  assert.deepEqual(campusUse({area:400,zone:{}},{name:'Alpha Kappa Lambda',kind:''}).letters,['alpha','kappa','lambda']);
  assert.ok(campusUse({area:400,zone:{}},{name:'Delta Chi Fraternity - Kansas Chapter',kind:'house'})?.greek);
  assert.ok(!campusUse({area:400,zone:{}},{name:'Beta Theta Tire Repair',kind:'house'})?.greek);
  assert.equal(campusStoreys('hall','old',7.9,3,0,2.3).n,3);assert.equal(campusStoreys('hall','old',7.9,3).n,2);
  const r=(x,area,name='')=>({f:{x,z:0,area},b:{name,kind:'house'}}),off=(q,x)=>Math.max(0,Math.abs(x-q.f.x)-9),big=r(0,420),near=r(24,90),named=r(-22,500,'Rectory');
  const got=chapters([big,near,named],[{name:'Sigma Nu',confidence:.9,x:15,z:0},{name:'Pi Beta Phi',confidence:.3,x:0,z:0},{name:'Theta Xi',confidence:.9,x:80,z:0}],off);
  assert.deepEqual([...got],[[big,'Sigma Nu']]);
});

test('the houses differ by roof and region: thin posts under a flat roof, a temple or a small porch under a steep one, galleries in the south',()=>{
  const count=(o)=>{const n={};for (let i=0;i<300;i++) {const c=look(i*7919,o).chapter;n[c.porch]=(n[c.porch] ?? 0)+1;}return n;};
  const flat=count({}),steep=count({pitched:true}),south=count({pitched:true,lat:33.9,lon:-83.4});
  assert.ok(flat.posts>120 && !steep.posts && steep.temple>120 && steep.entry>30 && !steep.gallery && south.gallery>80,JSON.stringify({flat,steep,south}));
});

test('shutters stand beside the windows of the grid, on the wall, one pair to a window',()=>{
  for (let i=0;i<40;i++) for (const pitched of [false,true]) {
    const l=look(i*7919,{pitched}),w=campusWall({...l,pitched},{len:24,y0:0,y1:8,body:8,role:'front',ground:true,crown:true,main:true,door:12,pitched}),R=campusRows(l,8,pitched);
    assert.equal(R.n,3);
    if (!l.chapter.shutter) {assert.ok(!w.shutters);continue;}
    const n=Math.round((24-1.2)/2.35);
    // None behind the door case on the ground floor.
    assert.ok(w.shutters.length<=n*R.n*2-2 && w.shutters.length>=n*R.n*2-4 && !w.shutters.some(q=>q.lo<1 && Math.abs(q.s-12)<1.5),String(w.shutters.length));
    assert.ok(w.shutters.every(q=>q.s>.8 && q.s<23.2 && q.lo>0 && q.hi<8 && q.hi-q.lo>1.1));
  }
});

test('a porch keeps the door free and stands on clear ground; without room the letters go on the wall',()=>{
  const F=(s,y,o=0)=>[s,y,o],f={F,at:(s,o=0)=>[s,o]},tile={height:()=>0,surfaceAt:()=>'ground'};
  for (let i=0;i<60;i++) for (const pitched of [false,true]) for (const deep of [0,2.2,9]) {
    const l=look(i*7919,{pitched}),sink=new Sink();
    sink.colliders=[];
    chapterDoor(sink,f,12,{look:{...l,pitched},floor:.3,H:8,room:24,clear:(w,d)=>d<=deep,tile,up:()=>.32,shifted:q=>q,seed:i});
    const posts=sink.colliders.filter(q=>q.kind==='post');
    assert.ok(posts.every(q=>Math.abs(q.x-12)-q.r>.8),'a post before the door');
    assert.ok(posts.every(q=>q.z<deep),'a post off the clear ground');
    assert.equal(posts.length>0,deep>2,`${l.chapter.porch} ${deep}`);
  }
});

test('a chapter house may have low wall storeys, down to 2.3 m where its lowest floor stands half in the ground; no other hall under 2.7',()=>{
  let low=0;
  for (const least of [2.3,2.7]) for (const age of ['old','mid','new']) for (let h=3.4;h<16;h+=.1) for (const said of [0,1,2,3,4,5,9]) for (const top of [0,h+3,h*2.2]) {
    const q=least<2.5?campusStoreys('hall',age,h,said,top,least):campusStoreys('hall',age,h,said,top),wall=(q.h-.9)/q.n,where=`${age} ${h.toFixed(1)} m, ${said} floors, ${least}`;
    assert.ok(q.n===1 || wall>=least-1e-6,`${where}: ${wall}`);
    if (least<2.5 && q.n>1 && wall<2.69) low++;
    const R=campusRows({age,floors:q.n,fh:q.fh ?? 3.05,tall:q.tall,...least<2.5?{chapter:{}}:{}},h,true);
    assert.ok(R.n===1 || R.fh>=(least<2.5?2.2:2.69),`${where}: rows of ${R.fh}`);
  }
  assert.ok(low>50);
});
