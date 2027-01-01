import test from 'node:test';
import assert from 'node:assert/strict';
import {generateGround} from './index.js';
import {meshRegion,rimPacket,skirtPacket,surfacePacket} from './mesh.js';
import {buildNetwork} from '../roads/network.js';
import {planControls} from '../roads/control.js';
import {buildLanes} from '../roads/lanes.js';
import {latticeSampler,TILE,HALO,DEM_STEP} from '../../data/tile-source.js';
import {acrossEntrances} from './regions.js';
import {areaOf,polygonRegion,rectRegion,intersect,subtract,trimFolds,toRing,union} from './clip.js';

const road=(id,points,extra={})=>({id,points,cls:'residential',service:'',link:false,oneway:0,bridge:false,level:0,surface:'',name:'',
  box:[Math.min(...points.map(p=>p[0])),Math.min(...points.map(p=>p[1])),Math.max(...points.map(p=>p[0])),Math.max(...points.map(p=>p[1]))],...extra});
const house=(x,z)=>({id:`h${x},${z}`,outer:[[x,z],[x+12,z],[x+12,z+9],[x,z+9]],holes:[],box:[x,z,x+12,z+9],area:108,height:5,minHeight:0});

function tile(tx,tz,{roads=[],paths=[],parking=[],water=[],buildings=[],slope=.02}={}) {
  const bounds=[tx*TILE,tz*TILE,(tx+1)*TILE,(tz+1)*TILE],padded=[bounds[0]-HALO,bounds[1]-HALO,bounds[2]+HALO,bounds[3]+HALO];
  const side=(TILE+2*HALO)/DEM_STEP+1,heights=new Float32Array(side*side);
  for (let j=0;j<side;j++) for (let i=0;i<side;i++) heights[j*side+i]=100+(padded[0]+i*DEM_STEP)*slope+Math.sin((padded[1]+j*DEM_STEP)/60)*2;
  const dem={bounds:padded,side,step:DEM_STEP,heights};
  const empty=['streams','woods','land','zones','pitches','pools','playgrounds','farmland','wetland','sand','golf','crossings','stops','signals','treeRows','landmarks','trees','rails'];
  return {key:`${tx},${tz}`,tx,tz,bounds,padded,seed:1,region:{biome:'midwest',arid:false},dem,rawHeight:latticeSampler(dem),imagery:null,
    vectors:{roads,paths,parking,water,buildings,nearBuildings:buildings,built:buildings.map(b=>({box:b.box,area:b.area})),...Object.fromEntries(empty.map(k=>[k,[]]))}};
}
const cross=[road('a',[[-300,128],[128,128],[600,128]],{cls:'secondary',name:'Main'}),road('b',[[128,-300],[128,128],[128,600]],{name:'Elm'})];
const houses=[];
for (let i=0;i<12;i++) houses.push(house(10+i*20,100),house(10+i*20,150));

test('regions partition the tile exactly once',()=>{
  const t=tile(0,0,{roads:cross,buildings:houses});
  generateGround(t);
  const r=t.regions,rect=polygonRegion([{outer:[[0,0],[256,0],[256,256],[0,256]]}]);
  const parts=[r.street,r.road,r.lots,[...r.drives.asphalt,...r.drives.concrete],r.walk,r.trail,r.water,r.flat,r.ground].map(p=>areaOf(intersect(p,rect)));
  assert.ok(Math.abs(parts.reduce((a,b)=>a+b,0)-256*256)<1,`covered ${parts.reduce((a,b)=>a+b,0)}`);
});

test('a hairline fold attached to an island cannot pull a curb into the turn lane',()=>{
  const ring=toRing([[0,0],[5,0],[5,2],[11,2.001],[5,2.003],[5,5],[0,5]]);
  const [rim]=trimFolds([ring]);
  assert.equal(Math.max(...rim.map(p=>p.X)),5000);
  assert.equal(Math.abs(areaOf([rim])),25);
});

test('a shallow bend keeps its pavement edge all the way through the curb sweep',()=>{
  const line=Array.from({length:121},(_,i)=>[8+2*i,128+.6*Math.sin(Math.PI*i/120)]);
  const t=tile(0,0,{roads:[road('bend',line,{cls:'secondary'})],buildings:houses});
  const out=generateGround(t);
  const {street,pavement}=t.regions;
  assert.ok(out.meshes.some(m=>m.material==='curb'));
  assert.ok(areaOf(street)>1000);
  const gap=areaOf(subtract(street,pavement))+areaOf(subtract(pavement,street));
  assert.ok(gap<.01,`mismatched swept area ${gap}`);
});

test('meshes are finite, wind upward and never overlap in area',()=>{
  const t=tile(0,0,{roads:cross,buildings:houses});
  const out=generateGround(t);
  let area=0;
  for (const m of out.meshes) {
    assert.ok(m.position.every(Number.isFinite),m.material);
    if (!['ground','street','gutter','lot','sidewalk','trail','driveAsphalt','driveConcrete','recSurface'].includes(m.material)) continue;
    for (let i=0;i<m.index.length;i+=3) {
      const [a,b,c]=[0,1,2].map(k=>m.index[i+k]*3),p=m.position;
      const up=(p[b+2]-p[a+2])*(p[c]-p[a])-(p[b]-p[a])*(p[c+2]-p[a+2]);
      if (Math.abs(up)<1e-4) continue; // skirts
      assert.ok(up>0,`${m.material} faces down`);
      area+=up/2;
    }
  }
  assert.ok(Math.abs(area-256*256)<3,`mesh area ${area}`);
});

test('every corner of a gutter says how far it lies from the kerb',()=>{
  const t=tile(0,0,{roads:cross,buildings:houses}),out=generateGround(t);
  const pans=out.meshes.filter(m=>m.material==='gutter' && m.uv);
  assert.ok(pans.length);
  let by=0,off=0;
  for (const m of pans) for (let k=0;k<m.uv.length/2;k++) {
    const d=m.uv[k*2+1];
    assert.ok(d>=0 && d<.6,`${d}`);
    if (d<.01) by++;else if (Math.abs(d-.48)<.03) off++;
  }
  assert.ok(by>20 && off>20,`${by} corners at the kerb, ${off} at the joint`);
});

test('neighbouring tiles agree on heights and street edges along their shared border',()=>{
  const a=tile(0,0,{roads:cross,buildings:houses}),b=tile(1,0,{roads:cross,buildings:houses});
  generateGround(a);generateGround(b);
  for (let z=4;z<256;z+=3) {
    assert.ok(Math.abs(a.height(255.99,z)-b.height(256.01,z))<.03,`height at ${z}: ${a.height(255.99,z)} ${b.height(256.01,z)}`);
    assert.equal(a.surfaceAt(255.7,z),b.surfaceAt(256.3,z),`surface at ${z}`);
  }
});

test('curbs stand at streets and drop to nothing at a driveway',()=>{
  const t=tile(0,0,{roads:cross,buildings:houses});
  t.buildingPlan={frontage:[{id:'x',garage:{x:60,z:146,dirX:0,dirZ:-1,width:5},door:null}]};
  generateGround(t);
  const half=t.network.edges.find(e=>e.name==='Main').half;
  const step=(x)=>t.field.curbStep(x,128+half+.1);
  assert.ok(step(30)>.13,`curb ${step(30)}`);
  assert.ok(step(60)<.03,`drive ${step(60)}`);
});

test('a crossing yields four arms, lanes that connect and no dangling links',()=>{
  const net=buildNetwork(cross,null,houses.map(h=>({box:h.box,area:h.area})));
  const controls=planControls(net,{signals:[{point:[128,128]}],stops:[],paths:[],crossings:[]});
  assert.equal(controls.size,1);
  const [plan]=controls.values();
  assert.equal(plan.type,'signal');
  assert.equal(plan.arms.length,4);
  assert.equal(new Set(plan.arms.map(a=>a.phase)).size,2);
  const {lanes,links}=buildLanes(net,controls,[-400,-400,700,700]),ids=new Set(lanes.map(l=>l.id));
  assert.ok(links.length>=12);
  for (const l of links) assert.ok(ids.has(l.from) && ids.has(l.to));
  for (const l of lanes) if (l.control==='signal') assert.ok(l.stopAt<=l.length);
});

test('minor drives do not interrupt a street, and a cross-section does not depend on the window',()=>{
  const drive=road('d',[[60,128],[60,170]],{cls:'service',service:'driveway'});
  const main=road('m',[[-200,128],[60,128],[400,128]],{name:'Main',cls:'tertiary'});
  const net=buildNetwork([main,drive],null,[]);
  for (const e of net.edges) if (e.cls==='tertiary') assert.equal(e.trimA+e.trimB,0);
  const again=buildNetwork([main],null,[]);
  assert.equal(net.edges.find(e=>e.cls==='tertiary').half,again.edges.find(e=>e.cls==='tertiary').half);
});

test('parking lots get stalls inside the lot only',()=>{
  const lot={id:'p',kind:'parking',outer:[[40,40],[110,40],[110,100],[40,100]],holes:[],box:[40,40,110,100]};
  const t=tile(0,0,{roads:cross,parking:[lot],buildings:[]});
  const out=generateGround(t);
  assert.ok(out.meta.stalls>60,`stalls ${out.meta.stalls}`);
  for (const p of t.parking.stalls) assert.ok(p.x>40 && p.x<110 && p.z>40 && p.z<100);
});

test('rough ground, skewed streets, lots and tracks leave no step on a seam',()=>{
  const line=(id,points,extra)=>road(id,points,extra),rail={id:'t',kind:'standard_gauge',points:[[-300,30],[256,70],[800,75]],bridge:false,level:0,box:[-300,30,800,75]};
  const roads=[line('a',[[-300,120],[180,150],[256,171],[600,190]],{cls:'secondary',name:'Main'}),line('b',[[230,-300],[262,120],[266,177],[300,600]],{name:'Elm'}),
    line('c',[[0,230],[500,222]],{cls:'service'})];
  const lot={id:'p',kind:'parking',outer:[[200,190],[330,192],[326,240],[204,236]],holes:[],box:[200,190,330,240]};
  const [p,q]=[0,1].map(k=>{
    const t=tile(k,0,{roads,parking:[lot],buildings:houses});
    t.vectors.rails=[rail];
    for (let i=0;i<t.dem.heights.length;i++) {
      const x=t.padded[0]+(i%t.dem.side)*DEM_STEP,z=t.padded[1]+Math.floor(i/t.dem.side)*DEM_STEP;
      t.dem.heights[i]+=((Math.sin(x*12.9898+z*78.233)*43758.5453)%1)*.14+Math.sin(x/17)*.6;
    }
    const at=t.rawHeight;
    t.far=(x,z)=>x>t.padded[0] && x<t.padded[2] && z>t.padded[1] && z<t.padded[3]?at(x,z):null;
    generateGround(t);
    return t;
  });
  for (let z=3;z<254;z+=.7) {
    const step=Math.abs(p.height(256,z)-q.height(256,z));
    assert.ok(step<.02 || p.surfaceAt(255.7,z)!==p.surfaceAt(256.3,z) || p.surfaceAt(255.7,z)!==q.surfaceAt(255.7,z),`z ${z}: ${step} ${p.surfaceAt(255.9,z)} ${q.surfaceAt(256.1,z)}`);
    assert.ok(Math.abs(p.field.base(256,z)-q.field.base(256,z))<.01,`base at ${z}`);
  }
});

test('a tile is closed deep below its outer edge, and only a little inside',()=>{
  const field={height:()=>20};
  const {position}=skirtPacket(rectRegion([0,0,1000,500]),[0,0,1000,1000],1000,'ground',field,{depth:.4});
  for (let k=0;k<position.length;k+=12) {assert.equal(position[k+2],500);assert.equal(position[k+5],500);assert.equal(Math.round((position[k+1]-position[k+10])*10)/10,.4);}
});

test('the face under a tile’s border hangs from the very corners of the ground there, and looks outward',()=>{
  // Hollow ground, cut across by something that ends at the border: on a 4 m grid its edge runs straight where the slope does not.
  const field={height:(x,z)=>20+Math.sin(x*.35)*2+Math.cos(z*.4)*2,normal:(x,z,o=[])=>{o[0]=o[2]=0;o[1]=1;return o;}};
  const bounds=[0,0,64,64],sheet=surfacePacket(meshRegion(rectRegion([0,0,64,37.3]),bounds,4),'ground',field),{position:p,index:q}=rimPacket([sheet],bounds,8),tops=new Set();
  for (let t=0;t<q.length;t+=3) {
    const [a,b,c]=[0,1,2].map(e=>[0,1,2].map(k=>p[q[t+e]*3+k])),u=b.map((v,k)=>v-a[k]),v=c.map((w,k)=>w-a[k]),n=[u[1]*v[2]-u[2]*v[1],0,u[0]*v[1]-u[1]*v[0]],out=[a[0]<.01 && b[0]<.01 && c[0]<.01?-1:a[0]>63.99 && b[0]>63.99 && c[0]>63.99?1:0,0,a[2]<.01 && b[2]<.01 && c[2]<.01?-1:0];
    assert.ok(n[0]*out[0]+n[2]*out[2]>0,'faces outward');
  }
  for (let k=0;k<p.length;k+=12) {tops.add([p[k],p[k+1],p[k+2],p[k+9],p[k+10],p[k+11]].join());assert.ok(Math.abs(p[k+1]-p[k+4]-8)<1e-4);}
  const {position:g,index:i}=sheet,on=(a,b)=>[[0,0],[0,64],[2,0]].some(([k,v])=>Math.abs(g[a*3+k]-v)<.002 && Math.abs(g[b*3+k]-v)<.002);
  let border=0;
  for (let t=0;t<i.length;t++) {const a=i[t],b=i[t%3===2?t-2:t+1];if (on(a,b)) {border++;assert.ok(tops.has([g[a*3],g[a*3+1],g[a*3+2],g[b*3],g[b*3+1],g[b*3+2]].join()));}}
  assert.ok(border>30 && tops.size===border,`${tops.size} of ${border}`);
});

test('where a kerb comes down the ground bends with it, and no wall of earth stands out over it',()=>{
  // Heights as beside a drive: down over 1.3 m, along an edge at z = 10.3.
  const dip=(x)=>{const t=Math.max(0,Math.min(1,(Math.abs(x-15.2)-2)/1.3));return .15*t*t*(3-2*t);};
  const field={height:x=>dip(x),normal:(x,z,o=[])=>{o[0]=o[2]=0;o[1]=1;return o;},bent:x=>Math.abs(x-15.2)<3.7};
  const bounds=[0,0,32,32],region=rectRegion([0,10.3,32,32]),mesh=meshRegion(region,bounds,4,{bent:field.bent}),{position}=skirtPacket(region,bounds,4,'ground',field,{depth:.4});
  const edge=[];
  for (let k=0;k<mesh.p.length;k+=2) if (Math.abs(mesh.p[k+1]-10.3)<1e-6) edge.push(mesh.p[k]);
  edge.sort((a,b)=>a-b);
  // Between its corners the ground's edge runs straight: nowhere more than two centimetres off the kerb.
  for (let i=1;i<edge.length;i++) for (let t=0;t<=1;t+=.1) {const x=edge[i-1]+(edge[i]-edge[i-1])*t;assert.ok(Math.abs(dip(edge[i-1])*(1-t)+dip(edge[i])*t-dip(x))<.02,`x ${x}`);}
  const walls=new Set();
  for (let k=0;k<position.length;k+=12) if (Math.abs(position[k+2]-10.3)<1e-4 && Math.abs(position[k+5]-10.3)<1e-4) walls.add(position[k].toFixed(3)).add(position[k+3].toFixed(3));
  assert.deepEqual([...walls].map(Number).sort((a,b)=>a-b),edge.map(x=>+x.toFixed(3)));
});

// A street along z=128 as an aerial shows it: asphalt, then on the right a pale walk, and `behind` past that.
const aerial=(half,behind,left=()=>'lawn')=>{
  const looks={road:[[95,96,98],-.05],walk:[[196,192,184],-.02],lawn:[[88,120,70],.45],lot:[[100,100,102],-.05]};
  const at=(x,z)=>{const d=z-128;return looks[Math.abs(d)<=half?'road':d<0?left(-d-half,x):behind(d-half,x)];};
  return {color:(x,z,out=[])=>{const [c]=at(x,z);out[0]=c[0];out[1]=c[1];out[2]=c[2];return out;},ndvi:(x,z)=>at(x,z)[1],nir:()=>null};
};
const main=[road('m',[[-300,128],[600,128]],{cls:'secondary',name:'Main'})];
const halfOfMain=()=>{const t=tile(0,0,{roads:main,buildings:houses});generateGround(t);return t.network.edges[0].half;};

test('a walk only the aerial shows is laid, though the lanes asked for the plan of the mapped ones first',()=>{
  const half=halfOfMain(),t=tile(0,0,{roads:main,buildings:houses});
  t.vectors.built=houses;t.imagery=aerial(half,d=>d>1.5 && d<3.3?'walk':'lawn');
  generateGround(t);
  const e=t.network.edges[0],band=rectRegion([20,128+half+2,230,128+half+2.8]);
  assert.ok(areaOf(intersect(t.regions.walk,band))>areaOf(band)*.9);
});

test('no kerb runs across an entrance where rounding leaves a hair of ground between street and lot',()=>{
  const box=(w,n,e,s)=>rectRegion([w,n,e,s]),street=box(0,0,100,10),strips=[box(0,10,40,12),box(50,10,100,12)],lot=subtract(box(0,10.012,100,30),...strips);
  const turn=region=>region.reduce((n,r)=>n+r.reduce((m,p,i)=>{const q=r[(i+1)%r.length],z=(p.Y+q.Y)/2000;return m+(z>9.9 && z<10.1 && Math.min(p.X,q.X)>=39000 && Math.max(p.X,q.X)<=51000?Math.hypot(p.X-q.X,p.Y-q.Y)/1000:0);},0),0);
  assert.ok(turn(union(street,lot))>9,'the hair is an outline of its own');
  assert.ok(turn(union(street,lot,acrossEntrances(box(40,9.7,50,12.5),lot)))<.2);
});

test('a car park stands behind a strip of grass, and opens on to the street only where the strip is cut',()=>{
  const half=6,outer=[[60,130],[200,130],[200,230],[60,230]],lot={id:'p',outer,holes:[],box:[60,130,200,230]};
  const t=tile(0,0,{roads:main,parking:[lot]});
  t.vectors.built=[];t.imagery=aerial(half,(d,x)=>x>60 && x<200 && !(d<3 && !(x>120 && x<130))?'lot':'lawn');
  generateGround(t);
  const edge=128+t.network.edges[0].half,paved=(w,e)=>{const r=rectRegion([w,edge+.2,e,edge+1.2]);return areaOf(intersect(t.regions.lots,r))/areaOf(r);};
  assert.ok(paved(75,110)<.02 && paved(140,185)<.02,'closed on both sides');
  assert.ok(paved(123,127)>.98,'open at the entrance');
});

test('no kerb stands between a walk and the strip paved with it, though a car park is drawn right through both',()=>{
  const shops=Array.from({length:18},(_,i)=>({...house(20+i*12,139),id:`s${i}`})),outer=[[10,128],[246,128],[246,175],[10,175]],kinds=new Map(shops.map(b=>[b.id,{kind:'mainstreet'}]));
  let seen=0;
  for (const bow of [0,.4,1.1]) {
    const line=Array.from({length:60},(_,i)=>[4*i+10,136.6+bow*Math.sin(i/6)]),walk={id:'w',points:line,cls:'footway',sidewalk:true,surface:'',box:[10,135,246,138]};
    const t=tile(0,0,{roads:cross.map(r=>({...r,curbed:true})),paths:[walk],parking:[{id:'p',kind:'parking',outer,holes:[],box:[10,128,246,175]}],buildings:shops});
    t.vectors.built=shops.map(b=>({...b,solid:true}));t.buildingPlan={byId:kinds,buildings:[]};
    const {meshes}=generateGround(t),{walk:floor,lots}=t.regions,strips=t.walkPlan.pavedVerges;
    assert.ok(strips.length>0,'a paved strip');
    for (const r of strips) for (let i=2;i<r.length/2-2;i++) {
      const a=r[i],c=r[r.length-1-i];
      // The cross street and its corners are no walk.
      if (Math.abs(a[0]-128)<16) continue;
      seen++;
      const L=Math.hypot(c[0]-a[0],c[1]-a[1]),u=[(c[0]-a[0])/L,(c[1]-a[1])/L];
      const probe=polygonRegion([{outer:[[a[0]+u[0]*.4-.05,a[1]+u[1]*.4],[a[0]+u[0]*.4+.05,a[1]+u[1]*.4],[c[0]+u[0]*.5+.05,c[1]+u[1]*.5],[c[0]+u[0]*.5-.05,c[1]+u[1]*.5]]}]);
      assert.ok(areaOf(intersect(probe,lots))<1e-6,`bow ${bow}: a sliver of car park at ${c}`);
      assert.ok(areaOf(subtract(probe,floor))<1e-6,`bow ${bow}: a hole at ${c}`);
    }
    assert.ok(meshes.length);
  }
  assert.ok(seen>150,`${seen} places asked`);
});
