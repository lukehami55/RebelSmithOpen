// Commercial kits: chain fronts and their signs, filling stations, skyways. Built through the game's own planner and builders.
import {entry,range,choice,packets} from './existing/descriptor.js';
import {site,rectangle,road} from './existing/sample-site.js';
import {generateBuildings} from '../gen/buildings/index.js';
import {CATALOGUE} from '../gen/brands/catalogue.js';

const shopKinds=['culvers','mcdonalds','burgerking','wendys','tacobell','starbucks','caribou','kfc','dutchbros','scooters','tacojohns','innout','perkins','pizzahut','subway','walgreens','cvs','target','walmart','homedepot','aldi','dollargeneral','autozone'].filter(id=>CATALOGUE.some(r=>r.id===id));
function lot(t,length,width,dz=0) {t.vectors.parking.push({...rectangle(length,width,0,dz),kind:'parking'});}
function build(t,b) {
  t.vectors.buildings.push(...b);t.vectors.nearBuildings.push(...b);
  t.vectors.roads.push(road([[-90,44],[90,44]],{cls:'secondary',name:'Main'}));
  const out=generateBuildings(t);
  if (out.meta.errors.length) throw Error(out.meta.errors.join('\n'));
  return packets(out);
}
const place=(name,x,z,category='restaurant')=>({id:'p'+name,name,brand:name,category,kinds:[category],confidence:.95,x,z});
export const commercial=[
  entry({id:'commercial.chainFront',family:'Commercial',name:'Chain front and its sign',what:'A brand recipe on a building: entrance piece, finishes, and its name fitted to the facade piece that carries it.',
    evidence:['Place record naming the business','Footprint, survey roof form and height'],source:['src/gen/buildings/shopfront.js','src/gen/brands/fit.js'],
    options:[choice('brand','Business',shopKinds,'map','culvers'),range('length','Front length',10,120,1,24,'m','map'),range('width','Depth',8,90,1,17,'m','map'),range('height','Surveyed height',0,12,.5,5.5,'m','observed')],
    fixed:['Signs shrink, split into two lines, lose their cabinet or hang out from the wall before they are left off.'],
    draw:o=>{
      const r=CATALOGUE.find(q=>q.id===o.brand),t=site(),b={...rectangle(o.length,o.width),id:'chain',kind:'retail',height:o.height,minHeight:0,levels:0,part:false};
      t.vectors.places=[place(r.text,0,o.width/2-1)];lot(t,o.length+20,24,o.width/2+13);
      return build(t,[b]);
    }}),
  entry({id:'commercial.fuel',family:'Commercial',name:'Filling station forecourt',what:'Canopy with fascia and lights, kerbed islands with multi-product dispensers, bollards, bins, tank vents and fill caps, air and propane by the shop.',
    evidence:['Mapped canopy outline (roof, canopy) near a fuel place record','Canopy size sets island count and direction'],source:['src/gen/buildings/fuel.js','src/gen/buildings/covers.js'],
    options:[range('length','Canopy length',12,50,1,30,'m','map'),range('width','Canopy depth',8,18,.5,13,'m','map'),choice('brand','Brand',['Holiday','Shell','BP','Speedway','Casey\'s','Kwik Trip','Exxon'],'map','Holiday')],
    draw:o=>{
      const t=site(),c={...rectangle(o.length,o.width,0,8),id:'canopy',kind:'roof',height:6,minHeight:0,levels:0,part:false},s={...rectangle(22,14,0,-16),id:'shop',kind:'retail',height:4.6,minHeight:0,levels:0,part:false};
      t.vectors.places=[place(o.brand,0,-12,'gas_station')];lot(t,o.length+30,o.width+24,6);
      t.surfaceAt=(x,z)=>Math.abs(x)<o.length/2+12 && z>-9 && z<o.width/2+16?'parking':'ground';
      return build(t,[c,s]);
    }}),
  entry({id:'commercial.trade',family:'Commercial',name:'Buildings known by their trade',what:'Car wash tunnel, car dealer showroom, repair shop, fire station, motel with its gallery, bank with drive-up lanes.',
    evidence:['Place record category (car_wash, car_dealer, automotive_repair, fire_station, motel, bank) or a mapped fire station','Footprint length and depth set door and room counts'],source:['src/gen/buildings/trades.js'],
    options:[choice('trade','Trade',[['car_wash','Car wash'],['car_dealer','Car dealer'],['automotive_repair','Repair shop'],['fire_station','Fire station'],['motel','Motel'],['bank','Bank']].map(([value,label])=>({value,label})),'map','car_wash'),
      range('length','Front length',10,90,1,30,'m','map'),range('width','Depth',6,40,1,9,'m','map'),range('height','Surveyed height',0,10,.5,0,'m','observed')],
    draw:o=>{
      const names={car_wash:'Tommy Express',car_dealer:'Lakeside Ford',automotive_repair:'Main Street Auto',fire_station:'Fire Station 2',motel:'Budget Inn',bank:'First State Bank'};
      const t=site(),b={...rectangle(o.length,o.width),id:'trade',kind:o.trade==='fire_station'?'fire_station':'commercial',height:o.height,minHeight:0,levels:o.trade==='motel'?2:0,part:false,name:o.trade==='fire_station'?names.fire_station:''};
      t.vectors.places=[{id:'pt',name:names[o.trade],brand:'',category:o.trade,kinds:[o.trade],confidence:.95,x:0,z:o.width/2-1}];lot(t,o.length+24,26,o.width/2+14);
      return build(t,[b]);
    }}),
  entry({id:'commercial.skyway',family:'Commercial',name:'Skyway',what:'An enclosed glass walk between two buildings over a street: deck, spandrel, glazing with mullions, lit ceiling strip, roof; a truss on a long span.',
    evidence:['A walk mapped as a bridge whose ends run into buildings, or a narrow outline drawn across a street from wall to wall','Survey height over it, or the level it is mapped at'],source:['src/gen/buildings/skyways.js'],
    options:[range('span','Street width',8,60,1,22,'m','map'),range('skew','Skew',-40,40,1,0,'°','map'),choice('from','Mapped as',[['path','Walk drawn as a bridge'],['outline','Outline across the street']].map(([value,label])=>({value,label})),'map','path')],
    draw:o=>{
      const t=site(),h=o.span/2,a=o.skew*Math.PI/180,c=Math.cos(a),sn=Math.sin(a),w=4.2;
      const block=(id,x)=>({...rectangle(18,30,x,0),id,kind:'office',height:16,minHeight:0,levels:4,part:false});
      const A=block('a',-h-9),B=block('b',h+9);
      t.vectors.roads.push(road([[0,-60],[0,60]],{cls:'tertiary',name:'Second'}));
      const ends=[[-h-1.5,(-h-1.5)*sn/c],[h+1.5,(h+1.5)*sn/c]];
      if (o.from==='path') t.vectors.paths.push({id:'walk',cls:'footway',bridge:true,level:2,indoor:true,points:ends,box:[ends[0][0],Math.min(ends[0][1],ends[1][1]),ends[1][0],Math.max(ends[0][1],ends[1][1])]});
      else {
        const nx=-sn*w/2,nz=c*w/2,q=[[ends[0][0]+nx+.5,ends[0][1]+nz],[ends[1][0]+nx-.5,ends[1][1]+nz],[ends[1][0]-nx-.5,ends[1][1]-nz],[ends[0][0]-nx+.5,ends[0][1]-nz]],xs=q.map(p=>p[0]),zs=q.map(p=>p[1]);
        t.vectors.buildings.push({id:'sky',outer:q,holes:[],box:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)],area:(2*h+1)*w,kind:'',height:0,minHeight:0,levels:0,part:false});
      }
      t.vectors.built=[A,B];
      return build(t,[A,B]);
    }}),
];
