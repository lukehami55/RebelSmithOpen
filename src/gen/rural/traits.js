import {hashPoint} from '../../core/rng.js';

// Ratios apply to a measured size when one exists. Palette choices colour only
// painted panels, while film and stone take an overall material tint.
const ratio=(key,label,lo,hi,base=1)=>({key,label,type:'range',min:lo,max:hi,step:.05,default:base,set:'seeded'});
const select=(key,label,values)=>({key,label,type:'choice',choices:values.map(value=>({label:value,value})),default:values[0],set:'seeded'});
const tall=ratio('height','Height factor',.72,1.32),diameter=ratio('diameter','Diameter factor',.76,1.28),length=ratio('lengthFactor','Length factor',.78,1.28);
const paint=select('paint','Paint',['green','red','blue','cream']),film=select('film','Wrapping film',['white','green','black']);
const metal=select('finish','Finish',['galvanized','weathered','painted']),face=select('face','Sign face',['holding','location']);
const phase=select('phase','Rotor position',['broadside','diagonal','end-on']);
const fabric=select('fabric','Fabric',['blue','sage','red','sand']);
export const TRAITS={
  beacon:[tall,phase],windmill:[tall,{...phase,label:'Wind direction'}],airSign:[face,tall],launchSign:[tall,metal],lifeguard:[tall,metal],jettyLight:[tall,metal],
  edgeLight:[tall],edgeAmber:[tall],edgeBlue:[tall],thresholdLight:[tall],papi:[tall],windsock:[tall,fabric],
  roundBale:[diameter,length],wrappedBale:[diameter,film],squareStack:[tall,length],grainBin:[diameter,tall,metal],binFittings:[diameter,tall,metal],
  tractor:[paint,length],wagon:[metal,length],planter:[paint,length],tent:[fabric,length],trailer:[paint,length],motorhome:[paint,length],
  hookup:[tall,metal],bollard:[tall,metal],silage:[length,tall],feedBunk:[length,tall],trough:[diameter,tall],panel:[length,tall],
  flag:[tall],mausoleum:[tall,metal],columbarium:[length,metal],duneFence:[tall],tieDown:[diameter],
};
const painted={green:4,red:5,blue:0,cream:3,sage:1,sand:7};
const tints={galvanized:[1,1,1],weathered:[.62,.58,.50],painted:[.59,.73,.64],white:[1,1,1],green:[.38,.57,.30],black:[.14,.15,.16]};
export function applyTraits(name,p,selectValues) {
  const opts=TRAITS[name];if (!opts) return p;
  const values={};
  for (let i=0;i<opts.length;i++) {
    const opt=opts[i],n=hashPoint(p.x,p.z,511+i)/4294967296;
    values[opt.key]=selectValues?.[opt.key] ?? (opt.choices?opt.choices[Math.floor(n*opt.choices.length)].value:.92+n*.16);
  }
  const measure=name==='binFittings' || name==='grainBin' && p.sx!=null;
  const width=measure && !selectValues?1:values.diameter ?? 1;
  const height=measure && !selectValues?1:values.height ?? (/Bale/.test(name)?width:1);
  const dx=name==='roundBale'?values.lengthFactor:width,dz=name==='roundBale'?width:values.lengthFactor ?? width;
  p.sx=(p.sx ?? 1)*dx;p.sy=(p.sy ?? 1)*height;p.sz=(p.sz ?? 1)*dz;
  if (p.box) p.box=[p.box[0]*dx,p.box[1]*dz];if (p.h) p.h*=height;if (p.r) p.r*=width;
  if (values.paint || values.fabric) p.variant=painted[values.paint ?? values.fabric];
  if (values.finish || values.film) p.tint=tints[values.finish ?? values.film];
  if (values.phase) p.yaw+=({broadside:0,diagonal:.68,'end-on':Math.PI/2}[values.phase]);
  if (name==='airSign' && values.face==='location') p.kind='rural.locationSign';
  return p;
}
