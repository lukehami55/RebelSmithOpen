import {piece,mounted,greenhouse,TABLES,tableName,table} from '../gen/rooftop/recipe.js';
import {equipment as onCurb,cabinets,lights,metalTint} from '../gen/rooftop/equipment.js';
import {previewPieces} from '../gen/rooftop/assemble.js';

const range=(key,label,min,max,step,value,unit='m',set='observed')=>({key,label,type:'range',min,max,step,unit,default:value,set});
const choose=(key,label,values,value,set='observed')=>({key,label,type:'choice',choices:values.map(([value,label])=>({value,label})),default:value,set});
const toggle=(key,label,value,set='context')=>({key,label,type:'toggle',default:value,set});
const size=(w,h,d)=>[range('width','Width',.12,Math.max(4,w*2),.05,w),range('height','Height',.05,Math.max(2,h*2),.05,h),range('depth','Depth',.1,Math.max(4,d*2),.05,d)];
const angle=range('heading','Row orientation',-180,180,5,0,'°');
const frame=choose('frame','Frame finish',[['silver','Anodized aluminium'],['black','Black anodized']], 'silver');
const moduleColor=choose('module','Module colour',[['mono','Black monocrystalline'],['poly','Blue polycrystalline']],'mono');
const forms=choose('form','Roof form',[['gable','Gable'],['gothic','Gothic arch'],['tunnel','Round tunnel']],'gable');
const finish=choose('glazing','Cover',[['glass','Glass'],['poly','White polyethylene'],['shade','Shade cloth']],'glass');
const equipment=['Photo contrast, repeated positions and measured roof planes'];
const sun=['Dark, low-vegetation rectangles with aligned edges and a brighter surround','Mapped photovoltaic generator or repeated panel rows'];
const farm=['Mapped greenhouse footprint or pale parallel roofs on agricultural land'];
const kit=(id,name,what,kinds,options,draw,evidence,source)=>{
  const defaults=Object.fromEntries(options.map(o=>[o.key,o.default]));
  return {id:'roof.'+id,name,what,kinds:kinds.map(k=>'roof.'+k),family:'Rooftops',isNew:true,evidence,options,
    source:['src/gen/rooftop/'+source],fixed:[],preview(o={}) {return previewPieces(draw({...defaults,...o}));}};
};
const entries=[];
const modules=TABLES.flatMap(([r,c])=>[tableName(r,c,false),tableName(r,c,true)]);
for (const [rows,cols] of TABLES) {
  const n='table'+rows+'x'+cols;
  entries.push(kit(n,rows+' × '+cols+' module table','One framed photovoltaic table with individually divided laminates.',[tableName(rows,cols,false),tableName(rows,cols,true)],
    [moduleColor,frame,angle,range('tilt','Tilt',0,55,1,15,'°'),choose('layout','Module orientation',[['portrait','Portrait'],['landscape','Landscape']],'portrait')],
    o=>{const port=o.layout==='portrait',d=rows*(port?1.76:1.08)*Math.cos(o.tilt*Math.PI/180);
      return [table(0,0,{w:cols*(port?1.08:1.76),d,y:d*Math.tan(o.tilt*Math.PI/180)/2,angle:o.heading*Math.PI/180,tilt:o.tilt,rows,cols,blue:o.module==='poly',frame:o.frame})];},sun,'recipe.js'));
}
const mounts=[['flush','Flush roof rails'],['rack','Ballasted or ground rack'],['carport','Parking canopy']];
for (const [id,title,mount] of [['roofArray','Flat-roof array','rack'],['houseArray','Pitched-roof array','flush'],['carport','Solar parking canopy','carport'],['solarField','Ground-mounted solar field','rack']]) {
  const field=id==='solarField',car=id==='carport',flush=id==='houseArray';
  entries.push(kit(id,title,'Joined panel tables with a common row direction, tilt and spacing.',[...modules,'carportBent','rackBent',...(field?['inverter','fence']:[])],
    [range('rows','Table rows',1,8,1,field?4:2,''),range('columns','Tables per row',1,8,1,car?2:3,''),angle,range('tilt','Tilt',2,45,1,car?7:flush?25:14,'°'),
      range('gap','Clear row spacing',.05,6,.05,flush?.1:1.5),range('height','Low-edge clearance',.05,5,.05,car?3:flush?.09:.45),
      choose('layout','Module orientation',[['portrait','Portrait'],['landscape','Landscape']],'portrait'),moduleColor,frame,choose('mount','Mount form',mounts,mount,'context')],
    o=>{
      const parts=[],a=o.heading*Math.PI/180,r=flush?1:2,c=field?12:flush?4:6,portrait=o.layout==='portrait',w=c*(portrait?1.08:1.76),depth=r*(portrait?1.76:1.08)*Math.cos(o.tilt*Math.PI/180);
      const world=(u,v)=>[u*Math.cos(a)-v*Math.sin(a),u*Math.sin(a)+v*Math.cos(a)];
      for (let j=0;j<o.rows;j++) for (let i=0;i<o.columns;i++) {
        const v=(j-(o.rows-1)/2)*(depth+o.gap),[x,z]=world((i-(o.columns-1)/2)*(w+.12),v),slope=Math.tan(o.tilt*Math.PI/180);
        parts.push(...mounted(x,z,{w,d:depth,rows:r,cols:c,angle:a,height:(o.mount==='carport'?Math.max(2.8,o.height):o.mount==='flush'?Math.min(.15,o.height):o.height)+depth*slope/2,mount:o.mount,tilt:o.tilt,blue:o.module==='poly',frame:o.frame,y:o.mount==='flush'?((o.rows-1)/2*(depth+o.gap)-v)*slope:0}));
      }
      if (field) {
        const W=o.columns*(w+.12)+4,D=o.rows*(depth+o.gap)+5;
        for (const sign of [-1,1]) for (const [length,x,z,turn] of [[W,0,sign*D/2,0],[D,sign*W/2,0,Math.PI/2]]) {
          const n=Math.ceil(length/8);
          for (let i=0;i<n;i++) {
            const u=(i+.5-n/2)*length/n,at=world(x+Math.cos(turn)*u,z+Math.sin(turn)*u);
            parts.push(piece('fence',...at,length/n,1.9,.12,a+turn));
          }
        }
        parts.push(piece('inverter',...world(W/2-1.5,0),1.8,1.5,1.1,a));
      }
      return parts;
    },sun,car?'parking.js':field?'sites.js':'plan-roof.js'));
}
const singles=[
  ['rackBent','Panel rack support',.14,1.3,3.5],['carportBent','Cantilever canopy support',.32,3.5,5.2],
  ['inverter','Inverter and concrete pad',3,1.8,2],['fence','Solar field fence span',8,1.9,.12],
  ['hvac','Packaged air conditioner',3,1.35,2.1],['coolingCell','Twin-fan cooling cell',5.2,2.1,3.1],
  ['duct','Flanged supply duct',3,.55,.7],['walkway','Service walkway pads',4,.08,.75],['stack','Capped exhaust stack',.8,1.45,.8],
  ['dome','Domed skylight',1.55,.42,1.25],['ridgeLight','Ridge skylight',2.4,.6,3.2],['flatLight','Flat skylight',1.6,.26,2],
  ['planting','Planted roof bed',6,.3,4],['terrace','Paved terrace with chairs and planters',6,1.25,4.4],['pool','Roof pool with coping',7,.32,4],
  ['helipad','Rooftop helipad marking',16,.12,16],['endDoor','Greenhouse end doors',2.1,2.2,.14],['ridgeVent','Greenhouse ridge vent',1.1,.4,6],
];
for (const [id,name,w,h,d] of singles) {
  const evidence=id==='planting'?['Contiguous vegetation inside a flat roof in near infrared']:id==='pool'?['Bright turquoise water within an exposed roof deck']:
    id==='terrace'?['Warm paving beside planting or a pool on a large apartment roof']:id==='helipad'?['Mapped helipad inside a building footprint or an H and perimeter ring on a hospital roof']:
    ['endDoor','ridgeVent'].includes(id)?farm:['rackBent','carportBent','fence','inverter'].includes(id)?sun:equipment;
  if (cabinets.includes(id) || lights.includes(id) || id==='stack') {
    const opts=[...size(w,h,d),range('curb','Curb height',0,.7,.05,.12)];
    const kinds=[id,'curb'];
    if (cabinets.includes(id)) {
      opts.push(choose('housing','Housing finish',[['galvanized','Galvanized steel'],['cream','Painted cream'],['charcoal','Charcoal']],'galvanized'),
        choose('age','Weathering',[['clean','Clean'],['oxidized','Rust-stained']],'clean'),
        choose('fans','Fan count',[[1,'Single fan'],[2,'Twin fans']],id==='hvac'?1:2));
      kinds.push(id==='hvac'?'hvacTwin':'coolingSingle');
    } else if (id==='stack') {
      opts.push(choose('hood','Hood form',[['cap','Rain cap'],['gooseneck','Turned-down hood']],'cap'));kinds.push('hoodStack');
    } else opts.push(choose('lens','Lens finish',[['clear','Clear'],['smoke','Smoked']],'clear'));
    entries.push(kit(id,name,name+' on a flashed roof curb.',kinds,opts,
      o=>onCurb(id,0,0,o.width,o.height,o.depth,0,o),evidence,'equipment.js'));
    continue;
  }
  if (id==='inverter' || id==='duct') {
    const opts=[...size(w,h,d),choose('housing','Metal finish',[['galvanized','Galvanized'],['cream','Painted cream'],['charcoal','Charcoal']],'galvanized'),
      choose('age','Weathering',[['clean','Clean'],['oxidized','Oxidized']],'clean')];
    entries.push(kit(id,name,name+' fitted to the observed dimensions.',[id],opts,
      o=>[piece(id,0,0,o.width,o.height,o.depth,0,{tint:metalTint(o.housing,o.age)})],evidence,'equipment.js'));
    continue;
  }
  entries.push(kit(id,name,name+' fitted to the observed dimensions.',[id],size(w,h,d),o=>[piece(id,0,0,o.width,o.height,o.depth,0)],evidence,'pieces.js'));
}
for (const [id,name] of [['gable','Gabled glasshouse bay'],['gothic','Gothic hoop house'],['tunnel','Round poly tunnel'],['glassRange','Gutter-connected greenhouse range'],['coldFrame','Low cold frame']]) {
  const cold=id==='coldFrame',many=id==='glassRange',form=['gable','gothic','tunnel'].includes(id)?id:'gable',opts=[
    range('bays','Connected bays',1,12,1,many?4:1,'','map'),range('width','Bay width',1,10,.1,cold?1.8:6),
    range('length','Length',2,70,.5,cold?5:22),range('height','Ridge height',.6,7,.1,cold?.85:3.7),{...forms,default:form},finish,angle,
    toggle('doors','End doors',!cold),toggle('vents','Ridge vents',!cold)];
  entries.push(kit(id,name,'Ribbed glazing, ridge members and end walls fitted bay by bay.',[...['gable','gothic','tunnel'],'endDoor','ridgeVent'],opts,
    o=>greenhouse(0,0,{...o,angle:o.heading*Math.PI/180}),farm,'sites.js'));
}
entries.push(kit('skylightBank','Skylight bank','A row of matching curb-mounted roof lights.',['dome','ridgeLight','flatLight'],
  [...size(1.7,.4,1.4),range('count','Lights',1,12,1,5,''),range('spacing','Clear spacing',.2,12,.1,3.5),angle,
    choose('form','Lens form',[['dome','Dome'],['flatLight','Flat'],['ridgeLight','Ridge']],'dome'),choose('colour','Lens finish',[['clear','Clear'],['smoke','Smoke']],'clear')],
  o=>Array.from({length:o.count},(_,i)=>{const a=o.heading*Math.PI/180,u=(i-(o.count-1)/2)*(o.width+o.spacing);
    return piece(o.form,u*Math.cos(a),u*Math.sin(a),o.width,o.height,o.depth,a,{tint:o.colour==='smoke'?[.66,.72,.76]:[1,1,1]});}),equipment,'plan-roof.js'));
entries.push(kit('mechanicalBank','Mechanical equipment cluster','Cabinets connected by a duct and service pads.',['hvac','coolingCell','duct','walkway','stack'],
  [...size(3,1.4,1.85),range('count','Cabinets',2,8,1,3,''),range('spacing','Clear spacing',1,6,.25,2.5),choose('colour','Cabinet finish',[['light','Light grey'],['dark','Weathered grey']],'light'),angle,choose('form','Cabinet',[['hvac','Packaged unit'],['coolingCell','Cooling cell']],'hvac')],
  o=>{const out=[],a=o.heading*Math.PI/180,c=Math.cos(a),s=Math.sin(a);for(let i=0;i<o.count;i++){const u=(i-(o.count-1)/2)*(o.width+o.spacing);out.push(piece(o.form,u*c,u*s,o.width,o.height,o.depth,a,{tint:o.colour==='dark'?[.68,.72,.73]:[1,1,1]}));
    if(i+1<o.count)for(const [id,z,h,d] of [['duct',0,.52,.65],['walkway',1.15,.08,.67]]){const x=u+(o.width+o.spacing)/2;out.push(piece(id,x*c-z*s,x*s+z*c,o.spacing,h,d,a));}}return out;},equipment,'plan-roof.js'));
export const rooftop=entries;
