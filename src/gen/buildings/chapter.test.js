import test from 'node:test';
import assert from 'node:assert/strict';
import {chapterDoor,chapterLook,greekLetters,isLetter,porchOf,TWO} from './chapter.js';
import {campusStoreys,campusUse,chapters,homeSized,unseenHeight} from './campus.js';
import {generateBuildings} from './index.js';
import {planBuildings} from './plan.js';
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
    chapterDoor(sink,f,12,{look:{...l,pitched},floor:.3,H:8,hi:24,clear:(w,d)=>d<=deep,tile,up:()=>.32,shifted:q=>q,seed:i});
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

test('nothing of a porch or a gallery stands outside the wall that is seen, only the front door has one, and posts are as thick as they are high',()=>{
  const F=(s,y,o=0)=>[s,y,o],f={F,at:(s,o=0)=>[s,o]},tile={height:()=>0,surfaceAt:()=>'ground'};
  const seen=new Set();
  for (let i=0;i<120;i++) for (const pitched of [false,true]) for (const H of [5.8,8,10.7,13]) for (const [lo,hi] of [[0,24],[6,17],[9,15]]) for (const main of [true,false]) {
    const l=look(i*7919,{pitched,...i%2?{lat:33.9,lon:-83.4}:{}}),sink=new Sink(),s=(lo+hi)/2+(i%3-1)*(hi-lo)*.12,where=`${l.chapter.porch} ${H} ${lo}-${hi}`;
    sink.colliders=[];
    chapterDoor(sink,f,s,{look:{...l,pitched},floor:.3,H,lo,hi,main,clear:()=>true,tile,up:()=>.32,shifted:q=>q,seed:i});
    const P=sink.output().meshes.flatMap(m=>[...m.position]),x=P.filter((_,k)=>k%3===0),posts=sink.colliders.filter(q=>q.kind==='post');
    assert.ok(Math.min(...x)>=lo && Math.max(...x)<=hi,`${where}: ${Math.min(...x)} to ${Math.max(...x)}`);
    if (!main) {assert.equal(posts.length,0,'a second porch');continue;}
    const kind=porchOf(l.chapter,H,i);
    for (const q of posts) {
      const high=q.y1-.32,half=q.r-.03;
      assert.ok(half>=high*.027-1e-6 && half>=.12,`${where}: ${high} m high, ${half}`);
      // Over two floors columns of stone or wood, a tenth of their height thick, never posts.
      if (high>TWO+.2) {assert.equal(kind,'temple',where);assert.ok(half>high/22,where);seen.add('tall');}
    }
    seen.add(kind);
  }
  assert.deepEqual([...seen].sort(),['entry','gallery','posts','tall','temple']);
});

test('a chapter in the size of a home keeps the home, its floors and its mapped wall, and gets its letters; one in a row of shops is no house',()=>{
  const at=(area,o={},b={})=>homeSized({b,f:{area,...o}});
  assert.ok(at(200) && at(336,{},{levels:2}) && at(555,{},{height:9}) && homeSized({b:{},f:{area:420},obs:{good:true,eave:6.1}}));
  assert.ok(!at(400) && !at(336,{},{levels:3}) && !at(900,{},{levels:2}) && !homeSized({b:{},f:{area:420},obs:{good:true,eave:9.4}}));
  assert.equal(unseenHeight('hall',{height:8.234,area:460,greek:true}),8.234);
  const r=(o)=>({f:{x:0,z:0,area:420,...o},b:{name:'',kind:''}}),pin=[{name:'Sigma Nu',confidence:.9,x:0,z:0}];
  for (const o of [{downtown:true},{near:{touching:2}},{zone:{retail:true}}]) assert.equal(chapters([r(o)],pin,()=>0).size,0);
  assert.equal(chapters([r({near:{touching:1},zone:{}})],pin,()=>0).size,1);
  const zero={};
  for (const k of ['paths','rails','water','streams','woods','land','zones','parking','pitches','pools','playgrounds','farmland','wetland','sand','golf','crossings','stops','signals','treeRows','landmarks','trees']) zero[k]=[];
  const town=(id,name,o={})=>{
    const building={id,outer:[[-10,-20],[9,-20],[9,-4],[-10,-4]],holes:[],box:[-10,-20,9,-4],area:304,part:false,height:6.8,minHeight:0,levels:2,kind:'detached',name,...o};
    return {key:'0,0',tx:0,tz:0,bounds:[-128,-128,128,128],padded:[-192,-192,192,192],origin:{},seed:1,region:regionAt(36,-79),surfaceAt:(x,z)=>x>-10 && x<9 && z>-20 && z<-4?'building':'ground',imagery:null,lidar:null,rawHeight:()=>100,height:()=>100,
      vectors:{...zero,buildings:[building],nearBuildings:[building],addresses:[],places:[],roads:[{id:'r',cls:'residential',service:'',points:[[-160,9],[160,9]],box:[-160,9,160,9],bridge:false,level:0}]}};
  };
  let lettered=0;
  for (let i=0;i<30;i++) {
    const o=i%2?{facadeMaterial:'wood'}:{},a=town(`h${i*31}`,'Delta Upsilon',o),b=town(`h${i*31}`,'',o),p=planBuildings(a).byId.get(`h${i*31}`),q=planBuildings(b).byId.get(`h${i*31}`),g=generateBuildings(a),h=generateBuildings(b),size=v=>v.meshes.reduce((n,m)=>n+m.index.length,0);
    assert.deepEqual(g.meta.errors,[]);
    assert.equal(p.kind,'house');assert.ok(!p.campus);
    assert.equal(p.massing.storeys,2);
    assert.deepEqual([p.style.code,p.style.wall],[q.style.code,q.style.wall]);
    if (size(g)>size(h)) lettered++;
  }
  assert.ok(lettered>25,`${lettered} of 30 with letters`);
  const big=planBuildings(town('big','Delta Upsilon',{levels:3})).byId.get('big');
  assert.ok(big.campus?.greek);
});
