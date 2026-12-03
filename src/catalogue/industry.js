import {specs,paints,sizes,sizeKind,usual,liveries,workPaint} from '../gen/industry/spec.js';
import {piece,vehicleSlot} from '../gen/industry/recipe.js';
import {substationParts,stationGravel} from '../gen/industry/plan.js';
import {platformParts} from '../gen/rails/platforms.js';
import {consist} from '../gen/rails/stock.js';
import {runFence} from '../gen/recreation/fence.js';
import {surfaceAttributes} from '../gen/recreation/assemble.js';
import {meshRegion,surfacePacket} from '../gen/ground/mesh.js';
import {rectFrame,region} from '../gen/recreation/geometry.js';
import {assembleIndustry} from '../gen/industry/assemble.js';

const names={fleet:'Freight and fleet yards',freight:'Freight rail',station:'Passenger rail',utility:'Utility yards',works:'Extraction and construction'};
const evidence={
  fleet:['Aerial colour, width and length of each roof and the spacing of its neighbours','Mapped industrial, school, depot, storage or loading context'],
  freight:['A continuous car-width body contrasts with the ballast on both sides','Mapped service track or interior track in a parallel yard ladder'],
  station:['Mapped station platform beside a track, or a paved strip beside a mapped rail station'],
  utility:['Mapped electrical facility or treatment works','Basin outlines and dark water, or banks of repeated channels in rectangular mapped reservoirs'],
  works:['Mapped quarry, works or construction enclosure','Terrain relief, nonvegetated surface and the material colour family'],
};
const range=(key,label,min,max,step,value,set='manual',unit='m')=>({key,label,type:'range',min,max,step,unit,default:value,set});
const count=(value,max=12)=>range('count','Count',1,max,1,value,'observed','');
const choice=(key,label,values,value,set='manual')=>({key,label,type:'choice',choices:values.map(v=>({value:v,label:specs[v]?.name ?? v})),default:value,set});
const colour=(value='grey',key='colour',set='observed')=>choice(key,key==='door'?'Door colour':key==='roof'?'Roof colour':'Finish colour',Object.keys(paints),value,set);
const toggle=(key,label,value,set)=>({key,label,type:'toggle',default:value,set});
const optionsOf=arr=>Object.fromEntries(arr.map(o=>[o.key,o.default]));
const tile={bounds:[-2000,-2000,2000,2000],height:()=>0,rawHeight:()=>0,surfaceAt:()=> 'ground'};
function preview(parts,fences=[]) {
  const out=assembleIndustry(tile,parts,fences);
  return {meshes:out.meshes,instances:out.instances.flatMap(p=>Array.from({length:p.count},(_,k)=>{
    const [x,y,z,yaw,sx,sy,sz,variant,r,g,b,extra]=p.data.slice(k*12,k*12+12);
    return {kind:p.kind,x,y,z,yaw,scale:[sx,sy,sz],variant,tint:[r,g,b],extra};
  }))};
}
const source={fleet:'src/gen/industry/fleet-models.js',freight:'src/gen/rails/freight-models.js',station:'src/gen/rails/platforms.js',
  utility:'src/gen/industry/site-models.js',works:'src/gen/industry/works-models.js'};
function entry(id,name,group,what,kinds,options,build,src=source[group]) {
  return {id,name,family:names[group],what,kinds:[...new Set(kinds.flatMap(k=>(sizes(k) ?? [specs[k].l]).map(l=>sizeKind(k,l))))],isNew:true,evidence:evidence[group],
    source:[src],options,fixed:[],preview:o=>build({...optionsOf(options),...o})};
}
const freight=Object.values(specs).filter(s=>s.group==='freight' && sizes(s.key)).map(s=>s.key);
const fleets=['dryVan','reefer','flatbed','chassis','tanker','container','schoolBus','transitBus','rv','boat','cargoVan'];
function straight(key,x,z,o) {
  return consist(key,d=>({x,z:z+d,y:0,yaw:0}),o);
}
function single(s) {
  const freightCar=freight.includes(s.key),fleet=fleets.includes(s.key);
  const opts=[workPaint[s.key]?choice('colour','Finish colour',workPaint[s.key],usual[s.key],'seeded'):colour(usual[s.key] ?? 'white')];
  if (s.key==='container') opts.push(choice('length','Length',['6.06','12.19'],'12.19','observed'),range('stack','Stack height',1,3,1,1,'observed','tiers'));
  else if (fleet || freightCar) opts.push(choice('length','Body length (m)',sizes(s.key).map(String),String(s.l),'observed'));
  else if (s.key!=='truck') opts.push(range('length','Length',s.l*.7,s.l*1.3,.05,s.l));
  if (s.key==='dryVan' || s.key==='reefer') opts.push(colour('grey','door','seeded'),choice('doorStyle','Rear closure',['swing','roll'],'swing','seeded'),toggle('cooling','Refrigeration unit',s.key==='reefer','observed'));
  if (s.key==='locomotive' || /Bus|rv|cargoVan/.test(s.key)) opts.push(choice('band','Livery band',s.key==='schoolBus'?['black','navy','white']:['navy','white','green','black'],'black','seeded'));
  if (s.key==='boxcar') opts.push(toggle('wear','Faded side lettering',false,'seeded'));
  if (s.key.endsWith('Hopper')) opts.push(range('bays','Discharge bays',2,4,1,3,'observed',''));
  if (['wellCar','gondola','openHopper'].includes(s.key)) opts.push(toggle('load','Carry a container',true,'observed'));
  if (s.key==='pile' || s.key==='windrow' || s.key==='clarifier' || s.key==='digester') opts.push(range('width','Diameter or base width',s.w*.5,s.w*2,.25,s.w,'observed'),range('height','Height',s.h*.5,s.h*1.9,.05,s.h,'observed'));
  return entry(s.kind,s.name,s.group,s.name+' at its surveyed position.',[s.key,...(freightCar?['truck']:[]),...(s.key==='wellCar'?['container']:[]),...(s.key.endsWith('Hopper')?['hopperBay']:[]),...(s.key==='boxcar'?['wearPatch']:[]),...(['gondola','openHopper'].includes(s.key)?['bulkLoad']:[]),...(['dryVan','reefer'].includes(s.key)?['doors','rollDoor','reeferUnit']:[])],opts,o=>{
    const custom={colour:o.colour,variant:liveries[o.band] ?? 11,l:Number(o.length ?? s.l),w:o.width ?? s.w,h:o.height ?? s.h,door:o.door,doorStyle:o.doorStyle,cooling:o.cooling,bays:o.bays,wear:o.wear,stack:o.stack};
    return preview(freightCar?straight(s.key,0,0,{...custom,length:custom.l,band:custom.variant,load:o.load}):
      fleet?vehicleSlot(s.key,0,0,0,custom):[piece(s.key,0,0,0,{...custom,sy:s.key==='truck' || s.key==='dropLine'?0:custom.h/s.h})]);
  });
}
const row=entry('industry.fleetRow','Fleet and intermodal row','fleet','Only occupied slots receive a body.',fleets,
  [choice('form','Fleet type',fleets.filter(k=>k!=='container'),'dryVan','context'),range('scale','Body length fraction',.82,1.08,.02,1,'observed',''),count(6),range('pitch','Slot pitch',2.8,8,.1,3.7,'observed'),
    choice('occupied','Occupied slots',['all','alternate','except middle'],'except middle','observed'),colour('white'),colour('grey','door','seeded'),
    choice('doorStyle','Rear closure',['swing','roll'],'swing','seeded')],o=>{
    const parts=[];
    for (let i=0;i<o.count;i++) if (o.occupied==='all' || (o.occupied==='alternate'?i%2===0:i!==Math.floor(o.count/2)))
      parts.push(...vehicleSlot(o.form,(i-(o.count-1)/2)*o.pitch,0,0,{...o,l:specs[o.form].l*o.scale}));
    return preview(parts);
  },'src/gen/industry/plan.js');
const containerRow=entry('industry.containerRow','Stacked container row','fleet','ISO boxes on a loading pad.',['container'],
  [count(5),range('stack','Container tiers',1,3,1,2,'observed','tiers'),colour('red'),choice('length','Box length (m)',['6.06','12.19'],'12.19','observed')],
  o=>preview(Array.from({length:o.count},(_,i)=>vehicleSlot('container',0,(i-(o.count-1)/2)*(Number(o.length)+.24),0,
    {l:Number(o.length),stack:o.stack,colour:o.colour})).flat()));
const train=entry('industry.consist','Standing freight cut','freight','Bodies and separate trucks follow the track through the yard.',[...freight,'truck','container'],
  [choice('form','Car type',['mixed',...freight],'mixed','context'),count(4,9),range('gap','Coupler gap',.12,3.5,.05,.23,'observed'),
    colour('red'),toggle('load','Load intermodal cars',true,'observed'),choice('band','Locomotive band',['white','navy','green'],'white','seeded')],o=>{
    const keys=Array.from({length:o.count},(_,i)=>o.form==='mixed'?['locomotive','boxcar','wellCar','coveredHopper'][i%4]:o.form);
    let z=-keys.reduce((sum,k)=>sum+specs[k].l+o.gap,0)/2;
    return preview(keys.flatMap(k=>{const l=specs[k].l;z+=l/2;const parts=straight(k,0,z,{...o,band:liveries[o.band]});z+=l/2+o.gap;return parts;}));
  },'src/gen/rails/stock.js');
const platform=entry('industry.stationPlatform','Furnished station platform','station','Raised boarding edge, shelter, lights and end ramps.',
  ['platform','island','ramp','canopy','bench','lamp','shelter','stationSign'],[range('length','Length',48,220,2,110,'map'),range('width','Width',2.4,10,.1,4,'map'),
    range('height','Boarding height',.2,1.22,.02,.24,'map'),toggle('island','Island platform',false,'context'),range('share','Canopy share',0,.9,.05,.4,'map',''),
    choice('finish','Platform finish',['concrete','dark'],'concrete','map'),colour('steel','roof','seeded')],o=>{
    const n=Math.ceil(o.length/12),l=o.length/n;
    return preview(Array.from({length:n},(_,i)=>platformParts({...o,x:0,z:(i-(n-1)/2)*l,yaw:0,w:o.width,l,i,n,end:i===0?-1:i===n-1?1:0,
      canopy:Math.abs((i+.5)/n-.5)<o.share/2,name:'Station'})).flat());
  });
const substation=entry('industry.switchyard','Fenced electrical switchyard','utility','Transformer banks and bus bays face an incoming line.',
  ['portal','busBay','breaker','transformer','controlHouse'],[range('bays','Longitudinal bays',2,7,1,4,'map',''),range('transformers','Transformers',1,4,1,2,'context',''),
    choice('voltage','Voltage class',['34000','115000','345000'],'115000','map')],o=>{
    const half=o.bays*7.5+6,outer=[[-16,-half],[16,-half],[16,half],[-16,half]],site={outer,holes:[]},frame=rectFrame(outer);
    const parts=substationParts({site,frame,voltage:Number(o.voltage)},o);
    const out=preview(parts,[runBoundary(outer)]),pad=surfacePacket(meshRegion(region(site),tile.bounds,8),'recSurface',{height:tile.height,normal:()=>{}});
    if (pad) out.meshes.push(Object.assign(pad,surfaceAttributes(stationGravel,pad.position.length/3)));
    return out;
  },'src/gen/industry/plan.js');
const runBoundary=outer=>runFence({points:[...outer,outer[0]],style:'chain',height:2.48,gate:{at:.12,width:5.7}});
const works=entry('industry.materialYard','Stockpile and handling equipment','works','Aggregate bays, stockpiles and loading equipment.',
  ['pile','windrow','loader','dumpTruck','excavator'],[count(3,6),choice('profile','Pile profile',['pile','windrow'],'pile','observed'),
    range('radius','Pile radius',3,12,.25,6,'observed'),range('height','Pile height',1,7,.1,3.6,'observed'),
    choice('material','Material',['sand','gravel','salt','soil','mulch','coal'],'gravel','observed'),choice('machine','Machine',['loader','dumpTruck','excavator'],'loader','context'),colour('yellow')],o=>{
    const parts=Array.from({length:o.count},(_,i)=>piece(o.profile,(i-(o.count-1)/2)*(o.radius*2+2),0,0,{w:2*o.radius,l:o.radius*(o.profile==='pile'?2:3),h:o.height,colour:o.material}));
    parts.push(piece(o.machine,0,o.radius*1.6+5,Math.PI/2,{colour:o.colour}));
    return preview(parts);
  });
const plant=entry('industry.treatmentPlant','Treatment basin bank','utility','Clarifiers, settling channels or covered digesters in a treatment works.',
  ['clarifier','aeration','digester','pipeRack'],[choice('form','Process vessel',['clarifier','aeration','digester'],'clarifier','observed'),
    count(2,6),range('diameter','Tank width',8,40,.5,22,'observed'),range('rim','Rim or shell height',.55,8,.05,1.4,'observed'),
    toggle('rack','Service pipe rack',false,'context')],o=>{
    const p=Array.from({length:o.count},(_,i)=>piece(o.form,(i-(o.count-1)/2)*(o.diameter+5),0,0,{w:o.diameter,l:o.diameter*(o.form==='aeration'?1.9:1),h:o.rim}));
    if (o.rack) p.push(piece('pipeRack',0,o.diameter+3,Math.PI/2,{l:o.count*(o.diameter+5)}));
    return preview(p);
  });
export const industry=[...Object.values(specs).map(single),row,containerRow,train,platform,substation,works,plant];
