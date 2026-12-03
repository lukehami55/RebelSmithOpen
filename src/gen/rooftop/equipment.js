import {piece} from './recipe.js';

export const cabinets=['hvac','coolingCell'];
export const lights=['dome','flatLight','ridgeLight'];
export function equipment(name,x,z,w,h,d,angle,o={}) {
  const {housing='galvanized',age='clean',fans=name==='coolingCell'?2:1,curb=.12,hood='cap',lens='clear',y=0}=o;
  let form=name;
  if (name==='hvac' && +fans===2) form='hvacTwin';
  if (name==='coolingCell' && +fans===1) form='coolingSingle';
  if (name==='stack' && hood==='gooseneck') form='hoodStack';
  const variant=housing==='cream'?3:housing==='charcoal'?8:11;
  const tint=age==='oxidized'?[.79,.45,.27]:lens==='smoke'?[.37,.48,.58]:[1,1,1];
  const out=[piece(form,x,z,w,h,d,angle,{y:y+Math.max(0,curb-.12),variant,tint})];
  if (curb>.12) out.push(piece('curb',x,z,w*.95,curb-.12,d*.95,angle,{y}));
  return out;
}


export function metalTint(finish='galvanized',age='clean') {
  const c=finish==='cream'?[1.24,1.12,.86]:finish==='charcoal'?[.38,.42,.45]:[1,1,1];
  return age==='oxidized'?[c[0]*.89,c[1]*.53,c[2]*.29]:c;
}
export function serviceTint(x,z) {
  const k=Math.abs(Math.round(x*3+z*5));
  return metalTint(['galvanized','cream','charcoal'][k%3],k%7===0?'oxidized':'clean');
}
