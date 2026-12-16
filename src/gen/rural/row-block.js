import {sampleLight} from './layout.js';

// Nominal pitch, in-row spacing, mature height and foliage. A grower's
// spacing tag still wins. Keep one kit and one set of instances per form.
const fruit={across:5.5,along:4,height:3.8,form:'ornamental',tint:[.86,.98,.74]};
const varieties={
  apple:{...fruit,across:4.5,along:3,height:3.2},
  almond:{...fruit,across:6.7,along:5.5,height:5.1,tint:[.92,.98,.79]},
  walnut:{...fruit,across:8,along:7,height:6.5,form:'linden',tint:[.77,.92,.71]},
  pistachio:{...fruit,across:6.1,along:5.2,height:4.6,form:'linden'},
  citrus:{...fruit,across:6,along:4.5,height:3.7,tint:[.66,.89,.59]},
  fruit,
  grape:{across:2.9,along:12,height:1.7},
};
const orchardCodes={68:'apple',72:'citrus',75:'almond',76:'walnut',204:'pistachio',212:'citrus'};
export function variety(code,raw={}) {
  const name=String(raw.trees ?? raw.crop ?? raw.produce ?? '').toLowerCase();
  if (/citrus|orange|lemon/.test(name)) return 'citrus';
  return name.match(/apple|almond|walnut|pistachio/)?.[0] ?? orchardCodes[code] ?? 'fruit';
}
export function rowBlock(crop,p,code) {
  const name=crop==='vineyard'?'grape':p.variety ?? variety(code,p.raw);
  return {name,...varieties[name]};
}

// Pool local structure tensors over the block. Bound each gradient so
// one bright driveway cannot rotate a whole planting. Return the row
// direction in the same convention as lattice (clockwise from +z).
export function rowAxis(imagery,centres,hint) {
  if (!imagery || !centres.length) return hint;
  const light=sampleLight(imagery);
  let xx=0,xz=0,zz=0,count=0;
  for (const [x,z] of centres) for (let j=-3;j<=3;j++) for (let i=-3;i<=3;i++) {
    const a=x+i*1.73+j*.19,b=z+j*1.57-i*.13;
    const dx=light(a+.54,b)-light(a-.54,b),dz=light(a,b+.54)-light(a,b-.54);
    if (!Number.isFinite(dx+dz)) continue;
    const weight=Math.min(1,625/(dx*dx+dz*dz || 1));
    xx+=dx*dx*weight;xz+=dx*dz*weight;zz+=dz*dz*weight;count++;
  }
  const power=xx+zz;
  if (count<35 || power<6*count || Math.hypot(xx-zz,2*xz)<.22*power) return hint;
  // Suppress small angular noise between survey windows, especially on
  // cardinal rows. The phase is fixed to the world, never a clipped edge.
  const step=Math.PI/36;
  const angle=-Math.atan2(2*xz,xx-zz)/2;
  const cardinal=Math.round(angle/(Math.PI/2))*Math.PI/2;
  const bearing=Math.abs(angle-cardinal)<2*step?cardinal:angle;
  return (Math.round(bearing/step)+36)%36*step;
}
