// What the distant horizon shows of a building drawn as parts: its main masses as plain blocks, domes as two steps.
import {topPieces} from './worship-plan.js';
import {PROFILE} from './parts-roof.js';
import {footOf,LEVEL} from '../../data/building-footprints.js';

// Keep level-only towers and their stepped crowns at the same scale as readParts.
const withLevels=b=>b.height>0 || !(b.levels>0)?b:{...b,height:b.levels*LEVEL+.8};

/** [{outer,area,box,height,foot,minHeight}] standing in for the building, or the building itself. */
export function massesOf(b) {
  b=withLevels(b);
  if (!b.parts?.length || b.area<260) return [b];
  const parts=b.parts.map(withLevels).filter(p=>p.height>6 && p.area>9 && footOf(p)<p.height-1.5);
  if (!parts.length) return [b];
  const at=[(b.box[0]+b.box[2])/2,(b.box[1]+b.box[3])/2],low=parts.filter(p=>footOf(p)<3),covered=low.reduce((s,p)=>s+p.area,0),out=[];
  const top=Math.max(...parts.map(p=>p.height)),plain=low.filter(p=>p.area>b.area*.08).map(p=>p.height).sort((m,n)=>m-n),body=plain[plain.length>>1] ?? 0;
  if (covered<b.area*.7) out.push({...b,height:b.height>2 && b.height<top*.8?b.height:body || Math.min(12,top),at});
  // Only what shows from kilometres off: the larger masses and whatever stands well above them.
  // Retain up to two broad raised volumes even on a much wider podium.
  // Ignore antennae and narrow service shafts in this extra allowance.
  const small=p=>p.area<b.area*.05 && p.height<body*1.35;
  const steps=parts.filter(p=>small(p) && footOf(p)>=3 && p.area>=45 && p.height>body+1.5)
    .sort((a,b)=>Math.sqrt(b.area)*(b.height-body)-Math.sqrt(a.area)*(a.height-body)).slice(0,2);
  for (const p of parts) {
    if (small(p) && !steps.includes(p)) continue;
    const foot=footOf(p)<3?0:footOf(p)-.5,dome=/dome|onion|cone|pyramid/.test(p.roofShape ?? ''),half=Math.min(p.box[2]-p.box[0],p.box[3]-p.box[1])/2,rise=dome?Math.min(p.roofHeight || half*.9,(p.height-foot)*.7):0;
    const block=(k,y0,y1)=>{
      const cx=(p.box[0]+p.box[2])/2,cz=(p.box[1]+p.box[3])/2;
      out.push({...p,outer:k===1?p.outer:p.outer.map(([x,z])=>[cx+(x-cx)*k,cz+(z-cz)*k]),area:Math.max(46,p.area*k*k),box:p.box,height:y1,foot:y0,minHeight:0,at});
    };
    block(1,foot,p.height-rise);
    if (rise>1.5) {block(.78,p.height-rise,p.height-rise*.45);block(.42,p.height-rise*.45,p.height);}
  }
  return out.length?out:[b];
}

// Flat-shaded horizon blocks only resolve the drum, crown and tower. A crossbar
// is subpixel here. The slots and dimensions still come from the same footprint.
export function horizonTops(face,b,top,floor,deck,rise) {
  for (const q of topPieces(top,b,deck+rise)) {
    const {x,z,r,kind,y}=q,spire=kind==='cross' || kind==='spire',n=spire?4:8;
    const profile=spire || kind==='minaret'?PROFILE.cone:PROFILE[kind].filter((p,i)=>i%2===0 || !p[0]);
    const ring=(k,h)=>Array.from({length:n},(_,i)=>[x+r*k*Math.cos(i*2*Math.PI/n),floor+h,z+r*k*Math.sin(i*2*Math.PI/n)]);
    let base=ring(profile[0][0],kind==='minaret'?-1:deck-.8);
    for (const [radius,h] of profile) {
      const next=ring(radius,y+h*q.rise),colour=h===0?[.7,.68,.62]:kind==='onion'?[.19,.35,.26]:[.09,.10,.11];
      for (let i=0;i<n;i++) {
        const j=(i+1)%n;
        face(radius?[base[j],base[i],next[i],next[j]]:[base[j],base[i],next[i]],colour);
      }
      base=next;
    }
  }
}
