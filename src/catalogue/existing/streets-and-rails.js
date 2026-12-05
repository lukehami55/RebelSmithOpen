import {entry,range,choice,toggle,packets,instance} from './descriptor.js';
import {site,road,rectangle} from './sample-site.js';
import {generateGround} from '../../gen/ground/index.js';
import {buildNetwork} from '../../gen/roads/network.js';
import {buildRegions} from '../../gen/ground/regions.js';
import {meshRegion,surfacePacket} from '../../gen/ground/mesh.js';
import {corridor,polygonRegion} from '../../gen/ground/clip.js';
import {Paint} from '../../gen/roads/markings.js';
import {planRails,generateRails,paintCrossings} from '../../gen/rails/index.js';
import {paintLot,paintMarks} from '../../gen/ground/lots/paint.js';
import {planService,dressLane} from '../../gen/ground/lots/service.js';
const flat={height:()=>0,base:()=>0,normal:(x,z,n)=>{n[0]=n[2]=0;n[1]=1;return n;}};
const surface=(t,reg,material)=>surfacePacket(meshRegion(reg,t.bounds,2),material,flat);
const m=(key,label,min,max,d,set='map')=>range(key,label,min,max,.5,d,'m',set,'Limits show a sample of mapped dimensions.');
const length=m('length','Length',18,52,36);
const card=(id,name,what,source,options,draw,fixed=[])=>entry({id:'transport.'+id,family:'Streets and railways',name,what,source:source.map(s=>'src/gen/'+s),evidence:['Mapped centreline, road or rail class, crossings, nearby buildings and aerial pavement.'],options,draw,fixed});
const line=(len,opts={})=>road([[-len/2,0],[len/2,0]],opts);
function street(make) {return o=>{
  const t=site(32);make(t,o);const r=packets(generateGround(t));
  return {meshes:r.meshes.filter(m=>m.material!=='ground'),instances:r.instances.filter(p=>p.kind.startsWith('rail.'))};
};}
function rails(o,mode) {
  const t=site(48),rails=t.vectors.rails,r=mode!=='track'?[road([[0,-40],[0,40]],{cls:'secondary'})]:[],edges=buildNetwork(r).edges;
  for(let i=0;i<(o.tracks ?? 1);i++) {
    const z=i*4.3,pts=mode==='bridge'?[-42,-o.length/2,o.length/2,42]:[-o.length/2,o.length/2];
    for(let j=1;j<pts.length;j++) rails.push(road([[pts[j-1],z],[pts[j],z]],{id:i+'-'+j,kind:'standard_gauge',bridge:mode==='bridge'&&j===2}));
  }
  t.surfaceAt=x=>mode==='crossing'&&Math.abs(x)<6?'road':'ballast';
  const p=planRails(t,buildNetwork(r)),out=packets(generateRails(t,p,flat,{roads:edges}));
  if(mode==='crossing') {const paint=new Paint(t.bounds,flat);paintCrossings(paint,p,[.86,.86,.83]);const mesh=paint.packet();if(mesh)out.meshes.push(mesh);}
  return out;
}
export const transport=[
  card('street','Street','Mapped pavement, gutter and centre lines.',['roads/network.js:56','ground/index.js:122'],[length,choice('cls','Road class',['residential','tertiary','secondary','primary','trunk','motorway'],'map'),toggle('oneway','One-way traffic')],street((t,o)=>{t.vectors.roads=[line(o.length,{cls:o.cls,oneway:+o.oneway})];})),
  card('junction','Street junction','Corner radii and control paint follow the number and rank of joining roads.',['ground/regions.js:53','roads/control.js:23'],[choice('arms','Road arms',[3,4],'map'),length],street((t,o)=>{t.vectors.roads=[[-1,0],[1,0],[0,-1],[0,1]].slice(0,o.arms).map(([x,z],i)=>road([[0,0],[o.length*x/2,o.length*z/2]],{id:String(i),cls:'secondary'}));}),['Corner radii are 4.2, 6, 8 or 10.5 m.']),
  card('culDeSac','Cul-de-sac','A dead-end residential street ends in a standard 13 m turning bulb where infrared samples find a paved turning circle; the photo never sizes it.',['ground/regions.js:35'],[toggle('paved','Paved circle in the photo',true)],o=>{
    const t=site(32),r=line(30);t.vectors.roads=[r];t.imagery={ndvi:(x,z)=>o.paved && Math.hypot(x-15,z)<11?0:1,color:()=>false};
    const n=buildNetwork([r]),reg=buildRegions(t,n);
    return {instances:[],meshes:[surface(t,reg.street.length?reg.street:reg.road,'street')]};
  }),
  card('ramp','Highway ramp','A motorway link follows its own centreline to the main carriageway.',['roads/network.js:56','roads/gores.js:12'],[length,m('offset','Side offset',7,17,12)],street((t,o)=>{t.vectors.roads=[line(58,{cls:'motorway',oneway:1}),road([[-26,o.offset],[-9,o.offset],[o.length/2,0]],{id:'ramp',cls:'motorway',oneway:1,link:true})];})),
  card('median','Freeway median','A concrete barrier fits a narrow gap between opposing carriageways.',['roads/barriers.js:6'],[length,m('gap','Centreline spacing',14,19,16)],street((t,o)=>{t.vectors.roads=[1,-1].map(s=>road([[-s*o.length/2,s*o.gap/2],[s*o.length/2,s*o.gap/2]],{cls:'motorway',oneway:1,id:String(s),width:15}));}),['Barrier 0.82 m high, 0.60 m across the foot. Road-edge gap between -3 and 5 m.']),
  ...[['sidewalk','Sidewalk',true],['walk','Walk or path',false]].map(([id,name,sidewalk])=>card(id,name,'A mapped walking surface follows the route and its width.',['ground/regions.js:78','ground/regions.js:110'],[length,m('width','Path width',.8,6,1.6),...(sidewalk?[]:[choice('material','Surface',['concrete','gravel'],'map')])],street((t,o)=>{t.vectors.paths=[line(o.length,{cls:'footway',width:o.width,surface:o.material ?? 'concrete',sidewalk})];}))),
  card('crosswalk','Crosswalk','Crossing paint spans the mapped street.',['roads/markings.js:170'],[m('width','Street width',9,20,12)],street((t,o)=>{t.vectors.roads=[line(56,{cls:'secondary',width:o.width})];t.vectors.paths=[road([[0,-14],[0,14]],{cls:'footway',crosswalk:true})];})),
  card('lanePaint','Lane paint','Street width and direction control centre, lane and edge stripes.',['roads/network.js:78','roads/markings.js:81'],[m('width','Carriageway width',9,21,14),toggle('oneway','One-way traffic')],street((t,o)=>{t.vectors.roads=[line(55,{cls:'secondary',width:o.width,oneway:+o.oneway})];})),
  card('bridge','Road bridge','Deck, parapets, piers and graded approaches carry the road over another route.',['roads/structures.js:15','ground/decks.js:20'],[m('span','Deck length',10,42,24),m('width','Deck width',9,19,12)],street((t,o)=>{const p=[-54,-o.span/2,o.span/2,54];t.vectors.roads=p.slice(1).map((x,i)=>road([[p[i],0],[x,0]],{id:'b'+i,cls:'secondary',width:o.width,bridge:i===1,level:i===1?1:0}));t.vectors.roads.push(road([[0,-45],[0,45]],{id:'under'}));})),
  card('driveway','Driveway','Service pavement connects a street to a garage.',['ground/regions.js:40','ground/drives/plan.js:34','ground/finish.js:12'],[length,m('width','Paved width',3,6.8,4)],street((t,o)=>{t.vectors.roads=[line(o.length,{cls:'service',service:'driveway',width:o.width})];})),
  card('parking','Parking lot','A mapped parking outline is filled and striped using the available aisles and row length.',['ground/lots/plan.js:15','ground/index.js:60'],[m('length','Lot length',26,58,46),m('width','Lot width',20,52,36)],street((t,o)=>{t.vectors.parking=[rectangle(o.length,o.width)];} ),['Fallback stall pitch 2.75 m. Two-way aisle 7.2 m.']),
  card('island','Parking island','A raised strip divides parking from the drive-through lane or closes a row end.',['ground/lots/plan.js:145','ground/lots/service.js:115'],[m('length','Counter wall length',9,30,18)],o=>service(o,true)),
  card('driveThrough','Drive-through','A one-way lane passes the menu board and speaker before reaching the service window.',['ground/lots/service.js:63','ground/lots/service.js:115'],[m('length','Counter wall length',9,30,18),m('depth','Building depth',8,18,12)],o=>service(o,false),['Lane 3.5 m wide, centreline 3.1 m from the wall.']),
  card('accessible','Accessible parking stall','The stall has a blue access symbol, sign and adjoining striped aisle.',['ground/lots/plan.js:215','ground/lots/paint.js:15'],[m('depth','Stall depth',4.6,6.2,5.2),toggle('hatch','Striped access aisle',true,'context')],o=>{
    const t=site(16),p=new Paint(t.bounds,flat),stall={x:0,z:0,ux:1,uz:0,fx:0,fz:1,pitch:2.75,depth:o.depth};
    paintLot(p,[{...stall,kind:'accessible'},...(o.hatch?[{...stall,x:2.75,kind:'hatch'}]:[])]);return {meshes:[p.packet()],instances:[instance('lot.accessible',{z:o.depth/2+.35,yaw:Math.PI})]};
  }),
  ...[['track','Rail track'],['crossing','Rail crossing'],['bridge','Rail bridge']].map(([mode,name])=>card('rail.'+mode,name,'Ballast, rail heads and ties follow the alignment. Crossing panels or bridge decking replace the ordinary bed where needed.',['rails/plan.js:20','rails/index.js:19'],[length,range('tracks','Parallel tracks',1,4,1,1,'','map')],o=>rails(o,mode)))
];
function service(o,islandsOnly) {
  const t=site(40),b=rectangle(o.length,o.depth ?? 12);t.vectors.nearBuildings=[b];
  t.buildingPlan={buildings:[{id:b.id,b,reg:{ring:b.outer},kind:'pad'}],frontage:[{id:b.id,driveThrough:{x:0,z:(o.depth ?? 12)/2,dirX:0,dirZ:1}}],covers:[]};
  const lane=planService(t).lanes[0],dress=dressLane(lane,()=>true,()=>true),p=new Paint(t.bounds,flat);
  const meshes=dress.islands.map(i=>surface(t,polygonRegion([{outer:i.ring}]),'sidewalk'));
  if(islandsOnly)return {meshes,instances:[]};
  paintMarks(p,{...dress,bars:[]});meshes.push(surface(t,corridor(lane.points,lane.half),'lot'),p.packet());
  return {meshes:meshes.filter(Boolean),instances:dress.furniture.map(f=>instance(f.kind,f))};
}
