// What the loading screen calls the place: the town and its state. Never a house number, a street or a shop, since something there is about to
// be robbed; never two numbers either.
const ROAD=/\d|\b(street|st|avenue|ave|road|rd|drive|dr|lane|ln|court|ct|way|boulevard|blvd|highway|hwy|route|parkway|pkwy|place|pl|circle|cir|trail|terrace|turnpike|freeway|interstate|loop|alley)\b\.?$/i;

/** Of a name as the setup knows it ("12 Main Street, Telluride, CO"): {town, state}, or null if there is no town in it. */
export function townIn(name) {
  const parts=(name ?? '').split(',').map(p=>p.trim()).filter(Boolean),state=/^[A-Z]{2}$/.test(parts.at(-1) ?? '')?parts.pop():'';
  const town=parts.at(-1);
  return town && state && !ROAD.test(town)?{town,state}:null;
}
/** Of the businesses round about, nearest first: the town that most of the first few give as theirs. */
export function townAmong(list) {
  const votes=new Map();
  for (const {t,s} of list.filter(p=>p.t && p.s).slice(0,7)) {
    const key=`${t}|${s}`;
    votes.set(key,(votes.get(key) ?? 0)+1);
  }
  const [best]=[...votes].sort((a,b)=>b[1]-a[1]);
  if (!best) return null;
  const [town,state]=best[0].split('|');
  // Some give theirs in capitals.
  return {town:town===town.toUpperCase()?town.toLowerCase().replace(/(^|[\s-])\p{L}/gu,c=>c.toUpperCase()):town,state};
}
