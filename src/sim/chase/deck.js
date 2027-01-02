// A bridge as it was built is not always as wide as its road on the map, nor in the middle of it. Nobody in the chase drives over its edge, and
// nobody falls through a seam into what flows beneath. It is read once, from the road at either end, not from where a car is. Where two parts of it
// were built at different heights, as the surveys have them, the cars climb or descend over some metres instead of leaping.
const STEP=3,FINE=.4,HALF=1.05,BEYOND=10,RAMP=8,LEAP=3.6;

/** How far to either side of the middle of the road a car may stand on a deck of height h there: [lo,hi]. ground(x,z,y): the highest surface at y
 *  or a little over it. */
export function roomOn(p,h,ground) {
  const reach=way=>{
    let good=0,last=h;
    for (let d=FINE;d<=p.width/2+1.2;d+=FINE) {
      const q=ground(p.x-p.dz*d*way,p.z+p.dx*d*way,last);
      if (!(Math.abs(q-last)<.3)) break;
      good=d;last=q;
    }
    return Math.max(0,good-HALF);
  };
  return [-reach(-1),reach(1)];
}

/** room(s, ahead): the sides [lo,hi] a bridge leaves over the next `ahead` metres; null off bridges. height(s): of its deck in the middle of the
 *  road, and of the road just before it where that is a step; else null. */
export function createDecks(route,ground) {
  const known=new Map(),last=Math.ceil(route.length/STEP),place=k=>route.at(Math.min(route.length,k*STEP));
  /** The road goes on a step higher or lower? Higher: whatever is there, for what crosses above leaves more room than that. Lower: only if it goes
   *  on so, and nothing of the height before it comes again: else it is a hole, and what is seen through it. */
  function step(k,way,y,h) {
    const p=place(k),up=ground(p.x,p.z,y+LEAP-1);
    if (up-y>=1 && up-y<LEAP) return up;
    if (!(y-h>=1 && y-h<LEAP)) return null;
    let low=h;
    for (let n=1;n<=4;n++) {
      const q=place(k+n*way),next=ground(q.x,q.z,low);
      if (!(Math.abs(next-low)<.6) || Math.abs(ground(q.x,q.z,y)-y)<1) return null;
      low=next;
    }
    return h;
  }
  /** From one end over all of it: [height, found there?] of each place. Where nothing is found the height goes on as it was. */
  function walk(from,to) {
    const way=Math.sign(to-from) || 1,out=new Map(),a=place(from);
    let y=ground(a.x,a.z);
    for (let k=from;k!==to+way;k+=way) {
      const p=place(k),h=ground(p.x,p.z,y),next=Math.abs(h-y)<1?h:step(k,way,y,h),there=next!==null;
      if (there) y=next;
      out.set(k,[y,there]);
    }
    return out;
  }
  function at(k) {
    k=Math.max(0,Math.min(last,k));
    if (known.has(k)) return known.get(k);
    if (!place(k).bridge) {known.set(k,null);return null;}
    let a=k,b=k;
    while (a>0 && place(a-1).bridge) a--;
    while (b<last && place(b+1).bridge) b++;
    // From both ends, and from some way before them: where one loses it at a step, the other still has it.
    const from=Math.max(0,a-BEYOND),to=Math.min(last,b+BEYOND),there=walk(from,to),back=walk(to,from),all=[],early=[];
    let room=null;
    for (let i=from;i<=to;i++) {
      const [y,solid]=there.get(i)[1] || !back.get(i)[1]?there.get(i):back.get(i),d={y,room:null,ramp:false};
      if (i>=a && i<=b) {
        if (solid) {room=roomOn(place(i),y,ground);for (const e of early.splice(0)) e.room=room;}
        d.room=room ?? [-1,1];
        if (!room) early.push(d);
      }
      all.push(d);
    }
    // A step: a slope on its lower side, so that nobody is ever beneath the road.
    const built=all.map(d=>d.y);
    for (let i=1;i<all.length;i++) if (Math.abs(built[i]-built[i-1])>1) {
      const down=built[i]<built[i-1],high=Math.abs(built[i]-built[i-1]);
      for (let n=0;n<=RAMP;n++) {
        const at=down?i-1+n:i-n,d=all[at];
        if (!d) break;
        if (n) d.y=Math.max(d.y,built[at]+high*(1-n/RAMP));
        d.ramp=true;
      }
    }
    all.forEach((d,i)=>{if (d.room || d.ramp || !known.has(from+i)) known.set(from+i,d.room || d.ramp?d:null);});
    return known.get(k);
  }
  for (let k=0;k<=last;k++) at(k); // all of them now, behind the loading screen, and none in the middle of the chase
  return {
    room(s,ahead) {
      let lo=-Infinity,hi=Infinity;
      for (let k=Math.floor((s-1.5)/STEP),end=Math.min(last,Math.ceil((s+Math.max(1.5,ahead))/STEP));k<=end;k++) {
        const d=at(k);
        if (!d?.room) continue;
        // The nearest squeeze counts first.
        const l=Math.max(lo,d.room[0]),h=Math.min(hi,d.room[1]);
        if (l>h) break;
        lo=l;hi=h;
      }
      return lo>-Infinity || hi<Infinity?[lo,hi]:null;
    },
    height(s) {
      const k=Math.floor(s/STEP),a=at(k),b=at(k+1);
      if (!a || !b) return (a ?? b)?.y ?? null;
      return a.y+(b.y-a.y)*(s/STEP-k);
    },
    /** Is the height there one of a slope over a step? Then it counts, not what was built. */
    ramp(s) {const k=Math.floor(s/STEP);return Boolean(at(k)?.ramp && at(k+1)?.ramp);},
  };
}
