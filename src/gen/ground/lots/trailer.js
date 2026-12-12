// Launch trailer, facing +z. The origin is the axle contact point so both
// tires meet the grade. The coupler overlaps the tow ball behind the SUV.
import {C,box,rod,slab,at} from '../../../render/props-shapes.js';

export function boatTrailer() {
  const parts=[box(1.92,.12,.12,C.galv,0,.39,-1.62),box(.13,.12,1.55,C.steel,0,.45,3.31),
    box(.16,.15,.28,C.black,0,.49,4.02),box(.08,.61,.09,C.galv,0,.76,2.64),
    rod([-.99,.31,0],[.99,.31,0],.07,C.iron)];
  for (const s of [-1,1]) {
    parts.push(box(.1,.14,3.15,C.galv,s*.78,.41,-.08),
      rod([s*.78,.41,1.47],[0,.45,3.12],.075,C.galv,4),
      rod([s*.84,.31,0],[s*1.06,.31,0],.31,C.rubber,12,.31,false),
      rod([s*1.06,.31,0],[s*1.08,.31,0],.17,C.edge,8,.17,false),
      box(.3,.065,.87,C.steel,s*.95,.67,0),box(.2,.12,.07,C.red,s*.82,.44,-1.71),
      box(.11,.15,3.1,C.wood,s*.45,.55,-.04));
  }
  // A small skiff with a tapered bow, inset cockpit and transverse seats.
  const hull=[[-.8,-1.54],[.8,-1.54],[.8,1.1],[.58,1.96],[0,2.56],[-.58,1.96],[-.8,1.1]];
  const layer=(outline,h,y,c)=>at(slab(outline,h,c),0,y,0,Math.PI/2);
  parts.push(layer(hull,.49,.86,'#e3e3d9'),layer(hull,.07,1.14,C.blue),
    layer(hull.map(([x,z])=>[x*.89,z*.91]),.022,1.18,C.dark));
  for (const z of [-1,.19,1.26]) parts.push(box(1.46,.09,.35,C.edge,0,1.23,z));
  return parts;
}
