import {piece,choice,range,words} from './descriptor.js';
const rows=[
  ['boat.runabout','2.34 × 1.64 × 6.19','gen/water/pieces-power.js:26','gen/water/moorings.js:44',['07',false]],
  ['boat.pontoon','2.53 × 2.83 × 7.14','gen/water/pieces-power.js:86','gen/water/moorings.js:44',['07',false]],
  ['boat.fishing','1.95 × 1.79 × 5.18','gen/water/pieces-power.js:56','gen/water/moorings.js:44',['07',false]],
  ['boat.rowboat','1.44 × 0.89 × 3.67','gen/water/pieces-light.js:108','gen/water/moorings.js:44',['07',false]],
  ['boat.jetski','1.18 × 1.86 × 3.07','gen/water/pieces-light.js:8','gen/water/moorings.js:44',['07',false]],
  ['boat.kayak','0.72 × 0.47 × 3.28','gen/water/pieces-light.js:63','gen/water/moorings.js:44',['07',false]],
  ['boat.canoe','0.92 × 0.77 × 4.88','gen/water/pieces-light.js:91','gen/water/moorings.js:44',['07',false]],
  ['boat.paddleboard','0.8 × 0.47 × 3.24','gen/water/pieces-light.js:79','gen/water/moorings.js:44',['07',false]],
  ['boat.sailboat','2.7 × 10.5 × 8.08','gen/water/pieces-light.js:128','gen/water/moorings.js:44',['07',false]],
  ['boat.cruiser','3.38 × 4.33 × 10.32','gen/water/pieces-power.js:142','gen/water/moorings.js:44',['07',false]],
  ['water.pile','0.23 × 1 × 0.24','gen/water/pieces-shore.js:6','gen/water/docks.js:230',['07',false]],
  ['water.lift','3.33 × 3.19 × 5.01','gen/water/pieces-shore.js:29','gen/water/moorings.js:66',['0',false]],
  ['water.canopy','3.24 × 1.69 × 6.6','gen/water/pieces-shore.js:51','gen/water/moorings.js:67',['07',false]],
  ['water.raft','2.52 × 1.39 × 2.49','gen/water/pieces-shore.js:80','gen/water/moorings.js:84',['07',false]],
  ['water.buoy','0.53 × 0.69 × 0.53','gen/water/pieces-shore.js:13','gen/water/moorings.js:129',['07',false]],
  ['water.stone','1.87 × 1.04 × 1.37','gen/water/prototypes.js:15','gen/water/moorings.js:166',['7',true]],
  ['water.reeds','1.56 × 1.5 × 1.59','gen/water/prototypes.js:41','gen/water/moorings.js:170',['0',false]],
  ['water.cordgrass','1.68 × 0.93 × 1.59','gen/water/prototypes.js:42','gen/water/moorings.js:170',['0',false]],
  ['water.lily','1.52 × 0.13 × 1.55','gen/water/prototypes.js:43','gen/water/moorings.js:176',['0',false]],
];
const hulls=[[1,1,1],[.95,.94,.9],[.12,.16,.3],[.5,.07,.06],[.08,.2,.24],[.3,.32,.34],[.08,.09,.1],[.65,.55,.38]];
const craft=[[.75,.2,.05],[.82,.6,.06],[.1,.36,.12],[.06,.2,.42],[.62,.07,.08],[.06,.4,.42]];
const canvas=[[.1,.16,.32],[.36,.07,.07],[.06,.2,.14],[.5,.43,.32],[.2,.21,.23],[.07,.26,.34]];
const linearHex=c=>'#'+c.map(v=>Math.round(255*(v<=.0031308?12.92*v:1.055*v**(1/2.4)-.055)).toString(16).padStart(2,'0')).join('');
const motion=(v,set='manual')=>range('extra','Wave motion',0,1,.01,v,'×',set,'At full motion the vertical oscillation is 0.035 m plus roll and pitch. The shader reads the clock.');
export const waterEquipment=rows.map(([id,size,model,plan,[slots,lean]])=>{
  const [prefix,k]=id.split('.'),boat=prefix==='boat',small=['kayak','canoe','paddleboard'].includes(k),paints=boat?(small?craft:hulls):k==='canopy'?canvas:k==='buoy'?[[.9,.9,.88],[.85,.85,.82],[.8,.22,.05]]:null;
  const options=[],fixed=['Unscaled model measures '+size+' m (width × height × length).'];
  if(paints) options.push({...choice('paint',boat?'Hull colour':k==='canopy'?'Canvas colour':'Buoy colour',paints.map((c,i)=>({value:i,hex:linearHex(c),label:(small?['Orange','Yellow','Green','Blue','Red','Teal']:k==='canopy'?['Navy','Maroon','Green','Tan','Charcoal','Blue']:k==='buoy'?['Off white','Grey','Orange']:['White','Ivory','Navy','Red','Teal','Grey','Black','Sand'])[i]+' '+linearHex(c)})),k==='paddleboard'?'manual':'seeded'),type:'color'});
  if(boat) {
    if(k!=='paddleboard')fixed.push('The planner chooses a hull that clears the bed at all five draft samples. Hull dimensions stay fixed.');
    fixed.push('Hull fittings retain their built-in colours. Variants 0–5 sent afloat do not change the hull. Beached canoes and kayaks receive 6.');
    if(k==='paddleboard') fixed.push('Registered model absent from the mooring fleet.');
  }
  if(!slots.includes('7')) fixed.push('No surface accepts instance tint.'+(/reeds|cordgrass/.test(k)?' The shore planner sends an unused colour multiplier.':''));
  if(lean) options.push(choice('variant','Stone lean',[{value:0,label:'Upright'},{value:1,label:'Slight lean'},{value:2,label:'Strong lean'}],'manual',0,'Horizontal shift is 0, 0.23 or 0.46 times vertex height.'));
  if(k==='stone') options.push(range('size','Stone size',0,1,.01,.5,'','seeded','Scales width from 0.28 to 0.78, length to 1.15 times width and changes the mineral tint.'),range('round','Stone height',.6,1,.01,.8,'×','seeded'));
  if(k==='reeds'||k==='cordgrass') options.push(range('spread','Clump width',.9,1.3,.01,1.1,'×','seeded'),range('height','Clump height',.75,1.35,.01,1,'×','seeded'));
  if(k==='reeds') options.push(choice('bank','Bank type',['marsh','mud'],'observed'));
  if(k==='reeds') fixed.push('Mud banks also place a smaller clump at 0.6 width and depth and 0.5–0.85 height.');
  if(k==='lily') options.push(range('spread','Patch width',.8,1.4,.01,1,'×','seeded'));
  if(k==='pile') options.push(choice('style','Dock style',['plain','metal','ocean'],'context'),range('height','Pile height',.5,8,.1,2,'m','observed','Ground to deck plus exposed cap. Display interval only.'));
  if(k==='lift'||k==='canopy') options.push(choice('boat','Boat size',['runabout','pontoon','fishing','jetski'],'context'));
  if(k==='buoy') options.push(choice('size','Buoy use',[{value:1,label:'Mooring'},{value:.6,label:'Swimming area'}],'context'));
  const bob=boat&&k!=='paddleboard'||k==='buoy'?1:k==='raft'?.6:k==='lily'?.12:0;
  options.push(motion(bob,boat&&['kayak','canoe','jetski','runabout','pontoon','fishing'].includes(k)?'context':'manual'));
  fixed.push('Usual wave motion '+bob+'.'+(boat&&bob?' Lifted or beached craft use zero when placed there.':''));
  return piece({id,family:boat?'Boats':'Waterside equipment',name:words(k),what:boat?'Hull facing forward with its waterline at ground level.':'A '+words(k).toLowerCase()+' placed at a dock or along the bank.',
    evidence:['Water depth, shoreline class, bright hulls in aerial imagery and space beside docks.'],source:['src/'+model,'src/'+plan,'src/gen/water/prototypes.js:81','src/gen/water/moorings.js:15'],
    options,fixed,colour:slots.includes('7'),yawSet:k==='paddleboard'||k==='pile'?'manual':boat?'context':'seeded',
    build:o=>{
      let sx=1,sy=o.height ?? 1,sz=1,tint=paints?.[o.paint];
      if(k==='pile'){sx=sz={plain:1,metal:.42,ocean:2.1}[o.style];tint=o.style==='metal'?[1.9,2,2.05]:[1,1,1];}
      if(k==='stone'){sx=.28+o.size*.5;sz=sx*1.15;sy=sx*o.round;tint=[.8+o.size*.3,.79+o.size*.28,.76+o.size*.26];}
      if(o.spread) sx=sz=o.spread;
      if(o.bank==='mud'){sx=sz=.6;sy=.5+(o.height-.75)/.6*.35;}
      if(o.boat){const [length,beam]={runabout:[6.2,2.35],pontoon:[7.2,2.55],fishing:[5.2,1.95],jetski:[3.1,1.2]}[o.boat];sx=beam/2.4+(k==='lift'?.12:.14);sz=length/6.2;}
      if(k==='buoy') sx=sy=sz=o.size;
      if(o.boat) return [{kind:'boat.'+o.boat,y:.55},{kind:'water.lift',sx:sx-(k==='canopy'?.02:0),sz},...(k==='canopy'?[{kind:id,sx,sz,y:.05,tint,extra:o.extra}]:[])].map(p=>p.kind===id?{...p,extra:o.extra}:p);
      return [{kind:id,sx,sy,sz,tint,variant:o.variant,extra:o.extra,y:k==='stone'?-.08:k==='lily'?.012:/reeds|cordgrass/.test(k)?-.05:0}];
    }});
});
