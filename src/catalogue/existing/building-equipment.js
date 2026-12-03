import {piece,range,choice} from './descriptor.js';
const rows=[
  ['bldgCondenser','0.9 × 1.13 × 0.9','gen/buildings/prototypes.js:141','gen/buildings/houseparts.js:182',''],
  ['bldgPipe','0.3 × 0.66 × 0.3','gen/buildings/prototypes.js:142','gen/buildings/flat.js:128',''],
  ['bldgBoxVent','0.48 × 0.29 × 0.48','gen/buildings/prototypes.js:143','gen/buildings/houseparts.js:83',''],
  ['bldgLamp','0.17 × 0.28 × 0.19','gen/buildings/prototypes.js:144','gen/buildings/house.js:157',''],
  ['bldgMeter','0.32 × 2.6 × 0.28','gen/buildings/prototypes.js:145','gen/buildings/houseparts.js:188',''],
  ['bldgWallPack','0.36 × 0.18 × 0.17','gen/buildings/prototypes.js:146','gen/buildings/retail.js:104',''],
  ['bldgDockGear','3.24 × 3.92 × 0.4','gen/buildings/prototypes.js:147','gen/buildings/retail.js:169',''],
  ['bldgLadder','0.44 × 1 × 0.02','gen/buildings/prototypes.js:148','',''],
  ['bldgRTU','1.13 × 1.07 × 1','gen/buildings/prototypes.js:149','gen/buildings/flat.js:124',''],
  ['bldgFan','0.92 × 0.9 × 0.92','gen/buildings/prototypes.js:150','gen/buildings/flat.js:125',''],
  ['bldgWireA','0.04 × 2.24 × 1','gen/buildings/prototypes.js:151','gen/landmarks/index.js:97',''],
  ['bldgWireB','0.04 × 4.64 × 1','gen/buildings/prototypes.js:151','gen/landmarks/index.js:97',''],
  ['bldgWireC','0.04 × 8.54 × 1','gen/buildings/prototypes.js:151','gen/landmarks/index.js:97',''],
  ['rail.ties','2.6 × 0.14 × 1.91','gen/rails/materials.js:71','gen/rails/index.js:61',''],
  ['rail.crossbuck','1.03 × 3.26 × 0.13','gen/rails/materials.js:72','gen/rails/index.js:122',''],
  ['rail.gate','1.25 × 5.9 × 0.6','gen/rails/materials.js:73','gen/rails/index.js:122',''],
];
const labels={bldgCondenser:'Air conditioner',bldgPipe:'Roof vent pipe',bldgBoxVent:'Box vent',bldgLamp:'Porch lantern',bldgMeter:'Electric meter',
  bldgWallPack:'Wall light',bldgDockGear:'Loading dock bumpers',bldgLadder:'Ladder rails',bldgRTU:'Rooftop air conditioner',bldgFan:'Roof exhaust fan',
  bldgWireA:'Short transmission span',bldgWireB:'Medium transmission span',bldgWireC:'Long transmission span','rail.ties':'Railway sleepers','rail.gate':'Crossing gate','rail.crossbuck':'Crossbuck sign'};
export const buildingEquipment=rows.map(([id,size,model,plan])=>{
  const wire=id.startsWith('bldgWire'),rail=id.startsWith('rail.'),options=[],fixed=['Unscaled model measures '+size+' m (width × height × depth).','Variant and extra have no visible effect.'];
  if(wire){const [lo,hi,sag]={A:[20,139,2.2],B:[140,259,4.6],C:[260,500,8.5]}[id.at(-1)];
    options.push(range('span','Span length',lo,hi,1,lo,'m','context',id.endsWith('C')?'500 m is the display limit. The planner has no maximum with known endpoint elevations.':'Distance between neighbouring towers.'),
      range('rise','Height difference',-20,20,.1,0,'m','observed','Example interval for terrain-dependent rise.'));
    fixed.push('Sag '+sag+' m. Width scale is ignored, height scale shears the span.');}
  if(id==='bldgRTU'||id==='bldgFan') options.push(range('size','Unit size',.8,1.3,.01,1,'×','seeded','Multiplied by the roof recipe’s unit size.'));
  if(id==='bldgRTU') options.push(range('shade','Metal brightness',.85,1.15,.01,1,'×','seeded'));
  if(id==='bldgPipe') options.push(choice('mount','Roof type',['house','rowhouse','flat'],'context'),range('pipe','House pipe height',.8,1.3,.01,1,'×','seeded','Applies to a house roof.'));
  if(id==='rail.ties') options.push(range('wear','Timber weathering',0,.99,.01,.5,'','seeded'));
  if(id==='bldgLadder') fixed.push('Only the two rails are modelled. No baseline building places this kind.');
  return piece({id,name:labels[id],family:rail?'Rail equipment':'Building fittings',what:labels[id]+(rail?' placed along the railway.':' attached to the building or power line.'),
    source:['src/'+model,...(plan?['src/'+plan]:[]),rail?'src/gen/rails/materials.js:67':'src/gen/buildings/shaders/trim.js:72'],
    evidence:[rail?'Mapped track, road crossings and track alignment.':'Roof and wall layout, or measured transmission span.'],fixed,options,axes:wire?'':'xyz',
    yawSet:!plan||id==='bldgPipe'||id==='bldgFan'?'manual':'context',
    build:o=>{
      if(wire) return [{kind:id,y:10,sy:o.rise,sz:o.span}];
      if(id==='rail.ties') return [{kind:id,tint:[.85+.3*o.wear,.85+.26*o.wear,.85+.24*o.wear]}];
      if(id==='bldgRTU') return [{kind:id,sx:2.2*o.size,sy:1.25*o.size,sz:1.5*o.size,tint:[o.shade,o.shade,o.shade]}];
      if(id==='bldgFan') return [{kind:id,sx:o.size,sy:o.size,sz:o.size}];
      if(id==='bldgPipe'){const k={house:1,rowhouse:1.2,flat:1.3}[o.mount];return [{kind:id,sx:k,sy:k===1?o.pipe:1.6,sz:k}];}
      return [{kind:id,tint:id==='bldgBoxVent'?[.05,.05,.05]:undefined}];
    }});
});
