// Which places the helicopter stands at, and how long at each: of all that were tried, the few that together show the most of the whole
// walk. Chosen for the walk as one and not stretch by stretch: between towers the best place for one stretch may lead to none for the next. Pure.

/** What a move costs, in the same measure as a station's cost; and each metre of it. */
const MOVE=9,FAR=1/45;

/**
 * places: [{x,y,z,cost: Float32Array, a station's cost seen from here, Infinity where it is out of reach}]; stations: how many;
 * extra(a,b): what the flight from one to the next costs besides (over towers), asked only of flights that would be chosen.
 * -> [{place: index, from, to: stations, both counted}], or [] where some station can be seen from nowhere.
 */
export function chooseStands(places,stations,extra=()=>0,rounds=10) {
  const n=places.length,known=new Map(),name=(a,b)=>a*n+b;
  let plan=[];
  for (let round=0;round<rounds;round++) {
    let now=Float64Array.from(places,p=>p.cost[0]);
    const came=[];
    for (let i=1;i<stations;i++) {
      const next=new Float64Array(n).fill(Infinity),from=new Int32Array(n).fill(-1);
      // Only a few of those left are worth leaving for another: the cheapest so far.
      const order=[...now.keys()].filter(c=>now[c]<Infinity).sort((a,b)=>now[a]-now[b]).slice(0,40);
      for (let c=0;c<n;c++) {
        const own=places[c].cost[i];
        if (own===Infinity) continue;
        let best=now[c],who=c;
        for (const a of order) {
          if (now[a]+MOVE>=best) break;
          if (a===c) continue;
          const p=places[a],q=places[c],v=now[a]+MOVE+Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z)*FAR+(known.get(name(a,c)) ?? 0);
          if (v<best) {best=v;who=a;}
        }
        if (best<Infinity) {next[c]=best+own;from[c]=who;}
      }
      came.push(from);now=next;
    }
    let c=-1;
    for (let k=0;k<n;k++) if (now[k]<Infinity && (c<0 || now[k]<now[c])) c=k;
    if (c<0) return [];
    plan=[{place:c,from:stations-1,to:stations-1}];
    for (let i=stations-1;i>0;i--) {
      const a=came[i-1][c];
      if (a!==c) plan.unshift({place:a,from:i-1,to:i-1});
      c=a;plan[0].from=i-1;
    }
    // What the flights between them cost besides: known now, and chosen again if one of them is dear.
    let dear=false;
    for (let k=1;k<plan.length;k++) {const a=plan[k-1].place,b=plan[k].place,q=name(a,b);if (!known.has(q)) {const v=extra(places[a],places[b]);known.set(q,v);dear||=v>0;}}
    if (!dear) break;
  }
  return plan;
}
