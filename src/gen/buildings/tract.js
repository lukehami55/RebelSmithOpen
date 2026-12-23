// What homes built together share. A census block group stands for the neighbourhood: its leading wall material is settled once,
// from what homes of its climate, years and town are made of (data/housing.js), and most of its houses wear it. The survey's
// shares are about a whole region: to give each house its own draw from them puts every material on every street, which no
// builder did.
import {rng} from '../../core/rng.js';
import {MATERIALS,claddingShares} from './cladding.js';

export const LEADS=['siding','brick','stucco'];
// Survey materials by the family they are counted in: stone with brick, painted block with stucco.
const FAMILY_OF={siding:'siding',wood:'siding',brick:'brick',stone:'brick',stucco:'stucco',block:'stucco'};

/** Whether a house belongs to the years of its neighbourhood, and so to its builders. */
const ofAPiece=built=>built.key!==undefined && built.brick!==undefined && !built.replaced && !built.apart;

/** Shares {siding,brick,stucco} of a place, or null. A house much newer than its neighbours goes by its state and its own years. */
export function wallShares(built) {
  if (!built) return null;
  if (ofAPiece(built)) return {siding:Math.max(0,1-built.brick-built.stucco),brick:built.brick,stucco:built.stucco};
  const all=claddingShares(built.state,built.year);
  if (!all) return null;
  const out={siding:0,brick:0,stucco:0};
  MATERIALS.forEach((m,i)=>{out[FAMILY_OF[m]]+=all[i];});
  return out;
}

/** The odds that a house of this place wears what it was given (a wall of style.js; every kind of board is siding): the share of its family. null: no table. */
export const wallOdds=(built,clad)=>wallShares(built)?.[FAMILY_OF[clad] ?? 'siding'] ?? null;

/**
 * How much of a group wears its leading material. Homes put up within a dozen years of each other are a few builders' work and
 * match; where the years are spread, or the houses are older than tracts are, each was its owner's choice. `shares`: wallShares.
 */
export function cohesion(built,shares=null) {
  const {year,spread=20}=built,hold=year<1946?.8:spread<=12?.93:spread<=25?.88:.82;
  if (!shares) return hold;
  // Where the leading share is about half, one leader for all is a coin tossed for whole streets. Real groups of that kind are
  // mixed too (their commonest material is on three quarters of the homes), and mixing them costs nothing on average.
  const sure=Math.max(0,Math.min(1,(Math.max(shares.siding,shares.brick,shares.stucco)-.5)/.15));
  return .52+(hold-.52)*sure;
}

/** The leading family of a group: the likelier, the surer (by the cube of its share). The same for every house of the group. */
export function leadOf(built,shares=wallShares(built)) {
  const random=rng((built.key ^ 0x1ead)>>>0),w=LEADS.map(k=>shares[k]**3);
  let r=random()*(w[0]+w[1]+w[2]);
  for (let i=0;i<3;i++) if ((r-=w[i])<=0) return LEADS[i];
  return LEADS[0];
}

/** Weights [[material, share]] over the survey's own materials for one house of the group, its lead first in weight; or null. */
export function groupMaterials(built) {
  const shares=wallShares(built);
  if (!shares) return null;
  const inner=claddingShares(built.state,built.year),tidy=ofAPiece(built),lead=tidy?leadOf(built,shares):null,hold=tidy?cohesion(built,shares):0;
  const weight=k=>hold*(k===lead)+(1-hold)*shares[k],within={siding:0,brick:0,stucco:0};
  MATERIALS.forEach((m,i)=>{within[FAMILY_OF[m]]+=inner?inner[i]:Number(m===FAMILY_OF[m]);});
  return MATERIALS.map((m,i)=>{
    const f=FAMILY_OF[m];
    return [m,within[f]>0?weight(f)*(inner?inner[i]:Number(m===f))/within[f]:m===f?weight(f):0];
  }).filter(q=>q[1]>.003);
}
