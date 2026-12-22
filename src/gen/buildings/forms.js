// The form of a detached house: how many floors, and how they sit under its roof. Read from the survey's roof planes, from the
// front yard's grade up, then settled with the like houses about it.
//   ranch  one floor                          cape   one floor and rooms in a steep roof
//   split  floors half a storey apart         two    two floors or more

export const FORMS=['ranch','cape','split','two'];
const at=(sorted,q)=>{const k=(sorted.length-1)*q,i=Math.floor(k);return sorted[i]+((sorted[i+1] ?? sorted[i])-sorted[i])*(k-i);};

/**
 * The planes that are this house's own roof. In a wood, or with an old survey, returns from the crowns above make planes too:
 * steep, scattered or far over the rest. The largest gentle plane at a house's height is taken for its roof, and so is all that
 * joins it within a storey or so. planes: [{a,b,c,area,pitch,poly}], heights over the ground. -> planes with their low and high
 * edges {lo,hi}, largest first
 */
export function ownPlanes(planes,area) {
  const all=[];
  for (const p of planes) {
    if (p.pitch>56 || p.poly.length<3 || p.area<Math.max(5,area*.05)) continue;
    const h=p.poly.map(([u,v])=>p.a*u+p.b*v+p.c).sort((a,b)=>a-b),lo=at(h,.05);
    if (lo>=1.5) all.push({...p,lo,hi:at(h,.96)});
  }
  if (!all.length) return all;
  const rank=p=>p.area*(p.lo<8.5?1:.3);
  all.sort((p,q)=>rank(q)-rank(p));
  const first=all[0];
  return all.filter(p=>p.lo<first.hi+1.5 && p.lo<Math.max(9.5,first.lo+3));
}

/** Measures the forms are told apart by. grade: how much higher the front yard stands than the ground the planes are measured from. */
export function measureForm(planes,{area,wid,grade=0}) {
  const own=ownPlanes(planes,area);
  if (!own.length) return null;
  const g=grade>.35 || grade<0?Math.max(-.4,Math.min(3.2,grade)):0,sum=own.reduce((s,p)=>s+p.area,0);
  const pitched=own.filter(p=>p.pitch>=9),body=(pitched.length?pitched:own).slice().sort((p,q)=>q.area-p.area),main=body.filter(p=>p.area>body[0].area*.4).slice(0,4);
  const mean=f=>main.reduce((s,p)=>s+p.area*f(p),0)/main.reduce((s,p)=>s+p.area,0);
  const large=own.filter(p=>p.area>area*.12),parts=large.length?large:[own[0]],up=Math.max(...parts.map(p=>p.lo)),down=Math.min(...parts.map(p=>p.lo));
  return {eave:mean(p=>p.lo)-g,ridge:Math.max(...main.map(p=>p.hi))-g,pitch:mean(p=>p.pitch),wid,cover:sum/area,
    flat:own.reduce((s,p)=>s+(p.pitch<9?p.area:0),0)/sum,
    // The highest wall top, the lowest, and how much of the roof stands on a wall too tall for one floor.
    up:up-g,step:up-down,low:Math.min(...own.filter(p=>p.area>area*.08 || p===own[0]).map(p=>p.lo))-g,high:own.reduce((s,p)=>s+(p.lo-g>4.5?p.area:0),0)/sum};
}

// A one-floor wall with its foundation tops out under ONE; the wall of two full floors stands over TWO.
const ONE=4,TWO=5.2,STEEP=29;
/** -> form. Split levels are a habit of the fifties to the eighties; between the two limits a wall of other years is a tall one. */
export function formOf(m,year=1965) {
  const steep=m.pitch>=STEEP,years=year>=1950 && year<1992;
  if (m.flat>.6) return m.ridge<4.6?'ranch':'two';
  if (m.up<ONE) return steep && m.ridge-m.eave>2.6 && m.ridge>5.8?'cape':'ranch';
  if (m.high<.2 || m.up<TWO) {
    if (steep || m.ridge>=7) return m.wid<13?'cape':'ranch';
    return m.step>1.1 || m.eave>3.6 && years?'split':'ranch';
  }
  if (steep && m.high<.75 && m.step>1.6 && m.low<4 && m.wid<11 && year<1960) return 'cape';
  if (m.up<5.6 && m.step>1 && m.ridge<7 && !steep && years) return 'split';
  return 'two';
}

/**
 * Settles each house with the like ones near it: a builder's few plans repeat, so a doubtful roof, or one the survey never saw,
 * goes with the houses of its size and depth. homes: [{x,z,area,wid,form (or null)}] -> forms, null where nothing is known
 */
export function settleForms(homes,reach=62) {
  return homes.map(h=>{
    const votes={ranch:0,cape:0,split:0,two:0};
    if (h.form) votes[h.form]=1;
    for (const o of homes) {
      if (o===h || !o.form || Math.hypot(o.x-h.x,o.z-h.z)>reach) continue;
      const a=Math.log(o.area/h.area),w=Math.log(o.wid/h.wid);
      if (Math.abs(a)<.2 && Math.abs(w)<.2) votes[o.form]+=.15*Math.exp(-(a*a+w*w)*100);
    }
    let best=null;
    for (const f of FORMS) if (votes[f]>1e-3 && (!best || votes[f]>votes[best])) best=f;
    return best;
  });
}

/**
 * The form of a house nothing shows: by the shares of its neighbourhood's table {low, split} and its footprint, one floor under a
 * wide roof more likely than under a small one. t: 0..1
 */
export function usualForm({low,split},area,t) {
  const wide=(Math.max(60,Math.min(320,area))/140)**1.5,one=low*wide,two=Math.max(0,1-low-split)/wide,sum=one+split+two;
  return t*sum<one?'ranch':t*sum<one+split?'split':'two';
}

/** What a measured roof shows its neighbours: how hipped it is, how steep, and whether its ridge runs at the street. */
export function roofNote(p) {
  const d=p.design,m=d?.measured && d.solids[0];
  if (!m || m.type!=='gable') return null;
  return {x:p.f.x,z:p.f.z,area:p.f.area,wid:p.f.wid,len:p.f.len,hip:(Number(Boolean(m.hip?.[0]))+Number(Boolean(m.hip?.[1])))/2,slope:m.slope,across:(m.axis==='u')===(p.front%2===0)};
}

/**
 * The roof a house most likely has when the survey never saw it: that of the houses built with it. Those of its size count most,
 * then the nearest; with few of them the region's own share of hips holds. -> {hip (0..1), slope, across}, the last two null
 * where too few are seen
 */
export function likeRoof(f,notes,prior) {
  let sum=0,hip=0,slope=0,across=0;
  for (const n of notes) {
    const a=Math.log(n.area/f.area),w=Math.log(n.wid/f.wid),l=Math.log(n.len/f.len),d=Math.hypot(n.x-f.x,n.z-f.z);
    const k=(.12+Math.exp(-(a*a+w*w+l*l)*25))*Math.exp(-d/90);
    sum+=k;hip+=k*n.hip;slope+=k*n.slope;across+=k*n.across;
  }
  return {hip:(hip+HOLD*prior)/(sum+HOLD),slope:sum>.8?slope/sum:null,across:sum>.8?across/sum:null};
}
const HOLD=.5;
