// Needles or leaves: what the photo and the laser say of one crown, as odds on top of what grows in the region.
//
// Sun, haze, camera and season differ from flight to flight far more than a spruce differs from the maple beside it, so a crown is
// held against the middle of the crowns about it. Needles are dark in the infrared and lean to green beside blue. The laser needs no
// neighbours: a conifer is slim, thin at the tip and open between its whorls (few returns high in the crown, fewer pulses split among
// leaves), and its crown begins low, at a fifth of its height where a broad one begins at a third. The rates come of 470 surveyed street,
// park and garden trees of known species that the laser saw in 16 places. In 473 of 17 others, kept apart, the kind drawn is the right one
// for 76 in a hundred, of the conifers 61 and of the broad ones 83 (75, 54 and 84 before the infrared was held against the crown's own light).

const LOOK={nir:0,light:1,bg:3};
// The middle of the photograph's figures over those places: what a tile with few crowns is held against. foot: of a crown whose base nobody saw.
const MIDDLE={nir:.869,light:.706,bg:.765},FOOT=.315;
const CLEAR=2.4;

const middle=list=>{const v=list.filter(Number.isFinite).sort((a,b)=>a-b);return [v[v.length>>1],v.length];};
function against(crowns,get,usual) {
  const [m,n]=middle(crowns.map(get));
  const k=.75*n/(n+10);
  return n?m*k+usual*(1-k):usual;
}

/**
 * Sets `needles` on every crown that has evidence: the log odds of a conifer beyond the region's own, positive for needles.
 * share: how many conifers are usual here. wild(crown): the same for the wood a crown stands in, by the forest map, or null for one that somebody planted.
 * bare: a surveyed crown whose branches hardly show green, which no evergreen's do. others: more crowns to judge by the same middle.
 * crowns: [{radius,height|null,measured?,slim?,look?:[infrared,light,red over green,blue over green,vigour],habit?:[...] (canopy.js habitOf)}]
 */
export function judgeKinds(crowns,others=[],share=null,wild=()=>null) {
  const grown=crowns.filter(c=>(c.height ?? 9)>5),at={};
  for (const [k,i] of Object.entries(LOOK)) at[k]=against(grown,c=>c.look?.[i],MIDDLE[k]);
  for (const list of [crowns,others]) for (const c of list) c.needles=c.bare?-CLEAR:odds(c,at);
  // Trees of a wood and planted ones are counted apart: in a wood the crowns squeeze each other slim and dark, and the forest map knows how many keep
  // their needles, so there all of the excess goes, from leafy, mixed and needle woods each by itself; out on a lawn a part of it is spruces.
  // So are crowns the laser saw and those of the photo alone: one errs to needles where the other errs to leaves, and round a tile there are only the latter.
  const known=Array.from({length:8},()=>[]),kind=(c,s=wild(c))=>(s===null?0:s<.25?1:s<.75?2:3)+(surveyed(c)?4:0);
  for (const c of grown) if (c.needles!=null) known[kind(c)].push([c.needles,wild(c) ?? share]);
  const more=known.map((list,k)=>k%4?excess(list):share>0 && share<1?(k?LASER:PIN)*excess(list):0);
  for (const list of [crowns,others]) for (const c of list) if (c.needles!=null) c.needles-=more[kind(c)];
}

// The crowns tell which trees are the conifers better than how many there are: hazy air or a late flight darkens them all alike. So what
// would raise or lower their number over the whole neighbourhood is taken back, and the region's share says how many. Not all of it: a street of
// spruces is one, and what the laser says of them no haze has touched.
const PIN=.75,LASER=.5;
/** list: [[evidence,usual share]...] */
function excess(list) {
  if (list.length<8) return 0;
  let usual=0;
  for (const [,s] of list) usual+=s;
  let lo=-3,hi=3;
  for (let k=0;k<14;k++) {
    const m=(lo+hi)/2;
    let sum=0;
    for (const [v,s] of list) sum+=coniferChance(s,v-m);
    if (sum>usual) lo=m;else hi=m;
  }
  return (lo+hi)/2;
}

const surveyed=c=>Boolean(c.habit && c.height && c.slim);

function odds({look,habit,height,slim,measured,radius,crownBase},at) {
  if (!look) return null;
  const nir=look[LOOK.nir]-at.nir,bg=look[LOOK.bg]-at.bg,light=look[LOOK.light]-at.light,wide=Math.log(Math.max(.8,measured ?? radius));
  const sum=habit && height && slim
    // (light: a crown in shade is dark in the infrared too; needles are darker there than their light accounts for.)
    ?7.815-9.223*nir+4.526*light-4.277*bg+.309*slim-1.237*habit[0]-6.788*habit[1]-3.492*(crownBase>0?crownBase/height:FOOT)
    // The picture alone: the shade of a neighbour looks like needles too, and it counts for less.
    :-2.223-10.72*nir-8.1*bg+1.527*wide;
  return Number.isFinite(sum)?Math.max(-CLEAR,Math.min(CLEAR,sum)):null;
}

const log=p=>Math.log(p/(1-p));
// One crown is one kind. Evidence counts for more than its bare odds, or a tree that is needles at three to one would be drawn as a maple
// one time in five; without evidence the region's share stands as it is.
const TELLS=2.5;
// By a street or in a yard a pine that is none is worse than a maple that is none: it stands green all winter among bare trees. So there a crown must
// look the part before it is given needles, unless the laser saw it shaped as a cone, which no maple is: spruces on lawns were a third too few.
export const UNSURE=.7;
/**
 * Which conifer: a spruce or fir is a cone branched nearly to the ground, a pine rounder over a clear stem. Of the surveyed ones the middle spruce fills
 * .70 of its height and begins at .22 of it, the middle pine .77 and .29. -> odds of the cone, positive for spruce; 0 without a survey.
 */
export const coneOf=({habit,height,crownBase})=>habit && height>0 && crownBase>0?Math.max(-1.6,Math.min(1.6,(.735-habit[0])*15+(.255-crownBase/height)*13)):0;
/** The chance of a conifer from the share that is usual here and the crown's own evidence. */
export const coniferChance=(share,needles)=>share<=0 || share>=1 || needles==null?share:1/(1+Math.exp(-log(Math.max(.02,Math.min(.98,share)))-TELLS*needles));
