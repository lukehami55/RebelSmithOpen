// The tops of thin spires often disappear from the sampled roof planes.
// Require a vertical stack of returns. A lone high hit, even on the axis,
// cannot create a tower. Heights in the result stay in the survey datum.
import {inside,edgeDistance} from '../../gen/buildings/poly.js';

const dist=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
function width(list,c) {
  const radii=list.map(p=>dist(c,p)).sort((a,b)=>a-b);
  return radii.length?radii[Math.floor(radii.length*.82)]*1.8:0;
}
function column(tip,list,base,building) {
  const rise=tip.y-base;
  const local=list.filter(p=>p.y<=tip.y && dist(p,tip)<4.8);
  const head=local.filter(p=>p.y>tip.y-Math.min(4,rise*.55) && dist(tip,p)<2.2);
  if (head.length<3 || local.length<6) return null;
  const x=head.reduce((s,p)=>s+p.x,0)/head.length,z=head.reduce((s,p)=>s+p.z,0)/head.length;
  const c={x,z},outside=!inside(x,z,building.outer);
  if (outside && edgeDistance(x,z,building.outer)>2.8) return null;
  const near=local.filter(p=>dist(c,p)<3.9);
  const levels=new Set(near.map(p=>Math.floor((p.y-base)/1.5)));
  if (levels.size<Math.min(5,Math.ceil(rise/1.7))) return null;
  const low=near.filter(p=>p.y<base+rise*.47),high=near.filter(p=>p.y>=base+rise*.65);
  if (low.length<3 || high.length<2 || low.at(-1).y>base+Math.max(3.2,rise*.4)) return null;
  const w=width(low,c),cap=width(high,c);
  const solid=near.filter(p=>p.hard).length;
  // The crown of a tree spreads at the top and often gives multiple
  // returns per pulse. Require a pronounced taper for ambiguous points.
  if (cap>Math.min(5.8,w*1.25+.4) || w>6.7 ||
      (outside || solid<near.length*.42) && (cap>w*.65 || cap>2.2 || rise<6 || solid<3)) return null;
  if (outside && (solid<near.length*.65 || rise<8)) return null;
  const step=near.filter(p=>dist(c,p)>w*.36 && p.y<tip.y-.75).sort((a,b)=>b.y-a.y);
  const shoulder=step.length>2?step[1].y:base;
  const bands=[];
  for (let i=0;i<5;i++) {
    const slice=near.filter(p=>Math.min(4,Math.floor((p.y-base)*5/rise))===i);
    bands.push(slice.length>=2?width(slice,c):null);
  }
  return {x,z,y:tip.y,width:Math.max(1,Math.min(6,w)),shoulder,bands,support:near.length};
}

export function towerSurvey(points,noise,building,roof,at,index) {
  const [w,n,e,s]=building.box,base=roof.ridgeY;
  const list=[];
  for (let i=0;i<points.n;i++) {
    const y=points.y[i];
    if (y<base+.6 || y>base+40) continue;
    const x=points.x[i],z=points.z[i];
    if (x<w-6 || x>e+6 || z<n-6 || z>s+6) continue;
    const k=at(x,z);
    if (k!==index && (k>=0 || edgeDistance(x,z,building.outer)>6)) continue;
    const cls=points.cls[i];
    list.push({x,z,y,hard:cls===6 || cls<=1 && points.nr[i]===1});
  }
  // A noisy canopy over a very large hall must not make quadratic work.
  if (list.length>12000) return [];
  list.sort((a,b)=>b.y-a.y || a.x-b.x || a.z-b.z);
  const tried=[],peaks=[];
  for (const tip of list) {
    if (tip.y<base+4 || tried.length>=32 || peaks.length>=2) break;
    if (tried.some(q=>dist(q,tip)<1.7) || peaks.some(q=>dist(q,tip)<Math.max(5,(q.width ?? 0)+1))) continue;
    tried.push(tip);
    const q=column(tip,list,base,building);
    if (!q) continue;
    // A broad shoulder all the way to the highest band may just be
    // the peak of the nave. It cannot support a new tower or a change
    // of profile. Keep the old supported hard peak when there is one.
    if (q.width>=tip.y-base || q.bands[4]>=q.width*.5 && tip.y-q.shoulder<q.width*.5) {
      const old=roof.peaks?.find(p=>dist(p,q)<q.width*.5);
      if (old && !peaks.some(p=>dist(p,old)<5)) peaks.push({...old,unresolved:true});
      continue;
    }
    // A discarded return can extend a confirmed needle by a short distance.
    for (const p of noise ?? []) if (dist(q,p)<.7 && p.y>q.y && p.y<tip.y+2.4 && p.y<=base+40) q.y=p.y;
    peaks.push(q);
  }
  // A few filtered hits over the roof can hide a needle. Preserve only
  // a compact cluster as a reason to distrust an otherwise clear survey.
  // This flag alone is never a tower measurement.
  if (!peaks.length) {
    const uncertain=[];
    const check=p=>{
      if (p.y<base+4 || p.y>base+24 || p.x<w || p.x>e || p.z<n || p.z>s ||
          !inside(p.x,p.z,building.outer)) return false;
      if (uncertain.some(q=>dist(p,q)<1.4 && Math.abs(p.y-q.y)>1)) {
        roof.uncertainTip={x:p.x,z:p.z};
        return true;
      }
      if (uncertain.length<24) uncertain.push(p);
      return false;
    };
    if (!list.some(p=>!p.hard && check(p))) noise?.some(check);
  }
  return peaks;
}
