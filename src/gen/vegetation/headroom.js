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

// What may not stand inside a crown, and the room it wants above it: walks and drives say their own headroom (y1).
const UNDER={way:0,sign:.4,mailbox:.3,hydrant:.3,cabinet:.3,furniture:.3,play:.4,fence:.3,wall:.3,gate:.3,shelter:.5,door:.3,car:.3,lotFixture:.3,
  stand:.4,panel:.4,dock:.3,equipment:.4,siteSign:.4,signal:.5,queue:.3};
/**
 * Asks the clearance record (world/clearance.js) of everything a crown would swallow. t: tree {x,z,height,radius,limb,form,scaleXZ}; conifer: branched to
 * the ground; free(x,z): may the trunk stand there. A crown is limbed up over what is low; a conifer is moved off a walk first, else limbed (a tall
 * one) or narrowed; and a crown that still buries something is narrowed to it. False: no tree is left.
 */
export function clearCrown(t,space,conifer,free) {
  const most=t.height*(conifer?.36:.45);
  for (let pass=0;pass<2;pass++) {
    const hits=[];
    space.near([t.x-t.radius,t.z-t.radius,t.x+t.radius,t.z+t.radius],c=>{
      const room=UNDER[c.kind];
      if (room===undefined || c.y0>.5 || c.y1+room<=(t.limb ?? 0)) return false;
      const gap=gapOf(c.shape,t.x,t.z);
      if (gap<t.radius*.92) hits.push({c,gap,need:c.y1+room});
      return false;
    });
    if (!hits.length) return true;
    const need=Math.max(...hits.map(h=>h.need));
    // A conifer skirt is moved off what it sweeps, if a short step does it.
    if (conifer && pass===0 && need>most*.7) {
      let dx=0,dz=0;
      for (const {c,gap} of hits) {const [cx,cz]=centreOf(c.shape),l=Math.hypot(t.x-cx,t.z-cz) || 1;dx+=(t.x-cx)/l*(t.radius-gap);dz+=(t.z-cz)/l*(t.radius-gap);}
      const l=Math.hypot(dx,dz),step=Math.min(1.3,l);
      if (l>.05 && free(t.x+dx/l*step,t.z+dz/l*step)) {t.x+=dx/l*step;t.z+=dz/l*step;continue;}
    }
    if (need<=most) {t.limb=Math.max(t.limb ?? 0,need);return true;}
    // Too low a crown to limb so far: narrowed to keep off, never below half.
    const room=Math.min(...hits.map(h=>h.gap+.15)),k=room/t.radius;
    if (k<.55) return false;
    grow(t,k,Math.max(.85,Math.sqrt(k)));
    t.limb=Math.max(t.limb ?? 0,Math.min(need,t.height*.45));
    return true;
  }
  return true;
}
function gapOf(s,x,z) {
  if (s.r!==undefined) return Math.max(0,Math.hypot(x-s.x,z-s.z)-s.r);
  if (s.ring) {
    let best=Infinity;
    for (let i=0,j=s.ring.length-1;i<s.ring.length;j=i++) {
      const [ax,az]=s.ring[j],dx=s.ring[i][0]-ax,dz=s.ring[i][1]-az,u=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz || 1)));
      best=Math.min(best,Math.hypot(x-ax-dx*u,z-az-dz*u));
    }
    return best;
  }
  const dx=x-s.x,dz=z-s.z,u=Math.abs(dx*s.ux+dz*s.uz)-s.hu,v=Math.abs(dz*s.ux-dx*s.uz)-s.hv;
  return Math.hypot(Math.max(0,u),Math.max(0,v));
}
const centreOf=s=>s.ring?[s.ring.reduce((n,p)=>n+p[0],0)/s.ring.length,s.ring.reduce((n,p)=>n+p[1],0)/s.ring.length]:[s.x,s.z];
