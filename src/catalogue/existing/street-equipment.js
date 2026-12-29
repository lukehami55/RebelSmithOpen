import {choice,piece,range,words} from './descriptor.js';

import {Sink} from '../../gen/buildings/mesh.js';
import {lettering} from '../../gen/buildings/signs.js';
import {SPANS} from '../../gen/props/spans.js';

const rows=[
  ['sign.stop','0.76 × 2.86 × 0.06','render/props-signs.js:37','gen/props/index.js:99',''],
  ['sign.bus','0.4 × 2.81 × 0.07','render/props-signs.js:37','gen/props/index.js:157',''],
  ['sign.speed','0.61 × 2.81 × 0.06','render/props-signs.js:38','gen/props/index.js:232',''],
  ['sign.street','1.02 × 3.27 × 1.02','render/props-signs.js:39','gen/props/index.js:117',''],
  ['sign.yield','0.91 × 2.83 × 0.06','render/props-signs.js:40','gen/props/index.js:141',''],
  ['sign.crossing','1.08 × 3.08 × 0.06','render/props-signs.js:40','gen/props/index.js:151',''],
  ['sign.oneway','0.91 × 2.73 × 0.07','render/props-signs.js:41','gen/props/index.js:111',''],
  ['sign.parking','0.31 × 2.66 × 0.07','render/props-signs.js:42','',''],
  ['sign.curve','1.08 × 3.08 × 0.06','render/props-signs.js:46','gen/props/warnings.js:84',''],
  ['sign.curve.left','1.08 × 3.08 × 0.06','render/props-signs.js:46','gen/props/warnings.js:84',''],
  ['sign.chevron','0.46 × 2.4 × 0.06','render/props-signs.js:46','gen/props/warnings.js:84',''],
  ['sign.chevron.left','0.46 × 2.4 × 0.06','render/props-signs.js:46','gen/props/warnings.js:84',''],
  ['sign.arrows','1.22 × 2.3 × 0.06','render/props-signs.js:46','gen/props/warnings.js:84',''],
  ['sign.delineator','0.09 × 1.71 × 0.04','render/props-signs.js:50','gen/props/index.js:342',''],
  ['road.culvert','0.4 × 0.4 × 1.22','render/props-signs.js:52','gen/props/culverts.js:46',''],
  ['lamp.street','0.56 × 9.26 × 2.87','render/props-poles.js:120','gen/props/index.js:157',''],
  ['lamp.highway','0.56 × 12.35 × 3.69','render/props-poles.js:120','gen/props/index.js:189',''],
  ['lamp.residential','0.39 × 5.85 × 0.46','render/props-poles.js:121','gen/props/index.js:184',''],
  ['lamp.lot','2 × 8.35 × 0.62','render/props-poles.js:121','gen/props/index.js:256',''],
  ['lamp.flood','3.14 × 16.35 × 0.77','render/props-poles.js:48','gen/props/index.js:158',''],
  ['signal.mast','1.46 × 7.18 × 1.99','render/props-poles.js:122','gen/props/index.js:73',''],
  ['signal.head','0.63 × 1.4 × 0.54','render/props-poles.js:122','gen/props/index.js:82',''],
  ['pole.utility','2.52 × 10.62 × 0.45','render/props-poles.js:127','gen/props/pole-lines.js:212',''],
  ['pole.line','2.52 × 10.62 × 0.34','render/props-poles.js:127','gen/props/pole-lines.js:212',''],
  ['pole.single','0.34 × 10.88 × 0.34','render/props-poles.js:127','gen/props/pole-lines.js:212',''],
  ['pole.tap','0.74 × 10.88 × 0.45','render/props-poles.js:127','gen/props/pole-lines.js:212',''],
  ['pole.arm','0.28 × 0.8 × 2.22','render/props-poles.js:142','gen/props/pole-lines.js:220',''],
  ['pole.guy','0.05 × 9.01 × 3.84','render/props-poles.js:146','gen/props/pole-lines.js:218',''],
  ['pylon','11.05 × 27.43 × 5.22','render/props-poles.js:149','gen/props/index.js:158',''],
  ['hydrant','0.44 × 0.89 × 0.37','render/props-furniture.js:5','gen/props/index.js:157',''],
  ['bench','1.65 × 1.11 × 0.61','render/props-furniture.js:16','gen/props/index.js:157',''],
  ['bin','0.57 × 1.12 × 0.57','render/props-furniture.js:27','gen/props/index.js:157',''],
  ['mailbox','0.24 × 1.49 × 0.54','render/props-furniture.js:34','gen/props/index.js:246',''],
  ['mailbox.brick','0.63 × 1.44 × 0.63','render/props-furniture.js:86','gen/props/index.js:82',''],
  ['mailbox.tan','0.63 × 1.44 × 0.63','render/props-furniture.js:86','gen/props/index.js:82',''],
  ['mailbox.iron','0.23 × 1.54 × 0.6','render/props-furniture.js:104','gen/props/index.js:83',''],
  ['mailbox.white','0.23 × 1.52 × 0.6','render/props-furniture.js:104','gen/props/index.js:83',''],
  ['shelter','3.55 × 3.13 × 1.67','render/props-furniture.js:56','gen/props/index.js:157',''],
  ['bikerack','0.88 × 1 × 0.18','render/props-furniture.js:129','gen/props/index.js:158',''],
  ['mailbox.cluster','1.19 × 1.92 × 0.48','render/props-furniture.js:76','gen/props/index.js:253',''],
  ['lamp.walk','0.68 × 4.58 × 0.68','render/props-campus.js:7','gen/props/campus.js:120',''],
  ['lamp.acorn','0.51 × 4.42 × 0.51','render/props-campus.js:15','gen/props/campus.js:120',''],
  ['rack.row','4.5 × 1.02 × 1.9','render/props-campus.js:23','gen/props/campus.js:92',''],
  ['banner.pair','1.24 × 3.33 × 0.03','render/props-campus.js:80','gen/props/campus.js:125',''],
  ['help.point','0.54 × 3.09 × 0.52','render/props-campus.js:28','gen/props/campus.js:146',''],
  ['art.figure','1.7 × 3.75 × 1.7','render/props-campus.js:39','gen/props/index.js:70',''],
  ['art.plates','2.3 × 3.7 × 2.3','render/props-campus.js:51','gen/props/index.js:73',''],
  ['art.stone','1.7 × 1.81 × 1.4','render/props-campus.js:60','gen/props/index.js:71',''],
  ['fountain.round','5.36 × 2.42 × 5.36','render/props-campus.js:64','gen/props/index.js:62',''],
  ['flats.pen','4.02 × 1.88 × 4.86','render/props-lot.js:41','gen/props/flats-yard.js:66',''],
  ['flats.carport','2.77 × 2.45 × 5.57','render/props-lot.js:52','gen/props/flats-yard.js:43',''],
  ['flats.sign','2.56 × 1.47 × 0.62','render/props-lot.js:54','gen/props/flats-yard.js:95',''],
  ['newspaper','0.52 × 1.39 × 0.44','render/props-furniture.js:131','gen/props/index.js:205',''],
  ['board.menu','0.62 × 1.02 × 0.5','render/props-furniture.js:155','gen/props/sidewalk.js:140',''],
  ['bin.cart','0.51 × 1.06 × 0.57','render/props-furniture.js:89','',''],
  ['parking.meter','0.23 × 1.74 × 0.2','render/props-furniture.js:95','',''],
  ['planter','1.12 × 0.98 × 1.12','render/props-furniture.js:107','gen/props/index.js:205',''],
  ['tree.grate','1.28 × 0.16 × 1.27','render/props-furniture.js:114','',''],
  ['utility.cabinet','0.87 × 1.59 × 0.61','render/props-furniture.js:101','gen/props/index.js:77',''],
  ['utility.transformer','1.46 × 1.33 × 1.19','render/props-furniture.js:133','',''],
  ['utility.cover','0.65 × 0.12 × 0.65','render/props-furniture.js:135','gen/props/index.js:200',''],
  ['lot.accessible','0.31 × 2.26 × 0.19','render/props-lot.js:40','gen/ground/parking.js:31',''],
  ['lot.stop','1.83 × 0.38 × 0.23','render/props-lot.js:42','gen/ground/parking.js:35',''],
  ['lot.corral','2.51 × 3 × 4.88','render/props-lot.js:43','gen/props/index.js:264',''],
  ['lot.menu','2.76 × 2.75 × 0.59','render/props-lot.js:44','gen/ground/lots/service.js:139',''],
  ['lot.speaker','0.49 × 1.64 × 0.43','render/props-lot.js:47','gen/ground/lots/service.js:140',''],
  ['lot.clearance','3.04 × 3.4 × 0.27','render/props-lot.js:51','gen/ground/lots/service.js:142',''],
  ['lot.air','1.08 × 1.83 × 0.71','render/props-lot.js:54','gen/ground/lots/service.js:169',''],
  ['lot.bollard','0.25 × 1.27 × 0.27','render/props-lot.js:58','gen/ground/lots/service.js:172',''],
  ['wire','2.2 × 0.78 × 1','render/props.js:114','gen/props/pole-lines.js:180',''],
  ['wire.one','0.03 × 0.78 × 1','render/props.js:114','gen/props/pole-lines.js:182',''],
  ['wire.low','0.15 × 2 × 1','render/props.js:114','gen/props/pole-lines.js:183',''],
];
const labels={'lamp.walk':'Walk lamp, round head','lamp.acorn':'Walk lamp, glass acorn','rack.row':'Row of bicycle hoops','help.point':'Emergency help point','banner.pair':'Pair of banners on a lamp post','lamp.street':'Street lamp','lamp.highway':'Highway lamp','lamp.lot':'Parking lot lamp','lamp.residential':'Residential lantern','lamp.flood':'Floodlight',
  'sign.bus':'Bus stop sign','sign.stop':'Stop sign','sign.street':'Street name blades','sign.oneway':'One-way sign','sign.yield':'Yield sign','sign.speed':'Speed limit sign',
  'sign.crossing':'Pedestrian crossing sign','sign.parking':'Parking sign','sign.curve':'Curve ahead, to the right','sign.curve.left':'Curve ahead, to the left','sign.chevron':'Curve chevron, to the right','sign.chevron.left':'Curve chevron, to the left','sign.arrows':'Arrow board at the end of a road','sign.delineator':'Reflector post','road.culvert':'Mouth of a culvert pipe','mailbox.cluster':'Cluster mailbox','mailbox.brick':'Mailbox in a brick pier','mailbox.tan':'Mailbox in a pier of tan brick','mailbox.iron':'Mailbox on a cast post','mailbox.white':'Mailbox on a white post','signal.mast':'Traffic signal mast','signal.head':'Traffic signal head',
  'pole.utility':'Utility pole with transformer','pole.line':'Utility pole','pole.single':'Single phase pole','pole.tap':'Single phase pole with transformer','pole.arm':'Street lamp on a pole','pole.guy':'Pole guy wire',
  'utility.cover':'Manhole cover','tree.grate':'Tree grate','parking.meter':'Parking meter','bin.cart':'Wheeled bin','utility.transformer':'Ground transformer',
  'utility.cabinet':'Controller cabinet','flats.pen':'Dumpster in its pen','flats.carport':'Carport over one stall','flats.sign':'Sign of an apartment complex','lot.accessible':'Accessible parking sign','lot.stop':'Wheel stop','lot.menu':'Drive-through menu','lot.air':'Tyre air station',
  'lot.clearance':'Clearance bar','lot.corral':'Shopping cart corral','lot.speaker':'Order speaker',bikerack:'Bicycle rack',pylon:'Power pylon',shelter:'Bus shelter',wire:'Overhead wires','wire.one':'Single overhead wire','wire.low':'House supply and phone cables'};
export const streetEquipment=rows.map(([id,size,model,plan])=>{
  plan ||= {'lot.stop':'gen/ground/parking.js:35','lot.accessible':'gen/ground/parking.js:31'}[id];
  const name=labels[id] ?? words(id),options=[],fixed=['Unscaled model measures '+size+' m (width × height × depth).'];
  const wire=id in SPANS,signal=id.startsWith('signal.');
  if(!plan) fixed.push('Registered model with no placement in the baseline street planner.');
  if(id.startsWith('sign.')||['lot.accessible','lot.menu','lot.clearance','lot.corral','lot.air'].includes(id)) fixed.push('Printed faces keep their atlas colours when the post is tinted.');
  const faces={'sign.stop':'Red octagon with STOP','sign.bus':'Blue bus stop marker','sign.yield':'Inverted red and white triangle','sign.crossing':'Yellow pedestrian crossing diamond','sign.oneway':'One-way arrow','sign.parking':'Parking restriction','sign.curve':'Yellow curve diamond','sign.curve.left':'Yellow curve diamond','sign.chevron':'Black chevron on yellow','sign.chevron.left':'Black chevron on yellow','sign.arrows':'Two-headed black arrow on yellow','lot.corral':'Shopping cart return','lot.menu':'Two menu boards and one specials board','lot.clearance':'Overhead clearance sign','lot.air':'Air pump instructions','lot.accessible':'Wheelchair sign'};
  if(faces[id])fixed.push('Fixed face: '+faces[id]+'.');
  if(id==='sign.street') options.push(choice('across','Upper street name',['OAK ST','MAPLE AVE','PARK BLVD'],'map'),choice('along','Lower street name',['MAIN ST','LAKE DR','PINE RD'],'map'));
  if(id==='sign.speed') options.push(choice('variant','Speed limit',Array.from({length:16},(_,i)=>{const value=10+5*i;return {value,label:value+' mph',set:value>75?'manual':'map'};}),'map',35,'The road speed is rounded to 5 mph. A mapped maximum of 34 m/s yields 75 mph. The atlas also has 80 and 85 mph faces. Zero keeps the printed 30 mph face.'));
  if(id==='mailbox') options.push(choice('variant','Mailbox type',['Rural','Galvanised','Locking'].map((label,value)=>({label,value})),'seeded'));
  if(signal) {
    options.push(range('reach','Arm length',2,24,.1,8,'m','context','Distance from the far corner to the innermost lane plus 0.4 m. Longer arms are skipped.'),
      range('heads','Signal heads',1,4,1,2,'','context'),choice('phase','Traffic phase',[{value:0,label:'First direction'},{value:1,label:'Cross direction'}],'context'),
      range('offset','Junction clock offset',0,42.3576,.0424,0,'s','seeded','One of 1,000 offsets within a 42.4 s cycle.'));
    fixed.push('Heads mount at 5.35 m. The mast receives the phase in extra, but only the head uses it for light timing.');
  } else fixed.push('The extra placement value is unused.');
  if(id==='lot.corral')fixed.push('The lot planner sends a number from 0 to 2. All three draw the same frame and printed sign.');
  if(wire){options.push(range('span','Pole spacing',1,84,.1,40,'m','context','About 40 m in town, 60 m in the country. Longer runs than 84 m are skipped.'),range('rise','Height difference',-10,10,.1,0,'m','observed','Preview interval. The terrain sets the actual rise.'));fixed.push('Conductors sag '+SPANS[id].sag+' m. The renderer ignores width scale and shears the span by the height difference.');}
  if(!signal&&!wire&&!['mailbox','sign.speed'].includes(id)) fixed.push('The face and shape are built into the model. Variant has no visible effect.');
  const descriptor=piece({id,family:'Street furniture',name,what:signal?'One head per lane hangs from the far corner mast.':name+' placed along a street or in a parking area.',
    source:['src/'+model,...(plan?['src/'+plan]:[]),'src/render/props.js:18','src/render/instancer.js:135'],evidence:['Mapped roadside furniture, road class, lane layout and frontage.'],
    fixed,options,axes:wire?'':'xyz',yawSet:plan&&id!=='utility.cover'?'context':'manual',
    build:o=>{
      if(signal) return [{kind:'signal.mast',variant:o.reach,extra:o.phase},...Array.from({length:o.heads},(_,i)=>({kind:'signal.head',x:-(o.reach-.4)*(i+1)/o.heads,y:5.35,variant:o.phase,extra:o.offset}))];
      if(wire) {const pole=id==='wire.one'?'pole.single':'pole.line';return [{kind:pole},{kind:pole,z:o.span,y:o.rise},{kind:id,y:{wire:9.3,'wire.one':10.36,'wire.low':7.62}[id],sz:o.span,sy:o.rise}];}
      return [{kind:id,variant:o.variant}];
    }});
  if(id==='sign.street'){
    const draw=descriptor.preview;
    descriptor.source.push('src/gen/props/index.js:27');
    descriptor.fixed.push('Street suffixes are abbreviated. Each blade takes up to 22 uppercase characters.');
    descriptor.preview=(o={})=>{
      const out=draw(o),sign=out.instances[0],s=Math.sin(sign.yaw),c=Math.cos(sign.yaw),[w,h,d]=sign.scale,sink=new Sink();
      for(const [name,height,nx,nz,span,depth] of [[o.across ?? 'OAK ST',2.9,s,c,w,d],[o.across ?? 'OAK ST',2.9,-s,-c,w,d],[o.along ?? 'MAIN ST',2.7,c,-s,d,w],[o.along ?? 'MAIN ST',2.7,-c,s,d,w]])
        lettering(sink,(u,v,z=0)=>[nz*u*span+nx*z*depth,v*h,-nx*u*span+nz*z*depth],0,height-.06,.12,name,[.86,.88,.86],.86,.0165,.045);
      return {...out,meshes:sink.output().meshes};
    };
  }
  return descriptor;
});
