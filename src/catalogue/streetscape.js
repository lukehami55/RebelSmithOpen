import {shadeForms,shadePieces,standPieces} from '../gen/streetscape/forms.js';
import {assembleIsland,calmingSurface,shoulderRumbles} from '../gen/streetscape/assemble.js';
import {paintBands,crosswalk,yieldTeeth,schoolLegend} from '../gen/streetscape/paint.js';
import {paintGores} from '../gen/roads/gore-paint.js';
import {Paint} from '../gen/roads/markings.js';
import {plazaMesh} from '../gen/recreation/plaza.js';
import {bowlOutline} from '../gen/recreation/read-skate.js';
import {ridingMeshes,withPump} from '../gen/recreation/skate.js';
import {fixtureParts} from '../gen/recreation/fixtures.js';
import {planPool} from '../gen/recreation/plan-pool.js';
import {assemble} from '../gen/recreation/assemble.js';
import {makeFrame} from '../gen/recreation/geometry.js';
import {SCHEMES} from '../gen/recreation/palette.js';

const range=(key,label,min,max,step,value,set='observed',unit='m')=>({key,label,type:'range',min,max,step,default:value,set,unit});
const choice=(key,label,values,value=values[0],set='observed')=>({key,label,type:'choice',default:value,set,choices:values.map(value=>({value,label:String(value)}))});
const toggle=(key,label,value,set='observed')=>({key,label,type:'toggle',default:value,set});
const palette=(slot,value)=>({key:'variant',label:'Colour family',type:'color',default:value,set:'observed',choices:[0,1,2,3,4,5,6,7,9,10,11,12,14,17].map(i=>({value:i,label:SCHEMES[i][slot],hex:SCHEMES[i][slot]}))});
const width=range('width','Width',3,20,.5,7),depth=range('depth','Depth',3,15,.5,6),height=range('height','Height',2.4,5.4,.1,3.5);
const tile=()=>({key:'preview',bounds:[-64,-64,64,64],region:{},height:()=>0,field:{height:()=>0,base:()=>0,normal:(x,z,n)=>n.splice(0,3,0,1,0)},network:{edges:[]},imagery:{color:()=>[54,71,45]}});
const inst=p=>({...p,y:p.y ?? p.dy ?? 0,scale:[p.sx ?? 1,p.sy ?? 1,p.sz ?? 1]});
const pieces=p=>({instances:p.map(inst),meshes:[]});
const unpack=out=>({meshes:out.meshes,instances:out.instances.flatMap(p=>Array.from({length:p.count},(_,i)=>{
  const [x,y,z,yaw,sx,sy,sz,variant]=p.data.subarray(i*12,i*12+8);return {kind:p.kind,x,y,z,yaw,scale:[sx,sy,sz],variant};
}))});
function entry(id,family,name,kinds,what,evidence,source,options,build) {
  return {id,family,name,kinds,what,evidence:[evidence],source:[source],options,fixed:[],isNew:true,preview:o=>build({...Object.fromEntries(options.map(q=>[q.key,q.default])),...o})};
}
const shade=(form,o)=>pieces(shadePieces({x:0,z:0,form,...o},0,()=>0));
const shades=shadeForms.map(form=>entry('shade.'+form,'Park shade',({hip:'Hip canopy',gable:'Gable canopy',triangle:'Triangular sail',sail:'Four-corner sail',umbrella:'Cantilever umbrella',pavilion:'Picnic pavilion',gazebo:'Gazebo',pergola:'Pergola',bandshell:'Bandshell'})[form],['shade.'+form,'shade.post','shade.timberPost'],
  'An overhead cover on posts that reach the grade at each corner.','Mapped park shelter or a coloured canopy with a separate cast shadow.','src/gen/streetscape/forms.js',
  [width,depth,height,palette(3,2),choice('posts','Posts',['steel','timber'],'steel','map')],o=>shade(form,o)));
const banks=entry('grandstand.bank','Spectator seating','Bleacher bank',[3,5,10,15].map(n=>'grandstand.rows'+n).concat('grandstand.access','grandstand.pressBox'),
  'Joined aluminium units face the playing field.','Mapped grandstand footprint or parallel seat rows beside a pitch.','src/gen/streetscape/forms.js',
  [choice('rows','Rows',[3,5,10,15],5),range('width','Bank length',6,72,1,24),range('depth','Bank depth',2,15,.25,4),
    range('facing','Facing',0,345,15,0,'context','degrees'),palette(2,11),toggle('pressBox','Press box',false,'manual'),toggle('ramp','Access aisle',true,'context')],
  o=>{const a=o.facing*Math.PI/180;return pieces(standPieces({...o,x:0,z:0,ux:Math.cos(a),uz:-Math.sin(a)}));});

const islands=Object.entries({roundabout:'Roundabout and truck apron',splitter:'Approach splitter',refuge:'Pedestrian refuge',channelising:'Pork-chop island',median:'Raised median'}).map(([form,name])=>entry('street.'+form,'Street islands',name,['street.chevron','street.shrub'],'The apron and fill follow the space between driving lanes.',
  'Junction topology, mapped refuges, infrared vegetation and pavement contrast.','src/gen/streetscape/islands.js',
  [range('width','Length',4,32,.5,14),range('depth','Width',2,20,.5,12),
    choice('fill','Fill',['semi','mulch','infield-tan','pavers','concrete']),range('curb','Curb height',0,.22,.01,.12),choice('curbForm','Curb form',['barrier','mountable']),range('apron','Apron width',.15,2.5,.05,1.15),
    range('mound','Mound height',0,1.5,.05,.4),toggle('planting','Planting',true)],
  o=>{o={...o,form};const f=makeFrame(0,0,1,0),outer=o.form==='roundabout'?bowlOutline(0,0,1,0,o.depth,o.width,'oval'):o.form==='channelising'?[[0,-o.depth/2],[o.width/2,o.depth/2],[-o.width/2,o.depth/2]]:
    o.form==='splitter'?[[-o.width/2,0],[o.width*.24,-o.depth/2],[o.width/2,0],[o.width*.24,o.depth/2]]:f.rect(-o.width/2,-o.depth/2,o.width/2,o.depth/2);
    const t=tile(),p=new Paint(t.bounds,t.field),meshes=[],items=[];
    if (o.form==='roundabout') t.network.edges=[{a:{x:o.width*.65,z:0,key:'a',edges:[1,2,3]},b:{x:0,z:o.depth*.7,key:'b',edges:[1,2,3]}}];
    assembleIsland({...o,x:0,z:0,outer,holes:[],paint:o.fill==='asphalt'},t,p,meshes,items);
    return {instances:items.map(inst),meshes:[...meshes,p.packet()].filter(Boolean)};
  }));
const hatch=entry('street.hatch','Street islands','Hatched median',[],'Diagonal pavement stripes clipped to a median outline.',
  'Pavement with intermittent bright stripes inside the protected lane envelope.','src/gen/streetscape/assemble.js',
  [range('width','Length',4,26,.5,15),range('depth','Width',1.6,5,.2,2.8),range('pitch','Stripe pitch',.8,4,.2,2),choice('colour','Paint',['yellow','white'])],
  o=>{const t=tile(),p=new Paint(t.bounds,t.field),m=[],f=makeFrame(0,0,1,0);
    assembleIsland({...o,x:0,z:0,outer:f.rect(-o.width/2,-o.depth/2,o.width/2,o.depth/2),holes:[],form:'median',fill:'asphalt',paint:true,curb:0,mound:0,apron:0},t,p,m,[]);
    return {meshes:[...m,p.packet()].filter(Boolean),instances:[]};});
const bowls=['kidney','peanut','clover','snake'].map(form=>entry('skate.bowl.'+form,'Skateparks',form[0].toUpperCase()+form.slice(1)+' bowl',[],'A recessed floor curves into the coping and meets the deck at grade.','A mapped skatepark with a curved wall shadow and a bright return lip.','src/gen/recreation/skate.js',
  [range('width','Length',6,28,.5,14),range('span','Width',4,18,.5,9),range('depth','Bowl depth',.7,3.6,.1,1.8),
    range('transition','Transition radius',.8,5,.1,2.8),toggle('coping','Coping',true),choice('fill','Finish',['concrete','cooldeck','acrylic-grey','acrylic-blue'],'concrete','manual')],
  o=>({instances:[],meshes:ridingMeshes({bowls:[{...o,outer:bowlOutline(0,0,1,0,o.span,o.width,form),holes:[]}]},tile())})));
const pump=entry('skate.pump','Skateparks','Pump track',[],'Rollers and banked turns follow a closed riding line.','Mapped BMX or cycling pitch and a closed path or an annular footprint.','src/gen/recreation/skate.js',
  [range('width','Track width',1.6,4,.2,2.4),range('height','Roller height',.18,1,.03,.45),range('pitch','Roller pitch',3,8,.25,5),choice('fill','Surface',['asphalt','infield-brown'])],
  o=>{const points=bowlOutline(0,0,1,0,12,26,'peanut');points.push(points[0]);const recipe=withPump({regions:[{outer:[[-18,-10],[18,-10],[18,10],[-18,10]],holes:[]}]},{...o,points});return {meshes:ridingMeshes(recipe,tile()),instances:[]};});
const streetPaint=(id,name,opts,paint)=>entry(id,'Road markings',name,[],'Pavement paint follows the road bearing and finished grade.','Surviving lane or crossing tags and the paint visible on the road.','src/gen/streetscape/paint.js',opts,o=>{
  const t=tile(),p=new Paint(t.bounds,t.field);paint(p,o);return {meshes:[p.packet()].filter(Boolean),instances:[]};
});
const laneWidth=range('width','Lane width',1.1,2.5,.1,1.6);
const buffer=range('buffer','Buffer width',.3,1.4,.1,.7);
const lanes=[
  ['bike.lane','Bike lane',[laneWidth]],['bike.buffered','Buffered bike lane',[laneWidth,buffer]],
  ['bike.green','Green bike lane',[laneWidth]],['bike.separated','Separated cycle track',[laneWidth,buffer,choice('separator','Separator',['curb','post'])]],
  ['bike.sharrow','Shared-lane marking',[range('width','Carriageway half width',2.8,5,.1,3.5)]],
  ['bus.lane','Bus lane',[range('width','Lane width',2.6,3.7,.1,3),toggle('paint','Red paint',true)]],
].map(([id,name,opts])=>entry(id,'Road markings',name,id==='bike.separated'?['street.separator','street.flexPost']:[],
  'Lane limits and markings follow the carriageway.','Mapped cycleways, relative pavement colour or measured spare lane width.','src/gen/streetscape/paint.js',opts,o=>{
    const t=tile(),p=new Paint(t.bounds,t.field),shared=id==='bike.sharrow',half=shared?o.width:3;
    const band={kind:id==='bus.lane'?'bus':shared?'sharrow':'bike',side:1,width:o.width,buffer:o.buffer ?? 0,ranges:id==='bike.green'||o.paint?[[0,24]]:[]};
    paintBands(p,{points:[[-12,0],[12,0]],half,streetBands:[band]},0,24);
    const items=o.separator?Array.from({length:5},(_,i)=>({kind:o.separator==='curb'?'street.separator':'street.flexPost',variant:3,x:-10+i*5,z:half-.12-o.width-o.buffer/2})):[];
    return {meshes:[p.packet()],instances:items};
  }));
const walks=['lines','continental','ladder','zebra','brick','decorative'].map(style=>streetPaint('street.crosswalk.'+style,
  style[0].toUpperCase()+style.slice(1)+' crosswalk',[...(style==='decorative'||style==='brick'?[]:[choice('colour','Paint',['white','yellow'])]),range('width','Crossing width',1.8,5,.1,2.8),...(style==='lines'?[]:[range('pitch','Bar pitch',.7,2,.1,1.2)]),...(style==='decorative'?[toggle('rainbow','Rainbow stripes',false)]:[])],
  (p,o)=>crosswalk(p,{x:0,z:0,dx:1,dz:0},6,{...o,style})));
const teeth=streetPaint('street.yield','Yield line',[range('pitch','Tooth pitch',.65,1.3,.05,.85)],(p,o)=>yieldTeeth(p,{x:0,z:0,dx:1,dz:0},-3,3,o.pitch));
const pool=entry('aquatic.competition','Pools','Lap pool',['aquatic.block','site.poolLadder'],'Floor stripes terminate in a T below the lane ropes.','Repeated dark stripes across several longitudinal samples in a mapped pool.','src/gen/recreation/plan-pool.js',
  [range('lanes','Lane count',3,14,1,8,'observed',''),range('pitch','Lane spacing',1.8,3,.05,2.5),range('stripe','Black stripe width',.15,.5,.025,.25),range('depth','Deep end',1.2,3.6,.1,2),toggle('blocks','Starting blocks',true)],
  o=>{const hv=o.lanes*o.pitch/2,first=-hv+o.pitch/2,f=makeFrame(0,0,1,0),obs={x:0,z:0,ux:1,uz:0,hu:12.5,hv,first,pitch:o.pitch,width:o.stripe,count:o.lanes};
    const blocks=o.blocks?Array.from({length:o.lanes},(_,i)=>({x:-13.1,z:first+i*o.pitch,yaw:Math.PI/2,variant:6})):[];
    const r=planPool({id:'pool',ring:f.rect(-12.5,-hv,12.5,hv),isPublic:true,furnish:false,fence:false,swim:{lanes:obs,blocks}});r.pools[0].depth=o.depth;
    return unpack(assemble([r],tile()));
  });
const waterSlides=['flume','tube'].map(form=>entry('aquatic.'+form,'Pools',form==='tube'?'Enclosed tube slide':'Open water flume',['aquatic.'+form,'aquatic.tower'],'A raised launch platform feeds a supported flume.','An elongated coloured object extends from the deck to the water.','src/gen/recreation/read-swimming.js',
  [range('length','Length',4.5,22,.5,10),range('width','Width',1,2.4,.1,1.32),range('height','Platform height',2.2,6,.1,4.5),palette(2,4)],
  o=>pieces([{kind:'aquatic.'+form,x:0,z:-o.length/2,sx:o.width/1.32,sy:o.height/4.5,sz:o.length/10,variant:o.variant},{kind:'aquatic.tower',x:0,z:-o.length/2-.9,sy:o.height/4.5}])));
const plaza=entry('skate.plaza','Skateparks','Plaza obstacles',[],'Low concrete riding surfaces with a flush approach.',
  'Straight coping, an adjacent cast shadow and concrete top, or a mapped stair run inside a skatepark.','src/gen/recreation/plaza.js',
  [choice('form','Obstacle',['manual','hubba','bank','stairs']),range('width','Length',2,12,.25,5),range('depth','Depth',1,4,.25,2),range('height','Rise',.2,1.8,.05,.6)],
  o=>{const f=makeFrame(0,0,1,0,o.width/2,o.depth/2);return {instances:[],meshes:[plazaMesh(tile(),{...o,frame:f,outer:f.rect(-f.hu,-f.hv,f.hu,f.hv),holes:[],fill:'concrete',treads:Math.max(3,Math.round(o.depth/.36))})]};});
const calming=entry('street.calming','Road markings','Traffic calming',[],'A raised asphalt riding surface spans a mapped road.',
  'Traffic calming or raised crossing tags.','src/gen/streetscape/assemble.js',[choice('tag','Profile',['hump','table','raised_crossing']),range('length','Length',1,8,.2,4),range('width','Width',3,11,.25,6),range('height','Rise',.06,.16,.01,.11,'manual')],
  o=>{const t=tile(),p=new Paint(t.bounds,t.field),m=[];calmingSurface(t,p,m,{x:0,z:0,dx:1,dz:0},o);return {instances:[],meshes:[...m,p.packet()].filter(Boolean)};});
const school=streetPaint('street.school','School pavement legend',[range('width','Word width',2.0,3.4,.1,2.7)],(p,o)=>schoolLegend(p,{x:0,z:0,dx:1,dz:0},o.width));
const rumbles=streetPaint('street.rumble','Shoulder rumble strips',[range('pitch','Pitch',.6,1.8,.05,1.15)],
  (p,o)=>shoulderRumbles(p,{points:[[-10,0],[10,0]],half:.42,length:20,trimA:0,trimB:0},o.pitch));
const gore=entry('street.gore','Road markings','Ramp gore',[],'Solid white edges enclose a tapering pocket with chevrons where it widens.',
  'A mapped freeway fork or merge and the distance between its travel lanes.','src/gen/roads/gore-paint.js',
  [range('angle','Divergence',5,18,1,12,'map','degrees'),choice('flow','Traffic flow',['exit','entrance'])],o=>{
    const t=tile(),paint=new Paint(t.bounds,t.field),angle=o.angle*Math.PI/180;
    const edges=[[0,6,2],[angle,4.2,1]].map(([a,half,count],i)=>{
      const points=[[-55,0],[-55+120*Math.cos(a),120*Math.sin(a)]];
      return {points:o.flow==='exit'?points:points.reverse(),length:120,lanes:[count,0],laneWidth:3.4,half,oneway:true,freeway:true,link:i===1};
    });
    const out=o.flow==='exit',node={x:-55,z:0,gore:true,edges:[{out:!out,edge:edges[0]},...edges.map(edge=>({out,edge}))]};
    paintGores({...t,network:{nodes:new Map([[0,node]])},surfaceAt:()=>'road',imagery:null},paint);
    return {meshes:[paint.packet()],instances:[]};
  });
const fixtures=['dugout','scoreboard'].map(kind=>{
  const dug=kind==='dugout';
  return entry('diamond.'+kind,'Ball fields',dug?'Dugout':'Scoreboard',dug?['sport.dugout','sport.dugoutNet']:['sport.scoreboard'],
    dug?'A roof and net along a foul line.':'A panel facing the playing field.',dug?'Compact rectangular roof and shadow beside the backstop.':'Mapped scoreboard in the outfield.',
    'src/gen/recreation/fixtures.js',[range('width','Length',3,14,.25,dug?7.5:5.6),range('depth','Depth',dug?1.6:.15,dug?4.3:.55,.05,dug?2.75:.22),
      range('height','Height',dug?2:3,dug?3.2:7,.1,dug?2.68:5.05,dug?'manual':'map'),palette(3,11)],o=>pieces(fixtureParts(kind,o)));
});
const single=(id,name,family,options=[])=>entry(id,family,name,[id],name+'.','Part of a mapped or observed assembly.','src/gen/streetscape/pieces.js',options,o=>pieces([{kind:id,x:0,z:0,variant:o.variant ?? 11}]));
const furniture=[
  ['chevron','Chevron board',.67,1.82],['flexPost','Flexible delineator',.26,.85],['separator','Low curb separator',2,.13],
  ['shrub','Island shrub',1,.68],['noticeboard','Community noticeboard',2.04,2.15]
].map(([kind,name,w,h])=>{
  const id='street.'+kind,opts=[range('width',kind==='separator'?'Length':'Width',w*.65,w*1.6,.025,w),range('height','Height',h*.7,h*1.35,.025,h)];
  if(kind==='chevron')opts.push(choice('face','Chevron direction',['right','left']));
  if(kind==='flexPost')opts.push(choice('variant','Post colour',[3,17,4],3));
  return entry(id,'Street furniture',name,[id],name+'.','Placed along the outline of a mapped facility.','src/gen/streetscape/pieces.js',opts,
    o=>pieces([{kind:id,x:0,z:0,sx:(o.face==='left'?-1:1)*o.width/w,sz:kind==='shrub'?o.width/w:1,sy:o.height/h,variant:o.variant ?? 11}]));
});
export const streetscape=[...shades,...fixtures,banks,...islands,hatch,calming,school,rumbles,gore,...bowls,pump,plaza,...lanes,...walks,teeth,pool,...waterSlides,...furniture,
  single('aquatic.block','Starting block','Pools',[palette(2,6)]),single('play.climbRungs','Sloped climbing ladder','Playgrounds',[palette(5,2)]),
  entry('play.slideBanked','Playgrounds','Banked playground slide',['play.slideBanked'],'A gently curved chute joins a raised deck.','Colour and dimensions of exposed equipment.','src/gen/recreation/pieces-play-observed.js',
    [range('length','Length',1.8,7,.1,3.6),range('width','Width',.5,1.2,.05,.78),range('height','Deck height',.9,2.2,.1,1.5),palette(2,0)],o=>pieces([{kind:'play.slideBanked',x:0,z:0,sz:o.length/2.45,sx:o.width/.94,sy:o.height/1.2,variant:o.variant}]))];

