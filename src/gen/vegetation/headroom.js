// What must pass beneath and beside a crown. Over walks, lanes and tracks crowns are pruned up; beside a deck, which stands at
// a crown's own height, a tree is pruned over it, kept back from it or kept below it, whichever leaves most of a tree.
const CLEAR={road:4.4,foot:2.6,rail:5.6},DEEP=1.7,BACK=.5,PRUNE=.46;

/** near(x,z,r) -> [{gap: metres from the point to the deck's edge, y, clear}] for decks within r of a point. */
export function decksBy(tile) {
  const {structures}=tile,rails=tile.railBridges ?? [];
  if (!structures?.edges?.length && !rails.length) return null;
  return (x,z,r)=>{
    const out=[];
    if (structures?.edges?.length) for (const q of structures.at(x,z)) {
      const {edge}=q,gap=q.d-edge.half-(edge.middle ?? 0);
      if (gap<r && q.s>-1 && q.s<edge.length+1) out.push({gap,y:q.y,clear:edge.foot?CLEAR.foot:CLEAR.road});
    }
    for (const path of rails) {
      const b=path.box;
      if (x<b[0]-r-3 || x>b[2]+r+3 || z<b[1]-r-3 || z>b[3]+r+3) continue;
      let best=null;
      for (const p of path.pts) {const d=Math.hypot(p.x-x,p.z-z);if (!best || d<best.d) best={d,y:p.y};}
      if (best && best.d-path.right<r) out.push({gap:best.d-path.right,y:best.y,clear:CLEAR.rail});
    }
    return out;
  };
}

/** t: tree {height,radius,scaleXZ,scaleY,limb}; foot: ground it stands on. Fits it in place; false where no tree is left. */
export function fitToDecks(t,foot,decks) {
  for (const {gap,y,clear} of decks) {
    if (gap>t.radius+BACK || foot+t.height<y-DEEP || y-foot<1.2) continue;
    const need=y+clear-foot,room=Math.max(0,gap-BACK),low=y-DEEP-foot;
    if (need<=t.height*PRUNE) {t.limb=Math.max(t.limb ?? 0,need);continue;}
    // A slimmer tree, or a smaller one beneath.
    const slim=room/t.radius,small=low/t.height;
    if (slim>=.55 && slim>=small) grow(t,slim,Math.max(.8,Math.sqrt(slim)));
    else if (small>=.4 && low>=3.2) grow(t,Math.max(.6,small),small);
    else if (slim>=.4) grow(t,slim,Math.max(.7,Math.sqrt(slim)));
    else return false;
  }
  return true;
}
function grow(t,wide,tall) {t.scaleXZ*=wide;t.radius*=wide;t.scaleY*=tall;t.height*=tall;if (t.limb) t.limb=Math.min(t.limb,t.height*.42);}
