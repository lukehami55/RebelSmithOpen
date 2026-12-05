// A street the survey tags one lane fewer along a single short stretch (under 200 m, about a block) between two equal neighbours is
// read as the neighbours' count, unless a tag on that stretch explains the dip (turn lanes, parking, a bike or bus lane, a junction, a
// lane change). A real lane drop carries on past the next junction, so it never has the count back on its far side and stays.
export const DIP=200;
const EXPLAIN=/^(turn:lanes|parking|junction|change:lanes|placement|cycleway|busway|lanes:(bus|psv|bicycle))/;
const SPLIT=/^lanes:(forward|backward|both_ways)$/;

const lengthOf=pts=>{let s=0;for (let i=1;i<pts.length;i++) s+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);return s;};
/** Unit direction of travel along the piece at its start (end 0) or its end (end 1), pointing out of the piece at that end. */
function outward(points,end) {
  const [a,b]=end?[points.at(-2),points.at(-1)]:[points[1],points[0]],l=Math.hypot(b[0]-a[0],b[1]-a[1]) || 1;
  return [(b[0]-a[0])/l,(b[1]-a[1])/l];
}
const raw=r=>r.facts?.tags ?? {};

/** items: [{road, tags}] (tags as given to the engine, changed in place). Returns how many pieces were raised. */
export function smoothDips(items) {
  const at=new Map();
  for (const it of items) {
    const r=it.road,keys=new Map((r.joints ?? []).map(j=>[j.i,j.key])),last=r.points.length-1;
    it.keys=[keys.get(0),keys.get(last)];
    it.length=lengthOf(r.points);
    it.keys.forEach((k,end)=>{if (k!=null) (at.get(k) ?? at.set(k,[]).get(k)).push({it,end});});
  }
  // The piece that carries straight on past one end: same class and name, one-way in the same sense.
  const beyond=(it,end)=>{
    const k=it.keys[end],r=it.road,d=outward(r.points,end);
    let best=null;
    for (const o of at.get(k) ?? []) {
      const q=o.it.road;
      if (o.it===it || q.cls!==r.cls || (q.name || '')!==(r.name || '') || Boolean(q.oneway)!==Boolean(r.oneway)) continue;
      if (r.oneway && (o.end===end)!==(q.oneway!==r.oneway)) continue;
      const e=outward(q.points,o.end),c=-(d[0]*e[0]+d[1]*e[1]);
      if (c>.87 && (!best || c>best.c)) best={c,it:o.it,end:1-o.end};
    }
    return best;
  };
  const n=it=>Number(it.tags.lanes);
  const plain=it=>!Object.keys(it.tags).some(k=>SPLIT.test(k));
  // A turn lane on a neighbour (its extra lane turns off at the junction: a trap lane), or parking, a bike or bus lane or a junction that
  // differs between the stretch and either neighbour, explains the dip.
  const explained=(run,a,b)=>{
    const keys=new Set([...run,a,b].flatMap(q=>Object.keys(raw(q.road)).filter(k=>EXPLAIN.test(k))));
    return [...keys].some(k=>run.some(q=>raw(q.road)[k]!==raw(a.road)[k] || raw(q.road)[k]!==raw(b.road)[k]));
  };
  let raised=0;
  const done=new Set();
  for (const it of items) {
    if (done.has(it) || !(n(it)>0) || !plain(it)) continue;
    // The stretch: this piece and those straight on either side with the same count.
    const run=[it],ends=[null,null];
    done.add(it);
    for (const end of [0,1]) {
      let cur=it,e=end;
      for (let guard=0;guard<12;guard++) {
        const b=beyond(cur,e);
        if (!b || done.has(b.it) && !run.includes(b.it)) {ends[end]=b;break;}
        if (run.includes(b.it)) break;
        if (n(b.it)!==n(it) || !plain(b.it)) {ends[end]=b;break;}
        run.push(b.it);done.add(b.it);cur=b.it;e=b.end;
      }
    }
    const [a,b]=ends.map(q=>q?.it);
    if (!a || !b || a===b || !plain(a) || !plain(b) || n(a)!==n(b) || n(a)!==n(it)+1) continue;
    if (run.reduce((s,q)=>s+q.length,0)>=DIP || explained(run,a,b)) continue;
    for (const q of run) {q.tags.lanes=String(n(a));q.smoothed=true;q.between=[a.road,b.road];raised++;}
  }
  return raised;
}
