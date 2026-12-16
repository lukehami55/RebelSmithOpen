import {linear,SCHEMES} from '../../gen/recreation/palette.js';

export const words=id=>id.split('.').pop().replace(/([a-z])([A-Z0-9])/g,'$1 $2').replaceAll('_',' ').replace(/^./,c=>c.toUpperCase());
export const range=(key,label,min,max,step,value,unit='',set='manual',note='')=>({key,label,type:'range',min,max,step,default:value,unit,set,note});
export function choice(key,label,values,set='manual',value,note='') {
  const choices=values.map(v=>typeof v==='object'?v:{value:v,label:words(String(v))});
  return {key,label,type:'choice',choices,default:value ?? choices[0].value,set,note};
}
export const toggle=(key,label,value=false,set='map')=>({key,label,type:'toggle',default:value,set});
export const stain=()=>({key:'tint',label:'Colour tint',type:'color',default:'#ffffff',choices:[{value:'#ffffff',label:'Original'},{value:'#adb8c2',label:'Cool grey'},{value:'#d4b598',label:'Warm tan'},{value:'#829d81',label:'Muted green'}],set:'manual',note:'Multiplies the original surface colour.'});
export const defaults=options=>Object.fromEntries(options.map(o=>[o.key,o.default]));
export function entry({id,family,name=words(id),what,source,evidence,options=[],fixed=[],kinds=[],draw}) {
  return {id,kinds,family,name,what,evidence,source,isNew:false,options,fixed,
    preview:draw?(o={})=>draw({...defaults(options),...o}):null};
}
export function instance(kind,p={}) {
  return {kind,x:p.x ?? 0,y:(p.y ?? 0)+(p.dy ?? 0),z:p.z ?? 0,yaw:p.yaw ?? 0,
    scale:[p.sx ?? 1,p.sy ?? 1,p.sz ?? 1],variant:p.variant ?? 0,extra:p.extra ?? 0,tint:p.tint ?? [1,1,1]};
}
const schemes=['Primary','Woodland','Teal and lime','Purple and teal','Green and gold','Red and navy','Sky blue','Desert',
  'Black','Park green','Brown','Galvanised','Bronze','Lime and red','Ivory','Navy and gold','Graphite','Silver','White target','Purple target','Timber','Charcoal','Rose','Spruce'];
const slots=['posts','deck','slide','roof','panel','accent'];
export function scheme(slot,planned=[],set='seeded',label='Equipment colours') {
  const all=[...new Set([...planned,...schemes.map((_,i)=>i)])];
  return {...choice('variant',label,all.map(i=>({value:i,label:schemes[i]+' · '+[...slot].filter(s=>s!=='0').map(s=>slots[s-1]+' '+SCHEMES[i][s-1]).join(', '),
    hexes:[...slot].filter(s=>s!=='0').map(s=>SCHEMES[i][s-1]),set:planned.includes(i)?set:'manual'})),planned.length>1?set:'manual',all[0],
    planned.length?'Game uses '+planned.map(i=>schemes[i]).join(', ')+'. Other schemes can be tried by hand.':'No planner changes the palette.'),type:'color'};
}
// The three manual stretch sliders are relative to the fitted game size. The limits are viewer examples.
export function piece({id,family,name,what,source,evidence,options=[],fixed=[],axes='xyz',yawSet='context',colour=true,build,scale=[1,1,1]}) {
  const sizes=[...axes].map(k=>range('scale'+k.toUpperCase(),{x:'Width',y:'Height',z:'Depth'}[k]+' multiplier',.5,2,.05,1,'×','manual','Relative to the placed size.'));
  const controls=[...options,...sizes,range('yaw','Direction',-180,180,1,0,'°',yawSet),...(colour?[stain()]:[])];
  return entry({id,kinds:[id],family,name,what,evidence,source,fixed,options:controls,draw:o=>{
    const parts=build?build(o):[{kind:id,sx:scale[0],sy:scale[1],sz:scale[2],variant:o.variant,extra:o.extra}];
    const a=o.yaw*Math.PI/180,c=Math.cos(a),s=Math.sin(a),tint=o.tint?linear(o.tint):null;
    return {meshes:[],instances:parts.map(p=>{
      const q=instance(p.kind,p),x=q.x,z=q.z;
      q.x=x*c+z*s;q.z=z*c-x*s;q.yaw+=a;
      if (p.kind===id || p.kind===o.form) {
        q.scale=q.scale.map((v,i)=>v*(o['scale'+'XYZ'[i]] ?? 1));
        if (tint) q.tint=q.tint.map((v,i)=>v*tint[i]);
      }
      return q;
    })};
  }});
}
// Convert a generator's packed rows without leaking colliders, callbacks or planning metadata.
export function packets(result) {
  const instances=[];
  for (const {kind,count,data} of result.instances ?? []) for (let k=0;k<count;k++) {
    const i=k*12;
    instances.push(instance(kind,{x:data[i],y:data[i+1],z:data[i+2],yaw:data[i+3],sx:data[i+4],sy:data[i+5],sz:data[i+6],
      variant:data[i+7],tint:Array.from(data.subarray(i+8,i+11)),extra:data[i+11]}));
  }
  return {meshes:result.meshes ?? [],instances};
}
