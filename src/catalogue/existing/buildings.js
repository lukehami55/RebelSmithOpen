import {entry,range,choice,packets} from './descriptor.js';
import {site,road,rectangle} from './sample-site.js';
import {generateBuildings,planBuildings} from '../../gen/buildings/index.js';
import {WALLS,ROOFS} from '../../gen/buildings/palette.js';

// Typical footprints stay within their classifier branch across the displayed interval.
const models=[
  ['house','Detached house','house',14,10,1,3,2,'House footprint, floor count and roof measurements.'],
  ['mobilehome','Mobile home','static_caravan',15,5,1,1,1,'Single-storey narrow body on a mapped mobile-home footprint.'],
  ['rowhouse','Rowhouse','terrace',16,8,1,4,2,'Attached domestic frontage with one to four storeys.'],
  ['townhouse','Townhouse','townhouse',32,10,1,3,2,'Long terrace divided into attached homes.'],
  ['tripledecker','Triple-decker','apartments',13,9,2,3,3,'Small apartment footprint in a dense block of houses.'],
  ['garage','Garage','garage',7,6,1,1,1,'Garage doors face the approach.'],
  ['shed','Shed','shed',6,4,1,1,1,'Low outbuilding with a pitched or simple roof.'],
  ['strip-garage','Garage row','garages',34,7,1,1,1,'A long garage footprint with repeated vehicle doors.'],
  ['apartment','Apartment block','apartments',32,16,2,7,3,'Repeated apartment bays and entrances.'],
  ['midrise','Mid-rise','apartments',48,38,5,7,6,'Five to seven storeys on a deep mapped apartment block.'],
  ['tower','Tower','apartments',35,23,8,24,14,'Tall apartment mass with repeated facade bays.'],
  ['office','Office','office',28,20,2,10,4,'Office floors and window bands.'],
  ['hotel','Hotel','hotel',36,17,2,10,4,'Hotel rooms, ground-floor entrance and roof fittings.'],
  ['parking','Parking deck','parking',42,23,2,6,4,'Repeated open parking floors.'],
  ['strip','Strip mall','retail',65,18,1,1,1,'One long retail frontage divided into tenant bays.'],
  ['bigbox','Big box store','retail',90,58,1,1,1,'Broad sales floor with loading doors and roof equipment.'],
  ['pad','Standalone shop','retail',20,15,1,1,1,'Freestanding shop with a front entrance.'],
  ['retail','Retail building','retail',36,26,1,1,1,'A single retail footprint with shop windows, service wall and rooftop equipment.'],
  ['mainstreet','Main-street storefront','retail',18,14,1,2,2,'Small shop in a dense street with little parking.'],
  ['warehouse','Warehouse','warehouse',60,35,1,1,1,'Industrial shell with loading bays.'],
  ['barn','Barn','barn',25,13,1,1,1,'Farm building with a pitched roof.'],
  ['school','School','school',50,24,1,4,2,'Classroom bays and a main entrance.'],
  ['civic','Civic building','civic',32,19,1,4,2,'Public building with a formal entry.'],
  ['church','Church','church',28,14,1,1,1,'Worship building with a nave and roof features.'],
  ['canopy','Fuel canopy','canopy',25,15,1,1,1,'A roof on columns with pumps beneath it.'],
  ['tank','Storage tank','storage_tank',18,18,1,1,1,'A circular mapped tank footprint.']
];
function sample(k,tag,length,width,levels,seed,settings) {
  const t=site(),b={...rectangle(length,width),id:'sample'+seed,kind:tag,levels,height:0,minHeight:0,part:false};
  if(k==='church' && settings.worship)b.kind=settings.worship;
  // The steeple examples include structural evidence as well as a tradition.
  if(k==='church' && ['church','lds','orthodox'].includes(b.kind)){
    b.roofShape='spire';
    b.parts=[{...rectangle(3.6,3.6,length/2-2.4),id:'tower'+seed,kind:'tower',part:true,height:24,minHeight:0}];
  }
  if(k==='church' && ['lds','orthodox'].includes(b.kind)){b.denomination=b.kind;b.kind='church';}
  if(settings.region)t.region.biome=settings.region;
  if(settings.clad)b.facadeMaterial=settings.clad;
  if(settings.wall && settings.wall!=='auto')b.facadeColor=settings.wall;
  // The roof colour is read from the aerial photo: a plain one of grey pavement with this roof in it.
  if(settings.roof && settings.roof!=='auto'){
    const c=[1,3,5].map(i=>parseInt(settings.roof.slice(i,i+2),16)),[w,n,e,s]=b.box;
    t.imagery={color:(x,z)=>x>w && x<e && z>n && z<s?c.slice():[128,127,124],ndvi:()=>-.05,nir:()=>110};
  }
  if(k==='tank'){b.outer=Array.from({length:24},(_,i)=>[Math.cos(i*Math.PI/12)*length/2,Math.sin(i*Math.PI/12)*width/2]);b.area=Math.PI*length*width/4;}
  t.vectors.buildings=[b];t.vectors.nearBuildings=[b];
  if(k==='tripledecker'||k==='mainstreet') for(let i=0;i<10;i++) t.vectors.nearBuildings.push({...rectangle(7,8,-25+i%5*11,19+Math.floor(i/5)*13),id:'neighbour'+i,kind:'house',area:56,minHeight:0,height:4});
  if(k==='bigbox') t.vectors.parking=[rectangle(length,40,0,width/2+21)];
  t.vectors.roads=[road([[-80,-width/2-6],[80,-width/2-6]])];
  const plan=planBuildings(t);
  if(plan.buildings.find(p=>p.id===b.id)?.kind!==k) throw Error('Sample classified as '+plan.buildings.find(p=>p.id===b.id)?.kind+' for '+k);
  t.buildingPlan=plan;const result=generateBuildings(t);
  if(result.meta.errors.length) throw Error(result.meta.errors.join('\n'));
  return packets(result);
}
export function paletteHex(c) {return '#'+c.map(v=>Math.round(255*(v<=.0031308?12.92*v:1.055*v**(1/2.4)-.055)).toString(16).padStart(2,'0')).join('');}
// Widest footprints, each way from the typical one, that stay in the same class (measured with the planner).
export const SPAN={house:[6.25,25.25,5,17.5], mobilehome:[7.5,26.25,2.5,8.5], rowhouse:[8,25.5,4,14], townhouse:[27.25,56,5,17.5],
  tripledecker:[10,15.5,7,10.75], garage:[3.5,12.5,3,10.5], shed:[3,10.5,2,7], 'strip-garage':[25.75,49.75,5.5,10.5],
  apartment:[16,56,8,28], midrise:[38,60,35,46], tower:[17.5,61.25,10.25,41.5], office:[12.5,50.5,10,35],
  hotel:[18,64.75,7.75,29.75], parking:[21,75.5,10.25,41.5], strip:[51.5,90.5,13.25,25.5], bigbox:[68,131.5,45.5,84.75],
  pad:[15.5,26.25,12.25,20], retail:[30.25,43.5,22,36.75], mainstreet:[11.5,28.5,8.5,22], warehouse:[30,105,17.5,61.25],
  barn:[12.5,43.75,6.5,23.5], school:[25,87.5,10.75,42], civic:[16,56,8.5,34.25], church:[12.5,50.5,6.25,25.25],
  canopy:[12.5,43.75,7.5,26.25], tank:[16.5,20,16.5,20]};
export {models,sample};
export const buildings=models.map(([k,name,tag,length,width,lo,hi,floors,what])=>{
  const [l0,l1,w0,w1]=SPAN[k] ?? [length-2,length+2,width-1,width+1],options=[range('length','Footprint length',l0,l1,.25,length,'m','map'),range('width','Footprint width',w0,w1,.25,width,'m','map')];
  const domestic=['house','rowhouse','townhouse','tripledecker'].includes(k);
  if(k==='church') options.push(choice('worship','Worship evidence',['church','lds','mosque','orthodox','synagogue','religious'],'map'));
  if(domestic) options.push(choice('clad','Wall material',['siding','brick','stucco','stone','block'],'map'),choice('region','Regional house style',k==='tripledecker'?['midwest','northwest','desert','texas']:['midwest','northeast','south','northwest','texas','florida','desert','california'],'region'));
  // The palettes the planner snaps a mapped or observed colour to.
  const swatch=(list,pick)=>[{value:'auto',label:'Chosen by the game',hexes:['#cfcabd','#8b7b6b','#4f5a60']},...pick.map(([k,i,label])=>({value:paletteHex(list[k][i%list[k].length]),label}))].filter((c,n,all)=>all.findIndex(q=>q.value===c.value)===n);
  if(!/^(tank|barn|canopy)$/.test(k)) options.push({key:'wall',label:'Wall colour',type:'color',default:'auto',set:'map',note:'Snaps to the nearest colour in the wall palette for its material.',choices:swatch(WALLS,/^(house|mobilehome|rowhouse|townhouse|tripledecker|garage|shed|strip-garage)$/.test(k)?[['siding',0,'Siding 1'],['siding',3,'Siding 2'],['siding',6,'Siding 3'],['sidingDeep',0,'Deep siding 1'],['sidingDeep',2,'Deep siding 2'],['brick',0,'Red brick'],['brick',3,'Brown brick'],['brickTan',0,'Tan brick'],['stucco',0,'Stucco'],['stone',0,'Stone']]:[['siding',0,'Light'],['brick',0,'Dark or red'],['brick',3,'Brown']])});
  if(!/^(tank|canopy|parking)$/.test(k)) options.push({key:'roof',label:'Roof colour',type:'color',default:'auto',set:'observed',note:'Read from the aerial photo, then snapped to the palette of the roof type.',choices:swatch(ROOFS,[['shingle',0,'Shingle 1'],['shingle',2,'Shingle 2'],['shingle',4,'Shingle 3'],['shingle',6,'Shingle 4'],['tile',0,'Tile 1'],['tile',2,'Tile 2'],['seam',1,'Metal 1'],['seam',3,'Metal 2'],['membrane',0,'White membrane'],['gravel',0,'Gravel']])});
  options.push(range('model','Building design',1,12,1,5,'','seeded','Uses a different stable building identity to choose its openings, colours and fixtures.'));
  if(hi>lo) options.push(range('floors','Storeys',lo,hi,1,floors,'','map'));
  const builder=({apartment:'apartment.js:35',tower:'highrise.js:22',midrise:'highrise.js:22',office:'highrise.js:22',hotel:'highrise.js:22',parking:'highrise.js:124',warehouse:'civic.js:18',civic:'civic.js:70',school:'civic.js:70',church:'civic.js:120',barn:'civic.js:172',canopy:'civic.js:196',tank:'civic.js:249',garage:'civic.js:267',shed:'civic.js:267','strip-garage':'civic.js:267'})[k] ?? (domestic||k==='mobilehome'?'house.js:15':'retail.js:16');
  return entry({id:'building.'+k,name,what,family:'Buildings',source:['src/gen/buildings/classify.js:26','src/gen/buildings/classify.js:105','src/gen/buildings/plan.js:110','src/gen/buildings/blocks.js:11','src/gen/buildings/'+builder,...(domestic?['src/gen/buildings/style.js:63','src/gen/buildings/finishes.js:53']:[])],
    evidence:['Mapped footprint, building type and levels, survey height, nearby roads and buildings.'],options,
    fixed:['Footprint sliders show representative sizes within this building class. Facade divisions, entrances and roof equipment are assembled for the resulting footprint.'],
    draw:o=>sample(k,tag,o.length,o.width,o.floors ?? floors,o.model,o)});
});
export const wallColours=Object.fromEntries(Object.entries(WALLS).map(([k,list])=>[k,list.map(paletteHex)]));
export const roofColours=Object.fromEntries(Object.entries(ROOFS).map(([k,list])=>[k,list.map(paletteHex)]));
