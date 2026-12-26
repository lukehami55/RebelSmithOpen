// What lies behind a country road's verge, and whether it is fenced off from the road, and how. Counted in street photographs of 56 country
// roads from Maine to Oregon: two pastures in three are fenced, one wood in twenty, planted ground and desert hardly ever. Pure.
import {SHRUBLAND,cdlCrop} from '../../data/crop-tags.js';

/** A Cropland Data Layer class -> 'pasture' | 'range' | 'hay' | 'crop' | 'grove' | 'woods' | 'built' | 'wet' | null. */
export function landOf(code) {
  if (!(code>0)) return null;
  if (code>=121 && code<=124) return 'built';
  if (code>=141 && code<=143 || code===63) return 'woods';
  if (code===SHRUBLAND || code===64 || code===131 || code===65) return 'range';
  if (code===111 || code===83 || code===190 || code===195 || code===87 || code===92 || code===112) return 'wet';
  const crop=cdlCrop(code);
  return crop==='pasture'?'pasture':crop==='hay'?'hay':crop==='orchard' || crop==='vineyard'?'grove':crop?'crop':code===61?'crop':null;
}

/** Share of a road's side that is fenced, by what lies behind it. */
const FENCED={pasture:.72,range:.3,hay:.42,crop:.07,grove:.05,woods:.07,built:0,wet:0};
/** Where cattle are the farming, the fence runs on past the wood and the wheat; a desert is left open. */
const LOCAL={texas:{pasture:.9,range:.8,crop:.3,woods:.35,hay:.7},plains:{pasture:.82,crop:.12,range:.7,hay:.5},mountain:{range:.4,hay:.6,crop:.25},highdesert:{range:.25},desert:{range:.08,pasture:.6},
  california:{range:.15,crop:.05},south:{woods:.12},southeast:{woods:.08,hay:.35},northeast:{hay:.3,pasture:.62},florida:{woods:.2,pasture:.88}};
export const fencedShare=(land,biome)=>LOCAL[biome]?.[land] ?? FENCED[land] ?? 0;

/**
 * The kinds: wire (what hangs between the posts), post, step (m between them), high, every (each so many posts a stout wooden one).
 * barbed: strands on steel posts, the plains' and the west's; woven: square mesh with a barbed strand over it; strand: the same strands on
 * wooden posts; board, split and pipe: timber or iron rails, about horses and houses.
 */
export const KINDS={
  steel:{wire:'barbed',post:'steel',step:4.6,high:1.3,every:5},
  strand:{wire:'barbed',post:'wood',step:4,high:1.3},
  woven:{wire:'woven',post:'wood',step:3.8,high:1.25},
  mesh:{wire:'woven',post:'steel',step:3.8,high:1.25,every:4},
  board:{rails:4,post:'square',step:2.5,high:1.35},
  split:{rails:3,post:'split',step:2.9,high:1.15},
  pipe:{rails:1,wire:'barbed',post:'pipe',step:3.2,high:1.35},
};
const MIX={
  texas:{steel:50,strand:16,mesh:14,woven:6,pipe:14},plains:{steel:66,strand:22,woven:6,mesh:6},mountain:{steel:52,strand:34,split:8,woven:6},highdesert:{steel:80,strand:20},desert:{steel:90,strand:10},
  california:{steel:60,strand:26,mesh:8,board:6},northwest:{steel:34,strand:26,woven:26,board:14},midwest:{steel:26,strand:24,woven:28,mesh:10,board:12},
  northeast:{strand:30,woven:26,steel:14,board:18,split:12},south:{woven:26,strand:26,mesh:14,steel:12,board:22},southeast:{woven:28,strand:26,mesh:12,steel:14,board:20},florida:{woven:32,strand:34,mesh:14,board:20},
};
/** u 0..1 -> the kind of fence a holding of this region has. Rails are for a holding's own front, never through woods or beside a crop. */
export function kindOf(biome,u,land) {
  const list=Object.entries(MIX[biome] ?? MIX.midwest).filter(([k])=>land==='pasture' || !KINDS[k].rails);
  let r=u*list.reduce((n,[,w])=>n+w,0);
  for (const [k,w] of list) if ((r-=w)<=0) return k;
  return list.at(-1)[0];
}
