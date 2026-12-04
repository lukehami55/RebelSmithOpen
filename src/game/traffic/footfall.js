// Who is on foot where, at an hour: by what the buildings along a walk are for (school, shops, work, homes), stops
// for the bus, and parks. Pure.

const SHOP=new Set(['retail','strip','bigbox','pad','mainstreet','hotel','restaurant','mixed']),WORK=new Set(['office','tower','civic','church','industrial','warehouse']);
const HOME=new Set(['house','mobilehome','rowhouse','tripledecker','townhouse','apartment']);
/** What a building kind brings people to. */
export function useOf(kind) {
  if (kind==='school' || kind==='college' || kind==='university') return 'school';
  if (SHOP.has(kind)) return 'shop';
  if (WORK.has(kind)) return 'work';
  if (HOME.has(kind)) return 'home';
  return null;
}
/** Doors of a tile's buildings with what they are for: [{x,z,use}]. */
export function doorsOf(tile) {
  const out=[];
  for (const f of tile.meta?.buildings?.frontage ?? []) {
    const use=useOf(f.kind),d=f.door ?? f.doors?.[0];
    if (use && d && Number.isFinite(d.x)) out.push({x:d.x,z:d.z,use});
  }
  return out;
}
const within=(h,a,b)=>h>=a && h<b;
/** How busy each use makes its walks at hour h (1 = as the town at large). */
export function pull(use,h,weekend) {
  if (use==='school') return weekend?.2:within(h,7,8.6) || within(h,14.4,16)?7:within(h,8.6,14.4)?.7:.08;
  if (use==='shop') return within(h,10,20)?(weekend?3.2:2.4):within(h,8,10) || within(h,20,22)?1.2:.15;
  if (use==='work') return weekend?.3:within(h,11.5,13.5)?3:within(h,7.5,9) || within(h,16.5,18)?2.3:within(h,9,16.5)?1.1:.2;
  if (use==='stop') return within(h,6.5,9.5) || within(h,15.5,18.5)?2.6:within(h,5.5,22.5)?1.4:.3;
  if (use==='park') return weekend?(within(h,9,19.5)?3:within(h,19.5,21)?1.4:.1):within(h,16.5,20.5)?2.2:within(h,7,16.5)?1:.1;
  return 1;
}
/** Multiplier for a walk: counts {school,shop,work,home,stop,park} of what is near it. Homes alone keep a street quiet. */
export function footfall(counts,h,weekend) {
  let m=1,any=false;
  for (const use of ['school','shop','work','stop','park']) {
    const n=counts[use] ?? 0;
    if (!n) continue;
    any=true;
    m+=Math.min(1,n/(use==='park' || use==='stop'?1:4))*(pull(use,h,weekend)-1);
  }
  if (!any && counts.home) m=.45;
  return Math.max(.05,m);
}
