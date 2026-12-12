import {entry,range,choice,toggle,words,instance,packets} from './descriptor.js';
import {rectangle,road,frame,site,emptyRecipe,recipePreview} from './sample-site.js';
import {FENCES,runFence} from '../../gen/recreation/fence.js';
import {POOL_SHAPES} from '../../gen/yards/plan.js';
import {planPool} from '../../gen/recreation/plan-pool.js';
import {assembleYards} from '../../gen/yards/assemble.js';
import {Build} from '../../gen/recreation/builder.js';
import {assembleDock} from '../../gen/water/docks.js';
import {generateGround} from '../../gen/ground/index.js';
import {planWater} from '../../gen/water/plan.js';
import {waterMeshes} from '../../gen/water/surface.js';
import {SHAPE} from '../../gen/water/kinds.js';
import {EDGE} from '../../gen/water/shore.js';
import {COVER} from '../../gen/ground/cover.js';
import {planBuilding} from '../../gen/vegetation/plan-beds.js';

const m=(key,label,min,max,d,set='observed')=>range(key,label,min,max,.1,d,'m',set);
const colour={wood:['cedar','weathered','brown'],chain:['galv','black','green'],block:['block','stucco'],iron:['black'],rail:['weathered'],vinyl:['white'],picket:['white'],backstop:['galv'],cage:['galv']};
const heights={chain:[1.2,1.5,1.8,1.83,2.4,3.05],wood:[.75,1.83],vinyl:[1.07,1.83],iron:[1.37,1.5],rail:[1.1,1.35],backstop:[5.5,7]};
const hex={cedar:'#8f6d4f',weathered:'#857a6d',brown:'#7d6046',galv:'#9aa0a2',black:'#1d1f21',green:'#1d3d2d',block:'#a79a88',stucco:'#c2ad8d',white:'#dcdad3'};
const yard=(id,name,what,src,options,draw,fixed=[])=>entry({id:'land.'+id,family:'Yards and water',name,what,source:src.map(s=>'src/gen/'+s),evidence:['Mapped outlines, aerial colour and shape, and neighbouring buildings.'],options,draw,fixed});
const fences=Object.entries(FENCES).map(([s,{panel,height}])=>{
  const tones=colour[s],opts=[m('length','Fence length',5,24,12,'map'),heights[s]?choice('height','Fence height',heights[s].map(value=>({value,label:value+' m'})),'context',height):m('height','Fence height',height*.6,height*1.5,height,'manual'),toggle('gate','Gate opening',false,'context')];
  if(tones.length>1) opts.push(choice('colour','Fence colour',tones.map(value=>({value,label:words(value)+' '+hex[value]})),'seeded'));
  return yard('fence.'+s,words(s)+' fence','Posts divide the run evenly between corners and gates.',['recreation/fence.js:5','recreation/assemble.js:55','yards/fences.js:14'],opts,o=>recipePreview({...emptyRecipe(),fences:[runFence({points:[[-o.length/2,0],[o.length/2,0]],style:s,height:o.height,colour:o.colour ?? tones[0],gate:o.gate?{at:.5,width:1.3}:null})]}),
    ['Usual height '+height+' m. Target spacing '+panel+' m. Actual spacing rounds to whole panels.',...(tones.length===1?['Finish '+tones[0]+' '+hex[tones[0]]+'.']:[])]);
});
const pools=[false,true].map(pub=>yard(pub?'publicPool':'yardPool',pub?'Public swimming pool':'In-ground yard pool','Pool shell, water, coping, apron and poolside equipment.',['yards/plan.js:10','recreation/plan-pool.js:44','water/pools.js:10'],
  [choice('shape','Pool outline',Object.keys(POOL_SHAPES).map((value,i)=>({value,label:['Rectangle','Roman ends','Oval','Kidney','Free-form'][i]})),'observed'),m('length','Length',pub?16:5,pub?50:14,pub?25:9),m('width','Width',pub?6:2.8,pub?25:7,pub?12:4),
    m('apron','Apron width',pub?2.4:1.1,pub?7:2.6,pub?3.5:2.3),toggle('chairs','Poolside furniture',true,'context'),...(pub?[toggle('fence','Perimeter fence',true,'context')]:[])],
  o=>recipePreview(planPool({id:'pool',ring:POOL_SHAPES[o.shape].map(([x,z])=>[x*o.length/2,z*o.width/2]),isPublic:pub,apron:{width:o.apron,l:150},region:site().region,fence:o.fence ?? false,furnish:o.chairs})),
  [pub?'Rectangular lap pools longer than 21 m and wider than 9 m get one lane per 2.2 m of width.':'Cold-region round above-ground pools use a separate round wall and steps, radius 1.8 to 4.2 m.']));
export const landscapes=[...fences,...pools,
  yard('patio','Patio','Paved seating area beside a house.',['yards/plan.js:60','recreation/assemble.js:11'],[choice('finish','Paving',['concrete','pavers','brick','flagstone'],'observed'),m('width','Width',3,5.2,4),m('depth','Depth',2.8,4.2,3.2)],
    o=>recipePreview({...emptyRecipe(),regions:[{...rectangle(o.width,o.depth),finish:o.finish,kind:'patio'}]})),
  yard('deck','Yard deck','Raised timber deck with steps and a rail on three sides.',['yards/plan.js:60','yards/assemble.js:15'],[m('width','Width',3,5.2,4),m('depth','Depth',2.8,4.2,3.2),m('height','Deck height',.35,.7,.5,'seeded'),choice('stain','Board stain',['weathered','brown'],'seeded')],
    o=>packets(assembleYards([{...emptyRecipe(),cages:[],decks:[{frame:frame(o.depth,o.width),hu:o.depth/2,hv:o.width/2,height:o.height,stain:o.stain}]}],site()))),
  yard('screenRoom','Pool screen enclosure','A screened frame follows the private pool apron.',['yards/plan.js:166','yards/assemble.js:48'],[m('length','Length',6,16,9),m('width','Width',4,9,6),toggle('attached','Against house',false,'context')],
    o=>packets(assembleYards([{...emptyRecipe(),decks:[],cages:[{frame:frame(o.length,o.width),u0:-o.length/2,u1:o.length/2,v0:-o.width/2,v1:o.width/2,attached:o.attached}]}],site()))),
  yard('dock','Dock or pier','Deck, side boards and piles follow the mapped or measured centreline.',['water/docks.js:100','water/docks.js:195'],[choice('style','Dock style',['plain','metal','public','ocean'],'context'),m('length','Length',5,24,14),m('width','Deck width',1.25,4,1.5),m('rise','Height above water',.42,5.4,.55,'context'),toggle('rail','Handrails',false,'context')],
    o=>{const build=new Build(),instances=[];assembleDock({...o,x:0,z:0,points:[[-o.length/2,0],[o.length/2,0]],id:'dock'},{tile:site(),plan:{level:()=>0,distance:()=>-1,bed:()=>-1.6},build,put:p=>instances.push(instance(p.kind,p)),collide:()=>{}});return {meshes:[build.packet('waterDock')],instances};}),
  yard('water','Open water','The mapped water class controls depth, bank rounding, waves and current.',['water/kinds.js:10','water/plan.js:21','water/surface.js:12'],[choice('kind','Water kind',['pond','lake','river','stream','canal','bay','ocean','basin'].map(value=>({value,label:words(value)+' ('+SHAPE[value].deep+' m deep)'})),'map'),m('width','Water width',12,40,22)],
    o=>{
      const t=site(64);
      // Leave open sea beyond the preview. Closing all four sides inside
      // the sample correctly makes the water planner infer a sheltered bay.
      const body=o.kind==='ocean'?rectangle(1800,900,0,450-o.width):rectangle(o.kind==='lake'?90:46,o.width);
      t.vectors.water=[{...body,kind:o.kind}];
      const p=planWater(t),height=(x,z)=>p.carve(x,z,0,100);
      return {meshes:waterMeshes(t,p,{height,base:height,normal:(x,z,out)=>{if(out)out[1]=1;}}),instances:[]};
    },['Pools use a separate shell. Unnamed ponds wider than 230 m become lakes. Mapped lakes under 70 m become ponds.']),
  yard('shore','Shoreline','The water planner samples each 8 m stretch of bank, then carves its slope and lays the adjacent water bed.',['water/shore.js:11','water/plan.js:51'],[choice('edge','Bank material',Object.entries(EDGE).filter(([k])=>!/^(none|bare|wild|quay)$/.test(k)).map(([value,v])=>({value,label:words(value)+' / '+v.cover+', '+v.bare+' m bare, slope '+v.slope})),'observed')],o=>shore(o.edge),['The sample shows the bank profile. Bare, wild and quay banks come from the photograph and the pavement beside the water. Adjacent cover textures require the terrain renderer.']),
  yard('cover','Ground cover','The terrain material blends packed cover weights across a tile. The catalogue mesh packet has no terrain weight textures.',['ground/cover.js:8','ground/cover.js:222'],[choice('cover','Ground cover',COVER,'observed')]),
  yard('grass','Grass','Blades follow the camera and sample a live height and cover texture. The catalogue has a fixed sample tile.',['vegetation/grass.js:8','vegetation/grass.js:81'],[choice('quality','Grass detail',['low','balanced','high'],'manual')],null,['Near/far radii in metres: low 9/28, balanced 13/40, high 17/52. Blades per patch: 2200/1100, 3600/1800, 5200/3000.']),
  yard('beds','Foundation planting bed','A row of plants follows the outer walls with a gap for the door.',['vegetation/plan-beds.js:48'],[m('length','Wall length',12,24,16),choice('climate','Planting climate',['cold','arid','tropic','warm'],'region')],
    o=>{const t=site(),instances=[];t.vectors.roads=[road([[-24,-13],[24,-13]])];t.region={arid:o.climate==='arid',warm:o.climate==='warm',biome:o.climate==='tropic'?'florida':'midwest'};planBuilding(t,{free:()=>true},null,rectangle(o.length,8,1,0), (k,x,z,p)=>instances.push(instance('veg:'+k,{...p,x,z})),[]);return {meshes:[],instances};},['Rows every 1.45 to 1.95 m. Grass rows every 1.15 m. Up to 60 plants per building.']),
  yard('hedge','Clipped hedge','A row of hedge plants runs along the wall.',['vegetation/plan-beds.js:84'],[range('count','Plants',2,24,1,8,'','context'),range('height','Height multiplier',.8,1.15,.01,1,'','seeded')],o=>({meshes:[],instances:Array.from({length:o.count},(_,i)=>instance('veg:hedge',{x:(i-(o.count-1)/2)*1.1,sy:o.height,sz:.9}))}),['Plant centres 1.1 m apart, depth multiplier 0.9.'])
];
function shore(edge) {
  const t=site(24),r=rectangle(36,16),patch=rectangle(60,40);
  t.vectors.water=[{...r,kind:edge==='rock'?'basin':edge==='mud'?'stream':'pond'}];
  if(edge==='beach')t.vectors.sand=[patch];
  if(edge==='marsh')t.vectors.wetland=[patch];
  if(edge==='wall')t.vectors.landmarks=[{kind:'seawall',points:[...r.outer,r.outer[0]],box:r.box}];
  if(edge==='lawn')t.vectors.nearBuildings=[{...rectangle(8,7,0,19),minHeight:0,height:5,kind:'house'}];
  const out=packets(generateGround(t));
  return {meshes:out.meshes.filter(m=>['water','ground','bed'].includes(m.material)),instances:[]};
}
