// A tile worker's first tile takes half as long again as its third: the engine meets a million characters of code for the first time and
// runs it slowly until it has seen what is used. So a worker with nothing to do yet builds a tile of a town that is not there, and throws
// it away. By the time the first real one has its sources, most of what it needs has been compiled. Nothing of it is kept: what the kits
// remember they keep by picture, by id or by place, and this town's are nobody else's.
import {BLOCK,BLOCK_PAD,COARSE,COARSE_STEP,imagerySampler} from '../data/imagery.js';
import {extent} from '../data/geography.js';
import {DEM_STEP,HALO,TILE,latticeSampler,tileBounds} from '../data/tile-source.js';
import {regionAt} from '../core/region.js';
import {rng} from '../core/rng.js';
import {createEvidence} from './feature-evidence.js';

const PIECE=40; // ms at a go: a place may be asked for at any moment
const TX=2,TZ=2; // within one square of the photographs' grid and into its neighbours
const LISTS=`tunnels paths rails paved airways works water streams woods land zones parking pitches pools playgrounds grounds parkingFar garages barriers
  stoneWalls farmland cropland wetland sand golf crossings stops signals treeRows bridges errors built buildings nearBuildings utilityLines powerPoles noiseBarriers
  guards floodlights streetLamps pylons busStops decks places addresses discGolf golfPlaces landmarks sites trees`.split(/\s+/);
const box=(x,z,w,d)=>[[x,z],[x+w,z],[x+w,z+d],[x,z+d]];
const shape=(id,kind,outer,more)=>{const b=extent(outer);return {id:`rehearsal-${id}`,kind,outer,holes:[],box:b,area:(b[2]-b[0])*(b[3]-b[1]),...more};};

function town([X,Z]) {
  const v=Object.fromEntries(LISTS.map(k=>[k,[]])),at=(x,z)=>[X+x,Z+z];
  Object.assign(v,{roads:[],kitPoints:{crossings:[],stops:[],signals:[]},surveyed:{nodes:[],islands:[]},coverage:{},returned:0});
  const line=(id,points,cls,more)=>({id:`rehearsal-${id}`,segment:`rehearsal-${id}`,osm:0,name:'',streetTags:{},surface:'',bridge:false,tunnel:false,level:0,covered:false,indoor:false,construction:false,disused:false,
    link:false,oneway:0,from:0,to:1,cls,service:'',points,box:extent(points),...more});
  // Three streets each way, one of them a main road; a service road and the aisles of a car park.
  for (const [k,z] of [[0,20],[1,118],[2,226]]) v.roads.push(line(`ew${k}`,[at(-190,z),at(-20,z+(k===2?4:0)),at(110,z),at(300,z+3),at(450,z)],k===1?'secondary':'residential',{name:`Rehearsal ${k} Street`}));
  for (const [k,x] of [[0,-20],[1,110],[2,300]]) v.roads.push(line(`ns${k}`,[at(x,-190),at(x,20),at(x,118),at(x,226),at(x,450)],'residential',{name:`Rehearsal ${k} Avenue`}));
  v.roads.push(line('in',[at(200,118),at(200,146),at(200,206)],'service'));
  for (const z of [158,176,194]) v.roads.push(line(`aisle${z}`,[at(150,z),at(200,z),at(262,z)],'service',{service:'parking_aisle'}));
  for (const [k,x] of [[0,48],[1,72]]) v.roads.push(line(`drive${k}`,[at(x,20),at(x,34)],'service',{service:'driveway'}));
  v.paths.push(line('walk',[at(-150,112),at(110,112),at(290,112)],'footway',{subclass:'sidewalk'}),line('trail',[at(118,30),at(170,60),at(240,56),at(290,96)],'path',{surface:'asphalt'}));
  const home=(id,x,z,w,d,kind='house',more)=>v.nearBuildings.push(shape(id,kind,w>13?[at(x,z),at(x+w,z),at(x+w,z+d),at(x+w*.55,z+d),at(x+w*.55,z+d+3),at(x,z+d+3)]:box(X+x,Z+z,w,d),
    {source:'Overture',part:false,sourceYear:2017,hasParts:false,height:0,minHeight:0,levels:0,minLevel:0,subtype:kind==='house'?'residential':'commercial',roofHeight:0,roofDirection:null,facadeColor:'',roofColor:'',name:'',...more}));
  for (let k=0;k<11;k++) {const x=-172+k*24;if (Math.abs(x+20)<18 || Math.abs(x-100)<20) continue;home(`a${k}`,x,34,k%2?16:12,10);home(`b${k}`,x,78,k%3?12:15,11);home(`c${k}`,x,136,14,10);home(`d${k}`,x,190,k%2?11:16,9);home(`e${k}`,x,242,14,11);}
  home('shop',160,210,70,11,'retail',{height:6,name:'Rehearsal Market'});home('office',240,136,22,14,'commercial',{height:11,levels:3});
  v.buildings=v.nearBuildings.filter(b=>{const x=(b.box[0]+b.box[2])/2-X,z=(b.box[1]+b.box[3])/2-Z;return x>=0 && z>=0 && x<TILE && z<TILE;});
  v.built=v.nearBuildings.slice();
  v.parking.push(shape('lot','parking',box(X+140,Z+148,126,56)));
  v.parkingFar=v.parking.slice();
  v.zones.push(shape('homes','residential',box(X-190,Z-190,300,640)),shape('shops','commercial',box(X+130,Z+124,160,100)));
  v.grounds.push(shape('green','park',box(X+118,Z+28,170,82)));v.land.push(shape('green','park',box(X+118,Z+28,170,82)));
  v.playgrounds.push(shape('play','playground',box(X+130,Z+40,22,18)));v.pitches.push(shape('court','pitch',box(X+246,Z+36,24,36),{sport:'tennis'}));
  v.pools.push(shape('pool','pool',box(X+14,Z+62,9,5)));v.woods.push(shape('wood','wood',box(X+176,Z+66,60,40)));v.water.push(shape('pond','pond',[at(-120,270),at(-60,262),at(-40,300),at(-90,318),at(-130,300)]));
  v.places.push({id:'rehearsal-shop',name:'Rehearsal Market',brand:'',wikidata:'',category:'grocery_store',kinds:['retail','grocery_store'],confidence:.95,x:X+195,z:Z+214});
  v.nearBuildings.forEach((b,k)=>{if (b.kind==='house') v.addresses.push({id:`${b.id}-n`,number:String(100+k*2),street:'Rehearsal 1 Street',unit:'',x:(b.box[0]+b.box[2])/2,z:(b.box[1]+b.box[3])/2});});
  v.crossings.push({point:at(110,112),kind:'crossing',tags:{crossing:'marked',highway:'crossing'}});v.stops.push({point:at(104,24),kind:'stop',tags:{highway:'stop'}});v.signals.push({point:at(110,118),kind:'traffic_signals',tags:{highway:'traffic_signals'}});
  return v;
}

/** The photograph of it: rows of RGBA, and infrared, red, green. Lawns, roofs, asphalt with cars in rows, and crowns with their shade. */
function painter(v,crowns) {
  const lots=v.parking,near=new Map(),cell=(x,z)=>`${Math.floor(x/16)},${Math.floor(z/16)}`;
  for (const c of crowns) for (let j=-1;j<=1;j++) for (let i=-1;i<=1;i++) {const k=cell(c.x+i*16,c.z+j*16);(near.get(k) ?? near.set(k,[]).get(k)).push(c);}
  const segments=v.roads.filter(r=>r.service!=='driveway').flatMap(r=>r.points.slice(1).map((b,i)=>[r.points[i],b,r.cls==='secondary'?6.5:r.cls==='service'?3:4.4]));
  return (x,z,grain,out)=>{
    let r=104,g=122,b=82,ir=176;
    for (const p of lots) if (x>p.box[0] && x<p.box[2] && z>p.box[1] && z<p.box[3]) {r=g=b=112;ir=74;const u=(x-p.box[0])%2.7,row=(z-p.box[1])%18;if (row<11 && u<.35) r=g=b=ir=178;else if (row<11 && Math.floor((x-p.box[0])/2.7)%3===0) {r=60;g=66;b=86;ir=52;}}
    for (const [[ax,az],[bx,bz],half] of segments) {
      if (x<Math.min(ax,bx)-half || x>Math.max(ax,bx)+half || z<Math.min(az,bz)-half || z>Math.max(az,bz)+half) continue;
      const l=(bx-ax)**2+(bz-az)**2,t=Math.max(0,Math.min(1,((x-ax)*(bx-ax)+(z-az)*(bz-az))/l)),d=Math.hypot(x-ax-(bx-ax)*t,z-az-(bz-az)*t);
      if (d<half) {r=g=b=d<.2?186:118;ir=78;} else if (d<half+1.4) {r=g=176;b=168;ir=130;}
    }
    for (const q of v.nearBuildings) if (x>q.box[0] && x<q.box[2] && z>q.box[1] && z<q.box[3]) {const lit=z-q.box[1]>(q.box[3]-q.box[1])/2;r=lit?128:92;g=lit?120:86;b=lit?112:82;ir=lit?104:70;}
    for (const c of near.get(cell(x,z)) ?? []) {const d=Math.hypot(x-c.x,z-c.z);if (d<c.radius) {const lit=(x-c.x+z-c.z)/c.radius;r=54+lit*14;g=78+lit*18;b=50+lit*8;ir=150+lit*30;} else if (Math.hypot(x-c.x+2,z-c.z+2)<c.radius) {r*=.55;g*=.55;b*=.6;ir*=.5;}}
    const n=(grain-.5)*22;
    out[0]=r+n;out[1]=g+n;out[2]=b+n;out[3]=ir+n*1.4;
  };
}

/** What the laser met low above the ground, by the metre: cars on every third bay. */
function survey(bounds,[w,n,e,s]) {
  const cols=bounds[2]-bounds[0],rows=bounds[3]-bounds[1],size=cols*rows,layer=()=>new Uint8Array(size);
  const out={bounds,step:1,cols,rows,car:layer(),tall:layer(),bare:layer().fill(6),brush:layer(),rise:layer(),high:layer(),top:layer()};
  for (let z=n;z<s;z++) for (let x=w;x<e;x++) if ((z-n)%18<4 && Math.floor((x-w)/2.7)%3===0) out.car[(z-bounds[1])*cols+x-bounds[0]]=6;
  return out;
}
/** The tile, as the worker has one when all its evidence is in. */
export function madeUpTile() {
  const bounds=tileBounds(TX,TZ),padded=bounds.map((v,i)=>v+(i<2?-HALO:HALO)),vectors=town(bounds),random=rng(4711);
  // The laser survey: a roof over each house, a crown for each tree.
  const canopies=[],ground=(x,z)=>240+x*.012+Math.sin(z/70)*1.6+(x>bounds[0]+230?(x-bounds[0]-230)*.05:0);
  for (let k=0;k<260;k++) {
    const x=padded[0]+random()*(padded[2]-padded[0]),z=padded[1]+random()*(padded[3]-padded[1]),radius=1.8+random()*3.4;
    if (vectors.nearBuildings.some(b=>x>b.box[0]-2 && x<b.box[2]+2 && z>b.box[1]-2 && z<b.box[3]+2)) continue;
    canopies.push({x,z,height:radius*2.4+2,radius,branching:k%4!==0,density:.8,crownBase:2.2,hang:2,area:radius*radius*3.1,habit:[.8,.95],ground:ground(x,z)});
  }
  const paint=painter(vectors,canopies),four=[0,0,0,0],blocks=[],size=288,coarse=new Map();
  const fill=(w,n,span,side,each)=>{for (let j=0,o=0;j<side;j++) for (let i=0;i<side;i++,o+=4) {paint(w+(i+.5)*span/side,n+(j+.5)*span/side,random(),four);each(o);}};
  for (let j=0;j<2;j++) for (let i=0;i<2;i++) {
    const w=i*BLOCK-BLOCK_PAD,n=j*BLOCK-BLOCK_PAD,span=BLOCK+BLOCK_PAD*2,rgb=new Uint8ClampedArray(size*size*4).fill(255),cir=new Uint8ClampedArray(size*size*4).fill(255);
    fill(w,n,span,size,o=>{rgb[o]=four[0];rgb[o+1]=four[1];rgb[o+2]=four[2];cir[o]=four[3];cir[o+1]=four[0];cir[o+2]=four[1];});
    blocks.push({key:`${i},${j}`,bounds:[w,n,w+span,n+span],size,rgb,cir,masked:false,source:'naip',survey:'rehearsal',stamp:'rehearsal',from:'rehearsal',degraded:false});
  }
  {
    const side=COARSE/COARSE_STEP,rgb=new Uint8ClampedArray(side*side*4).fill(255);
    fill(0,0,COARSE,side,o=>{rgb[o]=four[0];rgb[o+1]=four[1];rgb[o+2]=four[2];});
    coarse.set('0,0',{key:'0,0',bounds:[0,0,COARSE,COARSE],size:side,rgb});
  }
  const side=(TILE+2*HALO)/DEM_STEP+1,heights=new Float32Array(side*side);
  for (let j=0;j<side;j++) for (let i=0;i<side;i++) heights[j*side+i]=ground(padded[0]+i*DEM_STEP,padded[1]+j*DEM_STEP);
  const dem={bounds:padded,side,step:DEM_STEP,heights,source:'rehearsal',errors:[],missing:0,fine:null},imagery=imagerySampler(blocks);
  const roofs=Object.fromEntries(vectors.nearBuildings.map((b,k)=>{
    const [w,n,e,s]=b.box,x=(w+e)/2,z=(n+s)/2,y=ground(x,z),flat=b.kind!=='house',slope=flat?0:.4,eave=flat?b.height-1:2.8+(k%2)*2.6,ridge=eave+slope*(s-n)/2;
    return [b.id,{ground:y,eave,ridge,p95:ridge,eaveY:y+eave,ridgeY:y+ridge,shape:flat?'flat':'pitched',flat,axis:0,pitch:Math.atan(slope)*180/Math.PI,cells:null,dots:null,confidence:.8,points:400,treeCover:0,fitted:.9,
      planes:flat?[{a:0,b:0,c:y+eave,area:b.area,pitch:0,azimuth:null,polygon:b.outer,points:400}]:[[1,n,z],[-1,z,s]].map(([d,z0,z1])=>({a:0,b:d*slope,c:y+ridge-d*slope*z,area:(e-w)*(s-n)/2,pitch:21.8,azimuth:d>0?0:180,polygon:box(w,z0,e-w,z1-z0),points:200}))}];
  }));
  return {key:`${TX},${TZ}`,tx:TX,tz:TZ,took:{},degraded:[],lacks:[],photos:'',bounds,padded,origin:{centerLat:41,centerLon:-93,mPerDegLat:111050,mPerDegLon:84100,name:'',street:'',tile0:[0,0]},seed:4711,region:regionAt(41,-93,240),
    vectors,crops:null,dem,rawHeight:latticeSampler(dem),far:ground,imageryBlock:blocks[0],imageBlocks:blocks,imagery,evidence:createEvidence({imagery,coarse,shapes:new Map(),height:ground,around:null}),decisions:{},exposure:null,still:new Map(),housing:null,
    lidar:{project:'rehearsal',year:2019,canopies:canopies.filter(c=>c.x>=bounds[0] && c.x<bounds[2] && c.z>=bounds[1] && c.z<bounds[3]),roofs,towers:{},grounds:{},sheds:[],pumps:[],wires:[],vehicles:survey(padded,vectors.parking[0].box),stats:{points:200000,density:2,trusted:{vegetation:true,buildings:true},absentBuildings:[],classes:{}}},
    buildingPlan:null,stage:0,cdl:null,land:null,evergreen:null,scrub:null,cropBoundaries:[],wholeFields:new Map()};
}

/**
 * Builds the town as load() (worker.js) builds a tile, in the same pieces, behind everything else that wants the turn. over(): someone has
 * asked for a real place; what is left of the town is dropped then. Resolves to whether it was finished.
 */
export async function rehearse({kits,steps,finish,turns,over}) {
  const job={priority:()=>Infinity};
  // The street engine and the rock are read from files; nothing else is asked of anyone.
  for (const kit of kits) if (kit.name==='streets' || kit.name==='rock') await kit.evidence();
  if (over()) return false;
  await turns.take(job);
  let spent=performance.now();
  const rest=async()=>{
    if (performance.now()-spent<PIECE) return over();
    await turns.pause(job);
    spent=performance.now();
    return over();
  };
  try {
    const tile=madeUpTile();
    if (await rest()) return false;
    for (const kit of kits) if (kit.plan) {kit.plan(tile);if (await rest()) return false;}
    const ground=steps(tile);
    let out;
    for (;;) {
      const {done,value}=ground.next();
      if (done) {out=value;break;}
      if (await rest()) return false;
    }
    for (const kit of kits) if (kit.generate) {
      const part=kit.generate(tile);
      out.meshes.push(...(part.meshes ?? []));
      if (await rest()) return false;
    }
    finish(out.meshes.filter(Boolean),tile);
    return true;
  } finally {turns.give(job);}
}
