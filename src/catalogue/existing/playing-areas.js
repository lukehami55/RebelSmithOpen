import {entry,range,choice,toggle,words} from './descriptor.js';
import {site,rectangle,frame,recipePreview,emptyRecipe} from './sample-site.js';
import {COURTS,planCourt,courtFrames} from '../../gen/recreation/plan-court.js';
import {planField} from '../../gen/recreation/plan-field.js';
import {FOOT_BASES,planDiamond} from '../../gen/recreation/plan-diamond.js';
import {planTrack,planRink,planSkate} from '../../gen/recreation/plan-ground.js';
import {planMinor,planSplash,planDogPark} from '../../gen/recreation/plan-minor.js';
import {planStructure,structurePieces} from '../../gen/recreation/plan-structure.js';
import {planGolf} from '../../gen/golf/plan.js';
import {planDisc} from '../../gen/golf/disc.js';
import {rng} from '../../core/rng.js';

const rec=(id,name,what,src,options,build,fixed=[])=>entry({id:'area.'+id,name,family:'Playing areas',what,source:['src/gen/'+src,'src/gen/recreation/assemble.js:29'],
  evidence:['Mapped sport and boundary, aerial surface colour, painted lines and clear space.'],options,fixed,draw:o=>recipePreview(build(o))});
const metres=(key,label,lo,hi,d)=>range(key,label,lo,hi,1,d,'m','observed','Sampled footprint size.');
const courts=Object.entries(COURTS).map(([sport,c])=>{
  const options=[range('count','Courts side by side',1,12,1,1,'','observed'),range('rows','Rows of courts',1,3,1,1,'','observed'),toggle('lit','Floodlights')];
  if(c.fence) options.push(toggle('fence','Fence',true,'context'));
  if(sport==='tennis') options.push(toggle('overlay','Pickleball lines',false,'observed'));
  if(sport==='basketball') options.push(toggle('half','Half court',false,'observed'));
  if(sport!=='beachvolleyball') options.push(choice('surface','Playing surface',['green','blue','teal','red','purple','grey','asphalt','clay'],'observed'));
  return rec(sport,words(sport==='beachvolleyball'?'beachVolleyball':sport)+' court','Playing rectangle, run-off, paint and equipment.', 'recreation/plan-court.js:114',options,o=>{
    const pad=frame(o.rows*(c.long+c.end*2),o.count*(c.wide+c.side*2)),fs=courtFrames(pad,{sport,along:'u',rows:o.rows,count:o.count});
    return planCourt({id:sport,sport,frame:pad,courts:fs.map(f=>({frame:o.half?f.shift(0,0,f.hu/2,f.hv):f,sport,half:o.half})),surface:o.surface,inner:o.surface==='asphalt'?null:{cls:o.surface,l:120},
      lit:o.lit,fenced:o.fence,overlay:o.overlay?'pickleball':null});
  },['Full playing rectangle '+c.long+' × '+c.wide+' m. End run-off '+c.end+' m, side run-off '+c.side+' m.']);
});
const fields=['soccer','football','hockey','rugby','ultimate','cricket','lacrosse'].map(sport=>rec(sport+'Field',({hockey:'Field hockey',football:'American football'}[sport] ?? words(sport))+' field',
  'Field markings and equipment follow the measured playing rectangle.','recreation/plan-field.js:132',[metres('length','Field length',36,110,90),metres('width','Field width',20,68,48),toggle('turf','Synthetic turf',true,'observed'),toggle('lit','Floodlights')],
  o=>planField({id:sport,sport,frame:frame(o.length,o.width),turf:o.turf,lit:o.lit})));
const diamonds=['baseball','softball'].map(s=>rec(s,words(s)+' diamond','Foul lines, base paths, pitching area and backstop.','recreation/plan-diamond.js:27',
  [choice('base','Base spacing',FOOT_BASES.map(value=>({value,label:value+' m'})),'observed',s==='softball'?18.29:27.43),toggle('grass','Grass infield',s==='baseball','observed'),toggle('lit','Floodlights'),
    choice('soil','Soil colour',['tan','red','brown','white'],'observed')],
  o=>planDiamond({home:[-32,0],bx:1,bz:0,base:o.base,arc:o.base*1.1,foul:3.6,grass:o.grass,reach:82,tone:{cls:o.soil,l:o.soil==='white'?185:125}}, {...rectangle(110,100),lit:o.lit})));
const minors=[
  ['cricket_nets','Batting cage',28,7],['bowls','Lawn bowling',35,20],['croquet','Croquet lawn',32,20],['boules','Boules and bocce court',18,6],
  ['horseshoes','Horseshoe pits',14,4],['archery','Archery range',38,14],['equestrian','Riding arena',55,26],['table_tennis','Table tennis area',12,8],
  ['gaga','Gaga ball pit',8,7],['handball','Handball wall court',20,12],['shuffleboard','Shuffleboard pad',16,6],['four_square','Four square pad',7,7],
  ['hopscotch','Hopscotch pad',8,5],['bmx','BMX track',60,30],['long_jump','Long jump pit',8,4],['putting','Putting pad',20,12]
].map(([tag,name,length,width])=>rec(tag,name,'The mapped outline sets the playing area.','recreation/plan-minor.js:94',[metres('length','Area length',Math.ceil(length*.8),Math.ceil(length*1.2),length)],
  o=>planMinor(rectangle(o.length,width),[tag])));
const golf=(key,name,group,len,w)=>rec(key,name,'Mown surfaces and equipment follow the mapped outline.','golf/plan.js:15',
  [metres('length','Length',Math.ceil(len*.8),Math.ceil(len*1.2),len),...(group==='greens'?[toggle('practice','Practice green')]:[])],o=>{
    const obs={greens:[],fairways:[],tees:[],bunkers:[],tracks:[],ranges:[],courses:[]};
    obs[group]=[{...rectangle(o.length,w),name:o.practice?'Practice green':''}];return planGolf(obs,site());
  });
export const playingAreas=[...courts,...fields,...diamonds,...minors,
  rec('track','Running track','Lanes follow two straights and two semicircles.','recreation/plan-ground.js:11',[range('lanes','Lanes',2,9,1,6,'','observed'),choice('surface','Track surface',['red','blue','black','tan'],'observed')],
    o=>planTrack({id:'oval',x:0,z:0,ux:1,uz:0,inner:34,outer:34+1.22*o.lanes,straight:42,lanes:o.lanes,tone:{cls:o.surface,l:o.surface==='tan'?160:125,ndvi:0}}),['Lanes are 1.22 m wide. Cinder has no painted lane stripes.']),
  rec('dogPark','Dog park','A chain-link run with an opening, benches and bins.','recreation/plan-minor.js:112',[metres('length','Run length',24,64,36),metres('width','Run width',14,40,24)],o=>planDogPark(rectangle(o.length,o.width),()=>false),['Area 250 to 90,000 m². Fence 1.5 m high, gate 1.4 m wide.']),
  rec('rink','Skating rink','A slab surrounded by white boards with a gate.','recreation/plan-ground.js:27',[metres('length','Rink length',20,61,45)],o=>planRink(rectangle(o.length,24))),
  rec('skate','Skate pad','Ramps, rails and boxes placed inside a hard pad.','recreation/plan-ground.js:32',[metres('length','Pad length',16,40,28)],o=>planSkate(rectangle(o.length,16))),
  rec('splash','Splash pad','Sprays stand on a rubber pad with a concrete apron.','recreation/plan-minor.js:130',[metres('length','Pad length',10,30,18)],o=>planSplash({id:'splash',shape:rectangle(o.length,12),frame:frame(o.length,12),area:o.length*12})),
  rec('playset','Play structure','Decks share a colour scheme, bridges and edge fittings.','recreation/plan-structure.js:17',[range('decks','Requested decks',2,7,1,4,'','observed'),toggle('toddler','Low toddler decks',false,'context'),range('layout','Layout seed',1,30,1,8,'','seeded')],
    o=>({...emptyRecipe(),pieces:structurePieces(planStructure({decks:o.decks,toddler:o.toddler,random:rng(o.layout)}),frame(20,20),0)})),
  rec('golfHole','Golf hole','Tee markers, fairway, green, cup and flag follow the outlines for one hole.','golf/plan.js:15',[metres('length','Tee to green',70,185,125),metres('width','Fairway width',16,48,30),toggle('sand','Greenside bunker',true,'map')],o=>{
    const tee=rectangle(10,6,-o.length/2),green=rectangle(22,16,o.length/2),fair=rectangle(o.length-25,o.width),sand=rectangle(12,6,o.length/2-8,13);
    return planGolf({greens:[green],tees:[tee],fairways:[fair],bunkers:o.sand?[sand]:[],ranges:[],tracks:[],courses:[]},site());
  }),
  golf('golfGreen','Golf green and hole','greens',26,19),golf('golfRange','Golf driving range','ranges',165,46),golf('golfTee','Golf tee box','tees',18,10),
  golf('golfFairway','Fairway','fairways',100,30),golf('golfBunker','Sand bunker','bunkers',18,10),
  rec('discHole','Disc golf hole','One tee, basket and sign from the course planner.','golf/disc.js:25',[choice('hole','Hole layout',[1,2,3,4,5].map(value=>({value,label:'Hole '+value})),'context')],o=>{
    const t=site(),r=planDisc([{id:'disc',x:0,z:0,park:rectangle(250,250)}],t)[0],start=(o.hole-1)*3;
    const group=r.pieces.slice(start,start+3),cx=(group[0].x+group[1].x)/2,cz=(group[0].z+group[1].z)/2;
    return {...r,pieces:group.map(p=>({...p,x:p.x-cx,z:p.z-cz})),paint:r.paint.slice(start/3*2,start/3*2+2).map(({worn:w})=>({worn:{...w,x:w.x-cx,z:w.z-cz}}))};
  },['Inferred throws span 52–90 m. Each course uses a 74 m lattice.'])
];
