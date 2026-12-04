import {at,inside,lattice,put,recipe,unit,unitAt} from './layout.js';
const stoneTint={marble:[1,1,.98],granite:[.36,.39,.40],rose:[.55,.36,.34]};
const single=[0];
export function planCemetery(o,options={}) {
  const r=recipe('cemetery',o.id),yaw=options.yaw ?? o.yaw,era=options.era ?? (Number(o.era)<1920?'historic':'mixed');
  const spacing=options.plot ?? o.plot;
  const regular=o.veteran && (!options.form || options.form==='tablet');
  const count=regular?6:1,delta=Array.from({length:count},(_,i)=>(i-(count-1)/2)*spacing);
  lattice(o.box,yaw,options.row ?? o.row,spacing*count,(x,z)=>{
    if (unitAt(o.origin,x,z,36)>(options.density ?? o.density)) return;
    if (!o.interior && !inside(o.shape,x,z)) return;
    const k=unitAt(o.origin,x,z,38),mix=era==='historic'?(k<.25?'tablet':k<.43?'slant':k<.53?'marker':k<.72?'cross':k<.88?'family':'obelisk'):(k<.29?'tablet':k<.48?'slant':k<.79?'marker':k<.88?'cross':k<.96?'family':'slant');
    const form=options.form && options.form!=='mixed'?options.form:o.veteran?'tablet':mix;
    const size=o.veteran?1:.80+unitAt(o.origin,x,z,40)*.4,stone=options.stone ?? (o.veteran?'marble':k<.4?'granite':k<.75?'rose':'marble');
    const tint=stoneTint[stone];
    if (regular) {
      const valid=o.interior?delta:delta.filter(u=>inside(o.shape,...at(x,z,yaw,0,u)));
      if (valid.length===count) put(r,'veteranRow',x,z,yaw,{sz:spacing/2.35,sy:0,h:.61,tint,burial:delta,open:true,margin:.45});
      else for (const u of valid) put(r,'veteranTablet',...at(x,z,yaw,0,u),yaw+Math.PI/2,{h:.61,tint,burial:single,open:true,margin:.45});
    } else put(r,form,x,z,yaw+Math.PI/2,{sx:size,sy:size,sz:size,tint,burial:single,h:(form==='marker'?.14:form==='obelisk'?2.2:.92)*size,margin:.55,open:true});
  });
  return r;
}
