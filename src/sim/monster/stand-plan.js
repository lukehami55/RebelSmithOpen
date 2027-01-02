// Which places the helicopter stands at, and how long at each: of all that were tried, the few that together show the most of the whole
// walk. Chosen for the walk as one and not stretch by stretch: between towers the best place for one stretch may lead to none for the next. Pure.

/** What a move costs, in the same measure as a station's cost; and each metre of it. */
const MOVE=9,FAR=1/45;
/** So little that all the flights of a plan cost besides is good enough: nothing is out of sight for it, some of them only take a second longer. */
const LITTLE=6;

/**
 * places: [{x,y,z,cost: Float32Array, a station's cost seen from here, Infinity where it is out of reach}]; stations: how many;
 * extra(a,b,i): what the flight from one to the next at station i costs besides (over towers, out of sight), asked only of flights that
 * would be chosen.
 * A generator, one round a step: it goes on until next to nothing dear is left or the rounds are used up; between towers that takes a hundred and more.
 * -> [{place: index, from, to: stations, both counted}], or [] where some station can be seen from nowhere.
 */
export function* searchStands(places,stations,extra=()=>0,rounds=400) {
  const n=places.length,known=Array(n).fill(null); // known[b]: Map from a: what the flight from a to b costs besides; most are never asked for
  let plan=[],best=null,least=Infinity;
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
        const q=places[c],into=known[c];
        let cheap=now[c],who=c;
        for (const a of order) {
          if (now[a]+MOVE>=cheap) break;
          if (a===c) continue;
          const p=places[a],v=now[a]+MOVE+Math.sqrt((p.x-q.x)**2+(p.y-q.y)**2+(p.z-q.z)**2)*FAR+(into?.get(a) ?? 0);
          if (v<cheap) {cheap=v;who=a;}
        }
        if (cheap<Infinity) {next[c]=cheap+own;from[c]=who;}
      }
      came.push(from);now=next;
    }
    let c=-1;
    for (let k=0;k<n;k++) if (now[k]<Infinity && (c<0 || now[k]<now[c])) c=k;
    if (c<0) return [];
    let total=now[c];
    plan=[{place:c,from:stations-1,to:stations-1}];
    for (let i=stations-1;i>0;i--) {
      const a=came[i-1][c];
      if (a!==c) plan.unshift({place:a,from:i-1,to:i-1});
      c=a;plan[0].from=i-1;
    }
    // What the flights between them cost besides: known now, and chosen again if one of them is dear.
    let dear=0;
    for (let k=1;k<plan.length;k++) {const a=plan[k-1].place,b=plan[k].place,into=known[b] ??= new Map();if (!into.has(a)) {const v=extra(places[a],places[b],plan[k].from);into.set(a,v);total+=v;}dear+=into.get(a);}
    // Where every way on is dear, the least of what was found and not the last.
    if (total<least) {least=total;best=plan;}
    if (dear<LITTLE && plan===best) break;
    yield;
  }
  return best;
}
/** All of it at once. */
export function chooseStands(...of) {const g=searchStands(...of);let r;do r=g.next(); while (!r.done);return r.value;}
