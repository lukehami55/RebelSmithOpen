// Needles or leaves: what the photo and the laser say of one crown, as odds on top of what grows in the region.
//
// Sun, haze, camera and season differ from flight to flight far more than a spruce differs from the maple beside it, so a crown is
// held against the middle of the crowns about it. Needles are dark in the infrared and lean to green beside blue; among crowns of one
// width the taller is the conifer; and the laser runs through a conifer's thin tip and open whorls (few returns high in the crown,
// fewer pulses split among leaves). The rates come of 548 surveyed street, park and garden trees of known species in 16 places, 426 of
// them seen by the laser. In 17 others, kept apart, the likelier kind was right for 79% of the crowns the laser saw, against 72% for
// the region's habit alone.

const LOOK={nir:0,bg:3},HABIT={fill:0,multi:1};
// The middle of the same figures over those places: what a tile with few crowns is held against.
const MIDDLE={nir:.869,bg:.765,fill:.798,multi:.941};
const CLEAR=2.4;

const middle=list=>{const v=list.filter(Number.isFinite).sort((a,b)=>a-b);return [v[v.length>>1],v.length];};
function against(crowns,get,usual) {
  const [m,n]=middle(crowns.map(get));
  const k=.75*n/(n+10);
  return n?m*k+usual*(1-k):usual;
}

/**
 * Sets `needles` on every crown that has evidence: the log odds of a conifer beyond the region's own, positive for needles.
 * share: how many conifers are usual here.
 * bare: a surveyed crown whose branches hardly show green, which no evergreen's do. others: more crowns to judge by the same middle.
 * crowns: [{radius,height|null,measured?,slim?,look?:[infrared,light,red over green,blue over green,vigour],habit?:[...] (canopy.js habitOf)}]
 */
export function judgeKinds(crowns,others=[],share=null) {
  const grown=crowns.filter(c=>(c.height ?? 9)>5),at={};
  for (const [k,i] of Object.entries(LOOK)) at[k]=against(grown,c=>c.look?.[i],MIDDLE[k]);
  for (const [k,i] of Object.entries(HABIT)) at[k]=against(grown,c=>c.habit?.[i],MIDDLE[k]);
  for (const list of [crowns,others]) for (const c of list) c.needles=c.bare?-CLEAR:odds(c,at);
  const more=share>0 && share<1?excess(grown.map(c=>c.needles).filter(v=>v!=null),share):0;
  for (const list of [crowns,others]) for (const c of list) if (c.needles!=null) c.needles-=more;
}

// The crowns tell which trees are the conifers better than how many there are: hazy air or a late flight darkens them all alike. So what
// would raise or lower their number over the whole neighbourhood is taken back, and the region's share says how many.
function excess(list,share) {
  if (list.length<8) return 0;
  let lo=-3,hi=3;
  for (let k=0;k<14;k++) {
    const m=(lo+hi)/2;
    let sum=0;
    for (const v of list) sum+=coniferChance(share,v-m);
    if (sum/list.length>share) lo=m;else hi=m;
  }
  return (lo+hi)/2;
}

function odds({look,habit,height,slim,measured,radius},at) {
  if (!look) return null;
  const nir=look[LOOK.nir]-at.nir,bg=look[LOOK.bg]-at.bg,wide=Math.log(Math.max(.8,measured ?? radius));
  const sum=habit && height && slim
    ?-4.178-9.75*nir-8.46*bg+.717*Math.log(height)+.366*slim+.689*wide-5.09*(habit[HABIT.fill]-at.fill)-4.08*(habit[HABIT.multi]-at.multi)
    // The picture alone: the shade of a neighbour looks like needles too, and it counts for less.
    :-2.223-10.72*nir-8.1*bg+1.527*wide;
  return Number.isFinite(sum)?Math.max(-CLEAR,Math.min(CLEAR,sum)):null;
}

const log=p=>Math.log(p/(1-p));
// One crown is one kind. Evidence counts for more than its bare odds, or a tree that is needles at three to one would be drawn as a maple
// one time in five; without evidence the region's share stands as it is.
const TELLS=2.5;
// By a street or in a yard a pine that is none is worse than a maple that is none: it stands green all winter among bare trees. The hits are as many
// either way (62% of 715 trees kept apart), so there a crown must look the part before it is given needles.
export const UNSURE=.7;
/** The chance of a conifer from the share that is usual here and the crown's own evidence. */
export const coniferChance=(share,needles)=>share<=0 || share>=1 || needles==null?share:1/(1+Math.exp(-log(Math.max(.02,Math.min(.98,share)))-TELLS*needles));
