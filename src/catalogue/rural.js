import {CROP_BEDS,bedLength} from '../gen/vegetation/crop-forms.js';
import {applyTraits,TRAITS} from '../gen/rural/traits.js';
import {MeshBuilder} from '../core/packets.js';
import {surfaceAttributes} from '../gen/recreation/assemble.js';
import {linear} from '../gen/recreation/palette.js';
import {Build} from '../gen/recreation/builder.js';
import {assembleDock} from '../gen/water/docks.js';
import {HEIGHT,SPACING} from '../gen/rural/read-field.js';
import {planField,planPivot} from '../gen/rural/plan-field.js';
import {planCemetery} from '../gen/rural/plan-cemetery.js';
import {planAir} from '../gen/rural/plan-air.js';
import {planShore} from '../gen/rural/plan-shore.js';
import {planMinor} from '../gen/rural/plan-sites.js';
import {assembleRural} from '../gen/rural/assemble.js';
import {area,at,rect} from '../gen/rural/layout.js';

const range=(key,label,min,max,step,value,unit='',set='observed')=>({key,label,type:'range',min,max,step,default:value,unit,set});
const choice=(key,label,values,d=values[0],set='map')=>({key,label,type:'choice',choices:values.map(value=>({value,label:value})),default:d,set});
const angle=range('direction','Bearing',0,350,5,0,'deg'),scale=range('size','Size',.65,1.5,.05,1,'','manual');
const rad=o=>(180-o.direction)*Math.PI/180;
const family='Fields and rural sites',src='src/gen/rural/';
const ground={bounds:[-2400,-2400,2400,2400],height:()=>0,rawHeight:()=>0,surfaceAt:()=> 'ground',vectors:{},region:{}};
const entry=(id,name,what,kinds,evidence,source,options,preview)=>({id:'rural.'+id,kinds:kinds.map(k=>k.includes('.') || k.startsWith('veg:')?k:'rural.'+k),family,name,what,evidence,source:[src+source],isNew:true,options,fixed:[],preview});
const colors={marble:[1,1,.98],granite:[.36,.39,.40],rose:[.55,.36,.34]};
const stoneChoice=choice('stone','Stone',['marble','granite','rose'],'granite','seeded');
const shape=(w,l,yaw=0)=>area(rect(0,0,yaw,w,l));
function slab(p,finish) {
  const m=new MeshBuilder('recSurface');
  const [a,b,,d]=p.outer,w=Math.hypot(a[0]-b[0],a[1]-b[1]),l=Math.hypot(a[0]-d[0],a[1]-d[1]);
  const cols=Math.max(1,Math.ceil(w/15)),rows=Math.max(1,Math.ceil(l/24));
  const point=(i,j)=>[a[0]+(b[0]-a[0])*i/cols+(d[0]-a[0])*j/rows,0,a[1]+(b[1]-a[1])*i/cols+(d[1]-a[1])*j/rows];
  for (let j=0;j<rows;j++) for (let i=0;i<cols;i++) m.quad(point(i,j+1),point(i+1,j+1),point(i+1,j),point(i,j));
  return Object.assign(m.packet(),surfaceAttributes(finish,m.count));
}
function packets(r,flats=[]) {
  const tile={...ground},o=assembleRural(tile,[r]);
  o.meshes.unshift(...flats.map(f=>slab(f.shape,f.finish)));
  if (r.dock) {
    const build=new Build(),pieces=[];
    assembleDock({...r.dock,style:'plain',rise:.4,id:'launch',x:0,z:0},{tile,plan:{distance:()=>-2,level:()=>0,bed:()=>-1.6},build,collide:()=>{},put:p=>pieces.push(p)});
    const dock=build.packet();if (dock) o.meshes.push(dock);
    o.instances.push(...pieces.map(p=>({kind:p.kind,x:p.x,y:p.y,z:p.z,scale:[p.sx,p.sy,p.sz]})));
  }
  return o;
}
const farm=['USDA Cropland Data Layer or mapped crop','Aerial row direction, repeat spacing and vegetation index'];
const burial=['Mapped cemetery','Spacing and brightness of repeated dots on open turf, nearby paths'];
const flight=['Mapped aeroway geometry, width, surface and runway reference'];
const shore=['Mapped launch, shoreline structure or a bright paved tongue between a parking lot and water'];
const yard=['Farmyard or livestock enclosure and open working ground near farm buildings'];
const lightAircraft=['Isolated bright fuselage and transverse wings on mapped apron'];
const gardens=['Mapped allotment boundary or individual campsite','Aerial spacing of open pads'];
const crops=Object.keys(HEIGHT),stones=['tablet','slant','marker','cross','obelisk','family'],planes=['highWing','lowWing','twin','businessJet','airliner'];
const title={
  corn:'Corn',soybean:'Soybeans',grain:'Small grain',cotton:'Cotton',vegetable:'Vegetables',sorghum:'Sorghum',plasticulture:'Plastic mulch beds',bare:'Tilled furrows',hay:'Mown hay windrows',
  veteranRow:'Six government uprights',veteranTablet:'Government upright',tablet:'Upright tablet',slant:'Slant headstone',marker:'Flat grave marker',cross:'Stone cross',obelisk:'Obelisk',family:'Family monument',
  highWing:'High-wing single',lowWing:'Low-wing single',twin:'Twin-engine aircraft',businessJet:'Business jet',airliner:'Airliner',
  vineBlock:'Four trellis rows',vineDoubleBlock:'Four divided-canopy rows',vine:'Single-curtain trellis',vineDouble:'Double-curtain trellis',pivotHead:'Pivot and riser',pivotTower:'Wheel tower',pivotSpan:'Trussed irrigation span',endGun:'End sprinkler',
  edgeAmber:'Amber runway light',edgeBlue:'Blue taxiway light',edgeLight:'White runway light',thresholdLight:'Green threshold light',airSign:'Airfield sign',papi:'Approach slope indicator',windsock:'Windsock',tieDown:'Aircraft tie-down',beacon:'Rotating airport beacon',
  roundBale:'Round hay bale',wrappedBale:'Wrapped silage bale',squareStack:'Square bale stack',binFittings:'Grain bin roof and ladder',grainBin:'Steel grain bin',feedBunk:'Feed bunk',panel:'Cattle panel',trough:'Stock trough',windmill:'Windmill pump',silage:'Silage bunker',tractor:'Utility tractor',planter:'Six-row planter',wagon:'Farm wagon',
  columbarium:'Columbarium wall',mausoleum:'Mausoleum',flag:'Cemetery flag',bollard:'Launch bollard',launchSign:'Boat launch sign',jettyLight:'Breakwater light',rubble:'Armoured crest',armour:'Coarse rock revetment',armourFine:'Fine rock revetment',cap:'Concrete crest cap',
  hookup:'RV hookup',trailer:'Travel trailer',motorhome:'Motorhome',tent:'Ridge tent',lifeguard:'Lifeguard tower',duneFence:'Sand fence panel',
};
for (const k of stones) title[k+'Row']=title[k]+' row';
const evid=k=>crops.includes(k) || /vine|pivot|endGun/.test(k)?farm:stones.includes(k.replace(/Row$/,'')) || /flag|mausoleum|columbarium/.test(k)?burial:planes.includes(k)?lightAircraft:/edge|threshold|papi|windsock|airSign|tieDown|beacon/.test(k)?flight:/bollard|aunch|jetty|armour|rubble|cap|lifeguard|dune/.test(k)?shore:/tent|motorhome|trailer|hookup/.test(k)?gardens:yard;
const lengthOpt=range('length','Segment length',4,32,1,9,'m');
const pieces=Object.entries(title).map(([k,name])=>{
  const crop=crops.includes(k),vine=k.startsWith('vine'),stone=k.startsWith('veteran') || stones.includes(k.replace(/Row$/,'')),plane=planes.includes(k);
  const options=crop?[choice('stand','Row bundle',['full','alternate','single'],'full','seeded'),range('spacing','Row spacing',.3,5,.1,SPACING[k],'m'),lengthOpt,range('height','Crop height',.08,2.8,.05,HEIGHT[k],'m')]:vine?[lengthOpt,range('height','Canopy height',.8,2.4,.1,1.65,'m')]:stone?[stoneChoice,scale]:plane?[angle,range('livery','Paint scheme',0,7,1,0,'','seeded')]:[scale,...(TRAITS[k] ?? [])];
  return entry(k,name,crop?'A bundle of parallel planted or harvested rows.':vine?'One trellis bay with posts, wire and trained vines.':name+' at its working scale.',CROP_BEDS[k]?['veg:'+k,'veg:'+k+'End']:crop?[k,k+'B',k+'End']:k==='airSign'?[k,'locationSign']:[k],evid(k),crop || vine || /pivot|endGun/.test(k)?'models-field.js':plane || evid(k)===flight?'models-air.js':'models-site.js',options,o=>{
    const size=o.size ?? 1;
    const bed=CROP_BEDS[k] ?? (vine?CROP_BEDS.vineyard:null);
    if (bed) {
      const [h,space,n]=bed,end=vine?!k.endsWith('Block'):o.stand==='single';
      const plants={kind:'veg:'+(vine?'vineyard':k)+(end?'End':''),x:0,y:0,z:0,yaw:o.stand==='alternate'?Math.PI:0,
        scale:[(o.spacing??space)/space,o.height/h,o.length/bedLength(vine?'vineyard':k,space,n)]};
      const instances=vine?[{kind:'rural.'+k,x:0,y:0,z:0,scale:[1,o.height,o.length]},plants]:[plants];
      return {instances,meshes:[]};
    }
    const dims=crop || vine?[o.spacing ?? 1,o.height,o.length]:k==='pivotSpan' || k==='veteranRow'?[1,0,size]:k==='binFittings'?[4*size,5*size,4*size]:[size,size,size];
    const p={kind:'rural.'+k+(crop?({alternate:'B',single:'End'}[o.stand] ?? ''):''),x:0,z:0,yaw:plane?rad(o):0,
      sx:dims[0],sy:dims[1],sz:dims[2],variant:o.livery ?? 0,tint:colors[o.stone] ?? [1,1,1]};
    if (TRAITS[k]) applyTraits(k,p,o);
    return {instances:[{...p,y:0,scale:[p.sx,p.sy,p.sz]}],meshes:[]};
  });
});
const cropPlot=shape(13,18),treePlot=shape(48,68);
function field(o,crop) {
  const plot=crop==='orchard'||crop==='vineyard'?treePlot:cropPlot;
  const r=planField({id:'preview',shape:plot,box:plot.box,crop,yaw:rad(o),across:o.across,along:o.along ?? 5,growth:o.growth ?? 1},ground,{...o,crop,yaw:rad(o)});
  return packets(r);
}
const gaps=range('gaps','Missing fraction',0,.5,.05,.03,'','observed');
const assemblies=[
  entry('field','Crop field','Parallel bundles follow a single field or sub-field.',crops.map(k=>CROP_BEDS[k]?'veg:'+k:k),farm,'plan-field.js',[choice('crop','Crop',crops),angle,range('across','Row spacing',.35,2,.05,.78,'m'),range('height','Mature height',.25,2.7,.1,1.8,'m'),range('growth','Growth stage',.35,1.1,.05,1,''),gaps],o=>field(o,o.crop)),
  entry('orchard','Orchard block','Pruned fruit or nut trees at measured grid intervals.',['veg:ornamental','veg:linden'],farm,'plan-field.js',[choice('form','Tree form',['ornamental','linden']),angle,range('across','Row spacing',3,10,.5,6,'m'),range('along','Tree spacing',2,9,.5,5,'m'),range('height','Tree height',2,6,.25,4,'m'),gaps],o=>field(o,'orchard')),
  entry('vineyard','Vineyard block','Parallel rows of wire-trained vines.',['vineBlock','vineDoubleBlock','veg:vineyard'],farm,'plan-field.js',[choice('trellis','Trellis',['single','double']),angle,range('across','Row spacing',2,5,.25,3,'m'),range('along','Bay length',4,12,.5,8,'m'),range('height','Vine height',1,2.2,.1,1.7,'m'),gaps],o=>field(o,'vineyard')),
  entry('pivot','Centre-pivot irrigator','A fixed riser feeds repeated truss spans on wheeled towers.',['pivotHead','pivotSpan','pivotTower','endGun'],farm,'plan-field.js',[angle,range('count','Spans',1,12,1,4),range('length','Span length',23,62,1,44,'m'),range('height','Pipe height',2.7,5,.1,3.8,'m')],o=>packets(planPivot({id:'preview',x:0,z:0,r:o.count*o.length+4},{...o,yaw:rad(o)}))),
  entry('burialSection','Cemetery section','Rows follow a path or a measured plot grid.',[...stones,'veteranRow','veteranTablet'],burial,'plan-cemetery.js',[choice('form','Form mix',['mixed',...stones]),stoneChoice,angle,range('row','Row spacing',2.2,5,.2,3.4,'m'),range('plot','Plot spacing',1.2,3.5,.1,2.2,'m'),range('density','Occupancy',.15,1,.05,.72),choice('era','Era',['mixed','historic'],'mixed','context')],o=>{
    const p=shape(22,26);return packets(planCemetery({id:'preview',shape:p,box:p.box,yaw:rad(o),density:o.density,row:o.row,plot:o.plot},o));
  }),
];
for (const kind of ['runway','taxiway','helipad','apron']) {
  const rw=kind==='runway',pad=kind==='helipad',apron=kind==='apron';
  const opts=[range('width','Width',pad?8:6,pad?38:75,1,pad?18:rw?30:apron?65:12,'m','map'),range('length','Length',pad?8:apron?45:50,pad?38:rw?2800:450,pad?1:10,pad?18:rw?265:apron?88:160,'m','map'),angle,choice('surface','Surface',['asphalt','concrete','fairway','gravel'])];
  if (rw) opts.push(choice('marking','Markings',['visual','non-precision','precision'],'non-precision'));
  if (apron) opts.push(choice('aircraft','Parked aircraft',planes),range('livery','Livery',0,7,1,0,'','seeded'));
  assemblies.push(entry(kind,{runway:'Runway',taxiway:'Taxiway',helipad:'Ground helipad',apron:'Aircraft apron'}[kind],'Graded surface with the markings and fittings for its role.',rw?['papi','edgeLight','thresholdLight']:apron?planes:pad?[]:['edgeBlue','airSign'],flight,'plan-air.js',opts,o=>{
    const yaw=rad(o),p=shape(o.width,o.length,yaw),obj={id:'preview',kind,x:0,z:0,yaw,length:o.length,width:o.width,points:[at(0,0,yaw,0,-o.length/2),at(0,0,yaw,0,o.length/2)],shapes:[p],marking:o.marking ?? 'visual',lights:o.lights ?? true,ref:'',lightColor:o.lightColor,planes:apron?[{x:0,z:0,yaw,span:({airliner:35,businessJet:15,twin:13}[o.aircraft] ?? 10),type:o.aircraft,variant:o.livery}]:[]};
    return packets(planAir(obj,ground),[{shape:p,finish:o.surface}]);
  }));
}
assemblies.push(
  entry('launch','Boat launch','Grooved sloping lanes beside a floating courtesy dock.',['bollard','launchSign','water.pile'],shore,'plan-shore.js',[range('lanes','Lanes',1,4,1,2),range('width','Overall width',3,22,.5,9,'m'),range('slope','Ramp gradient',.07,.19,.01,.13),angle],o=>{
    const r=planShore({id:'preview',kind:'ramp',x:0,z:0,yaw:rad(o),length:24,width:o.width,slope:o.slope},o);return packets(r);
  }),
  entry('breakwater','Rock breakwater','Sloping armour rock protects a narrow crest.',['armour','armourFine','rubble','cap','jettyLight'],shore,'plan-shore.js',[range('crest','Crest width',1,5,.25,2.5,'m'),range('height','Height',.8,3.2,.1,1.7,'m'),choice('stone','Rock size',['coarse','fine'],'coarse','observed'),{key:'color',label:'Rock tint',type:'choice',default:'#e3e3da',set:'observed',choices:[{value:'#e3e3da',label:'Pale granite'},{value:'#928c82',label:'Weathered granite'},{value:'#776d60',label:'Brownstone'}]},{key:'cap',label:'Concrete cap',type:'toggle',default:true,set:'map'}],o=>packets(planShore({id:'preview',kind:'jetty',strips:[-10,-5,0,5,10].map(z=>({x:0,z,yaw:0,width:9,length:5}))},{...o,rock:o.stone==='fine'?.75:1.2,tint:linear(o.color)}))),
  entry('corral','Cattle corral','A panel enclosure with an access opening.',['panel'],yard,'plan-sites.js',[range('width','Width',8,48,1,22,'m'),range('length','Length',8,54,1,33,'m'),angle],o=>packets(planMinor({kind:'corral',id:'preview',shape:shape(o.width,o.length,rad(o)),yaw:rad(o)},ground))),
  entry('baleRow','Wrapped bale row','Film-wrapped bales stored end to end.',['wrappedBale'],yard,'plan-sites.js',[range('count','Bales',2,12,1,7),angle],o=>packets(planMinor({kind:'farmyard',id:'preview',slots:[{form:'wrappedRow',x:0,z:0,yaw:rad(o),length:o.count*1.38}]},ground))),
  entry('farmstead','Farmyard equipment','Equipment and bale storage at their observed yard positions.',['tractor','wagon','planter','squareStack','feedBunk','trough','silage'],yard,'plan-sites.js',[choice('implement','Implement',['tractor','wagon','planter']),choice('storage','Storage',['squareStack','feedBunk','trough','silage']),range('separation','Separation',5,24,1,11,'m'),angle],o=>{
    const yaw=rad(o),slots=[o.implement,o.storage].map((form,i)=>{const [x,z]=at(0,0,yaw,(i-.5)*o.separation,0);return {form,x,z,yaw};});
    return packets(planMinor({kind:'farmyard',id:'preview',slots},ground));
  }),
  entry('pitch','Campsite','One prepared pad with camp furniture.',['tent','motorhome','trailer','hookup','site.picnicTable','yard.firePit'],gardens,'plan-sites.js',[choice('use','Pitch use',['tent','caravan']),angle],o=>{const r=planMinor({kind:'camp',id:'preview',cls:o.use==='tent'?'camp_pitch':'caravan_site',slots:[{x:0,z:0,yaw:rad(o)}]},ground);return packets(r,r.flats);}),
  entry('garden','Community garden','Raised beds, occasional sheds and a perimeter fence.',['yard.gardenBed','yard.shed','panel'],gardens,'plan-sites.js',[range('width','Plot width',12,45,1,26,'m'),range('length','Plot length',12,48,1,33,'m'),angle],o=>packets(planMinor({kind:'allotments',id:'preview',shape:shape(o.width,o.length,rad(o)),yaw:rad(o)},ground))),
);
export const rural=[...pieces,...assemblies];
