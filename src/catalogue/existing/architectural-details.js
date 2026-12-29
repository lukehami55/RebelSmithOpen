import {entry,choice,range,toggle,packets,words} from './descriptor.js';
import {wallColours,roofColours,paletteHex} from './buildings.js';
import {Sink} from '../../gen/buildings/mesh.js';
import {OPEN,MUNTIN,pane,casing,shutters} from '../../gen/buildings/openings.js';
import {bay} from '../../gen/buildings/house-joinery.js';
import {frontPorch,rearDeck} from '../../gen/buildings/porch.js';
import {chimney} from '../../gen/buildings/houseparts.js';
import {solid} from '../../gen/buildings/roof.js';
import {wallFaces} from '../../gen/buildings/faces.js';
import {placement,emitRoof,wallPolygon} from '../../gen/buildings/shell.js';
import {frame} from '../../gen/buildings/poly.js';
import {WALL,ROOF} from '../../gen/buildings/style.js';
import {rgb,DOORS,TRIM,TRIM_DARK,SHUTTERS} from '../../gen/buildings/palette.js';
import {siteSign} from '../../gen/brands/pieces.js';
import {SHAPES} from '../../gen/buildings/parts-read.js';
import {CATALOGUE} from '../../gen/brands/catalogue.js';
import {generateBuildings} from '../../gen/buildings/index.js';
import {site,rectangle} from './sample-site.js';

const F=(s,y,o=0)=>[s,y,o],place=placement(frame(0,0,0),0);
const detail=(id,name,what,ref,options,build,fixed=[])=>entry({id:'detail.'+id,name,family:'Architectural details',what,
  source:ref.map(p=>'src/gen/'+p),evidence:['Mapped materials, footprint, survey roof planes and the building recipe.'],options,fixed,
  draw:o=>{const sink=new Sink();build(sink,o);return packets(sink.output());}});
const colours=(key,label,hexes,set)=>({key,label,type:'color',choices:hexes.map(value=>({value,label:value})),default:hexes[0],set});
const swatch=(key,label,list,set='seeded')=>colours(key,label,list.map(paletteHex),set);
const names=['Single sash window','Paired sash windows','Triple window','Sliding window','Small window','Patio door','Solid door','Glazed door','Garage door','Glazed garage door',
  'Shop window','Service door','Loading door','Punched window','Shop entrance','Louver','Door with sidelight','Casement window','Lobby entrance'];
const glazing=['hung','pair','triple','slider','small','casement'];
const openings=Object.entries(OPEN).map(([key,code])=>{
  const window=glazing.includes(key),big=[8,9,10,12,14,18].includes(code),width=big?2.7:key==='triple'?2.4:key==='pair'?1.8:1;
  const opts=[range('width','Opening width',.7,big?5:3,.05,width,'m','context'),range('height','Opening height',.6,big?4:2.4,.05,window?1.3:2.1,'m','context'),
    swatch('colour',window?'Frame colour':'Panel colour',window?[...TRIM,...TRIM_DARK]:DOORS),range('seed','Pane pattern',0,255,1,33,'','seeded')];
  if(window) opts.push(toggle('bars','Window grids',false,'seeded'));
  return detail('opening.'+key,names[code],'One opening with its glass, frame or panels drawn by the opening material.',['buildings/openings.js:10','buildings/shaders/opening.js:1'],opts,
    (s,o)=>pane(s,F,0,0,o.width,o.height,code+(o.bars?MUNTIN:0),rgb(o.colour),o.seed));
});
const style={wall:rgb('#b9b4a6'),roof:rgb('#4a4744'),trim:TRIM[0],frame:TRIM[0],foundation:rgb('#8d8a84'),metalGutter:TRIM[1],roofCode:0,code:0};
const roofOpts=[choice('finish','Roof finish',Object.keys(ROOF).filter(k=>roofColours[k]),'region'),range('pitch','Rise per metre',.25,1,.025,.5,'m','observed')];
const roof=(sink,solids,o)=>emitRoof(sink,{place,solids,style:{...style,roofCode:ROOF[o.finish],roof:rgb(roofColours[o.finish][0])},seed:17});
const roofBase={rect:[-5,-3,5,3],eave:2.74,axis:'u',over:[.3,.3,.3,.3]};
const brands=CATALOGUE.filter(b=>b.text);
const brandCount=key=>CATALOGUE.filter(r=>r[key]).length;
function drawSign(s,b,form,rows,price) {
  const lines=[{text:b.text,ink:b.ink,panel:b.panel ?? b.panel2 ?? '#33363a'},...Array.from({length:rows-1},(_,i)=>({text:['MARKET','CAFE','BANK','SHOP'][i],ink:'#1f2022',panel:'#e9e6de'}))];
  siteSign(s,{dir:[1,0],ground:0,x:0,z:0},form,lines,{price});
}
export const architecture=[...openings,
  detail('shutters','Shutters and trim','Side shutters frame a window with a board casing or masonry sill.',['buildings/openings.js:46','buildings/openings.js:194'],
    [choice('casing','Trim',['board','sill','none'],'context'),swatch('paint','Shutter colour',SHUTTERS),range('width','Window width',.8,1.6,.05,1.2,'m','context')],
    (s,o)=>{pane(s,F,0,.3,o.width,1.3,OPEN.hung,TRIM[0],8);casing(s,F,0,.3,o.width,1.3,{kind:o.casing,colour:TRIM[0]});shutters(s,F,{s:0,y:.3,w:o.width,h:1.3,shutterRoom:.7},rgb(o.paint),8);}),
  detail('bay','Bay window','A three-light window projects 0.36 m from the wall.',['buildings/house-joinery.js:86'],[range('width','Window width',2.05,3,.05,2.4,'m','context'),swatch('trim','Trim colour',TRIM)],(s,o)=>{pane(s,F,0,.4,o.width,1.3,OPEN.triple,TRIM[0],2);bay(s,F,0,.4,o.width,1.3,rgb(o.trim));}),
  detail('porch','Front porch','Steps, slab, columns, ceiling and rails fitted to a door.',['buildings/entryplan.js:33','buildings/porch.js:80'],
    [choice('column','Column type',['square','turned','brick','craftsman'],'seeded'),range('width','Porch width',2.1,9,.1,4,'m','context'),range('depth','Porch depth',1.3,2.3,.1,1.9,'m','context')],
    (s,o)=>{const q={rect:[-o.width/2,0,o.width/2,o.depth],side:1,depth:o.depth,roofed:true,style:o.column,eave:3,gable:true};
      const roofPiece=solid({rect:q.rect,type:'gable',axis:'v',eave:3,slope:.45,over:[.2,.2,.2,0],porch:true});
      frontPorch(s,{p:{seed:5,era:'mid',design:{porch:q,solids:[roofPiece]}},place,face:{line:{ru:1,rv:0,u:0,v:0}},F,s:0,y:.35,g:0,w:1,grade:()=>0,style,random:()=>.4});roof(s,[roofPiece],{finish:'shingle'});}),
  detail('rearDeck','Back door deck','Floor height determines whether the back door opens onto paving, stairs or a raised timber deck.',['buildings/porch.js:224','buildings/house.js:90'],
    [range('width','Deck width',3,5.2,.1,4,'m','seeded'),range('depth','Deck depth',2.6,3.7,.1,3,'m','seeded'),range('height','Door sill above yard',.2,2.4,.05,.8,'m','observed'),colours('stain','Timber stain',['#8c7a64','#9b8f7f','#7a6a58','#8b8580'],'seeded'),toggle('left','Steps on the left',true,'seeded')],
    (sink,o)=>{const finish=['#8c7a64','#9b8f7f','#7a6a58','#8b8580'].indexOf(o.stain),stream=[(o.width-3)/2.2,.5,(o.depth-2.6)/1.1,(finish+.5)/4,.6,o.left?.2:.8];rearDeck(sink,{place,face:{line:{u:0,v:0,ru:1,rv:0,nu:0,nv:1}},s:0,y:o.height,floor:0,grade:()=>0,style,random:()=>stream.shift() ?? .5,q:{s0:-5,s1:5},id:'deck',ctx:{nearBuildings:()=>[]}});},['Below a 0.38 m drop the kit can make a concrete slab. At 2.2 m of drop the stair opening closes.']),
  detail('chimney','House chimney','A brick stack on the ridge, or one with a wide breast against the end wall, reaches 0.8 m above the ridge.',['buildings/houseparts.js:9'],
    [choice('position','Position',['ridge','gable'],'seeded'),choice('surface','Stack finish',['brick','siding'],'seeded')],
    (s,o)=>{const main=solid({...roofBase,type:'gable',slope:.5}),faces=wallFaces([main]),d={solids:[main],front:1},side=o.position==='gable'?0:null,f=faces.find(q=>q.side===0),l=f.line,k=l.len/2,u=l.u+l.ru*k+l.nu*.29,v=l.v+l.rv*k+l.nv*.29;
      chimney(s,{flue:side===null?{u:0,v:.55,hu:.4,hv:.32,side,clad:o.surface==='brick'?null:'wall'}:{u,v,hu:.36,hv:.5,side,line:l,s:k,w:.5,t:.36,clad:o.surface==='brick'?null:'wall'},place,d,style,base:0,seed:5});}),
  detail('dormer','Gabled dormer','A small cross gable interrupts the host roof and carries a window.',['buildings/rooffit.js:164','buildings/house.js:94'],
    [range('width','Dormer width',1.4,5,.1,2.4,'m','observed'),...roofOpts],(s,o)=>{const main=solid({...roofBase,type:'gable',slope:.5}),d=solid({rect:[-o.width/2,0,o.width/2,2.5],eave:4.15,slope:o.pitch,type:'gable',axis:'v',over:[.3,.3,.3,0],dormer:true});roof(s,[main,d],o);pane(s,(x,y,z)=>[x,y,2.51+z],0,3.05,.9,1,OPEN.hung,TRIM[0],2);}),
  detail('roof','Roof forms','Roof planes meet at ridges, hips and valleys.',['buildings/roof.js:13','buildings/shell.js:65'],
    [choice('form','Roof shape',['gable','hip','shed','flat'],'observed'),...roofOpts],(s,o)=>roof(s,[solid({...roofBase,type:o.form,slope:o.pitch,rise:1})],o),
    Object.entries(roofColours).map(([name,hex])=>words(name)+' colours '+hex.join(', ')+'.')),
  detail('wall','Wall finishes','Material and paint on a wall panel.',['buildings/style.js:7','buildings/palette.js:6'],
    [choice('clad','Wall finish',Object.keys(WALL),'region'),colours('paint','Wall colour',[...new Set(Object.values(wallColours).flat())],'map')],
    (s,o)=>wallPolygon(s,F,[[-2,0],[2,0],[2,3],[-2,3]],()=>3,[{code:WALL[o.clad],colour:rgb(o.paint)}],15),
    Object.entries(wallColours).map(([name,hex])=>words(name)+' colours '+hex.join(', ')+'.')),
  detail('siteSign','Roadside business sign','A monument, pylon or pole with tenant panels on both faces.',['brands/site-sign.js:14','brands/pieces.js:103'],
    [choice('form','Sign support',['monument','pylon','pole'],'map'),range('rows','Tenant panels',1,4,1,2,'','context'),toggle('price','Fuel price panel',false,'context')],(s,o)=>drawSign(s,{text:'MARKET',ink:'#f4f2ec'},o.form,o.rows,o.price)),
  detail('brands','Storefront brand recipes','A matched business sets the sign, wall bands, entrance, roof and site fittings. The preview shows its roadside lettering.',['brands/catalogue.js:13','brands/finish.js:1','brands/pieces.js:103'],
    [choice('brand','Business',brands.map(b=>({value:b.id,label:b.text})),'map')],(s,o)=>{const b=brands.find(r=>r.id===o.brand);drawSign(s,b,b.site ?? 'pylon',1,Boolean(b.fuel));},
    [CATALOGUE.length+' recipes, '+brandCount('drive')+' with drive-throughs, '+brandCount('fuel')+' fuel recipes, '+brandCount('hotel')+' hotels.','Lettering, ink, cabinet colour, main wall and base cladding, coping, canopy stripes, awning and entrance accents follow the business recipe. Roofs may be mansard, hip or parapet. Entrances may have a tower, portal, gable, awning or blade. Footprint fit controls whether wall and roof finishes accompany the sign.']),
  entry({id:'detail.parts',name:'Building parts',family:'Architectural details',what:'Mapped building parts share a finish family and join where their wall planes meet.',
    evidence:['Mapped part outlines, roof shapes, materials, heights and raised bases.'],source:['src/gen/buildings/parts-style.js:20','src/gen/buildings/parts.js:26','src/gen/buildings/parts-read.js:9','src/gen/buildings/parts-roof.js:11'],
    options:[choice('style','Building style',['classical','church','stadium','tower','plain'],'context','plain'),choice('roof','Upper roof form',[...new Set(Object.values(SHAPES))],'map','flat')],draw:o=>{
      const t=site(),tag={classical:'government',church:'church',stadium:'stadium',tower:'office',plain:'warehouse'}[o.style];
      const part=(id,l,w,h)=>({...rectangle(l,w),id,height:h,minHeight:0,levels:0,kind:tag,roofShape:'flat'});
      const b={...part('parts',55,35,14),hasParts:true,facadeMaterial:o.style==='tower'?'glass':o.style==='classical'?'stone':'',parts:[part('base',55,35,12),{...part('upper',23,18,o.style==='tower'?55:24),roofShape:o.roof==='halfhip'?'half-hipped':o.roof,roofHeight:o.roof==='flat'?0:6}]};
      if(['dome','onion','cone'].includes(o.roof)) {
        const upper=b.parts[1],r=6;Object.assign(upper,{outer:Array.from({length:20},(_,i)=>[r*Math.cos(i*Math.PI/10),r*Math.sin(i*Math.PI/10)]),box:[-r,-r,r,r],area:Math.PI*r*r});
      }
      t.vectors.buildings=t.vectors.nearBuildings=[b];const out=generateBuildings(t);if(out.meta.errors.length) throw Error(out.meta.errors[0]);return packets(out);
    }})
];
