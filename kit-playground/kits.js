import {regionAt} from '../src/core/region.js';
import {rng} from '../src/core/rng.js';
import {generateBuildings} from '../src/gen/buildings/index.js';
import {fitStrip} from '../src/gen/ground/drives/strip.js';
import {laneOffsets} from '../src/gen/roads/offsets.js';
import {corners} from '../src/gen/ground/lots/stalls.js';
import {makeFrame} from '../src/gen/recreation/geometry.js';
import {COURTS, courtFrames, planCourt} from '../src/gen/recreation/plan-court.js';
import {planPlayground} from '../src/gen/recreation/plan-playground.js';
import {planMarket} from '../src/gen/recreation/plan-market.js';
import {assemble} from '../src/gen/recreation/assemble.js';
import {poolFrom} from '../src/gen/yards/plan.js';
import {planPool} from '../src/gen/recreation/plan-pool.js';
import {Build} from '../src/gen/recreation/builder.js';
import {assembleDock} from '../src/gen/water/docks.js';
import {FORM_SIZE} from '../src/gen/vegetation/species.js';
import {segmentPlanes,convexHull} from '../src/data/lidar/roofs.js';

const src='src/', region=regionAt(45,-93), h=()=>0;
export const rect=(x,z,w,d)=>[[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]];
const span=(outer,kind,color,y=.015)=>({outer,holes:[],kind,color,y});
const path=(points,kind,color,width=.12,y=.041)=>({points,kind,color,width,y});
const C=(kind,x,z,extra={})=>({kind,x,z,...extra});
const pick=(label,value,options)=>({label,value,options});
const range=(label,value,min,max,step=1)=>({label,value,min,max,step});
const check=(label,value)=>({label,value});
const colors={road:'#4d5054',grass:'#78916a',walk:'#aeb1a4',chalk:'#fcf5da',water:'#488f9b',soil:'#af8e61',blue:'#648db0'};
const frames=(w,d,yaw=0)=>makeFrame(0,0,Math.cos(yaw),Math.sin(yaw),w/2,d/2);
const tile=()=>({bounds:[-100,-100,100,100],padded:[-130,-130,130,130],origin:{},seed:3,region,imagery:null,rawHeight:h,height:h,surfaceAt:()=> 'ground',clearance:()=>12,lidar:null});
const vectors=(over={})=>({...Object.fromEntries('paths rails water streams woods land zones parking pitches pools playgrounds farmland wetland sand golf crossings stops signals treeRows landmarks trees buildings nearBuildings roads addresses'.split(' ').map(k=>[k,[]])),...over});
function fromRecipe(recipe,ground=tile()){
  const packets=assemble([recipe],ground);
  const colorsByFinish={'acrylic-green':'#68977e','acrylic-blue':'#547f9c',asphalt:colors.road,'clay-red':'#af6f5d','clay-green':'#78886c','beach-court':'#bea170',concrete:colors.walk};
  return {packets, surfaces:recipe.regions.filter(r=>r.kind!=='pool').map(r=>({...r,kind:'surface.'+r.finish,color:colorsByFinish[r.finish]??colors.soil,y:.02})),title:recipe.sport};
}

export const examples={
 market:{name:'Plaza market',scope:'Optional event',source:src+'gen/recreation/plan-market.js',
 guide:['Choose a clear, pedestrian-only plaza.','Fit temporary stalls along its edges.','Leave the centre open for visitors.'],
 inputs:{length:range('Length (m)',27,10,50),depth:range('Depth (m)',16,9,24),rotation:range('Rotation (°)',0,0,90,5)},
 run(o){
 const f=frames(o.length,o.depth,o.rotation*Math.PI/180),plaza={outer:f.rect(-f.hu,-f.hv,f.hu,f.hv),holes:[]};
 const out=fromRecipe(planMarket({id:'preview',active:true,plaza,clear:()=>true}));
 out.surfaces.push(span(plaza.outer,'market.plaza',colors.walk));
 return out;
 }},
 buildings:{name:'Buildings',scope:'Tile generator',source:src+'gen/buildings/index.js',guide:['Footprint, mapped use and height.','Classify the building and choose how its parts join.','Generate walls, roof, openings and trim.'],
 inputs:{kind:pick('Mapped use','house',['house','apartments','retail','office','industrial','school']),width:range('Width (m)',16,10,32),depth:range('Depth (m)',11,8,25),height:range('Mapped height (m)',7,3,28),shape:pick('Footprint','Wing',['Rectangle','Wing'])},
 run(o){const {width:w,depth:d}=o,outer=o.shape==='Wing'?[[-w/2,-d/2],[w/2,-d/2],[w/2,0],[w/6,0],[w/6,d/2],[-w/2,d/2]]:rect(0,0,w,d);
 const b={id:'sample',outer,holes:[],area:w*d*(o.shape==='Wing'?5/6:1),box:[-w/2,-d/2,w/2,d/2],height:o.height,minHeight:0,levels:0,kind:o.kind,part:false};
 const road={id:'road',cls:'residential',points:[[-100,-19],[100,-19]],box:[-100,-19,100,-19],bridge:false,level:0};
 const packets=generateBuildings({...tile(),vectors:vectors({buildings:[b],nearBuildings:[b],roads:[road]})});if(packets.meta.errors.length)throw new Error(packets.meta.errors[0]);return {packets,details:Object.keys(packets.meta.classes).join(', ')};}},
 streets:{name:'Streets & parking',scope:'Cross-sections & stall geometry',source:src+'gen/roads/offsets.js',guide:['Road centerline, directions and parking geometry.','Place traffic lanes within the paved width.','Preview lane stripes, walks and complete stalls.'],
 inputs:{lanes:range('Lanes per direction',2,1,4),laneWidth:range('Lane width (m)',3.25,2.75,3.75,.05),oneway:check('One way',false),walk:check('Sidewalks',true),spaces:range('Parking spaces',7,0,12),angle:range('Stall skew (°)',0,0,38)},
 run(o){const f=o.lanes,b=o.oneway?0:f,half=(f+b)*o.laneWidth/2+1.1,w=48,walk=1.9;
 const l=laneOffsets({lanes:[f,b],laneWidth:o.laneWidth,half,oneway:o.oneway});
 const surfaces=[span(rect(0,0,w,2*half),'road.asphalt',colors.road)],lines=[];
 const stripe=(x,z,x1,z1,k,c=colors.chalk,a=.12)=>lines.push(path([[x,z],[x1,z1]],k,c,a));
 if(!o.oneway)for(const dz of [-.12,.12])stripe(-w/2,dz,w/2,dz,'road.centerline','#e6bd5d');
 for(const [sign,v] of [[1,l.forward],[-1,l.backward]])for(let i=1;i<v.length;i++)for(let x=-w/2+1;x<w/2-2;x+=6){const z=sign*(v[i-1]+v[i])/2;stripe(x,z,x+2.7,z,'road.lane markings');}
 if(o.walk)for(const sign of [-1,1]){surfaces.push(span(rect(0,sign*(half+walk/2),w,walk),'road.sidewalk',colors.walk),span(rect(0,sign*half,w,.21),'road.curb','#c1c4b7'));}
 if(o.spaces){const z=half+walk+5,angle=o.angle*Math.PI/180;
 surfaces.push(span(rect(0,z+1,w,11),'parking.surface','#565959'));
 for(let i=0;i<o.spaces;i++){
 const ring=corners({x:(i-(o.spaces-1)/2)*3,z,fx:Math.sin(angle),fz:Math.cos(angle),ux:1,uz:0,depth:5.5,pitch:3});
 lines.push(path([ring[0],ring[1],ring[2],ring[3]],'parking.stall stripes',colors.chalk,.11));}
 }
 return {surfaces,lines,details:`${l.forward.length} forward / ${l.backward.length} reverse lanes`};}},
 drives:{name:'Driveways',scope:'Strip-fitting helper',source:src+'gen/ground/drives/strip.js',guide:['A synthetic pavement signal and a suggested path.','Fit the paved strip around the path.','Compare sampled evidence, fitted edges and centerline.'],
 inputs:{width:range('Paved width (m)',4,2.8,7,.2),bend:range('Bend (m)',3,0,7,.5),contrast:range('Evidence contrast',90,20,100,5)},
 run(o){const centre=z=>o.bend*Math.sin(Math.PI*z/20);
 const read=(x,z)=>Math.max(0,Math.min(1,((o.width/2-Math.abs(x-centre(z)))*1.25+.5)))*(o.contrast/100);
 const input=Array.from({length:9},(_,i)=>[centre(i*2.5)+.4*Math.sin(i),i*2.5]);
 const fitted=fitStrip(input,read);
 const strip=input.map(([,z])=>[centre(z)-o.width/2,z]).concat(input.toReversed().map(([,z])=>[centre(z)+o.width/2,z]));
 const surfaces=[span(strip,'drive.pavement evidence',colors.walk),span(rect(0,-3,22,5),'road.asphalt',colors.road)];
 return {surfaces,lines:[path(input,'drive.input trace','#b96c51',.15),path(fitted.points,'drive.fitted centerline','#f5efb9',.21)],details:`Fitted widths: ${fitted.house.toFixed(1)} m and ${fitted.street.toFixed(1)} m`};}},
 recreation:{name:'Recreation',scope:'Recipe planner & assembler',source:src+'gen/recreation/index.js',guide:['Surveyed pad outline, sport or mapped play equipment.','Fit courts or equipment to the usable area.','Build surfacing, paint, fences and kit pieces.'],
 inputs:{type:pick('Site','Tennis',['Tennis','Pickleball','Basketball','Playground']),count:range('Courts (court sites)',2,1,4),size:range('Pad scale (%)',100,75,145,5),rotation:range('Rotation (°)',0,0,90,5),finish:pick('Court finish','Two-tone',['Two-tone','Asphalt','Green']),fenced:check('Court fencing',true),lit:check('Court lights',false)},
 run(o){const s=o.size/100,a=o.rotation*Math.PI/180;if(o.type==='Playground'){
 const f=frames(s*25,s*20,a),shape={outer:f.rect(-f.hu,-f.hv,f.hu,f.hv),holes:[]};
 const recipe=planPlayground({shape,frame:f,area:f.hu*f.hv*4,region,zones:[],hues:[],mapped:[],blobs:[],finish:'chips'});
 return fromRecipe(recipe);
 }
 const sport=o.type.toLowerCase(),c=COURTS[sport],f=frames((c.long+c.end*2)*s,(o.count*(c.wide+c.gap)+c.side*2)*s,a);
 const courtScale=Math.min(1,(f.hu*2-1)/c.long,(f.hv*2-1)/(o.count*c.wide));
 const courts=courtFrames(f,{sport,along:'u',rows:1,count:o.count,scale:courtScale}).map(frame=>({frame,sport}));
 return fromRecipe(planCourt({id:'court',frame:f,courts,sport,fenced:o.fenced,lit:o.lit,surface:o.finish==='Asphalt'?'asphalt':null,plain:o.finish!=='Two-tone',inner:o.finish==='Two-tone'?{cls:'blue',l:.48}:null}));}},
 props:{name:'Street furniture',scope:'Production piece catalogue',source:src+'render/props.js',guide:['Mapped street context and a furniture type.','Choose one prototype and its variant.','Place reusable copies at the selected spacing.'],
 inputs:{kind:pick('Prototype','lamp.residential',['lamp.residential','lamp.street','lamp.lot','hydrant','mailbox','bench','bin','bikerack','shelter','sign.stop','sign.speed','signal.head','lot.bollard','pole.utility']),count:range('Copies',2,1,8),spacing:range('Spacing (m)',3,1,8,.5),yaw:range('Rotation (°)',0,0,180,5),variant:range('Variant (where supported)',0,0,2)},
 run(o){return {objects:Array.from({length:o.count},(_,i)=>C(o.kind,(i-(o.count-1)/2)*o.spacing,0,{family:'props',variant:o.kind==='sign.speed'?25+o.variant*10:o.variant,yaw:o.yaw*Math.PI/180})),surfaces:[span(rect(0,0,Math.max(9,o.count*o.spacing+3),5),'road.sidewalk',colors.walk)]};}},
 yards:{name:'Yards',scope:'Pool outline fitter & prototype catalogue',source:src+'gen/yards/plan.js',guide:['Pool shape signal and regional context.','Fit a pool to the synthetic image blob.','Build the shell and preview optional yard pieces.'],
 inputs:{width:range('Pool length (m)',10,4,18),depth:range('Pool width (m)',4,3,9),fill:range('Blob fill (%)',82,55,96),climate:pick('Region','Midwest',['Midwest','Southwest']),pieces:check('Yard furniture',true)},
 run(o){const r=o.climate==='Southwest'?regionAt(33.45,-112.07):region;
 const p=poolFrom({x:1,z:1,ux:1,uz:0,long:Math.max(o.width,o.depth),short:Math.min(o.width,o.depth),fill:o.fill/100,area:o.width*o.depth*o.fill/100},r,rng(7));
 const ring=p.ring??Array.from({length:40},(_,i)=>[1+Math.cos(i*Math.PI/20)*p.radius,1+Math.sin(i*Math.PI/20)*p.radius]);
 const recipe={kind:'yard',id:'yard',regions:[],paint:[],pieces:[],fences:[],pools:[]};
 const plan=planPool({id:'yard-pool',ring,region:r,fence:false,furnish:false});
 if(plan?.pools)recipe.pools=plan.pools;
 const packets=assemble([recipe],tile());
 const fit=ring.map(([x,z])=>[x,z]);return {packets,surfaces:[span(fit,'yard.pool outline',colors.water,.038)],objects:o.pieces?[C('site.bench',-4,-5,{family:'rec'}),C('site.picnicTable',4,-6,{family:'rec'})]:[],details:p.shape??'Round above-ground footprint'};}},
 water:{name:'Water & docks',scope:'Dock assembler & boat prototype',source:src+'gen/water/docks.js',guide:['A mapped dock path and a synthetic shore level.','Choose width, finish and railing.','Assemble the dock deck, piles and optional boat.'],
 inputs:{length:range('Dock length (m)',14,5,30),width:range('Dock width (m)',2.5,1.4,5,.1),style:pick('Deck finish','plain',['plain','metal','concrete','ocean']),rail:check('Railings',true),boat:check('Runabout',true)},
 run(o){const build=new Build(620),objects=[],colliders=[],t=tile();t.height=(x,z)=>z>0?-.9:.05;
 assembleDock({x:0,z:0,id:'dock',points:[[0,-2],[0,o.length]],width:o.width,rise:.31,style:o.style,rail:o.rail},{tile:t,plan:{distance:(x,z)=>-z,level:()=>0,bed:(x,z,y)=>Math.max(-1.6,-.12*z)},build,put:p=>objects.push({...p,family:'water'}),collide:p=>colliders.push(p)});
 if(o.boat)objects.push(C('boat.runabout',o.width/2+2,o.length*.62,{family:'water',yaw:.15}));
 return {packets:{meshes:[build.packet('waterDock')].filter(Boolean),instances:[],colliders},surfaces:[span(rect(0,o.length*.66,Math.max(19,o.length),o.length*1.32),'water.surface',colors.water,0),span(rect(0,-2.5,Math.max(19,o.length),5),'shore.ground',colors.soil,.06)],objects};}},
 vegetation:{name:'Vegetation',scope:'Production form geometry',source:src+'gen/vegetation/forms.js',guide:['Tree type, observed height and crown scale.','Select the form and its level of detail.','Preview the same near, mid or far plant geometry.'],
 inputs:{kind:pick('Plant form',Object.keys(FORM_SIZE)[0],Object.keys(FORM_SIZE)),height:range('Height scale (%)',100,40,175,5),width:range('Crown scale (%)',100,50,170,5),lod:pick('Geometry tier','near',['near','mid','far']),count:range('Copies',3,1,6)},
 run(o){const pitch=Math.max(3,FORM_SIZE[o.kind][0]*.65)*o.width/100;
 return {objects:Array.from({length:o.count},(_,i)=>C('veg:'+o.kind,(i-(o.count-1)/2)*pitch,0,{family:'veg',tier:o.lod,sx:o.width/100,sy:o.height/100,sz:o.width/100,yaw:i*.72}))};}},
 lidar:{name:'LiDAR evidence',scope:'Upstream roof-plane fitting',source:src+'data/lidar/roofs.js',guide:['Synthetic 3D returns from a roof.','Fit planes to groups of points.','Feed estimated planes into building planning. No mesh is emitted by this stage.'],
 inputs:{pitch:range('Roof slope (rise/run)',.45,0,.9,.05),spacing:range('Point spacing (m)',.7,.35,1.35,.05),noise:range('Height noise (m)',.08,0,.45,.01),points:check('Show sampled points',true)},
 run(o){const random=rng(21),p=[];for(let z=-4;z<=4;z+=o.spacing)for(let x=-7;x<=7;x+=o.spacing)p.push([x,4+(4-Math.abs(z))*o.pitch+(random()-.5)*o.noise,z]);
 const fit=segmentPlanes(p.map(a=>a[0]),p.map(a=>a[2]),p.map(a=>a[1]),{spacing:o.spacing,tolerance:.16});
 return {points:o.points?p:[],planes:fit.map(plane=>({...plane,ring:convexHull(plane.members.map(i=>[p[i][0],p[i][2]]))})),surfaces:[span(rect(0,0,14,8),'lidar.footprint','#798a76')],details:`${p.length} returns · ${fit.length} fitted planes`};}}
};
