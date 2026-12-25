import test from 'node:test';
import assert from 'node:assert/strict';
import {buildNetwork} from './network.js';
import {DEPTH,crossings,planStructures,structureBoxes} from './structures.js';
import {alignGores} from './gores.js';
import {generateGround} from '../ground/index.js';
import {buildSurfaceIndex,sampleSurface} from '../../world/surface-index.js';
import {latticeSampler,TILE,HALO,DEM_STEP} from '../../data/tile-source.js';
import {project} from '../../core/line.js';
import {capClears,soffit} from './soffit.js';
import {MeshBuilder} from '../../core/packets.js';
import {SpanKit} from './span-kit.js';
import {planForm} from './spans.js';
import {laneOffsets} from './offsets.js';
import {SPECS} from '../../game/vehicles/specs.js';
import {terminal} from './terminals.js';

test('a compatible guard joins the end treatment and its collider, stopping before paths',()=>{
  for (const reverse of [true,false]) for (const blocked of [true,false]) {
    const points=[[11,6.5],[35,6.5]],walls=[];
    terminal({edge:{rank:5}},{line:[[0,0],[32,0]]},[0,6],.86,{
      guards:[{kind:'guard_rail',points:reverse?points.toReversed():points}],
      base:()=>0,own:()=>true,concrete:{quad(){}},kit:{steel:new MeshBuilder('bridgeSteel',{color:true})},solid:c=>walls.push(c),
      blocked:x=>blocked && x>8,
    });
    const end=walls.at(-1).ring[1];
    if (blocked) assert.ok(end[0]<=8);
    else assert.deepEqual(end,points[0]);
  }
});

test('the entire cap clears the traffic, decks and tracks between a pair of columns',()=>{
  const edge={},p={x:0,z:0,dx:1,dz:0},lower={points:[[-20,3],[20,3]],half:2,box:[-20,3,20,3]};
  const standing={roads:[lower],rails:[]},structures={at:()=>[]};
  const fits=top=>capClears(edge,p,10,top,standing,structures,()=>0);
  assert.equal(fits(6),false);
  assert.equal(fits(6.2),true);
  standing.roads=[];standing.rails=[lower];
  assert.equal(fits(7.7),false);
  assert.equal(fits(8),true);
  structures.at=(x,z)=>[{edge:lower,d:Math.abs(z-3),y:7}];
  assert.equal(fits(13),false);
  assert.equal(fits(13.2),true);
});

test('ordinary girders, cross members and outlets stay in the original sloping deck envelope',()=>{
  const mesh=new MeshBuilder('bridgeSteel',{color:true}),a={s:0,x:0,z:0,dx:1,dz:0};
  soffit(mesh,a,{...a,x:6,s:6},10,10.3,8,6,true,true);
  assert.ok(mesh.i.length/3<=90);
  // First and last faces of the cross-section are oppositely wound webs.
  assert.ok(mesh.c[0]<mesh.c[3] && mesh.c[4*12]>mesh.c[4*12+3]);
  for (let i=0;i<mesh.p.length;i+=3) {
    const [x,y,z]=mesh.p.slice(i,i+3),depth=10+.05*x-y;
    assert.ok(depth<=DEPTH+1e-6 && depth>.27 && Math.abs(z)<8);
    assert.ok(Math.hypot(...mesh.n.slice(i,i+3))>.99);
  }
});

test('typed trusses share their panel budget and keep both curved chords clear',()=>{
  let count;
  for (const structure of ['truss','parker_truss','lenticular_truss']) {
    const kit=new SpanKit(()=>true,()=>0),length=58,path={id:'test',left:5,right:5,length,pts:[0,length].map(s=>({x:s,z:0,s,y:0,dx:1,dz:0}))};
    kit.build(path,planForm(path,{structure}),DEPTH);
    const [m]=kit.packets(),ys=m.position.filter((_,i)=>i%3===1);
    count??=m.index.length;
    assert.equal(m.index.length,count);
    assert.equal(Math.max(...ys)>8,structure!=='truss');
    assert.equal(Math.min(...ys)<-.8,structure==='lenticular_truss');
    assert.ok(Math.min(...ys)>=-DEPTH);
  }
});

test('through arch wind braces connect high ties with no added triangle or collider budget',()=>{
  for (const length of [32,78,138]) {
    const kit=new SpanKit(()=>true,()=>0),n=Math.max(8,Math.round(length/6)),height=k=>Math.max(7,length/5.6)*4*(k/n)*(1-k/n);
    const stations=Array.from({length:n},(_,k)=>height(k)),ties=stations.filter(y=>y>6.2).length,hangers=stations.filter(y=>y>1.2).length*2;
    let count=0;
    const beam=kit.beam.bind(kit);
    kit.beam=(a,b,w,...args)=>{
      if (w===.18) {
        assert.ok(Math.min(a[1],b[1])>6.2 && a[2]*b[2]<0 && b[0]>a[0]);
        count++;
      }
      beam(a,b,w,...args);
    };
    kit.build({id:'test',left:5,right:5,length,pts:[0,length].map(s=>({x:s,z:0,s,y:0,dx:1,dz:0}))},
      {form:'arch',spans:[[0,length]],piers:[]},1.25);
    assert.equal(count,Math.max(0,ties-1));
    assert.equal(kit.colliders.length,hangers);
    assert.ok(kit.packets()[0].index.length/3<=(4*n+hangers+ties)*12);
  }
});

test('through truss knees stay above the lower strut without exceeding the closed-member budget',()=>{
  for (const n of [4,8,14]) {
    const kit=new SpanKit(()=>true,()=>0),height=6.4,length=n*height;
    kit.build({id:'test',left:5,right:5,length,pts:[0,length].map(s=>({x:s,z:0,s,y:0,dx:1,dz:0}))},
      {form:'truss',spans:[[0,length]],piers:[]},1.25);
    const [m]=kit.packets(),members=2*(n+2*(n-2)+2+n-1)+2*(n-1)+2*(n-2);
    assert.ok(m.index.length/3<=members*12);
    let knees=0;
    for (let i=0;i<m.position.length;i+=3) {
      const [x,y,z]=m.position.subarray(i,i+3);
      if (Math.abs(z)>5 || y<0) continue;
      assert.ok(y>=5.19);
      if (Math.abs(x-height)<.1 && Math.abs(z)>2 && Math.abs(z)<4 && y>6) knees++;
    }
    assert.ok(knees>0);
  }
});

const box=points=>[Math.min(...points.map(p=>p[0])),Math.min(...points.map(p=>p[1])),Math.max(...points.map(p=>p[0])),Math.max(...points.map(p=>p[1]))];
const road=(id,points,extra={})=>({id,points,cls:'secondary',service:'',link:false,oneway:0,bridge:false,level:0,surface:'',name:'',box:box(points),...extra});
// A cut 7 m deep runs north-south at x=250; Main crosses it on a bridge, Elm lies in the cut.
const cut=x=>100-7*Math.max(0,Math.min(1,(26-Math.abs(x-250))/12));
const roads=[road('w',[[-260,128],[215,128]],{name:'Main'}),road('b',[[215,128],[285,128]],{name:'Main',bridge:true,level:1}),road('e',[[285,128],[800,128]],{name:'Main'}),
  road('n',[[250,-300],[250,600]],{name:'Elm',cls:'tertiary'})];

test('the complete truck and trailer roofs clear a climbing underpass in every lane',()=>{
  for (const grade of [-.08,.08]) {
    const net=buildNetwork(roads),under=net.edges.find(e=>e.name==='Elm');
    const far=(x,z)=>Math.abs(x-250)<14?94.9+grade*(z-128):100;
    const s=planStructures(net,far),[deck]=s.edges,lanes=laneOffsets(under);
    for (const dir of [1,-1]) for (const lane of dir>0?lanes.forward:lanes.backward) {
      for (const v of [SPECS.truck,SPECS.trailer]) {
        const [rear,front,width]=v.cargo ?? [v.rear,v.front,v.width];
        let margin=Infinity;
        for (let z=108;z<=148;z+=.5) for (let d=rear;d<front+.5;d+=.5) {
          const station=z+dir*Math.min(d,front);
          if (Math.abs(station-128)>deck.half) continue;
          for (const o of [-width/2,0,width/2]) {
            const x=250-dir*lane+o;
            margin=Math.min(margin,s.height(deck,x,station)-DEPTH-far(x,station)-v.tall);
          }
        }
        assert.ok(Number.isFinite(margin) && margin>.25,`roof clearance ${margin}`);
      }
    }
  }
});

test('a single high survey cell cannot create a crest at either bridge approach',()=>{
  const s=planStructures(buildNetwork(roads),x=>cut(x)+(Math.abs(Math.abs(x-250)-39)<1.2?4:0));
  for (const {line} of s.approaches) for (const p of line) assert.ok(Math.abs(p.y-100)<.15);
});
function tile(tx,tz) {
  const bounds=[tx*TILE,tz*TILE,(tx+1)*TILE,(tz+1)*TILE],padded=[bounds[0]-HALO,bounds[1]-HALO,bounds[2]+HALO,bounds[3]+HALO],side=(TILE+2*HALO)/DEM_STEP+1,heights=new Float32Array(side*side);
  for (let j=0;j<side;j++) for (let i=0;i<side;i++) {
    const x=padded[0]+i*DEM_STEP,z=padded[1]+j*DEM_STEP;
    heights[j*side+i]=cut(x)+Math.sin(x*12.9898+z*78.233)*.06;
  }
  const dem={bounds:padded,side,step:DEM_STEP,heights},empty=['streams','woods','land','zones','pitches','pools','playgrounds','grounds','farmland','wetland','sand','golf','crossings','stops','signals','treeRows','landmarks','trees','rails','paths','parking','water','places','addresses'];
  return {key:`${tx},${tz}`,tx,tz,bounds,padded,seed:1,region:{biome:'midwest',arid:false,lat:45,lon:-93},dem,rawHeight:latticeSampler(dem),far:x=>cut(x),imagery:null,
    vectors:{roads,buildings:[],nearBuildings:[],built:[],...Object.fromEntries(empty.map(k=>[k,[]]))}};
}

test('a deck clears the road below and meets the ground at its ends',()=>{
  const net=buildNetwork(roads),s=planStructures(net,x=>cut(x)),[deck]=s.edges;
  assert.equal(s.edges.length,1);
  const over=crossings(deck.points,net.edges.find(e=>e.name==='Elm').points)[0];
  assert.ok(s.yAt(deck,over.s)-cut(250)>=5+DEPTH-.4,`${s.yAt(deck,over.s)-cut(250)}`);
  for (const at of [0,deck.length]) assert.ok(Math.abs(s.yAt(deck,at)-100)<.6,`${s.yAt(deck,at)}`);
  for (let d=3;d<deck.length;d+=3) assert.ok(Math.abs(s.yAt(deck,d)-s.yAt(deck,d-3))/3<.09);
});

test('a bridge is the same from any tile, and so are its neighbours\' windows',()=>{
  const a=planStructures(buildNetwork(roads,null,[],[-64,-64,320,320]),x=>cut(x),{},[-64,-64,320,320]),b=planStructures(buildNetwork(roads,null,[],[192,-64,576,320]),x=>cut(x),{},[192,-64,576,320]);
  for (let d=0;d<=70;d+=2) assert.ok(Math.abs(a.yAt(a.edges[0],d)-b.yAt(b.edges[0],d))<1e-6);
  assert.equal(structureBoxes(roads,[-64,-64,320,320]).length,1);
});

test('ground lookups answer with the deck for what is on it and the road for what is under it',()=>{
  const a=tile(0,0),out=generateGround(a),t={bounds:a.bounds,packets:out.meshes.filter(Boolean)};
  t.index=buildSurfaceIndex(t.packets,a.bounds);
  const top=sampleSurface(t,250,128),under=sampleSurface(t,250,128,94);
  assert.equal(top.surface,'deck');
  assert.ok(top.y-under.y>5,`${top.y} ${under.y}`);
  assert.equal(under.surface,'street');
  // Lagging a little behind on a climb still means on the deck; driving beneath never does.
  assert.equal(sampleSurface(t,250,128,top.y-.8).surface,'deck');
  assert.equal(sampleSurface(t,250,128,top.y-DEPTH).surface,'street');
  // No hole at either joint.
  for (let x=205;x<256;x+=.5) {
    const g=sampleSurface(t,x,128,110);
    assert.ok(g && Math.abs(g.y-100)<1.2,`at ${x}: ${g?.y}`);
  }
});

test('decks, parapets and the ground agree across a tile seam',()=>{
  const build=k=>{const t=tile(k,0),out=generateGround(t);return {t,bounds:t.bounds,packets:out.meshes.filter(Boolean),colliders:out.colliders};};
  const [a,b]=[build(0),build(1)];
  for (const t of [a,b]) t.index=buildSurfaceIndex(t.packets,t.bounds);
  for (let z=2;z<255;z+=1.5) for (const hint of [94,Infinity]) {
    const p=sampleSurface(a,255.99,z,hint),q=sampleSurface(b,256.01,z,hint);
    assert.ok(p && q && Math.abs(p.y-q.y)<.04,`z ${z} hint ${hint}: ${p?.y} ${q?.y}`);
  }
});

test('nothing stands in or beside the road below',()=>{
  const out=generateGround(tile(0,0));
  for (const c of out.colliders.filter(c=>c.kind==='pier')) {
    const pts=c.type==='cylinder'?[[c.x,c.z]]:null;
    for (const [x] of pts ?? []) assert.ok(Math.abs(x-250)>4+1.2);
  }
  for (const c of out.colliders.filter(c=>c.kind==='deck')) assert.ok(c.y0>93+4.6);
});

test('a ramp is moved beside the lane it joins and the node asks for no stop',()=>{
  const main={cls:'motorway',oneway:1},list=[road('m1',[[-400,0],[0,0]],main),road('m2',[[0,0],[400,0]],main),road('r',[[0,0],[60,5],[120,14],[220,40]],{...main,link:true})];
  const net=buildNetwork(list),ramp=net.edges.find(e=>e.link),trunk=net.edges.find(e=>!e.link);
  assert.ok([...net.nodes.values()].some(n=>n.gore));
  const start=ramp.points[0];
  assert.ok(project(trunk.points,...start).distance>1.5 || Math.abs(start[1])>1.5,`${start}`);
  assert.equal(ramp.trimA,0);
  assert.equal(typeof alignGores,'function');
});

test('decks side by side join even when a later stage has moved a line and left its length stale',()=>{
  const net=buildNetwork([road('p',[[0,100],[200,100]],{bridge:true,level:1}),road('q',[[0,108],[200,108]],{bridge:true,level:1})]);
  net.edges[1].length*=.5;
  const s=planStructures(net,()=>100);
  assert.equal(s.edges.length,2);
  for (const e of s.edges) assert.ok(Number.isFinite(s.yAt(e,e.length/2)));
});
