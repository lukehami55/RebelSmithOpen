// Plan: observations -> a small recipe drawn from this kit's catalogue.
import {hashString} from '../../core/rng.js';
import {nearest,rgb} from '../buildings/palette.js';
import {plain} from '../brands/names.js';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const TANK_PAINT='#e9e7e0 #d9dcd9 #dfe6ea #bcd0dc #9fbccb #c9d4c2 #a9bfae #e0d6bf #cbb998 #b9bcbc #8fa0aa #d9c9b4'.split(' ').map(rgb);
const mapped={white:'#e9e7e0',blue:'#9fbccb',green:'#a9bfae',tan:'#cbb998',beige:'#e0d6bf',grey:'#b9bcbc',gray:'#b9bcbc',silver:'#b9bcbc',yellow:'#e0d6bf'};

/** Water tower: {type:'legs'|'pedestal'|'column'|'standpipe', height, radius, bow, belly, shaft, legs, colour, text} */
export function planWaterTower(f,o,warm=false) {
  const seed=hashString(String(f.id)),height=clamp(o.top ?? 38,10,75),radius=clamp(o.radius ?? 6.5,2.2,24),known=o.core!==undefined;
  let type;
  if (known) {
    // Returns at the edge under the bowl: legs if they come in clumps, a wall if they run all the way round.
    if (o.legs>.5) type=o.ring>.85 && o.stem===null && height<radius*4.6?'standpipe':'legs';
    else type=o.stem!==null && o.stem<radius*.34 && radius<10.5 || radius<7.5?'pedestal':'column';
  } else type=/standpipe|tank/.test(f.tags?.design ?? f.tags?.structure ?? '') || f.height && f.height<radius*2.6?'standpipe':radius>9.5?'column':seed%5<3?'legs':'pedestal';
  const bow=clamp(o.bow ?? radius*.62,radius*(type==='standpipe'?.04:.22),radius*1.05),belly=type==='pedestal'?radius*.72:type==='column'?radius*.62:bow*.78;
  const name=plain(f.name).replace(/\b(water|tower|tank|standpipe|reservoir|no\.? ?\d+|#\d+)\b/gi,' ').replace(/\s+/g,' ').trim();
  const colour=mapped[String(f.color).toLowerCase()]?rgb(mapped[f.color.toLowerCase()]):/^#[\da-f]{6}$/i.test(f.color)?nearest(TANK_PAINT,rgb(f.color)):o.colour?nearest(TANK_PAINT,o.colour.map(v=>Math.min(1,v*1.15))):TANK_PAINT[seed%3];
  return {kind:'water_tower',type,height,radius,bow,belly,colour,seed,text:/^[A-Za-z][A-Za-z .'-]{2,22}$/.test(name)?name.toUpperCase():'',
    shaft:type==='pedestal'?clamp(o.stem ?? radius*.24,.9,radius*.4):type==='column'?clamp(o.stem ?? radius*.6,radius*.45,radius*.72):radius,
    legs:type==='legs'?clamp(Math.round(radius*.62/2)*2,4,12):0,riser:type==='legs' && (o.core===undefined || o.core>.2 || radius>10),confidence:o.confidence,warm};
}

/** Height and make of a mast, chimney, turbine, silo or tank. */
export function planUpright(f,o) {
  const seed=hashString(String(f.id)),t=f.tags ?? {},make=`${t['tower:construction'] ?? ''} ${t.structure ?? f.structure ?? ''} ${t.design ?? f.design ?? ''}`;
  switch (f.kind) {
    case 'wind_turbine': return {kind:f.kind,height:clamp(f.height ?? o.top ?? 82,20,120),blade:clamp((Number(t['rotor:diameter']) || 0)/2 || (f.height ?? 82)*.52,6,62),seed,confidence:o.confidence};
    case 'chimney': return {kind:f.kind,height:clamp(o.top ?? 38,10,200),radius:clamp(o.radius ?? 1.6,.6,7),seed,confidence:o.confidence};
    case 'cooling_tower': return {kind:f.kind,height:clamp(o.top ?? (o.radius ?? 8)*(o.radius>25?2.6:1.4),5,160),radius:clamp(o.radius ?? 8,2,70),seed,confidence:o.confidence};
    case 'silo': return {kind:f.kind,height:clamp(o.top ?? Math.max(12,(o.radius ?? 3)*4),6,60),radius:clamp(o.radius ?? 3,1.5,14),seed,confidence:o.confidence};
    case 'storage_tank': return {kind:f.kind,height:clamp(o.top && o.top<30?o.top:(o.radius ?? 5)>8?11:(o.radius ?? 5)*1.5,3,24),radius:clamp(o.radius ?? 4,1.2,50),seed,confidence:o.confidence};
    case 'flagpole': return {kind:f.kind,height:clamp(f.height ?? 9,5,40),seed,confidence:o.confidence};
    case 'billboard': return {kind:f.kind,height:clamp(f.height ?? 11,4,25),seed,confidence:o.confidence};
    case 'transmission_tower': {
      const v=f.voltage || Number(String(t.voltage ?? '').split(';')[0]) || 115000,height=clamp(o.top ?? f.height ?? (v>=300000?42:v>=200000?36:v>=100000?27:21),12,75);
      const type=/tubular|monopole|pole/.test(make)?'tubular':/h-?frame|portal/.test(make)?'hframe':/lattice/.test(make)?'lattice':v>=200000?'lattice':seed%2?'tubular':'hframe';
      return {kind:f.kind,type,height,arm:clamp(v>=300000?9.5:v>=200000?7:v>=100000?4.4:3,2,12),flag:/flag/.test(make),spans:f.spans ?? [],yaw:lineYaw(f),seed,confidence:o.confidence};
    }
    default: {
      const height=clamp(o.top ?? f.height ?? (f.kind==='mobile_phone_tower'?36:f.kind==='communication_mast'?40:52),8,f.height?620:140);
      const type=/guyed/.test(make) || height>95?'guyed':/lattice/.test(make)?'lattice':/monopole|tubular|freestanding/.test(make) || f.kind==='mobile_phone_tower'?'monopole':height>40?'lattice':'monopole';
      return {kind:'mast',type,height,antennas:f.kind==='mobile_phone_tower' || t['communication:mobile_phone']==='yes',seed,confidence:o.confidence};
    }
  }
}
/** Direction across the line at a tower, from its neighbours. */
function lineYaw(f) {
  const [x,z]=f.point;
  if (f.spans?.length) {
    let c=0,s=0;
    for (const [a,b] of f.spans) {const t=2*Math.atan2(b-z,a-x);c+=Math.cos(t);s+=Math.sin(t);}
    return Math.atan2(s,c)/2+Math.PI/2;
  }
  return Number.isFinite(f.orientation)?f.orientation*Math.PI/180:0;
}
