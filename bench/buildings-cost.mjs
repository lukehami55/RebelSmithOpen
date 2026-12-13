// Offline worker benchmark. No fetches, decoding, GPU work or fixture construction in the clock.
// Run with node bench/buildings-cost.mjs [measured iterations] [baseline tree].
// For alternating A/B measurements copy this script to the baseline's bench/ first.
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {regionAt} from '../src/core/region.js';
import {transferables} from '../src/core/packets.js';
import {foldNear} from '../src/core/fold.js';
import {imagerySampler} from '../src/data/imagery.js';
import {planBuildings,generateBuildings} from '../src/gen/buildings/index.js';
import {island} from '../src/gen/buildings/fuel.js';
import {Sink} from '../src/gen/buildings/mesh.js';

const size=516,rgb=new Uint8Array(size*size*4),cir=new Uint8Array(rgb.length);
for (let i=0;i<rgb.length;i+=4) {
  const v=106+(i>>2)%39;
  rgb[i]=v+4;rgb[i+1]=v;rgb[i+2]=v-6;
  cir[i]=i%23<3?185:104;cir[i+1]=v;
}
const photo={key:'0,0',bounds:[-2,-2,514,514],size,rgb,cir};
const rect=(x,z,w,d)=>[[x,z],[x+w,z],[x+w,z+d],[x,z+d]];
const ground=(x,z)=>100+.012*x+.006*z;
function fixture(mode) {
  const buildings=[],roofs={},places=[],roads=[];
  const add=(kind,x,z,w,d,height,brand)=>{
    const id='b'+buildings.length,outer=rect(x,z,w,d);
    buildings.push({id,kind,outer,box:[x,z,x+w,z+d],area:w*d,holes:[],height,levels:0,minHeight:0,part:false});
    if (brand) places.push({id:'p'+id,x:x+w/2,z:z+d/2,name:brand,brand,confidence:.97,kinds:[],category:kind==='roof'?'gas_station':'restaurant'});
    if (mode!=='survey') return;
    const y=ground(x+w/2,z+d/2),eave=height-2,ridge=eave+d/4,pitch=Math.atan(.5)*180/Math.PI;
    const planes=[.5,-.5].map(b=>({polygon:rect(x,b>0?z:z+d/2,w,d/2),a:0,b,c:y+ridge-b*(z+d/2),area:w*d/2,pitch}));
    roofs[id]={ground:y,eave,ridge,p95:ridge,points:350,axis:0,pitch,flat:false,confidence:.9,planes};
  };
  for (let row=0;row<4;row++) {
    const z=8+row*60;
    roads.push({id:'r'+row,cls:'residential',service:'',points:[[0,z],[256,z]],box:[0,z,256,z],bridge:false,level:0});
    if (mode==='mixed') {
      for (let k=0;k<4;k++) {
        const i=row*4+k,kind=['retail','retail','retail','roof','office','apartments','garage','industrial','church','parking','school','hotel','civic','barn','terrace','supermarket'][i];
        add(kind,15+k*61,z+12,i<4?22:34,i<4?16:24,i===4?75:i<4?5:9,['Taco Bell','Caribou Coffee',"McDonald's",'Holiday'][i]);
      }
    } else for (let k=0;k<8;k++) add('house',8+k*31,z+10,15+k%4,10+k%3,5+k%3);
  }
  const vectors=Object.fromEntries('paths rails water streams woods land zones parking pitches pools playgrounds farmland wetland sand golf crossings stops signals treeRows landmarks trees addresses'.split(' ').map(k=>[k,[]]));
  return {bounds:[0,0,256,256],padded:[-64,-64,320,320],origin:{},seed:1,region:regionAt(45,-93),
    vectors:{...vectors,buildings,nearBuildings:buildings,roads,places},height:ground,rawHeight:ground,surfaceAt:()=>'ground',clearance:()=>12,
    imagery:mode==='survey'?imagerySampler([photo]):null,lidar:mode==='survey'?{roofs}:null};
}
function forecourt(tile) {
  const sink=new Sink();
  sink.own('b:roof','metal');
  for (let i=0;i<6;i++) {
    island(sink,{x:i*8,z:0,angle:i*.39,length:11,width:1.2,bin:1.07,pumps:[-3.52,3.52]},tile,null,'b:roof:p'+i,1+i,1+2*i);
  }
  return sink.output();
}
export function run(mode) {
  const fuel=mode==='pumps',tile=fuel?{height:()=>10}:fixture(mode),a=performance.now();
  if (!fuel) tile.buildingPlan=planBuildings(tile);
  const b=performance.now(),out=fuel?forecourt(tile):generateBuildings(tile),c=performance.now();
  if (out.meta?.errors.length) throw Error(out.meta.errors.join('\n'));
  const triangles=out.meshes.reduce((s,p)=>s+p.index.length/3,0);
  const d=performance.now();
  foldNear(out.meshes);
  const e=performance.now();
  return {plan:b-a,mesh:c-b,fold:e-d,total:c-a+e-d,triangles,packets:out.meshes.length,
    bytes:transferables([out.meshes,out.instances]).reduce((s,b)=>s+b.byteLength,0),
    buildings:tile.buildingPlan?.buildings.length ?? 0,pumps:out.colliders.filter(c=>c.kind==='pump').length};
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const repeats=Number(process.argv[2] ?? 35),results={};
  if (!(repeats>=1 && Number.isInteger(repeats))) throw Error('Expected a positive iteration count');
  const builds={current:run};
  if (process.argv[3]) builds.baseline=(await import(pathToFileURL(resolve(process.argv[3],'bench/buildings-cost.mjs')))).run;
  for (const mode of ['mixed','houses','survey','pumps']) {
    const order=Object.keys(builds),times={current:[],baseline:[]};
    for (let i=-24;i<repeats;i++) {
      for (const label of order) {
        const sample=builds[label](mode);
        if (i>=0) times[label].push(sample);
      }
      order.reverse();
    }
    for (const label of Object.keys(builds)) {
      const rows=times[label];
      results[mode+' '+label]=Object.fromEntries(Object.keys(rows[0]).map(k=>[k,+rows.map(q=>q[k]).sort((a,b)=>a-b)[repeats>>1].toFixed(3)]));
    }
  }
  console.log('Medians in ms, raw triangles before folding, transferred mesh and instance bytes');
  console.table(results);
}
