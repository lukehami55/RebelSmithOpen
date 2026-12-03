import {entry,range,choice,toggle,packets} from './descriptor.js';
import {Sink} from '../../gen/buildings/mesh.js';
import {planWaterTower,planUpright} from '../../gen/landmarks/plan.js';
import {buildWaterTower} from '../../gen/landmarks/water-tower.js';
import {BUILD,buildTransmission} from '../../gen/landmarks/structures.js';
const models=[
  ['water_tower','Water tower',10,75,38,2.2,24,8],['transmission_tower','Transmission tower',12,75,36],
  ['communication_mast','Communications mast',8,620,40],['wind_turbine','Wind turbine',20,120,82],['silo','Silo',6,60,16,1.5,14,3],
  ['chimney','Industrial chimney',10,200,38,.6,7,1.6],['cooling_tower','Cooling tower',5,160,35,2,70,12],
  ['storage_tank','Storage tank',3,24,11,1.2,50,10],['billboard','Billboard',4,25,11],['flagpole','Flagpole',5,40,9]
];
const colours='#e9e7e0 #d9dcd9 #dfe6ea #bcd0dc #9fbccb #c9d4c2 #a9bfae #e0d6bf #cbb998 #b9bcbc #8fa0aa #d9c9b4'.split(' ');
export const landmarks=models.map(([kind,name,min,max,height,lo,hi,radius])=>{
  const options=[range('height','Height',min,max,.5,height,'m',/flagpole|billboard|wind_turbine/.test(kind)?'map':'observed')];
  if(radius) options.push(range('radius','Radius',lo,hi,.1,radius,'m','observed'));
  if(kind==='water_tower') options.push(choice('support','Tank support',['legs','pedestal','column','standpipe'],'observed'),
    {key:'paint',label:'Tank paint',type:'color',choices:colours.map(value=>({value,label:value})),default:colours[0],set:'observed'});
  if(kind==='transmission_tower') options.push(choice('support','Frame',['lattice','tubular','hframe'],'map'),choice('voltage','Line voltage',[69000,115000,230000,345000].map(value=>({value,label:value/1000+' kV'})),'map',230000));
  if(kind==='communication_mast') options.push(choice('support','Frame',['monopole','lattice','guyed'],'map'),toggle('antenna','Mobile phone antennas',true));
  if(kind==='wind_turbine') options.push(range('blade','Blade length',6,62,1,43,'m','map'));
  const finishes={chimney:['#9a8f84','#8a5c4c','#b3ada2'],silo:['#b9b6ad','#bdb8ac'],storage_tank:['#d9d8d2','#e6e4de','#c3c1b8','#cfc6b3']};
  if(finishes[kind]) options.push({...choice('finish','Surface finish',finishes[kind].map((hex,value)=>({value,hex,label:hex})),'seeded'),type:'color'});
  if(['wind_turbine','flagpole','billboard'].includes(kind)) options.push(range('direction','Direction',0,359,1,25,'°','seeded'));
  if(kind==='transmission_tower') options.push(range('direction','Line direction',0,179,1,0,'°','context'));
  if(kind==='water_tower') options.push(choice('lettering','Tank lettering',['','Oak Ridge','Lake View'].map(value=>({value,label:value||'Plain tank'})),'map'),range('bow','Tank dome rise',.22,1.05,.01,.62,'× radius','observed'));
  return entry({id:'landmark.'+kind,name,family:'Landmarks',what:name+' sized from its mapped or surveyed dimensions.',
    evidence:['Mapped landmark type, dimensions, construction tags and vertical survey profile.'],source:['src/gen/landmarks/plan.js:11','src/gen/landmarks/plan.js:31','src/gen/landmarks/index.js:67'],
    options,fixed:kind==='water_tower'?['Legged tanks have 4–12 legs. The map name supplies lettering. Bowl depth and shaft width follow the survey profile.']:[],
    draw:o=>{
      const sink=new Sink(),f={kind,id:'sample',point:[0,0],height:o.height,color:o.paint,name:o.lettering ?? '',orientation:o.direction,voltage:o.voltage,tags:{structure:o.support,'rotor:diameter':2*(o.blade ?? 0),'communication:mobile_phone':o.antenna?'yes':'no'}};
      const obs={top:o.height,radius:o.radius,confidence:1,...(o.bow?{bow:o.bow*o.radius}:{})};
      if(kind==='water_tower'){
        // The sample has no LiDAR returns. Use the same support-specific proportions as planWaterTower.
        const r=planWaterTower(f,obs);
        r.type=o.support;r.legs=o.support==='legs'?Math.max(4,Math.min(12,Math.round(o.radius*.62/2)*2)):0;
        r.shaft=o.support==='pedestal'?Math.max(.9,o.radius*.24):o.support==='column'?o.radius*.6:o.radius;
        r.belly=o.support==='pedestal'?o.radius*.72:o.support==='column'?o.radius*.62:r.bow*.78;
        r.riser=o.support==='legs';buildWaterTower(sink,r,0,0,0,()=>0);
      } else {
        const r=planUpright(f,obs);
        if(o.finish!==undefined)r.seed=o.finish;
        if(o.direction!==undefined && kind!=='transmission_tower')r.seed=Math.round(o.direction*Math.PI/180*100);
        if(kind==='transmission_tower') buildTransmission(sink,r,0,0,0);
        else BUILD[r.kind](sink,r,0,0,0,{});
      }
      return packets(sink.output());
    }});
});
