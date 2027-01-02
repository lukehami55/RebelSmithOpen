// How high everything stands about a place, crowns too, in cells of 5 m: what every flight over the town asks. Read once and kept: a house
// that falls leaves its height behind, which only makes a flight go higher than it had to.
const CELL=5;

export function createRoofs({arena}) {
  const {view}=arena,cells=new Map(),crowns=[];
  function cell(i,j) {
    const key=i*65536+j;let y=cells.get(key);
    if (y===undefined) {
      const x=(i+.5)*CELL,z=(j+.5)*CELL;
      y=arena.topAt(x,z,900)?.y ?? -Infinity; // the tallest towers there are, too
      crowns.length=0;view.solids.crowns(x,z,CELL*.7,crowns);
      for (const c of crowns) if (Math.hypot(c.x-x,c.z-z)<c.r+CELL*.7) y=Math.max(y,(c.gy ??= view.groundAt(c.x,c.z)?.y ?? 0)+c.h);
      cells.set(key,y);
    }
    return y;
  }
  /** The highest within so many cells. */
  function about(x,z,n) {
    const i=Math.floor(x/CELL),j=Math.floor(z/CELL),most=n*n+3;let y=-Infinity;
    for (let a=-n;a<=n;a++) for (let b=-n;b<=n;b++) if (a*a+b*b<most) y=Math.max(y,cell(i+a,j+b));
    return y;
  }
  return {
    clear() {cells.clear();},
    /** The least height to fly at over a place. */
    need:(x,z)=>about(x,z,1)+9,
    /** The same with room to its sides for a machine: what it passes never comes close enough to fill the picture. */
    room:(x,z)=>about(x,z,2)+9,
    wide:(x,z)=>about(x,z,4)+9,
    /** Close by, where it leaves a place it stood at. */
    tight:(x,z)=>cell(Math.floor(x/CELL),Math.floor(z/CELL))+4,
    /** Read beforehand along a line of places {x,z}, r metres to either side, a few cells at a time. */
    *survey(places,r) {
      let n=0;const m=Math.ceil(r/CELL);
      for (const p of places) {const i=Math.floor(p.x/CELL),j=Math.floor(p.z/CELL);for (let a=-m;a<=m;a++) for (let b=-m;b<=m;b++) {const before=cells.size;cell(i+a,j+b);if (cells.size!==before && ++n%14===0) yield;}}
    },
    get size() {return cells.size;},
  };
}
