import {at,inside,lattice,put,recipe,unit} from './layout.js';
export function planCemetery(o,options={}) {
  const r=recipe('cemetery',o.id),yaw=options.yaw ?? o.yaw,era=options.era ?? (Number(o.era)<1920?'historic':'mixed');
  const spacing=options.plot ?? o.plot;
  lattice(o.box,yaw,options.row ?? o.row,spacing*3,(x,z)=>{
    if (unit(x,z,36)>(options.density ?? o.density)) return;
    if (!o.interior && ![-1,0,1].every(s=>inside(o.shape,...at(x,z,yaw,0,s*spacing)))) return;
    const k=unit(x,z,38),mix=era==='historic'?(k<.25?'tablet':k<.43?'slant':k<.53?'marker':k<.72?'cross':k<.88?'family':'obelisk'):(k<.29?'tablet':k<.48?'slant':k<.79?'marker':k<.88?'cross':k<.96?'family':'slant');
    const form=options.form && options.form!=='mixed'?options.form:o.veteran?'tablet':mix;
    const size=o.veteran?1:.80+unit(x,z,40)*.4,stone=options.stone ?? (o.veteran?'marble':k<.4?'granite':k<.75?'rose':'marble');
    const tint={marble:[1,1,.98],granite:[.36,.39,.40],rose:[.55,.36,.34]}[stone];
    put(r,form+'Row',x,z,yaw+Math.PI/2,{sx:spacing/2.35,sy:size,sz:size,tint,open:true,h:(form==='marker'?.12:form==='obelisk'?2.1:.92)*size,margin:1.15,burial:spacing});
  });
  return r;
}
