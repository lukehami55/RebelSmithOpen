// Is the strip between kerb and walk paved? Beside shops and other businesses the photograph is asked; before homes it is turf.
import {insidePolygon,overlaps} from '../../data/geography.js';
import {groundToneOf} from '../../world/evidence-ground.js';

const TRADE=new Set(['pad','retail','strip','office','hotel','civic','bigbox','midrise','tower','warehouse','parking','canopy']);
const HOMES=new Set(['house','townhouse','apartment','rowhouse','tripledecker','mobilehome']);
const SHOPS=30,BUSINESS=25,YARD=12;
// A strip is no greener than a third of the way from this picture's pavement to its turf, and not green in itself: where a picture shows little
// pavement its grey is half grass. Over 24 m, so that neither a crown nor a parked car decides, and no piece shorter than 6 m.
// Between two paved pieces up to 12 m without a shop behind them are paved as well, unless the picture is green there.
const GREEN=.35,LIVES=.1,SPAN=.16,WINDOW=6,LEAST=3,GAP=6;

function distance(x,z,ring) {
  let best=Infinity;
  for (let i=0;i<ring.length;i++) {
    const a=ring[i],b=ring[(i+1)%ring.length],dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz || 1)));
    best=Math.min(best,Math.hypot(a[0]+dx*t-x,a[1]+dz*t-z));
  }
  return best;
}
const middle=list=>{list.sort((a,b)=>a-b);return list[list.length>>1];};

/** What stands along a path: {kind,box,outer,holes} of every building that counts. */
export function besidePath(tile,box) {
  const out=[];
  if (!tile.imagery?.ndvi || !tile.buildingPlan) return out;
  for (const f of tile.vectors.built ?? []) {
    if (f.solid===false || !f.outer || !overlaps(f.box,box,SHOPS+12)) continue;
    const kind=tile.buildingPlan.byId.get(f.id)?.kind;
    if (kind==='mainstreet' || TRADE.has(kind) || HOMES.has(kind)) out.push({kind,box:f.box,outer:f.outer,holes:[]});
  }
  return out.some(f=>!HOMES.has(f.kind))?out:[];
}
/** Does the walk at x,z pass shops or another business, and no home before them? */
export function byBusiness(x,z,list) {
  let shop=Infinity,trade=Infinity,home=Infinity;
  for (const f of list) {
    const near=Math.hypot(Math.max(f.box[0]-x,x-f.box[2],0),Math.max(f.box[1]-z,z-f.box[3],0)),home_=HOMES.has(f.kind),had=home_?home:f.kind==='mainstreet'?shop:trade;
    if (near>SHOPS || near>=had) continue;
    const d=insidePolygon(x,z,f)?0:distance(x,z,f.outer);
    if (home_) home=Math.min(home,d);else if (f.kind==='mainstreet') shop=Math.min(shop,d);else trade=Math.min(trade,d);
  }
  return shop<SHOPS && !(home<shop && home<YARD) || trade<BUSINESS && trade<home;
}
/** stations: [{a:[x,z] at the kerb, b:[x,z] at the walk, dense: paved already, asked}] along one strip -> for each, whether it is paved. */
export function pavedStations(imagery,stations) {
  const paved=stations.map(s=>s.dense);
  if (!stations.some(s=>s.asked) && !(paved.includes(true) && paved.includes(false))) return paved;
  const tone=groundToneOf(imagery),f={},seen=stations.map(({a,b})=>{
    const raw=[],index=[];
    for (const t of [.3,.5,.7]) {
      const x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t,v=imagery.ndvi(x,z);
      if (v===null || v!==v) continue;
      tone(x,z,f);raw.push(v);index.push((v-f.paved)/Math.max(SPAN,f.turf-f.paved));
    }
    return {raw,index};
  });
  stations.forEach((s,i)=>{
    if (!s.asked) return;
    const raw=[],index=[];
    for (let j=Math.max(0,i-WINDOW);j<=Math.min(stations.length-1,i+WINDOW);j++) {raw.push(...seen[j].raw);index.push(...seen[j].index);}
    paved[i]=raw.length>5 && middle(raw)<=LIVES && middle(index)<=GREEN;
  });
  for (const way of [true,false]) for (let i=0;i<paved.length;) {
    let j=i;
    while (j<paved.length && paved[j]===paved[i]) j++;
    // Turf between two paved pieces too short to be a bed, or a paved piece too short to be one.
    if (paved[i]===way && j-i<LEAST && stations.slice(i,j).every(s=>s.asked) && (way || i>0 && j<paved.length)) paved.fill(!way,i,j);
    i=j;
  }
  for (let i=0;i<paved.length;) {
    let j=i;
    while (j<paved.length && paved[j]===paved[i]) j++;
    if (!paved[i] && i>0 && j<paved.length && j-i<=GAP) {const raw=seen.slice(i,j).flatMap(s=>s.raw);if (raw.length && middle(raw)<=LIVES) paved.fill(true,i,j);}
    i=j;
  }
  return paved;
}

const INK=[.29,.282,.269],PANEL=2.4,CUT=.016;
/** The cuts of a walk at p go on over a paved strip beside it, to the kerb; a wide strip has cuts along it as well, from p to the next one. */
export function stripJoints(paint,p,next,half,pitch,within,poured) {
  for (const side of [-1,1]) {
    // The strip's own outline says where the kerb begins; the coarse map of surfaces, read a step behind, only whether a drive cuts it off.
    const at=(f,q,o)=>f(q.x-q.dz*o*side,q.z+q.dx*o*side),reach=q=>{let o=half+.35;if (!at(within,q,o) || !at(poured,q,o)) return 0;while (o<half+9 && at(within,q,o+.1) && at(poured,q,o-.4)) o+=.1;return o-.08;};
    const end=reach(p);
    if (!end) continue;
    const quad=(s0,s1,a,b)=>{const [l,r]=side<0?[-b,-a]:[a,b];paint.polygon([p.x,p.z],p.dx,p.dz,[[s0,l],[s1,l],[s1,r],[s0,r]],INK);};
    // In short pieces, which follow the ground down to a drive.
    for (let a=half-.09;a<end-.05;a+=1.2) quad(-CUT,CUT,a,Math.min(end,a+1.2));
    const wide=Math.min(end,reach(next))-half,n=Math.ceil((wide-.2)/PANEL);
    if (wide<.9 || Math.hypot(next.x-p.x,next.z-p.z)<pitch-.1 || p.dx*next.dx+p.dz*next.dz<.995) continue;
    for (let k=0;k<n;k++) {const o=half+wide*k/n;quad(0,pitch,o-CUT,o+CUT);}
  }
}
